import type { Route } from './types'
import { addDaysToIso } from './dateRange'
import { estanciasDelViaje, type TuAlojamiento } from './tuAlojamiento'
import { nochesEntre } from './reservaAlojamiento'

/**
 * (V109b) VARIOS ALOJAMIENTOS. Un viaje puede tener más de un hotel, como los coches. El PRIMERO sigue guardado donde siempre (`accommodationSelections[<primer día de la estancia>]`) y los demás
 * en el mismo diccionario con la clave `extra:<id>`: así el guardado, el «Deshacer», el presupuesto y los viajes de antes (un solo hotel) funcionan igual y NO hace falta migración.
 *
 * Las NOCHES de cada hotel: de la entrada a la salida; la salida no se duerme. Un viaje del 21 al 25 tiene las noches 21, 22, 23 y 24. Por defecto, un hotel cubre todo el viaje.
 * Las fechas de un hotel salen de (en este orden): lo que el viajero puso en «Noches» (`estancia`), las fechas de su reserva leída y, si no hay ninguna, las del viaje.
 * La app AVISA (noche sin hotel, dos hoteles la misma noche, noches fuera del viaje); nunca prohíbe.
 * Esta pieza es pura: la usan RESERVAS, DÍAS y las pruebas. Guarda las noches de forma que más adelante cada día pueda salir de SU hotel (otra tanda).
 */
export const PREFIJO_EXTRA = 'extra:'
export const esClaveExtra = (clave: string): boolean => clave.startsWith(PREFIJO_EXTRA)
export const nuevaClaveExtra = (): string => `${PREFIJO_EXTRA}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`

export interface AlojamientoDelViaje {
  /** La clave en `accommodationSelections` (`<primer día>` el primero; `extra:<id>` los demás). */
  clave: string
  hotel: TuAlojamiento
  esExtra: boolean
  /** `YYYY-MM-DD` de la primera noche; null si el viaje no tiene fechas. */
  entrada: string | null
  /** `YYYY-MM-DD` de la salida (esa noche ya no se duerme allí). */
  salida: string | null
  noches: number
  /** Cada noche que duerme allí (`YYYY-MM-DD`). */
  nochesIso: string[]
}

export interface RangoDelViaje {
  start: string
  end: string
}

/** Las noches del viaje: del primer día al penúltimo (el último día se vuelve a casa). Vacío sin fechas. */
export function nochesDelViaje(rango: RangoDelViaje | null | undefined): string[] {
  if (!rango?.start || !rango.end) return []
  const n = nochesEntre(rango.start, rango.end) ?? 0
  return Array.from({ length: n }, (_, i) => addDaysToIso(rango.start, i))
}

/** Las noches de una entrada a una salida (la salida no cuenta). */
export function nochesDeFechas(entrada: string | null, salida: string | null): string[] {
  const n = nochesEntre(entrada, salida) ?? 0
  return entrada ? Array.from({ length: n }, (_, i) => addDaysToIso(entrada, i)) : []
}

/** Las fechas efectivas de un hotel: las de «Noches», las de su reserva o las del viaje. */
export function fechasDelHotel(hotel: Partial<TuAlojamiento>, rango: RangoDelViaje | null | undefined): { entrada: string | null; salida: string | null } {
  const e = hotel.estancia?.entrada ?? hotel.reserva?.entrada ?? rango?.start ?? null
  const s = hotel.estancia?.salida ?? hotel.reserva?.salida ?? rango?.end ?? null
  return { entrada: e, salida: s }
}

/** Todos los hoteles del viaje con sus noches: primero el de la primera estancia, luego los demás por fecha de entrada. */
export function alojamientosDelViaje(route: Route | null | undefined, selections: Record<string, TuAlojamiento | undefined>): AlojamientoDelViaje[] {
  if (!route) return []
  const rango = route.answers.dateRange ?? null
  const claveDelPrimero = estanciasDelViaje(route)[0]?.segmentDayId ?? route.days[0]?.id ?? null
  const hacer = (clave: string, hotel: TuAlojamiento): AlojamientoDelViaje => {
    const { entrada, salida } = fechasDelHotel(hotel, rango)
    const nochesIso = nochesDeFechas(entrada, salida)
    return { clave, hotel, esExtra: esClaveExtra(clave), entrada, salida, noches: nochesIso.length, nochesIso }
  }
  const primero = claveDelPrimero && selections[claveDelPrimero] ? [hacer(claveDelPrimero, selections[claveDelPrimero] as TuAlojamiento)] : []
  const otrosDeTramo = Object.entries(selections)
    .filter(([clave, h]) => h && !esClaveExtra(clave) && clave !== claveDelPrimero)
    .map(([clave, h]) => hacer(clave, h as TuAlojamiento))
  const extras = Object.entries(selections)
    .filter(([clave, h]) => h && esClaveExtra(clave))
    .map(([clave, h]) => hacer(clave, h as TuAlojamiento))
    .sort((a, b) => (a.entrada ?? '').localeCompare(b.entrada ?? ''))
  return [...primero, ...otrosDeTramo, ...extras]
}

