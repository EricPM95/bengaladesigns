import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { sonar } from '../../../lib/sonidos'
import { cierreDeLaVuelta, etapaDeLaMeta, metalDeLaMeta, TIEMPOS_DE_LA_VUELTA, vistaEnElInstante } from '../../../lib/vueltaDelViaje'
import { textoDeKm } from '../../../../shared/logros/kilometros.js'
// La medalla es la pieza de Design «Medalla Destino» con el globo (la misma que dibuja las medallas de destino del resto de la app).
const MedallaDestino = lazy(() => import('../dibujos/piezas/MedallaDestino'))
import { BOTON_ORO } from '../../ui/botonesOro'
import { Estrellas, ORO } from './base'
import './momentos.css'

/**
 * (V86i; Design «Logro Vuelta Mundo», LV1 y LV2) «LA VUELTA AL MUNDO» AL CERRAR EL VIAJE. Sale SIEMPRE que el viaje suma km, justo antes del Resumen del viaje, una vez por viaje:
 * la medalla de la meta en la que estás, «+2.450 km · Este viaje», el total, el % y la barra, que sube DESDE el total de antes HASTA el nuevo; si cruza una meta, la medalla nueva con su destello y la barra empieza hacia la siguiente.
 * [Seguir] (y «Saltar») llevan al resumen. Con «reducir movimiento» sale ya con todo puesto. Los números salen de `src/lib/vueltaDelViaje.ts` (pura). No pregunta nada a Supabase.
 * Props: `antes` = km totales SIN este viaje; `suma` = km de este viaje; `alSeguir` = se llama una vez al seguir.
 */
const f = (n: number) => textoDeKm(n)
const reducido = (): boolean => {
  try {
    return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  } catch {
    return false
  }
}

