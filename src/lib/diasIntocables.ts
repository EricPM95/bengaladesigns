import { claveDeSitio } from './sinSitiosRepetidos'
import type { DayPlan, Route } from './types'

/**
 * (P2c, 2) HOY Y LOS DÍAS PASADOS NO SE TOCAN NUNCA cuando se añaden o quitan días durante el viaje: la ruta nueva (la que rehace el motor, o la que se recupera) lleva en su sitio los días intocables
 * TAL COMO ESTABAN (paradas, horas, Vistos, comidas) y solo cambian los de después. Pura (sin React ni almacén).
 *  · Los intocables son los primeros del viaje (hoy y los de antes).
 *  · Nunca un sitio dos veces (V68): si un día de después repite un sitio que ya está en un día intocable, se quita del de después (nunca una parada reservada).
 *  · Si el día de la vuelta era hoy y ahora hay días detrás, deja de ser «el de la vuelta».
 * `detras`: los días que van después de los intocables (por defecto, los de la ruta nueva a partir de esa posición).
 */
export function conLosDiasIntocables(nueva: Route, anterior: Route, intocables: ReadonlySet<string>, quitarParada: (day: DayPlan, stopId: string) => DayPlan, detras?: DayPlan[]): Route {
  const fijos = anterior.days.filter((day) => intocables.has(day.id))
  if (fijos.length === 0) return nueva
  const vistos = new Set(fijos.flatMap((day) => day.stops.map(claveDeSitio).filter((c): c is string => c != null)))
  const ids = new Set(fijos.map((day) => day.id))
  const despues = (detras ?? nueva.days.slice(fijos.length)).map((day) => {
    let limpio = day
    for (const stop of day.stops) {
      const clave = claveDeSitio(stop)
      if (clave && vistos.has(clave) && !stop.reservedId) limpio = quitarParada(limpio, stop.id)
    }
    let id = limpio.id
    while (ids.has(id)) id = `${id}-r`
    ids.add(id)
    return id === limpio.id ? limpio : { ...limpio, id }
  })
  const delante = fijos.map((day) => (despues.length > 0 && day.isReturnLeg ? { ...day, isReturnLeg: undefined } : day))
  const days = [...delante, ...despues].map((day, index) => (day.dayNumber === index + 1 ? day : { ...day, dayNumber: index + 1 }))
  return { ...nueva, days }
}