export type EstadoDeAlojamientos = 'sin' | 'listo' | 'falta' | 'revisa'

export interface CuentaDeNoches {
  estado: EstadoDeAlojamientos
  /** Noches del viaje sin hotel. */
  faltan: string[]
  /** Noches con dos hoteles o más. */
  dobles: string[]
  /** (V113v) Con grupo: quién tiene dos hoteles y qué noches (solo la MISMA persona). Sin grupo, vacío. */
  doblesDe: { persona: string; noches: string[] }[]
  /** Hoteles con noches fuera del viaje. */
  fuera: AlojamientoDelViaje[]
  /** «Listo», «Falta 1 noche», «Faltan 2 noches», «Revisa las noches» (null si no hay hoteles). */
  texto: string | null
}

/** La cuenta de noches del viaje. Sin fechas del viaje no hay nada que contar: con hotel, «listo». */
export function cuentaDeNoches(route: Route | null | undefined, lista: AlojamientoDelViaje[], quienesDe?: (a: AlojamientoDelViaje) => readonly string[]): CuentaDeNoches {
  if (lista.length === 0) return { estado: 'sin', faltan: [], dobles: [], doblesDe: [], fuera: [], texto: null }
  const delViaje = nochesDelViaje(route?.answers.dateRange ?? null)
  if (delViaje.length === 0) return { estado: 'listo', faltan: [], dobles: [], doblesDe: [], fuera: [], texto: 'Listo' }
  const veces = new Map<string, number>()
  for (const a of lista) for (const n of a.nochesIso) veces.set(n, (veces.get(n) ?? 0) + 1)
  const faltan = delViaje.filter((n) => !veces.has(n))
  // (V113v §2) Con grupo, «dos alojamientos» es que la MISMA persona duerma en dos sitios esa noche (dos hoteles de personas distintas son normales).
  const doblesDe: { persona: string; noches: string[] }[] = []
  if (quienesDe) {
    const porPersona = new Map<string, Map<string, number>>()
    for (const a of lista) for (const p of quienesDe(a)) for (const n of a.nochesIso) {
      const m = porPersona.get(p) ?? new Map<string, number>()
      m.set(n, (m.get(n) ?? 0) + 1)
      porPersona.set(p, m)
    }
    for (const [persona, m] of porPersona) {
      const noches = delViaje.filter((n) => (m.get(n) ?? 0) > 1)
      if (noches.length > 0) doblesDe.push({ persona, noches })
    }
  }
  const dobles = quienesDe ? [...new Set(doblesDe.flatMap((d) => d.noches))].sort() : delViaje.filter((n) => (veces.get(n) ?? 0) > 1)
  const enViaje = new Set(delViaje)
  const fuera = lista.filter((a) => a.nochesIso.some((n) => !enViaje.has(n)))
  if (dobles.length > 0 || fuera.length > 0) return { estado: 'revisa', faltan, dobles, doblesDe, fuera, texto: 'Revisa las noches' }
  if (faltan.length > 0) return { estado: 'falta', faltan, dobles, doblesDe, fuera, texto: faltan.length === 1 ? 'Falta 1 noche' : `Faltan ${faltan.length} noches` }
  return { estado: 'listo', faltan, dobles, doblesDe, fuera, texto: 'Listo' }
}

const MES = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const mesCorto = (iso: string) => MES.format(new Date(`${iso}T12:00:00`)).replace('.', '')
const dia = (iso: string) => Number(iso.slice(8, 10))

/** (V109b §3) El formato corto que SIEMPRE cabe: «21 → 24 dic»; si cambia el mes, «30 nov → 2 dic». Sin fechas, null. */
export function fechasCortas(entrada: string | null, salida: string | null): string | null {
  if (!entrada || !salida) return null
  const mismoMes = entrada.slice(0, 7) === salida.slice(0, 7)
  return mismoMes ? `${dia(entrada)} → ${dia(salida)} ${mesCorto(salida)}` : `${dia(entrada)} ${mesCorto(entrada)} → ${dia(salida)} ${mesCorto(salida)}`
}

