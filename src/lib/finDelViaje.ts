/**
 * (V117b §2) El final del viaje visto desde la app: la regla de `shared/viaje/finDelViaje.js` con el reloj del MÓVIL (o la fecha simulada del modo de pruebas). Consultas a Supabase: ninguna.
 */
import { momentoDelFin, momentoDelLibro, momentoDelResumen, yaLlegoDeLaVuelta, yaPaso } from '../../shared/viaje/finDelViaje.js'
import { todayIso } from './dateRange'
import type { Route } from './types'
import { miRutaAhora } from './miVuelo'

export function ahoraDelMovil(simuladaIso?: string | null): { hoy: string; min: number } {
  const d = new Date()
  return { hoy: simuladaIso || todayIso(), min: d.getHours() * 60 + d.getMinutes() }
}

/** ¿Ya ha llegado de la vuelta? (false sin hora de llegada: entonces el viaje termina al cambiar de día) */
export function yaLlegoACasa(route: Route | null | undefined, simuladaIso?: string | null): boolean {
  if (!route) return false
  const a = ahoraDelMovil(simuladaIso)
  return yaLlegoDeLaVuelta(miRutaAhora(route), a.hoy, a.min)
}

const paso = (momento: { fecha: string; min: number } | null, simuladaIso?: string | null): boolean => {
  const a = ahoraDelMovil(simuladaIso)
  return yaPaso(momento, a.hoy, a.min)
}
export const viajeTerminado = (route: Route, simuladaIso?: string | null): boolean => paso(momentoDelFin(miRutaAhora(route)), simuladaIso)
export const tocaElResumen = (route: Route, simuladaIso?: string | null): boolean => paso(momentoDelResumen(miRutaAhora(route)), simuladaIso)
export const tocaElLibro = (route: Route, simuladaIso?: string | null): boolean => paso(momentoDelLibro(miRutaAhora(route)), simuladaIso)
/** Los días que han pasado desde que terminó (negativo si aún no). */
export function diasDesdeElFin(route: Route, simuladaIso?: string | null): number | null {
  const f = momentoDelFin(miRutaAhora(route))
  return f ? Math.round((Date.parse(`${ahoraDelMovil(simuladaIso).hoy}T12:00:00Z`) - Date.parse(`${f.fecha}T12:00:00Z`)) / 86_400_000) : null
}
