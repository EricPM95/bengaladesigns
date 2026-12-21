/**
 * (V111h) LAS 14 PELÍCULAS DE LOS EMBLEMAS OCULTOS DE ROMA (Design: «Emblemas Roma - paquete para Code»).
 * Cada una es un `.js` que dibuja 40 s en un <canvas> (sin dependencias) y un `.mp3` con su sonido. Se cargan SOLO al abrir la película (nunca todas a la vez):
 * el `.js` es un trozo aparte del paquete y el `.mp3` está en `public/peliculas/roma/` (no pasa por el service worker ni por el estudio de sonidos).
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
}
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
}

export const cargarPelicula = (id: string): Promise<ModuloDePelicula> => {
  const c = CARGADORES[id]
  if (!c) return Promise.reject(new Error(`Sin película para ${id}`))
  return c()
}
export const urlDelSonidoDePelicula = (id: string): string => `/peliculas/roma/${ARCHIVO_DE_PELICULA[id]}.mp3`
