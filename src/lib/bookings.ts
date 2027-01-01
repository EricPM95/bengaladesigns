/**
 * Las reservas del viaje (PARA_CODE_RESERVAS). Reservas no es una lista aparte: se calcula siempre desde la ruta, así que nunca puede decir un
 * día, una parada o una excursión distintos de los que hay en la pestaña Días. Lo único que se guarda es lo que el viajero ha reservado
 * (`Reservation`); las filas, el día de cada una y el % salen de aquí. Funciones puras, para todos los destinos: lo de cada destino (las tres
 * entradas imprescindibles, las excursiones) llega de sus datos.
 */
import { destinoYaCargado } from './destinationExcursions'
import type { Importe } from './dinero'
import type { DayPlan, Excursion, Route, Stop } from './types'
import { addDaysToIso } from './dateRange'
import { isEmptyDay, placeExcursionIn, withExcursionOnSwitchDay } from './freeDays'
import { isManualRoute } from './manualPlan'
import { conSuDiaReordenado } from './reordenarReservas'
import { sinLoDelTour } from './freeTourSinRepetir'
import { colocarEnSuHora } from './colocarEnSuHora'
import { estadoDelPaseParaPintar } from './pago'
import { sinSitiosRepetidosDeNoche } from './reorganizarMinimo'
import { claveDeSitio } from './sinSitiosRepetidos'
import { catalogoEnMemoria } from './destinationPlacesApi'
import { FREE_TOUR_REF, freeTourStopFrom } from './freeTourManual'
import { esParadaConEntrada, estaPorFueraElegida, reaplicarPorFuera } from './entradasPorFuera'

/** Lo que el viajero ha reservado. Fijado: tiene fecha y hora, y nada del motor ni del viajero lo mueve (se quita y se vuelve a crear). */
export interface Reservation {
  id: string
  /** (V75) `ferry`, `tren`, `bus` y `otra` son las reservas de «+ Añadir una reserva»: viven en la misma lista, no mueven la ruta y no cuentan en «X de N reservas listas» (ver `reservasExtra.ts`). */
  kind: 'entrada' | 'excursion' | 'ferry' | 'tren' | 'bus' | 'otra'
  /** La fila a la que pertenece: el nombre de la entrada (el de los datos del destino o el de la parada) o el id de la excursión. */
  refId: string
  /** Lo que se lee: «Coliseo, Foro y Palatino», «Excursión a Pompeya y Sorrento». */
  name: string
  /** Las paradas de la ruta que cubre (una entrada). */
  placeNames: string[]
  /** Opcional: nombre corto con artículo para los avisos («los Museos»). Si falta, se busca en los datos del destino por `refId`; si tampoco está, el aviso usa `name`. */
  shortName?: string | null
  /** El día del viaje lo pone esta fecha, nunca la app. null: el viaje no tiene fechas y se eligió el día (`dayNumber`). */
  dateIso: string | null
  dayNumber: number | null
  /** La hora de entrada o de recogida, «HH:MM». */
  time: string
  returnTime?: string | null
  meetingPoint?: string | null
  locator?: string | null
  /** Para las excursiones: su id y sus datos, para volver a ponerla en su día si la ruta se rehace. */
  excursionId?: string | null
  excursionData?: Excursion | null
  /** (V89, §6b) Lo que incluye la actividad al guardarla (comida, cena…): se copia a la reserva para que la comida de la app se quite leyéndolo, sin adivinar por el nombre. */
  incluye?: string[] | string | null
  /** Lo que costó, total de todas las personas (Tanda 6z2). Nunca lo pone la app; el Free Tour no lleva precio. */
  precio?: Importe | null
  /** Tanda 6j: una reserva que cae en un día de excursión: se guarda en Reservas con este aviso y la ruta no cambia (el sitio no se pone en ese día). */
  noMueve?: boolean
  /** (V69, «Revisa las horas») Se guardó igualmente aunque sus horas no cuadran (antes de aterrizar, o a la vez que otra reserva): queda en RESERVAS con su línea naranja y NO se mete en el día como si cupiera. */
  revisarHoras?: boolean
  /** (V76) Un tren o autobús unido a la LLEGADA (del aeropuerto al alojamiento) o a la VUELTA (al aeropuerto): se ve dentro de «Llegada y vuelta» y en la tarjeta de llegada o de vuelta de HOY, no en el bloque «Tren». */
  unidaALlegada?: 'arrival' | 'departure' | null
  aviso?: string | null
  /** Tanda 10N §8: en un viaje compartido, a quién cubre la entrada (ids de `Persona`; el dueño siempre dentro). Sin él (las de antes de compartir): «solo para mí», solo el dueño. */
  paraQuien?: string[] | null
  /** (10N10) Quién la ha pagado (ids de `Persona`), si es para más de uno y hay precio. Sin él, la pagó quien la apuntó. */
  pagadoPor?: string[] | null
  /** (Tanda 10N6, 1c) El viajero quitó la parada de su ruta pero se quedó con la entrada: sigue en RESERVAS («Ya no está en tu ruta») y no vuelve a fijar ni a mover nada hasta que la ponga de nuevo en su día. */
  fueraDeRuta?: boolean
  /** (10N6, 1c) La parada tal como estaba al quitarla de la ruta, para devolverla a su día con «Volver a ponerla en su día». */
  paradaQuitada?: Stop | null
  /** (V75) Solo en ferry, tren, autobús y otra: la naviera o compañía, de dónde y a dónde (puerto o estación), coche y asiento del tren, y el lugar de «otra». `returnTime` = la hora de llegada. */
  compania?: string | null
  origen?: string | null
  destinoDeViaje?: string | null
  /** (V116b) Número del tren, autobús o barco (el segundo dato grande del billete). */
  numero?: string | null
  coche?: string | null
  /** (V133d §1) Tren, autobús y ferry sueltos: el andén. */
  anden?: string | null
  /** (V133e §1) Solo en tren: «Altura / Piso». */
  altura?: string | null
  asiento?: string | null
  lugar?: string | null
  /** (V114d, «Más datos») Solo en «otra»: notas libres del viajero. */
  notas?: string | null
  /** (V132f §1) Solo ferry: la matrícula del vehículo a bordo. */
  matricula?: string | null
  /** (V76) Solo en ferry, tren y autobús: el id de la excursión de la ruta a la que se UNIÓ al guardarlo («¿Es para tu excursión a La Graciosa?» › [Sí, unirlo]). Cuenta como la reserva de esa excursión y se ve dentro de su ficha. */
  unidaA?: string | null
}

