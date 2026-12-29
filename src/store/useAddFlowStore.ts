import { create } from 'zustand'
import type { Route } from '../lib/types'
import type { Reservation } from '../lib/bookings'
import { FREE_TOUR_REF } from '../lib/freeTourManual'
import { useRouteStore } from './useRouteStore'
import { useSyncStore } from './useSyncStore'
import { useDocumentosDeEntrada } from './useDocumentosDeEntrada'
import { useBilleteStore } from './useBilleteStore'

/**
 * La pantalla de añadir de todo el viaje ("+ Añadir día", "+ Añadir lugares", el "+ Añadir" de Explorar) y el aviso
 * corto de abajo con "Deshacer". No se guarda con el viaje: es estado de pantalla.
 */
interface AddFlowState {
  /** Abierta: el día al que apunta (null = desde Explorar, sin día). */
  addFlow: { dayId: string | null; /** El nombre de un sitio que ya viene puesto (desde la hoja de logros: «Añadir a mi ruta»); la pantalla lo busca en el catálogo y pregunta a qué día. */ lugar?: string } | null
  openAddFlow: (dayId: string | null, lugar?: string) => void
  closeAddFlow: () => void
  /** «Crear mi propio día»: la pantalla de elegir varios sitios para este día (Tanda 6g). */
  ownDayFlow: { dayId: string } | null
  openOwnDayFlow: (dayId: string) => void
  closeOwnDayFlow: () => void
  /** La parada recién añadida: DayDetailPanel se desplaza hasta ella. */
  focusStopId: string | null
  setFocusStopId: (id: string | null) => void
  /** Aviso con "Deshacer": la ruta de antes del cambio. */
  toast: { message: string; previous: Route | null; previousReservations?: Reservation[]; previousBookings?: BookingsSnapshot; id: number; /** (V109a §5) Segunda línea del aviso (más pequeña, debajo del título) y plazo propio en ms (el de «Añadir desde EXPLORAR» dura 5 s). */ detalle?: string; plazoMs?: number; /** Lo que hay que hacer además de devolver la ruta (Tanda 7: cortar el rehacer por un cambio de vuelo que sigue en marcha). */ alDeshacer?: () => void; /** (V120c) Un segundo botón del aviso («Poner lo que te costó»). */ entero?: boolean; /** (V125g §1) Aviso que llega de otra persona: arriba y sin botones. */ arriba?: boolean; /** (V127a) Por encima de las hojas abiertas, y con [Deshacer] aunque no haya ruta que devolver. */ z?: number; conDeshacer?: boolean; accion?: { texto: string; hacer: () => void } } | null
  dismissToast: () => void
  undo: () => void
}

export const useAddFlowStore = create<AddFlowState>((set, get) => ({
  addFlow: null,
  openAddFlow: (dayId, lugar) => set({ addFlow: { dayId, ...(lugar ? { lugar } : {}) } }),
  closeAddFlow: () => set({ addFlow: null }),
  ownDayFlow: null,
  openOwnDayFlow: (dayId) => set({ ownDayFlow: { dayId } }),
  closeOwnDayFlow: () => set({ ownDayFlow: null }),
  focusStopId: null,
  setFocusStopId: (id) => set({ focusStopId: id }),
  toast: null,
  dismissToast: () => set({ toast: null }),
  undo: () => {
    const previous = get().toast?.previous
    const previousReservations = get().toast?.previousReservations
    const previousBookings = get().toast?.previousBookings
    const alDeshacer = get().toast?.alDeshacer
    // (Tanda 7: «Quitar el vuelo» + «Deshacer» mientras el rehacer sigue en marcha: se corta ANTES de devolver la ruta, o su resultado acabaría encima de lo deshecho.)
    alDeshacer?.()
    // (Con las reservas de antes: si el cambio las borró —la varita—, volver atrás las devuelve. Y, si el aviso es de quitar una reserva de cualquier tipo (`quitarConDeshacer`), TODO lo reservado de antes:
    // entradas, excursiones, alojamiento, billetes, seguro, eSIM, tarjeta y coche, tal cual estaban.)
    if (previous) useRouteStore.setState({ route: previous, ...(previousReservations ? { reservations: previousReservations } : {}), ...(previousBookings ?? {}) })
    set({ toast: null })
  },
}))

/** Hace el cambio y deja el aviso con "Deshacer" (vuelve la ruta tal cual estaba). */
export function withUndo(message: string, change: () => void): void {
  const previous = useRouteStore.getState().route
  const previousReservations = useRouteStore.getState().reservations
  change()
  useAddFlowStore.setState({ toast: { message, previous, previousReservations, id: Date.now() } })
}

