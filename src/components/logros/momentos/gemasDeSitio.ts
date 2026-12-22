import type { Momento } from '../../../lib/logros'

/**
 * (V113c §2, Eric) LAS GEMAS QUE YA SALIERON EN LA TARJETA PEQUEÑA, apuntadas por sitio. «Lo que has ganado en…» enseña SIEMPRE todo lo ganado en ese sitio: si la gema llegó antes (por [Visto]) y la foto con el emblema llega después, esa gema
 * también sale en el resumen (animada, como las demás). Solo en el móvil (localStorage, sin consulta a Supabase); caduca a las 12 h.
 */
const CLAVE_GEMAS_DE_SITIO = 'jutrip.gemasDeSitio.v1'
const CADUCA_MS = 12 * 3600 * 1000
interface GemaApuntada { en: number; m: Momento }
const leerGemasApuntadas = (): GemaApuntada[] => {
  try {
    const l = JSON.parse(window.localStorage.getItem(CLAVE_GEMAS_DE_SITIO) ?? '[]') as GemaApuntada[]
    return Array.isArray(l) ? l.filter((g) => g && typeof g.en === 'number' && Date.now() - g.en < CADUCA_MS && g.m) : []
  } catch {
    return []
  }
}
export const claveDeGema = (m: Momento): string => `${String(m.coleccion ?? '')}|${((m.sitios as string[] | undefined) ?? []).join(',')}`
export function apuntarGemasDeSitio(momentos: Momento[]): void {
  try {
    const nuevas = momentos.filter((m) => m.tipo === 'suma')
    if (nuevas.length === 0) return
    const hay = leerGemasApuntadas().filter((g) => !nuevas.some((m) => claveDeGema(m) === claveDeGema(g.m)))
    window.localStorage.setItem(CLAVE_GEMAS_DE_SITIO, JSON.stringify([...hay, ...nuevas.map((m) => ({ en: Date.now(), m }))].slice(-20)))
  } catch {
    /* sin almacenamiento: la gema solo sale donde salió */
  }
}
/** Las gemas ya enseñadas abajo que son de alguno de estos sitios (ids de sitio). */
export function gemasApuntadasDe(sitios: string[]): Momento[] {
  if (typeof window === 'undefined' || sitios.length === 0) return []
  return leerGemasApuntadas().map((g) => g.m).filter((m) => ((m.sitios as string[] | undefined) ?? []).some((s) => sitios.includes(s)))
}
