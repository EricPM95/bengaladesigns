import { useRouteStore } from '../store/useRouteStore'
import { cambiarConDeshacer, useAddFlowStore } from '../store/useAddFlowStore'
import type { Route } from './types'
import { dayOfReservation } from './bookings'
import { horaSinCero } from './reservasUnidas'

/**
 * (V106c, punto 3) AL GUARDAR UN TREN, AUTOBÚS, FERRY, COCHE U OTRA: se lleva al viajero a DÍAS, se baja hasta el bloque recién puesto y se marca con el brillo de siempre (`data-parada-marcada`, el mismo de una parada recién añadida),
 * con el aviso de abajo «Tren colocado a las 8:30 · Deshacer». El guardado y el aviso pasan por `cambiarConDeshacer`: Deshacer devuelve las reservas y la ruta tal cual estaban (los coches también). La app avisa y lleva; no cambia nada más.
 * Sin consultas a Supabase (0 KB): todo es estado de la pantalla.
 */

/** «Tren colocado a las 8:30», «Autobús colocado…», «Ferry colocado…», «Coche colocado…», «Reserva colocada…». */
export function avisoDeColocada(tipo: 'tren' | 'bus' | 'ferry' | 'coche' | 'otra', hora: string | null | undefined): string {
  const palabra = tipo === 'tren' ? 'Tren colocado' : tipo === 'bus' ? 'Autobús colocado' : tipo === 'ferry' ? 'Ferry colocado' : tipo === 'coche' ? 'Coche colocado' : 'Reserva colocada'
  return hora ? `${palabra} a las ${horaSinCero(hora)}` : palabra
}

/** El día de una reserva guardada en la ruta (el de su fecha; sin fechas, el que se eligió), o null. */
export const diaDeLaColocada = (route: Route, r: Parameters<typeof dayOfReservation>[1]) => dayOfReservation(route, r)

/** Hace el guardado, abre DÍAS en ese día y marca el bloque `focoId` (el `data-stop-id` del bloque); deja el aviso con [Deshacer]. */
export function guardarYLlevarAlDia(opciones: { mensaje: string; dayId: string; focoId: string; guardar: () => void }): void {
  cambiarConDeshacer(opciones.mensaje, () => {
    opciones.guardar()
    const store = useRouteStore.getState()
    store.setMode('days')
    store.setActiveDayId(opciones.dayId)
    useAddFlowStore.getState().setFocusStopId(opciones.focoId)
  })
}
