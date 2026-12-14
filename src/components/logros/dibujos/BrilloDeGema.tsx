import type { ReactNode } from 'react'
import { geometriaDeBaldosa } from '../pantallas/destino/baldosa'

/**
 * (V103h, Design «Ficha de parada» › «LOGROS») El contorno que brilla sobre la gema de UN sitio en la insignia de una colección («esta es la de aquí»). La geometría es la de la baldosa del sitio.
 * `k`: el lugar del sitio en la colección. Si esa colección no tiene baldosas, nada. Con «reducir movimiento», quieto.
 */
export default function BrilloDeGema({ coleccion, total, k, tam }: { coleccion: string; total: number; k: number; tam: number }): ReactNode {
  const g = k >= 0 ? geometriaDeBaldosa(coleccion, total, k) : null
  if (!g) return null
  return (
    <svg data-brillo-de-gema aria-hidden="true" width={tam} height={tam} viewBox="0 0 150 150" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
      <polygon className="motion-safe:animate-pulse" points={g.puntos.map(([x, y]) => `${(x * 150).toFixed(1)},${(y * 150).toFixed(1)}`).join(' ')} fill="rgba(255,248,228,.35)" stroke="#E9D6A6" strokeWidth="2.5" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 4px rgba(255,240,200,.9))' }} />
    </svg>
  )
}
