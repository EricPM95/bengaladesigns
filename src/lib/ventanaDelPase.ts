import type { DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { colocarConPase } from './bookings'
import { trasladoEntre } from './colocarEnSuHora'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { accesoLibreSabido } from './paseEstado'
import { isManualRoute } from './manualPlan'

/**
 * (V103j, Eric) LA VENTANA QUE ENSEÑA EL PASE: lo que se calcula. (V105d: ya no sale sola; sale la franja del día y la ventana solo al tocar «Ver cómo».) Se compara el día tal como ha quedado sin pase con ese MISMO día ordenado como lo haría el pase, sin cambiar nada del viaje.
 * Todos los números salen de la ruta (nunca se inventan); si las dos versiones no llevan los mismos sitios, o la mejora es de menos de 10 minutos, no hay ventana. Sin peticiones.
 */

/** Menos de esto no merece la ventana (minutos de trayecto que se ahorran). */
export const MEJORA_MINIMA_MIN = 10

export interface PuntoDeLaVentana {
  /** El número de la parada con el pase (1…n). */
  numero: number
  lat: number
  lng: number
  /** La hora de la entrada (solo en la parada reservada). */
  hora: string | null
}

export interface DatosDeLaVentana {
  ciudad: string
  destino: string
  enCoche: boolean
  /** El día como ha quedado: en el orden en que se visita (cada punto lleva el número que tendría con el pase). */
  sin: PuntoDeLaVentana[]
  /** El mismo día ordenado con el pase. */
  con: PuntoDeLaVentana[]
  /** Las paradas de `sin` (por su posición) a las que se llega volviendo atrás. */
  vueltas: number[]
  km: number
  /** De la primera parada al final de la última, en minutos. */
  duracionMin: number
  gananciaMin: number
  gananciaKm: number
}

/** (V105d) Lo que se guarda de la franja «Puedes ahorrarte … este día», una por viaje. `quitado` = el viajero la cerró con la cruz. */
export interface AvisoDelPase {
  reservaId: string
  dayId: string
  /** El orden del día para el que valen los números (ver `ordenDelDia`): si el día cambia, la franja se esconde. */
  orden: string
  datos: DatosDeLaVentana
  quitado?: boolean
}

/** La reserva, su hora y los sitios del día en su orden: de eso salen los números. */
export const ordenDelDia = (day: DayPlan, reservation: Pick<Reservation, 'id' | 'time'>): string => `${reservation.id}@${reservation.time}:${deDia(day).map((s) => s.name).join('|')}`

/** «40 min» o «1 h 05». */
export const minutosDeGanancia = (min: number): string => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const deDia = (day: DayPlan): Stop[] => day.stops.filter((s) => !s.isNightExperience && !s.isNightView && !s.isArrival && !s.descanso && hasRealCoordinates(s.coordinates))

/** Los kilómetros y los minutos de trayecto de un día: en coche, las mismas cuentas que la cabecera de DÍAS; a pie, en línea recta con un rodeo. */
function trayectos(route: Route, day: DayPlan, stops: Stop[]): { km: number; min: number } {
  if (day.coche?.activo) {
    const tramos = stops.map((s) => (s.trayectoCoche?.modo === 'car' ? s.trayectoCoche : null))
    return {
      km: (day.coche.ida?.km ?? 0) + tramos.reduce((n, t) => n + (t?.km ?? 0), 0) + (day.coche.vuelta?.km ?? 0),
      min: (day.coche.ida?.minutos ?? 0) + tramos.reduce((n, t) => n + (t?.minutos ?? 0), 0) + (day.coche.vuelta?.minutos ?? 0),
    }
  }
  const traslado = trasladoEntre(route, day)
  let km = 0
  let min = 0
  for (let i = 1; i < stops.length; i++) {
    km += (haversineMeters(stops[i - 1].coordinates, stops[i].coordinates) * 1.3) / 1000
    min += traslado(stops[i - 1], stops[i])
  }
  return { km, min }
}

/** A qué paradas se llega volviendo a una zona por la que ya se había pasado (lejos de la anterior y a menos de la mitad de una de antes). */
function vueltasAtras(route: Route, day: DayPlan, stops: Stop[]): number[] {
  const traslado = trasladoEntre(route, day)
  const lejos = day.coche?.activo ? 20 : 10
  return stops.map((_, i) => i).filter((i) => {
    if (i < 2) return false
    const tramo = traslado(stops[i - 1], stops[i])
    return tramo >= lejos && stops.slice(0, i - 1).some((antes) => traslado(antes, stops[i]) < tramo / 2)
  })
}

/**
 * Los datos de la ventana: `antes` es el viaje sin la reserva y `despues`, con ella puesta como sin pase. null = no hay ventana que enseñar.
 */
export function compararConElPase(antes: Route, despues: Route, reservation: Reservation): DatosDeLaVentana | null {
  const dia = despues.days.find((d) => d.stops.some((s) => s.reservedId === reservation.id))
  if (!dia) return null
  const conPase = colocarConPase(antes, reservation).days.find((d) => d.id === dia.id)
  if (!conPase) return null
  const sin = deDia(dia)
  const con = deDia(conPase)
  // Solo se comparan los mismos sitios: si el pase además quitara alguno (lo que ya cubre el Free Tour), los números no serían comparables.
  const clave = (s: Stop) => s.name
  if (sin.length < 3 || [...sin.map(clave)].sort().join('|') !== [...con.map(clave)].sort().join('|')) return null
  const a = trayectos(despues, dia, sin)
  const b = trayectos(despues, conPase, con)
  const gananciaMin = Math.round(a.min - b.min)
  if (gananciaMin < MEJORA_MINIMA_MIN) return null

  const libres = con.map((s, i) => ({ nombre: clave(s), numero: i + 1, usada: false }))
  const numeroDe = (s: Stop) => {
    const hueco = libres.find((x) => !x.usada && x.nombre === clave(s))!
    hueco.usada = true
    return hueco.numero
  }
  const punto = (s: Stop, numero: number): PuntoDeLaVentana => ({ numero, lat: s.coordinates.lat, lng: s.coordinates.lng, hora: s.reservedId === reservation.id ? reservation.time : null })
  const horas = sin.map((s) => ({ t: enMin(s.time), d: s.durationMinutes || 0 })).filter((x): x is { t: number; d: number } => x.t != null)
  return {
    ciudad: (dia.city || despues.destination).split(',')[0],
    destino: despues.destination,
    enCoche: Boolean(dia.coche?.activo),
    sin: sin.map((s) => punto(s, numeroDe(s))),
    con: con.map((s, i) => punto(s, i + 1)),
    vueltas: vueltasAtras(despues, dia, sin),
    km: a.km,
    duracionMin: horas.length > 0 ? Math.max(...horas.map((x) => x.t + x.d)) - Math.min(...horas.map((x) => x.t)) : 0,
    gananciaMin,
    gananciaKm: Math.max(0, a.km - b.km),
  }
}

/** ¿Toca la franja? Sin pase ya lo sabe quien llama; aquí: con el cobro encendido, ruta nuestra y una entrada que mueve algo. (Lo de «una vez por viaje» lo mira el almacén.) */
export function ventanaParaLaReserva(antes: Route, despues: Route, reservation: Reservation): DatosDeLaVentana | null {
  if (reservation.kind !== 'entrada' || reservation.noMueve || isManualRoute(despues) || accesoLibreSabido()) return null
  if (huellaDeLaRuta(antes) === huellaDeLaRuta(despues)) return null
  return compararConElPase(antes, despues, reservation)
}

/** Qué sitio va qué día, en qué puesto y a qué hora. */
export const huellaDeLaRuta = (route: Route): string => route.days.map((d) => `${d.dayNumber}:${d.stops.map((s) => `${s.name}@${s.time}`).join(',')}`).join('|')
