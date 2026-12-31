import { puestaDesdeHoy } from './hoyPendientes'
import { todayIso } from './dateRange'
/**
 * (Tanda 10S7b, apartado 1) LOS VUELOS: LO QUE INFORMA SE ACTUALIZA SOLO, LO QUE MUEVE PARADAS SE PREGUNTA.
 *
 * Al guardar, cambiar o quitar el vuelo (`alCambiarElVuelo`, lo llaman las pantallas de RESERVAS donde antes llamaban a `rehacerPorCambioDeVuelo`):
 *  1. SIEMPRE, con y sin pase, y sin mover ni una parada: el plan de la llegada y el de la vuelta que da el motor (`Route.planLlegada`, `Route.planVuelta`: «Hoy vuelves a casa», la ficha
 *     de llegada, la hoja del resumen del vuelo…) se vuelven a poner con la hora nueva.
 *  2. SOLO con pase y preguntando: si adaptar el primer día de ciudad y el último (y el de vuelta si lo monta el motor) a los vuelos cambiaría algo, sale la alerta «¿Adaptamos tu primer y tu
 *     último día a tus vuelos?» (`AlertaAdaptarVuelos`). «Sí, adaptarlos» pone esos días adaptados (SOLO esos: nunca la ruta entera, y con el mismo orden de días) con una franja
 *     «Hemos adaptado tus días a tus vuelos» y [Deshacer]. «Ahora no» no cambia nada (y el botón «Reorganizar» se queda en esos días). Si no cambiaría nada, no sale alerta.
 *  CÓMO SE ADAPTA CADA DÍA (sin tocar el motor): el motor solo sabe adaptar la LLEGADA rehaciendo la ruta entera (el día 1 pasa al día 2, se cae otro día…), así que el primer día no se rehace:
 *  se RECORTA (`recortarAlVuelo`): lo que quedaría antes de que llegues (llegada + lo que tarda el punto de llegada al centro) pasa a «Lugares pendientes», sin perder nada ni mover otro día. El día de
 *  vuelta, si lo monta el motor, sí se rehace con él (`/api/rebuild-day`, que lo adapta bien solo). Si no hay día de vuelta, el último día se recorta: lo que quedaría después de salir hacia el
 *  aeropuerto (la hora del vuelo menos lo que hay que salir antes) pasa a «Lugares pendientes».
 *  Los días que el viajero cambió a mano, los de excursión, los suyos y los añadidos no se tocan nunca. La alerta es de quien ha cambiado el vuelo: vive en su pantalla, no en el viaje.
 *  El botón «Reorganizar» (`diasQueCambian`) usa `diaAdaptadoAlVuelo`: en el primer y el último día mira el vuelo (nada antes de la llegada ni después de irse al aeropuerto).
 */
import type { DayPlan, Route } from './types'
import type { Reservation } from './bookings'
import type { PlanLlegada, PlanVuelta } from './planLlegadaVuelta'
import type { CambioDeVuelo } from './cambioDeVuelo'
import { mapSingleGeneratedDay, type GeneratedDay } from './mapGeneratedRoute'
import { enrichRoutePhotos } from './placePhoto'
import { reservasParaMotor } from './engineReservas'
import { ordenDeLosDias } from './rebuildDay'
import { datosParaMotor, type DatosParaMotor } from './llegadaVuelta'
import { fetchArrivalInfo, medioOf, puntoDeLaMitad, tripModes, type ArrivalInfo } from './arrivalReturn'
import { parseTimeToMinutes } from './time'
import { isManualRoute } from './manualPlan'
import { isFreeDay } from './freeDays'
import { pagoActivo } from './pago'
import { hayPaseEnElViaje } from './paseDelViaje'
import { avisarArriba } from './avisoDeFallo'
import { guardianDeSitios } from './sinSitiosRepetidos'
import { conUltimoCambio } from './accionDeCambio'
import { fechaDelDia } from './nombreDeDia'
import { useRouteStore } from '../store/useRouteStore'
import { esDestinoDeCoche } from './experienceCategoryBank'
import { withUndo } from '../store/useAddFlowStore'
import { diasQueCambian, reorganizarDias, type CambioDeUnDia } from './reorganizarDia'
import { useReorganizarStore, alDeshacerOcultaLaHoja } from '../store/useReorganizarStore'
import { marcarDiaReorganizado } from './diaReorganizado'
import { cambioMinimo, claveDeSitio, diaBloqueado } from './reorganizarMinimo'

export interface DiaAdaptado {
  dayId: string
  dayNumber: number
  next: DayPlan
  /** Las paradas del día nuevo que no estaban donde están (para iluminarlas). */
  movidas: string[]
  /** (10S7c) Los imprescindibles que no caben en este día con el vuelo (el motor los marca): «El Coliseo no cabe el jueves.» + [Pasarlo a otro día]. Ya están en «Lugares pendientes»: nunca se pierden. */
  noCaben?: NoCabe[]
}

export interface NoCabe {
  dayId: string
  dayNumber: number
  stopId: string
  nombre: string
  /** «jueves» (el motor, con fechas) o null (sin fechas: se dice «el día 1»). */
  weekday: string | null
  /** (10R) false = no es un imprescindible: igualmente se dice que pasa a «Lugares pendientes» (en la línea de «Y N sitios más…»). Ausente = imprescindible. */
  imprescindible?: boolean
}

export interface PropuestaDeVuelos {
  dias: DiaAdaptado[]
  /** Lo que el motor dice ahora de la llegada y de la vuelta (`undefined` = no se ha podido pedir: se queda como está). */
  planes: { llegada?: PlanLlegada | null; vuelta?: PlanVuelta | null }
}

const firmaDelDia = (day: DayPlan): string => JSON.stringify([day.stops.map((stop) => `${stop.name}@${stop.time ?? ''}`), day.meals.map((meal) => `${meal.mealTime}@${meal.time ?? ''}`), (day.spareStops ?? []).map((stop) => stop.name)])

/** Un día que se puede adaptar sin pisar nada del viajero. */
function sePuedeRehacer(day: DayPlan): boolean {
  return !(day.originalSnapshot || day.userAdded || day.ownDay || (day.dayType === 'excursion' && !day.curatedTitle) || day.dayType === 'manual' || isFreeDay(day))
}

/** ¿La ruta es de las que rehace el motor (destino con días escritos y no a mano)? */
function esRutaDelMotor(route: Route): boolean {
  return !isManualRoute(route) && route.days.some((day) => day.timesAreFinal)
}

const enMinutos = (hora: string | null | undefined): number | null => (/^\d{1,2}:\d{2}$/.test(hora ?? '') ? parseTimeToMinutes(hora as string) : null)

/**
 * RECORTA un día a la ventana del vuelo: lo que empieza antes de `desde` (llegada + traslado al centro) o acaba después de `hasta` (salida hacia el aeropuerto) pasa a «Lugares pendientes», sin perder nada.
 * Nunca toca una parada con reserva ni la de la llegada; las comidas fuera de la ventana se quitan solo si el viajero no eligió restaurante. null = no cambia nada.
 */
