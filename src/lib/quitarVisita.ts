/**
 * (V127c §4) Quitar una entrada o una excursión, como los vuelos: al momento y con [Deshacer]. «Solo la mía»: salgo de la visita con mi entrada y mi parte del precio; los demás siguen.
 * No pregunta nada a Supabase aparte de lo de siempre al guardar.
 */
import { cambiarConDeshacer, useAddFlowStore } from '../store/useAddFlowStore'
import { useBilleteStore } from '../store/useBilleteStore'
import { quitarFilasDeLaReserva, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import type { Reservation } from './bookings'

type Tipo = 'entrada' | 'excursion'

/** Lo que haya que devolver de los papeles al deshacer. */
function fotoDePapeles(tripId: string | null, tipo: Tipo, refId: string) {
  const docs = useDocumentosDeEntrada.getState().docs.filter((d) => d.tipo === tipo && d.refId === refId)
  const datos = useBilleteStore.getState().datos
  const mio = tipo === 'entrada' ? datos.entradas?.[refId] : datos.excursiones?.[refId]
  return () => {
    for (const d of docs) useDocumentosDeEntrada.getState().poner(tripId, d)
    if (!mio) return
    if (tipo === 'entrada') useBilleteStore.getState().ponerEntrada(tripId, refId, mio)
    else useBilleteStore.getState().ponerExcursion(tripId, refId, mio)
  }
}

const alDeshacer = (devolver: () => void) => useAddFlowStore.setState((s) => (s.toast ? { toast: { ...s.toast, alDeshacer: devolver } } : s))

export function quitarParaTodos(reserva: Reservation, tipo: Tipo, tripId: string | null): void {
  const devolver = fotoDePapeles(tripId, tipo, reserva.refId)
  cambiarConDeshacer(tipo === 'entrada' ? 'Entrada quitada' : 'Excursión quitada', () => {
    useRouteStore.getState().removeReservation(reserva.id)
    quitarFilasDeLaReserva(tripId, tipo, reserva.refId)
    if (tipo === 'entrada') useBilleteStore.getState().quitarEntrada(tripId, reserva.refId)
    else useBilleteStore.getState().quitarExcursion(tripId, reserva.refId)
  })
  alDeshacer(devolver)
}

export function salirDeLaVisita(reserva: Reservation, tipo: Tipo, tripId: string | null, yoId: string, van: string[]): void {
  const quedan = van.filter((id) => id !== yoId)
  if (quedan.length === 0) return quitarParaTodos(reserva, tipo, tripId)
  const devolver = fotoDePapeles(tripId, tipo, reserva.refId)
  const parte = (precio: Reservation['precio']): Reservation['precio'] =>
    precio && typeof precio === 'object' ? ({ ...precio, amount: Math.round((precio.amount * quedan.length * 100) / van.length) / 100 } as Reservation['precio']) : precio
  cambiarConDeshacer('Te has salido de la visita', () => {
    useRouteStore.setState((s) => ({ reservations: s.reservations.map((r) => (r.id === reserva.id ? { ...r, paraQuien: quedan, pagadoPor: r.pagadoPor?.filter((id) => id !== yoId) ?? null, precio: parte(r.precio) } : r)) }))
    useDocumentosDeEntrada.getState().quitar(tripId, { tipo, refId: reserva.refId, clave: yoId })
    if (tipo === 'entrada') useBilleteStore.getState().quitarEntrada(tripId, reserva.refId)
    else useBilleteStore.getState().quitarExcursion(tripId, reserva.refId)
  })
  alDeshacer(devolver)
}

/** Solo mi papel (quien no puede tocar la reserva del grupo): se quita al momento y se puede deshacer. */
export function quitarMiPapel(refId: string, tipo: Tipo, quitar: () => void): void {
  const devolver = fotoDePapeles(useSyncStore.getState().activeTripId, tipo, refId)
  cambiarConDeshacer(tipo === 'entrada' ? 'Tu entrada, quitada' : 'Tu reserva, quitada', quitar)
  alDeshacer(devolver)
}
