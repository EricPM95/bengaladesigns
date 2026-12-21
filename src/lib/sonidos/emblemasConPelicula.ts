import { EMBLEMAS_CON_PELICULA } from '../../components/logros/momentos/peliculas/peliculas'

/**
 * (V111h §7) Los 14 emblemas ocultos de Roma suenan con el `.mp3` de SU película: no suena además el sonido del emblema del estudio (se pisarían).
 * El estudio no se toca: sus sonidos siguen guardados y dentro de su visor suenan como siempre. Pompeya y Lanzarote siguen con el de siempre.
 */
export function sinSonidoDeEmblema(sonido: string, momentos: { tipo?: string; id?: unknown }[]): boolean {
  // Dentro del visor del estudio suena como siempre (para seguir afinándolo).
  if (typeof window !== 'undefined' && (window as unknown as { __estudioVisor?: unknown }).__estudioVisor) return false
  return sonido === 'emblema' && momentos.some((m) => m?.tipo === 'emblema' && EMBLEMAS_CON_PELICULA.includes(String(m.id ?? '')))
}
