import { alCuarto } from '../../shared/viaje/horaDeSalir.js'
import { lugarCon } from './articulos'
import { buildDestinationSegments } from './destinationSegments'
import type { DatosDeColocacion } from './destinationPlacesApi'
import { tripModes } from './arrivalReturn'
import { margenDeEstarMin } from './diaDeVuelta'
import { direccionDelAlojamiento, puntoDelAlojamiento } from './direccionAlojamiento'
import { puntoDelDia } from './hotelDelDia'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { esDestinoDeCoche } from './experienceCategoryBank'
import { trayectoHasta } from './hoyParada'
import { salidaPorDefecto, trayectoDesdeLaSalida } from './salidaSinAlojamiento'
import { esDiaDeExcursion, esDiaDeLlegada } from './tituloDelDia'
import { alojamientoCubierto, zonaDeAlojamientoElegida } from './tuAlojamiento'
import type { Coordinates, DayPlan, Route, Stop } from './types'

/**
 * (V103b, cambiado en V103d) «Sal de tu alojamiento a las 9:15»: LA ÚNICA cuenta de la hora de salir de un día, para DÍAS y HOY (la misma hora en los dos). La hora de la primera parada menos lo que se tarda en llegar desde donde
 * se sale, redondeada hacia abajo al cuarto de hora. Vale para todos los destinos: andando (la misma cuenta que la tarjeta de HOY) o en coche (la tabla de coche del destino).
 * Sin consultas a Supabase: todo sale del viaje y de datos que la app ya tiene (0 KB).
 */

export type ZonaConSitio = { id: string; nombre: string; coordinates?: Coordinates }
export type CocheDeColocacion = NonNullable<DatosDeColocacion['coche']>

export interface OrigenDeSalida {
  tipo: 'alojamiento' | 'zona' | 'ciudad'
  /** «del alojamiento» · «de Costa Teguise» · «de Arrecife». */
  de: string
  /** Desde dónde se mide andando; null si no se sabe (hotel sin zona ni punto en el mapa). */
  punto: Coordinates | null
  /** El id de la zona en la tabla de coche, si la hay. */
  zonaId: string | null
}

/** «El norte (Haría, Arrieta, Órzola)» → «el norte»; «Centro (Panteón, Trevi, Navona)» → «el centro». */
export function nombreDeZonaCorto(nombre: string): string {
  const limpio = nombre.replace(/\s*\(.*\)\s*$/, '').trim()
  if (limpio === 'Centro') return 'el centro'
  return limpio.replace(/^El /, 'el ')
}

/** ¿El viajero tiene puesto el alojamiento de la estancia de este día? (la regla única, `alojamientoCubierto`). */
function hayAlojamiento(route: Route, day: DayPlan, selections: Record<string, unknown>): boolean {
  const estancias = buildDestinationSegments(route.days)
  const i = estancias.findIndex((s) => s.dayIds.includes(day.id))
  // (El día de vuelta puede ser un tramo sin noches: cuenta la estancia de antes.)
  const conNoches = estancias.slice(0, i < 0 ? estancias.length : i + 1).reverse().find((s) => s.nights > 0) ?? estancias[0]
  return alojamientoCubierto({ selections, segmentDayId: conNoches?.dayIds[0] })
}

/**
 * De dónde se sale: el alojamiento puesto; si no, la zona elegida; si tampoco, la salida por defecto del destino (Lanzarote: Arrecife). Sin nada de eso, null (no se inventa desde dónde).
 */
