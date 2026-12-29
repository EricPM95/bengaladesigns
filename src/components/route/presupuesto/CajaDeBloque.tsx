import type { ReactNode } from 'react'
import { IconoDeGasto } from './TarjetaDeGasto'

/** (V123a §3; V130h §2) Los dos bloques del presupuesto, «Ruta» y «Extras»: siempre los dos, con su icono y su total; vacíos, su línea en gris. */
export function CajaDeBloque({ grupo, vacio, sub, total, children }: { grupo: 'ruta' | 'extras'; /** El texto de cuando no hay nada. */ vacio: string | null; sub?: string; total?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-none flex-col gap-2.5 rounded-[22px] bg-[#FFFDF8] p-3.5" style={{ border: '1px solid rgba(28,34,48,.07)', boxShadow: '0 1px 2px rgba(28,34,48,.05),0 12px 30px -22px rgba(28,34,48,.35)' }} data-grupo={grupo} data-blk={vacio ? grupo : undefined} data-bloque-vacio={vacio ? '' : undefined}>
      <span className="flex items-center gap-2.5">
        <IconoDeGasto categoria={grupo} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span style={{ font: "400 21px/1 'Instrument Serif',serif" }}>{grupo === 'ruta' ? 'Ruta' : 'Extras'}</span>
          {sub && !vacio && <span data-bloque-sub className="text-[11.5px] leading-[1.3] text-text/55">{sub}</span>}
        </span>
        {total && !vacio && <span data-bloque-total style={{ font: "600 13px 'Geist Mono',monospace" }}>{total}</span>}
      </span>
      {vacio ? (
        <span data-linea-vacia className="px-1 pb-1.5 pt-1 text-[14px] leading-[1.45] text-text/[.58]">
          {vacio}
        </span>
      ) : (
        <div className="flex flex-col gap-2 rounded-[18px] p-2" style={{ background: '#F7F2E7' }}>{children}</div>
      )}
    </div>
  )
}

export const VACIO_DE_EXTRAS = 'Comidas, recuerdos, taxis… lo que añadas tú.'
export const VACIO_DE_RUTA = 'Aquí se irán añadiendo todos los gastos de tu ruta.'
