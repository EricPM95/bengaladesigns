/**
 * (V90) SITIOS ÚNICOS (Pompeya): un sitio que se visita de una vez y lleva su PROPIO emblema, atado al sitio y no a un destino. Funciones puras (datos en `data/logros/sitios_unicos.json`).
 * Los hechos de estos sitios se guardan con `destino: DESTINO_UNICOS` (así ningún destino los cuenta como suyos: Roma sigue con sus mismos secretos) y se ganan al estar allí: un Visto CERCA del sitio o una foto válida.
 */
// (Sin importar `fotos.js`: este archivo lo carga `motor.js`, que también se usa en el navegador (modo demo), y `fotos.js` lee archivos del servidor.)
function metros(a, b) {
  const R = 6371000
  const rad = (g) => (g * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

export const DESTINO_UNICOS = '_unicos'
export const LOGRO_UNICO = 'sitio_unico'

const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

export const unicosDe = (datos) => datos?.unicos?.sitios ?? {}

/** El sitio único por su id o por su nombre («Pompeya», «Scavi di Pompei»). null si no lo es. */
export function unicoDeNombre(datos, valor) {
  const buscado = sinTildes(valor)
  if (!buscado) return null
  for (const [id, s] of Object.entries(unicosDe(datos))) if (id === buscado || (s.nombres ?? []).some((n) => sinTildes(n) === buscado) || sinTildes(s.nombre) === buscado) return { id, ...s }
  return null
}

/** El sitio único en cuyo radio está una ubicación { lat, lng } (para una foto sin parada). null si en ninguno. */
export function unicoCercaDe(datos, ubicacion) {
  if (!ubicacion || !Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return null
  for (const [id, s] of Object.entries(unicosDe(datos))) if (metros(ubicacion, { lat: s.lat, lng: s.lng }) <= s.radio_m) return { id, ...s }
  return null
}

/** Las coordenadas y el radio de un sitio único, como los quiere `evaluarVisto` / `evaluarFoto`. */
export const infoDeUbicacion = (s) => ({ coords: { lat: s.lat, lng: s.lng }, radio_m: s.radio_m, nombre: s.nombre, sitioId: s.id })

/** ¿Este hecho gana el emblema? Un Visto con ubicación CERCA, o cualquier foto válida; nunca uno deshecho ni «lejos». */
export const hechoGanaUnico = (h) => !h.deshecho_en && h.ubic !== 'lejos' && (h.tipo === 'foto' ? h.valido !== false : h.ubic === 'cerca')

/** Lo que dan los hechos: un `dar(destino, logro, escalon, trip_id, en)` por sitio único ganado, con el primer hecho que lo ganó. */
export function calcularUnicos({ datos, hechos, dar }) {
  const sitios = unicosDe(datos)
  const primero = new Map()
  for (const h of hechos ?? []) {
    if (h.destino !== DESTINO_UNICOS || !sitios[h.sitio] || !hechoGanaUnico(h)) continue
    const previo = primero.get(h.sitio)
    if (!previo || new Date(h.instante) < new Date(previo.instante)) primero.set(h.sitio, h)
  }
  for (const [id, h] of primero) dar('*', LOGRO_UNICO, id, h.trip_id, h.instante)
}
