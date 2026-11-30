/**
 * LA MATEMÁTICA DEL MAPA PLANO (V85, Design «Pasaporte Mapa Plano»): funciones puras, sin React ni canvas (se prueban en `scripts/destino/pruebaV85.mjs`).
 * El mapa es equirectangular: la x es la longitud y la y la latitud, `k` píxeles por grado. La «vista» es el punto del mundo que queda en el centro de la pantalla y cuánto está acercado.
 * Todo se calcula en las coordenadas LOCALES de la pantalla del mapa (la que se ve siempre en horizontal), que en un móvil en vertical es la pantalla GIRADA 90 grados.
 */
import type { PaginaDePasaporte } from '../api'
import type { Pais } from '../paises'
import { colorDePais } from '../colorDePais.ts'

export interface Vista {
  /** Longitud del centro de la pantalla. */
  cx: number
  /** Latitud del centro de la pantalla. */
  cy: number
  /** Píxeles (css) por grado. */
  k: number
}
export interface Caja {
  lng0: number
  lat0: number
  lng1: number
  lat1: number
}

/** El mundo que se enseña: sin la Antártida (el borde de abajo) y sin el último trozo del Ártico (el de arriba). */
export const LAT_NORTE = 84
export const LAT_SUR = -58
export const K_MAXIMO = 90

/** (V86b) Los colores de los países visitados: los de Design (PM2), en UNA tabla para todos los mapas (`../colorDePais.ts`). */

/** Dónde están los destinos que ya tienen sello (los del pasaporte de siempre, más los de la demo); un destino nuevo añade aquí su punto o sale por `cargarDestinosCurados`. */
export const COORDENADAS_DE_DESTINO: Record<string, { lat: number; lng: number }> = {
  roma: { lat: 41.9, lng: 12.5 },
  lanzarote: { lat: 29.0, lng: -13.6 },
  pisa: { lat: 43.72, lng: 10.4 },
  venecia: { lat: 45.44, lng: 12.32 },
  napoles: { lat: 40.85, lng: 14.27 },
  florencia: { lat: 43.77, lng: 11.26 },
  paris: { lat: 48.86, lng: 2.35 },
  madrid: { lat: 40.42, lng: -3.7 },
  barcelona: { lat: 41.39, lng: 2.17 },
  sevilla: { lat: 37.39, lng: -5.98 },
  londres: { lat: 51.51, lng: -0.13 },
  'nueva-york': { lat: 40.71, lng: -74.0 },
  tokio: { lat: 35.68, lng: 139.69 },
}

export interface DestinoDelMapa {
  clave: string
  nombre: string
  lat: number
  lng: number
}
export interface PaisDelMapa {
  iso: string
  nombre: string
  color: string
  lat: number
  lng: number
  /** País tan pequeño que no sale en el mapa (el Vaticano, Mónaco…). */
  pequeno: boolean
  destinos: DestinoDelMapa[]
}

/** El nombre corto con que sale un destino en el mapa (la página del Vaticano dice «Ciudad del Vaticano»). */
const nombreDelDestino = (iso: string, ciudad: string): string => (iso === 'va' ? 'Vaticano' : ciudad)

/**
 * LOS PAÍSES DEL MAPA, con los MISMOS datos del pasaporte (`/api/logros/pasaporte2`): cada página que no es «por conseguir» y tiene su código es un país visitado, con los destinos de sus sellos de viaje
 * (sin repetir: volver a Roma no es otro destino). Cada uno lleva SU color y SU punto (el centro del país del catálogo; los países pequeños, el suyo). `coordenadas`: dónde está cada destino.
 */
export function paisesDelMapa(paginas: PaginaDePasaporte[], catalogo: Pais[], coordenadas: Record<string, { lat: number; lng: number }> = COORDENADAS_DE_DESTINO): PaisDelMapa[] {
  const porIso = new Map(catalogo.map((p) => [p.i, p]))
  const salida: PaisDelMapa[] = []
  const vistos = new Set<string>()
  // (V86b) El color de cada país es el de su lugar en esta lista (la misma que usan el globo del Perfil y la bola de «La vuelta al mundo»).
  const orden = [...new Set(paginas.filter((p) => p.estado !== 'por_conseguir' && p.iso).map((p) => p.iso as string))]
  paginas.forEach((pg) => {
    if (pg.estado === 'por_conseguir' || !pg.iso || vistos.has(pg.iso)) return
    const c = porIso.get(pg.iso)
    if (!c) return
    vistos.add(pg.iso)
    const destinos: DestinoDelMapa[] = []
    for (const s of pg.sellos) {
      if (s.vacio || destinos.some((d) => d.clave === s.destino)) continue
      // Los países pequeños (el Vaticano) llevan su punto; el resto, el de su destino.
      const p = c.p === 1 ? { lat: c.lat, lng: c.lng } : coordenadas[s.destino]
      if (p) destinos.push({ clave: s.destino, nombre: nombreDelDestino(pg.iso, s.ciudad), lat: p.lat, lng: p.lng })
    }
    salida.push({ iso: pg.iso, nombre: c.n, color: colorDePais(pg.iso, orden), lat: c.lat, lng: c.lng, pequeno: c.p === 1, destinos })
  })
  return salida
}

