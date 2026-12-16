/**
 * (V105a) EL VUELO ENTERO DE UNA MITAD (ida o vuelta), con sus escalas, ya en el orden en que se vuela y con las ciudades encadenadas. Funciones puras, para RESERVAS y para DÍAS y HOY (V105b): UNA sola cuenta (regla V62).
 *
 * LO GUARDADO no cambia de forma (V76, sin migración; ver `escalasYUnion.ts`): el vuelo que toca el destino (el ÚLTIMO de la ida, el PRIMERO de la vuelta) va en los campos de siempre (`arrivalFlightTime`, `departureFlightTime`…)
 * y los demás en `arrivalEscalas` / `departureEscalas`. Con escalas, el `…OtroPunto` del vuelo de siempre es la ciudad de la escala (ida: de donde sale; vuelta: a donde llega) y el `…OtraHora`, su otra hora.
 */
import type { Route } from './types'
import { tramosDeLaMitad, type MitadDelViaje, type TramoOrdenado } from './escalasYUnion'

/** «Barcelona (El Prat)» → «Barcelona». */
export const ciudadSola = (t: string | null | undefined): string => (t ?? '').replace(/\s*\([^)]*\)\s*$/, '').trim()
const misma = (a: string, b: string): boolean => Boolean(a) && ciudadSola(a).toLocaleLowerCase('es') === ciudadSola(b).toLocaleLowerCase('es')

