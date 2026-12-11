import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { LogoJutrip } from './LogoJutrip'

/**
 * La pantalla de carga de JUTRIP (V97d): el logo JUTRIP dorado en el centro (con la estrella sobre la I, el de verdad), un círculo dorado que gira y «CARGANDO…».
 * `tono`: «crema» en las zonas crema, «marino» en las azules (logros, exclusivos). Con «reducir movimiento», el círculo queda quieto.
 * NO hace ninguna petición: solo se pinta. Se usa SIEMPRE a través de `ConCarga` / `useEsperaLarga`, que solo la enseñan si la espera pasa de ~0,5 s
 * (si los datos llegan antes, no sale nada: si no, el parpadeo sería el de la propia carga). Es la misma al abrir la app.
 */
export const ESPERA_MINIMA_MS = 500

export const FONDO_DE_CARGA = { crema: '#F6EFDF', marino: '#1C2230' } as const

export function PantallaDeCarga({ tono = 'crema', cubre = true, style }: { tono?: 'crema' | 'marino'; cubre?: boolean; style?: CSSProperties }) {
  const marino = tono === 'marino'
  return (
    <div
      data-pantalla-de-carga
      data-tono={tono}
      role="status"
      aria-live="polite"
      aria-label="Cargando"
      style={{
        ...(cubre ? { position: 'absolute', inset: 0, zIndex: 5 } : { width: '100%', minHeight: 320 }),
        background: cubre ? FONDO_DE_CARGA[tono] : 'transparent',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 34,
        ...style,
      }}
    >
      <style>{'@keyframes jtCargaGira{to{transform:rotate(360deg)}}@media (prefers-reduced-motion: reduce){[data-pantalla-de-carga] [data-carga-circulo]{animation:none!important}}'}</style>
      <LogoJutrip tam={40} tono={marino ? 'oscuro' : 'claro'} />
      <span
        data-carga-circulo
        aria-hidden="true"
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: `2.5px solid ${marino ? 'rgba(233,199,122,.22)' : 'rgba(181,138,46,.22)'}`,
          borderTopColor: marino ? '#E9C77A' : '#B58A2E',
          animation: 'jtCargaGira 1s linear infinite',
        }}
      />
      <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.22em', color: marino ? 'rgba(255,253,248,.62)' : 'rgba(28,34,48,.55)' }}>CARGANDO…</span>
    </div>
  )
}

/** `true` solo cuando `cargando` lleva más de `ms` (por defecto 0,5 s) seguido. Si deja de cargar antes, nunca llega a ser true. */
export function useEsperaLarga(cargando: boolean, ms: number = ESPERA_MINIMA_MS): boolean {
  const [larga, setLarga] = useState(false)
  useEffect(() => {
    if (!cargando) {
      setLarga(false)
      return
    }
    const t = window.setTimeout(() => setLarga(true), ms)
    return () => window.clearTimeout(t)
  }, [cargando, ms])
  return cargando && larga
}

/**
 * Envoltorio: mientras `cargando`, no pinta nada los primeros ~0,5 s (ni la pantalla ni los hijos a medias) y después la pantalla de carga; al llegar los datos, los hijos.
 * `cubre` (por defecto sí) la pone encima de todo el contenedor posicionado; con `cubre={false}` ocupa su sitio en la página.
 */
export function ConCarga({ cargando, tono = 'crema', cubre = true, children }: { cargando: boolean; tono?: 'crema' | 'marino'; cubre?: boolean; children: ReactNode }) {
  const larga = useEsperaLarga(cargando)
  if (!cargando) return <>{children}</>
  return larga ? <PantallaDeCarga tono={tono} cubre={cubre} /> : null
}

/**
 * Para el hueco de una pantalla que SIEMPRE está esperando datos (monta esto mientras no hayan llegado): nada los primeros ~0,5 s y después la pantalla de carga, dentro de su sitio (sin cubrir nada).
 * Si los datos llegan antes, desaparece sin haberse visto.
 */
export function EsperandoCarga({ tono = 'crema' }: { tono?: 'crema' | 'marino' }) {
  return useEsperaLarga(true) ? <PantallaDeCarga tono={tono} cubre={false} /> : null
}