/**
 * Los sitios grandes del viaje (Tanda 6y10): los del destino (`sitios_grandes` de sus datos, que llegan con `/api/destination-excursions`). Tienen su día escrito, y la fecha de su reserva
 * mueve el día entero (Tanda 6j, punto 9). Sin los datos del destino cargados, o en un destino que no los trae, no hay sitios grandes.
 */
export function sitiosGrandesDelViaje(route: Pick<Route, 'destination'> | null | undefined): string[] {
  return (destinoYaCargado(route?.destination)?.sitiosGrandes ?? []).map((sitio) => sitio.nombre)
}

/** ¿Es una reserva de entrada de un sitio grande? (`sitiosGrandes`: los del destino, ver `sitiosGrandesDelViaje`.) */
export function isBigReservation(reservation: Pick<Reservation, 'kind' | 'placeNames'>, sitiosGrandes: readonly string[]): boolean {
  return reservation.kind === 'entrada' && reservation.placeNames.some((name) => sitiosGrandes.includes(name))
}

/** Las tres entradas imprescindibles de un destino (`entradas_reservas` de sus datos). */
export interface EssentialEntry {
  name: string
  places: string[]
}

const WEEKDAY = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'short' })

/** (10S5) «jueves 15 oct» (el día entero; en una lista o tarjeta, con `fechaDeLista`: «Jueves 15 oct»). Antes «jue 15 oct». */
export function shortDateEs(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00`)
  return `${WEEKDAY.format(date).replace('.', '')} ${date.getDate()} ${MONTH.format(date).replace('.', '')}`
}

/** (10S5) «Jueves 15 oct» con la inicial en mayúscula: la fecha de una lista o una tarjeta. */
export function fechaDeLista(dateIso: string): string {
  const texto = shortDateEs(dateIso)
  return `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`
}

/** La fecha de un día del viaje, si el viaje tiene fechas. */
export function dateOfDay(route: Route, day: DayPlan): string | null {
  const start = route.answers.dateRange?.start
  return start ? addDaysToIso(start, day.dayNumber - 1) : null
}

/** «Jueves 15 oct» (10S5; sin fechas, «Día 2»): con fechas el día se llama por su fecha, nunca «Día n» (tanda 6z3, punto 5). */
export function dayLineOf(route: Route, day: DayPlan): string {
  const dateIso = dateOfDay(route, day)
  return dateIso ? fechaDeLista(dateIso) : `Día ${day.dayNumber}`
}

/** El día del viaje que cae en esa fecha (null si está fuera del viaje o no hay fechas). */
export function dayOnDate(route: Route, dateIso: string): DayPlan | null {
  if (!route.answers.dateRange) return null
  return route.days.find((day) => dateOfDay(route, day) === dateIso) ?? null
}

/** El día de una reserva: el de su fecha; sin fechas en el viaje, el que se eligió. */
export function dayOfReservation(route: Route, reservation: Reservation): DayPlan | null {
  if (reservation.dateIso && route.answers.dateRange) return dayOnDate(route, reservation.dateIso)
  if (reservation.dayNumber != null) return route.days.find((day) => day.dayNumber === reservation.dayNumber) ?? null
  return null
}

/** ¿Lleva entrada esta parada? De pago (no acceso libre) y con entradas, reserva obligatoria o un precio de entrada. */
export function stopHasEntrance(stop: Stop): boolean {
  // Visto por fuera (Coliseo en un viaje corto): no hay entrada que comprar.
  if (stop.outsideReason || stop.freeAccess || stop.isFreeWalk || stop.isBreak || stop.isNightExperience || stop.isFreeTime || stop.isZoneWalk) return false
  if (stop.reservation === 'obligatoria') return true
  if ((stop.ticketOptions?.length ?? 0) > 0) return true
  return (stop.ticketInfo ?? []).some((line) => /de pago|se pagan?\b|entrada/i.test(line))
}

export interface EntryRow {
  /** Estable: el nombre de la entrada o de la parada. */
  id: string
  name: string
  /** Las paradas de la ruta que cubre. */
  placeNames: string[]
  /** El día en que está en la ruta (o el de la reserva, si está reservada). */
  day: DayPlan | null
  reservation: Reservation | null
  /** (V113g) El viajero dice que ya la tiene (sin día ni hora): cuenta como resuelta, no como pendiente. */
  yaLaTengo?: boolean
}

/** Una entrada del bloque «Entradas y Free Tour» de RESERVAS (Tanda 6s y 6v). */
export interface BloqueEntrada {
  /** (10S4) Clave única de la fila: el nombre y, con el sitio varias veces en la ruta, el nombre + la parada. */
  clave: string
  /** El nombre con el que sale: «Coliseo, Foro y Palatino», «Panteón», «Free Tour por Roma». */
  name: string
  /** Las paradas de la ruta que cubre. */
  placeNames: string[]
  isFreeTour: boolean
  /** El día en que está en la ruta (el de la reserva, si está reservada); null si no está en la ruta. */
  day: DayPlan | null
  reservation: Reservation | null
  /** El viajero la visita por dentro en su ruta (el Free Tour, si va en la ruta). */
  inRoute: boolean
  /** (V113g) `fuera`: el viajero la ve solo por fuera (sin entrada); `tengo`: dice que ya la tiene, aún sin día ni hora. Sin marca, como siempre. Una entrada con reserva no lleva marca. */
  marca?: 'fuera' | 'tengo'
}

/**
 * El bloque «Entradas y Free Tour» de RESERVAS (Tanda 6v), con las dos partes. `enRuta`: las entradas de las paradas que el viajero visita por dentro en su ruta (no las que van por fuera) y el Free Tour si va
 * en ella, en el orden de los datos del destino (`entradas_reservas_orden`: `arriba` y después `mas`); una ya reservada sigue aquí aunque la parada ya no esté. Son las que cuentan en el «1 de 4 reservadas».
 * `masEntradas`: las demás de esa lista, las que no están en la ruta; no cuentan. Cada nombre es una entrada de `entradas_reservas` (Coliseo, Foro y Palatino), un lugar del destino o «Free Tour por Roma».
 */
export function buildEntradasBloque(
  route: Route,
  orden: { arriba: string[]; mas: string[] },
  essentials: EssentialEntry[],
  reservations: Reservation[],
  /** (10S4) Los sitios con entrada del destino (las claves de `entradasPorSitio`): entran en el bloque en cuanto están en la ruta aunque no estén en `orden`. */
  sitiosConEntrada: string[] = [],
): { enRuta: BloqueEntrada[]; masEntradas: BloqueEntrada[]; porFuera: BloqueEntrada[] } {
  const stops = route.days.flatMap((day) => day.stops.filter((stop) => !stop.passThrough).map((stop) => ({ day, stop })))
  const freeTour = stops.find(({ stop }) => stop.isFreeTour) ?? null
  const build = (name: string): BloqueEntrada[] => {
    // (Ruta a mano, Tanda 6y2: el Free Tour se reconoce por su nombre aunque todavía no esté en un día, para poder añadirlo como una reserva. En una ruta nuestra, solo si va en ella.)
    const isFreeTour = (Boolean(freeTour) && name === freeTour!.stop.name) || (isManualRoute(route) && /^free tour\b/i.test(name))
    const group = essentials.find((entry) => entry.name === name)
    const placeNames = isFreeTour ? [name] : (group?.places ?? [name])
    const reservation = reservations.find((item) => item.kind === 'entrada' && (isFreeTour ? item.refId === 'Free Tour' : item.refId === name || item.placeNames.some((place) => placeNames.includes(place)))) ?? null
    // (V129m §1) Toda parada con botón de entrada en DÍAS sale aquí, también si la ruta la pasa por fuera (Sant'Angelo); solo no, si la persona eligió verla por fuera.
    // Por dentro: una parada que va por fuera («Castillo de Sant'Angelo», solo mirarlo) no lleva entrada.
    const visitadas = isFreeTour ? (freeTour ? [freeTour] : []) : stops.filter(({ stop }) => placeNames.includes(stop.name) && !stop.isFreeTour && (stop.visitMode !== 'fuera' || (sitiosConEntrada.includes(stop.name) && esParadaConEntrada(stop) && !estaPorFueraElegida(stop))))
    // (V113g) «Ya la tengo»: la marca del viajero (sin reserva). «Solo por fuera»: todas sus paradas de la ruta las ha puesto por fuera el viajero (ninguna por dentro) y no tiene reserva.
    const tengo = !isFreeTour && !reservation && (route.entradasYaTengo ?? []).includes(name)
    if (visitadas.length === 0) {
      const porFuera = isFreeTour || reservation ? [] : stops.filter(({ stop }) => placeNames.includes(stop.name) && esParadaConEntrada(stop) && estaPorFueraElegida(stop))
      return [{ name, clave: name, placeNames, isFreeTour, day: (reservation && dayOfReservation(route, reservation)) ?? porFuera[0]?.day ?? null, reservation, inRoute: false, ...(porFuera.length > 0 ? { marca: 'fuera' as const } : tengo ? { marca: 'tengo' as const } : {}) }]
    }
    // (10S4) Una entrada por parada: la reserva va a la parada de su día (o a la primera); las demás paradas del mismo sitio, sin reservar.
    // (Una entrada que cubre varios sitios —Coliseo, Foro y Palatino— es UNA fila; solo un mismo sitio repetido en la ruta da filas nuevas: la primera es la primera parada de la ruta, las demás las repeticiones de un sitio.)
    const porLugar = placeNames.map((lugar) => visitadas.filter(({ stop }) => stop.name === lugar)).filter((grupo) => grupo.length > 0)
    const filas = Math.max(1, ...porLugar.map((grupo) => grupo.length))
    const paradas = Array.from({ length: filas }, (_, i) => (i === 0 ? visitadas[0] : (porLugar.find((grupo) => grupo.length > i) ?? porLugar[0])[i]))
    const reservaDay = reservation ? dayOfReservation(route, reservation) : null
    const conReserva = Math.max(0, paradas.findIndex(({ day }) => reservaDay != null && day.id === reservaDay.id))
    return paradas.map(({ day, stop }, index) => ({
      name,
      clave: index === 0 ? name : `${name}#${stop.id}`,
      placeNames,
      isFreeTour,
      day: index === conReserva ? (reservaDay ?? day) : day,
      // (10S5) Un sitio con entrada DOS veces en la ruta: la entrada sale reservada en las dos paradas (el viajero quita la que no quiera).
      reservation,
      inRoute: true,
      ...(tengo ? { marca: 'tengo' as const } : {}),
    }))
  }
  // (10S4) La lista ya no es cerrada: cualquier sitio con entrada que esté en la ruta (Museos Capitolinos, Cúpula…) tiene la suya; los que cubre una entrada de `essentials` o son el Free Tour no se repiten.
  const cubiertos = new Set(essentials.flatMap((entry) => entry.places))
  const extras = sitiosConEntrada.filter((name) => !orden.arriba.includes(name) && !orden.mas.includes(name) && !cubiertos.has(name) && !/^free tour\b/i.test(name))
  const items = [...orden.arriba, ...orden.mas, ...extras].flatMap(build)
  // (10S4) Una entrada guardada que ninguna fila recoge (la escrita a mano en [Añadir otra reserva], o la de un sitio que no es de la lista) sale igual: no se pierde de vista.
  const recogidas = new Set(items.map((item) => item.reservation?.id).filter(Boolean))
  for (const r of reservations) {
    if (r.kind !== 'entrada' || recogidas.has(r.id)) continue
    items.push({ name: r.name, clave: r.id, placeNames: r.placeNames, isFreeTour: r.refId === 'Free Tour', day: dayOfReservation(route, r), reservation: r, inRoute: false })
  }
  return { enRuta: items.filter((item) => item.inRoute || item.reservation), masEntradas: items.filter((item) => !item.inRoute && !item.reservation && item.marca !== 'fuera'), porFuera: items.filter((item) => item.marca === 'fuera') }
}