export const minDeHora = (h: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(h ?? ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** «45 min», «2 h», «1 h 05 min». */
export const duracionCorta = (min: number): string => {
  const h = Math.floor(min / 60)
  const m = min % 60
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')} min`
}

/** Todos los tramos de una mitad en el orden del viaje, sacados de la ruta. */
export function tramosDe(route: Pick<Route, 'arrivalEscalas' | 'departureEscalas' | 'arrivalFlightTime' | 'departureFlightTime' | 'arrivalCompania' | 'departureCompania' | 'arrivalCodigo' | 'departureCodigo' | 'arrivalOtroPunto' | 'departureOtroPunto' | 'arrivalOtraHora' | 'departureOtraHora'>, kind: MitadDelViaje): TramoOrdenado[] {
  const ida = kind === 'arrival'
  return tramosDeLaMitad(route, kind, ida
    ? { salida: route.arrivalOtraHora ?? null, llegada: route.arrivalFlightTime ?? null, compania: route.arrivalCompania ?? '', codigo: route.arrivalCodigo ?? '', desde: route.arrivalOtroPunto ?? '', hasta: '' }
    : { salida: route.departureFlightTime ?? null, llegada: route.departureOtraHora ?? null, compania: route.departureCompania ?? '', codigo: route.departureCodigo ?? '', desde: '', hasta: route.departureOtroPunto ?? '' })
}

export interface VueloDelViaje extends TramoOrdenado {
  /** De dónde sale y a dónde llega, ya rellenos con la cadena («Barcelona (El Prat)», «Milán»). */
  de_: string
  a: string
  /** Días de más respecto al día en que empieza la mitad (0 = el mismo). */
  diaSalida: number
  diaLlegada: number
}

export interface ParadaDeEscala {
  ciudad: string
  /** Minutos entre aterrizar y volver a salir; null sin las dos horas. */
  minutos: number | null
  /** «Escala en Milán · 1 h 30 min». */
  texto: string
}

export interface VueloEntero {
  vuelos: VueloDelViaje[]
  desde: string
  hasta: string
  /** La salida del primero y la llegada del último (null si no se saben). */
  salida: string | null
  llegada: string | null
  /** 1 = se llega al día siguiente («+1»). */
  masDias: number
  escalas: ParadaDeEscala[]
  /** «1 ESCALA», «2 ESCALAS» o «DIRECTO». */
  rotulo: string
}

/**
 * El vuelo entero. `casa` es la ciudad de fuera («Barcelona (El Prat)») y `destino` la del viaje con su aeropuerto («Roma (Fiumicino)»). Las ciudades que no se sepan quedan vacías (nunca «…»).
 */
export function vueloEntero(tramos: readonly TramoOrdenado[], kind: MitadDelViaje, casa: string, destino: string): VueloEntero {
  const ida = kind === 'arrival'
  const n = tramos.length
  const primero = ida ? casa : destino
  const ultimo = ida ? destino : casa
  // Lo escrito en el vuelo de siempre que en realidad era la ciudad de casa (viajes de antes con escala) no cuenta.
  const propio = (t: TramoOrdenado, lado: 'desde' | 'hasta') => (n > 1 && t.principal && misma(t[lado], casa) ? '' : t[lado].trim())
  const des: string[] = []
  const as: string[] = []
  for (let i = 0; i < n; i++) {
    des[i] = propio(tramos[i], 'desde') || (i === 0 ? primero : (as[i - 1] ?? ''))
    as[i] = i === n - 1 ? (ida ? ultimo : propio(tramos[i], 'hasta') || ultimo) : propio(tramos[i], 'hasta') || propio(tramos[i + 1], 'desde')
  }
  let dia = 0
  let reloj: number | null = null
  const avanza = (h: string | null): number => {
    const m = minDeHora(h)
    if (m == null) return dia
    if (reloj != null && m < reloj) dia += 1
    reloj = m
    return dia
  }
  const vuelos: VueloDelViaje[] = tramos.map((t, i) => {
    const diaSalida = avanza(t.salida)
    const diaLlegada = avanza(t.llegada)
    return { ...t, de_: des[i], a: as[i], diaSalida, diaLlegada }
  })
  const escalas: ParadaDeEscala[] = vuelos.slice(0, -1).map((v, i) => {
    const llega = minDeHora(v.llegada)
    const sale = minDeHora(vuelos[i + 1].salida)
    const minutos = llega == null || sale == null ? null : (sale - llega + 1440) % 1440
    const ciudad = ciudadSola(v.a || vuelos[i + 1].de_)
    return { ciudad, minutos, texto: [ciudad ? `Escala en ${ciudad}` : 'Escala', minutos ? duracionCorta(minutos) : ''].filter(Boolean).join(' · ') }
  })
  return {
    vuelos,
    desde: vuelos[0]?.de_ ?? primero,
    hasta: vuelos[n - 1]?.a ?? ultimo,
    salida: vuelos[0]?.salida ?? null,
    llegada: vuelos[n - 1]?.llegada ?? null,
    masDias: vuelos[n - 1]?.diaLlegada ?? 0,
    escalas,
    rotulo: escalas.length === 0 ? 'DIRECTO' : escalas.length === 1 ? '1 ESCALA' : `${escalas.length} ESCALAS`,
  }
}

/** La línea de la tarjeta plegada: una escala, con su rato; dos o más, «2 escalas · Milán y Múnich». */
export function lineaDeLasEscalas(v: VueloEntero): string {
  if (v.escalas.length === 1) return v.escalas[0].texto
  const ciudades = v.escalas.map((e) => e.ciudad).filter(Boolean)
  const lista = ciudades.length <= 1 ? (ciudades[0] ?? '') : `${ciudades.slice(0, -1).join(', ')} y ${ciudades[ciudades.length - 1]}`
  return [`${v.escalas.length} escalas`, lista].filter(Boolean).join(' · ')
}

/** Entre aterrizar y volver a salir no puede haber «casi un día»: más de 18 h es que el siguiente sale ANTES de que llegue el anterior. */
const MAX_ESPERA_MIN = 18 * 60
export interface HorasDeVuelo {
  salida: string | null
  llegada: string | null
}
/** El primer vuelo (1, 2…) cuyo siguiente sale antes de que él llegue; null si las horas cuadran. */
export function vueloQueNoCuadra(vuelos: readonly HorasDeVuelo[]): number | null {
  for (let i = 0; i + 1 < vuelos.length; i++) {
    const llega = minDeHora(vuelos[i].llegada)
    const sale = minDeHora(vuelos[i + 1].salida)
    if (llega != null && sale != null && (sale - llega + 1440) % 1440 > MAX_ESPERA_MIN) return i + 1
  }
  return null
}

// ─────────────────────────────────────────────────────────────────────────────────────────────
// (V105b) LO QUE NECESITAN DÍAS Y HOY: los puntos de la línea del billete y en qué punto del viaje se está. Puras; los minutos cuentan desde las 00:00 del día de la mitad (el de llegada o el de vuelta).
// ─────────────────────────────────────────────────────────────────────────────────────────────

/** Por debajo de esto, la escala es justa («Ve directo a tu puerta»). */
export const ESCALA_JUSTA_MIN = 45

/** «55 min», «1 h 30», «2 h»: lo que cabe debajo de un punto de la línea. */
export const duracionDePunto = (min: number): string => (min < 60 ? `${min} min` : min % 60 === 0 ? `${min / 60} h` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)

/** El minuto absoluto de la hora `h` más cercano a `ref` dentro de la ventana [ref + desde, ref + desde + 24 h). */
const enVentana = (h: number, ref: number, desde: number): number => h + Math.ceil((ref + desde - h) / 1440) * 1440

export interface MomentoDeVuelo {
  salida: number | null
  llegada: number | null
}
/**
 * Las horas de cada vuelo en minutos absolutos: la ida se ancla en la LLEGADA del último (el día de llegada) y se cuenta hacia atrás; la vuelta, en la SALIDA del primero, hacia delante.
 * Entre un vuelo y el siguiente se admite que se pisen hasta 6 h (un retraso que rompe la escala) sin saltar de día.
 */
export function lineaDeTiempo(vuelos: readonly HorasDeVuelo[], kind: MitadDelViaje): MomentoDeVuelo[] {
  const plano = vuelos.flatMap((v) => [minDeHora(v.salida), minDeHora(v.llegada)])
  const abs: (number | null)[] = plano.map(() => null)
  const haciaAtras = kind === 'arrival'
  const orden = plano.map((_, i) => (haciaAtras ? plano.length - 1 - i : i))
  let ref: number | null = null
  for (const i of orden) {
    const m = plano[i]
    if (m == null) continue
    // El primer dato es del día de la mitad. Dentro de un vuelo (salida ↔ llegada) siempre hacia delante; entre vuelos, con las 6 h de holgura.
    const entreVuelos = haciaAtras ? i % 2 === 1 : i % 2 === 0
    const t: number = ref == null ? m : haciaAtras ? enVentana(m, ref, entreVuelos ? -18 * 60 : -1439) : enVentana(m, ref, entreVuelos ? -6 * 60 : 0)
    abs[i] = t
    ref = t
  }
  return vuelos.map((_, i) => ({ salida: abs[2 * i], llegada: abs[2 * i + 1] }))
}

export interface MomentoDelViaje {
  /** El vuelo que toca: el que se está volando o el siguiente. */
  i: number
  /** En tierra en la escala, esperando al vuelo `i` (nunca el primero). */
  enEscala: boolean
  /** Minutos que quedan para que salga el vuelo `i` (solo en la escala y con su hora). */
  faltan: number | null
}

/**
 * ¿Dónde está el viajero? Un vuelo se acaba a su hora de llegada (sin ella, cuando sale el siguiente) o cuando el viajero dice que ha aterrizado (`aterrizados`, cuántos van).
 * `atrasoDelPrimero`: en la vuelta, los minutos de retraso puestos a la salida del primer vuelo (su llegada estimada se corre igual, solo para saber cuándo cambiar de estado).
 */
export function momentoDelViaje(vuelos: readonly HorasDeVuelo[], kind: MitadDelViaje, ahoraMin: number, aterrizados = 0, atrasoDelPrimero = 0): MomentoDelViaje {
  const t = lineaDeTiempo(vuelos, kind)
  let i = 0
  while (i < vuelos.length - 1) {
    const llega = t[i].llegada
    const fin = llega != null ? llega + (i === 0 ? atrasoDelPrimero : 0) : t[i + 1].salida
    if (i < aterrizados || (fin != null && ahoraMin >= fin)) i += 1
    else break
  }
  const sale = t[i]?.salida ?? null
  const enEscala = i > 0 && (sale == null || ahoraMin < sale)
  return { i, enEscala, faltan: enEscala && sale != null ? sale - ahoraMin : null }
}

/** La escala `j` (entre el vuelo j y el j+1) en minutos; negativa si el siguiente sale antes de que llegue el anterior. Null sin las dos horas. */
export function minutosDeEscala(vuelos: readonly HorasDeVuelo[], j: number): number | null {
  const llega = minDeHora(vuelos[j]?.llegada)
  const sale = minDeHora(vuelos[j + 1]?.salida)
  if (llega == null || sale == null) return null
  const m = (sale - llega + 1440) % 1440
  return m > MAX_ESPERA_MIN ? m - 1440 : m
}
