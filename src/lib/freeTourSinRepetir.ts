import type { DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { catalogoEnMemoria } from './destinationPlacesApi'
import { normalizaNombre } from './horarioDeParada'
import { conSusTramos, trasladoEntre } from './colocarEnSuHora'
import { FREE_TOUR_REF } from './freeTourManual'

/**
 * (V103l, Eric) EL FREE TOUR NO REPITE UN SITIO QUE YA ENSEÑA. Al reservarlo, lo que el tour recorre (`default_free_tour.covers` del destino) sale de ese día, con o sin pase; no va a «Lugares pendientes»
 * (se ve en el tour) y, si la reserva se quita, vuelve. Se quedan las visitas por dentro (el tour no entra), lo reservado, lo que el viajero añadió a mano y los paseos de noche (salvo con un tour desde las 19:00).
 * El día generado con Free Tour cumple lo mismo en el motor (`listasTrip.js`, 5.4b). Puro salvo el catálogo ya en memoria: ni peticiones ni almacén.
 */

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const esNoche = (stop: Stop) => Boolean(stop.isNightExperience || stop.isNightView)
const dura = (stop: Stop) => (stop.durationMinutes && stop.durationMinutes > 0 ? stop.durationMinutes : stop.passThrough ? 5 : 60)

/** Lo que del día `stops` ya se ve en el Free Tour que sale a las `hora`. */
export function loQueEnsenaElTour(route: Route, stops: readonly Stop[], hora: string | null | undefined): (stop: Stop) => boolean {
  const catalogo = catalogoEnMemoria(route.destination)
  const cubre = new Set((catalogo?.colocacion?.cubre ?? []).map(normalizaNombre))
  const tour = enMin(hora)
  const porDentro = (s: Stop) => s.visitMode === 'dentro' || (s.visitMode !== 'fuera' && !s.passThrough && catalogo?.places.find((p) => p.name === s.name)?.type?.startsWith('interior') === true)
  // (Con las paradas del día sin Free Tour no se quita nada.)
  if (!stops.some((s) => s.isFreeTour)) return () => false
  return (s) => !s.isFreeTour && !s.reservedId && !s.addedByUser && ((!esNoche(s) && !porDentro(s) && cubre.has(normalizaNombre(s.name))) || (esNoche(s) && tour != null && tour >= 19 * 60))
}

/**
 * La ruta `puesta` (con la reserva del Free Tour ya colocada) sin lo que el tour enseña en su día, y apuntado en `route.quitadoPorElTour` para devolverlo. `antes` es la ruta de antes de colocarla (con pase, el día ya
 * reordenado no lleva esas paradas: se apuntan igual).
 */
export function sinLoDelTour(antes: Route, puesta: Route, reservation: Reservation): Route {
  if (reservation.kind !== 'entrada' || reservation.refId !== FREE_TOUR_REF) return puesta
  const dia = puesta.days.find((d) => d.stops.some((s) => s.isFreeTour && s.reservedId === reservation.id))
  const original = dia && antes.days.find((d) => d.id === dia.id)
  if (!dia || !original) return puesta
  const sobra = loQueEnsenaElTour(puesta, dia.stops, reservation.time)
  const quitadas = original.stops.filter((s) => sobra(s))
  const creado = !antes.days.some((d) => d.stops.some((s) => s.isFreeTour))
  const previo = puesta.quitadoPorElTour ?? null
  if (quitadas.length === 0 && !creado) return puesta
  const stops = dia.stops.filter((s) => !sobra(s))
  const nuevoDia: DayPlan = stops.length === dia.stops.length ? dia : conSusTramos(puesta, dia, stops)
  const delMismoDia = previo?.dayId === dia.id ? previo.stops : []
  return {
    ...puesta,
    quitadoPorElTour: { dayId: dia.id, stops: [...delMismoDia, ...quitadas.filter((s) => !delMismoDia.some((x) => x.id === s.id))], creoElTour: previo?.creoElTour === true || creado },
    days: puesta.days.map((d) => (d.id === dia.id ? nuevoDia : d)),
  }
}

/**
 * La reserva del Free Tour se va (o cambia de día): vuelve a su día lo que se había quitado. Si la parada del tour la había creado la reserva y hay algo que devolver, se va con ella (`quitarElTour: false`, al cambiar de
 * fecha u hora, la deja para moverla).
 */
export function devolverLoDelTour(route: Route, { quitarElTour = true }: { quitarElTour?: boolean } = {}): Route {
  const apunte = route.quitadoPorElTour
  if (!apunte) return route
  const limpio: Route = { ...route, quitadoPorElTour: !quitarElTour && apunte.creoElTour ? { dayId: apunte.dayId, stops: [], creoElTour: true } : undefined }
  const dia = route.days.find((d) => d.id === apunte.dayId)
  if (!dia || apunte.stops.length === 0) return limpio
  const ya = new Set(route.days.flatMap((d) => d.stops.map((s) => `${esNoche(s)}|${normalizaNombre(s.name)}`)))
  const vuelven = apunte.stops.filter((s) => !ya.has(`${esNoche(s)}|${normalizaNombre(s.name)}`))
  if (vuelven.length === 0) return limpio
  let stops = quitarElTour && apunte.creoElTour ? dia.stops.filter((s) => !s.isFreeTour) : [...dia.stops]
  // Cada una, en su hueco por hora; después, lo que se pise se corre lo justo (lo de hora fija no se mueve).
  for (const stop of [...vuelven].sort((a, b) => (enMin(a.time) ?? 0) - (enMin(b.time) ?? 0))) {
    const t = enMin(stop.time) ?? 0
    let at = stops.findIndex((s) => (esNoche(stop) ? (enMin(s.time) ?? 0) > t : !s.isArrival && (esNoche(s) || (enMin(s.time) ?? -1) > t)))
    if (at < 0) at = stops.length
    stops = [...stops.slice(0, at), { ...stop, walkingTimeToNextMinutes: undefined, nextStopNote: undefined }, ...stops.slice(at)]
  }
  const traslado = trasladoEntre(route, dia)
  let reloj = 0
  let previa: Stop | null = null
  const seguidas = stops.map((s) => {
    const t = enMin(s.time)
    if (t == null || esNoche(s)) return s
    const fija = Boolean(s.reservedId || s.isFreeTour || s.reservationTime)
    const hora = fija || !previa ? t : Math.max(t, Math.ceil((reloj + traslado(previa, s)) / 5) * 5)
    reloj = Math.max(reloj, hora + dura(s))
    previa = s
    return hora === t ? s : { ...s, time: aHora(hora) }
  })
  const nuevoDia = conSusTramos(route, dia, seguidas)
  return { ...limpio, days: route.days.map((d) => (d.id === dia.id ? nuevoDia : d)) }
}
