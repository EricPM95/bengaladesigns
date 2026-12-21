import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Route } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { getTodayTripStatus } from '../../../lib/todayMode'
import { addDaysToIso, formatFechaListaEs, todayIso } from '../../../lib/dateRange'
import { lluviaDePruebaActiva } from '../../../lib/lluviaDePrueba'
import { fetchDailyWeather, RAIN_PROBABILITY_THRESHOLD, type DiaDeTiempo } from '../../../lib/rainForecast'
import { hasRealCoordinates } from '../../../lib/distanceMock'
import { mesDelViaje } from '../../../lib/resumenViaje'
import { diaCorto } from '../../../lib/nombreDeDia'
import { Icono } from '../../ui/Icono'
import { BOTON_CLARO } from '../../ui/botonesOro'

/** Cuándo sale la previsión del tiempo: faltando este número de días (o menos). */
const DIAS_DE_PREVISION = 5

/** Los días que faltan para el viaje (de la fecha de hoy a la del primer día); nunca negativo. */
export function diasHastaElViaje(startIso: string, hoyIso: string): number {
  const dia = 24 * 60 * 60 * 1000
  return Math.max(0, Math.round((new Date(`${startIso}T00:00:00`).getTime() - new Date(`${hoyIso}T00:00:00`).getTime()) / dia))
}

/** La previsión de cada día del viaje, desde 5 días antes de que empiece, si la hay. Antes de eso (o sin datos), nada. */
function usePrevisionDelViaje(route: Route, dias: number | null, startIso: string | null, forzar: boolean): DiaDeTiempo[] | null {
  const [prevision, setPrevision] = useState<DiaDeTiempo[] | null>(null)
  const punto = useMemo(() => route.days.flatMap((day) => day.stops).find((stop) => hasRealCoordinates(stop.coordinates))?.coordinates ?? null, [route])
  // (Con la «lluvia de prueba» del panel de pruebas sale en cualquier momento del viaje: solo en local y vistas previas.)
  const toca = startIso !== null && punto !== null && (forzar || (dias !== null && dias <= DIAS_DE_PREVISION))
  const fin = startIso ? addDaysToIso(startIso, Math.max(0, route.days.filter((day) => !day.isReturnLeg).length - 1)) : null
  useEffect(() => {
    if (!toca || !startIso || !fin || !punto) return
    let vivo = true
    void fetchDailyWeather(punto, startIso, fin).then((datos) => vivo && setPrevision(datos))
    return () => {
      vivo = false
    }
  }, [toca, startIso, fin, punto])
  return toca && prevision && prevision.length > 0 ? prevision : null
}

/**
 * LA TARJETA DE ARRIBA DE RESERVAS (Tanda 6z6, decidido por Eric el 10-oct-2026; gratis y de pago). Sustituye a la cuenta atrás que estaba en HOY. Una tarjeta oscura que cambia con el momento del viaje:
 *  - antes, con fechas: «Tu viaje a Roma empieza en» y «12 días»; sin fechas: «Tu viaje a Roma · octubre» y [Pon tus fechas];
 *  - durante: «Estás en Roma · lun 13 · 2 de 4» (con fechas el día se llama por su fecha, nunca «Día n»);
 *  - después: no sale.
 * SOLO lleva la cuenta atrás (Tanda 6z6b): lo que falta por reservar NO va aquí, vive en la tarjeta clara de debajo (`ResumenViaje.tsx`). La previsión del tiempo (desde 5 días antes) va dentro, en pequeño.
 */