export function recortarAlVuelo(day: DayPlan, ventana: { desde: number | null; hasta: number | null }): DayPlan | null {
  const { desde, hasta } = ventana
  const fuera = (stop: DayPlan['stops'][number]): boolean => {
    if (stop.reservedId || stop.isArrival) return false
    const inicio = enMinutos(stop.time)
    if (inicio === null) return false
    if (desde !== null && inicio < desde) return true
    return hasta !== null && inicio + (stop.durationMinutes || 30) > hasta
  }
  const sobran = day.stops.filter(fuera)
  const comidasFuera = day.meals.filter((meal) => {
    if (meal.chosenRestaurant) return false
    const inicio = enMinutos(meal.time)
    if (inicio === null) return false
    return (desde !== null && inicio < desde) || (hasta !== null && inicio + 45 > hasta)
  })
  if (sobran.length === 0 && comidasFuera.length === 0) return null
  const ya = new Set((day.spareStops ?? []).map((stop) => stop.name))
  return {
    ...day,
    stops: day.stops.filter((stop) => !sobran.includes(stop)),
    meals: day.meals.filter((meal) => !comidasFuera.includes(meal)),
    spareStops: [...(day.spareStops ?? []), ...sobran.filter((stop) => !ya.has(stop.name))],
    mealAfter: undefined,
  }
}

/** Los minutos que tarda el punto de llegada al centro y lo que hay que salir antes de la hora del vuelo; con datos de siempre si faltan. */
function tiemposDelVuelo(route: Route, info: ArrivalInfo | null): { alCentro: number; salirAntes: number } {
  const modos = tripModes(route)
  const mediaIda = info ? medioOf(info, modos.arrival) : null
  const mediaVuelta = info ? medioOf(info, modos.departure) : null
  const ida = puntoDeLaMitad(mediaIda, route.arrivalPointId, true).point
  const vuelta = puntoDeLaMitad(mediaVuelta, route.departurePointId, true).point
  return { alCentro: ida?.al_centro_min ?? 60, salirAntes: vuelta?.salir_antes_min ?? mediaVuelta?.salir_antes_min ?? 180 }
}

/**
 * (V86h) UNA SOLA FILA para los dos caminos que rehacen los días (`adaptarDiasDeCoche`, que rehace cada día desde la zona, y `propuestaDeVuelos`, que lo rehace con los vuelos): uno detrás de otro, y el segundo
 * parte de la ruta YA adaptada por el primero (la lee cuando le toca, no antes). Antes corrían a la vez y el último que escribía mandaba (Lanzarote: el día 3 a veces sin los Jameos).
 */
let colaDeAdaptar: Promise<unknown> = Promise.resolve()
export function enFilaDeAdaptar<T>(tarea: () => Promise<T>): Promise<T> {
  const siguiente = colaDeAdaptar.then(tarea, tarea)
  colaDeAdaptar = siguiente.catch(() => undefined)
  return siguiente
}

// Las respuestas del motor, un rato en memoria: la alerta y el botón «Reorganizar» piden lo mismo con segundos de diferencia.
const guardadas = new Map<string, { cuando: number; promesa: Promise<GeneratedDay | null> }>()
const VIDA_MS = 30_000