/** Todo lo reservado que guarda el viaje, para devolverlo tal cual con «Deshacer». */
export interface BookingsSnapshot {
  reservations: Reservation[]
  transportBookings: ReturnType<typeof useRouteStore.getState>['transportBookings']
  accommodationSelections: ReturnType<typeof useRouteStore.getState>['accommodationSelections']
  insuranceBooking: ReturnType<typeof useRouteStore.getState>['insuranceBooking']
  n26Added: boolean
  rentalVehicleBooking: ReturnType<typeof useRouteStore.getState>['rentalVehicleBooking']
  otrosCoches: ReturnType<typeof useRouteStore.getState>['otrosCoches']
  esimSelections: ReturnType<typeof useRouteStore.getState>['esimSelections']
  esimPrecios: ReturnType<typeof useRouteStore.getState>['esimPrecios']
}

function bookingsNow(): BookingsSnapshot {
  const state = useRouteStore.getState()
  return {
    reservations: state.reservations,
    transportBookings: state.transportBookings,
    accommodationSelections: state.accommodationSelections,
    insuranceBooking: state.insuranceBooking,
    n26Added: state.n26Added,
    rentalVehicleBooking: state.rentalVehicleBooking,
    otrosCoches: state.otrosCoches,
    esimSelections: state.esimSelections,
    esimPrecios: state.esimPrecios,
  }
}

/**
 * LA ÚNICA manera de quitar algo reservado desde la pantalla (Tanda 6y4): una entrada, el Free Tour, una excursión, el alojamiento, un billete de transporte, el vuelo de llegada o de vuelta, el seguro,
 * la eSIM, la tarjeta o el coche de alquiler. Hace el cambio y deja el aviso corto de abajo con «Deshacer», que devuelve la ruta y TODO lo reservado tal cual estaba (precios incluidos).
 * Ningún sitio de la pantalla llama a las funciones de quitar del almacén sin pasar por aquí (lo comprueba `scripts/destino/pruebaFase6y4_reservas.mjs`).
 */
// (V129h §1 y §2; sustituye a la V77) BORRAR ES BORRAR TODO, al momento y sin hoja de confirmar: el aviso de abajo lleva [Deshacer], que devuelve la ruta, lo reservado, los papeles y los QR.
export function quitarConDeshacer(message: string, change: () => void): void {
  const previous = useRouteStore.getState().route
  const previousBookings = bookingsNow()
  const tripId = useSyncStore.getState().activeTripId
  const docsAntes = useDocumentosDeEntrada.getState().docs
  const billetesAntes = useBilleteStore.getState().datos
  const avisoAntes = useAddFlowStore.getState().toast?.id
  change()
  const restaurar = () => devolverPapeles(tripId, docsAntes, billetesAntes)
  const puesto = useAddFlowStore.getState().toast
  // Si el cambio ya ha dejado su propio aviso con [Deshacer] («Solo el mío»), se queda el suyo; solo se le añade devolver los papeles.
  if (puesto && puesto.id !== avisoAntes && (puesto.previous || puesto.alDeshacer)) {
    useAddFlowStore.setState({ toast: { ...puesto, alDeshacer: () => { puesto.alDeshacer?.(); restaurar() } } })
    return
  }
  useAddFlowStore.setState({ toast: { message, previous, previousReservations: previousBookings.reservations, previousBookings, id: Date.now(), z: 200, conDeshacer: true, alDeshacer: restaurar } })
}

/** (V129x §1) Borrar con la pregunta ya contestada: se hace el cambio y el aviso con [Deshacer] que dejara no sale («confirmación o Deshacer, nunca las dos»). */
export function sinDeshacer(change: () => void): void {
  const antes = useAddFlowStore.getState().toast?.id
  change()
  const quitar = () => {
    const t = useAddFlowStore.getState().toast
    if (t && t.id !== antes && (t.previous || t.alDeshacer || t.conDeshacer)) useAddFlowStore.setState({ toast: null })
  }
  quitar()
  queueMicrotask(quitar)
}

/** (V129n) La hoja abierta guarda su propia copia de lo que se ve: al [Deshacer], también hay que devolvérsela. Se llama justo al quitar, dentro del cambio. */
export function tambienAlDeshacer(restaurar: () => void): void {
  queueMicrotask(() => {
    const t = useAddFlowStore.getState().toast
    if (t?.conDeshacer) useAddFlowStore.setState({ toast: { ...t, alDeshacer: () => { t.alDeshacer?.(); restaurar() } } })
  })
}

