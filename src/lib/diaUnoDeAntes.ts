import type { DayPlan, Stop } from './types'
import { numberedStopsOf } from './stopKind'
import { kmAPie } from './kmAPie'

/**
 * (V113h) Las cuentas de «Tu día 1» que enseña HOY ANTES del viaje (sin pase: «Adelanto · Tu día 1»; con pase: «Tu día 1 está preparado»). Puras y sin consultas: salen del día de la ruta abierta
 * (las mismas paradas y los mismos minutos que la cabecera de DÍAS; los km a pie, la misma cuenta que «Tu primer día», `kmAPie`).
 */

export interface CifrasDeUnDia {
  paradas: number
  /** Km a pie, o km en coche si el día es en coche (`enCoche`). */
  km: number
  enCoche: boolean
  /** Minutos de actividad: la suma de lo que dura cada parada del día (la misma que «de actividad» de DÍAS). */
  minutos: number
}

export function cifrasDeUnDia(dia: DayPlan): CifrasDeUnDia {
  const paradas = numberedStopsOf(dia).filter((s) => !s.saltada)
  const enCoche = Boolean(dia.coche?.activo)
  const km = enCoche ? (dia.coche?.ida?.km ?? 0) + dia.stops.reduce((suma, s) => suma + (s.trayectoCoche?.km ?? 0), 0) + (dia.coche?.vuelta?.km ?? 0) : kmAPie(dia)
  const minutos = dia.stops.reduce((suma, s) => suma + (s.durationMinutes || 0), 0)
  return { paradas: paradas.length, km, enCoche, minutos }
}

/** «7,4» (un decimal, con coma). */
export const kmTexto = (km: number): string => (Math.round(km * 10) / 10).toFixed(1).replace('.', ',')

/** «8 h», «7 h 30», «45 min» (de 5 en 5): lo mismo que «de actividad» de DÍAS. */
export function horasTexto(totalMinutos: number): string {
  const m = Math.round(totalMinutos / 5) * 5
  if (m <= 0) return '0 min'
  if (m < 60) return `${m} min`
  const resto = m % 60
  return resto === 0 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 60)} h ${String(resto).padStart(2, '0')}`
}

/** «1 h 30 min», «30 min», «2 h»: lo que dura una parada. */
export function duracionTexto(minutos: number): string {
  const m = Math.round(minutos)
  if (m <= 0) return ''
  if (m < 60) return `${m} min`
  const resto = m % 60
  return resto === 0 ? `${Math.floor(m / 60)} h` : `${Math.floor(m / 60)} h ${resto} min`
}

/** Las primeras paradas del día con número (sin las saltadas). */
export function primerasParadas(dia: DayPlan | undefined, n: number): Stop[] {
  return dia ? numberedStopsOf(dia).filter((s) => !s.saltada).slice(0, n) : []
}

const MES = new Intl.DateTimeFormat('es', { month: 'short', timeZone: 'UTC' })
const SEMANA = new Intl.DateTimeFormat('es', { weekday: 'short', timeZone: 'UTC' })
const aFecha = (iso: string) => new Date(`${iso}T12:00:00Z`)
const mayus = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const sinPunto = (t: string) => t.replace('.', '')

/** «Lun 21 – vie 25 dic» (o «Lun 29 dic – vie 2 ene» si cambia el mes). */
export function rangoCortoDelViaje(inicioIso: string, finIso: string): string {
  const a = aFecha(inicioIso)
  const b = aFecha(finIso)
  const dia = (d: Date) => d.getUTCDate()
  const sem = (d: Date) => sinPunto(SEMANA.format(d))
  const mes = (d: Date) => sinPunto(MES.format(d))
  const mismoMes = a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()
  return mismoMes ? `${mayus(sem(a))} ${dia(a)} – ${sem(b)} ${dia(b)} ${mes(b)}` : `${mayus(sem(a))} ${dia(a)} ${mes(a)} – ${sem(b)} ${dia(b)} ${mes(b)}`
}

/** «Lun 21» */
export const diaCorto = (iso: string): string => `${mayus(sinPunto(SEMANA.format(aFecha(iso))))} ${aFecha(iso).getUTCDate()}`

/** «A, B y C» (como mucho 3 nombres; si hay más, «A, B y 2 más»). */
export function listaDeNombres(nombres: string[]): string {
  if (nombres.length <= 3) return new Intl.ListFormat('es', { style: 'long', type: 'conjunction' }).format(nombres)
  return `${nombres.slice(0, 2).join(', ')} y ${nombres.length - 2} más`
}
