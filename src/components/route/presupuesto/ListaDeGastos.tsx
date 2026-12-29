import type { CSSProperties } from 'react'
import { Icono } from '../../ui/Icono'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { ConHojaDeEliminar } from '../reservas/BotonesDeReserva'
import type { Persona } from '../../../store/useViajeCompartido'
import type { Categoria } from '../../../lib/lineasDelPresupuesto'
import type { LineaPresupuesto } from '../../../lib/presupuesto'
import { CATEGORIA, IconoDeGasto, aspectoDelGasto } from './TarjetaDeGasto'
import { EtiquetaPago } from './EtiquetaPago'
import { CarasMontadas } from './ComoLlevaisElDinero'

const MONO = "'Geist Mono',monospace"

export interface FilaDeLaLista {
  id: string
  nombre: string
  titulo: string
  categoria: Categoria
  abrir: LineaPresupuesto['abrir']['tipo']
  /** El importe grande («312,45 €»). */
  importe: string
  /** Debajo del importe: «Tu parte 156,22 €», «de 312,45 €» o el precio en su moneda. */
  debajo?: string[]
  /** «Pagaste tú» / «Pagó ALI» y para quién es. */
  pago?: string
  para?: Persona[]
  /** Solo lo ve quien lo apuntó: candadito y «Solo lo ves tú». */
  privado?: boolean
  /** «Antes del viaje», «Lunes 18» (Todo junto). */
  dia?: string
  /** «Mi cuenta», el pendiente o el rechazado. */
  nota?: string
  vista?: 'grupo' | 'pendiente' | 'mio' | 'rechazado'
  /** Apuntado a mano (lleva su cruz si se puede). */
  manual?: boolean
  verde?: boolean
  onClick?: () => void
  onQuitar?: () => void
}

export interface GrupoDeGastos {
  id: Categoria
  total: string
  filas: FilaDeLaLista[]
}

function Fila({ f, hueco, raya }: { f: FilaDeLaLista; hueco: boolean; raya: boolean }) {
  const estilo: CSSProperties =
    f.vista === 'pendiente'
      ? { background: '#FFF6DC', border: '1.5px dashed rgba(201,154,68,.7)', borderRadius: 14 }
      : f.verde
        ? { background: 'oklch(0.96 0.035 150)', border: '1.5px solid oklch(0.72 0.1 150)', borderRadius: 14 }
        : raya
          ? { borderTop: '1px solid rgba(28,34,48,.08)' }
          : {}
  return (
    <div
      data-linea-presupuesto={f.nombre}
      data-gasto-fila={f.manual ? f.nombre : undefined}
      data-gasto-vista={f.manual ? (f.vista ?? 'grupo') : undefined}
      data-gasto-editable={f.manual && f.onClick ? '1' : undefined}
      onClick={f.onClick}
      role={f.onClick ? 'button' : undefined}
      tabIndex={f.onClick ? 0 : undefined}
      onKeyDown={f.onClick ? (e) => e.key === 'Enter' && f.onClick?.() : undefined}
      className="flex min-h-[52px] items-center gap-2.5 py-2.5 text-text"
      style={{ ...estilo, cursor: f.onClick ? 'pointer' : undefined, ...(f.vista === 'pendiente' || f.verde ? { padding: '8px' } : null) }}
    >
      <IconoDeGasto categoria={f.categoria} aspecto={aspectoDelGasto(f.categoria, f.nombre, f.abrir)} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="flex min-w-0 items-center gap-1">
          <span data-gasto-titulo className="text-[13.5px] font-semibold leading-[1.3]">{f.titulo}</span>
          {f.privado && (
            <span aria-hidden="true" data-candado-gasto className="flex-none text-text/45">
              <Icono nombre="candado" size={12} />
            </span>
          )}
        </span>
        {f.dia && <span data-gasto-dia className="text-[11.5px] leading-[1.3] text-text/55">{f.dia}</span>}
        {f.privado && <span data-gasto-privado className="text-[11.5px] leading-[1.3] text-text/55">Solo lo ves tú</span>}
        {(f.pago || f.para) && (
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11.5px] text-text/55">
            {f.pago && <EtiquetaPago texto={f.pago} />}
            {f.para && f.para.length > 0 && (
              <span data-linea-para={f.para.length} className="flex items-center gap-1">
                para
                <CarasMontadas personas={f.para} tam={18} max={4} />
              </span>
            )}
          </span>
        )}
        {f.nota &&
          (f.vista === 'pendiente' ? (
            <span data-pendiente className="inline-flex w-fit items-center rounded-full bg-[#F3D59A] px-2 py-[1px] text-[11px] font-semibold text-[#6F4E37]">{f.nota}</span>
          ) : (
            <span data-linea-nota className="text-[11px] leading-[1.3] text-text/55">{f.nota}</span>
          ))}
      </span>
      <span className="flex flex-none flex-col items-end gap-px">
        <span data-linea-importe style={{ font: `600 14px ${MONO}` }}>{f.importe}</span>
        {f.debajo?.map((d) => (
          <span key={d} data-linea-parte className="text-[11px] text-text/55">{d}</span>
        ))}
      </span>
      {f.onQuitar ? (
        // (V86 §1; V123a §5) Borrar siempre pregunta; lo que se toca en la hoja de confirmar no llega a la fila.
        <span className="flex w-6 flex-none justify-center" onClick={(e) => e.stopPropagation()}>
          <ConHojaDeEliminar que={`el gasto «${f.nombre}»`} datos="gasto" aviso="Se borrará de tus gastos y no se puede deshacer." onEliminar={f.onQuitar}>
            {(abrir) => (
              <button type="button" aria-label={`Quitar ${f.nombre}`} onClick={abrir} className="zona-toque flex h-8 w-6 flex-none items-center justify-center rounded-full text-text/40">
                <Icono nombre="cerrar" size={13} />
              </button>
            )}
          </ConHojaDeEliminar>
        </span>
      ) : hueco ? (
        <span className="w-6 flex-none" />
      ) : null}
    </div>
  )
}

/** (V130l §1; Design 16B) Los gastos, juntos por tipo: icono, color, cuántos son y su total; debajo, cada gasto. */
export function ListaDeGastos({ grupos }: { grupos: GrupoDeGastos[] }) {
  return (
    <div className="flex flex-col gap-2.5" data-lista-gastos>
      {grupos.map((g) => {
        const c = CATEGORIA[g.id]
        const hueco = g.filas.some((f) => f.onQuitar)
        return (
          <section key={g.id} data-blk={g.id} data-grupo={g.id} className="flex flex-col rounded-[20px] px-3 pb-1 pt-3" style={ESTILO_TARJETA}>
            <span className="flex items-center gap-2.5 pb-1">
              <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-white" style={{ background: c.color }}>
                <Icono nombre={c.icono} size={16} />
              </span>
              <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                <span style={{ font: "400 21px/1.1 'Instrument Serif',serif" }}>{c.nombre}</span>
                <span data-bloque-cuantos className="text-[12px] text-text/45">{g.filas.length}</span>
              </span>
              <span data-bloque-total style={{ font: `600 14px ${MONO}` }}>{g.total}</span>
              {hueco && <span className="w-6 flex-none" />}
            </span>
            {g.filas.map((f, i) => (
              <Fila key={f.id} f={f} hueco={hueco} raya={i > 0} />
            ))}
          </section>
        )
      })}
    </div>
  )
}
