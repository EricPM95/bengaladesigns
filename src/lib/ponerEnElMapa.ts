/**
 * (V126b §4) LA CHINCHETA SOLA: de una dirección escrita a mano o leída del papel, su punto en el mapa, cerca del destino. Gratis, con y sin pase, igual en todos los destinos.
 *
 * Con Photon (OpenStreetMap), como el mapa del alojamiento, y NO con la búsqueda de Mapbox: el punto se guarda con el viaje y los resultados temporales de Mapbox no se pueden guardar (DECISIONES_V44).
 * CADA CUÁNTO: una vez por dirección distinta y sesión (memoria), cuando la dirección se lee de un papel, se sale de la casilla o se abre el viaje con una dirección sin punto. Nunca mientras se escribe ni en bucle.
 * CUÁNTO BAJA: 1 petición GET a photon.komoot.io/api (8 resultados, ~2-4 KB) y, solo si no encaja, 1 más con la calle y el número. Ninguna llamada a Supabase.
 */
import { lugarDeFeature, sinTildes, soloDeLaCiudad, type LugarPhoton } from './buscarLugarPhoton'
import type { Coordinates } from './types'

export interface PuntoHallado {
  lat: number
  lng: number
}

type Feature = Parameters<typeof lugarDeFeature>[0]

/** Palabras que no distinguen una dirección de otra. */
const GENERICAS = new Set(
  'via viale piazza piazzale largo vicolo corso calle cl av avda avenida plaza paseo carretera camino urbanizacion rua rue street st road rd avenue ave carrer lugar de del la las el los di da dei della delle al y e d l hotel hostal apartamentos apartamento apartment apartments room rooms num numero km s n'.split(' '),
)
/** Un resultado que es un pueblo, un barrio o una región no es una dirección. */
const DEMASIADO_AMPLIO = new Set(['city', 'district', 'locality', 'county', 'state', 'country'])

const palabras = (t: string, fuera: Set<string>) => [...new Set(sinTildes(t).split(/[^a-z0-9]+/).filter((p) => p.length > 1 && !/^\d+$/.test(p) && !GENERICAS.has(p) && !fuera.has(p)))]

/** La dirección sin el código postal ni lo que viene detrás (ciudad, país). */
function antesDelCodigoPostal(direccion: string): string {
  const i = direccion.search(/\b\d{5}\b/)
  return i > 3 ? direccion.slice(0, i) : direccion
}

const numeroDePortal = (direccion: string) => /\b(\d{1,4})\b/.exec(antesDelCodigoPostal(direccion))?.[1] ?? null

/** Pura: ¿se parecen lo suficiente? Más de la mitad de las palabras propias de la más corta. */
function seParecen(escrita: string[], hallada: string[]): boolean {
  if (escrita.length === 0 || hallada.length === 0) return false
  const comunes = hallada.filter((p) => escrita.includes(p)).length
  return comunes / Math.min(escrita.length, hallada.length) > 0.5
}

/** Pura (la prueba la usa): de los resultados de Photon, el que es esa dirección y está cerca del destino; si ninguno, null. Primero el portal exacto, luego la calle, luego el sitio con ese nombre. */
export function elegirPunto(direccion: string, ciudad: string, features: Feature[], referencias: Coordinates[]): PuntoHallado | null {
  if (referencias.length === 0) return null
  const fuera = new Set(sinTildes(ciudad).split(/[^a-z0-9]+/).filter(Boolean))
  const escrita = palabras(antesDelCodigoPostal(direccion), fuera)
  const portal = numeroDePortal(direccion)
  const candidatos = features.flatMap((f) => {
    const l = lugarDeFeature(f)
    const p = f.properties ?? {}
    if (!l || DEMASIADO_AMPLIO.has(p.type ?? '') || soloDeLaCiudad([l as LugarPhoton], referencias).length === 0) return []
    const calle = seParecen(escrita, palabras(p.street ?? (p.osm_key === 'highway' ? (p.name ?? '') : ''), fuera))
    const nombre = seParecen(escrita, palabras(p.name ?? '', fuera))
    if (!calle && !nombre) return []
    const nota = calle && portal && p.housenumber?.split(/\D/)[0] === portal ? 3 : calle ? 2 : 1
    return [{ nota, punto: { lat: l.lat, lng: l.lng } }]
  })
  return candidatos.sort((a, b) => b.nota - a.nota)[0]?.punto ?? null
}

/** Lo que se le pregunta a Photon: la dirección entera y, si no encaja, solo la calle y el número con la ciudad. */
export function consultasDe(direccion: string, ciudad: string): string[] {
  const entera = sinTildes(direccion)
  const trozos = sinTildes(antesDelCodigoPostal(direccion)).split(/[,;·\n]/).map((t) => t.trim()).filter(Boolean)
  const i = trozos.findIndex((t) => /\d/.test(t))
  const calle = i < 0 ? (trozos[0] ?? '') : /^\d+\s*[a-z]?$/.test(trozos[i]) && i > 0 ? `${trozos[i - 1]} ${trozos[i]}` : trozos[i]
  const corta = `${calle} ${sinTildes(ciudad.split(',')[0] ?? '')}`.trim()
  return corta && corta !== entera ? [entera, corta] : [entera]
}

const memoria = new Map<string, Promise<PuntoHallado | null>>()

/** El punto de una dirección, cerca del destino, o null (no se encuentra, queda lejos o no hay conexión). */
export function puntoDeLaDireccion(direccion: string, ciudad: string, referencias: Coordinates[]): Promise<PuntoHallado | null> {
  const texto = direccion.replace(/\s+/g, ' ').trim()
  const centro = referencias[0]
  if (texto.length < 5 || !centro) return Promise.resolve(null)
  const clave = `${sinTildes(texto)}|${centro.lat.toFixed(2)},${centro.lng.toFixed(2)}`
  const guardado = memoria.get(clave)
  if (guardado) return guardado
  const pedida = (async () => {
    const m = 0.27 // ~30 km
    const lats = referencias.map((r) => r.lat)
    const lngs = referencias.map((r) => r.lng)
    const bbox = [Math.min(...lngs) - m, Math.min(...lats) - m, Math.max(...lngs) + m, Math.max(...lats) + m].map((n) => n.toFixed(4)).join(',')
    for (const q of consultasDe(texto, ciudad)) {
      const r = await fetch(`https://photon.komoot.io/api/?${new URLSearchParams({ q, limit: '8', bbox, lat: String(centro.lat), lon: String(centro.lng) }).toString()}`)
      if (!r.ok) throw new Error('photon')
      const j = (await r.json()) as { features?: Feature[] }
      const punto = elegirPunto(texto, ciudad, j.features ?? [], referencias)
      if (punto) return punto
    }
    return null
  })().catch(() => {
    memoria.delete(clave) // sin conexión: se podrá volver a intentar
    return null
  })
  memoria.set(clave, pedida)
  return pedida
}
