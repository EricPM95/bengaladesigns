import type { CSSProperties } from 'react'

/**
 * (V102e) La letra del título de una hoja que sube desde abajo o de un formulario: Geist en seminegrita (la letra normal de la app),
 * nunca Instrument Serif (fina, de revista: se leía mal). Instrument Serif se queda en los títulos grandes de la marca (Perfil, «Origen Destino», logros, resúmenes, pasaporte, nombres de sitios y de días).
 * `px` es el tamaño que tenía el título con la letra de revista: Geist es más ancha y se baja un 12 % (34→29, 30→26, 28→25, 24→21) para que la hoja no cambie de alto.
 * Para un título escrito con clases de Tailwind: `className="titulo-de-hoja text-[21px] leading-[1.15]"` (la clase está en `index.css`; `.font-display` fuerza el peso 400 y por eso no sirve).
 * Todo título de hoja lleva `data-titulo-de-hoja` (lo mira `pruebaV102e`).
 */
export function tituloDeHoja(px: number): CSSProperties {
  return { font: `600 ${Math.round(px * 0.88)}px/1.15 'Geist',sans-serif`, letterSpacing: '-0.01em' }
}
