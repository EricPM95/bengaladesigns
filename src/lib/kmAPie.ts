import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { numberedStopsOf } from './stopKind'
import type { DayPlan } from './types'

/** Km andando de un día: en coche, los tramos que el motor marca «a pie»; si no, la línea recta entre paradas seguidas con el rodeo de la ciudad (la misma cuenta que `estimatedWalkMinutes`). */
export function kmAPie(dia: DayPlan): number {
  const paradas = numberedStopsOf(dia).filter((s) => !s.saltada)
  if (dia.coche?.activo) return paradas.reduce((m, s) => m + (s.trayectoCoche?.modo === ('walk' as never) ? (s.trayectoCoche?.minutos ?? 0) * 80 : 0), 0) / 1000
  const con = paradas.filter((s) => hasRealCoordinates(s.coordinates))
  return con.slice(1).reduce((m, s, i) => m + haversineMeters(con[i].coordinates, s.coordinates) * 1.3, 0) / 1000
}
