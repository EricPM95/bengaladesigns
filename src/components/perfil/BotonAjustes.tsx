import '../../../shared/textos/idiomas/es/perfil.boton_ajustes.js'
import { t } from '../../../shared/textos/index.js'
import type { ReactNode } from 'react'
import { useAjustesUi } from '../../store/useAjustesUi'

/** (V93c §2) El botón de Ajustes del Perfil: va en la tarjeta «Hola, {nombre}», arriba a la derecha, junto al nombre (antes, arriba de la pantalla junto a una cruz que ya no está). */
export function BotonAjustes(): ReactNode {
  const abrirAjustes = useAjustesUi((s) => s.abrir)
  return (
    <button type="button" aria-label={t('perfil.boton_ajustes.ajustes')} data-ajustes onClick={() => abrirAjustes()} className="zona-toque flex h-10 w-10 flex-none items-center justify-center rounded-full" style={{ background: '#FFFDF8', border: '1px solid rgba(28,34,48,.12)' }}>
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }} aria-hidden="true">
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6" />
      </svg>
    </button>
  )
}