/** Cuántos destinos tiene un país (los sellos de viaje distintos): la cifra que lleva su bandera si es más de uno. */
export const nDestinosDe = (p: PaisDelMapa): number => p.destinos.length

/* ---------------------------------------------------------------- La vista ---------------------------------------------------------------- */

/** El menor acercamiento: el mundo cabe de lado a lado y de arriba abajo. */
export const kMinimo = (W: number, H: number): number => Math.max(W / 360, H / (LAT_NORTE - LAT_SUR))

const entre = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** Deja la vista dentro del mundo: ni más lejos que el mapa entero ni más allá de sus bordes. */
export function limitar(v: Vista, W: number, H: number): Vista {
  const k = entre(v.k, kMinimo(W, H), K_MAXIMO)
  const mitadX = W / (2 * k)
  const mitadY = H / (2 * k)
  const cx = mitadX >= 180 ? 0 : entre(v.cx, -180 + mitadX, 180 - mitadX)
  const norte = LAT_NORTE
  const sur = LAT_SUR
  const cy = mitadY * 2 >= norte - sur ? (norte + sur) / 2 : entre(v.cy, sur + mitadY, norte - mitadY)
  return { cx, cy, k }
}

/** Dónde cae un punto del mundo en la pantalla. */
export const aPantalla = (v: Vista, W: number, H: number, lng: number, lat: number): [number, number] => [(lng - v.cx) * v.k + W / 2, (v.cy - lat) * v.k + H / 2]
/** Qué punto del mundo hay bajo un punto de la pantalla. */
export const aMundo = (v: Vista, W: number, H: number, x: number, y: number): { lng: number; lat: number } => ({ lng: v.cx + (x - W / 2) / v.k, lat: v.cy - (y - H / 2) / v.k })

/** La vista de partida: el mundo entero, centrado un poco al norte (que se vea Europa y América, no el mar del sur). */
export const vistaDelMundo = (W: number, H: number): Vista => limitar({ cx: 8, cy: 16, k: kMinimo(W, H) }, W, H)

/** La vista que enseña una caja entera con un margen (`aire`: la parte de pantalla que se deja libre alrededor). */
export function vistaParaCaja(c: Caja, W: number, H: number, aire = 0.22, kTope = K_MAXIMO): Vista {
  const dx = Math.max(0.2, c.lng1 - c.lng0)
  const dy = Math.max(0.2, c.lat1 - c.lat0)
  const k = Math.min(kTope, (W * (1 - aire)) / dx, (H * (1 - aire)) / dy)
  return limitar({ cx: (c.lng0 + c.lng1) / 2, cy: (c.lat0 + c.lat1) / 2, k }, W, H)
}

/** La caja del mundo que se ve ahora (con `margen` extra alrededor, en partes de pantalla). */
export function cajaVisible(v: Vista, W: number, H: number, margen = 0): Caja {
  const mx = (W / v.k / 2) * (1 + 2 * margen)
  const my = (H / v.k / 2) * (1 + 2 * margen)
  return { lng0: v.cx - mx, lng1: v.cx + mx, lat0: v.cy - my, lat1: v.cy + my }
}

/** Zoom con dos dedos: el punto del mundo bajo el punto medio se queda donde está. */
export function zoomAlrededorDe(v: Vista, W: number, H: number, px: number, py: number, k2: number): Vista {
  const p = aMundo(v, W, H, px, py)
  const k = entre(k2, kMinimo(W, H), K_MAXIMO)
  return limitar({ cx: p.lng - (px - W / 2) / k, cy: p.lat + (py - H / 2) / k, k }, W, H)
}

/* ---------------------------------------------------------------- Las banderas y los círculos ---------------------------------------------------------------- */

