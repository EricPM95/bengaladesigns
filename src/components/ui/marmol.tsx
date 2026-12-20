import type { CSSProperties, ReactNode } from 'react'

/**
 * (V111a, «Mármol y oro», Design `design_marmol`) LAS PIEZAS DE LA BASE. Los colores viven en `src/index.css` (`:root`, bloque «V111a»); aquí están las piezas de TypeScript que los leen,
 * para que ninguna pantalla escriba su propio crema, su propio azul noche ni su propia sombra. Las cinco tandas siguientes (V111b a V111f) usan estas mismas.
 *
 *   · `CirculoMarmol` / `ESTILO_ICONO_MARMOL` ... el círculo de los iconos de bloques y botones: crema claro con el icono fino en dorado apagado (Design A, F, M, N). Ya no dorados llenos.
 *   · `ESTILO_CRUZ_NOCHE` ..................... la X de cerrar: círculo azul noche con la X dorada y un aro blanco (Design N, R).
 *   · `ESTILO_FLECHA_NOCHE` ................... la flecha de volver del mapa: azul noche con la flecha dorada (Design E).
 *   · `ESTILO_TARJETA` ........................ la tarjeta blanca con su borde dorado fino y su sombra suave.
 *   · `ESTILO_DORADO_PESTANA` ................. la pastilla dorada de la pestaña marcada del menú y el avatar del perfil (lo ÚNICO que sigue siendo dorado lleno junto a los botones dorados).
 *   · Fondo de mármol: la clase `bg-marmol` (index.css). En una pantalla principal o ficha se pone en lugar de `bg-bg`.
 * Lo que NO cambia: los colores de cada categoría (Explorar), de cada día y de las etiquetas; los botones flotantes (la pestaña oscura y el [+] del Perfil); `BOTON_ORO` (un solo botón dorado por pantalla).
 */
export const AZUL_NOCHE = 'var(--azul-noche)'
export const AZUL_NOCHE_2 = 'var(--azul-noche-2)'
export const ORO_SOBRE_NOCHE = 'var(--oro-sobre-noche)'
export const ICONO_MARMOL = 'var(--marmol-icono)'

/** El círculo de un icono de bloque o de botón: crema claro, filo dorado fino, el icono (que va con `currentColor`) en dorado apagado. */
export const ESTILO_ICONO_MARMOL: CSSProperties = {
  background: 'var(--marmol-icono-fondo)',
  boxShadow: 'inset 0 0 0 1px var(--marmol-icono-linea), 0 4px 10px -6px rgba(110,80,24,.35)',
  color: 'var(--marmol-icono)',
}

/** El mismo círculo cuando la fila no se puede usar: apagado, sin sombra. */
export const ESTILO_ICONO_MARMOL_APAGADO: CSSProperties = {
  background: 'rgba(255,253,246,.55)',
  boxShadow: 'inset 0 0 0 1px rgba(181,138,46,.2)',
  color: 'rgba(169,133,67,.55)',
}

/** La X de cerrar (círculo azul noche, X dorada, aro blanco y sombra). */
export const ESTILO_CRUZ_NOCHE: CSSProperties = {
  background: 'var(--azul-noche-degradado)',
  color: 'var(--oro-sobre-noche)',
  boxShadow: '0 0 0 1.5px rgba(255,255,255,.92), 0 6px 14px -6px rgba(14,21,48,.65)',
}

/** La flecha de volver flotante sobre un mapa. */
export const ESTILO_FLECHA_NOCHE: CSSProperties = {
  background: 'var(--azul-noche-degradado)',
  color: 'var(--oro-sobre-noche)',
  boxShadow: '0 0 0 1.5px rgba(255,255,255,.7), 0 8px 18px -8px rgba(14,21,48,.7)',
}

/** La tarjeta blanca de Design: borde dorado fino y sombra suave. */
export const ESTILO_TARJETA: CSSProperties = {
  background: 'var(--tarjeta-fondo)',
  border: '1px solid var(--tarjeta-borde)',
  boxShadow: 'var(--tarjeta-sombra)',
}

/** La pastilla dorada del menú de abajo y el avatar del perfil. */
export const ESTILO_DORADO_PESTANA: CSSProperties = {
  background: 'var(--dorado-pestana)',
  boxShadow: '0 8px 16px -8px rgba(110,80,24,.65), inset 0 1px 0 rgba(255,255,255,.55)',
  color: '#4A3510',
}

/** Un círculo (o cuadrado redondo) de mármol con su icono dentro. `lado` en px; `redondo` false = esquinas de 16 como las tarjetas de bloque. */
export function CirculoMarmol({ lado = 44, children, apagado = false, className = '', datos }: { lado?: number; children: ReactNode; apagado?: boolean; className?: string; datos?: string }): ReactNode {
  return (
    <span aria-hidden="true" data-circulo-marmol={datos ?? '1'} className={`flex flex-none items-center justify-center rounded-full ${className}`} style={{ width: lado, height: lado, ...(apagado ? ESTILO_ICONO_MARMOL_APAGADO : ESTILO_ICONO_MARMOL) }}>
      {children}
    </span>
  )
}
