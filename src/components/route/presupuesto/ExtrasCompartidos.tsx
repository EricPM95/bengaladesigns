import { EtiquetaPago } from './EtiquetaPago'
import { useState, type CSSProperties } from 'react'
import { DetalleDeGasto, ESTILO_DE_GASTO, IconoDeGasto, TituloDeGasto, aspectoDelGasto } from './TarjetaDeGasto'
import { formatoImporte, type Importe } from '../../../lib/dinero'
import { BOTON_ORO } from '../../ui/botonesOro'
import type { BloquePresupuesto, LineaPresupuesto } from '../../../lib/presupuesto'
import type { GastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { Icono } from '../../ui/Icono'
import { HojaAnadirGasto } from './HojaAnadirGasto'
import type { CuentaComun } from './BloqueDinero'
import { ConHojaDeEliminar } from '../reservas/BotonesDeReserva'
import { CajaDeBloque, SUB_DE_LO_TUYO, VACIO_DE_EXTRAS, VACIO_DE_LO_TUYO } from './CajaDeBloque'
import { esCategoriaApuntada, type CategoriaApuntada } from '../../../lib/lineasDelPresupuesto'

const MONO = "'Geist Mono',monospace"

/**
 * LOS «EXTRAS» DE UN VIAJE COMPARTIDO (Tanda 10N, apartado 9; `Piezas/Presupuesto Compartido` 01, 02, 09 y 10). Cada gasto con su cartera en nuestro azul de Extras y, debajo, quién lo pagó:
 *   · del grupo: «Pagó Eric · Para todos» (con la inicial de quien pagó);
 *   · el mío esperando respuesta: en amarillo, con «Pendiente de Eric»;
 *   · solo mío: el ojo tachado y «Solo para ti» (no suma al grupo);
 *   · el que me han rechazado: «Eric prefirió no sumarlo · ahora solo para ti».
 * El que acaban de aceptar se marca en verde un momento. Debajo, [+ Añadir gasto].
 */
export function ExtrasCompartidos({ pagoDe, detalleDe, bloque, gv, moneda, pestana = 'comun', cuenta = 'grupo', partes, soloTuyo = false }: { /** (V130i §2b) «Todo junto» › Mi cuenta. */ soloTuyo?: boolean; pagoDe?: (l: LineaPresupuesto) => string | undefined; detalleDe?: (l: LineaPresupuesto) => string | undefined; /** (V116b) En «Mi cuenta», lo común: mi parte de cada gasto (por id de línea). */ partes?: ReadonlyMap<string, Importe>; bloque: BloquePresupuesto | null; gv: GastosDelViaje; moneda: string; pestana?: 'mia' | 'comun'; cuenta?: CuentaComun }) {
  const resaltado = useGastosCompartidos((s) => s.resaltado)
  const quitar = useGastosCompartidos((s) => s.quitar)
  const removeGastoExtra = useRouteStore((s) => s.removeGastoExtra)
  const [hoja, setHoja] = useState(false)
  const todos = useGastosCompartidos((s) => s.gastos)
  // (Tanda 10N2) Editar un gasto del grupo (quién lo pagó, entre quién, el importe): quien lo añadió, el administrador y quien puede editar.
  const [editando, setEditando] = useState<string | null>(null)
  const gastoEditando = todos.find((g) => g.id === editando) ?? null
  const [error, setError] = useState<string | null>(null)
  // (V113z) EL DINERO SIGUE A «¿PARA QUIÉN?» Y «¿QUIÉN LO HA PAGADO?»: un gasto solo lo ve quien lo apuntó, quien lo pagó y para quien es.
  const lineas = (bloque?.lineas ?? []).filter((l) => {
    const g = todos.find((x) => x.id === l.compartido?.gastoId)
    if (!g || !gv.yoId) return true
    return g.autorId === gv.yoId || Boolean(g.pagadoPor?.includes(gv.yoId)) || !g.entre?.length || g.entre.includes(gv.yoId)
  })
  const admin = gv.nombreAdmin || 'el administrador'

  const puedeQuitar = (l: LineaPresupuesto) => {
    const c = l.compartido
    if (!c) return false
    if (c.gastoId === null) return !gv.esInvitado // un extra anterior a compartir: del administrador
    // (V123a §5) La cruz, solo quien lo añadió o el administrador.
    return c.autorId === gv.yoId || Boolean(gv.personas.find((p) => p.id === gv.yoId)?.esAdmin)
  }
  const puedeEditar = (l: LineaPresupuesto) => {
    const c = l.compartido
    // (10N10) Tocar cualquier gasto abre su hoja: el mío (de Mi cuenta o del grupo) y, si puedo decidir, los del grupo.
    return Boolean(c && c.gastoId && (c.autorId === gv.yoId || (c.vista === 'grupo' && gv.puedeDecidir)))
  }
  const quitarLinea = async (l: LineaPresupuesto) => {
    const c = l.compartido
    if (!c) return
    setError(null)
    if (c.gastoId === null) {
      removeGastoExtra(l.id.replace(/^extra-/, ''))
      return
    }
    const fallo = await quitar(c.gastoId)
    if (fallo) setError(fallo)
  }

  return (
    <>
      <CajaDeBloque grupo="extras" soloTuyo={soloTuyo} sub={soloTuyo ? SUB_DE_LO_TUYO : undefined} vacio={lineas.length === 0 && !error ? (soloTuyo ? VACIO_DE_LO_TUYO : VACIO_DE_EXTRAS) : null} total={bloque ? formatoImporte(bloque.suma) : undefined}>
    <div className="flex flex-none flex-col gap-2" data-blk="extras" data-extras-compartidos>
      {lineas.map((l) => (
        <FilaDeGasto key={l.id} categoria={categoriaDeGasto(todos.find((x) => x.id === l.compartido?.gastoId)?.categoria)} soloTuyo={soloTuyo} parte={partes?.get(l.id) ?? null} pago={pagoDe?.(l)} detalle={detalleDe?.(l)} mia={pestana === 'mia'} linea={l} moneda={moneda} admin={admin} verde={resaltado !== null && l.compartido?.gastoId === resaltado} onQuitar={puedeQuitar(l) ? () => void quitarLinea(l) : undefined} onEditar={puedeEditar(l) ? () => setEditando(l.compartido!.gastoId) : undefined} />
      ))}
      {error && (
        <p role="alert" className="text-[12.5px] text-accent-red">
          {error}
        </p>
      )}
    </div>
      </CajaDeBloque>
      <button type="button" onClick={() => setHoja(true)} data-anadir-gasto className="flex h-[54px] w-full flex-none items-center justify-center gap-2 rounded-[18px] text-[15px] font-semibold" style={BOTON_ORO}>
        <Icono nombre="anadir" size={16} />
        Añadir gasto
      </button>
      {hoja && <HojaAnadirGasto gv={gv} moneda={moneda} pestana={pestana} cuenta={cuenta} onClose={() => setHoja(false)} />}
      {gastoEditando && <HojaAnadirGasto gv={gv} moneda={moneda} pestana={pestana} cuenta={cuenta} editar={gastoEditando} onClose={() => setEditando(null)} />}
    </>
  )
}

const categoriaDeGasto = (c: string | null | undefined): CategoriaApuntada => (esCategoriaApuntada(c) ? c : 'extras')

function FilaDeGasto({ categoria, soloTuyo, linea, moneda, admin, verde, onQuitar, onEditar, parte, mia, pago, detalle }: { categoria: CategoriaApuntada; soloTuyo: boolean; /** «Pagaste tú» / «Pagó ALI» y «200 € entre 4». */ pago?: string; detalle?: string; parte: Importe | null; mia: boolean; linea: LineaPresupuesto; moneda: string; admin: string; verde: boolean; onQuitar?: () => void; onEditar?: () => void }) {
  const vista = linea.compartido?.vista ?? 'grupo'
  const cuenta = vista === 'grupo'
  const fila: CSSProperties =
    vista === 'pendiente'
      ? { background: '#FFF6DC', border: '1.5px dashed rgba(201,154,68,.7)', borderRadius: 16 }
      : verde
        ? { background: 'oklch(0.96 0.035 150)', border: '1.5px solid oklch(0.72 0.1 150)', borderRadius: 16, transition: 'background .4s,border-color .4s' }
        : ESTILO_DE_GASTO
  // (V120g §1) Cada gasto, una línea: sin «pagó X» (eso va en «¿Quién debe a quién?»). En «Mi cuenta», «tu parte» o «solo tuyo».
  const nota = vista !== 'grupo' && !soloTuyo ? 'solo tuyo' : ''
  const importe = parte ?? linea.precio
  return (
    <div className="flex min-h-[52px] items-center gap-2.5 py-2 pl-3 pr-1" style={{ ...fila, cursor: onEditar ? 'pointer' : undefined }} data-gasto-vista={vista} data-gasto-fila={linea.nombre} data-gasto-editable={onEditar ? '1' : undefined} onClick={onEditar} role={onEditar ? 'button' : undefined} aria-label={onEditar ? `Editar ${linea.nombre}` : undefined}>
      <IconoDeGasto categoria={categoria} aspecto={aspectoDelGasto(categoria, linea.nombre)} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <TituloDeGasto nombre={linea.nombre} />
        <DetalleDeGasto detalle={detalle} pago={pago ? <EtiquetaPago texto={pago} /> : null} pagoPrimero={!mia} />
        {vista === 'pendiente' ? (
          <span data-pendiente className="inline-flex w-fit items-center rounded-full bg-[#F3D59A] px-2 py-[1px] text-[11px] font-semibold text-[#6F4E37]">
            Pendiente de {admin}
          </span>
        ) : vista === 'rechazado' ? (
          <span className="text-[11px] text-text/55">{admin} prefirió no sumarlo · ahora solo para ti</span>
        ) : null}
      </span>
      {nota && vista !== 'pendiente' && <span data-gasto-nota className="flex-none text-[12px] text-text/55">{nota}</span>}
      <span className="flex flex-none flex-col items-end gap-px" style={{ opacity: cuenta || mia || soloTuyo ? 1 : 0.5 }}>
        <span style={{ font: `600 13px ${MONO}` }}>{parte ? formatoImporte(importe) : linea.enMonedaViajero && linea.precio.currency !== moneda ? `≈ ${formatoImporte(linea.enMonedaViajero)}` : formatoImporte(linea.precio)}</span>
        {!parte && linea.precio.currency !== moneda && (
          <span className="text-text/55" style={{ font: `500 11px ${MONO}` }}>
            {linea.enMonedaViajero ? formatoImporte(linea.precio) : 'Sin cambio a tu moneda'}
          </span>
        )}
      </span>
      {onQuitar ? (
        // (V86 §1) Borrar siempre pregunta: la hoja de confirmar de siempre.
        // (V123a §5) Lo que se toca en la hoja de confirmar no llega a la fila (si llegaba, abría «Editar gasto» debajo).
        <span className="flex flex-none" onClick={(e) => e.stopPropagation()}>
        <ConHojaDeEliminar que={`el gasto «${linea.nombre}»`} datos="gasto" aviso="Se borrará de tus gastos y no se puede deshacer." onEliminar={onQuitar}>
          {(abrir) => (
            <button type="button" aria-label={`Quitar ${linea.nombre}`} onClick={abrir} className="zona-toque flex h-9 w-9 flex-none items-center justify-center rounded-full text-text/45 hover:bg-[#EDE4D3]">
              <Icono nombre="cerrar" size={13} />
            </button>
          )}
        </ConHojaDeEliminar>
        </span>
      ) : (
        <span className="w-2 flex-none" />
      )}
    </div>
  )
}
