import { alojamientosDelViaje, lugarDelHotel } from './alojamientosDelViaje'
import { direccionDelAlojamiento, puntoDelAlojamiento } from './direccionAlojamiento'
import { claveDeAlojamiento, vaEnLaClave } from './reservaCompartida'
import type { TuAlojamiento } from './tuAlojamiento'
import type { Route } from './types'
import { useViajeCompartido } from '../store/useViajeCompartido'

/**
 * (V120d §3, Eric) Con un cambio de hotel a mitad de viaje, ESOS días salen del hotel nuevo (hora de salir, minutos y «Volver al alojamiento»). Por la mañana, donde se durmió anoche; al volver, donde se duerme hoy.
 * Sin otro hotel mío esa noche (o sin saber dónde está), lo de siempre. El orden de las paradas NO cambia (lo decide la zona del primer hotel).
 */
function otroHotelDelDia(route: Route, selections: Record<string, unknown>, dayId: string, momento: 'salida' | 'vuelta') {
  const inicio = route.answers?.dateRange?.start
  const i = route.days.filter((d) => !d.isReturnLeg).findIndex((d) => d.id === dayId)
  if (!inicio || i < 0) return null
  const noche = new Date(Date.parse(`${inicio}T12:00:00Z`) + (momento === 'salida' && i > 0 ? i - 1 : i) * 86_400_000).toISOString().slice(0, 10)
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
  const hoteles = alojamientosDelViaje(route, selections as Record<string, TuAlojamiento | undefined>).filter((a) => a.esExtra && a.nochesIso.includes(noche) && (!yo || vaEnLaClave(route, claveDeAlojamiento(a.clave), yo)))
  const a = hoteles[hoteles.length - 1]
  if (!a) return null
  const lugar = lugarDelHotel(route, a.clave, a.hotel)
  return lugar.punto || lugar.direccion ? lugar : null
}

export function puntoDelDia(route: Route, selections: Record<string, unknown>, dayId: string, momento: 'salida' | 'vuelta' = 'salida'): { lat: number; lng: number } | null {
  const otro = otroHotelDelDia(route, selections, dayId, momento)
  return otro ? (otro.punto ? { lat: otro.punto.lat, lng: otro.punto.lng } : null) : puntoDelAlojamiento(route)
}

export function direccionDelDia(route: Route, selections: Record<string, unknown>, dayId: string, momento: 'salida' | 'vuelta' = 'vuelta'): string | null {
  const otro = otroHotelDelDia(route, selections, dayId, momento)
  return otro ? (otro.direccion ?? otro.punto?.direccion ?? null) : direccionDelAlojamiento(route)
}
