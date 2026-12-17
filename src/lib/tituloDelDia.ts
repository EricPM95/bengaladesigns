import { useDestinationExcursions, destinoYaCargado, gruposGuardados } from './destinationExcursions'
import { computeDayTravelInfo } from './dayTravelInfo'
import { FREE_DAY_DEFAULT_NAME } from './freeDays'
import { isManualRoute } from './manualPlan'
import { manualDayTitle } from './bookings'
import { parseTimeToMinutes } from './time'
import { esNombreDeOtroDia } from './nombreDeDia'
import type { DayPlan, Route, Stop } from './types'

/**
 * EL TÍTULO DE UN DÍA (tanda 6y7, punto 6). Una sola regla, en un solo sitio: todo lugar que pinte el nombre de un día llama a `nombreDelDia` (o al gancho `useNombreDeDias`).
 * Se calcula al enseñarlo, con las paradas que el día YA tiene (no cambia qué paradas van en cada día) y no se guarda en el viaje. Sin horas.
 *
 * LA REGLA (los nombres salen del dato del destino: `grupos_dia` y el `grupo_dia` de cada sitio, nunca del código):
 *  0. (V102c) Si la persona cambió el nombre del día («···» › «Cambiar el nombre», `route.nombresDeDias`), manda ese en cualquier día; y ese sí se guarda en el viaje.
 *  1. Si el viajero le puso nombre al día (`nameByUser`), manda el suyo. Un día que añadió él con «+ Añadir día» se llama como lo escribió.
 *  2. Un día de excursión (de día entero) se llama «Excursión desde Roma»; sus paradas no se cuentan.
 *  3. Se cuenta cuántas paradas del día hay de cada grupo. Cuentan los sitios, los paseos por barrio y los paseos libres; no cuentan la comida y la cena, las pausas, los «pasas por…»,
 *     el tiempo libre, la «llegada a…» ni las nocturnas (las experiencias nocturnas y los miradores que llegan de noche: tanda 6y9, P11).
 *  4. El título junta COMO MUCHO DOS nombres con «y»:
 *     · si el día tiene Free Tour, va primero y solo se le suma el grupo con más paradas («Free Tour y Centro histórico»);
 *     · si el día lleva una excursión de medio día, es como el Free Tour: «Excursión desde Roma y Centro histórico»;
 *     · si no, el grupo con MÁS paradas va primero. Un segundo grupo solo se suma si tiene al menos 3 paradas (tanda 6y9, P14:
 *       una o dos paradas sueltas de otro grupo no cambian el título).
 *  5. Empates: gana el grupo que aparece antes en el día (por hora; sin horas, por orden).
 *  6. Un día sin paradas se llama «Día libre»; un día de LLEGADA o de VUELTA sin paradas (el de vuelta, `isReturnLeg`; el de llegada, `esDiaDeLlegada`), «Día de viaje», nunca «Día libre» (tanda 6y9, P13; tanda 7, punto 15). Si tiene paradas pero ninguna es de nuestros datos (un sitio que el viajero buscó en el mapa), queda el nombre de siempre.
 *     Tanda 10B: el de VUELTA sin paradas se llama «Hoy vuelves a casa» (`DIA_DE_VUELTA`, como su tarjeta), con «Roma → Barcelona · Día de viaje» debajo.
 *  7. El trayecto («Barcelona → Roma») NO es el título: va pequeño junto a «Día de viaje» (`viaje`).
 */

/** Con qué se nombra un día de un destino, del dato del destino (ver gruposDeDia en shared/routeEngine/fichaLugar.js). */
export interface GruposDelDestino {
  lista: string[]
  freeTour: string | null
  excursion: string | null
  /** nombre de sitio → grupo */
  porSitio: Record<string, string>
}

