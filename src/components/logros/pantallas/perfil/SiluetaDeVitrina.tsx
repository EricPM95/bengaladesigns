import type { ReactNode } from 'react'
import { Chapa } from '../../dibujos'

/**
 * (V102b §2, Design «Perfil de alguien nuevo») La silueta apagada de cada hueco de la vitrina de quien aún no ha ganado nada: medalla, exclusivo y pieza de laurel.
 * Va dentro de la caja de cada hueco de `VitrinaDelPerfil`; no es un botón (V69).
 */
const SILUETAS: { logro: string; escalon?: number }[] = [{ logro: 'destinos', escalon: 10 }, { logro: 'fundador' }, { logro: 'tres_oro' }]

export function SiluetaDeVitrina({ i, tam }: { i: number; tam: number }): ReactNode {
  const s = SILUETAS[i % SILUETAS.length]
  return (
    <span data-silueta-de-vitrina aria-hidden="true" style={{ display: 'flex', filter: 'brightness(0) invert(1)', opacity: 0.16, pointerEvents: 'none' }}>
      <Chapa logro={s.logro} escalon={s.escalon} tam={Math.round(tam * 0.75)} />
    </span>
  )
}
