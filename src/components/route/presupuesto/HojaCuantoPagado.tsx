import type { ReactNode } from 'react'
import { HojaAbajo } from '../reservas/HojaAbajo'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { usePrecioEditable } from '../../../lib/useMoneda'
import type { Importe } from '../../../lib/dinero'

/** (V124g §3; Design «Presupuesto», 3A) «¿Cuánto te ha pagado?», con el importe entero puesto: si paga menos, el resto queda pendiente. */
export function HojaCuantoPagado({ titulo, caras, debia, frase, onGuardar, onClose }: { titulo: string; /** Las caras de quien paga y de quien cobra (Design 3A), con su color de siempre (V130g §1). */ caras: readonly [ReactNode, ReactNode]; /** Lo que se debe entero, en la moneda que se ve. */ debia: Importe; frase: string; onGuardar: (importe: Importe) => void; onClose: () => void }) {
  const precio = usePrecioEditable(debia)
  const importe = precio.importe
  const vale = Boolean(importe && importe.amount > 0)
  return (
    <HojaAbajo titleId="hoja-cuanto-pagado" onClose={onClose} capa={100}>
      <div aria-hidden className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold">
        {caras[0]}
        <span className="text-text/40">›</span>
        {caras[1]}
      </div>
      <h2 data-titulo-de-hoja="1" id="hoja-cuanto-pagado" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[23px] leading-[1.05] text-text">
        {titulo}
      </h2>
      <div className="mt-4 flex flex-col gap-3" data-hoja-cuanto-pagado>
        <CampoPrecio estado={precio} etiqueta="Importe" />
        <span className="text-[13px] leading-[1.4] text-text/55">{frase}</span>
        <button
          type="button"
          data-guardar-pago
          disabled={!vale}
          onClick={() => {
            if (!importe || !vale) return
            // Nunca más de lo que se debía.
            onGuardar(importe.currency === debia.currency && importe.amount > debia.amount ? debia : importe)
            onClose()
          }}
          className="mt-1 h-[54px] w-full rounded-full btn-champan text-[15px] font-semibold transition-transform active:scale-[.98] disabled:opacity-40"
        >
          Guardar
        </button>
      </div>
    </HojaAbajo>
  )
}