export interface NombreDelDia {
  titulo: string
  /** «Barcelona → Roma» (o «Roma → Barcelona» en la vuelta), pequeño junto a «Día de viaje»; null si el día no es de viaje. */
  viaje: string | null
  /** Solo el nombre de siempre de una ruta a mano sin nombre (destinos sin grupos): el título pide «Ponle nombre». */
  ponleNombre: boolean
  /** (V103k) La primera vez que se abre un destino, mientras llegan sus datos: no hay título que enseñar todavía y en su sitio va una línea gris de espera. */
  enEspera?: boolean
}

/** El título del día de vuelta sintético sin paradas. Con ese título, la etiqueta pequeña del trayecto no repite las palabras (ver `etiquetaDeViaje`). */
export const DIA_DE_VIAJE = 'Día de viaje'
/** El título del día de vuelta sin paradas (Tanda 10B); debajo va «Roma → Barcelona · Día de viaje». (V93d, Eric) Sin «Hoy»: el nombre de un día se lee en DÍAS y en «Mañana», que no son hoy. */
export const DIA_DE_VUELTA = 'Vuelves a casa'
/** El mismo título dicho el propio día de la vuelta (la pantalla de HOY y la tarjeta de ese día cuando es hoy). */
export const HOY_VUELVES = 'Hoy vuelves a casa'
/** (V93d) El título de la tarjeta de la vuelta según se mire ese día o cualquier otro: en otro día, nunca «Hoy». */
export const tituloDeLaVuelta = (titulo: string, esHoy: boolean): string => (!esHoy && titulo === HOY_VUELVES ? DIA_DE_VUELTA : titulo)
/** (V42 §5.1) El título de un día sin paradas de un viaje hecho a mano («lo hago yo»): con «Añade tus sitios» debajo. El de llegada y el de vuelta sin paradas se llaman «Día de viaje». */
export const DIA_POR_ORGANIZAR = 'Día por organizar'
/** La línea pequeña de debajo de «Día por organizar». */
export const AÑADE_TUS_SITIOS = 'Añade tus sitios'

/** (V42 §5.1) ¿Es un día de un viaje a mano que aún no tiene ninguna parada (ni nombre propio, ni excursión, ni día añadido a mano)? */
function diaPorOrganizar(route: Route, day: DayPlan): boolean {
  // (V44 §9) El día en blanco MÁS ALLÁ de los escritos también es «Día por organizar» (sin paradas, ni nombre propio, ni excursión).
  if (day.beyondAutoDays === true) return !day.nameByUser && day.dayType !== 'excursion' && day.interruptor?.mode !== 'excursion' && !day.halfDayExcursion && paradasParaElTitulo(day).length === 0
  return (isManualRoute(route) || (day.porOrganizar === true && day.dayType === 'manual')) && !day.nameByUser && !day.userAdded && day.dayType !== 'excursion' && day.interruptor?.mode !== 'excursion' && !day.halfDayExcursion && paradasParaElTitulo(day).length === 0
}

/** La marca pequeña junto al trayecto de un día de viaje: «Día de viaje · Madrid → Roma»; si el título ya dice «Día de viaje», vacía y solo queda «Madrid → Roma». */
export function etiquetaDeViaje(titulo: string): string {
  return titulo === DIA_DE_VIAJE ? '' : DIA_DE_VIAJE
}

/**
 * La línea pequeña de debajo del título de un día de llegada o de vuelta (Tanda 7, punto 15): «Barcelona → Roma · Día de viaje». Si el título ya dice «Día de viaje» (el día no lleva paradas),
 * solo el trayecto, sin repetir las palabras. Sin trayecto, vacía.
 */
export function lineaDeViaje(titulo: string, viaje: string | null): string {
  if (!viaje) return ''
  return titulo === DIA_DE_VIAJE ? viaje : `${viaje} · ${DIA_DE_VIAJE}`
}

/**
 * ¿Es el día que lleva la llegada? La única definición (la ficha, DÍAS, HOY y el título la usan): lo dice el motor (`arrivalDay.es_dia_1`) o, en un viaje con la hora de llegada puesta, es el primer día.
 */
export function esDiaDeLlegada(route: Pick<Route, 'days' | 'arrivalFlightTime'>, day: Pick<DayPlan, 'id' | 'arrivalDay'>): boolean {
  return day.arrivalDay?.es_dia_1 === true || (route.days[0]?.id === day.id && Boolean(route.arrivalFlightTime))
}

