import '../../../../../shared/textos/idiomas/es/perfil.tarjeta_primer_viaje.js'
import { t } from '../../../../../shared/textos/index.js'
import type { ReactNode } from 'react'

/**
 * (V102b §2, Design «Perfil de alguien nuevo», pantalla A) «Tu primer viaje empieza aquí»: crema con borde dorado, NO dorada (el único dorado del Perfil es el [+]).
 * Solo sale sin ningún viaje. Al tocarla se abre «Origen Destino» directamente.
 */
export function TarjetaPrimerViaje({ onCrear }: { onCrear: () => void }): ReactNode {
  return (
    <button type="button" data-tarjeta-primer-viaje onClick={onCrear} style={{ flex: 'none', width: '100%', padding: 0, display: 'flex', flexDirection: 'column', borderRadius: 28, overflow: 'hidden', background: '#FFFDF8', border: '1.5px solid #C9A04A', boxShadow: '0 16px 30px -20px rgba(110,80,24,.55)', cursor: 'pointer', textAlign: 'left', color: '#1C2230' }}>
      <span aria-hidden="true" style={{ position: 'relative', display: 'block', width: '100%', height: 168, background: 'linear-gradient(165deg,#F6D3A4 0%,#E39A63 40%,#9A5A5E 75%,#3E2E48 100%)' }}>
        <span style={{ position: 'absolute', right: 40, top: 30, width: 120, height: 120, background: 'radial-gradient(circle,rgba(255,240,205,.95),rgba(255,240,205,0) 70%)' }} />
        <svg width="100%" height="70" viewBox="0 0 356 70" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0, display: 'block' }}>
          <path d="M0 70 L0 52 L30 52 L30 44 L44 44 L44 52 L70 52 Q80 30 98 26 Q116 30 126 52 L150 52 L150 36 L156 30 L162 36 L162 52 L196 52 L196 40 Q236 30 276 40 L276 52 L300 52 L300 46 L318 46 L318 52 L356 52 L356 70 Z" fill="rgba(40,26,40,.55)" />
          <path d="M97 26 L97 16 M94 19 L100 19" stroke="rgba(40,26,40,.55)" strokeWidth="2" />
        </svg>
        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(10,12,20,0) 55%,rgba(10,12,20,.25))' }} />
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 18px 18px' }}>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ font: "400 28px/1.05 'Instrument Serif',serif" }}>{t('perfil.tarjeta_primer_viaje.tu_primer_viaje_empieza_aqui')}</span>
          <span style={{ font: "500 14px/1.35 'Geist'", color: '#5F6470' }}>{t('perfil.tarjeta_primer_viaje.elige_destino_y_te_preparamos')}</span>
        </span>
        <span aria-hidden="true" style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', background: '#F3E6C8', border: '1.5px solid #C9A04A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </span>
    </button>
  )
}