export function TarjetaCuentaAtras({ route, onPonFechas }: { route: Route; onPonFechas: () => void }) {
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  const hoyIso = simulada ?? todayIso()
  const dias = estado?.phase === 'before' ? diasHastaElViaje(estado.startIso, hoyIso) : null
  const forzar = lluviaDePruebaActiva()
  const prevision = usePrevisionDelViaje(route, dias, estado?.phase === 'before' ? estado.startIso : forzar ? route.answers.dateRange?.start ?? null : null, forzar)
  if (estado?.phase === 'after') return null

  const mes = mesDelViaje(route)
  const total = route.days.filter((day) => !day.isReturnLeg).length

  return (
    <TarjetaDeCuentaAtras>
      {estado?.phase === 'during' ? (
        <>
          <span className="relative" style={{ font: "400 32px/1.05 'Instrument Serif',serif" }}>
            Estás en <em style={{ color: '#B58A2E' }}>{estado.context.day.city || route.destination}</em>
          </span>
          <span className="relative" style={{ font: "500 13px 'Geist Mono',monospace", color: '#6F6A60' }}>
            {/* (V58 §2) «Domingo 18 · día 2 de 3»: el día del viaje en el que estás y cuántos días tiene (sin contar el de la vuelta a casa). */}
            {diaCorto(route, estado.context.day.dayNumber)} · día {Math.min(estado.context.day.dayNumber, total)} de {total}
          </span>
        </>
      ) : estado?.phase === 'before' && dias !== null ? (
        <>
          <span className="relative" style={{ font: "400 24px/1.1 'Instrument Serif',serif", color: '#2A2418' }}>
            Tu viaje a {route.destination} empieza en
          </span>
          <span className="relative flex items-baseline gap-2.5">
            <span style={{ font: "400 84px/.95 'Instrument Serif',serif", color: '#1C1A14' }}>{dias}</span>
            <em style={{ font: "italic 400 38px/1 'Instrument Serif',serif", color: '#B58A2E' }}>{dias === 1 ? 'día' : 'días'}</em>
          </span>
        </>
      ) : (
        <>
          <span className="relative" style={{ font: "400 30px/1.05 'Instrument Serif',serif" }}>
            Tu viaje a <em style={{ color: '#B58A2E' }}>{route.destination}</em>
            {mes ? ` · ${mes}` : ''}
          </span>
          <button type="button" onClick={onPonFechas} className="relative mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold" style={BOTON_CLARO}>
            <Icono nombre="dias" size={17} />
            Pon tus fechas
          </button>
        </>
      )}
      {prevision && (
        <div className="relative mt-3 flex flex-col gap-1.5 pt-3" data-prevision="1" style={{ borderTop: '1px solid rgba(181,138,46,.35)' }}>
          <span style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.2em', color: '#8E6820', textTransform: 'uppercase' }}>
            El tiempo en {route.destination}
          </span>
          {prevision.map((dia) => (
            <div key={dia.dateIso} className="flex items-center gap-2.5 text-[15px]" style={{ color: '#2A2418' }}>
              <span className="w-[132px] flex-none">{formatFechaListaEs(dia.dateIso)}</span>
              <span style={{ color: '#8E6820' }}>
                <Icono nombre={(dia.lluvia ?? 0) >= RAIN_PROBABILITY_THRESHOLD ? 'lluvia' : 'hoy'} size={16} />
              </span>
              <span className="flex-1" style={{ font: "500 14px 'Geist Mono',monospace" }}>
                {dia.maxima !== null ? `${Math.round(dia.maxima)}°` : '–'} / {dia.minima !== null ? `${Math.round(dia.minima)}°` : '–'}
              </span>
              {dia.lluvia !== null && dia.lluvia >= RAIN_PROBABILITY_THRESHOLD && <span style={{ color: '#2F6DB5', fontWeight: 700 }}>lluvia {Math.round(dia.lluvia)} %</span>}
            </div>
          ))}
        </div>
      )}
    </TarjetaDeCuentaAtras>
  )
}

/** (V111b, Design F) La cuenta atrás pasa a BLANCO Y ORO: la tarjeta blanca con un resplandor dorado arriba a la derecha (antes, la tarjeta oscura de HOY). Es una pieza propia de RESERVAS. */
function TarjetaDeCuentaAtras({ children }: { children: ReactNode }) {
  return (
    <div data-tarjeta-cuenta-atras className="relative flex flex-col gap-2 overflow-hidden rounded-[28px] px-[22px] py-5" style={{ background: 'radial-gradient(circle at 92% 12%, #F6DFA0 0%, rgba(246,223,160,.35) 38%, transparent 62%), linear-gradient(160deg,#FFFFFF,#FFF9EA)', border: '1px solid var(--tarjeta-borde)', boxShadow: 'var(--tarjeta-sombra)', color: '#1C2230' }}>
      {children}
    </div>
  )
}