const quitarAcentos = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const indicePorNombre = new WeakMap<GruposDelDestino, Map<string, string>>()
/** nombre (sin acentos ni mayúsculas) → grupo, por si el nombre de la parada llega escrito un poco distinto. */
function indiceDe(grupos: GruposDelDestino): Map<string, string> {
  let indice = indicePorNombre.get(grupos)
  if (!indice) {
    indice = new Map(Object.entries(grupos.porSitio).map(([nombre, grupo]) => [quitarAcentos(nombre), grupo]))
    indicePorNombre.set(grupos, indice)
  }
  return indice
}

/** El grupo de una parada (null si no es de nuestros datos). */
export function grupoDeParada(stop: Pick<Stop, 'name' | 'fullName' | 'isFreeTour'>, grupos: GruposDelDestino): string | null {
  if (stop.isFreeTour) return grupos.freeTour
  const exacto = grupos.porSitio[stop.name] ?? (stop.fullName ? grupos.porSitio[stop.fullName] : undefined)
  if (exacto) return exacto
  const indice = indiceDe(grupos)
  return indice.get(quitarAcentos(stop.name)) ?? (stop.fullName ? indice.get(quitarAcentos(stop.fullName)) : undefined) ?? null
}

/** Las paradas del día que cuentan para el título, en orden de hora (sin horas, el orden del día). */
export function paradasParaElTitulo(day: DayPlan): Stop[] {
  const lista = day.stops.filter((stop) => !stop.isBreak && !stop.passThrough && !stop.isFreeTime && !stop.isArrival && !stop.isNightExperience && !stop.isNightView)
  const minutos = lista.map((stop) => (stop.time ? parseTimeToMinutes(stop.time) : NaN))
  if (minutos.some((valor) => Number.isNaN(valor))) return lista
  return lista.map((stop, indice) => ({ stop, indice, a: minutos[indice] })).sort((x, y) => x.a - y.a || x.indice - y.indice).map((entrada) => entrada.stop)
}

/** ¿Es un día de excursión de día entero? */
export function esDiaDeExcursion(day: DayPlan): boolean {
  return day.dayType === 'excursion' || day.interruptor?.mode === 'excursion'
}

/**
 * LA REGLA de los nombres de un día (puntos 3 a 5): de las paradas, los grupos que dan nombre, de uno a dos. Lista vacía = el día no tiene paradas de nuestros datos.
 * `soloGrupos`: las paradas ya convertidas a su grupo, en orden de día (null = parada que no es de nuestros datos).
 */
export function gruposQueNombranElDia(soloGrupos: (string | null)[], marcadores: string[]): string[] {
  const conocidos = soloGrupos.filter((grupo): grupo is string => grupo !== null && !marcadores.includes(grupo))
  const cuenta = new Map<string, number>()
  for (const grupo of conocidos) cuenta.set(grupo, (cuenta.get(grupo) ?? 0) + 1)
  // Por número de paradas; el empate lo gana el que aparece antes (Map conserva el orden de aparición y el orden de .sort es estable).
  const ordenados = [...cuenta.entries()].sort((a, b) => b[1] - a[1])
  if (marcadores.length > 0) return [...marcadores, ...ordenados.slice(0, 1).map(([grupo]) => grupo)].slice(0, 2)
  if (ordenados.length === 0) return []
  const [primero, segundo] = ordenados
  return segundo && segundo[1] >= 3 ? [primero[0], segundo[0]] : [primero[0]]
}

/** El trayecto pequeño de un día de viaje: «Barcelona → Roma». */
export function viajeDelDia(route: Route, day: DayPlan): string | null {
  const indice = route.days.findIndex((candidate) => candidate.id === day.id)
  const info = indice >= 0 ? computeDayTravelInfo(route, indice) : null
  return info && !day.userAdded ? `${info.fromCity} → ${info.toCity}` : null
}

