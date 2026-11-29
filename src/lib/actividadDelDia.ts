/**
 * (V87, puntos 2, 3 y 4; Eric 29-nov) UNA RESERVA QUE CAE EN EL DÍA: LA CENA SE APARTA, LA COMIDA INCLUIDA QUITA LA DE LA APP Y UNA ACTIVIDAD A SU HORA ES UNA PARADA MÁS. Funciones puras (sin React ni red), iguales
 * para todos los destinos. Sale todo de la ruta y de las reservas guardadas (la regla «HOY y RESERVAS, los mismos datos»): no se guarda nada nuevo.
 *
 *  · (2) Si una reserva suelta («Otra», ferry, tren, autobús) cae DURANTE la cena, la cena pasa DETRÁS de cuando acaba la reserva (1 hora si no tiene hora de fin). «Otra» a las 19:20 sin hora de fin y cena a las 20:00 →
 *    la cena pasa a las 20:20; con «Hasta las 19:50», la cena se queda a las 20:00. Lo demás del día no se mueve solo.
 *  · (4) Si la salida o actividad INCLUYE la comida o la cena (`shared/comidaIncluida.js`: su ficha, el archivo o el nombre), ese día no sale la comida (o la cena) de la app, ni en DÍAS ni en HOY; la otra sí.
 *  · (4) Una actividad con la cena incluida ocupa el resto del día (también sin hora de fin): desde ahí, nada más; las paradas que ya no caben (la última acaba con tiempo para llegar, lo que se tarda más 15 min) pasan
 *    al mejor día donde quepan (`acomodarElDiaALaActividad`, con [Deshacer]).
 */
import type { DayPlan, Route, Stop } from './types'
import { dayOfReservation, type Reservation } from './bookings'
import { esReservaExtra } from './reservasExtra'
import { comidaIncluida, tipoDeSalida } from '../../shared/comidaIncluida.js'

export { comidaIncluida, tipoDeSalida }

const minDe = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm ?? ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** Cuánto dura una cena si no se sabe (lo mismo que pinta la línea del día: 90 min). */
export const DURACION_DE_LA_CENA_MIN = 90
/** Lo que dura una reserva suelta sin hora de fin. */
export const DURACION_SIN_FIN_MIN = 60
/** Cuánto antes de la hora de la actividad hay que estar en su punto de encuentro (Eric, V87 §4). */
export const MARGEN_AL_PUNTO_MIN = 15
/** Lo que se tarda en llegar al punto de encuentro de una actividad si no se saben las coordenadas de los dos sitios. */
export const TRAYECTO_SIN_DATOS_MIN = 20

/** Lo que la app sabe de una reserva suelta de un día (una «Otra», un ferry, un tren, un autobús). */
export interface ReservaDelDia {
  reserva: Reservation
  inicio: number
  /** Cuando acaba: su hora de fin, o una hora después si no la tiene. */
  fin: number
  /** ¿Tiene hora de fin puesta? */
  conFin: boolean
  incluida: { comida: boolean; cena: boolean; origen: 'ficha' | 'archivo' | 'nombre' | null }
}

/** Qué incluye la reserva: su ficha del operador (`incluye` de la excursión o de la reserva), el archivo que subió el viajero (`textoDelArchivo`) y su nombre. */
export function comidaIncluidaDeLaReserva(reserva: Reservation): ReservaDelDia['incluida'] {
  const r = reserva as Reservation & { incluye?: string[] | string | null; textoDelArchivo?: string | null }
  return comidaIncluida({ incluye: r.incluye ?? r.excursionData?.incluye ?? null, texto: r.textoDelArchivo ?? null, nombre: reserva.name, hora: reserva.time })
}

/** Las reservas sueltas de ese día con hora, por hora. Una unida a una excursión no cuenta (la excursión ya es el día). */
export function reservasDelDia(route: Route, reservations: readonly Reservation[], day: DayPlan): ReservaDelDia[] {
  const out: ReservaDelDia[] = []
  for (const reserva of reservations) {
    if (!esReservaExtra(reserva) || reserva.unidaA || reserva.unidaALlegada || reserva.revisarHoras) continue
    if (dayOfReservation(route, reserva)?.id !== day.id) continue
    const inicio = minDe(reserva.time)
    if (inicio == null) continue
    const fin = minDe(reserva.returnTime)
    const conFin = fin != null && fin > inicio
    out.push({ reserva, inicio, fin: conFin ? (fin as number) : inicio + DURACION_SIN_FIN_MIN, conFin, incluida: comidaIncluidaDeLaReserva(reserva) })
  }
  return out.sort((a, b) => a.inicio - b.inicio)
}

