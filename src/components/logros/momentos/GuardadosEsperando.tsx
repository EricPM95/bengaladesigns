import { useState, type ReactNode } from 'react'
import { BOTON_ORO } from '../../ui/botonesOro'
import Reproductor from './Reproductor'
import type { Momento } from '../../../lib/logros'

/**
 * (V117c §3) «Tenías 3 logros esperándote»: lo que se guardó sin pase sale de golpe al comprarlo (en los 30 días). Primero esta portada y después las pantallas de siempre, una tras otra. Sin consultas.
 */
export default function GuardadosEsperando({ momentos, alTerminar }: { momentos: Momento[]; alTerminar: () => void }): ReactNode {
  const [ver, setVer] = useState(false)
  const n = momentos.length
  if (ver) return <Reproductor momentos={momentos} onTerminar={alTerminar} />
  return (
    <div role="dialog" aria-modal="true" aria-label="Logros guardados" data-guardados-esperando={n} className="bg-marmol" style={{ position: 'fixed', inset: 0, zIndex: 9000, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '24px 24px calc(24px + env(safe-area-inset-bottom))', textAlign: 'center', color: '#2A2318' }}>
      <div style={{ fontFamily: "'Instrument Serif',serif", fontSize: 38, lineHeight: 1.1, maxWidth: 320 }}>{n === 1 ? 'Tenías 1 logro esperándote' : `Tenías ${n} logros esperándote`}</div>
      <button type="button" data-guardados-ver onClick={() => setVer(true)} style={{ ...BOTON_ORO, width: '100%', maxWidth: 340, height: 52, marginTop: 28 }}>
        {n === 1 ? 'Verlo' : 'Verlos'}
      </button>
    </div>
  )
}
