import type { HourlyRain } from '../../../../lib/rainForecast'

/**
 * (V94b §1; Design «HOY Tres Piezas», T1) La pastilla discreta debajo de «Parada 2 de 4»: «11:45 · ☀ 24 °C». El icono sigue el tiempo de ESTA hora (la previsión de Open-Meteo que ya usan los avisos del tiempo).
 * Sin dato, solo la hora. La pastilla está desde el principio, así que cuando llega la temperatura no empuja nada.
 */
export type CieloDeAhora = 'sol' | 'luna' | 'nubes' | 'lluvia'

export function tiempoDeAhora(prevision: HourlyRain | null, ahoraMin: number): { grados: number; cielo: CieloDeAhora } | null {
  const h = Math.min(23, Math.max(0, Math.floor(ahoraMin / 60)))
  const t = prevision?.temp?.[h]
  if (!prevision || typeof t !== 'number' || !Number.isFinite(t)) return null
  const llueve = (prevision.probability[h] ?? 0) >= 50 || (prevision.precipitation[h] ?? 0) >= 0.5
  const cielo: CieloDeAhora = llueve ? 'lluvia' : (prevision.cloud?.[h] ?? 0) >= 60 ? 'nubes' : h < 7 || h >= 21 ? 'luna' : 'sol'
  return { grados: Math.round(t), cielo }
}

const ICONO: Record<CieloDeAhora, string> = {
  sol: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19',
  luna: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  nubes: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.5 1A3.5 3.5 0 0 1 16 18z',
  lluvia: 'M7 14a4 4 0 0 1 0-8 5 5 0 0 1 9.5 1A3.5 3.5 0 0 1 16 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3',
}
const TONO: Record<CieloDeAhora | 'sin', { fondo: string; borde: string; color: string }> = {
  sol: { fondo: '#FBF0CF', borde: 'rgba(181,138,46,.45)', color: '#6E5018' },
  luna: { fondo: '#E7E8F1', borde: 'rgba(60,66,100,.25)', color: '#2E3558' },
  nubes: { fondo: '#E8EBEF', borde: 'rgba(80,96,116,.25)', color: '#3E4A5A' },
  lluvia: { fondo: '#DEE8F4', borde: 'rgba(60,96,140,.3)', color: '#26456B' },
  sin: { fondo: '#FFFDF8', borde: 'rgba(28,34,48,.12)', color: 'rgba(28,34,48,.7)' },
}

export function PastillaDeHora({ ahoraMin, prevision }: { ahoraMin: number; prevision: HourlyRain | null }) {
  const t = tiempoDeAhora(prevision, ahoraMin)
  const tono = TONO[t?.cielo ?? 'sin']
  const hora = `${Math.floor(ahoraMin / 60)}:${String(ahoraMin % 60).padStart(2, '0')}`
  return (
    <span data-hoy-pastilla-hora={t?.cielo ?? 'sin'} className="flex h-6 items-center gap-1.5 self-start whitespace-nowrap rounded-full px-2.5" style={{ background: tono.fondo, border: `1px solid ${tono.borde}`, color: tono.color, font: "600 11.5px 'Geist Mono',monospace" }}>
      {hora}
      {t && (
        <>
          <span aria-hidden="true">·</span>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICONO[t.cielo]} />
          </svg>
          {t.grados} °C
        </>
      )}
    </span>
  )
}
