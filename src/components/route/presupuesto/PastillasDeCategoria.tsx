import { CATEGORIAS_DE_GASTO, type CategoriaApuntada } from '../../../lib/lineasDelPresupuesto'
import { CATEGORIA } from './TarjetaDeGasto'
import { Icono } from '../../ui/Icono'

/** (V130l §5; Design 20) «¿Qué es?»: las SEIS categorías, en botones con su icono y su color. */
export function PastillasDeCategoria({ valor, onElegir }: { valor: CategoriaApuntada; onElegir: (c: CategoriaApuntada) => void }) {
  return (
    <div role="group" aria-label="Categoría" data-categorias className="grid grid-cols-3 gap-1.5">
      {CATEGORIAS_DE_GASTO.map((id) => {
        const c = CATEGORIA[id]
        const marcada = valor === id
        return (
          <button key={id} type="button" data-categoria={id} aria-pressed={marcada} onClick={() => onElegir(id)} className="zona-toque flex h-10 min-w-0 items-center gap-1 rounded-[12px] bg-[#FFFDF8] px-1 text-[11.5px] font-semibold tracking-[-.01em] text-text" style={{ border: marcada ? '1.5px solid #B58A2E' : '1px solid rgba(28,34,48,.14)' }}>
            <span aria-hidden="true" className="flex h-6 w-6 flex-none items-center justify-center rounded-full text-white" style={{ background: c.color }}>
              <Icono nombre={c.icono} size={13} />
            </span>
            {c.nombre}
          </button>
        )
      })}
    </div>
  )
}
