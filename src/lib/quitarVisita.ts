/**
 * (V127c §4) Quitar una entrada o una excursión, como los vuelos: al momento y con [Deshacer]. «Solo la mía»: salgo de la visita con mi entrada y mi parte del precio; los demás siguen.
 * No pregunta nada a Supabase aparte de lo de siempre al guardar.
 */
import { cambiarConDeshacer, useAddFlowStore } from '../store/useAddFlowStore'
import { useBilleteStore } from '../store/useBilleteStore'
import { quitarFilasDeLaReserva, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useMisReservas } from '../store/useMisReservas'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { miPermisoAhora } from '../hooks/useModoInvitado'
import type { Reservation } from './bookings'
import { refDeArchivos } from './archivosDeReserva'

type Tipo = 'entrada' | 'excursion'

/** Lo que haya que devolver de los papeles al deshacer. */
function fotoDePapeles(tripId: string | null, tipo: Tipo, refId: string) {
  const docs = useDocumentosDeEntrada.getState().docs.filter((d) => d.tipo === tipo && (d.refId === refId || d.refId === refDeArchivos(refId)))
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
  // (V129h §2) Los QR que otras personas subieron solo para sí: los borra la función de la 0116 cuando ya no se puede deshacer. CADA CUÁNTO: 1 vez al quitar para todos; BAJA: un número.
  const despues = tripId ? setTimeout(() => void borrarLosDeTodos(tripId, tipo, reserva.refId), 12_000) : null
  alDeshacer(() => {
    if (despues) clearTimeout(despues)
    devolver()
  })
}

/**
 * (V129b §1) QUITARSE = quitarse TODO lo suyo: su sitio en «¿Quién va?», su entrada o QR, su papel y su parte (el precio es el mismo y se reparte entre quienes quedan).
 * Vale también con «Recomendar»: el «ya no voy» va en SU fila (`quienSeFue.ts`). Siempre al momento y con [Deshacer].
 */
export function salirDeLaVisita(reserva: Reservation, tipo: Tipo, tripId: string | null, yoId: string, van: string[]): void {
  const quedan = van.filter((id) => id !== yoId)
  const mia = useMisReservas.getState().lista.find((r) => r.id === reserva.id) ?? null
  const enRuta = useRouteStore.getState().reservations.some((r) => r.id === reserva.id)
  const rol = miPermisoAhora()
  if (quedan.length === 0 && enRuta && rol !== 'recomendar') return quitarParaTodos(reserva, tipo, tripId)
  const devolver = fotoDePapeles(tripId, tipo, reserva.refId)
  const previa = useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === reserva.refId && d.clave === yoId) ?? null
  const cambiada: Reservation = { ...reserva, paraQuien: quedan, pagadoPor: reserva.pagadoPor?.filter((id) => id !== yoId) ?? null }
  cambiarConDeshacer(tipo === 'entrada' ? 'Tu entrada, quitada' : 'Tu reserva, quitada', () => {
    useDocumentosDeEntrada.getState().poner(tripId, {
      tipo,
      refId: reserva.refId,
      clave: yoId,
      subidoPor: yoId,
      para: useViajeCompartido.getState().gente.filter((p) => !p.sinJutrip).map((p) => p.id),
      nombre: null,
      localizador: null,
      personas: null,
      codigo: null,
      datos: { respuesta: { va: false, en: new Date().toISOString() } },
    })
    if (tipo === 'entrada') useBilleteStore.getState().quitarEntrada(tripId, reserva.refId)
    else useBilleteStore.getState().quitarExcursion(tripId, reserva.refId)
    if (mia) {
      if (quedan.length === 0) useMisReservas.getState().quitar(mia.id)
      else useMisReservas.getState().anadir(cambiada)
    } else if (enRuta) {
      useRouteStore.setState((s) => ({ reservations: quedan.length === 0 ? s.reservations.filter((r) => r.id !== reserva.id) : s.reservations.map((r) => (r.id === reserva.id ? cambiada : r)) }))
    }
  })
  alDeshacer(() => {
    if (!previa) useDocumentosDeEntrada.getState().quitar(tripId, { tipo, refId: reserva.refId, clave: yoId })
    devolver()
    if (mia) useMisReservas.getState().anadir(mia)
  })
}

/** Sin la migración 0116 o sin conexión no pasa nada: se queda como antes. */
async function borrarLosDeTodos(tripId: string, tipo: Tipo, refId: string): Promise<void> {
  try {
    const { supabase } = await import('./supabaseClient')
    await supabase?.rpc('borrar_papeles_de_reserva', { p_trip: tripId, p_tipo: tipo, p_ref: refId })
    // (V132g) Y los archivos de la reserva que subieran otras personas.
    await supabase?.rpc('borrar_papeles_de_reserva', { p_trip: tripId, p_tipo: tipo, p_ref: refDeArchivos(refId) })
  } catch {
    /* la nube es un extra */
  }
}
