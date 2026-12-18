import type { ArrivalInfo } from './arrivalReturn'
import type { Coordinates, Route } from './types'
import { hasRealCoordinates, haversineMeters, estimateWalkMinutes } from './distanceMock'
import type { ReservaExtra } from './reservasExtra'
import type { ConnectorInfo } from './mockDayDetail'

/**
 * (V106c, punto 4) EL SITIO ESCRITO DE UNA RESERVA SUELTA (tren, autobús, ferry u «otra») Y EL TRAYECTO DE ANTES Y DE DESPUÉS.
 * Antes y después de una de estas reservas, DÍAS solo enseña «+ Añadir» (sin minutos ni km: lo medido saltándose la reserva engañaba). Excepción: si el sitio escrito coincide con uno de NUESTROS datos
 * (los puntos de llegada y salida del destino —«Ciampino», «Fiumicino», «Termini»…— y las paradas de la ruta), se toma su punto y se calcula el trayecto. «Aeropuerto» a secas (hay dos) no coincide con nada.
 * SIN IA ni geocodificación de pago: solo nuestra lista. Pura (sin React ni peticiones).
 */

export interface PuntoConocido {
  nombre: string
  coordenadas: Coordinates
  /** Las formas normalizadas con las que se reconoce (nombre completo, nombre corto, código). */
  alias: string[]
}

/** Minúsculas, sin acentos ni signos. */
const limpio = (texto: string): string =>
  texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Palabras que no distinguen un sitio («aeropuerto de», «estación de», «puerto de»): se quitan de delante. «Aeropuerto» a secas se queda vacío y no coincide con nada. */
const GENERICAS = /^(aeropuerto internacional de |aeropuerto internacional |aeropuerto de |aeropuerto |airport |estacion de autobuses de |estacion de autobuses |estacion de tren de |estacion de |estacion |stazione di |stazione |puerto de |puerto |porto di |porto )/

export function normalizarSitio(texto: string | null | undefined): string {
  let t = limpio(String(texto ?? ''))
  for (let i = 0; i < 2; i++) t = t.replace(GENERICAS, '')
  return t.trim()
}

/** Las formas con las que se reconoce un nombre: completo, y sin la primera palabra si es la ciudad («Roma Termini» = «Termini»). */
function formas(nombre: string, ciudad: string): string[] {
  const n = normalizarSitio(nombre)
  if (!n) return []
  const c = limpio(ciudad)
  const sinCiudad = c && n.startsWith(`${c} `) ? n.slice(c.length + 1) : null
  return sinCiudad ? [n, sinCiudad] : [n]
}

/** Nuestra lista de sitios: los puntos de llegada y salida de cada medio del destino (con sus coordenadas) y las paradas de la ruta con coordenadas reales. */
export function puntosConocidos(route: Route, info: ArrivalInfo | null): PuntoConocido[] {
  const ciudad = route.destination ?? ''
  const lista: PuntoConocido[] = []
  for (const medio of Object.values(info?.medios ?? {})) {
    for (const p of medio?.puntos ?? []) {
      if (!p.coordenadas || !hasRealCoordinates(p.coordenadas)) continue
      const alias = [...formas(p.nombre, ciudad), ...(p.corto ? formas(p.corto, ciudad) : []), ...(p.codigo ? [limpio(p.codigo)] : [])]
      lista.push({ nombre: p.nombre, coordenadas: p.coordenadas, alias })
    }
  }
  for (const dia of route.days) {
    for (const s of dia.stops) {
      if (!hasRealCoordinates(s.coordinates) || s.isBreak || s.isFreeTime) continue
      lista.push({ nombre: s.name, coordenadas: s.coordinates, alias: formas(s.name, ciudad) })
    }
  }
  return lista
}

/** Dos puntos a menos de esto (300 m) son «el mismo sitio» (la estación de tren y la de autobuses de Tiburtina). */
const MISMO_SITIO_M = 300

