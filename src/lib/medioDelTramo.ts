import type { Route } from './types'
import { tripModes, type ArrivalMode } from './arrivalReturn'
import type { LegKind } from './reservasLegs'

/**
 * (V123g) EL MEDIO DE CADA TRAMO, el que se elige en las chapitas de la hoja («Avión · Tren · Bus · Otro»).
 * La autocaravana viaja como coche (mismo motor, sin billete); solo cambian su nombre y su icono (`route.autocaravana`).
 * Puro: la hoja usa `conMedios` para verse con el medio elegido SIN guardar nada; al pulsar [Guardar] el almacén aplica lo mismo.
 */
export type Medio = ArrivalMode | 'autocaravana'
export type Medios = Record<LegKind, Medio>

const OPCION: Record<Medio, string> = { avion: 'avion', tren: 'train', bus: 'bus', ferry: 'ferry', coche: 'own_vehicle', autocaravana: 'own_vehicle' }

export function medioDelTramo(route: Route, kind: LegKind): Medio {
  const modo = tripModes(route)[kind]
  if (modo !== 'coche') return modo
  return (route.autocaravana?.[kind] ?? route.transportContext.vehicle_type === 'camper') ? 'autocaravana' : 'coche'
}

export const mediosDe = (route: Route): Medios => ({ arrival: medioDelTramo(route, 'arrival'), departure: medioDelTramo(route, 'departure') })

/** Lo guardado de un tramo que era de OTRO vehículo: al cambiar de medio se va (el precio, que es de la ida y la vuelta juntas, se queda). */
const VACIO: Record<LegKind, Partial<Route>> = {
  arrival: { arrivalFlightTime: null, arrivalPointId: null, arrivalCodigo: null, arrivalCompania: null, arrivalOtroPunto: null, arrivalOtraHora: null, arrivalEscalas: null, arrivalEquipaje: null },
  departure: { departureFlightTime: null, departurePointId: null, departureCodigo: null, departureCompania: null, departureOtroPunto: null, departureOtraHora: null, departureEscalas: null, departureFechaVista: null, departureEquipaje: null },
}

export function conMedios(route: Route, medios: Medios): Route {
  const antes = mediosDe(route)
  if (antes.arrival === medios.arrival && antes.departure === medios.departure) return route
  const previa = route.transportContext.transport_option
  const ida = OPCION[medios.arrival]
  return {
    ...route,
    ...(antes.arrival !== medios.arrival ? VACIO.arrival : {}),
    ...(antes.departure !== medios.departure ? VACIO.departure : {}),
    autocaravana: { arrival: medios.arrival === 'autocaravana', departure: medios.departure === 'autocaravana' },
    returnTransportOptionId: OPCION[medios.departure] === ida ? null : OPCION[medios.departure],
    transportContext: {
      ...route.transportContext,
      transport_option: { ...(previa ?? { icon: 'avion', title: '', description: '', subtitle: '', estimated_duration: '', estimated_price: '', recommended: false, includes_vehicle: false, vehicle_type: null, accommodation_type: 'hotel' }), id: ida } as NonNullable<Route['transportContext']['transport_option']>,
    },
  }
}

/** Las palabras de coche y autocaravana («Tu coche», «Añadir mi autocaravana»). */
export const NOMBRE_DE_MEDIO: Record<Medio, string> = { avion: 'vuelo', tren: 'tren', bus: 'autobús', ferry: 'ferry', coche: 'coche', autocaravana: 'autocaravana' }
export const PLURAL_DE_MEDIO: Record<Medio, string> = { avion: 'vuelos', tren: 'trenes', bus: 'autobuses', ferry: 'ferris', coche: 'coches', autocaravana: 'autocaravanas' }
