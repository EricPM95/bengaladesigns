import type { HourlyRain } from './rainForecast'

/**
 * (V94b §4; guía §3.12) LAS HORAS DE MÁS CALOR: con 30 °C o más a mediodía en la previsión (Open-Meteo, la que ya se pide para los avisos del tiempo; nada nuevo), el compañero propone un descanso de 2 h
 * (3 h con niños), centrado en la hora más calurosa, entre las 13:00 y las 18:00. Cuentas puras, sin pantalla.
 */
export const GRADOS_DE_CALOR = 30
export const DESDE_MIN = 13 * 60
export const HASTA_MIN = 18 * 60

export function calorDeHoy(prevision: HourlyRain | null): { grados: number; horaPico: number } | null {
  const t = prevision?.temp
  if (!t) return null
  const de = (horas: number[]) => horas.map((h) => ({ h, v: t[h] })).filter((x): x is { h: number; v: number } => typeof x.v === 'number' && Number.isFinite(x.v))
  const mediodia = de([12, 13, 14])
  if (!mediodia.length) return null
  const grados = Math.round(Math.max(...mediodia.map((x) => x.v)))
  if (grados < GRADOS_DE_CALOR) return null
  const tarde = de([13, 14, 15, 16, 17])
  const pico = (tarde.length ? tarde : mediodia).reduce((a, b) => (b.v > a.v ? b : a))
  return { grados, horaPico: pico.h }
}

/** A qué hora empieza el descanso de `minutos`: centrado en la hora más calurosa, sin salirse de 13:00–18:00, en medias horas. */
export function inicioDelDescanso(horaPico: number, minutos: number): number {
  const centrado = horaPico * 60 - minutos / 2
  const dentro = Math.min(Math.max(centrado, DESDE_MIN), HASTA_MIN - minutos)
  return Math.round(dentro / 30) * 30
}

/** Lo que se cuenta para la comida (lo mismo que el resto de la app al mover un día). */
export const MINUTOS_DE_LA_COMIDA = 75

/** «¿Comemos y descansamos?»: primero se come. Si la comida de hoy cae antes de que acabe el descanso, el descanso empieza al terminar de comer (en cuartos de hora), aunque acabe algo más tarde de las 18:00. */
export function inicioTrasComer(inicio: number, minutos: number, comidaMin: number | null, ahoraMin: number): number {
  if (comidaMin == null || comidaMin < ahoraMin - 60 || comidaMin >= inicio + minutos) return inicio
  return Math.max(inicio, Math.ceil((comidaMin + MINUTOS_DE_LA_COMIDA) / 15) * 15)
}

/** ¿Algo con hora fija (entrada, reserva, Free Tour, excursión) pisa ese rato? */
export function hayAlgoFijoEn(fijas: { inicio: number; minutos: number }[], desde: number, minutos: number): boolean {
  const hasta = desde + minutos
  return fijas.some((f) => f.inicio < hasta && f.inicio + Math.max(f.minutos, 1) > desde)
}

const CLAVE = (viaje: string, fecha: string) => `trazo:calor:${viaje}:${fecha}`
/** La propuesta del calor ya ha salido hoy (manda sobre el descanso de «¿Cómo vais?» en familia: nunca dos descansos propuestos el mismo día). */
export function calorSalioHoy(viaje: string, fecha: string): boolean {
  try {
    return window.localStorage.getItem(CLAVE(viaje, fecha)) === '1'
  } catch {
    return false
  }
}
export function apuntarCalor(viaje: string, fecha: string): void {
  try {
    window.localStorage.setItem(CLAVE(viaje, fecha), '1')
  } catch {
    /* sin almacenamiento */
  }
}
