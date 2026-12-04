import { useEffect, useState } from 'react'
import { fetchHourlyRain, type HourlyRain } from '../lib/rainForecast'
import type { Coordinates } from '../lib/types'

/**
 * (V63 §7) La previsión por horas del día de hoy (lluvia y nubes), para no invitar a ver el atardecer con el cielo cubierto.
 * Se pide a NUESTRO servidor (/api/tiempo/horas) UNA vez por lugar y día (se guarda 3 h en memoria; el servidor, otro tanto); baja unos 24 números por serie (< 2 KB). Nada en bucle, nada en segundo plano.
 */
/** En desarrollo, `window.__hoy1Tiempo = { temp: [...24], probability: [...], precipitation: [...], cloud: [...], gust: [...] }` pone una previsión de mentira (evento `hoy1-tiempo` al cambiarla). */
function previsionDeMentira(): HourlyRain | null {
  if (!import.meta.env.DEV) return null
  const d = (window as unknown as { __hoy1Tiempo?: Partial<HourlyRain> }).__hoy1Tiempo
  if (!d) return null
  const v = (a?: number[]) => Array.from({ length: 24 }, (_, i) => a?.[i] ?? 0)
  return { probability: v(d.probability), precipitation: v(d.precipitation), cloud: v(d.cloud), gust: v(d.gust), temp: d.temp }
}

export function usePrevisionDeHoy(at: Coordinates | null | undefined, dateIso: string, activa: boolean): HourlyRain | null {
  const [prevision, setPrevision] = useState<HourlyRain | null>(null)
  const lat = at?.lat
  const lng = at?.lng
  useEffect(() => {
    if (!activa || lat == null || lng == null) return
    let cancelado = false
    fetchHourlyRain({ lat, lng }, dateIso).then((r) => { if (!cancelado) setPrevision(r) })
    return () => { cancelado = true }
  }, [activa, lat, lng, dateIso])
  // La de mentira se guarda en el estado (no se crea en cada pintado).
  const [deMentira, setDeMentira] = useState<HourlyRain | null>(previsionDeMentira)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const cambia = () => setDeMentira(previsionDeMentira())
    window.addEventListener('hoy1-tiempo', cambia)
    return () => window.removeEventListener('hoy1-tiempo', cambia)
  }, [])
  return (activa ? deMentira : null) ?? prevision
}