async function pedirDiaAlMotor(route: Route, reservations: Reservation[], vuelo: DatosParaMotor, dayNumber: number, mantenerOrden: boolean): Promise<GeneratedDay | null> {
  const orden = mantenerOrden ? ordenDeLosDias(route) : []
  const cuerpo = {
    destination: route.destination,
    // (V86h) Los mismos datos que `adaptarUnDiaDeCoche` y `adaptarDiasDeCoche`: en un destino en coche, la zona del alojamiento, el pase y el coche (los planes de la llegada y la vuelta salen de la misma cuenta que los días).
    answers: esDestinoDeCoche(route.destination) ? { ...route.answers, zona: route.accommodationZone ?? 'nose', pase: true, coche: route.answers.coche ?? 'alquiler' } : route.answers,
    ...(esDestinoDeCoche(route.destination) ? { zona: route.accommodationZone ?? 'nose', pase: true, coche: route.answers.coche ?? 'alquiler' } : {}),
    all_days: route.days.filter((other) => !other.isReturnLeg).map((other) => ({ day_number: other.dayNumber, city: other.city })),
    day_number: dayNumber,
    must_include_places: route.mustIncludePlaces ?? [],
    inside_names: route.insideNames ?? [],
    reservas: reservasParaMotor(reservations),
    ...vuelo,
    ...(orden.length > 0 ? { force_order: orden } : {}),
  }
  const clave = JSON.stringify(cuerpo)
  const ahora = Date.now()
  for (const [k, v] of guardadas) if (ahora - v.cuando > VIDA_MS) guardadas.delete(k)
  const ya = guardadas.get(clave)
  if (ya) return ya.promesa
  const promesa = (async () => {
    try {
      const response = await fetch('/api/rebuild-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      if (!response.ok) return null
      const body = (await response.json()) as { day?: GeneratedDay }
      return body.day ?? null
    } catch {
      return null
    }
  })()
  guardadas.set(clave, { cuando: ahora, promesa })
  return promesa
}

/** (V57) La reserva del coche de alquiler (horas de recogida y devolución). El probador de Reorganizar del panel la pasa él (sin tocar el estado); la app, sin pasarla, lee la del viaje de verdad. */
export type CocheReservado = { horaRecogida?: string | null; horaDevolucion?: string | null } | null

async function datosDelVuelo(route: Route, reservations: Reservation[], coche: CocheReservado = useRouteStore.getState().rentalVehicleBooking): Promise<{ vuelo: DatosParaMotor; info: ArrivalInfo | null }> {
  const info = await fetchArrivalInfo(route.destination).catch(() => null)
  return { vuelo: datosParaMotor(route, reservations, info, { paraAvisos: true, coche }), info }
}

function movidasDe(antes: DayPlan, despues: DayPlan): string[] {
  const ids = antes.stops.map((stop) => stop.id)
  return despues.stops.filter((stop, i) => stop.id !== ids[i]).map((stop) => stop.id)
}

/**
 * (FINDE paso 6) El día de vuelta con vuelo nunca lleva «Hora de cenar» si el vuelo sale antes de las 21:00, ni «Hora de comer» si el motor dice «mañana sin comida» o «corta» (probador: vuelo 15:30 → COMIDA y CENA después de «Fin del día»).
 * Solo se aplica al día de vuelta que acaba de montar el motor (`isReturnLeg`).
 */
function sinComidasDeLaVuelta(mapeado: DayPlan, generado: GeneratedDay, route: Route): DayPlan {
  if (!mapeado.isReturnLeg) return mapeado
  const horaVuelo = enMinutos(generado.return_day?.hora ?? route.departureFlightTime ?? '')
  const sinComer = /sin_comida|corta/.test(generado.return_day?.lleva ?? '')
  const comidas = mapeado.meals.filter((comida) => !(comida.mealTime === 'dinner' && horaVuelo !== null && horaVuelo < 21 * 60) && !(comida.mealTime === 'lunch' && sinComer))
  if (comidas.length === mapeado.meals.length) return mapeado
  const sigue = (cual: 'lunch' | 'dinner') => comidas.some((comida) => comida.mealTime === cual)
  const despuesDe = mapeado.mealAfter
  return { ...mapeado, meals: comidas, mealAfter: despuesDe ? { ...(sigue('lunch') && despuesDe.lunch !== undefined ? { lunch: despuesDe.lunch } : {}), ...(sigue('dinner') && despuesDe.dinner !== undefined ? { dinner: despuesDe.dinner } : {}) } : undefined }
}

/** (V100b) El día sin las paradas que se repiten; la comida sigue detrás de la misma parada. */
function quitarDelDia(day: DayPlan, sobra: (stop: DayPlan['stops'][number]) => boolean): DayPlan {
  const stops = day.stops.filter((stop) => !sobra(stop))
  if (stops.length === day.stops.length) return day
  const mealAfter = day.mealAfter
    ? Object.fromEntries(Object.entries(day.mealAfter).map(([comida, i]) => [comida, day.stops.slice(0, (i as number) + 1).filter((stop) => !sobra(stop)).length - 1]))
    : undefined
  return { ...day, stops, mealAfter }
}

/** El día de vuelta rehecho por el motor con la hora de la vuelta, sin los sitios que ya están en otro día; null si no cambia nada. */
async function diaDeVueltaNuevo(route: Route, day: DayPlan, generado: GeneratedDay): Promise<DiaAdaptado | null> {
  const montado = sinComidasDeLaVuelta(mapSingleGeneratedDay(route.destination, generado, day), generado, route)
  // (V100b) Antes, un solo sitio repetido tiraba el día entero y la vuelta se quedaba vacía: ahora se quita solo lo repetido (una reserva nunca).
  const propios = new Set(day.stops.map((stop) => claveDeSitio(stop.name)))
  const deOtros = new Set(route.days.filter((other) => other.id !== day.id).flatMap((other) => other.stops.filter((stop) => !stop.isArrival && !stop.isBreak).map((stop) => claveDeSitio(stop.name))))
  const next = quitarDelDia(montado, (stop) => !stop.isArrival && !stop.isBreak && !stop.reservedId && !propios.has(claveDeSitio(stop.name)) && deOtros.has(claveDeSitio(stop.name)))
  await enrichRoutePhotos({ ...route, days: [next] }).catch(() => {})
  if (firmaDelDia(next) === firmaDelDia(day)) return null
  return { dayId: day.id, dayNumber: day.dayNumber, next, movidas: movidasDe(day, next) }
}

/**
 * (LL, Lanzarote) Un día de un destino en coche, rehecho por el motor desde la zona del viajero y con SUS vuelos: el día 1 es el de llegada (con la hora útil), el último es el de vuelta
 * (con la hora límite del coche en la T1), y lo que va en medio se reparte en consecuencia. Un solo camino para todos los días: el del motor. null si el día no cambia.
 */
async function adaptarUnDiaDeCoche(route: Route, day: DayPlan, vuelo: DatosParaMotor, reservations: Reservation[] = useRouteStore.getState().reservations): Promise<DiaAdaptado | null> {
  const zona = route.accommodationZone
  const deCoche = esDestinoDeCoche(route.destination)
  const coche = route.answers.coche ?? 'alquiler'
  const orden = ordenDeLosDias(route)
  // (LL parte 2) UN SOLO CAMINO también en Roma: el día de llegada (franjas F0 a F7), el reparto de los días y el de vuelta los monta el motor, igual que al rehacer el viaje o un día suelto. Nunca se recorta el día normal.
  const cuerpo = {
    destination: route.destination,
    answers: deCoche ? { ...route.answers, zona: zona ?? 'nose', pase: true, coche } : route.answers,
    ...(deCoche ? { zona: zona ?? 'nose', pase: true, coche } : {}),
    all_days: route.days.filter((other) => !other.isReturnLeg).map((other) => ({ day_number: other.dayNumber, city: other.city })),
    day_number: day.dayNumber,
    must_include_places: route.mustIncludePlaces ?? [],
    inside_names: route.insideNames ?? [],
    reservas: reservasParaMotor(reservations),
    ...vuelo,
    ...(orden.length > 0 ? { force_order: orden } : {}),
    // (V87, 5) Lo que ya llevan los OTROS días: el día de vuelta de un destino en coche no lo repite (y, si se queda sin nada, el motor lo rellena con lo que quepa antes del aeropuerto). Solo el día de vuelta lo usa.
    ...(day.isReturnLeg ? { vistos: route.days.filter((other) => other.id !== day.id).flatMap((other) => other.stops.filter((stop) => !stop.passThrough && !stop.isBreak && !stop.saltada).flatMap((stop) => [stop.name, ...(stop.fullName && stop.fullName !== stop.name ? [stop.fullName] : [])])) } : {}),
  }
  try {
    const response = await fetch('/api/rebuild-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    if (!response.ok) return null
    const generado = ((await response.json()) as { day?: GeneratedDay }).day
    if (!generado) return null
    const next = sinComidasDeLaVuelta(mapSingleGeneratedDay(route.destination, generado, day), generado, route)
    await enrichRoutePhotos({ ...route, days: [next] }).catch(() => {})
    if (firmaDelDia(next) === firmaDelDia(day)) return null
    return { dayId: day.id, dayNumber: day.dayNumber, next, movidas: movidasDe(day, next) }
  } catch {
    return null
  }
}

/** Cómo se adapta un día de la ruta a los vuelos de ahora. */
async function adaptarUnDia(route: Route, day: DayPlan, vuelo: DatosParaMotor, info: ArrivalInfo | null, generadoDeVuelta: GeneratedDay | null, reservations?: Reservation[]): Promise<DiaAdaptado | null> {
  if (!sePuedeRehacer(day)) return null
  if (esDestinoDeCoche(route.destination)) return adaptarUnDiaDeCoche(route, day, vuelo, reservations)
  if (day.isReturnLeg) return vuelo.vuelta && generadoDeVuelta ? diaDeVueltaNuevo(route, day, generadoDeVuelta) : null
  const ciudad = route.days.filter((other) => !other.isReturnLeg)
  const esPrimero = ciudad[0]?.id === day.id
  const esUltimo = ciudad[ciudad.length - 1]?.id === day.id
  const hayDiaDeVuelta = route.days.some((other) => other.isReturnLeg)
  // (LL parte 2) Un solo camino: los días de la llegada, el reparto y la vuelta los monta el motor. Solo el último día de ciudad SIN día de vuelta aparte (una sola fecha de vuelta) se recorta hasta la salida, como antes.
  if ((vuelo.llegada || vuelo.vuelta) && !(esUltimo && !hayDiaDeVuelta && vuelo.vuelta)) return adaptarUnDiaDeCoche(route, day, vuelo, reservations)
  const tiempos = tiemposDelVuelo(route, info)
  const llegada = vuelo.llegada ? enMinutos(vuelo.llegada.hora) : null
  const salida = vuelo.vuelta ? enMinutos(vuelo.vuelta.hora) : null
  const desde = esPrimero && llegada !== null ? llegada + tiempos.alCentro : null
  // La salida solo recorta el último día de ciudad cuando no hay día de vuelta (con él, es el día de vuelta quien se va).
  const hasta = esUltimo && !hayDiaDeVuelta && salida !== null ? salida - tiempos.salirAntes : null
  if (desde === null && hasta === null) return null
  // (10S7c) El motor adapta ESE día (modo aparte, `/api/adaptar-dia-vuelo`): mismas paradas, vueltas a ordenar y a poner en hora para que quepan las máximas; lo que no cabe, a «Lugares pendientes».
  // Si el motor no responde, se recorta en el cliente como en la 10S7b (nada se queda sin adaptar por un fallo de red).
  const delMotor = await adaptarDiaConElMotor(route, day, { desde, hasta })
  if (delMotor !== undefined) return delMotor
  const next = recortarAlVuelo(day, { desde, hasta })
  return next ? { dayId: day.id, dayNumber: day.dayNumber, next, movidas: [] } : null
}

// ── (10S7c) El modo del motor «adaptar solo este día al vuelo» ──────────────────────────────────────────────────────────────────────────────────────

/** Lo que devuelve `POST /api/adaptar-dia-vuelo` (contrato en docs/dias/_estado_10s7c_X.md). */
export interface RespuestaAdaptarDia {
  changed: boolean
  weekday: string | null
  order: { id: string; time: string; changed: boolean }[]
  spare: { id: string; name: string; reason: string; imprescindible: boolean; esLlegada?: boolean }[]
  imprescindiblesFuera: { id: string; name: string; weekday?: string | null; reason?: string }[]
  meals?: { index: number; mealTime: string; time: string | null; keep: boolean; afterId: string | null }[]
  fin?: string | null
  margenFinal?: number | null
}

/** Pone en el día lo que dice el motor. Función pura: la usan el cliente y la prueba. null = no cambia nada. */
export function aplicarAdaptacionDelMotor(day: DayPlan, respuesta: RespuestaAdaptarDia, comidasEnviadas: number[]): DiaAdaptado | null {
  if (!respuesta.changed) return null
  const porId = new Map(day.stops.map((stop) => [stop.id, stop]))
  const stops: DayPlan['stops'] = []
  for (const fila of respuesta.order) {
    const stop = porId.get(fila.id)
    if (stop) stops.push(stop.reservedId ? stop : { ...stop, time: fila.time, ...(fila.changed ? { nextLegPending: true } : {}) })
  }
  // Nunca se pierde una parada: lo que el motor no ha devuelto ni en «order» ni en «spare» se queda donde estaba.
  const dichas = new Set([...respuesta.order.map((fila) => fila.id), ...respuesta.spare.map((fila) => fila.id)])
  for (const stop of day.stops) if (!dichas.has(stop.id)) stops.push(stop)
  const ya = new Set((day.spareStops ?? []).map((stop) => stop.name))
  const nuevas = respuesta.spare
    .map((fila) => porId.get(fila.id))
    .filter((stop): stop is DayPlan['stops'][number] => Boolean(stop) && !ya.has((stop as DayPlan['stops'][number]).name))
    .map((stop) => ({ ...stop, spareReason: 'Con tu vuelo no te da tiempo ese día.' }))
  const porIndice = new Map((respuesta.meals ?? []).map((fila) => [fila.index, fila]))
  const meals: DayPlan['meals'] = []
  const mealAfter: { lunch?: number; dinner?: number } = {}
  day.meals.forEach((meal) => {
    const posicion = comidasEnviadas.indexOf(day.meals.indexOf(meal))
    const fila = posicion >= 0 ? porIndice.get(posicion) : undefined
    if (!fila) return void meals.push(meal)
    if (!fila.keep && !meal.chosenRestaurant) return
    meals.push(fila.time ? { ...meal, time: fila.time } : meal)
    const donde = fila.afterId === null ? -1 : stops.findIndex((stop) => stop.id === fila.afterId)
    if (fila.mealTime === 'lunch' || fila.mealTime === 'dinner') mealAfter[fila.mealTime === 'lunch' ? 'lunch' : 'dinner'] = donde
  })
  const next: DayPlan = {
    ...day,
    stops: stops.filter((stop) => !respuesta.spare.some((fila) => fila.id === stop.id)),
    meals,
    spareStops: [...(day.spareStops ?? []), ...nuevas],
    mealAfter: Object.keys(mealAfter).length > 0 ? mealAfter : undefined,
  }
  // (10R §0b) TODAS las paradas de ese día que no caben (imprescindibles o no; no la llegada, que no es un sitio): nada pasa a «Lugares pendientes» sin que se diga.
  const fuera = new Map(respuesta.imprescindiblesFuera.map((fila) => [fila.id, fila]))
  const noCaben: NoCabe[] = [
    ...respuesta.imprescindiblesFuera.map((fila) => ({ dayId: day.id, dayNumber: day.dayNumber, stopId: fila.id, nombre: fila.name, weekday: fila.weekday ?? respuesta.weekday ?? null })),
    ...respuesta.spare
      .filter((fila) => !fuera.has(fila.id) && !fila.esLlegada)
      .map((fila) => ({ dayId: day.id, dayNumber: day.dayNumber, stopId: fila.id, nombre: fila.name, weekday: respuesta.weekday ?? null, imprescindible: false })),
  ]
  return { dayId: day.id, dayNumber: day.dayNumber, next, movidas: respuesta.order.filter((fila) => fila.changed).map((fila) => fila.id), noCaben }
}

/**
 * Pide al motor adaptar ESE día a la ventana del vuelo y lo pone. undefined = el motor no ha respondido (que el cliente recorte); null = no cambia nada; si no, el día adaptado.
 */
async function adaptarDiaConElMotor(route: Route, day: DayPlan, ventana: { desde: number | null; hasta: number | null }): Promise<DiaAdaptado | null | undefined> {
  const comidas = day.meals.map((meal, i) => ({ meal, i })).filter(({ meal }) => enMinutos(meal.time) !== null)
  const cuerpo = {
    destination: route.destination,
    date: fechaDelDia(route, day.dayNumber),
    season: route.answers.season ?? null,
    desde: ventana.desde,
    hasta: ventana.hasta,
    stops: day.stops.map((stop) => ({
      id: stop.id,
      name: stop.name,
      fullName: stop.fullName,
      time: stop.time,
      durationMinutes: stop.durationMinutes,
      coordinates: stop.coordinates,
      reservedId: stop.reservedId ?? null,
      isArrival: stop.isArrival === true,
      night: stop.isNightExperience === true,
      freeTour: stop.isFreeTour === true,
    })),
    meals: comidas.map(({ meal }) => ({ mealTime: meal.mealTime, time: meal.time, chosenRestaurant: Boolean(meal.chosenRestaurant) })),
  }
  try {
    const response = await fetch('/api/adaptar-dia-vuelo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    if (!response.ok) return undefined
    const respuesta = (await response.json()) as RespuestaAdaptarDia
    if (!respuesta || !Array.isArray(respuesta.order) || !Array.isArray(respuesta.spare)) return undefined
    return aplicarAdaptacionDelMotor(day, { ...respuesta, imprescindiblesFuera: respuesta.imprescindiblesFuera ?? [] }, comidas.map(({ i }) => i))
  } catch {
    return undefined
  }
}

/** Los días que se adaptan al vuelo: el primero de ciudad, el último de ciudad y el de vuelta (si lo hay). */
function diasDeVuelo(route: Route): DayPlan[] {
  const ciudad = route.days.filter((day) => !day.isReturnLeg)
  const vuelta = route.days.find((day) => day.isReturnLeg)
  const lista = [ciudad[0], ciudad[ciudad.length - 1], vuelta].filter((day): day is DayPlan => Boolean(day))
  return lista.filter((day, i) => lista.findIndex((other) => other.id === day.id) === i)
}

/** (V74) El día de vuelta que vuelve a montar el motor no repite lo que ya está en otro día (el guardián de sitios repetidos no guardaría el cambio entero): lo repetido se queda solo en su día. */
function sinRepetirLoDeOtrosDias(route: Route, vueltaActual: DayPlan, next: DayPlan): DayPlan {
  const enOtrosDias = new Set(route.days.filter((other) => !other.isReturnLeg).flatMap((other) => other.stops.filter((stop) => !stop.isArrival && !stop.isBreak).map((stop) => claveDeSitio(stop.name))))
  const eranDeLaVuelta = new Set(vueltaActual.stops.map((stop) => claveDeSitio(stop.name)))
  return quitarDelDia(next, (stop) => !stop.isArrival && !stop.isBreak && !stop.reservedId && !eranDeLaVuelta.has(claveDeSitio(stop.name)) && enOtrosDias.has(claveDeSitio(stop.name)))
}

/**
 * Pide al motor lo que cambia con los vuelos de ahora: los planes (siempre) y los días que cambiarían (primero, último y vuelta; solo los que se pueden adaptar). No toca la ruta.
 * Devuelve null si la ruta no es de las que rehace el motor.
 */
export async function propuestaDeVuelos(route: Route, reservations: Reservation[], opciones: { /** (V57, probador del panel) Forzar con o sin pase en vez de leerlo de la cuenta. */ pase?: boolean; coche?: CocheReservado; /** (V68, SOLO para las capturas de «antes») Lo que proponía el motor día por día, sin el cambio mínimo. */ sinMinimo?: boolean; /** (V74, SOLO desarrollo y pruebas) El «hoy» con que se deciden los días que ya pasaron (no se tocan): los viajes de prueba tienen fechas fijas y con el tiempo quedan en el pasado. */ hoy?: string } = {}): Promise<PropuestaDeVuelos | null> {
  if (!esRutaDelMotor(route)) return null
  const conPase = opciones.pase ?? pagoActivo()
  const { vuelo, info } = await datosDelVuelo(route, reservations, opciones.coche)
  const ciudad = route.days.filter((day) => !day.isReturnLeg)
  const planes: PropuestaDeVuelos['planes'] = {}
  // Los planes: la llegada sale del día 1 con el orden que el motor decide (el mismo plan que daba el rehacer); la vuelta, del día de vuelta.
  if (ciudad[0]) {
    const dia1 = await pedirDiaAlMotor(route, reservations, vuelo, ciudad[0].dayNumber, false)
    if (dia1) planes.llegada = vuelo.llegada ? (dia1.arrival_plan ?? null) : null
  }
  const vueltaDia = route.days.find((day) => day.isReturnLeg)
  let generadoDeVuelta: GeneratedDay | null = null
  if (vuelo.vuelta) {
    generadoDeVuelta = await pedirDiaAlMotor(route, reservations, vuelo, vueltaDia ? vueltaDia.dayNumber : ciudad.length + 1, true)
    if (generadoDeVuelta) planes.vuelta = generadoDeVuelta.return_day ?? null
  } else {
    planes.vuelta = null
  }
  // Los días que cambiarían (solo con pase: lo gratis nunca mueve paradas).
  const dias: DiaAdaptado[] = []
  if (conPase) {
    // (LL) Lanzarote: el reparto entero depende del día de llegada y del de vuelta, así que se miran todos los días.
    for (const day of esDestinoDeCoche(route.destination) || vuelo.llegada || vuelo.vuelta ? route.days : diasDeVuelo(route)) {
      // (V68) Los días que ya pasaron y lo ya hecho de hoy están bloqueados: Reorganizar no los toca.
      if (diaBloqueado(route, day, opciones.hoy)) continue
      const adaptado = await adaptarUnDia(route, day, vuelo, info, generadoDeVuelta, reservations)
      if (adaptado) dias.push(adaptado)
    }
    // (V68) El cambio MÍNIMO y nada se quita: con el vuelo de llegada solo cambia el día de la llegada; lo que no cabe va al día donde mejor quepa o a «Lugares pendientes» (src/lib/reorganizarMinimo.ts).
    if (dias.length > 0 && !opciones.sinMinimo) {
      const minimo = await cambioMinimo(route, dias, { hayLlegada: Boolean(vuelo.llegada), hayVuelta: Boolean(vuelo.vuelta), enCoche: esDestinoDeCoche(route.destination), hoy: opciones.hoy })
      dias.length = 0
      dias.push(...minimo)
    }
    nadaTrasLaSalida(route, dias, vuelo, info)
  }
  // (LL parte 2) El día de vuelta depende de lo que ya se ve en los demás días (la Roma antigua pasa al día 2, el día que se cae…): se pide otra vez con el orden y los días YA adaptados, para que adaptar dos veces dé lo mismo.
  const vueltaPropuesta = dias.find((dia) => route.days.find((other) => other.id === dia.dayId)?.isReturnLeg)
  const hayOtrosCambios = dias.some((dia) => !route.days.find((other) => other.id === dia.dayId)?.isReturnLeg)
  const vueltaActual = route.days.find((day) => day.isReturnLeg)
  // (Batería del 13-dic) Si SOLO cambiaría el día de vuelta, se comprueba por el mismo camino con el que se guardó la vez anterior (con lo que ya llevan los otros días): si por ahí no cambia nada, ya está bien.
  // Sin esto, poner dos veces el mismo vuelo proponía quitar del día de vuelta la visita que la primera vez se había dejado.
  if (conPase && vuelo.vuelta && vueltaActual && !hayOtrosCambios && vueltaPropuesta) {
    const comprobada = await adaptarUnDiaDeCoche(route, vueltaActual, vuelo, reservations)
    if (!comprobada || firmaDelDia(sinRepetirLoDeOtrosDias(route, vueltaActual, comprobada.next)) === firmaDelDia(vueltaActual)) dias.splice(dias.indexOf(vueltaPropuesta), 1)
  }
  // (V100b) También en coche: la vuelta se pide con lo que de verdad queda en los otros días (si no, perdía la versión corta del día que se movió a ella, con sus imprescindibles).
  if (conPase && vuelo.vuelta && vueltaActual && hayOtrosCambios) {
    const nueva: Route = { ...route, days: route.days.map((other) => dias.find((dia) => dia.dayId === other.id)?.next ?? other) }
    const segunda = await adaptarUnDiaDeCoche(nueva, nueva.days.find((day) => day.isReturnLeg) ?? vueltaActual, vuelo, reservations)
    const resto = dias.filter((dia) => dia !== vueltaPropuesta)
    dias.length = 0
    // (V100b) Si la segunda vez sale igual que la primera (null: «no cambia nada»), vale la primera: antes se perdía y el día de vuelta se quedaba vacío.
    const elegida = segunda ?? vueltaPropuesta ?? null
    const vueltaSinRepetidos = elegida ? { ...elegida, dayId: vueltaActual.id, next: sinRepetirLoDeOtrosDias(nueva, vueltaActual, elegida.next) } : null
    dias.push(...resto, ...(vueltaSinRepetidos ? [vueltaSinRepetidos] : []))
  }
  return { dias, planes }
}

/**
 * (V130g §4) NADA ACABA DESPUÉS DE LA HORA DE SALIR: el último día sin día de vuelta aparte se vuelve a mirar al final, porque lo que se hace después del motor (juntar los grupos que van juntos)
 * podía volver a meter el Coliseo y el Foro hasta las 15:30 con el vuelo a las 15:00. Lo que sobra pasa a «Lugares pendientes» y sale en el aviso de «no cabe».
 */
function nadaTrasLaSalida(route: Route, dias: DiaAdaptado[], vuelo: DatosParaMotor, info: ArrivalInfo | null): void {
  if (!vuelo.vuelta || esDestinoDeCoche(route.destination) || route.days.some((day) => day.isReturnLeg)) return
  const ultimo = route.days[route.days.length - 1]
  const salida = enMinutos(vuelo.vuelta.hora)
  const i = dias.findIndex((dia) => dia.dayId === ultimo?.id)
  if (salida === null || i < 0) return
  const recortado = recortarAlVuelo(dias[i].next, { desde: null, hasta: salida - tiemposDelVuelo(route, info).salirAntes })
  if (recortado) dias[i] = { ...dias[i], next: recortado }
}

/**
 * Para el botón «Reorganizar»: el día adaptado al vuelo si este día es el primero, el último o el de vuelta, hay vuelo, y adaptarlo cambiaría algo. null en cualquier otro caso.
 */
export async function diaAdaptadoAlVuelo(route: Route, reservations: Reservation[], dayId: string): Promise<DiaAdaptado | null> {
  return (await adaptacionAlVuelo(route, reservations, dayId)).adaptado
}

/**
 * (V61) Lo mismo con una respuesta más: `manda` = el motor de los vuelos es quien decide ESTE día (hay vuelo y el día es de los que rehace el motor). Entonces el orden suelto de
 * `/api/reorganizar-dia` (que no sabe de vuelos ni de la hora del Free Tour) NO puede volver a tocarlo: si el motor no cambia nada, el día ya está bien y Reorganizar no propone nada (dos veces seguidas = lo mismo).
 */
export async function adaptacionAlVuelo(route: Route, reservations: Reservation[], dayId: string): Promise<{ manda: boolean; adaptado: DiaAdaptado | null; /** (V68) TODOS los días que cambian con el vuelo (el de la llegada y los que reciben lo que no cabe): el cambio mínimo se calcula de una vez. */ todos: DiaAdaptado[] }> {
  const ninguno = { manda: false, adaptado: null, todos: [] as DiaAdaptado[] }
  if (!pagoActivo() || !esRutaDelMotor(route)) return ninguno
  const { vuelo } = await datosDelVuelo(route, reservations)
  const day = (esDestinoDeCoche(route.destination) || vuelo.llegada || vuelo.vuelta ? route.days : diasDeVuelo(route)).find((other) => other.id === dayId)
  if (!day || !sePuedeRehacer(day) || diaBloqueado(route, day)) return ninguno
  if (!vuelo.llegada && !vuelo.vuelta) return ninguno
  // (V68) Una sola propuesta para todo el viaje (guardada 30 s: el botón la pide día por día): el motor rehace el día de la llegada y el cambio mínimo reparte lo que no cabe.
  const propuesta = await propuestaDeVuelosGuardada(route, reservations)
  const todos = propuesta?.dias ?? []
  return { manda: true, adaptado: todos.find((dia) => dia.dayId === dayId) ?? null, todos }
}

const propuestasGuardadas = new Map<string, { cuando: number; promesa: Promise<PropuestaDeVuelos | null> }>()
function propuestaDeVuelosGuardada(route: Route, reservations: Reservation[]): Promise<PropuestaDeVuelos | null> {
  const clave = JSON.stringify([route.id, route.accommodationZone ?? null, route.arrivalFlightTime, route.departureFlightTime, route.arrivalPointId, route.departurePointId ?? null, route.days.map((day) => firmaDelDia(day)), reservasParaMotor(reservations)])
  const ahora = Date.now()
  for (const [k, v] of propuestasGuardadas) if (ahora - v.cuando > VIDA_MS) propuestasGuardadas.delete(k)
  const ya = propuestasGuardadas.get(clave)
  if (ya) return ya.promesa
  // (V86h) En la misma fila que `adaptarDiasDeCoche`: si se están rehaciendo los días, esta propuesta espera y parte de la ruta ya adaptada.
  const promesa = enFilaDeAdaptar(async () => {
    const ahoraMismo = useRouteStore.getState()
    const mismo = ahoraMismo.route?.id === route.id
    return propuestaDeVuelos(mismo && ahoraMismo.route ? ahoraMismo.route : route, mismo ? ahoraMismo.reservations : reservations)
  })
  propuestasGuardadas.set(clave, { cuando: ahora, promesa })
  return promesa
}

/** Pone los días adaptados (UNA franja con [Deshacer], UN solo aviso para los demás) y los ilumina. Un día que el viajero cambió mientras tanto no se pisa. */
export function ponerDiasAdaptados(dias: DiaAdaptado[], mensaje = 'Hemos adaptado tus días a tus vuelos'): number {
  const vigentes = dias.filter((dia) => {
    const actual = useRouteStore.getState().route?.days.find((other) => other.id === dia.dayId)
    return actual && sePuedeRehacer(actual)
  })
  if (vigentes.length === 0) return 0
  const antes = useRouteStore.getState().route
  withUndo(mensaje, () => {
    for (const dia of vigentes) useRouteStore.getState().replaceDayRebuilt(dia.dayId, dia.next)
    // (V68) Nunca un sitio dos veces: se mira el resultado COMPLETO (a mitad hay repetidos transitorios); si repite uno nuevo, no se guarda.
    const resultado = useRouteStore.getState().route
    if (antes && resultado) {
      const guardado = guardianDeSitios(antes, resultado, 'reorganizar')
      if (!guardado.ok) useRouteStore.setState({ route: guardado.route })
    }
    const despues = useRouteStore.getState().route
    if (despues) useRouteStore.setState({ route: conUltimoCambio(antes, despues, { tipo: 'reorganizar', dia_n: vigentes[0].dayNumber, fecha: fechaDelDia(despues, vigentes[0].dayNumber), n: vigentes.length }) })
  })
  // (V61) [Deshacer] no abre ninguna hoja sola, y los días adaptados quedan marcados: el botón «Reorganizar» no vuelve por ellos hasta que el viajero cambie algo de verdad.
  alDeshacerOcultaLaHoja()
  for (const dia of vigentes) {
    const queda = useRouteStore.getState().route?.days.find((other) => other.id === dia.dayId)
    if (queda) marcarDiaReorganizado(queda)
  }
  useReorganizarStore.getState().iluminar(vigentes.flatMap((dia) => dia.movidas))
  useReorganizarStore.getState().ponerNoCaben(vigentes.flatMap((dia) => dia.noCaben ?? []))
  return vigentes.length
}

// ── (V130d §1) El último día vacío se prepara solo ──────────────────────────────────────────────────────────────────

/**
 * Con la vuelta puesta, el último día VACÍO y pase en el viaje (el mío o el de otro que vaya), se prepara solo: el motor monta ESE día y no se mueve nada de los demás (lo repetido no entra).
 * No pregunta ni lleva [Deshacer]: un aviso arriba. Con paradas ya puestas no hace nada (se pregunta como siempre). Devuelve el id del día preparado, o null.
 */
async function prepararElUltimoDia(): Promise<string | null> {
  const { route, reservations } = useRouteStore.getState()
  if (!route || !route.departureFlightTime) return null
  const ultimo = route.days.find((day) => day.isReturnLeg) ?? route.days[route.days.length - 1]
  const vacio = (day: DayPlan) => !day.stops.some((stop) => !stop.isArrival && !stop.isBreak)
  if (!ultimo || !vacio(ultimo) || ultimo.userAdded || ultimo.ownDay || ultimo.dayType === 'excursion' || diaBloqueado(route, ultimo)) return null
  if (!(await hayPaseEnElViaje())) return null
  const { vuelo } = await datosDelVuelo(route, reservations)
  if (!vuelo.vuelta) return null
  const montado = await enFilaDeAdaptar(() => adaptarUnDiaDeCoche(route, ultimo, vuelo, reservations))
  if (!montado) return null
  const next = sinRepetirLoDeOtrosDias(route, ultimo, montado.next)
  // Si mientras tanto el viajero ha puesto algo ahí, no se pisa.
  const ahora = useRouteStore.getState().route
  const actual = ahora?.days.find((day) => day.id === ultimo.id)
  if (!ahora || ahora.id !== route.id || !actual || !vacio(actual) || vacio(next)) return null
  useRouteStore.getState().replaceDayRebuilt(ultimo.id, next)
  const queda = useRouteStore.getState().route?.days.find((day) => day.id === ultimo.id)
  if (queda) marcarDiaReorganizado(queda)
  avisarArriba('Hemos preparado tu último día')
  return ultimo.id
}

/** Lo preparado no se vuelve a ofrecer (salvo que la propuesta traiga ahí algo que sale de otro día: entonces se pregunta, para no perderlo). */
function sinElPreparado(route: Route, dias: DiaAdaptado[], preparado: string | null): DiaAdaptado[] {
  if (!preparado) return dias
  const deOtros = new Set(route.days.filter((day) => day.id !== preparado).flatMap((day) => day.stops.filter((stop) => !stop.isArrival && !stop.isBreak).map((stop) => claveDeSitio(stop.name))))
  return dias.filter((dia) => dia.dayId !== preparado || dia.next.stops.some((stop) => deOtros.has(claveDeSitio(stop.name))))
}

// ── El enganche ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

let ultimaPeticion = 0
let acumulados: CambioDeVuelo[] = []

/**
 * Lo que pasa cuando el viajero pone, cambia o quita el vuelo (o elige la zona del alojamiento). Dos cambios seguidos (la ida y la vuelta al guardar la hoja) se juntan en uno; gana el último.
 */
export async function alCambiarElVuelo(cambio: CambioDeVuelo): Promise<void> {
  acumulados.push(cambio)
  const mia = ++ultimaPeticion
  await new Promise((resolver) => window.setTimeout(resolver, 60))
  if (mia !== ultimaPeticion) return
  const cambios = acumulados
  acumulados = []
  const inicial = useRouteStore.getState().route
  if (!inicial) return
  // (LZ2a) Lanzarote: elegir la zona rehace cada día desde la zona del viajero (solo con pase; lo gratis usa la salida por defecto del destino, V103b).
  // (V86h) En fila: primero la zona y DESPUÉS los vuelos, sobre la ruta ya adaptada (se lee cuando le toca).
  if (esDestinoDeCoche(inicial.destination) && cambios.some((otro) => otro.que === 'zona')) await adaptarDiasDeCoche()
  if (mia !== ultimaPeticion) return
  const preparado = cambios.some((otro) => otro.que !== 'zona' && otro.mitad !== 'arrival') ? await prepararElUltimoDia().catch(() => null) : null
  if (mia !== ultimaPeticion) return
  const propuesta = await enFilaDeAdaptar(async () => {
    const { route, reservations } = useRouteStore.getState()
    return route ? propuestaDeVuelos(route, reservations) : null
  })
  if (mia !== ultimaPeticion || !propuesta) return
  // 1. Lo que solo informa: siempre, sin tocar ninguna parada.
  useRouteStore.getState().ponerPlanes(propuesta.planes)
  // (10S9, apartado 3) La hoja «Hemos ajustado tu ruta» (`HojaResumenVuelo`) ya NO sale desde aquí: decía «Hemos puesto…» y sin pase no se mueve nada, y con pase salía a la vez que la pregunta.
  // Lo que solo informa (plan de la llegada y de la vuelta) se queda callado en DÍAS. Con pase, tras [Sí, adaptarlos] sale solo la franja con [Deshacer] (`ponerDiasAdaptados`), y solo si algo se ha movido.
  // La zona del alojamiento no es un vuelo: solo repone los planes (sus días los ofrece el botón «Reorganizar», que mira todos).
  const soloZona = cambios.every((otro) => otro.que === 'zona')
  const dias = soloZona ? [] : sinElPreparado(useRouteStore.getState().route ?? inicial, propuesta.dias, preparado)
  // 2. Lo que mueve paradas: solo con pase y preguntando.
  if (pagoActivo() && dias.length > 0) useReorganizarStore.getState().proponerVuelos({ ...propuesta, dias })
  else useReorganizarStore.getState().cerrarVuelos()
  // 3. (V109c) Elegir o cambiar SOLO la zona (Roma y los destinos a pie), con pase: la misma pregunta que con los vuelos, «¿Adaptamos tus días a tu zona?». Lo que cambiaría lo calcula el MISMO cálculo que el botón «Reorganizar»
  // (`diasQueCambian`: el día 1 empieza desde la zona, la hora útil de la llegada, «Sal de tu alojamiento a las…» el último día). Solo si algo cambia; sin pase no sale nada (la zona es del pase). En coche, la zona ya rehace los días sola (arriba).
  if (soloZona && pagoActivo() && !esDestinoDeCoche(inicial.destination)) {
    const ids = (useRouteStore.getState().route?.days ?? []).map((day) => day.id)
    const cambian = ids.length > 0 ? await enFilaDeAdaptar(() => diasQueCambian(ids)).catch(() => [] as CambioDeUnDia[]) : []
    if (mia === ultimaPeticion) {
      if (cambian.length > 0) useReorganizarStore.getState().proponerZona(cambian)
      else useReorganizarStore.getState().cerrarZona()
    }
  } else useReorganizarStore.getState().cerrarZona()
}

/** (V109c) «Sí, adaptarlos» de la zona: hace lo mismo que el botón «Reorganizar» (franja con [Deshacer]) y quita el botón de esos días. Devuelve cuántos ha cambiado. */
export async function adaptarLosDiasALaZona(): Promise<number> {
  const propuesta = useReorganizarStore.getState().zona
  useReorganizarStore.getState().cerrarZona()
  if (!propuesta?.length) return 0
  const ids = propuesta.map((cambio) => cambio.dayId)
  const hechos = await reorganizarDias(ids)
  useReorganizarStore.getState().poner([], ids)
  return hechos.length
}

/** «Sí, adaptarlos»: pone los días propuestos. Devuelve cuántos ha cambiado. */
export function adaptarLosDias(): number {
  const propuesta = useReorganizarStore.getState().vuelos
  useReorganizarStore.getState().cerrarVuelos()
  if (!propuesta) return 0
  const n = ponerDiasAdaptados(propuesta.dias)
  useReorganizarStore.getState().poner([], propuesta.dias.map((dia) => dia.dayId))
  return n
}

/** Solo para las pruebas: vacía la memoria de respuestas del motor. */
export function olvidarRespuestasDelMotor(): void {
  guardadas.clear()
  propuestasGuardadas.clear()
}

// ── (V74, 34) Lanzarote sin Reorganizar: la hora de salir al aeropuerto la calcula el motor de coche, UNA vez ──────────────────────────
const planDeVueltaCalculado = new Map<string, string>()

/**
 * Lanzarote con el vuelo de vuelta puesto pero SIN el plan de la vuelta del motor (`Route.planVuelta` sin `salir_de_la_zona`): se lo pide al motor de coche (`/api/rebuild-day`, la misma cuenta que Roma, con la
 * zona y el coche del viajero) y lo guarda en `planVuelta` SIN mover ninguna parada. Cada cuánto: UNA vez por viaje y combinación (vuelo + zona del alojamiento + coche); solo se repite si cambia alguno de los tres,
 * nunca por tiempo ni a cada minuto. Cuánto baja: una respuesta de `/api/rebuild-day` (un día, ~10-20 KB), del servidor de la app, no de Supabase.
 */
export async function asegurarElPlanDeVuelta(): Promise<void> {
  const { route, reservations, rentalVehicleBooking } = useRouteStore.getState()
  if (!route || !esDestinoDeCoche(route.destination) || !route.departureFlightTime) return
  // (Solo para las capturas de «antes», en desarrollo: sin pedir el plan de la vuelta.)
  if (import.meta.env.DEV && (window as unknown as { __sinPlanDeVuelta?: boolean }).__sinPlanDeVuelta) return
  const clave = [route.departureFlightTime, route.accommodationZone ?? '', route.answers.coche ?? '', rentalVehicleBooking?.horaRecogida ?? '', rentalVehicleBooking?.horaDevolucion ?? ''].join('|')
  const previa = planDeVueltaCalculado.get(route.id)
  if (previa === clave) return
  const tiene = typeof route.planVuelta?.salir_de_la_zona === 'string' && route.planVuelta?.hora === route.departureFlightTime
  planDeVueltaCalculado.set(route.id, clave)
  // Ya lo trae el viaje (generado con el vuelo o tras Reorganizar) y no ha cambiado nada desde que se abrió: no se pide.
  if (previa === undefined && tiene) return
  try {
    const { vuelo } = await datosDelVuelo(route, reservations)
    if (!vuelo.vuelta) return
    const ciudad = route.days.filter((day) => !day.isReturnLeg)
    const vueltaDia = route.days.find((day) => day.isReturnLeg)
    const zona = route.accommodationZone
    const cuerpo = {
      destination: route.destination,
      answers: { ...route.answers, zona: zona ?? 'nose', pase: true, coche: route.answers.coche ?? 'alquiler' },
      zona: zona ?? 'nose',
      pase: true,
      coche: route.answers.coche ?? 'alquiler',
      all_days: ciudad.map((other) => ({ day_number: other.dayNumber, city: other.city })),
      day_number: vueltaDia ? vueltaDia.dayNumber : ciudad.length + 1,
      must_include_places: route.mustIncludePlaces ?? [],
      inside_names: route.insideNames ?? [],
      reservas: reservasParaMotor(reservations),
      ...vuelo,
      ...(ordenDeLosDias(route).length > 0 ? { force_order: ordenDeLosDias(route) } : {}),
    }
    const response = await fetch('/api/rebuild-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    if (!response.ok) return
    const generado = ((await response.json()) as { day?: GeneratedDay }).day
    // Si mientras tanto cambió el viaje (otro vuelo), esta respuesta ya no vale.
    const ahora = useRouteStore.getState().route
    if (generado?.return_day && ahora?.id === route.id && ahora.departureFlightTime === route.departureFlightTime) useRouteStore.getState().ponerPlanes({ vuelta: generado.return_day })
  } catch {
    planDeVueltaCalculado.delete(route.id) // sin red: se vuelve a intentar al volver a abrir HOY, no en bucle
  }
}

// ── (LZ2a) Lanzarote: cada día desde la zona del viajero ─────────────────────────────────────────────────────────

let adaptandoCoche = false

/** (V103k) El día rehecho sin lo que la app habría mandado a «Lugares pendientes» ni sus avisos (lo que ya estaba ahí y lo que añadió el viajero se quedan). */
function sinPendientesDeLaApp(antes: DayPlan, rehecho: DayPlan): DayPlan {
  const ya = new Set((antes.spareStops ?? []).map((stop) => stop.name))
  // (V130n) Lo que puso la persona se queda TAL CUAL estaba (con su marca), aunque el motor no lo devuelva; salvo que el día rehecho ya lo lleve.
  const deAntes = new Map((antes.spareStops ?? []).map((stop) => [stop.name, stop]))
  const devueltas = (rehecho.spareStops ?? []).filter((stop) => ya.has(stop.name) || stop.addedByUser).map((stop) => deAntes.get(stop.name) ?? stop)
  const dichas = new Set([...devueltas, ...rehecho.stops].map((stop) => stop.name))
  const spare = [...devueltas, ...(antes.spareStops ?? []).filter((stop) => puestaDesdeHoy(stop) && !dichas.has(stop.name))]
  const { spareStops: _sobran, opcionalesQuitados: _quitados, ...resto } = rehecho
  void _sobran
  void _quitados
  return {
    ...resto,
    ...(spare.length > 0 ? { spareStops: spare } : {}),
    ...(antes.opcionalesQuitados ? { opcionalesQuitados: antes.opcionalesQuitados } : {}),
    ...(resto.coche?.aviso_tope ? { coche: { ...resto.coche, aviso_tope: null } } : {}),
  }
}

/**
 * Lanzarote con pase: rehace CADA día con `zona`+`pase`+`coche` (contrato `docs/dias/_estado_lz2a_contrato.md`, cambio 1) por `/api/rebuild-day`: la ida, la vuelta, la hora de salir y la cena cerca
 * (con restaurantes) salen de la zona del viajero. Sin pase o sin zona no hace nada (la ruta de todos, desde la salida por defecto del destino: Arrecife en Lanzarote). Un solo `[Deshacer]`; lo que el viajero cambió a mano no se pisa.
 * Devuelve cuántos días ha cambiado.
 */
export function adaptarDiasDeCoche(opciones: { cambioDeCoche?: boolean } = {}): Promise<number> {
  return enFilaDeAdaptar(() => adaptarDiasDeCocheYa(opciones))
}

async function adaptarDiasDeCocheYa(opciones: { cambioDeCoche?: boolean }): Promise<number> {
  if (adaptandoCoche) return 0
  const { route, reservations } = useRouteStore.getState()
  if (!route || !esDestinoDeCoche(route.destination) || !pagoActivo()) return 0
  const zona = route.accommodationZone
  // (LZ2b1) El interruptor «Coche de alquiler | Mi coche» de RESERVAS: solo cambia el rato de recoger el coche el día 1 (alquiler 30-45 min, propio 20), así que se rehace ese día (con o sin zona y pase).
  if (!opciones.cambioDeCoche && (!zona || zona === 'nose')) return 0
  const pendientes = opciones.cambioDeCoche
    ? route.days.filter((day) => !day.isReturnLeg && sePuedeRehacer(day)).slice(0, 1)
    : route.days.filter((day) => !day.isReturnLeg && sePuedeRehacer(day) && !(day.coche?.pase === true && day.coche.zona?.id === zona))
  if (pendientes.length === 0) return 0
  // (V103k) Antes de que empiece el viaje, nada de lo que la app quita va a «Lugares pendientes».
  const inicio = route.answers.dateRange?.start
  const antesDelViaje = !inicio || todayIso() < inicio
  adaptandoCoche = true
  try {
    const { vuelo } = await datosDelVuelo(route, reservations)
    if (opciones.cambioDeCoche && !(vuelo as { llegada?: unknown }).llegada) return 0 // sin vuelo de llegada, el coche no cambia nada del día 1
    const cocheRespuesta = route.answers.coche ?? 'alquiler'
    const orden = ordenDeLosDias(route)
    const dias: DiaAdaptado[] = []
    for (const day of pendientes) {
      const cuerpo = {
        destination: route.destination,
        answers: { ...route.answers, zona: zona ?? 'nose', pase: !opciones.cambioDeCoche || pagoActivo(), coche: cocheRespuesta },
        zona: zona ?? 'nose',
        pase: !opciones.cambioDeCoche || pagoActivo(),
        coche: cocheRespuesta,
        all_days: route.days.filter((other) => !other.isReturnLeg).map((other) => ({ day_number: other.dayNumber, city: other.city })),
        day_number: day.dayNumber,
        must_include_places: route.mustIncludePlaces ?? [],
        inside_names: route.insideNames ?? [],
        reservas: reservasParaMotor(reservations),
        ...vuelo,
        ...(orden.length > 0 ? { force_order: orden } : {}),
      }
      try {
        const response = await fetch('/api/rebuild-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
        if (!response.ok) continue
        const generado = ((await response.json()) as { day?: GeneratedDay }).day
        if (!generado) continue
        const rehecho = mapSingleGeneratedDay(route.destination, generado, day)
        const next = antesDelViaje ? sinPendientesDeLaApp(day, rehecho) : rehecho
        await enrichRoutePhotos({ ...route, days: [next] }).catch(() => {})
        dias.push({ dayId: day.id, dayNumber: day.dayNumber, next, movidas: movidasDe(day, next) })
      } catch {
        /* sin conexión: ese día se queda como está */
      }
    }
    return ponerDiasAdaptados(dias, opciones.cambioDeCoche ? 'Hemos ajustado el día 1 a tu coche' : 'Hemos adaptado cada día a donde duermes')
  } finally {
    adaptandoCoche = false
  }
}