/** «el 24», «las noches del 23 y 24», «las noches del 22, 23 y 25». */
function listaDeDias(noches: string[]): string {
  const dias = noches.map((n) => String(dia(n)))
  return dias.length <= 1 ? (dias[0] ?? '') : `${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1]}`
}

export interface AvisoDeAlojamiento {
  clase: 'falta' | 'dobles' | 'fuera'
  texto: string
  boton: 'Añadir' | 'Revisar'
  /** (V109e §6) Solo en «Tienes dos alojamientos…»: junto a [Revisar], [Ajustar] (el hotel anterior acaba cuando empieza el siguiente). */
  ajustar?: boolean
  /** Para «Añadir»: las noches con las que se abre la ficha nueva (entrada y salida). */
  nuevo?: { entrada: string; salida: string }
  /** Para «Revisar»: el hotel que se abre con su lápiz. */
  clave?: string
}

/** Las noches seguidas más largas desde la primera que falta, para abrir la ficha nueva con ellas. */
export function primerTramoSeguido(noches: string[]): { entrada: string; salida: string } | null {
  if (noches.length === 0) return null
  let fin = noches[0]
  for (let i = 1; i < noches.length; i++) {
    if (addDaysToIso(fin, 1) === noches[i]) fin = noches[i]
    else break
  }
  return { entrada: noches[0], salida: addDaysToIso(fin, 1) }
}

/** (V109b) Las franjas naranjas de RESERVAS, como mucho 2. Nunca prohíben. */
export function avisosDeAlojamiento(cuenta: CuentaDeNoches, nombreDe?: (personaId: string) => string): AvisoDeAlojamiento[] {
  const avisos: AvisoDeAlojamiento[] = []
  if (cuenta.faltan.length > 0) {
    const un = cuenta.faltan.length === 1
    avisos.push({ clase: 'falta', texto: `Te falta alojamiento ${un ? 'la noche del' : 'las noches del'} ${listaDeDias(cuenta.faltan)}`, boton: 'Añadir', nuevo: primerTramoSeguido(cuenta.faltan) ?? undefined })
  }
  if (cuenta.doblesDe.length > 0 && nombreDe) {
    // (V113v §2, Design E) «Luis tiene dos alojamientos el jueves 24 · Revisar»: una por persona.
    for (const d of cuenta.doblesDe) {
      const quien = nombreDe(d.persona)
      const cuando = d.noches.length === 1 ? `el ${diaLargo(d.noches[0])}` : `las noches del ${listaDeDias(d.noches)}`
      avisos.push({ clase: 'dobles', texto: quien === 'Tú' ? `Tienes dos alojamientos ${cuando}` : `${quien} tiene dos alojamientos ${cuando}`, boton: 'Revisar', ajustar: true })
    }
  } else if (cuenta.dobles.length > 0) {
    const un = cuenta.dobles.length === 1
    avisos.push({ clase: 'dobles', texto: `Tienes dos alojamientos ${un ? 'la noche del' : 'las noches del'} ${listaDeDias(cuenta.dobles)}`, boton: 'Revisar', ajustar: true })
  }
  for (const a of cuenta.fuera) avisos.push({ clase: 'fuera', texto: `${a.hotel.name || 'Tu alojamiento'} tiene noches fuera de tu viaje`, boton: 'Revisar', clave: a.clave })
  return avisos.slice(0, 2)
}

/**
 * Las fechas con las que se abre un alojamiento NUEVO: las primeras noches sin hotel; si es el primero, todo el viaje; (V109e §6) si ya hay hotel y no queda ninguna noche libre, desde la mitad del viaje hasta el final.
 */
export function fechasParaUnoNuevo(route: Route | null | undefined, lista: AlojamientoDelViaje[]): { entrada: string; salida: string } | null {
  const rango = route?.answers.dateRange
  if (!rango?.start || !rango.end) return null
  if (lista.length === 0) return { entrada: rango.start, salida: rango.end }
  const { faltan } = cuentaDeNoches(route, lista)
  const libres = primerTramoSeguido(faltan)
  if (libres) return libres
  const n = nochesEntre(rango.start, rango.end) ?? 0
  return n >= 2 ? { entrada: addDaysToIso(rango.start, Math.floor(n / 2)), salida: rango.end } : { entrada: rango.start, salida: rango.end }
}

/**
 * (V109e §6) [Ajustar]: el hotel anterior acaba cuando empieza el siguiente (salida del 1.º = entrada del 2.º). Devuelve las estancias nuevas de los hoteles que se acortan; los que no se solapan no cambian. Solo acorta, nunca alarga ni quita.
 */
