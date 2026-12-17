import type { DayPlan, Excursion } from './types'
import { useRouteStore } from '../store/useRouteStore'
import { cambiarConDeshacer, withUndo } from '../store/useAddFlowStore'
import { dayOfReservation, type Reservation } from './bookings'
import { FREE_DAY_DEFAULT_NAME } from './freeDays'
import { ponerExcursionEnElDia } from './dayInterruptor'

/**
 * (V106b) QUITAR UNA EXCURSIÓN DE UN DÍA, para todos los destinos y las dos formas de crear el viaje (la ruta nuestra y «la hago yo»).
 * Sin reserva: se quita al momento y sale «Excursión quitada · Deshacer». Con reserva (la que el viajero guardó en RESERVAS): quien llama pregunta antes («Quitarla de tu viaje no cancela tu reserva…»)
 * y aquí la reserva NO se borra: se queda en RESERVAS marcada `noMueve` («Ya no está en tu ruta»), como en «Pasar este día a Roma». El día pasa a ser un día libre (`libreTrasExcursion`: se llama «Día libre»
 * y enseña «¿Qué hacemos este día?» con «Elegir otra excursión» y «Crear mi propio día»). Todo es del móvil: ninguna consulta a Supabase.
 */

/** La excursión de día entero (o de medio día) que ahora ocupa ese día y, si la hay, su reserva. */
export function excursionDelDia(dayId: string): { excursion: Excursion; reserva: Reservation | null } | null {
  const { route, reservations } = useRouteStore.getState()
  const day = route?.days.find((candidate) => candidate.id === dayId)
  if (!route || !day) return null
  const id = day.halfDayExcursion && !day.halfDayExcursionDeclined ? day.halfDayExcursion.id : day.selectedExcursionId
  if (!id) return null
  const excursion = (day.excursions ?? []).find((option) => option.id === id) ?? reservations.find((r) => r.kind === 'excursion' && r.refId === id)?.excursionData ?? null
  if (!excursion) return null
  const reserva = reservations.find((r) => r.kind === 'excursion' && r.refId === id && !r.noMueve && dayOfReservation(route, r)?.id === day.id) ?? null
  return { excursion, reserva }
}

/** El día sin la excursión: un día libre sin paradas, con la marca de qué había (para «Ponerla otra vez») y sin el nombre de la excursión. */
function diaLibre(day: DayPlan, excursion: Excursion): DayPlan {
  return {
    ...day,
    dayType: 'manual',
    stops: [],
    meals: [],
    selectedExcursionId: null,
    halfDayExcursion: null,
    excursionDeclined: true,
    porOrganizar: true,
    curatedTitle: undefined,
    title: day.userAdded ? FREE_DAY_DEFAULT_NAME : day.city,
    libreTrasExcursion: { excursionId: excursion.id, titulo: excursion.title },
  }
}

/** Quita la excursión del día. Con reserva, la reserva se queda en RESERVAS (`noMueve`). Siempre con el aviso de abajo «Excursión quitada · Deshacer». Devuelve si se pudo. */
export function quitarExcursionDelDia(dayId: string): boolean {
  const actual = excursionDelDia(dayId)
  if (!actual) return false
  withUndo('Excursión quitada', () => {
    useRouteStore.setState((state) => {
      if (!state.route) return state
      return {
        route: { ...state.route, days: state.route.days.map((day) => (day.id === dayId ? diaLibre(day, actual.excursion) : day)) },
        reservations: actual.reserva ? state.reservations.map((r) => (r.id === actual.reserva!.id ? { ...r, noMueve: true } : r)) : state.reservations,
      }
    })
  })
  return true
}

/** Pone una excursión en un día (el día 4 con su interruptor, o cualquier otro). Quita la marca de día libre. */
export async function ponerExcursionEnDia(dayId: string, excursion: Excursion): Promise<boolean> {
  const day = useRouteStore.getState().route?.days.find((candidate) => candidate.id === dayId)
  if (!day) return false
  const hecho = day.interruptor ? await ponerExcursionEnElDia(dayId, excursion) : false
  if (!hecho) useRouteStore.getState().placeExcursion(excursion, { dayId })
  // El día 4 con interruptor no pasa por `placeExcursionIn`: la marca se quita aquí.
  useRouteStore.setState((state) => (state.route ? { route: { ...state.route, days: state.route.days.map((candidate) => (candidate.id === dayId && candidate.libreTrasExcursion ? { ...candidate, libreTrasExcursion: null } : candidate)) } } : state))
  return true
}

/** «Elegir otra excursión» → la pantalla de todas: al elegir una, se pone en ese día. Si la elegida es otra reserva de antes que se había quitado, vuelve a ocupar el día. */
export async function elegirExcursionParaElDia(dayId: string, excursion: Excursion): Promise<void> {
  await reponerReserva(dayId, excursion)
  await ponerExcursionEnDia(dayId, excursion)
}

/** «Ponerla otra vez»: la excursión reservada que se quitó vuelve a su día. */
export async function ponerOtraVezLaExcursion(dayId: string, excursion: Excursion): Promise<void> {
  await cambiarConDeshacer('Excursión de vuelta en tu ruta', async () => {
    await reponerReserva(dayId, excursion)
    await ponerExcursionEnDia(dayId, excursion)
  })
}

/** Si esa excursión tiene una reserva guardada que se había quitado de la ruta, deja de estar marcada (vuelve a contar para su día). */
async function reponerReserva(dayId: string, excursion: Excursion): Promise<void> {
  const { route, reservations } = useRouteStore.getState()
  const reserva = reservations.find((r) => r.kind === 'excursion' && r.refId === excursion.id && r.noMueve && route && dayOfReservation(route, r)?.id === dayId)
  if (!reserva) return
  useRouteStore.setState((state) => ({ reservations: state.reservations.map((r) => (r.id === reserva.id ? { ...r, noMueve: false } : r)) }))
}
