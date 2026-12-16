import type { Route } from './types'
import { puntoCorto, type ArrivalMode, type ArrivalPoint } from './arrivalReturn'
import { cityCode } from '../components/trazo/cityCode'
import { ciudadSola, duracionDePunto, minutosDeEscala, tramosDe, vueloEntero, ESCALA_JUSTA_MIN } from './vuelosConEscala'

/**
 * EL BILLETE (Tanda 7, de pago): la tarjeta del vuelo (o del tren, el autobús o el barco) del acordeón del día de llegada y del de vuelta de DÍAS. Esta pieza saca los datos, sin React.
 * Solo las horas que pone el viajero: la de Roma (obligatoria, es la que cuenta para el motor) y, si las puso, el punto del otro lado y la otra hora. Ninguna hora la calcula la app.
 */

export interface DatosBillete {
  kind: 'llegada' | 'vuelta'
  mode: Exclude<ArrivalMode, 'coche'>
  /** Arriba, en pequeño: «LLEGADA · VUELO IB3214», «VUELTA · TREN», «LLEGADA · BARCO». */
  encabezado: string
  /** La hora del lado de Roma (la de llegada a Roma en la ida, la de salida de Roma en la vuelta) y su código («FCO», «TERMINI»). */
  horaRoma: string
  codigoRoma: string
  /** El otro lado, solo si el viajero lo puso: la hora (salida de la ida / llegada de la vuelta) y el código del punto («BCN»). Cada uno puede faltar sin el otro. */
  horaOtra: string | null
  codigoOtro: string | null
  /** (V105b) Solo en un avión con escalas: cuántos vuelos son, un punto por escala y los días de más con que se llega. */
  vuelos?: number
  puntos?: PuntoDeEscala[]
  masDias?: number
}

/** Un punto de la línea del billete: «MXP» y «1 h 30»; `justa` = menos de 45 min. */
export interface PuntoDeEscala {
  codigo: string
  texto: string
  justa: boolean
}

/** «Milán (MXP)» → «MXP»; «Milán» → su código de ciudad. */
export const codigoDeEscalaDe = (texto: string): string => codigoDelOtroLado(texto, ciudadSola(texto)) ?? ''

const PALABRA: Record<Exclude<ArrivalMode, 'coche'>, string> = { avion: 'VUELO', tren: 'TREN', bus: 'AUTOBÚS', ferry: 'BARCO' }

/**
 * El código corto de un punto escrito a mano: lo que va entre paréntesis si parece un código («Barcelona-El Prat (BCN)» → «BCN»); si no, el texto tal cual, en mayúsculas.
 */
export function codigoDeUnPunto(texto: string | null | undefined): string | null {
  const limpio = (texto ?? '').replace(/\s+/g, ' ').trim()
  if (!limpio) return null
  const entreParentesis = limpio.match(/\(([A-Za-z0-9]{2,5})\)\s*$/)
  return (entreParentesis ? entreParentesis[1] : limpio).toUpperCase()
}

/**
 * (10S3) El código del lado de fuera del billete: el que lleve el texto escrito entre paréntesis («Barcelona-El Prat (BCN)» → «BCN»); si no lleva, el código de la ciudad de salida del viaje, el mismo de la primera
 * pantalla («BCN», «MAD»). Nunca el texto largo («BARCELONA-EL PRAT»). Sin ciudad de salida (solo en las pruebas), el texto tal cual, como antes.
 */
export function codigoDelOtroLado(texto: string | null | undefined, ciudadDeSalida: string | null | undefined): string | null {
  const limpio = (texto ?? '').replace(/\s+/g, ' ').trim()
  const entreParentesis = limpio.match(/\(([A-Za-z0-9]{2,5})\)\s*$/)
  if (entreParentesis) return entreParentesis[1].toUpperCase()
  const ciudad = (ciudadDeSalida ?? '').trim()
  if (ciudad) return cityCode({ name: ciudad }) || null
  return codigoDeUnPunto(limpio)
}

/** El código del lado de Roma: el IATA del aeropuerto si lo tiene (FCO); si no, la barra del punto (TERMINI, CIVITAVECCHIA). */
export function codigoDeRoma(point: ArrivalPoint | null): string {
  if (!point) return 'ROMA'
  return (point.codigo ?? point.barra ?? puntoCorto(point)).toUpperCase()
}

