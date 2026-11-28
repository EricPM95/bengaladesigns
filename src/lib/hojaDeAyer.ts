import type { Stop } from './types'

/**
 * (V84, hoja H6 de la mañana: «Ayer tenías N sitios sin marcar») Las dos cuentas puras de la hoja (sin React, para poder probarlas): cómo se nombran los sitios y qué foto del álbum es la de cada sitio.
 */
const norm = (x: string): string => x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

/** «A, B y C» / «A, B, C y 2 más» (los tres primeros y cuántos quedan). */
export function nombresParaLaHoja(nombres: string[]): string {
  const ver = nombres.slice(0, 3)
  const resto = nombres.length - ver.length
  if (resto > 0) return `${ver.join(', ')} y ${resto} más`
  if (ver.length <= 1) return ver.join('')
  return `${ver.slice(0, -1).join(', ')} y ${ver[ver.length - 1]}`
}

/** La foto del álbum de ese sitio (la de ayer primero), por el nombre de la parada; sin foto suya, null. */
export function fotoDelSitioEnElAlbum<T extends { dayNumber: number; stopName: string | null }>(fotos: T[], parada: Pick<Stop, 'name'>, diaDeAyer: number): T | null {
  const mismas = fotos.filter((f) => f.stopName && norm(f.stopName) === norm(parada.name))
  return mismas.find((f) => f.dayNumber === diaDeAyer) ?? mismas[0] ?? null
}

/** Mismo criterio de nombres para comparar una foto con su parada. */
export const mismoNombre = (a: string, b: string): boolean => norm(a) === norm(b)