export function origenDeSalida(route: Route, day: DayPlan, selections: Record<string, unknown>, zonas: ZonaConSitio[]): OrigenDeSalida | null {
  const elegida = zonaDeAlojamientoElegida(route.accommodationZone) ? (route.accommodationZone as string) : null
  const zona = elegida ? (zonas.find((z) => z.id === elegida) ?? null) : null
  const enElMapa = puntoDelDia(route, selections, day.id, 'salida')
  const porDefecto = salidaPorDefecto(route.destination)
  if (hayAlojamiento(route, day, selections)) {
    return { tipo: 'alojamiento', de: 'del alojamiento', punto: enElMapa ?? zona?.coordinates ?? null, zonaId: elegida ?? porDefecto?.zona ?? null }
  }
  if (elegida) return zona ? { tipo: 'zona', de: lugarCon('de', nombreDeZonaCorto(zona.nombre)), punto: enElMapa ?? zona.coordinates ?? null, zonaId: elegida } : null
  return porDefecto ? { tipo: 'ciudad', de: `de ${porDefecto.nombre}`, punto: porDefecto.coordinates, zonaId: porDefecto.zona } : null
}

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hora ?? ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
export const horaEscrita = (min: number): string => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}`

/** La primera parada del día, por hora: lo saltado, los descansos, los ratos libres y la llegada no cuentan. */
export function primeraParadaDelDia(day: DayPlan): Stop | null {
  const lista = day.stops.filter((s) => !s.saltada && !s.isBreak && !s.isFreeTime && !s.isArrival && enMin(s.time) != null)
  return lista.reduce<Stop | null>((mejor, s) => (!mejor || (enMin(s.time) as number) < (enMin(mejor.time) as number) ? s : mejor), null)
}

/** El punto de la tabla de coche más cercano a un sitio (las zonas de alojamiento no cuentan). */
function puntoDeCoche(coche: CocheDeColocacion, c: { lat?: number; lng?: number }): number {
  let mejor = -1
  let metros = Number.POSITIVE_INFINITY
  coche.puntos.forEach((p, i) => {
    if (p.zona || !Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return
    const m = haversineMeters({ lat: c.lat as number, lng: c.lng as number }, { lat: p.lat, lng: p.lng })
    if (m < metros) { metros = m; mejor = i }
  })
  return mejor
}

/** La hora (minutos) a la que hay que salir en coche para llegar a la primera parada a su hora, sin redondear; null si no hay de dónde sacarla. */
function salidaEnCoche(route: Route, day: DayPlan, primera: Stop, empieza: number, origen: OrigenDeSalida, coche: CocheDeColocacion | null): number | null {
  const ida = day.coche?.activo ? day.coche.ida : null
  const delMotor = ida && day.coche?.zona?.id === origen.zonaId ? enMin(ida.salir) : null
  const destino = ((primera.trayectoCoche?.destino ?? primera.coordinates) as { lat?: number; lng?: number } | undefined) ?? {}
  const a = coche ? puntoDeCoche(coche, destino) : -1
  const de = coche ? coche.puntos.findIndex((p) => p.id === origen.zonaId) : -1
  if (coche && a >= 0 && de >= 0) {
    const calculada = empieza - coche.min[de][a] - (coche.puntos[a].aparcar ?? 0)
    // La del motor ya descuenta llegar antes a un turno: vale si sigue yendo a esta parada.
    const misma = delMotor != null && ida?.destino && puntoDeCoche(coche, ida.destino) === a
    return misma ? Math.min(delMotor as number, calculada) : calculada
  }
  // Sin la tabla todavía: la del motor si sale de la misma zona; desde la ciudad por defecto, su propia fila.
  if (delMotor != null && ida?.destino && haversineMeters({ lat: ida.destino.lat, lng: ida.destino.lng }, primera.coordinates) <= 3000) return delMotor
  const porDefecto = salidaPorDefecto(route.destination)
  if (porDefecto && origen.zonaId === porDefecto.zona && hasRealCoordinates(primera.coordinates)) {
    const t = trayectoDesdeLaSalida(porDefecto, primera.coordinates)
    if (t) return empieza - t.minutos - (primera.trayectoCoche?.aparcar_min ?? 0)
  }
  return delMotor
}

/** A qué hora hay que estar ya de camino el día de vuelta (la del motor en coche; si no, el vuelo menos el rato de estar allí), o null sin hora o en coche propio. */
function horaDeIrse(route: Route, day: DayPlan): number | null {
  const delMotor = day.coche?.activo && day.coche.vuelta?.al_aeropuerto ? enMin(day.coche.vuelta.sale) : null
  if (delMotor != null) return delMotor
  const vuelo = enMin(route.departureFlightTime)
  if (vuelo == null) return null
  const modo = tripModes(route).departure
  return modo === 'coche' ? null : vuelo - margenDeEstarMin(modo, null)
}

export interface SalidaDelDia {
  /** «9:15». */
  hora: string
  min: number
  /** Desde dónde se ha contado. */
  origen: OrigenDeSalida
}

type DatosDeSalida = { route: Route; day: DayPlan; selections: Record<string, unknown>; zonas: ZonaConSitio[]; coche: CocheDeColocacion | null }

/**
 * La cuenta POR DENTRO (no se enseña): a qué hora habría que salir, desde el alojamiento, la zona o la salida por defecto del destino. Null el día de llegada con hora puesta, el de excursión,
 * sin paradas o sin saber desde dónde; el día de vuelta, solo si le quedan paradas.
 */
export function cuentaDeSalida(p: DatosDeSalida): SalidaDelDia | null {
  const { route, day, selections, zonas, coche } = p
  if (esDiaDeLlegada(route, day) || esDiaDeExcursion(day) || day.dayType === 'excursion') return null
  const primera = primeraParadaDelDia(day)
  if (!primera) return null
  const origen = origenDeSalida(route, day, selections, zonas)
  if (!origen) return null
  const empieza = enMin(primera.time) as number
  // El día de vuelta, solo si hay algo que ver ANTES de irse: una parada a la hora de salir hacia el aeropuerto (o después) no cuenta.
  if (day.isReturnLeg && empieza >= (horaDeIrse(route, day) ?? Number.POSITIVE_INFINITY)) return null
  let sale: number | null
  if (esDestinoDeCoche(route.destination)) sale = salidaEnCoche(route, day, primera, empieza, origen, coche)
  else {
    const t = origen.punto ? trayectoHasta({ siguiente: primera, ubicacion: null, anterior: null, enCoche: false, casa: origen.punto }) : null
    sale = t ? empieza - t.totalMin : null
  }
  if (sale == null || sale < 0) return null
  const min = alCuarto(sale)
  return { hora: horaEscrita(min), min, origen }
}

/** (V105a) ¿Se sabe dónde está el alojamiento? Con la dirección, el punto del mapa o la zona elegida. */
export function hayDesdeDonde(route: Route): boolean {
  return Boolean(direccionDelAlojamiento(route) || puntoDelAlojamiento(route) || zonaDeAlojamientoElegida(route.accommodationZone))
}

/** ¿El día en que se llega a un destino? El primero de cada estancia (también el primero del viaje), tenga o no puesta la hora de llegada. */
function seLlegaEseDia(route: Route, day: DayPlan): boolean {
  return esDiaDeLlegada(route, day) || route.days[0]?.id === day.id || buildDestinationSegments(route.days).some((s) => s.dayIds[0] === day.id)
}

/**
 * (V103d, Eric) LA LÍNEA que se ve: SOLO con el alojamiento puesto por el viajero, con su dirección o su zona (sin él no sale nada, en ningún destino; V105a: y solo con pase, lo mira `LineaDeSalida`) y NUNCA el día de llegada ni el de excursión.
 */
export function salidaDelDia(p: DatosDeSalida): (SalidaDelDia & { texto: string }) | null {
  if (seLlegaEseDia(p.route, p.day)) return null
  // (V105a) Sin dirección (ni punto en el mapa) ni zona no se sabe desde dónde se sale: no sale.
  if (!hayDesdeDonde(p.route)) return null
  const cuenta = cuentaDeSalida(p)
  if (!cuenta || cuenta.origen.tipo !== 'alojamiento') return null
  return { ...cuenta, texto: `Sal de tu alojamiento a las ${cuenta.hora}` }
}
