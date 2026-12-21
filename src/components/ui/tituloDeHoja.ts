import type { CSSProperties } from 'react'

/**
 * (V112b, Eric) UNA sola letra en toda la app: la de Design. El título de una hoja que sube desde abajo o de un formulario va en
 * Instrument Serif (la serif de revista, un solo peso: 400), igual que los títulos de las pantallas. Sustituye a la V102e (Geist 600).
 * `px` es el tamaño de siempre del título (la serif es más estrecha que Geist: ya no se baja un 12 %).
 * Para un título escrito con clases de Tailwind: `className="titulo-de-hoja text-[21px] leading-[1.15]"` (la clase está en `index.css`).
 * Todo título de hoja lleva `data-titulo-de-hoja` (lo mira `pruebaV102e`).
 */
export function tituloDeHoja(px: number): CSSProperties {
  return { font: `400 ${px}px/1.1 'Instrument Serif',Georgia,serif`, letterSpacing: '-0.01em' }
}
