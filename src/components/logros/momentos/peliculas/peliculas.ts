/**
 * (V111h) LAS PELÍCULAS DE LOS EMBLEMAS OCULTOS: 14 de Roma (Design: «Emblemas Roma - paquete para Code») y, desde la V112f, 11 de Lanzarote («Emblemas Lanzarote - paquete para Code»).
 * Cada una es un `.js` que dibuja 40 s en un <canvas> (sin dependencias) y un `.mp3` con su sonido. Se cargan SOLO al abrir la película (nunca todas a la vez):
 * el `.js` es un trozo aparte del paquete y el `.mp3` está en `public/peliculas/<destino>/` (no pasa por el service worker ni por el estudio de sonidos).
 * Los textos del final (¡Has descubierto…!, título, frase, lugar y [Seguir]) los pone la app (`PeliculaDeEmblema.tsx`), no el canvas.
 */

export interface MomentosDePelicula {
  espera: number
  estalla: number
  naceLuz: number
  emblema: number
  textosApp: number
  fin: number
}
/** Dónde va el emblema en cada imagen, en píxeles del canvas (centro `x`, `y` y ancho `tam` de su caja de 600×600). */
export interface HuecoDeEmblema {
  visible: boolean
  x?: number
  y?: number
  tam?: number
  segundos?: number
}
export interface PeliculaCreada {
  dibujar: (segundo: number) => void
  parar: () => void
  duracion: number
  momentos: MomentosDePelicula
}
export interface ModuloDePelicula {
  crearPelicula: (canvas: HTMLCanvasElement, opciones?: { onHueco?: (h: HuecoDeEmblema) => void; ajustes?: Record<string, unknown> }) => PeliculaCreada
  EMBLEMA: string
  MOMENTOS: MomentosDePelicula
  AJUSTES: Record<string, unknown>
}

/** (V112f) Los destinos con películas: cada uno tiene su carpeta de `.js` (aquí) y de `.mp3` (`public/peliculas/<destino>/`). */
export type DestinoDePelicula = 'roma' | 'lanzarote'

/** id del emblema (el de la app) → su archivo. */
export const ARCHIVO_DE_PELICULA: Record<string, string> = {
  coliseo: 'coliseo',
  foro_romano: 'foro-romano',
  museos_vaticanos: 'museos-vaticanos',
  plaza_san_pedro: 'plaza-san-pedro',
  basilica_san_pedro: 'basilica-san-pedro',
  panteon: 'panteon',
  fontana_de_trevi: 'fontana-de-trevi',
  boca_de_la_verdad: 'boca-de-la-verdad',
  ojo_cerradura: 'ojo-cerradura',
  catacumbas: 'catacumbas',
  plaza_de_espana: 'plaza-de-espana',
  castillo_de_santangelo: 'castillo-de-santangelo',
  madrugador: 'madrugador',
  nocturno: 'nocturno',
  // (V112f) Lanzarote: los ids son los de `data/logros/lanzarote.json › emblemas` (el Madrugador de Lanzarote es `lz_madrugador`; `madrugador` es el de Roma).
  timanfaya: 'timanfaya',
  jameos: 'jameos-del-agua',
  cueva_de_los_verdes: 'cueva-de-los-verdes',
  mirador_del_rio: 'mirador-del-rio',
  fundacion_manrique: 'fundacion-cesar-manrique',
  el_golfo: 'el-golfo',
  la_geria: 'la-geria',
  la_graciosa: 'la-graciosa',
  papagayo: 'papagayo',
  lz_madrugador: 'madrugador-lanzarote',
  atardecer_atlantico: 'atardecer-atlantico',
}
/** Los ids de las películas de Lanzarote; todo lo demás con película es de Roma. */
export const EMBLEMAS_DE_LANZAROTE: readonly string[] = ['timanfaya', 'jameos', 'cueva_de_los_verdes', 'mirador_del_rio', 'fundacion_manrique', 'el_golfo', 'la_geria', 'la_graciosa', 'papagayo', 'lz_madrugador', 'atardecer_atlantico']
export const destinoDePelicula = (id: string): DestinoDePelicula => (EMBLEMAS_DE_LANZAROTE.includes(id) ? 'lanzarote' : 'roma')
export const EMBLEMAS_CON_PELICULA: readonly string[] = Object.keys(ARCHIVO_DE_PELICULA)
export const tienePelicula = (id: string): boolean => EMBLEMAS_CON_PELICULA.includes(id)

/* Cada import es un trozo aparte: Vite lo baja solo al llamarlo. Los `.js` del paquete no llevan tipos. */
const CARGADORES: Record<string, () => Promise<ModuloDePelicula>> = {
  coliseo: () => import('./roma/coliseo.js'),
  foro_romano: () => import('./roma/foro-romano.js'),
  museos_vaticanos: () => import('./roma/museos-vaticanos.js'),
  plaza_san_pedro: () => import('./roma/plaza-san-pedro.js'),
  basilica_san_pedro: () => import('./roma/basilica-san-pedro.js'),
  panteon: () => import('./roma/panteon.js'),
  fontana_de_trevi: () => import('./roma/fontana-de-trevi.js'),
  boca_de_la_verdad: () => import('./roma/boca-de-la-verdad.js'),
  ojo_cerradura: () => import('./roma/ojo-cerradura.js'),
  catacumbas: () => import('./roma/catacumbas.js'),
  plaza_de_espana: () => import('./roma/plaza-de-espana.js'),
  castillo_de_santangelo: () => import('./roma/castillo-de-santangelo.js'),
  madrugador: () => import('./roma/madrugador.js'),
  nocturno: () => import('./roma/nocturno.js'),
  timanfaya: () => import('./lanzarote/timanfaya.js'),
  jameos: () => import('./lanzarote/jameos-del-agua.js'),
  cueva_de_los_verdes: () => import('./lanzarote/cueva-de-los-verdes.js'),
  mirador_del_rio: () => import('./lanzarote/mirador-del-rio.js'),
  fundacion_manrique: () => import('./lanzarote/fundacion-cesar-manrique.js'),
  el_golfo: () => import('./lanzarote/el-golfo.js'),
  la_geria: () => import('./lanzarote/la-geria.js'),
  la_graciosa: () => import('./lanzarote/la-graciosa.js'),
  papagayo: () => import('./lanzarote/papagayo.js'),
  lz_madrugador: () => import('./lanzarote/madrugador-lanzarote.js'),
  atardecer_atlantico: () => import('./lanzarote/atardecer-atlantico.js'),
}

export const cargarPelicula = (id: string): Promise<ModuloDePelicula> => {
  const c = CARGADORES[id]
  if (!c) return Promise.reject(new Error(`Sin película para ${id}`))
  return c()
}
export const urlDelSonidoDePelicula = (id: string): string => `/peliculas/${destinoDePelicula(id)}/${ARCHIVO_DE_PELICULA[id]}.mp3`
