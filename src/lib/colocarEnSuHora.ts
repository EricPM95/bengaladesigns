import type { DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { catalogoEnMemoria, type DestinationPlace } from './destinationPlacesApi'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { FREE_TOUR_REF, freeTourStopFrom } from './freeTourManual'
import { conSusTrayectos, puntoDe } from './reordenarReservas'

/**
 * (V103j, Eric) UNA RESERVA SIN PASE. La parada reservada va al día que elige el viajero y se coloca EN SU HUECO POR HORA: detrás de las que ya empezaban antes y delante de las demás. Las demás paradas
 * NO se reordenan ni se quitan: mantienen su orden y solo se corren (hacia más tarde) las horas de las que vienen detrás. No se mira si da tiempo ni si algo cierra. Lo de con pase (ordenar el día alrededor
 * de la reserva) está en `reordenarReservas.ts`. Regla común de todos los destinos; en coche, el día lleva sus tramos, su ida y su vuelta con el orden nuevo.
 * Pura salvo el catálogo ya en memoria: ni peticiones ni almacén.
 */

/** Con qué empieza el id de una parada que se ha creado porque la reserva era de un sitio que no estaba en la ruta (así quien la guarda le pide su foto). */
export const PARADA_DE_RESERVA = 'stop-reservada-'

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const arriba = (min: number) => Math.ceil(min / 5) * 5
const esNoche = (stop: Stop) => Boolean(stop.isNightExperience || stop.isNightView)
const esFija = (stop: Stop) => Boolean(stop.reservedId || stop.isFreeTour || stop.reservationTime)
const dura = (stop: Stop) => (stop.durationMinutes && stop.durationMinutes > 0 ? stop.durationMinutes : stop.passThrough ? 5 : 60)
const horario = (place: DestinationPlace) => (!place.booking_note ? place.schedule : place.schedule ? `${place.booking_note} · ${place.schedule}` : place.booking_note)

/** La parada de un sitio del catálogo (lo mismo que arma el explorador al añadirlo), sin foto: se pide aparte. */
function paradaDelCatalogo(place: DestinationPlace, reservation: Reservation): Stop {
  return {
    id: `${PARADA_DE_RESERVA}${reservation.id}`,
    time: reservation.time,
    name: place.name,
    description: place.booking_note ?? 'Añadido por ti',
    categoryLabel: place.type ?? 'Lugar',
    durationMinutes: place.duration_min ?? 60,
    coordinates: place.coordinates,
    photoUrl: '',
    hours: horario(place),
    scheduleText: horario(place),
    hoursCard: place.hours_card ?? null,
    reservation: place.reservation ?? null,
    ticketInfo: place.ticket_info ?? null,
    tags: place.tags,
    hoursData: place.hours_data ?? null,
    addedByUser: true,
  }
}

/** Minutos de una parada a la siguiente: la tabla de coche (más aparcar) en un día en coche; a pie, en línea recta con un rodeo. */
export function trasladoEntre(route: Route, day: DayPlan): (a: Stop, b: Stop) => number {
  const coche = day.coche?.activo ? (catalogoEnMemoria(route.destination)?.colocacion?.coche ?? null) : null
  return (a, b) => {
    const metros = hasRealCoordinates(a.coordinates) && hasRealCoordinates(b.coordinates) ? haversineMeters(a.coordinates, b.coordinates) : 0
    if (coche) {
      const i = puntoDe(coche, a)
      const j = puntoDe(coche, b)
      if (i >= 0 && j >= 0) return i === j ? Math.min(10, Math.ceil(metros / 80)) : coche.min[i][j] + (coche.puntos[j].aparcar ?? 0)
    }
    return Math.ceil((metros * 1.3) / 75)
  }
}

/** La comida y la cena que el viajero arrastró («detrás de la parada nº i») siguen detrás de la MISMA parada. */
function conSusComidas(antes: DayPlan, stops: Stop[]): DayPlan['mealAfter'] {
  if (!antes.mealAfter) return antes.mealAfter
  const nuevo: NonNullable<DayPlan['mealAfter']> = {}
  for (const clave of ['lunch', 'dinner'] as const) {
    const at = antes.mealAfter[clave]
    if (at == null) continue
    if (at < 0) {
      nuevo[clave] = at
      continue
    }
    // (La parada de detrás de la que iba —o la anterior que siga en el día.)
    let i = Math.min(at, antes.stops.length - 1)
    while (i >= 0 && !stops.some((s) => s.id === antes.stops[i].id)) i--
    nuevo[clave] = i < 0 ? -1 : stops.findIndex((s) => s.id === antes.stops[i].id)
  }
  return nuevo
}

/** El día con sus tramos al día: los que ya no unen las mismas dos paradas se vuelven a calcular. */
export function conSusTramos(route: Route, antes: DayPlan, stops: Stop[]): DayPlan {
  const siguienteDeAntes = new Map(antes.stops.map((s, i) => [s.id, antes.stops[i + 1]?.id ?? null]))
  const conTramos = stops.map((s, at) => {
    const siguiente = stops[at + 1]?.id ?? null
    if (siguienteDeAntes.get(s.id) === siguiente) return s
    return { ...s, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, nextLegPending: siguiente != null || undefined }
  })
  let dia: DayPlan = { ...antes, stops: conTramos, mealAfter: conSusComidas(antes, conTramos) }
  const coche = antes.coche?.activo ? (catalogoEnMemoria(route.destination)?.colocacion?.coche ?? null) : null
  if (coche) dia = conSusTrayectos(dia, antes, conTramos, coche)
  return dia
}

/** La ruta con la reserva colocada en el día `target`, en su hueco por hora (ver arriba). */
export function colocarEnSuHora(route: Route, reservation: Reservation, target: DayPlan): Route {
  if (reservation.kind !== 'entrada' || target.dayType === 'excursion') return route
  const esElTour = reservation.refId === FREE_TOUR_REF
  const vale = (stop: Stop, nombre: string) => (esElTour ? Boolean(stop.isFreeTour) : stop.name === nombre && !stop.isFreeTour && !stop.passThrough && !esNoche(stop))
  const catalogo = catalogoEnMemoria(route.destination)

  // Las paradas que cubre la entrada: la del día elegido, o la de otro día, o la que estaba en «Lugares pendientes»; la primera, si no está en ningún sitio, se crea.
  const partes: Stop[] = []
  const nombres = esElTour ? reservation.placeNames.slice(0, 1) : reservation.placeNames
  for (const [n, nombre] of nombres.entries()) {
    let stop = target.stops.find((s) => vale(s, nombre))
    if (!stop && !reservation.noMueve) {
      const fuera = route.days.filter((d) => d.id !== target.id).flatMap((d) => d.stops).filter((s) => vale(s, nombre))
      stop = fuera.find((s) => s.visitMode !== 'fuera') ?? fuera[0]
      if (!stop) {
        const guardada = route.days.flatMap((d) => d.spareStops ?? []).find((s) => s.name === nombre)
        if (guardada) stop = { ...guardada, spareReason: undefined, ...(esElTour ? { isFreeTour: true } : {}) }
      }
      if (!stop && n === 0) {
        if (esElTour) stop = freeTourStopFrom(catalogo?.freeTourEntry ?? catalogo?.freeTourStop ?? null, reservation)
        else {
          const place = catalogo?.places.find((p) => p.kind === 'place' && p.name === nombre)
          if (place) stop = paradaDelCatalogo(place, reservation)
        }
      }
    }
    if (stop && !partes.some((p) => p.id === stop!.id)) partes.push(stop)
  }
  if (partes.length === 0) return route
  const primera = partes[0]
  const enElDia = (s: Stop) => target.stops.findIndex((x) => x.id === s.id)

  // Ya está en su día, a su hora y marcada: no se toca nada.
  if (primera.reservedId === reservation.id && primera.time === reservation.time && partes.every((p) => enElDia(p) >= 0)) return route
  // (La reserva que no puede mover nada: solo coge la marca y la hora donde está.)
  if (reservation.noMueve) return { ...route, days: route.days.map((d) => (d.id !== target.id ? d : { ...d, stops: d.stops.map((s) => (s.id === primera.id ? { ...s, time: reservation.time, reservedId: reservation.id } : s)) })) }

  // Los demás sitios de la misma entrada van detrás de la primera: los que vienen de otro sitio y los que iban pegados a ella. Uno que estaba en otra parte del día se queda donde está.
  const at = enElDia(primera)
  let detras = at + 1
  const pegadas = new Set<string>()
  while (at >= 0 && detras < target.stops.length && partes.some((p) => p.id === target.stops[detras].id)) pegadas.add(target.stops[detras++].id)
  const van = partes.slice(1).filter((p) => enElDia(p) < 0 || pegadas.has(p.id))

  // Por dentro (si el día lo llevaba «por fuera», reservar es entrar).
  const ficha = catalogo?.places.find((p) => p.name === primera.name)
  const reservada: Stop = {
    ...primera,
    time: reservation.time,
    reservedId: reservation.id,
    // (V113g) Si estaba «solo por fuera», reservar es entrar: vuelve su tiempo de antes y se quita esa marca.
    ...(primera.visitMode === 'fuera' ? { visitMode: 'dentro' as const, durationMinutes: Math.max(primera.antesDeIrPorFuera?.durationMinutes ?? 0, primera.durationMinutes ?? 0, ficha?.duration_min ?? 0) || primera.durationMinutes, antesDeIrPorFuera: undefined } : {}),
  }
  const t0 = enMin(reservation.time) ?? 0
  const franjaDe = (s: Stop, t: number): Stop => (s.franja && s.franja !== 'noche' ? { ...s, franja: t < 14 * 60 ? 'manana' : 'tarde' } : s)
  const delBloque = new Set([primera.id, ...van.map((p) => p.id)])
  const sin = target.stops.filter((s) => !delBloque.has(s.id))
  // El hueco: delante de la primera parada de día que empieza a esa hora o después (la llegada se queda siempre delante); si no hay, delante de los paseos de noche.
  // (A la misma hora que la reserva, lo que ya iba antes que ella se queda delante: su orden no cambia.)
  const ibaDelante = (s: Stop) => at >= 0 && target.stops.indexOf(s) < at
  let indice = sin.findIndex((s) => !s.isArrival && !esNoche(s) && ((enMin(s.time) ?? -1) > t0 || (enMin(s.time) === t0 && !ibaDelante(s))))
  if (indice < 0) {
    indice = sin.findIndex((s) => esNoche(s) && (enMin(s.time) ?? 24 * 60) >= t0)
    if (indice < 0) indice = sin.length
  }
  const vecina = sin[Math.max(0, indice - 1)] ?? sin[0]
  const conFranja = (s: Stop, t: number): Stop => franjaDe(s.franja || !vecina?.franja ? s : { ...s, franja: vecina.franja }, t)

  // Las horas: solo se corren las de detrás, lo justo para no montarse; lo de hora fija no se mueve.
  const traslado = trasladoEntre(route, target)
  const bloque: Stop[] = [conFranja(reservada, t0)]
  let previa = bloque[0]
  let reloj = t0 + dura(previa)
  for (const parte of van) {
    const t = arriba(reloj + traslado(previa, parte))
    previa = conFranja({ ...parte, time: aHora(t) }, t)
    bloque.push(previa)
    reloj = t + dura(previa)
  }
  const cola = sin.slice(indice).map((s) => {
    const t = enMin(s.time)
    if (t == null) return s
    if (esNoche(s)) {
      if (t >= reloj || t < 4 * 60) return s
      const hora = Math.min(23 * 60 + 40, arriba(reloj + 15))
      reloj = hora + dura(s)
      previa = s
      return { ...s, time: aHora(hora) }
    }
    if (esFija(s)) {
      reloj = Math.max(reloj, t + dura(s))
      previa = s
      return s
    }
    const hora = Math.max(t, arriba(reloj + traslado(previa, s)))
    reloj = hora + dura(s)
    previa = s
    return hora === t ? s : franjaDe({ ...s, time: aHora(hora) }, hora)
  })
  const stops = [...sin.slice(0, indice), ...bloque, ...cola]

  const idsQueLlegan = new Set([...delBloque])
  const nombresReservados = new Set(partes.map((p) => p.name))
  return {
    ...route,
    days: route.days.map((day) => {
      const sinPendientes = (day.spareStops ?? []).filter((s) => !nombresReservados.has(s.name))
      const spare = sinPendientes.length === (day.spareStops ?? []).length ? {} : { spareStops: sinPendientes }
      if (day.id === target.id) return { ...conSusTramos(route, day, stops), ...spare }
      // (El día de donde viene: la parada sale de él y lo demás se queda como estaba.)
      if (!day.stops.some((s) => idsQueLlegan.has(s.id))) return 'spareStops' in spare ? { ...day, ...spare } : day
      return { ...conSusTramos(route, day, day.stops.filter((s) => !idsQueLlegan.has(s.id))), ...spare }
    }),
  }
}

/** La foto de las paradas creadas por una reserva (la misma lógica que las demás paradas). Sin foto, el recuadro neutro; nunca rompe nada. */
export async function pedirFotosDeLasReservadas(): Promise<void> {
  try {
    const { useRouteStore } = await import('../store/useRouteStore')
    const route = useRouteStore.getState().route
    if (!route) return
    const sinFoto = route.days.flatMap((day) => day.stops.filter((s) => s.id.startsWith(PARADA_DE_RESERVA) && !s.photoUrl).map((s) => ({ stop: s, ciudad: day.city || route.destination })))
    if (sinFoto.length === 0) return
    const { fetchPlacePhoto, photoNameOf } = await import('./placePhoto')
    for (const { stop, ciudad } of sinFoto) {
      const url = await fetchPlacePhoto(photoNameOf(stop), ciudad, stop.wikipediaTitle, 'regular')
      if (!url) continue
      useRouteStore.setState((actual) => ({
        route: actual.route ? { ...actual.route, days: actual.route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (s.id === stop.id && !s.photoUrl ? { ...s, photoUrl: url } : s)) })) } : actual.route,
      }))
    }
  } catch {
    // (Sin foto: la parada se queda con el recuadro neutro.)
  }
}