/** El billete de una mitad, o null (en coche no hay billete; sin la hora de Roma, tampoco: lo que sale entonces es la barra de siempre). */
export function billeteDe(input: {
  route: Pick<Route, 'arrivalFlightTime' | 'departureFlightTime' | 'arrivalCodigo' | 'departureCodigo' | 'arrivalOtroPunto' | 'arrivalOtraHora' | 'departureOtroPunto' | 'departureOtraHora' | 'arrivalCompania' | 'departureCompania' | 'arrivalEscalas' | 'departureEscalas'> & { origin?: string | null; originPlace?: { name: string } | null }
  kind: 'llegada' | 'vuelta'
  mode: ArrivalMode
  point: ArrivalPoint | null
}): DatosBillete | null {
  const { route, kind, mode, point } = input
  if (mode === 'coche') return null
  const llegada = kind === 'llegada'
  const horaRoma = (llegada ? route.arrivalFlightTime : route.departureFlightTime) || null
  if (!horaRoma) return null
  const codigo = ((llegada ? route.arrivalCodigo : route.departureCodigo) ?? '').replace(/\s+/g, '').toUpperCase()
  const otroPunto = llegada ? route.arrivalOtroPunto : route.departureOtroPunto
  const otraHora = (llegada ? route.arrivalOtraHora : route.departureOtraHora) || null
  const base: DatosBillete = {
    kind,
    mode,
    // (V48) Con número: «LLEGADA · VUELO IB3214»; sin número: «LLEGADA · FIUMICINO» (el punto); sin punto, «LLEGADA · VUELO».
    encabezado: `${llegada ? 'LLEGADA' : 'VUELTA'} · ${codigo ? `${PALABRA[mode]} ${codigo}` : point ? puntoCorto(point).toUpperCase() : PALABRA[mode]}`,
    horaRoma,
    codigoRoma: codigoDeRoma(point),
    horaOtra: otraHora,
    // (10S3) Con la hora del otro lado puesta y sin nada escrito, también sale el código de la ciudad de salida: «BCN 08:30».
    codigoOtro: (otroPunto ?? '').trim() || otraHora ? codigoDelOtroLado(otroPunto, route.originPlace?.name ?? route.origin) : null,
  }
  // (V105b; Design «Llegada a Roma» A4) Con escalas (solo avión), el billete es el del VIAJE ENTERO: el lado de fuera es el del primer vuelo de ida (o el del último de vuelta) y cada escala es un punto.
  const tramos = mode === 'avion' ? tramosDe(route, llegada ? 'arrival' : 'departure') : []
  if (tramos.length < 2) return base
  const casa = ciudadDeSalida(route)
  const v = vueloEntero(tramos, llegada ? 'arrival' : 'departure', casa, '')
  const fuera = llegada ? v.desde : v.hasta
  return {
    ...base,
    // El número de vuelo de un solo tramo confundiría: arriba, el punto («LLEGADA · FIUMICINO»).
    encabezado: `${llegada ? 'LLEGADA' : 'VUELTA'} · ${point ? puntoCorto(point).toUpperCase() : PALABRA[mode]}`,
    horaOtra: llegada ? v.salida : v.llegada,
    codigoOtro: fuera ? codigoDelOtroLado(fuera, ciudadSola(fuera) || casa) : null,
    vuelos: v.vuelos.length,
    masDias: v.masDias,
    puntos: v.escalas.map((e, j) => {
      const min = minutosDeEscala(v.vuelos, j)
      return { codigo: codigoDeEscalaDe(v.vuelos[j].a) || e.ciudad.toUpperCase(), texto: min == null ? '' : duracionDePunto(Math.max(min, 0)), justa: min != null && min < ESCALA_JUSTA_MIN }
    }),
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────────────
// (10S5 §5) EL TRAYECTO: «Barcelona → Roma (Fiumicino)» / «Roma (Ciampino) → Barcelona». La ciudad y, entre paréntesis, el aeropuerto o la estación.
// ─────────────────────────────────────────────────────────────────────────────────────────────

const sinAcentos = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/**
 * El lado de fuera, como se lee en el trayecto: la ciudad de salida del viaje y, si el viajero escribió su aeropuerto o estación, entre paréntesis.
 *   '' → «Barcelona»;  «Barcelona (El Prat)» → igual;  «Barcelona-El Prat» → «Barcelona (El Prat)»;  «El Prat» → «Barcelona (El Prat)»;  «Barcelona» → «Barcelona».
 */
export function ladoDeFuera(ciudad: string | null | undefined, otroPunto: string | null | undefined): string {
  const c = (ciudad ?? '').replace(/\s+/g, ' ').trim()
  const t = (otroPunto ?? '').replace(/\s+/g, ' ').trim()
  if (!t) return c
  if (t.includes('(')) return t
  if (!c) return t
  const tn = sinAcentos(t)
  const cn = sinAcentos(c)
  if (tn === cn) return c
  if (tn.startsWith(cn)) {
    const resto = t.slice(c.length).replace(/^[\s\-–—·,/:]+/, '').trim()
    return resto ? `${c} (${resto})` : c
  }
  return `${c} (${t})`
}

/** Roma (o la ciudad del destino) con su aeropuerto o estación entre paréntesis. */
export function ladoDeRoma(ciudad: string | null | undefined, punto: ArrivalPoint | null): string {
  const c = (ciudad ?? '').trim()
  if (!punto) return c
  return c ? `${c} (${puntoCorto(punto)})` : puntoCorto(punto)
}

/** El trayecto de una mitad: la ida va de fuera a Roma, la vuelta de Roma a fuera. */
export function trayectoDeLaMitad(input: { kind: 'llegada' | 'vuelta'; ciudadFuera: string | null | undefined; otroPunto: string | null | undefined; ciudadRoma: string | null | undefined; puntoRoma: ArrivalPoint | null }): string {
  const fuera = ladoDeFuera(input.ciudadFuera, input.otroPunto)
  const roma = ladoDeRoma(input.ciudadRoma, input.puntoRoma)
  return input.kind === 'llegada' ? `${fuera} → ${roma}` : `${roma} → ${fuera}`
}

/** «Jueves 26» (el día de la semana entero y el número, nunca «jue 26»). */
export function diaEntero(dateIso: string | null | undefined): string {
  if (!dateIso) return ''
  const d = new Date(`${dateIso}T12:00:00`)
  if (Number.isNaN(d.getTime())) return ''
  const t = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/** La ciudad de salida del viaje, la de la primera pantalla («Barcelona», sin el país). */
export function ciudadDeSalida(route: { origin?: string | null; originPlace?: { name: string } | null }): string {
  return (route.originPlace?.name ?? route.origin ?? '').split(',')[0].trim()
}
