/**
 * (V130d §2) «LO QUE TE QUEDÓ POR VER»: hasta 5 sitios para el último día. Salen de «Lugares pendientes» y, después, de lo imprescindible del destino (nivel 1) que ni se ha visto ni está puesto
 * en un día que aún está por llegar. Pura: no pregunta nada; vale para todos los destinos y en las dos formas de crear un viaje.
 */
import type { DestinationPlace } from './destinationPlacesApi'
import type { Pendiente } from './hoyPendientes'
import { claveDeSitio } from './reorganizarMinimo'
import type { Route, Stop } from './types'

export const MAXIMO_DE_SITIOS = 5

export type LoQueQuedo = { clave: string; nombre: string; minutos: number } & ({ de: 'pendientes'; pendiente: Pendiente } | { de: 'imprescindible'; sitio: DestinationPlace })

/** «45 min», «1 h», «1 h 30». */
export function duracionCorta(min: number): string {
  if (min < 60) return `${min} min`
  return min % 60 === 0 ? `${min / 60} h` : `${Math.floor(min / 60)} h ${min % 60}`
}

const nombresDe = (s: Stop): string[] => [s.name, ...(s.fullName ? [s.fullName] : [])].map(claveDeSitio)

/** `desdeDia` = el número del día de hoy (0 antes del viaje: todo está por llegar). */
export function loQueTeQuedo(p: { route: Route; pendientes: Pendiente[]; sitios: DestinationPlace[]; desdeDia: number }): LoQueQuedo[] {
  const { route, pendientes, sitios, desdeDia } = p
  const salida: LoQueQuedo[] = []
  const dichos = new Set<string>()
  // Lo visto, y lo que ya está puesto en un día que todavía no ha pasado (incluido el último): no «se ha quedado».
  const puestos = new Set(
    route.days.flatMap((d) => d.stops.filter((s) => !s.isArrival && !s.isBreak && (s.checkedInAt || (d.dayNumber >= desdeDia && !s.saltada))).flatMap(nombresDe)),
  )
  for (const pendiente of pendientes) {
    const clave = claveDeSitio(pendiente.stop.name)
    if (dichos.has(clave) || pendiente.stop.reservedId) continue
    dichos.add(clave)
    salida.push({ clave, nombre: pendiente.stop.name, minutos: pendiente.stop.durationMinutes || 60, de: 'pendientes', pendiente })
  }
  const grandes = sitios
    .filter((s) => s.level === 1 && s.kind !== 'restaurant' && !s.solo_entradas)
    .sort((a, b) => (a.essential_rank ?? 999) - (b.essential_rank ?? 999) || (a.order ?? 999) - (b.order ?? 999))
  for (const sitio of grandes) {
    const clave = claveDeSitio(sitio.name)
    if (dichos.has(clave) || puestos.has(clave)) continue
    dichos.add(clave)
    salida.push({ clave, nombre: sitio.name, minutos: sitio.duration_min ?? 60, de: 'imprescindible', sitio })
  }
  return salida.slice(0, MAXIMO_DE_SITIOS)
}

export const lineaDe = (l: LoQueQuedo): string => `${l.de === 'pendientes' ? 'Lo dejaste en pendientes' : 'Imprescindible · aún no lo has visto'} · ${duracionCorta(l.minutos)}`