/**
 * (2) La hora a la que queda la cena tras las reservas que caen durante ella. `cenaInicio` = su hora de ahora (minutos); `duracion` = lo que dura. Devuelve la misma hora si ninguna reserva la pisa.
 * «Durante la cena» = la reserva empieza antes de que acabe la cena y acaba después de que empiece. Se repite por si la cena movida pisa otra reserva.
 */
export function horaDeLaCenaTrasLasReservas(cenaInicio: number, reservas: readonly Pick<ReservaDelDia, 'inicio' | 'fin'>[], duracion = DURACION_DE_LA_CENA_MIN): number {
  let inicio = cenaInicio
  for (let vuelta = 0; vuelta < reservas.length + 1; vuelta++) {
    const pisa = reservas.filter((r) => r.inicio < inicio + duracion && r.fin > inicio).sort((a, b) => b.fin - a.fin)[0]
    if (!pisa) break
    inicio = pisa.fin
  }
  return inicio
}

/**
 * El día tal como se ENSEÑA (DÍAS y HOY lo usan en vez del día guardado): la cena pasa detrás de las reservas que caen durante ella y la comida o la cena que ya incluye una reserva sale del día.
 * No toca nada más. Si no hay nada que cambiar devuelve el mismo `day` (misma referencia).
 */
export function diaConLasReservas(route: Route | null | undefined, reservations: readonly Reservation[], day: DayPlan): DayPlan {
  if (!route || reservations.length === 0 || day.meals.length === 0) return day
  const del = reservasDelDia(route, reservations, day)
  if (del.length === 0) return day
  let cambio = false
  const incluidas: { comida?: boolean; cena?: boolean } = {}
  const meals = day.meals.flatMap((meal) => {
    if (meal.mealTime === 'lunch' && del.some((r) => r.incluida.comida && r.inicio < 16 * 60)) { cambio = true; incluidas.comida = true; return [] }
    if (meal.mealTime === 'dinner') {
      if (del.some((r) => r.incluida.cena)) { cambio = true; incluidas.cena = true; return [] }
      const inicio = minDe(meal.time)
      if (inicio == null) return [meal]
      const nueva = horaDeLaCenaTrasLasReservas(inicio, del)
      if (nueva === inicio) return [meal]
      cambio = true
      return [{ ...meal, time: aHora(nueva) }]
    }
    return [meal]
  })
  return cambio ? { ...day, meals, ...(incluidas.comida || incluidas.cena ? { comidasIncluidas: incluidas } : {}) } : day
}

/** ¿La comida de la app (`lunch`) o la cena (`dinner`) de ese día la cubre una reserva? (Para «Comer cerca de ti» y los avisos.) */
export function comidaCubiertaPorUnaReserva(route: Route | null | undefined, reservations: readonly Reservation[], day: DayPlan, mealTime: 'lunch' | 'dinner'): boolean {
  if (!route) return false
  const del = reservasDelDia(route, reservations, day)
  return mealTime === 'lunch' ? del.some((r) => r.incluida.comida && r.inicio < 16 * 60) : del.some((r) => r.incluida.cena)
}

/**
 * (4) Las paradas de un día que ya no caben por una actividad a su hora. Una actividad pisa lo que va desde que hay que salir hacia ella (su hora − 15 min − lo que se tarda en llegar) hasta que acaba; con la
 * cena incluida, o sin hora de fin, ocupa el RESTO del día: desde ahí, nada más. Solo cuentan las paradas de verdad (no las de «de camino» ni las nocturnas ya fijadas a su hora).
 * Devuelve las paradas que sobran, en su orden; vacío si todo cabe.
 */
export function paradasQueNoCaben(day: DayPlan, actividad: ReservaDelDia): Stop[] {
  // (Con la cena incluida, la actividad ocupa el resto del día: desde ahí, nada más —también sin hora de fin—. Sin cena incluida acaba cuando dice su hora de fin, o una hora después.)
  const ocupaElResto = actividad.incluida.cena
  // La última parada de antes tiene que acabar con tiempo para llegar al punto de encuentro: lo que se tarda (sin saber dónde está, `TRAYECTO_SIN_DATOS_MIN`) más el margen.
  const limite = actividad.inicio - MARGEN_AL_PUNTO_MIN - TRAYECTO_SIN_DATOS_MIN
  return day.stops.filter((stop) => {
    if (stop.passThrough || stop.isBreak || stop.saltada || stop.isArrival || stop.checkedInAt || stop.reservedId || stop.reservationTime) return false
    const ini = minDe(stop.time)
    if (ini == null) return false
    if (ini < actividad.inicio) return ini + Math.max(stop.durationMinutes || 30, 1) > limite
    return ocupaElResto || ini < actividad.fin
  })
}

/** ¿Es esta actividad de las que mandan en el día (una «Otra» con hora que no es un trayecto)? Un ferry, tren o autobús no recoloca el día: lo suyo es avisar (V76). */
export const esActividad = (reserva: Reservation): boolean => reserva.kind === 'otra'
