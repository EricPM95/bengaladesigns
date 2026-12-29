import type { ReactNode } from 'react'
import { CuadradoFecha } from '../../ui/CuadradoFecha'
import { Icono } from '../../ui/Icono'
import type { NombreIcono } from '../../../lib/iconos'
import { ANTES, cuadradoDe } from '../../../lib/diaDelGasto'

/**
 * (V130l §2 y §5; Design «Presupuesto · la base») LA TIRA DE DÍAS: «Todo» (solo para filtrar), «Antes» y un cuadrado de fecha por día del viaje.
 *   · Filtro: debajo de cada uno, lo gastado («—» si nada); el elegido con aro dorado y los demás un poco apagados.
 *   · «¿Cuándo?» de la hoja de añadir: sin importes y, debajo del de hoy, «HOY».
 */
export function DiasDelGasto({ dias, elegido, onElegir, debajo, conTodo = false, hoy, datos }: { dias: readonly string[]; elegido: string; onElegir: (v: string) => void; debajo?: (v: string) => string; conTodo?: boolean; hoy?: string; datos: string }) {
  const apagado = (v: string) => conTodo && elegido !== 'todo' && elegido !== v
  const boton = (v: string, contenido: ReactNode, etiqueta: string) => (
    <button key={v} type="button" data-dia-gasto={v} aria-pressed={elegido === v} aria-label={etiqueta} onClick={() => onElegir(v)} className="flex flex-none flex-col items-center gap-1" style={{ opacity: apagado(v) ? 0.6 : 1 }}>
      {contenido}
      {(debajo || hoy) && (
        <span data-dia-debajo style={{ font: `${elegido === v ? 700 : 500} 10px 'Geist Mono',monospace`, color: elegido === v ? '#1C2230' : 'rgba(28,34,48,.45)', minHeight: 12 }}>
          {debajo ? debajo(v) : v === hoy ? 'HOY' : ''}
        </span>
      )}
    </button>
  )
  const suelto = (v: string, icono: NombreIcono, texto: string) => (
    <span className="flex h-[52px] w-[48px] flex-col items-center justify-center gap-1 rounded-[12px] bg-[#FFFDF8] text-[11px] font-semibold text-text" style={{ border: elegido === v ? '2px solid #B58A2E' : '1px solid rgba(28,34,48,.12)' }}>
      <span aria-hidden="true" style={{ color: '#8A6420' }}>
        <Icono nombre={icono} size={15} />
      </span>
      {texto}
    </span>
  )
  return (
    <div data-tira-dias={datos} className="-mx-1 flex flex-none items-start gap-2 overflow-x-auto px-1 py-1" style={{ scrollbarWidth: 'none' }}>
      {conTodo && boton('todo', suelto('todo', 'cuadricula', 'Todo'), 'Todos los gastos')}
      {boton(ANTES, suelto(ANTES, 'maleta', 'Antes'), 'Antes del viaje')}
      {conTodo && <span aria-hidden="true" className="h-[52px] w-px flex-none bg-text/10" />}
      {dias.map((d) => {
        const { semana, numero } = cuadradoDe(d)
        return boton(d, <CuadradoFecha semana={semana} numero={numero} marcado={elegido === d} />, `${semana} ${numero}`)
      })}
    </div>
  )
}
