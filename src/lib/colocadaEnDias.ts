import { useRouteStore } from '../store/useRouteStore'
import { useAddFlowStore } from '../store/useAddFlowStore'
import type { Route } from './types'
import { dayOfReservation } from './bookings'

/**
 * (V106c, punto 3; V129e §5) AL GUARDAR UN TREN, AUTOBÚS, FERRY, COCHE U OTRA. Desde RESERVAS se guarda y el viajero SE QUEDA en RESERVAS (Eric, 27-dic): la reserva aparece en su tarjeta.
 * Desde otra pantalla (DÍAS), se baja hasta el bloque recién puesto y se marca con el brillo de siempre. Sin aviso de «colocado»: añadir una reserva no lo lleva (V123c, V129e); se quita con la papelera.
 * Sin consultas a Supabase (0 KB): todo es estado de la pantalla.
 */

/** El día de una reserva guardada en la ruta (el de su fecha; sin fechas, el que se eligió), o null. */
export const diaDeLaColocada = (route: Route, r: Parameters<typeof dayOfReservation>[1]) => dayOfReservation(route, r)

/** Hace el guardado y, si no se está en RESERVAS, abre DÍAS en ese día y marca el bloque `focoId` (el `data-stop-id` del bloque). */
export function guardarYLlevarAlDia(opciones: { dayId: string; focoId: string; guardar: () => void }): void {
  const enReservas = useRouteStore.getState().mode === 'bookings'
  opciones.guardar()
  if (enReservas) return
  const store = useRouteStore.getState()
  store.setMode('days')
  store.setActiveDayId(opciones.dayId)
  useAddFlowStore.getState().setFocusStopId(opciones.focoId)
}