export function ajustesDeNoches(lista: AlojamientoDelViaje[]): { clave: string; estancia: { entrada: string; salida: string } }[] {
  const con = lista.filter((a) => a.entrada && a.salida).slice().sort((a, b) => (a.entrada as string).localeCompare(b.entrada as string))
  const cambios: { clave: string; estancia: { entrada: string; salida: string } }[] = []
  for (let i = 0; i < con.length - 1; i++) {
    const a = con[i]
    const b = con[i + 1]
    if ((a.salida as string) > (b.entrada as string) && (b.entrada as string) > (a.entrada as string)) cambios.push({ clave: a.clave, estancia: { entrada: a.entrada as string, salida: b.entrada as string } })
  }
  return cambios
}

/**
 * (V109b, DÍAS) ¿Encima de qué día va cada hotel que no es el primero? Encima del primer día en que duerme allí: el día cuya fecha es su entrada. Si su entrada cae fuera del viaje, encima del día más cercano.
 * Devuelve el id del día por clave de hotel.
 */
export function diaDeCadaHotel(route: Route, lista: AlojamientoDelViaje[]): Record<string, string> {
  const inicio = route.answers.dateRange?.start
  const dias = route.days.filter((d) => !d.isReturnLeg)
  const res: Record<string, string> = {}
  if (!inicio || dias.length === 0) return res
  for (const a of lista) {
    if (!a.esExtra || !a.entrada) continue
    const n = Math.round((Date.parse(`${a.entrada}T00:00:00Z`) - Date.parse(`${inicio}T00:00:00Z`)) / 86_400_000)
    const i = Math.min(Math.max(n, 0), dias.length - 1)
    res[a.clave] = dias[i].id
  }
  return res
}

/**
 * (V109b) La dirección y el punto del mapa de CADA hotel. El primero usa lo de siempre (`route.accommodationAddress` y `route.accommodationPoint`); los demás, lo suyo (`lugar`, o la dirección de su reserva).
 * Gratis: sin pase también se puede poner la dirección y llegar con «Cómo llegar».
 */
export function lugarDelHotel(route: Route | null | undefined, clave: string, hotel: Partial<TuAlojamiento> | null | undefined): { direccion: string | null; punto: { lat: number; lng: number; direccion: string } | null } {
  const limpia = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim() || null
  if (!esClaveExtra(clave)) {
    const p = route?.accommodationPoint
    return { direccion: limpia(route?.accommodationAddress), punto: p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && (p.lat !== 0 || p.lng !== 0) ? p : null }
  }
  const l = hotel?.lugar
  return { direccion: limpia(l?.direccion) ?? limpia(hotel?.reserva?.direccion), punto: l && Number.isFinite(l.lat) && Number.isFinite(l.lng) && (l.lat !== 0 || l.lng !== 0) ? l : null }
}

const SEMANA_LARGA = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
/** «jueves 24». */
const diaLargo = (iso: string) => `${SEMANA_LARGA.format(new Date(`${iso}T12:00:00`))} ${dia(iso)}`

const SEMANA_CORTA = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const diaSemanaCorto = (iso: string) => {
  const t = SEMANA_CORTA.format(new Date(`${iso}T12:00:00`)).replace('.', '')
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} ${dia(iso)}`
}

/** (V109b, DÍAS) «Mié 23 → Jue 24 · 1 noche»: con sus noches, para cada hotel cuando hay más de uno. Null sin fechas. */
export function lineaDeNoches(entrada: string | null, salida: string | null): string | null {
  const n = nochesEntre(entrada, salida)
  if (!entrada || !salida || !n) return null
  return `${diaSemanaCorto(entrada)} → ${diaSemanaCorto(salida)} · ${n} noche${n === 1 ? '' : 's'}`
}

/** (V110b, Design A2) La línea naranja de la ficha cuando la salida deja noches del viaje sin hotel: «Las noches del 23 y 24 se quedan sin hotel. Toca + Otro hotel para completar el viaje». Sin noches sueltas, null. */
export function textoNochesSinHotel(faltan: string[]): string | null {
  if (faltan.length === 0) return null
  const un = faltan.length === 1
  return `${un ? 'La noche del' : 'Las noches del'} ${listaDeDias(faltan)} ${un ? 'se queda' : 'se quedan'} sin hotel. Toca + Otro hotel para completar el viaje`
}

/** (V110b) Las noches del viaje que quedan sin hotel si este hotel (entrada → salida) se suma a los demás. */
export function nochesSinHotelConEste(rango: RangoDelViaje | null | undefined, otrasNoches: string[], entrada: string | null, salida: string | null): string[] {
  const cubiertas = new Set([...otrasNoches, ...nochesDeFechas(entrada, salida)])
  return nochesDelViaje(rango).filter((n) => !cubiertas.has(n))
}
