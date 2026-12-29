import { CATEGORIAS_DE_GASTO, type CategoriaApuntada } from '../../../lib/lineasDelPresupuesto'
import { CATEGORIA } from './TarjetaDeGasto'
import { Icono } from '../../ui/Icono'

/** (V130i §4; dibujo 9) Las categorías de un gasto apuntado a mano: Transporte · Alojamiento · Comida · Compras · Extras. */
export function PastillasDeCategoria({ valor, onElegir }: { valor: CategoriaApuntada; onElegir: (c: CategoriaApuntada) => void }) {
  return (
    <div role="group" aria-label="Categoría" data-categorias className="flex flex-wrap gap-2">
      {CATEGORIAS_DE_GASTO.map((id) => {
        const c = CATEGORIA[id]
        const marcada = valor === id
        return (
          <button key={id} type="button" data-categoria={id} aria-pressed={marcada} onClick={() => onElegir(id)} className="zona-toque flex h-10 items-center gap-2 rounded-full bg-[#FFFDF8] pl-1.5 pr-3.5 text-[13px] font-semibold text-text" style={{ border: marcada ? '1.5px solid #B58A2E' : '1px solid rgba(28,34,48,.14)' }}>
            <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full" style={{ background: c.fondo, color: c.tinta }}>
              <Icono nombre={c.icono} size={15} />
            </span>
            {c.nombre}
          </button>
        )
      })}
    </div>
  )
}
