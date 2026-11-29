import type { Excursion, Route } from './types'
import { useRouteStore } from '../store/useRouteStore'
import { logrosActivos, demoActivo } from './logros'
import { useSyncStore } from '../store/useSyncStore'

/**
 * (V86 §4) «SE GUARDA LA VISITA»: cada excursión hecha ([He terminado] de una organizada) queda apuntada en la cuenta (dentro del viaje, `route.excursionesHechas`, sin migración) con su fecha y sus sitios,
 * aunque hoy no dé nada: servirá para dar los logros cuando lleguen sus destinos. Una por día y fecha (repetir [He terminado] no la duplica).
 */
export interface ExcursionHecha {
  id: string
  dayId: string
  fecha: string
  nombre: string
  sitios: string[]
}

const quitaY = (t: string) => t.replace(/^\s*(?:y|e)\s+/i, '').trim()

/** Los sitios de una excursión («Pompeya y Sorrento» → Pompeya, Sorrento; «La Graciosa» → La Graciosa). Sin partes de nombre, el nombre entero. */
export function sitiosDeLaExcursion(excursion: Pick<Excursion, 'page' | 'title'> | null | undefined, nombre: string): string[] {
  const partes = [excursion?.page?.nameDestination ?? '', ...(excursion?.page?.nameAfter ? quitaY(excursion.page.nameAfter).split(/\s+y\s+|\s*,\s*/i) : [])].map((t) => t.trim()).filter(Boolean)
  const lista = partes.length > 0 ? partes : [nombre.trim()].filter(Boolean)
  return [...new Set(lista)]
}

/** La visita guardada de ese día, si la hay. */
export const excursionHechaDe = (route: Pick<Route, 'excursionesHechas'> | null | undefined, dayId: string, fecha: string): ExcursionHecha | null =>
  route?.excursionesHechas?.find((h) => h.dayId === dayId && h.fecha === fecha) ?? null

/**
 * [He terminado] en una excursión organizada: guarda la visita en la cuenta y la manda por el flujo del «visto» (colección, Reto del día y EXP de los sitios que existan en la app).
 * Consultas a Supabase: la visita va dentro del viaje que ya se guarda (0 peticiones nuevas); el «visto» es el de siempre (una petición por sitio, una sola vez por excursión y día).
 */
export function alTerminarLaExcursion(p: { route: Route; dayId: string; fecha: string; excursion: Pick<Excursion, 'id' | 'page' | 'title'> | null; nombre: string }): void {
  const sitios = sitiosDeLaExcursion(p.excursion, p.nombre)
  const id = p.excursion?.id ?? p.dayId
  const nueva = !excursionHechaDe(p.route, p.dayId, p.fecha)
  useRouteStore.getState().anotarExcursionHecha({ id, dayId: p.dayId, fecha: p.fecha, nombre: p.nombre, sitios })
  if (!nueva) return
  const tripId = useSyncStore.getState().activeTripId ?? (demoActivo() ? p.route.id : null)
  if (!logrosActivos() || !tripId) return
  // Carga perezosa: el flujo del «visto» no entra en el trozo de arranque.
  void import('../components/logros/visto/VistoFlujo').then((m) => m.procesarVistoDeExcursion({ tripId, excursionId: id, fecha: p.fecha, sitios }))
}
