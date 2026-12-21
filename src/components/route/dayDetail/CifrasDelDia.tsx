import { useContext } from 'react'
import { createPortal } from 'react-dom'
import { HuecoDeCifras } from './huecoDeCifras'

export interface CifraDelDia {
  valor: string
  etiqueta: string
  /** Aún no hay dato (o es cero): en gris claro, como en el dibujo. */
  apagada?: boolean
}

/** (V103e, Design «Cabecera del día») Las tres cifras de un día, dentro de la tarjeta de su cabecera. */
export function CifrasDelDia({ cifras }: { cifras: CifraDelDia[] }) {
  const hueco = useContext(HuecoDeCifras)
  // (V111e, Design D y Q) Dentro de la cabecera azul noche: números en crema, etiquetas en dorado y rayitas doradas entre cifras. Suelto (sin cabecera), como siempre.
  const enNoche = hueco !== undefined
  const rejilla = (
    <div data-cifras-del-dia className="mt-3.5 grid grid-cols-3">
      {cifras.map((c, i) => (
        <span key={c.etiqueta} className={`flex min-w-0 flex-col items-center gap-[3px] px-0.5 ${i > 0 ? (enNoche ? 'border-l border-[#F3D88F]/25' : 'border-l border-text/[.14]') : ''}`}>
          <span data-cifra className={`font-display text-[26px] leading-none ${c.apagada ? 'text-text/30' : 'text-text'}`}>
            {c.valor}
          </span>
          <span className={`whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-[.1em] ${enNoche ? 'text-[#F3D88F]' : 'text-[#5F6470]'} max-[379px]:tracking-[.04em]`}>{c.etiqueta}</span>
        </span>
      ))}
    </div>
  )
  if (hueco === undefined) return rejilla
  return hueco ? createPortal(rejilla, hueco) : null
}