export interface Punto {
  id: string
  x: number
  y: number
}
export interface Grupo {
  x: number
  y: number
  miembros: Punto[]
}
/**
 * Junta lo que se pisa (como el dibujo): cada punto se une al primer grupo cuyo centro queda a menos de `umbral` píxeles, y el centro del grupo pasa a ser el punto medio de sus miembros.
 * Con más acercamiento los puntos se alejan y los grupos se deshacen solos.
 */
export function agrupar(puntos: Punto[], umbral: number): Grupo[] {
  const grupos: Grupo[] = []
  for (const p of puntos) {
    const g = grupos.find((x) => Math.hypot(x.x - p.x, x.y - p.y) < umbral)
    if (g) {
      g.miembros.push(p)
      g.x = g.miembros.reduce((s, z) => s + z.x, 0) / g.miembros.length
      g.y = g.miembros.reduce((s, z) => s + z.y, 0) / g.miembros.length
    } else grupos.push({ x: p.x, y: p.y, miembros: [p] })
  }
  return grupos
}

/** El radio (css) de un círculo de varios países: grande con el mundo entero, más pequeño al acercar (PM2 contra PM2b). */
export const radioDeGrupo = (k: number): number => (k < 6 ? 13 : 10)

/** Lo que se pisan, en píxeles: dos monedas de 21 px con un poco de aire. */
export const UMBRAL_DE_BANDERAS = 24

/* ---------------------------------------------------------------- La pantalla girada ---------------------------------------------------------------- */

/** ¿Hay que girar la pantalla del mapa? Solo si el móvil está en vertical (más alto que ancho): en horizontal sale normal. Nunca se gira dos veces: manda solo el tamaño de la ventana. */
export const hayQueGirar = (anchoVentana: number, altoVentana: number): boolean => altoVentana > anchoVentana

/** El tamaño de la pantalla del mapa (siempre en horizontal) para una ventana. */
export const tamanoDelMapa = (anchoVentana: number, altoVentana: number): { W: number; H: number; girado: boolean } => {
  const girado = hayQueGirar(anchoVentana, altoVentana)
  return girado ? { W: altoVentana, H: anchoVentana, girado } : { W: anchoVentana, H: altoVentana, girado }
}

/**
 * De un punto de la ventana (donde tocan los dedos) a un punto de la pantalla del mapa. Con la pantalla girada 90° (`rotate(90deg)` con el borde derecho de la ventana como arriba),
 * el punto local es (y, anchoVentana − x); sin girar, es el mismo.
 */
export const aLocal = (girado: boolean, anchoVentana: number, x: number, y: number): [number, number] => (girado ? [y, anchoVentana - x] : [x, y])
/** Lo contrario: de un punto de la pantalla del mapa a la ventana. */
export const aVentana = (girado: boolean, anchoVentana: number, lx: number, ly: number): [number, number] => (girado ? [anchoVentana - ly, lx] : [lx, ly])

/** La caja de un conjunto de puntos (para acercar el mapa a un grupo de países). */
export function cajaDePuntos(ps: Array<{ lat: number; lng: number }>, extra = 0): Caja {
  const lats = ps.map((p) => p.lat)
  const lngs = ps.map((p) => p.lng)
  return { lng0: Math.min(...lngs) - extra, lng1: Math.max(...lngs) + extra, lat0: Math.min(...lats) - extra, lat1: Math.max(...lats) + extra }
}

/** Distancia entre dos puntos, en km (para decidir qué destinos quedan lejos de su país y van en un recuadro). */
export function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = (g: number) => (g * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Un destino que queda a más de esto de su país (Canarias respecto a la península) va en un recuadro aparte. */
export const KM_PARA_RECUADRO = 1000

/**
 * Los destinos de un país: los que están cerca de su punto van en el mapa y los que quedan lejos (Lanzarote) en recuadros, uno por zona (los que están a menos de 400 km entre sí comparten recuadro).
 * `centro`: el punto del país con el que se mide la distancia (el centro de la caja con que se acerca el mapa).
 */
export function repartirDestinos(destinos: DestinoDelMapa[], centro: { lat: number; lng: number }): { cerca: DestinoDelMapa[]; recuadros: DestinoDelMapa[][] } {
  const cerca: DestinoDelMapa[] = []
  const recuadros: DestinoDelMapa[][] = []
  for (const d of destinos) {
    if (distanciaKm(d, centro) <= KM_PARA_RECUADRO) cerca.push(d)
    else {
      const r = recuadros.find((g) => distanciaKm(g[0], d) < 400)
      if (r) r.push(d)
      else recuadros.push([d])
    }
  }
  return { cerca, recuadros }
}