/** Devuelve las filas de cada persona y los billetes del móvil que se hayan ido o cambiado (lo demás no se toca). */
function devolverPapeles(tripId: string | null, docs: ReturnType<typeof useDocumentosDeEntrada.getState>['docs'], billetes: ReturnType<typeof useBilleteStore.getState>['datos']): void {
  const clave = (d: (typeof docs)[number]) => `${d.tipo}|${d.refId}|${d.clave}`
  const sinSello = (d: (typeof docs)[number]) => JSON.stringify({ ...d, actualizado: '' })
  const ahora = new Map(useDocumentosDeEntrada.getState().docs.map((d) => [clave(d), d]))
  for (const d of docs) {
    const hay = ahora.get(clave(d))
    if (!hay || sinSello(hay) !== sinSello(d)) useDocumentosDeEntrada.getState().poner(tripId, d)
  }
  const st = useBilleteStore.getState()
  const actuales = st.datos
  for (const kind of ['arrival', 'departure'] as const) {
    const antes = billetes[kind]
    if (antes && !actuales[kind]) st.poner(tripId, kind, antes)
  }
  for (const [ref, billete] of Object.entries(billetes.entradas ?? {})) if (!actuales.entradas?.[ref]) st.ponerEntrada(tripId, ref, billete)
  for (const [ref, x] of Object.entries(billetes.alojamientos ?? {})) if (!actuales.alojamientos?.[ref]) st.ponerAlojamiento(tripId, ref, x.localizador)
  for (const [ref, billete] of Object.entries(billetes.excursiones ?? {})) if (!actuales.excursiones?.[ref]) st.ponerExcursion(tripId, ref, billete)
}

/**
 * Hace el cambio (síncrono o no) y deja el aviso con «Deshacer», que devuelve la ruta (días, fechas y vuelta) y TODO lo reservado tal cual estaba. Es la pieza de siempre de `quitarConDeshacer`,
 * para cambios que no quitan reservas (Tanda 6y10: la excursión en un día nuevo o en lugar de un día). Devuelve lo que devuelva el cambio.
 */
export function cambiarConDeshacer<T>(message: string, change: () => T): T {
  const previous = useRouteStore.getState().route
  const previousBookings = bookingsNow()
  const result = change()
  const avisar = () => useAddFlowStore.setState({ toast: { message, previous, previousReservations: previousBookings.reservations, previousBookings, id: Date.now() } })
  // (Un cambio que tarda, como el interruptor del día 4, deja el aviso cuando acaba; la ruta de «antes» se tomó antes de empezar.)
  if (result instanceof Promise) return result.then((hecho) => (avisar(), hecho)) as T
  avisar()
  return result
}

/**
 * Vuelta a Días tras poner una excursión con los días llenos (Tanda 6y10): el aviso ya lo dejó `cambiarConDeshacer` (con su «Deshacer»); aquí solo se cierra la pantalla de añadir y se abre el día.
 */
export function openDayAfterExcursion(dayId: string): void {
  useAddFlowStore.setState({ addFlow: null, focusStopId: null })
  const store = useRouteStore.getState()
  store.setMode('days')
  store.setActiveDayId(dayId)
}

/** El aviso de cada tipo de reserva al quitarla. */
export function mensajeDeQuitar(reservation: Pick<Reservation, 'kind' | 'refId'> | undefined): string {
  if (!reservation) return 'Reserva quitada del viaje'
  if (reservation.kind === 'excursion') return 'Excursión quitada del viaje'
  // (V75) Las nuevas de «+ Añadir una reserva».
  if (reservation.kind === 'ferry') return 'Ferry quitado del viaje'
  if (reservation.kind === 'tren') return 'Tren quitado del viaje'
  if (reservation.kind === 'bus') return 'Autobús quitado del viaje'
  if (reservation.kind === 'otra') return 'Reserva quitada del viaje'
  if (reservation.refId === FREE_TOUR_REF) return 'Free Tour quitado del viaje'
  return 'Entrada quitada del viaje'
}

/**
 * Quita una reserva de entrada o de excursión (con «Deshacer»). Si es el Free Tour de una ruta a mano, también se va su parada del día (Tanda 6y3), y «Deshacer» devuelve la reserva y la parada, tal cual estaban.
 */
export function removeReservationWithUndo(id: string): void {
  const { reservations, removeReservation } = useRouteStore.getState()
  const reservation = reservations.find((item) => item.id === id)
  quitarConDeshacer(mensajeDeQuitar(reservation), () => removeReservation(id))
}