/** El nombre de siempre (antes de los grupos): el de los destinos que no los traen y el de los sitios que no son de nuestros datos. */
function nombreDeSiempre(route: Route, day: DayPlan, conTrayecto: boolean): { titulo: string; ponleNombre: boolean } {
  const enExcursion = day.interruptor?.mode === 'excursion'
  if (day.userAdded) return { titulo: day.curatedTitle ?? day.title ?? day.city, ponleNombre: false }
  if (day.dayType === 'excursion' && day.curatedTitle && !day.interruptor) return { titulo: day.curatedTitle, ponleNombre: false }
  if (enExcursion) return { titulo: `Excursión desde ${day.city}`, ponleNombre: false }
  const viaje = conTrayecto ? viajeDelDia(route, day) : null
  if (viaje) return { titulo: viaje, ponleNombre: false }
  if (isManualRoute(route)) return { titulo: manualDayTitle(route, day), ponleNombre: !day.nameByUser && day.dayType !== 'excursion' }
  return { titulo: day.curatedTitle ?? day.city, ponleNombre: false }
}

/**
 * (V27) ¿Este día de excursión lleva el nombre de la excursión de OTRO día? En el viaje a Lanzarote de noviembre el miércoles 11 y el jueves 12 eran los dos «La Graciosa (excursión)»: el jueves era un día cambiado por la excursión que
 * heredó el mismo nombre, y no tenía ninguna elegida. El primero se queda con el nombre; los demás se llaman «Excursión desde {ciudad}». Nunca toca un nombre que el viajero escribió.
 */
export function esNombreDeLaExcursionDeOtroDia(route: Pick<Route, 'days'>, day: DayPlan): boolean {
  if (day.nameByUser || !day.curatedTitle || !esDiaDeExcursion(day)) return false
  return route.days.some((otro) => otro.id !== day.id && otro.dayNumber < day.dayNumber && esDiaDeExcursion(otro) && !otro.nameByUser && otro.curatedTitle === day.curatedTitle)
}