/** El punto de nuestra lista que coincide con el texto escrito; null si no coincide con ninguno o si coincide con dos que están lejos entre sí («Aeropuerto» a secas, un nombre repetido). */
export function puntoDeNuestraLista(texto: string | null | undefined, puntos: readonly PuntoConocido[]): Coordinates | null {
  const buscado = normalizarSitio(texto)
  if (!buscado || buscado.length < 3) return null
  const coincide = puntos.filter((p) => p.alias.includes(buscado))
  if (coincide.length === 0) return null
  const primero = coincide[0].coordenadas
  return coincide.every((p) => haversineMeters(primero, p.coordenadas) <= MISMO_SITIO_M) ? primero : null
}

/** Lo escrito en la reserva: de dónde sale y a dónde llega. En «otra», el lugar (es el mismo sitio de antes y de después). */
export function extremosEscritos(r: Pick<ReservaExtra, 'kind' | 'origen' | 'destinoDeViaje' | 'lugar'>): { salida: string | null; llegada: string | null } {
  if (r.kind === 'otra') return { salida: r.lugar ?? null, llegada: r.lugar ?? null }
  return { salida: r.origen ?? null, llegada: r.destinoDeViaje ?? null }
}

/** Un trayecto a pie medido en línea recta con un rodeo (lo de siempre): solo se usa si Mapbox no contesta. Nunca un número inventado: sale de dos puntos reales. */
export function trayectoEnLineaRecta(desde: Coordinates, hasta: Coordinates): ConnectorInfo {
  const metros = Math.round(haversineMeters(desde, hasta) * 1.3)
  const min = Math.max(1, estimateWalkMinutes(metros))
  const distancia = metros >= 1000 ? `${(metros / 1000).toFixed(1)} km` : `${metros} m`
  return {
    hasRealDisplacement: true,
    label: `${min} min a pie · ${distancia}`,
    modeOptions: [{ mode: 'walking', durationLabel: `${min} min`, distanceLabel: distancia, minutes: min }],
    meters: metros,
    walkMinutes: min,
  }
}

/** (V108b, Eric) Más lejos que esto (línea recta) el trayecto de antes y de después de una reserva suelta se enseña EN TRANSPORTE, no andando. */
export const TRAYECTO_MAXIMO_A_PIE_M = 3000
/**
 * (V108b, Eric) Un trayecto de más de 3 km: se enseña en transporte, con el mismo aspecto que los demás («🚌 Transporte público · ~55 min» + [Rutas] + «+ Añadir»), sin la opción de andar.
 * Si hay una línea nuestra que une los dos sitios (`findTransitOption`: metro, tranvía, bus de verdad), se enseña esa con su tiempo. Si no, un tiempo ESTIMADO y marcado con «~»
 * (línea recta ×1,3 a 24 km/h de media más 10 min de espera: nunca se pasa por exacto). Pura (la línea la pone quien llama).
 */
export function trayectoEnTransporte(desde: Coordinates, hasta: Coordinates, linea: { line: string; kind: 'metro' | 'tranvia' | 'bus'; minutes: number } | null): ConnectorInfo {
  const recta = haversineMeters(desde, hasta)
  const estimados = Math.round((recta * 1.3) / 400) + 10
  const opcion = linea
    ? { mode: 'transit' as const, durationLabel: `${Math.round(linea.minutes)} min`, distanceLabel: '', minutes: Math.round(linea.minutes), line: linea.line, kind: linea.kind === 'tranvia' ? ('tram' as const) : linea.kind, lineas: [] as string[] }
    : { mode: 'transit' as const, durationLabel: `~${estimados} min`, distanceLabel: '', minutes: estimados, estimated: true, line: 'Transporte público', kind: 'bus' as const, lineas: [] as string[] }
  return { hasRealDisplacement: true, label: `${opcion.durationLabel} en transporte`, modeOptions: [opcion] }
}
