import type { ReactNode } from 'react'
import { textoDeCuantoFalta, type MomentoConDias } from '../../lib/momentoDelViaje'
import { Icono } from '../ui/Icono'

/** (V118a; V120a §3) La etiqueta de un viaje: la MISMA en su tarjeta de «Mis viajes» y dentro de su página. «Faltan N días» / «En 2 días» / «Mañana», «HOY · Día N de M», «✓ Viaje hecho». */
export function EtiquetaDelMomento({ momento, pequena = false }: { momento: MomentoConDias; pequena?: boolean }): ReactNode {
  return (
    <span data-etiqueta-del-momento className={`flex items-center gap-1.5 whitespace-nowrap rounded-full font-bold ${pequena ? 'h-[26px] px-2.5 text-[11.5px]' : 'h-[30px] px-3 text-[12px]'}`} style={{ background: 'rgba(255,253,248,.93)', color: '#1C2230' }}>
      {momento.momento === 'antes' && (
        <>
          <Icono nombre="reloj" size={13} />
          {textoDeCuantoFalta(momento.faltan)}
        </>
      )}
      {momento.momento === 'durante' && (
        <>
          <span style={{ color: '#B23A55' }}>HOY</span>
          <span>· Día {momento.dia} de {momento.total}</span>
        </>
      )}
      {momento.momento === 'despues' && (
        <>
          <span aria-hidden="true" style={{ color: '#2B7F45' }}>✓</span>
          Viaje hecho
        </>
      )}
    </span>
  )
}