/** El nombre de un día (título y trayecto). `grupos` null: el destino no los trae y todo queda como siempre. */
export function nombreDelDia(route: Route, diaGuardado: DayPlan, grupos: GruposDelDestino | null): NombreDelDia {
  const puesto = route.nombresDeDias?.[diaGuardado.id]
  if (puesto) return { titulo: puesto, viaje: viajeDelDia(route, diaGuardado), ponleNombre: false }
  // (V106b) Tras quitar la excursión, sin paradas, el día se llama «Día libre» (hasta que se elija otra excursión o se cree el día).
  if (diaGuardado.libreTrasExcursion && !esDiaDeExcursion(diaGuardado) && !diaGuardado.halfDayExcursion && paradasParaElTitulo(diaGuardado).length === 0 && !diaGuardado.nameByUser) return { titulo: FREE_DAY_DEFAULT_NAME, viaje: null, ponleNombre: false }
  // (V18) Un nombre que es de OTRO día («Dia 2 Lunes» en el jueves 12) no se enseña: el día se nombra como si no tuviera nombre propio. Los que el viajero escribió no se tocan.
  const day: DayPlan = esNombreDeOtroDia(route, diaGuardado) ? { ...diaGuardado, curatedTitle: undefined, title: diaGuardado.ownDay ? `Tu día en ${diaGuardado.city || route.destination}` : diaGuardado.userAdded ? FREE_DAY_DEFAULT_NAME : diaGuardado.city } : diaGuardado
  if (esNombreDeLaExcursionDeOtroDia(route, diaGuardado)) return { titulo: `Excursión desde ${diaGuardado.city}`, viaje: grupos ? viajeDelDia(route, diaGuardado) : null, ponleNombre: false }
  // (V42 §5.1) Viaje a mano sin paradas en ese día: «Día por organizar»; el de llegada, «Día de viaje», y el de vuelta, «Hoy vuelves a casa» (con su trayecto).
  if (diaPorOrganizar(route, day)) {
    const trayecto = viajeDelDia(route, day)
    const esViaje = Boolean(trayecto) || day.isReturnLeg === true || esDiaDeLlegada(route, day)
    // (V56, 6) El día de VUELTA sin paradas es «Hoy vuelves a casa» (como en los viajes escritos, `DIA_DE_VUELTA`), con su trayecto y «Día de viaje» debajo; el de llegada sigue siendo «Día de viaje».
    const esVuelta = day.isReturnLeg === true || (route.days.length > 1 && route.days[route.days.length - 1]?.id === day.id)
    return { titulo: esVuelta ? DIA_DE_VUELTA : esViaje ? DIA_DE_VIAJE : DIA_POR_ORGANIZAR, viaje: esViaje ? trayecto : null, ponleNombre: false }
  }
  if (!grupos) {
    const antiguo = nombreDeSiempre(route, day, true)
    return { titulo: antiguo.titulo, viaje: null, ponleNombre: antiguo.ponleNombre }
  }
  const viaje = viajeDelDia(route, day)
  const sinTrayecto = (titulo: string): NombreDelDia => ({ titulo, viaje, ponleNombre: false })
  if (day.nameByUser || (day.userAdded && !esDiaDeExcursion(day))) return sinTrayecto(day.curatedTitle ?? day.title ?? day.city)
  if (esDiaDeExcursion(day)) return sinTrayecto(day.curatedTitle && !day.interruptor ? day.curatedTitle : grupos.excursion ?? `Excursión desde ${day.city}`)

  const paradas = paradasParaElTitulo(day)
  const marcadores: string[] = []
  if (grupos.freeTour && paradas.some((stop) => stop.isFreeTour)) marcadores.push(grupos.freeTour)
  if (grupos.excursion && day.halfDayExcursion && !day.halfDayExcursionDeclined) marcadores.push(grupos.excursion)
  const soloGrupos = paradas.filter((stop) => !stop.isFreeTour).map((stop) => grupoDeParada(stop, grupos))
  const nombres = gruposQueNombranElDia(soloGrupos, marcadores)
  if (nombres.length > 0) return sinTrayecto(nombres.join(' y '))
  if (paradas.length === 0) return sinTrayecto(day.isReturnLeg ? DIA_DE_VUELTA : esDiaDeLlegada(route, day) ? DIA_DE_VIAJE : FREE_DAY_DEFAULT_NAME)
  return sinTrayecto(nombreDeSiempre(route, day, false).titulo)
}

/**
 * El nombre de un día con lo que ya se sabe (V103k): con los datos del destino; mientras llegan, con los últimos guardados en el móvil; sin ninguno, solo si el nombre no depende de ellos
 * (el que puso el viajero). null = todavía no se puede saber.
 */
function nombreConLoQueSeSabe(route: Route, day: DayPlan, grupos: GruposDelDestino | null | undefined): NombreDelDia | null {
  if (grupos !== undefined) return nombreDelDia(route, day, grupos)
  return route.nombresDeDias?.[day.id] || day.nameByUser || day.userAdded ? nombreDelDia(route, day, null) : null
}

/** Lo mismo, fuera de un componente. null = los datos del destino aún no han llegado y no se sabe nada de antes. */
export function nombreDelDiaYaCargado(route: Route, day: DayPlan): NombreDelDia | null {
  const destino = destinoYaCargado(route.destination)
  return nombreConLoQueSeSabe(route, day, destino?.cargado && !destino.fallo ? destino.gruposDia : (gruposGuardados(route.destination) ?? (destino?.cargado ? null : undefined)))
}

/**
 * El gancho para los componentes: devuelve la función que da el nombre de un día. (V103k) Nunca en blanco: mientras llegan los datos sale el último conocido (guardado en el móvil) y se actualiza solo;
 * solo la primera vez de un destino, sin nada guardado, `enEspera` (línea gris).
 */
