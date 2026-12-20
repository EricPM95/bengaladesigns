import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { consumirPendientes, pendientesDe } from '../../../lib/logrosDeViajero'
import { sonar } from '../../../lib/sonidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { BOTON_ORO } from '../../ui/botonesOro'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { Chapa } from '../dibujos'
import { marcarAnimacionVista } from './api'
import { FONDO_CALIDO, ORO } from './base'
import { sonidoDeLaPantalla } from './plan'
import { chapaDe, TITULO_CHAPA, tituloDeMomento } from './pantallas'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'

/**
 * «TUS LOGROS DE VIAJERO» (V110a, Eric, 20-dic). Los logros de viajero (país nuevo, destino nuevo, nuevo continente, «Primera parada», capitales, «La vuelta al mundo»…) se ganan durante el viaje pero NO salen entonces
 * (`lib/logrosDeViajero.ts` los aparta): salen aquí, en su propia pantalla, DESPUÉS del resumen del viaje (la fila `ORDEN_DE_LA_FILA` los pone detrás) y UNA sola vez. Si la persona no llega a abrir el resumen, salen
 * la próxima vez que abra la app con el viaje ya acabado. Siguen en «Mis logros» como siempre.
 * Diseño: no hay dibujo de Design; se copia la pantalla de un logro de viajero de siempre (`PantallaChapa`: fondo cálido, la medalla, etiqueta pequeña dorada, título serif y su línea), en una lista, con la cruz arriba a la
 * derecha (regla V93c) y UN solo botón dorado, [Seguir], fijo abajo. Consultas a Supabase: solo la marca de «animación vista» de lo que se enseña (una vez, ver `marcarAnimacionVista`).
 */
export default function LogrosDeViajero({ viaje }: { viaje: string }): ReactNode {
  // Se LEE al montar (sin efectos de lado: React puede pintar dos veces) y se quita del móvil en el efecto de abajo: salen UNA vez.
  const [lista] = useState<Momento[]>(() => pendientesDe(viaje))
  const ciudad = useRouteStore((s) => s.route?.destination ?? '')
  const cerrado = useRef(false)
  const exp = useMemo(() => lista.reduce((s, m) => s + (typeof m.exp === 'number' ? m.exp : 0), 0), [lista])

  const cerrar = () => {
    if (cerrado.current) return
    cerrado.current = true
    useMomentosUI.getState().cerrarLogrosDeViajero()
  }

  useEffect(() => {
    if (lista.length === 0) {
      cerrar()
      return
    }
    consumirPendientes(viaje)
    // Lo que se ve aquí cuenta como visto (el puntito del botón de logros se apaga igual que con una animación entera).
    const claves = lista.flatMap((m) => (typeof m.clave === 'string' ? [m.clave.split('|')] : [])).map(([destino, logro, escalon = '']) => ({ destino, logro, escalon }))
    void marcarAnimacionVista(claves, true)
    void sonar(sonidoDeLaPantalla({ tipo: lista[0].tipo === 'viajero' ? 'viajero' : 'pais', momentos: [lista[0]] }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (lista.length === 0) return null
  return (
    <div role="dialog" aria-modal="true" aria-label="Tus logros de viajero" data-logros-de-viajero className="mo" style={{ position: 'fixed', inset: 0, zIndex: 9000, background: FONDO_CALIDO, color: '#FFFDF8', fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column' }}>
      <CruzDeHoja oscura onCerrar={cerrar} estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)' }} />
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: 'calc(env(safe-area-inset-top,0px) + 56px) 20px 130px' }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginBottom: 22 }}>
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: ORO }}>{ciudad ? `Tu viaje a ${ciudad}` : 'Tu viaje'}</span>
          <span data-titulo style={{ font: "400 34px/1.05 'Instrument Serif',serif", textWrap: 'balance' as never }}>Tus logros de viajero</span>
          <span style={{ maxWidth: 320, font: "italic 400 17px/1.35 'Instrument Serif',serif", color: 'rgba(255,253,248,.8)', textWrap: 'balance' as never }}>
            {lista.length === 1 ? 'Esto te llevas de viajar.' : `${lista.length} cosas que te llevas de viajar.`}
          </span>
          {exp > 0 && <span data-exp style={{ font: "600 12px 'Geist Mono',monospace", letterSpacing: '.14em', color: ORO }}>+{exp} EXP</span>}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 420, margin: '0 auto' }}>
          {lista.map((m, i) => {
            const ch = chapaDe(m)
            return (
              <div key={`${String(m.clave ?? '')}${i}`} data-logro-de-viajero={String(m.logro ?? m.tipo)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 22, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(243,213,154,.28)' }}>
                <div style={{ flex: 'none', width: 76, height: 76, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Chapa logro={ch.logro} escalon={ch.escalon} destino={typeof m.destino === 'string' ? m.destino : undefined} tam={76} igual />
                </div>
                <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.18em', textTransform: 'uppercase', color: ORO }}>{TITULO_CHAPA[m.tipo] ?? 'Logro de viajero'}</span>
                  <span style={{ font: "400 21px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never }}>{tituloDeMomento(m)}</span>
                  {m.linea && <span style={{ font: "400 13.5px/1.3 'Geist'", color: 'rgba(255,253,248,.72)' }}>{m.linea}</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '14px 26px calc(env(safe-area-inset-bottom,0px) + 28px)', background: 'linear-gradient(to top, rgba(23,18,14,.96) 60%, rgba(23,18,14,0))' }}>
        <button type="button" data-logros-de-viajero-seguir onClick={cerrar} style={{ width: '100%', height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>
          Seguir
        </button>
      </div>
    </div>
  )
}