export interface ExcursionRowData {
  /** El día de excursión del viaje, o null si no hay ninguno. */
  day: DayPlan | null
  excursion: Excursion | null
  reservation: Reservation | null
}

const sinTildes = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/**
 * La excursión de un día: la elegida (`selectedExcursionId`); o, en un día de excursión que aún no tiene ninguna elegida (el de Lanzarote, «La Graciosa (excursión)», nace con sus opciones y el nombre del día), la
 * opción cuyo nombre empieza el nombre del día. Un día que no es de excursión, o sin opción que case, no tiene.
 * (6-nov, RETOQUES_TARJETAS 5e) Una sola regla para el bloque «Excursiones» y para las fichas del «x de N listo».
 */
export function excursionDeUnDia(day: DayPlan): Excursion | null {
  if (!(day.dayType === 'excursion' || day.halfDayExcursion)) return null
  const opciones = day.excursions ?? []
  if (day.selectedExcursionId) return opciones.find((option) => option.id === day.selectedExcursionId) ?? null
  if (day.dayType !== 'excursion') return null
  const nombreDelDia = sinTildes(day.curatedTitle ?? day.title ?? '')
  if (!nombreDelDia) return null
  return opciones.find((option) => nombreDelDia.startsWith(sinTildes(option.title.replace(/\s*\(.*$/, '')))) ?? null
}

/** La excursión del viaje: la del día de excursión (de día entero o la mañana de medio día) o la reservada. */
export function buildExcursionRow(route: Route, reservations: Reservation[]): ExcursionRowData {
  const day = route.days.find((candidate) => (candidate.selectedExcursionId && (candidate.dayType === 'excursion' || candidate.halfDayExcursion)) || excursionDeUnDia(candidate)) ?? null
  const excursion = day ? excursionDeUnDia(day) : null
  const reservation = reservations.find((item) => item.kind === 'excursion' && (!excursion || item.refId === excursion.id)) ?? null
  const reservedDay = reservation ? dayOfReservation(route, reservation) : null
  return { day: reservedDay ?? day, excursion, reservation }
}

/** Todas las excursiones de la ruta (una por día de excursión), cada una con su reserva si ya la tiene. Las fichas de «x de N listo» salen de aquí: una por excursión. */
/** (V76) `unidas`: los ferris, trenes o autobuses unidos a esa excursión (`unidaA`), por hora; `hecha`: la excursión tiene su reserva O alguno unido (cuenta como la reserva de esa excursión en «X de N reservas listas»). */
export function excursionesDeLaRuta(route: Route, reservations: Reservation[]): { day: DayPlan; excursion: Excursion; reservation: Reservation | null; unidas: Reservation[]; hecha: boolean }[] {
  const vistas = new Set<string>()
  const filas: { day: DayPlan; excursion: Excursion; reservation: Reservation | null; unidas: Reservation[]; hecha: boolean }[] = []
  for (const day of route.days) {
    const excursion = excursionDeUnDia(day)
    if (!excursion || vistas.has(excursion.id)) continue
    vistas.add(excursion.id)
    const reservation = reservations.find((item) => item.kind === 'excursion' && item.refId === excursion.id) ?? null
    const unidas = reservations.filter((item) => item.unidaA === excursion.id).sort((x, y) => (x.time ?? '').localeCompare(y.time ?? ''))
    filas.push({ day, excursion, reservation, unidas, hecha: Boolean(reservation) || unidas.length > 0 })
  }
  return filas
}

/** El nombre corto de una excursión para su ficha del resumen («Isla La Graciosa», «Fuerteventura»): el del dato si lo hay; si no, el título sin lo que va entre paréntesis ni detrás de « · » o « desde ». */
const NOMBRES_CORTOS_EXCURSION: Record<string, string> = { la_graciosa: 'Isla La Graciosa', isla_de_lobos: 'Isla de Lobos', fuerteventura: 'Fuerteventura' }
export function nombreCortoDeExcursion(excursion: Pick<Excursion, 'id' | 'title'>): string {
  return NOMBRES_CORTOS_EXCURSION[excursion.id] ?? excursion.title.replace(/\s*\(.*$/, '').split(/\s+[·–-]\s+|\s+desde\s+/i)[0].trim()
}

/** ¿El viaje llega a los días que marca el destino para las excursiones (`excursiones_desde_dias`)? */
export function hasEnoughDaysForExcursions(route: Route, fromDays: number | null): boolean {
  if (fromDays == null) return false
  return route.days.filter((day) => !day.isReturnLeg).length >= fromDays
}

/** La línea de una reservada: «Reservada ✓ · Día 2 · Jueves 15 oct · 10:00». */
export function reservedLine(route: Route, reservation: Reservation): string {
  const day = dayOfReservation(route, reservation)
  const where = day ? dayLineOf(route, day) : reservation.dateIso ? fechaDeLista(reservation.dateIso) : null
  return ['Reservada ✓', where, reservation.time].filter(Boolean).join(' · ')
}

/** Una venta que llega del afiliado con el código de campaña de este viaje (PARA_CODE_RESERVAS, 5): lo que se pregunta al viajero. */
export interface SaleMatch {
  id: string
  /** `venta` la une a una entrada o excursión; `cancelada` avisa de que se canceló una ya unida. */
  status: 'nueva' | 'cancelada' | 'aceptada' | 'descartada'
  kind: 'entrada' | 'excursion'
  /** La fila de Reservas a la que corresponde (id de la entrada o de la excursión) y su nombre. */
  refId: string
  name: string
  placeNames: string[]
  excursionId?: string | null
  dateIso: string
  time: string
  people?: number | null
  locator?: string | null
}

/** (V106e §10) Los códigos de campaña que valen: `jutrip-8F3K2` (los nuevos) y `app-8F3K2` / `v-8F3K2` (viajes ya creados, siguen valiendo). */
export const CAMPAIGN_CODE_PATTERN = /^(jutrip|app|v)-[A-Z0-9]{5}$/

/** Un código de campaña al azar para un viaje, tipo `jutrip-8F3K2`: nada del viajero (ni nombre ni email ni viaje) va dentro. */
export function newCampaignCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint8Array(5)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  return `jutrip-${Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')}`
}

/**
 * Pone una entrada reservada en su sitio: la parada pasa al día de la fecha de la reserva (si estaba en otro) y a la hora de la entrada, y queda
 * marcada con la reserva (fijada). (V103j) SIN pase, se coloca en su hueco por hora y lo demás no se reordena ni se quita (`colocarEnSuHora`); con pase (y con el cobro apagado),
 * el día se ordena alrededor de ella (`colocarConPase`). Sin la parada en la ruta (ya no está), no cambia nada: la fila sigue saliendo en Reservas.
 */
export function placeReservedEntrance(route: Route, reservation: Reservation): Route {
  if (sinPaseParaColocar() && !isManualRoute(route)) {
    const dia = reservation.kind === 'entrada' && !reservation.fueraDeRuta && !reservation.revisarHoras ? dayOfReservation(route, reservation) : null
    // (V103l) Sin pase, el Free Tour tampoco repite lo que enseña: es lo único que sale del día.
    return dia ? sinLoDelTour(route, conRepetidasMarcadas(colocarEnSuHora(route, reservation, dia), reservation), reservation) : route
  }
  return colocarConPase(route, reservation)
}

/** (V103j) ¿Se coloca la reserva como para quien no tiene pase? Solo cuando ya se sabe que no lo tiene (con el cobro apagado, en el día de prueba o sin saberlo aún, no). */
export const sinPaseParaColocar = (): boolean => estadoDelPaseParaPintar() === 'sin'

/** Lo que hace la app CON pase (V100e): la reserva a su hora y el día ordenado alrededor. También lo usa la ventana del pase para enseñar cómo quedaría, sin cambiar nada. */
export function colocarConPase(route: Route, reservation: Reservation): Route {
  const puesta = placeReservedEntranceUna(route, reservation)
  const colocada = conRepetidasMarcadas(conElDiaEnOrden(route, puesta, reservation), reservation)
  // (V103l) En una ruta a mano mandan las paradas del viajero.
  return isManualRoute(route) || reservation.fueraDeRuta || reservation.revisarHoras ? colocada : sinLoDelTour(route, colocada, reservation)
}

/** (V100e) El día de la reserva se ordena alrededor de su hora y, si así queda un sitio visto de día y de noche, los paseos de noche se cambian. En una ruta a mano manda el orden del viajero. */
function conElDiaEnOrden(antes: Route, puesta: Route, reservation: Reservation): Route {
  if (reservation.kind !== 'entrada' || reservation.fueraDeRuta || reservation.revisarHoras || isManualRoute(puesta)) return puesta
  const dia = dayOfReservation(puesta, reservation)
  if (!dia) return puesta
  const ordenada = conSuDiaReordenado(antes, puesta, reservation, dia.id)
  const habia = new Set(antes.days.find((otro) => otro.id === dia.id)?.stops.map((stop) => stop.name) ?? [])
  const llegaOtro = ordenada.days.find((otro) => otro.id === dia.id)?.stops.some((stop) => !habia.has(stop.name))
  return llegaOtro ? sinSitiosRepetidosDeNoche(ordenada) : ordenada
}

/**
 * (Tanda 10S5, apartado 1) Un sitio con entrada que va DOS veces en la ruta (la Cúpula el jueves con [Añadir otra reserva] y otra vez el viernes): su entrada sale reservada en las dos paradas. La que fija la reserva (su día y su hora)
 * ya la marca `placeReservedEntranceUna`; aquí se marcan las demás paradas del mismo sitio (`reservedId`), SIN tocar su día ni su hora. Con la reserva fuera de la ruta o sin sitio, no cambia nada.
 */
export function conRepetidasMarcadas(route: Route, reservation: Reservation): Route {
  if (reservation.kind !== 'entrada' || reservation.fueraDeRuta || reservation.noMueve || reservation.placeNames.length === 0 || reservation.refId.startsWith('otra:') || reservation.refId === 'Free Tour') return route
  // Los nombres de las paradas que la reserva YA fija (la de su día): solo las demás paradas con ESE MISMO nombre son el sitio repetido. (Una entrada que cubre varios sitios —Coliseo, Foro y Palatino— fija una sola parada.)
  const fijados = new Set(route.days.flatMap((day) => day.stops.filter((stop) => stop.reservedId === reservation.id).map((stop) => stop.name)))
  if (fijados.size === 0) return route
  const repetida = (stop: Stop) => fijados.has(stop.name) && !stop.reservedId && !stop.passThrough && !stop.isFreeTour && stop.visitMode !== 'fuera'
  if (!route.days.some((day) => day.stops.some(repetida))) return route
  return { ...route, days: route.days.map((day) => ({ ...day, stops: day.stops.map((stop) => (repetida(stop) ? { ...stop, reservedId: reservation.id } : stop)) })) }
}

/**
 * (Tanda 10S5, apartado 1) Una parada NUEVA de un sitio cuya entrada ya está reservada en otra parada de la ruta (la Cúpula el viernes, con su entrada ya reservada el jueves): nace marcada con esa reserva, así que la entrada
 * sale reservada en las dos paradas. Su día y su hora no cambian. Sin otra parada ya fijada por la reserva, no marca nada.
 */
export function conSuEntradaReservada(route: Route, reservations: readonly Reservation[], stop: Stop): Stop {
  if (stop.reservedId || stop.passThrough || stop.isFreeTour || stop.visitMode === 'fuera') return stop
  const reserva = reservations.find((r) => r.kind === 'entrada' && !r.fueraDeRuta && !r.noMueve && !r.refId.startsWith('otra:') && r.refId !== 'Free Tour' && r.placeNames.includes(stop.name))
  if (!reserva) return stop
  if (!route.days.some((day) => day.stops.some((otra) => otra.reservedId === reserva.id && otra.name === stop.name))) return stop
  return { ...stop, reservedId: reserva.id }
}

const minDeHora = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/**
 * (V68, apartado 1) Pone una entrada reservada en el día de su fecha con TODOS los sitios que cubre y a SU HORA. Función pura; la usa `placeReservedEntranceUna` (ruta nuestra, no a mano).
 *   · Una entrada que cubre varios sitios (`placeNames`: «Coliseo, Foro y Palatino») mueve TODOS al día de la reserva, no solo el primero de la lista. El PRIMERO de `placeNames` es el de la entrada (el Coliseo: su turno es estricto)
 *     y coge la hora y la marca; los demás (el Foro y Palatino, que vale el resto del día) van DETRÁS, uno tras otro, sin marca.
 *   · Cada parada va a su hora, nunca «la primera»: la que viaja se coloca delante de la primera parada del día que es más tardía que su hora (los Museos de las 15:00 por la tarde; el Free Tour de las 10:00 antes del Coliseo).
 *     Lo que cae después y se pisaría se empuja lo justo (lo que tiene hora fija —otra reserva, el Free Tour— no se empuja). Así el orden de la lista y el de las horas (y por tanto los números) son el mismo.
 *   · Si el primero ya está en el día de la reserva (el motor movió el día entero), no cambia de sitio: solo coge la hora y la marca; los demás sitios de la entrada que estén en otros días vienen detrás de él.
 *   · Ninguna parada queda atrás: los sitios que viajan salen de su día de antes. Las visitas nocturnas (`isNightExperience`, «Coliseo (noche)») son otra visita y no se tocan.
 * `noMueve`: solo se marcan las paradas que ya están en su día (nunca trae nada de otro).
 */
export function colocarEntradaConSusSitios(route: Route, reservation: Reservation, target: DayPlan, nueva: Stop | null = null): Route {
  const esVisita = (stop: Stop) => claveDeSitio(stop) != null && !stop.passThrough
  const partes: Stop[] = []
  for (const name of reservation.placeNames) {
    let stop: Stop | undefined = target.stops.find((candidate) => candidate.name === name && esVisita(candidate) && candidate.visitMode !== 'fuera')
    if (!stop && !reservation.noMueve) {
      for (const day of route.days) {
        stop = day.stops.find((candidate) => candidate.name === name && esVisita(candidate) && candidate.visitMode !== 'fuera')
        if (stop) break
      }
    }
    if (stop && !partes.some((parte) => parte.id === stop!.id)) partes.push(stop)
  }
  // (V100d) Una parada que aún no está en la ruta (el Free Tour reservado): entra como la que viene de otro día, a su hora.
  if (partes.length === 0 && nueva) partes.push(nueva)
  if (partes.length === 0) return route
  const primario = partes[0]
  const posicionDelPrimario = target.stops.findIndex((candidate) => candidate.id === primario.id)
  const primarioEnSuDia = posicionDelPrimario >= 0
  // Las que se mueven: todas, o (con el primero ya en su día) solo los demás que no estén en el día o estén delante del primero.
  const seMueven = partes.filter((parte, i) => {
    if (!primarioEnSuDia) return true
    if (i === 0) return false
    const at = target.stops.findIndex((candidate) => candidate.id === parte.id)
    return at < 0 || at < posicionDelPrimario
  })
  const idsQueSeMueven = new Set(seMueven.map((parte) => parte.id))
  const duracion = (stop: Stop) => (stop.durationMinutes && stop.durationMinutes > 0 ? stop.durationMinutes : 60)
  const horaDeLaReserva = minDeHora(reservation.time)
  const sin = target.stops.filter((candidate) => !idsQueSeMueven.has(candidate.id))
  // Dónde entra el bloque: detrás del primero (si ya está en su día) o delante de la primera parada más tardía que la hora de la reserva.
  let indice: number
  if (primarioEnSuDia) indice = sin.findIndex((candidate) => candidate.id === primario.id) + 1
  else {
    indice = sin.findIndex((candidate) => {
      const t = minDeHora(candidate.time)
      // (La que empieza antes pero aún seguiría cuando empieza la reserva —el Coliseo de las 09:15 con el Free Tour a las 10:00— también va DESPUÉS: la reserva tiene hora fija y no se pisa con ella.)
      return t != null && horaDeLaReserva != null && (t > horaDeLaReserva || (!candidate.reservedId && t + duracion(candidate) > horaDeLaReserva + 10))
    })
    if (indice < 0) indice = sin.length
  }
  const vecina = sin[Math.max(0, indice - 1)]
  const conFranja = (stop: Stop): Stop => {
    const { franja: _vieja, ...resto } = stop
    void _vieja
    const franja = vecina?.franja ?? target.stops[0]?.franja
    return franja ? { ...resto, franja } : resto
  }
  // (V100d) Una reserva de por la mañana que viaja a otro puesto no llega con la etiqueta «Tarde» de su vecina.
  const deManana = (stop: Stop): Stop => (stop.franja === 'tarde' && (minDeHora(stop.time) ?? 24 * 60) < 12 * 60 ? { ...stop, franja: 'manana' } : stop)
  let reloj = primarioEnSuDia ? (horaDeLaReserva != null ? horaDeLaReserva + duracion(primario) + 10 : null) : horaDeLaReserva
  const bloque: Stop[] = []
  for (const parte of seMueven) {
    const esElDeLaEntrada = parte.id === primario.id
    let hecha: Stop = conFranja(parte)
    if (esElDeLaEntrada) hecha = deManana({ ...hecha, time: reservation.time, reservedId: reservation.id })
    else if (reloj != null) hecha = { ...hecha, time: aHora(reloj) }
    if (reloj != null) reloj += duracion(parte) + 10
    bloque.push(hecha)
  }
  // Con el primero ya en su día: solo coge la hora y la marca, donde está.
  const base = primarioEnSuDia ? sin.map((candidate) => (candidate.id === primario.id ? { ...candidate, time: reservation.time, reservedId: reservation.id } : candidate)) : sin
  const unidas = [...base.slice(0, indice), ...bloque, ...base.slice(indice)]
  // Lo que cae detrás del bloque y se pisaría se empuja lo justo; lo de hora fija no.
  // (V100d) Y si al empujar una parada pasaría de la hora de otra fija que va detrás, la fija va delante: el día sigue por orden de hora.
  const cuentaParaElOrden = (stop: Stop) => !stop.passThrough && !stop.isNightExperience && !stop.isNightView && minDeHora(stop.time) != null
  const esFija = (stop: Stop) => Boolean(stop.reservedId || stop.isFreeTour || stop.reservationTime)
  let reloj2 = reloj
  const desde = indice + bloque.length
  const empujadas = unidas.slice(0, desde)
  const cola = unidas.slice(desde)
  while (cola.length > 0) {
    const candidate = cola.shift() as Stop
    const t = minDeHora(candidate.time)
    if (reloj2 == null || t == null) {
      empujadas.push(candidate)
      continue
    }
    if (esFija(candidate)) {
      reloj2 = Math.max(reloj2, t + duracion(candidate))
      empujadas.push(candidate)
      continue
    }
    const hora = Math.max(t, reloj2)
    const antesVa = cuentaParaElOrden(candidate) ? cola.findIndex((otra) => esFija(otra) && cuentaParaElOrden(otra) && (minDeHora(otra.time) as number) < hora) : -1
    if (antesVa >= 0) {
      const [fija] = cola.splice(antesVa, 1)
      cola.unshift(fija, candidate)
      continue
    }
    reloj2 = hora + duracion(candidate)
    empujadas.push(hora === t ? candidate : { ...candidate, time: aHora(hora) })
  }
  return {
    ...route,
    days: route.days.map((day) => {
      if (day.id === target.id) return { ...day, stops: empujadas }
      if (!day.stops.some((candidate) => idsQueSeMueven.has(candidate.id))) return day
      return { ...day, stops: day.stops.filter((candidate) => !idsQueSeMueven.has(candidate.id)) }
    }),
  }
}

function placeReservedEntranceUna(route: Route, reservation: Reservation): Route {
  if (reservation.fueraDeRuta || reservation.revisarHoras) return route
  // Ruta a mano (Tanda 6y): la reserva no trae la parada de otro día ni ordena el día por hora; la parada se queda donde la puso el viajero (manualPlan.ts).
  if (isManualRoute(route)) return reservedEntranceInPlace(route, reservation)
  const target = dayOfReservation(route, reservation)
  if (!target || reservation.kind !== 'entrada') return route
  // (V68) Todos los sitios que cubre la entrada, a su hora y en su día (ver `colocarEntradaConSusSitios`). Antes la parada de otro día llegaba «de PRIMERA» (10S7) y solo viajaba la primera de la lista:
  // «Coliseo, Foro y Palatino» dejaba el Coliseo y el Foro en su día y se llevaba el Foro (con el 4 encima del 1). (10N10 §3d: si el día de la reserva ya lleva el sitio, no cambia de sitio.)
  if (reservation.refId === FREE_TOUR_REF) return conSuFreeTour(route, reservation, target)
  return colocarEntradaConSusSitios(route, reservation, target)
}

/**
 * (V100d, Eric 11-dic) Un Free Tour reservado por el viajero sale SIEMPRE como parada en su día y a su hora, en viajes de cualquier duración y en todos los destinos: la reserva del viajero manda.
 * Si la ruta no lleva ninguno (el motor no lo ofrece en viajes cortos; el motor de coche no lo pone), la parada se crea con los datos del destino. Un día de excursión no lleva paradas: la reserva queda en RESERVAS.
 */
function conSuFreeTour(route: Route, reservation: Reservation, target: DayPlan): Route {
  if (route.days.some((day) => day.stops.some((stop) => stop.isFreeTour))) return colocarEntradaConSusSitios(route, reservation, target)
  if (target.dayType === 'excursion') return route
  const nombre = reservation.placeNames[0]
  // (Si estaba en «Lugares pendientes» o en «Si te sobra tiempo», vuelve esa misma parada.)
  const guardada = route.days.flatMap((day) => day.spareStops ?? []).find((stop) => stop.name === nombre)
  const parada: Stop = guardada
    ? { ...guardada, spareReason: undefined, isFreeTour: true }
    : freeTourStopFrom(catalogoEnMemoria(route.destination)?.freeTourEntry ?? catalogoEnMemoria(route.destination)?.freeTourStop ?? null, reservation)
  const conParada = colocarEntradaConSusSitios(route, reservation, target, parada)
  // (V100e, 8: ninguna parada de ese día desaparece; el día se ordena alrededor del tour en `conSuDiaReordenado`.)
  return {
    ...conParada,
    days: conParada.days.map((day) => {
      const pendientes = (day.spareStops ?? []).filter((stop) => stop.name !== nombre)
      if (day.id !== target.id && pendientes.length === (day.spareStops ?? []).length) return day
      const quedan = day.stops
      // (Los tramos hasta el tour y desde él se calculan de nuevo, como al añadir cualquier parada.)
      const stops = day.id !== target.id ? quedan : quedan.map((stop, at) => (stop.id === parada.id || quedan[at + 1]?.id === parada.id ? { ...stop, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, nextLegPending: at < quedan.length - 1 || undefined } : stop))
      return { ...day, stops, spareStops: pendientes }
    }),
  }
}

/**
 * Una entrada reservada en una ruta a mano (Tanda 6y): la parada se queda DONDE LA PUSO EL VIAJERO (mismo día, mismo puesto) y solo coge la hora y la marca de la reserva. Nunca se
 * trae la parada de otro día, nunca ordena el día por hora y nunca toca otra parada. Si el día de la reserva no lleva el sitio, la ruta no cambia: la reserva se queda en RESERVAS tal
 * como la puso el viajero.
 */
export function reservedEntranceInPlace(route: Route, reservation: Reservation, opciones: { conservarHora?: boolean } = {}): Route {
  return conRepetidasMarcadas(reservedEntranceInPlaceUna(route, reservation, opciones), reservation)
}

function reservedEntranceInPlaceUna(route: Route, reservation: Reservation, opciones: { conservarHora?: boolean } = {}): Route {
  if (reservation.kind !== 'entrada' || reservation.fueraDeRuta) return route
  const target = dayOfReservation(route, reservation)
  if (!target) return route
  const index = target.stops.findIndex((stop) => reservation.placeNames.includes(stop.name))
  if (index < 0) return route
  return {
    ...route,
    days: route.days.map((day) =>
      day.id !== target.id ? day : { ...day, stops: day.stops.map((stop, at) => (at === index ? { ...stop, ...(opciones.conservarHora ? {} : { time: reservation.time }), reservedId: reservation.id } : stop)) },
    ),
  }
}

/**
 * El nombre que se ve de un día de una ruta a mano (Tanda 6y): el que le puso el viajero (DayNameSheet) o, si no, el de su fecha («lun 13 oct») y, sin fechas, «Día 1». Una excursión
 * puesta en el día lo llama como ella.
 */
export function manualDayTitle(route: Route, day: DayPlan): string {
  if (day.nameByUser || day.dayType === 'excursion') return day.curatedTitle ?? day.title ?? day.city
  return dayLineOf(route, day)
}

/** Quita la marca de «fijada» de lo que esa reserva fijaba (las paradas vuelven a ser una más). */
export function unpinReservedStops(route: Route, reservationId: string): Route {
  if (!route.days.some((day) => day.stops.some((stop) => stop.reservedId === reservationId))) return route
  return { ...route, days: route.days.map((day) => ({ ...day, stops: day.stops.map((stop) => (stop.reservedId === reservationId ? { ...stop, reservedId: null } : stop)) })) }
}

/** ¿Está este día fijado por una reserva (una excursión reservada)? Ese día no se mueve, no se sustituye y la varita no lo toca. */
export function isDayPinned(route: Route, reservations: Reservation[], day: DayPlan): boolean {
  // (El día 4 con el interruptor en Roma no está fijado: el viajero lo cambió a propósito y la reserva se queda en Reservas.)
  if (day.interruptor?.mode === 'roma') return false
  // (V106b) Una excursión quitada del día (`noMueve`: sigue en RESERVAS pero ya no ocupa el día) no lo fija.
  return reservations.some((reservation) => reservation.kind === 'excursion' && !reservation.noMueve && dayOfReservation(route, reservation)?.id === day.id)
}

/**
 * Vuelve a poner lo reservado donde tiene que estar (PARA_CODE_RESERVAS, 6): cada entrada, a su día (el de su fecha) y a su hora; cada excursión,
 * en su día. Se llama tras mover días, recuperar la ruta o rehacerla con otras fechas: lo reservado se queda en su fecha y su hora aunque se
 * muevan los demás días.
 */
export function reapplyReservations(route: Route, reservations: Reservation[]): Route {
  let next = route
  for (const reservation of reservations) {
    if (reservation.kind === 'entrada') {
      next = placeReservedEntrance(next, reservation)
      continue
    }
    // (Tanda 7: una excursión que el viajero dejó sin día con «Pasar este día a Roma» sigue en sus reservas, pero no vuelve a ocupar el día.)
    if (reservation.noMueve || reservation.revisarHoras) continue
    const day = dayOfReservation(next, reservation)
    // (El día 4 lleva su interruptor: la excursión reservada se queda elegida en su página; el día no se cambia por otro.)
    if (day?.interruptor) {
      if (reservation.excursionData && (day.interruptor.excursionId !== reservation.refId || (day.interruptor.mode === 'excursion' && day.selectedExcursionId !== reservation.refId))) next = withExcursionOnSwitchDay(next, day.id, reservation.excursionData)
      continue
    }
    // (En una ruta a mano, una excursión reservada solo entra en un día en blanco: nunca borra las paradas que el viajero ya puso. Tanda 6y.)
    if (day && reservation.excursionData && day.selectedExcursionId !== reservation.refId && !(isManualRoute(next) && !isEmptyDay(day))) next = placeExcursionIn(next, reservation.excursionData, { dayId: day.id })?.route ?? next
  }
  // (V113g) Lo que el viajero marcó «solo por fuera» vuelve a aplicarse a las paradas que el motor haya rehecho.
  return reaplicarPorFuera(next, reservations)
}

/** La entrada de Reservas a la que pertenece una parada: la imprescindible del destino que la cubre, o la propia parada. */
export function entranceTargetFor(stopName: string, essentials: EssentialEntry[]): { refId: string; name: string; placeNames: string[] } {
  const essential = essentials.find((entry) => entry.places.includes(stopName))
  return essential ? { refId: essential.name, name: essential.name, placeNames: essential.places } : { refId: stopName, name: stopName, placeNames: [stopName] }
}