export function useNombreDeDias(route: Route): (day: DayPlan) => NombreDelDia {
  const destino = useDestinationExcursions(route.destination)
  const grupos = destino.cargado && !destino.fallo ? destino.gruposDia : (gruposGuardados(route.destination) ?? (destino.cargado ? null : undefined))
  return (day) => nombreConLoQueSeSabe(route, day, grupos) ?? { titulo: '', viaje: viajeDelDia(route, day), ponleNombre: false, enEspera: true }
}

/** El nombre que el viajero le dio a un día (para empezar «Cambiar el nombre» con él); vacío si el título lo calcula la app. */
export function nombrePropioDelDia(day: DayPlan | undefined, route?: Pick<Route, 'nombresDeDias'>): string {
  const puesto = day ? route?.nombresDeDias?.[day.id] : undefined
  if (puesto) return puesto
  return day && (day.nameByUser || day.userAdded) ? (day.curatedTitle ?? day.title ?? '') : ''
}

/** Solo el texto del título, para donde cuelga de una frase (una hoja, el PDF): si aún no hay datos, el nombre de siempre. */
export function tituloSimpleDelDia(route: Route, day: DayPlan): string {
  return (nombreDelDiaYaCargado(route, day) ?? { ...nombreDelDia(route, day, null) }).titulo
}

// ── (Tanda 10S10, apartado 3) Los títulos de día que prometen una hora ─────────────────────────────────────────────────────────────────────────────────────

/** Las frases de hora que puede llevar el título de un día de los datos, y qué hay que cumplir para que sigan siendo verdad. */
const FRASES_DE_HORA: { patron: RegExp; cumple: (paradas: { stop: Stop; minutos: number }[], ocaso: number | null) => boolean }[] = [
  // «Trevi a primera hora», «Trevi y la Escalinata sin gente»: lo primero del día, a las 9:00 o antes.
  { patron: /\s*\([^)]*sin gente[^)]*\)|\s+a primera hora|\s+sin gente/i, cumple: (paradas) => paradas.length > 0 && paradas[0].minutos <= 9 * 60 },
  // «… al atardecer»: alguna parada cae en la ventana del atardecer (una hora antes del sol a un cuarto de hora después).
  { patron: /\s+al atardecer/i, cumple: (paradas, ocaso) => ocaso === null || paradas.some((p) => p.minutos >= ocaso - 60 && p.minutos <= ocaso + 15 + 60) },
  // «… de noche», «… iluminado»: alguna parada empieza con el sol ya puesto.
  { patron: /\s+de noche|\s+iluminad[oa]s?/i, cumple: (paradas, ocaso) => paradas.some((p) => p.stop.isNightExperience || p.stop.isNightView || (ocaso !== null && p.minutos >= ocaso)) },
]

/**
 * El título de un día de los datos («Trevi a primera hora, el Popolo y la Borghese»), sin la hora que ya no es verdad: si el viajero cambia el día y lo primero ya no es a primera hora (o ya no hay nada al atardecer o de noche),
 * el título pasa a uno sin horas, solo con los sitios («Trevi, el Popolo y la Borghese»). Con las horas cumplidas, queda tal cual. Un día sin horas en sus paradas no se toca (no se puede saber).
 * @param ocaso la puesta de sol de ese día en minutos (src/lib/avisoDeHorario.ts → ocasoDelDia), null si no se sabe
 */
export function tituloSinHorasSiYaNoEsVerdad(titulo: string, day: Pick<DayPlan, 'stops'>, ocaso: number | null): string {
  const paradas = day.stops
    .filter((stop) => !stop.isBreak && !stop.passThrough && !stop.isFreeTime && !stop.isArrival && stop.time)
    .map((stop) => ({ stop, minutos: parseTimeToMinutes(stop.time as string) }))
    .filter((entrada) => !Number.isNaN(entrada.minutos))
    .sort((a, b) => a.minutos - b.minutos)
  if (paradas.length === 0) return titulo
  let resultado = titulo
  for (const { patron, cumple } of FRASES_DE_HORA) {
    if (patron.test(resultado) && !cumple(paradas, ocaso)) resultado = resultado.replace(patron, '').replace(/\s{2,}/g, ' ').trim()
  }
  return resultado
}