export default function VueltaDelViaje({ antes, suma, alSeguir }: { antes: number; suma: number; alSeguir: () => void }): ReactNode {
  const c = cierreDeLaVuelta(antes, suma)
  const quieto = reducido()
  const [t, setT] = useState(quieto ? TIEMPOS_DE_LA_VUELTA.fin + 3 : 0)
  const llamado = useRef(false)
  useEffect(() => {
    // Dentro del estudio de sonidos lo hace sonar el visor.
    if (!(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('vuelta_viaje')
    if (quieto) return undefined
    const t0 = performance.now()
    let id = 0
    const paso = () => {
      const s = (performance.now() - t0) / 1000
      setT(s)
      if (s < TIEMPOS_DE_LA_VUELTA.fin + 0.5) id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [quieto])
  const seguir = () => {
    if (llamado.current) return
    llamado.current = true
    alSeguir()
  }
  const v = vistaEnElInstante(c, t)
  const fade = (a: number, d = 0.6) => Math.min(1, Math.max(0, (t - a) / d))
  const lila = c.metaDespues !== null && c.metaDespues.km > 40075
  const nombre = v.nueva && v.post > 0.4 ? v.nueva.nombre : (v.vieja?.nombre ?? 'Tu vuelta al mundo')
  const metaTxt = v.nueva && v.post > 0.4 ? `${f(v.nueva.km)} KM` : v.vieja ? `${f(v.vieja.km)} KM` : 'EMPIEZAS A DAR LA VUELTA'
  return (
    <div data-vuelta-del-viaje role="dialog" aria-modal="true" aria-label="La vuelta al mundo" className="mo" style={{ position: 'fixed', inset: 0, zIndex: 9000, overflow: 'hidden', color: '#FFFDF8', fontFamily: "'Geist',system-ui,sans-serif", background: `radial-gradient(120% 70% at 50% 28%,${lila ? '#4A2E66' : '#2E3A66'} 0%,#171B30 52%,#0A0D1A 100%)`, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 'calc(env(safe-area-inset-top,0px) + 58px) 24px calc(env(safe-area-inset-bottom,0px) + 28px)' }}>
      <Estrellas n={22} />
      <button type="button" data-saltar-vuelta onClick={seguir} style={{ position: 'absolute', right: 16, top: 'calc(env(safe-area-inset-top,0px) + 12px)', zIndex: 5, height: 30, padding: '0 13px', borderRadius: 999, border: '1px solid rgba(255,253,248,.28)', background: 'rgba(20,16,10,.28)', color: 'rgba(255,253,248,.72)', font: "600 12px 'Geist'", cursor: 'pointer' }}>Saltar</button>
      <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 150, width: 330, height: 330, marginLeft: -165, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,240,190,.95),rgba(243,213,154,0) 65%)', opacity: v.destello, transform: `scale(${0.6 + v.destello * 0.9})`, pointerEvents: 'none' }} />
      <span data-vuelta-titulo style={{ font: "600 12px 'Geist Mono',monospace", letterSpacing: '.24em', color: ORO, opacity: fade(0.2), position: 'relative' }}>LA VUELTA AL MUNDO</span>
      <div style={{ position: 'relative', width: 190, height: 190, marginTop: 14, filter: 'drop-shadow(0 20px 30px rgba(0,0,0,.55))' }}>
        <span data-medalla-vieja style={{ position: 'absolute', inset: 0, opacity: v.opacidadVieja, transform: `scale(${1 - (1 - v.opacidadVieja) * 0.25})` }}>
          <span style={{ display: 'inline-block', filter: v.vieja ? undefined : 'grayscale(1)', opacity: v.vieja ? undefined : 0.55 }}>
            <Suspense fallback={null}>
              <MedallaDestino stage={etapaDeLaMeta(v.vieja?.km ?? 0)} metal={metalDeLaMeta(v.vieja?.km ?? 0)} icon="globo" size={190} />
            </Suspense>
          </span>
        </span>
        {v.nueva && (
          <span data-medalla-nueva style={{ position: 'absolute', inset: 0, opacity: v.opacidadNueva, transform: `scale(${0.55 + 0.45 * v.opacidadNueva})` }}>
            <Suspense fallback={null}>
              <MedallaDestino stage={etapaDeLaMeta(v.nueva.km)} metal={metalDeLaMeta(v.nueva.km)} icon="globo" size={190} />
            </Suspense>
          </span>
        )}
      </div>
      <div data-vuelta-nombre style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12, opacity: fade(0.9), position: 'relative' }}>
        <span style={{ font: "400 34px/1.05 'Instrument Serif',serif", textWrap: 'balance' as never }}>{nombre}</span>
        <span style={{ font: "600 13px 'Geist Mono',monospace", letterSpacing: '.14em', color: ORO }}>{metaTxt}</span>
      </div>
      <div style={{ marginTop: 14, opacity: fade(1.2), position: 'relative' }}>
        <span data-vuelta-suma style={{ font: "400 60px/1 'Instrument Serif',serif", color: '#8FE0A6', textShadow: '0 0 24px rgba(111,207,138,.45)' }}>+{f(v.sumaN)} km</span>
      </div>
      <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.18em', color: 'rgba(255,253,248,.6)', marginTop: 2, opacity: fade(1.2), position: 'relative' }}>ESTE VIAJE</span>
      <div style={{ width: '100%', maxWidth: 340, display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14, opacity: fade(1.2), position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span data-vuelta-total style={{ font: "700 22px 'Geist'" }}>{f(v.totalN)} km en total</span>
          <span data-vuelta-pct style={{ font: "600 14px 'Geist'", color: ORO }}>{v.pct}</span>
        </div>
        <span style={{ height: 12, borderRadius: 7, background: 'rgba(255,253,248,.16)', overflow: 'hidden' }}>
          <span data-vuelta-barra={v.barra.toFixed(1)} style={{ display: 'block', height: '100%', width: `${v.barra}%`, background: 'linear-gradient(90deg,#B58A2E,#F3D59A)', boxShadow: '0 0 12px rgba(243,213,154,.8)' }} />
        </span>
        <div style={{ display: 'flex', justifyContent: 'space-between', font: "600 13px 'Geist Mono',monospace", color: 'rgba(255,253,248,.8)' }}>
          <span>{f(v.desde)} km</span>
          <span>{f(v.hasta)} km</span>
        </div>
        <span style={{ font: "500 14px/1.35 'Geist'", color: 'rgba(255,253,248,.78)', textAlign: 'center', textWrap: 'balance' as never }}>{v.linea}</span>
      </div>
      <span style={{ flex: 1 }} />
      <button type="button" data-vuelta-seguir onClick={seguir} style={{ ...BOTON_ORO, width: '100%', maxWidth: 340, height: 54, borderRadius: 17, border: 'none', font: "700 15.5px 'Geist'", cursor: 'pointer', position: 'relative', opacity: fade(TIEMPOS_DE_LA_VUELTA.seguir), pointerEvents: t >= TIEMPOS_DE_LA_VUELTA.seguir - 0.3 ? 'auto' : 'none' }}>Seguir</button>
    </div>
  )
}
