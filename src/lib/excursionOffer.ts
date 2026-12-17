import type { DayPlan, Route } from './types'

/**
 * Los días donde puede ir una excursión («¿Dónde la ponemos?»): nunca el de llegada ni el de vuelta, cada uno UNA sola vez (V106b).
 * Con día de vuelta aparte (`isReturnLeg`, el día sintético de vuelta) ese ya es el último: solo se quita el de llegada (Roma 21–25: 22, 23 y 24).
 * Sin él, el último día de la ruta es el de vuelta y se quita también. Un día que ya es una excursión se puede cambiar por otra.
 */
export function excursionTargetDays(route: Route): DayPlan[] {
  const hayDiaDeVuelta = route.days.some((day) => day.isReturnLeg)
  const ciudad = route.days.filter((day) => !day.isReturnLeg)
  if (ciudad.length === 0) return []
  const sinLlegada = ciudad.slice(1)
  return hayDiaDeVuelta ? sinLlegada : sinLlegada.slice(0, -1)
}
