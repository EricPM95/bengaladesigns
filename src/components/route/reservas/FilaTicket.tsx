import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

/**
 * (V129t §2, Design «Tarjetas, entradas») LA FILA DE UNA PERSONA con forma de billete: `embarque` lleva el corte (línea perforada vertical con sus mordiscos arriba y abajo, a `DERECHA_DEL_CORTE` del borde derecho)
 * y `entrada`, las muescas a los lados. Los mordiscos son HUECOS recortados con máscara en una capa de atrás (nunca bolas de color encima), con su filo fino.
 */
export const DERECHA_DEL_CORTE = 128
const R = 8

const hueco = (x: string, y: string) => `radial-gradient(circle at ${x} ${y}, transparent ${R}px, #000 ${R + 0.5}px)`

export function FilaTicket({ forma, propia, abierta = false, fila, debajo, derecha = DERECHA_DEL_CORTE, ...resto }: { /** (V133c) A cuánto del borde derecho va el corte. */ derecha?: number; forma: 'embarque' | 'entrada' | 'lisa'; propia: boolean; abierta?: boolean; /** Lo que va en la fila. */ fila: ReactNode; /** Lo que se despliega dentro de la misma tarjeta. */ debajo?: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  const color = propia ? '#B58A2E' : 'rgba(181,138,46,.3)'
  const borde = `${propia ? 1.5 : 1}px solid ${color}`
  const corte = `calc(100% - ${derecha}px)`
  // Abierta, solo el mordisco de arriba: el corte acaba donde empiezan las casillas.
  const huecos = forma === 'lisa' ? [] : forma === 'embarque' ? [hueco(corte, '0'), ...(abierta ? [] : [hueco(corte, '100%')])] : [hueco('0', '50%'), hueco('100%', '50%')]
  const mascara: CSSProperties = huecos.length === 0 ? {} : { maskImage: huecos.join(','), WebkitMaskImage: huecos.join(','), maskComposite: 'intersect', WebkitMaskComposite: 'source-in' }
  const filo = (style: CSSProperties) => <span aria-hidden="true" data-mordisco-filo className="pointer-events-none absolute" style={style} />
  const x = derecha - R
  return (
    <div {...resto} data-forma-de-fila={forma} className="relative">
      <span aria-hidden="true" className="absolute inset-0 rounded-[20px]" style={{ background: '#FFFDF8', border: borde, ...mascara }} />
      <div className="relative flex min-h-[58px] items-stretch">
        {fila}
        {forma === 'entrada' && filo({ left: 0, top: `calc(50% - ${R}px)`, width: R, height: R * 2, border: borde, borderLeft: 'none', borderRadius: `0 ${R}px ${R}px 0` })}
        {forma === 'entrada' && filo({ right: 0, top: `calc(50% - ${R}px)`, width: R, height: R * 2, border: borde, borderRight: 'none', borderRadius: `${R}px 0 0 ${R}px` })}
      </div>
      {forma === 'embarque' && filo({ right: x, top: 0, width: R * 2, height: R, border: borde, borderTop: 'none', borderRadius: `0 0 ${R}px ${R}px` })}
      {forma === 'embarque' && !abierta && filo({ right: x, bottom: 0, width: R * 2, height: R, border: borde, borderBottom: 'none', borderRadius: `${R}px ${R}px 0 0` })}
      {debajo}
    </div>
  )
}
