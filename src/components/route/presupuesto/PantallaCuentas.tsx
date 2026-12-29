import { useState } from 'react'
import { resumenDeDeudas } from '../../../lib/resumenDeDeudas'
import { CarasMontadas } from './ComoLlevaisElDinero'
import { useHuecoAlFinal } from '../../propuesta/BotonDePropuesta'
import { createPortal } from 'react-dom'
import { formatoImporte, type Importe } from '../../../lib/dinero'
import { esMiLado, ladoDe, ladoParaMi, nombreDelLado, quienPago, type LadosDeCuentas } from '../../../lib/frasesDeCuentas'
import { HojaCuantoPagado } from './HojaCuantoPagado'
import { deCentimos, type LineaDeDeuda, type PagoMarcado } from '../../../lib/cuentasGrupo'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { useGastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { Icono } from '../../ui/Icono'
import { IconoDeGasto, aspectoDelGasto } from './TarjetaDeGasto'
import { categoriaDeAportacion } from '../../../lib/lineasDelPresupuesto'
import { CaraDePersona } from '../../compartir/CarasDelViaje'

const MONO = "'Geist Mono',monospace"
const ojo = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const }

const dinero = (centimos: number, texto: (centimos: number) => string) => texto(centimos)

type Cuentas = ReturnType<typeof useCuentasDelGrupo>

/** (V129n) Un lado que debe (una persona, o su grupo de «Pago compartido»), con un bloque por cada persona a la que debe o ya ha pagado. */
export interface DeudaDeUnLado {
  id: string
  /** Lo que le falta por pagar (céntimos). */
  falta: number
  bloques: { acreedorId: string; falta: number; original: number; porque: LineaDeDeuda[]; pagos: PagoMarcado[] }[]
}

/** Quién debe, con su porqué; primero quien más debe y al final quien ya está en paz. Puro. */
export function deudasPorLado(cuentas: Pick<Cuentas['cuentas'], 'pendientes' | 'originales' | 'pagados' | 'grupos'>): DeudaDeUnLado[] {
  const de = (id: string) => ladoDe(cuentas, id)[0]
  const lados = new Map<string, DeudaDeUnLado>()
  const bloque = (deudor: string, acreedor: string) => {
    const lado = lados.get(deudor) ?? { id: deudor, falta: 0, bloques: [] }
    lados.set(deudor, lado)
    let b = lado.bloques.find((x) => x.acreedorId === acreedor)
    if (!b) {
      b = { acreedorId: acreedor, falta: 0, original: 0, porque: [], pagos: cuentas.pagados.filter((p) => de(p.deudorId) === deudor && de(p.acreedorId) === acreedor) }
      lado.bloques.push(b)
    }
    return { lado, b }
  }
  for (const x of cuentas.pendientes) {
    const { lado, b } = bloque(x.deudorId, x.acreedorId)
    b.falta = x.centimos
    b.porque = x.porque ?? []
    lado.falta += x.centimos
  }
  for (const x of cuentas.originales) {
    const hay = cuentas.pagados.some((p) => de(p.deudorId) === x.deudorId && de(p.acreedorId) === x.acreedorId)
    if (!hay && !cuentas.pendientes.some((p) => p.deudorId === x.deudorId && p.acreedorId === x.acreedorId)) continue
    const { b } = bloque(x.deudorId, x.acreedorId)
    b.original = x.centimos
    b.porque = x.porque ?? []
  }
  for (const l of lados.values()) l.bloques.sort((a, b) => Number(a.falta === 0) - Number(b.falta === 0))
  return [...lados.values()].sort((a, b) => b.falta - a.falta)
}

const nombreDe = (lados: LadosDeCuentas, id: string) => nombreDelLado(lados, id)

function CarasDeLado({ c, lados, id, tam, borde }: { c: Cuentas; lados: LadosDeCuentas; id: string; tam: number; borde: string }) {
  return (
    <span aria-hidden="true" className="flex flex-none items-center">
      {ladoDe(lados, id).map((p, i) => {
        const persona = c.personas.find((x) => x.id === p)
        return persona ? (
          <span key={p} style={{ marginLeft: i ? -14 : 0 }}>
            <CaraDePersona persona={persona} tam={tam} tono={i} borde={borde} />
          </span>
        ) : null
      })}
    </span>
  )
}

/** La fila «PEPE debe · 135 €» de la lista; la mía dice «TÚ». */
function FilaDeQuienDebe({ c, lados, lado, onAbrir }: { c: Cuentas; lados: LadosDeCuentas; lado: DeudaDeUnLado; onAbrir: () => void }) {
  const varios = ladoDe(lados, lado.id).length > 1
  const mio = esMiLado(lados, lado.id)
  const paz = lado.falta === 0
  const salio = ladoDe(lados, lado.id).some((p) => c.personas.find((x) => x.id === p)?.salio)
  const verbo = mio ? (varios ? (paz ? 'estáis en paz' : 'debéis') : paz ? 'estás en paz' : 'debes') : varios ? (paz ? 'están en paz' : 'deben') : paz ? 'está en paz' : 'debe'
  return (
    <button type="button" onClick={onAbrir} data-debe={lado.id} className="flex w-full flex-none items-center gap-3 rounded-[18px] bg-[#FFFDF8] px-3.5 py-3 text-left text-text" style={ESTILO_TARJETA}>
      <CarasDeLado c={c} lados={lados} id={lado.id} tam={40} borde="#fff" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span data-cuentas-resumen className="text-[15px] leading-[1.25]">
          <span className="font-bold">{ladoParaMi(lados, lado.id)}</span> {verbo}
        </span>
        {salio && <span data-ya-no-esta className="w-fit rounded-full bg-[#EDE8DE] px-2 py-0.5 text-[10.5px] font-semibold text-text/60">Ya no está en el viaje</span>}
      </span>
      {!paz && (
        <span data-saldo={-lado.falta} className="flex-none rounded-full px-3 py-1" style={{ background: 'oklch(0.95 0.03 15)', color: 'oklch(0.47 0.17 15)', font: `600 13px ${MONO}` }}>
          {dinero(lado.falta, c.texto)}
        </span>
      )}
      <span className="flex-none text-text/45">
        <Icono nombre="adelante" size={14} />
      </span>
    </button>
  )
}

/** (V130h §2; dibujo 6 y 6B) En la cuenta común, UNA sola fila: «¿Quién debe a quién? · 5 pagos pendientes ›»; todo pagado, en verde, «Estáis en paz». La lista va dentro. */
export function TarjetaCuentas({ onAbrir }: { onAbrir: () => void }) {
  const c = useCuentasDelGrupo()
  const gv = useGastosDelViaje()
  if (!c.compartido || !c.cuentas.hayGastos) return null
  const r = resumenDeDeudas(c.cuentas, gv.yoId, c.nombreDe, c.texto)
  const enPaz = r.variante === 'en-paz'
  const verde = 'oklch(0.42 0.1 150)'
  const rojo = 'oklch(0.47 0.17 15)'
  const color = { debes: rojo, 'te-deben': verde, grupo: 'rgba(28,34,48,.6)' } as const
  const caras = r.caras.flatMap((id) => c.personas.filter((p) => p.id === id))
  return (
    <button type="button" onClick={onAbrir} data-tarjeta-cuentas data-en-paz={enPaz ? '1' : '0'} data-cuentas-variante={r.variante} className="flex w-full flex-none items-center gap-3 rounded-[18px] px-3.5 py-3 text-left text-text" style={enPaz ? { background: 'oklch(0.96 0.035 150)', border: '1px solid oklch(0.82 0.07 150)' } : { background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.6)' }}>
      <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full" style={enPaz ? { background: 'oklch(0.9 0.06 150)', color: verde } : { background: r.variante === 'te-deben' ? 'oklch(0.95 0.035 150)' : r.variante === 'debes' ? 'oklch(0.95 0.03 15)' : '#F2EBDD', color: r.variante === 'te-deben' ? verde : r.variante === 'debes' ? rojo : '#8A6420' }}>
        <Icono nombre={enPaz ? 'hecho' : 'compartido'} size={17} grosor={enPaz ? 2.6 : undefined} />
      </span>
      <span data-cuentas-resumen className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-bold" style={enPaz ? { color: verde } : undefined}>{enPaz ? 'Estáis en paz' : '¿Quién debe a quién?'}</span>
        {!enPaz && (
          <span data-pagos-pendientes className="text-[12px] font-semibold leading-[1.35]">
            {r.partes.map((p, i) => (
              <span key={p.texto} style={{ color: color[p.tono] }}>{i > 0 ? ' · ' : ''}{p.texto}</span>
            ))}
          </span>
        )}
      </span>
      {caras.length > 0 && <CarasMontadas personas={caras} tam={22} />}
      {!enPaz && <span className="flex-none text-text/45"><Icono nombre="adelante" size={14} /></span>}
    </button>
  )
}

/**
 * (V129n) «¿Quién debe a quién?»: la lista de quien debe (y, al final, quien ya está en paz) y, al tocar a alguien, un bloque por cada persona a la que debe, con el porqué gasto a gasto y [Ya está pagado].
 * [Ya está pagado] lo ve quien COBRA; si quien cobra no tiene la app, quien DEBE; y quien administra el viaje, siempre.
 */
export function PantallaCuentas({ onCerrar, persona = null }: { onCerrar: () => void; persona?: string | null }) {
  const huecoAlFinal = useHuecoAlFinal(32) // (Tanda 10N4 §0b) hueco para el lápiz y los logros
  const c = useCuentasDelGrupo()
  const gv = useGastosDelViaje()
  const marcarPago = useGastosCompartidos((s) => s.marcarPago)
  const deshacerPago = useGastosCompartidos((s) => s.deshacerPago)
  const [viendo, setViendo] = useState<string | null>(persona)
  const [error, setError] = useState<string | null>(null)
  const [enCurso, setEnCurso] = useState<string | null>(null)
  const [pagando, setPagando] = useState<{ deudorId: string; acreedorId: string; centimos: number } | null>(null)
  const { cuentas, moneda } = c
  const lados: LadosDeCuentas = { grupos: cuentas.grupos, yoId: gv.yoId, nombreDe: c.nombreDe }
  const todos = deudasPorLado(cuentas)
  const lado = viendo ? (todos.find((l) => l.id === ladoDe(lados, viendo)[0]) ?? null) : null
  const salidos = Object.values(useRouteStore((s) => s.route?.salieron) ?? {}).map((s) => s.nombre.toUpperCase())
  const adminId = c.personas.find((x) => x.esAdmin)?.id ?? null
  const soyAdmin = Boolean(adminId) && gv.yoId === adminId
  const sinCuenta = (id: string) => Boolean(gv.personas.find((p) => p.id === id)?.sinJutrip)
  const puede = (deudorId: string, acreedorId: string) => c.puedeMarcarPagos && (soyAdmin || esMiLado(lados, acreedorId) || (ladoDe(lados, acreedorId).every(sinCuenta) && esMiLado(lados, deudorId)))

  const marcar = async (deudorId: string, acreedorId: string, importe: Importe) => {
    setEnCurso(`${deudorId}>${acreedorId}`)
    setError(null)
    const fallo = await marcarPago({ deudorId, acreedorId, importe })
    setEnCurso(null)
    if (fallo) setError(fallo)
  }
  const deshacer = async (ids: string[]) => {
    setError(null)
    for (const id of ids) {
      const fallo = await deshacerPago(id)
      if (fallo) return setError(fallo)
    }
  }
  const atras = () => (lado && !persona ? setViendo(null) : onCerrar())

  return createPortal(
    <div className="map-cover-overlay fixed inset-0 z-[85] flex flex-col bg-marmol" role="dialog" aria-modal="true" aria-labelledby="titulo-cuentas" data-pantalla-cuentas data-flotantes>
      <div className="flex flex-none items-center gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
        <button type="button" onClick={atras} aria-label="Atrás" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#FFFDF8] text-text shadow-[0_1px_2px_rgba(28,34,48,.08)]">
          <Icono nombre="atras" size={18} />
        </button>
        <span id="titulo-cuentas" className="min-w-0" style={{ font: "400 27px/1 'Instrument Serif',serif" }}>
          ¿Quién debe a quién?
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-2 md:px-8" style={{ paddingBottom: huecoAlFinal }}>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5">
          {lado ? (
            <PersonaQueDebe c={c} lados={lados} lado={lado} puede={puede} enCurso={enCurso} onPagar={setPagando} onDeshacer={deshacer} />
          ) : (
            <>
              {todos.map((l) => (
                <FilaDeQuienDebe key={l.id} c={c} lados={lados} lado={l} onAbrir={() => setViendo(l.id)} />
              ))}
              {todos.length === 0 && (
                <div data-en-paz className="flex flex-none flex-col items-center gap-3 rounded-[22px] px-4 py-6" style={{ background: 'linear-gradient(180deg,oklch(0.97 0.03 150),oklch(0.94 0.04 150))', border: '1px solid oklch(0.82 0.07 150)' }}>
                  <span className="flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: 'oklch(0.5 0.12 150)' }}>
                    <Icono nombre="hecho" size={26} grosor={2.4} />
                  </span>
                  <span style={{ font: "400 28px/1 'Instrument Serif',serif" }}>{cuentas.hayGastos ? 'Estáis en paz' : 'Todavía no hay gastos del grupo'}</span>
                </div>
              )}
              {/* (V121b §1) Quien se quitó y ya está en paz no vuelve a salir. */}
              {salidos.length > 0 && cuentas.enPaz && (
                <span data-ya-no-sale className="text-center text-[13px] font-semibold" style={{ color: 'oklch(0.36 0.09 150)' }}>
                  {salidos.join(' y ')} ya no {salidos.length === 1 ? 'sale' : 'salen'} en las cuentas
                </span>
              )}

              {c.aproximado && <span data-cuentas-aproximado className="px-1 text-[11.5px] leading-[1.4] text-text/55">Las cuentas se llevan en euros; aquí las ves en {c.monedaVista} con el cambio del día (≈).</span>}
              {c.sinCambio.length > 0 && (<div data-cuentas-sin-cambio role="status" className="flex flex-none flex-col gap-1 rounded-[14px] border border-text/[.12] bg-[#FFFDF8] px-3.5 py-3"><span className="text-[13px] font-semibold text-text">Fuera de las cuentas, sin cambio a tu moneda</span>{c.sinCambio.map((x) => (<span key={x.id} className="text-[12.5px] leading-[1.4] text-text/70">{x.nombre} · {formatoImporte(x.precio)} · Sin cambio a tu moneda, se cuenta aparte</span>))}</div>)}
              {c.duplicados.length > 0 && (
                <div data-aviso-duplicado role="status" className="flex flex-none flex-col gap-1 rounded-[14px] px-3.5 py-3" style={{ background: '#FFF6DC', border: '1px solid rgba(201,154,68,.5)' }}>
                  <span className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: '#6F4E37' }}>
                    <Icono nombre="alerta" size={15} /> Puede que algo esté contado dos veces
                  </span>
                  {c.duplicados.map((d) => (
                    <span key={d.linea} className="text-[12.5px] leading-[1.4] text-text/70">
                      «{d.linea}» ({dinero(d.centimos, c.texto)}) ya entra solo desde RESERVAS y también está apuntado como gasto del grupo: «{d.gasto}». Quita uno de los dos.
                    </span>
                  ))}
                </div>
              )}

            </>
          )}

          {error && (
            <p role="alert" className="text-[12.5px] text-accent-red">
              {error}
            </p>
          )}
        </div>
      </div>
      {pagando && (
        <HojaCuantoPagado
          caras={[<CarasDeLado key="a" c={c} lados={lados} id={pagando.deudorId} tam={32} borde="#fff" />, <CarasDeLado key="b" c={c} lados={lados} id={pagando.acreedorId} tam={32} borde="#fff" />]}
          titulo={esMiLado(lados, pagando.acreedorId) ? '¿Cuánto te ha pagado?' : esMiLado(lados, pagando.deudorId) ? `¿Cuánto le has pagado a ${nombreDe(lados, pagando.acreedorId)}?` : `¿Cuánto le ha pagado a ${nombreDe(lados, pagando.acreedorId)}?`}
          debia={deCentimos(pagando.centimos, moneda)}
          frase={esMiLado(lados, pagando.acreedorId) ? `Te debía ${c.texto(pagando.centimos)}. Si te paga menos, el resto queda pendiente.` : esMiLado(lados, pagando.deudorId) ? `Le debías ${c.texto(pagando.centimos)}. Si le pagas menos, el resto queda pendiente.` : `Le debía ${c.texto(pagando.centimos)}. Si le paga menos, el resto queda pendiente.`}
          onGuardar={(importe) => void marcar(pagando.deudorId, pagando.acreedorId, importe)}
          onClose={() => setPagando(null)}
        />
      )}
    </div>,
    document.body,
  )
}

/** (V130h §4; dibujos 2 y 2B) Lo que debe una persona: un bloque por cada persona a la que debe, con UNA sola lista de gastos (lo que pagó la otra, restando) y el total. */
function PersonaQueDebe({ c, lados, lado, puede, enCurso, onPagar, onDeshacer }: { c: Cuentas; lados: LadosDeCuentas; lado: DeudaDeUnLado; puede: (deudorId: string, acreedorId: string) => boolean; enCurso: string | null; onPagar: (x: { deudorId: string; acreedorId: string; centimos: number }) => void; onDeshacer: (ids: string[]) => Promise<void> }) {
  const nombre = nombreDe(lados, lado.id)
  const varios = ladoDe(lados, lado.id).length > 1
  const mio = esMiLado(lados, lado.id)
  const pendientes = lado.bloques.filter((b) => b.falta > 0)
  const titulo = lado.falta === 0 ? (mio ? (varios ? 'Estáis en paz' : 'Estás en paz') : `${nombre} ${varios ? 'están' : 'está'} en paz`) : `${mio ? (varios ? 'Debéis' : 'Debes') : varios ? 'Deben' : 'Debe'} ${dinero(lado.falta, c.texto)}`
  const sub = lado.falta === 0 ? (mio ? 'No debes nada a nadie' : `No ${varios ? 'deben' : 'debe'} nada a nadie`) : `a ${pendientes.length} ${pendientes.length === 1 ? 'persona' : 'personas'}`
  return (
    <>
      <div data-persona-que-debe={lado.id} className="mb-1 flex flex-none items-center gap-3.5 rounded-[24px] bg-[#1C2230] px-4 py-4 text-[#FFFDF8]">
        <CarasDeLado c={c} lados={lados} id={lado.id} tam={58} borde="#E9C77A" />
        <span className="flex min-w-0 flex-col gap-1">
          <span style={{ ...ojo, color: '#E9C77A' }}>{ladoParaMi(lados, lado.id)}</span>
          <span data-le-faltan style={{ font: "400 29px/1.05 'Instrument Serif',serif" }}>{titulo}</span>
          <span data-a-cuantas className="text-[12.5px] leading-[1.3] text-[#E9C77A]/85">{sub}</span>
        </span>
      </div>

      {lado.bloques.map((b) => {
        const acreedor = nombreDe(lados, b.acreedorId)
        const aMi = esMiLado(lados, b.acreedorId)
        const pagado = b.falta === 0
        const importe = pagado ? b.original : b.falta
        const yaPagado = b.pagos.reduce((t, p) => t + p.centimos, 0)
        // Un gasto, una línea (con «Pago compartido» puede haber varias partes del mismo).
        const lineas = [...b.porque.reduce((m, l) => m.set(l.id, { ...l, centimos: (m.get(l.id)?.centimos ?? 0) + l.centimos }), new Map<string, LineaDeDeuda>()).values()].sort((x, y) => Number(x.centimos < 0) - Number(y.centimos < 0))
        const marca = puede(lado.id, b.acreedorId)
        const grande = <b>{dinero(importe, c.texto)}</b>
        return (
          <div key={b.acreedorId} data-bloque-deuda={b.acreedorId} data-pagado={pagado ? '1' : '0'} className="flex flex-none flex-col gap-2.5 rounded-[20px] px-3.5 py-3.5" style={pagado ? { background: 'oklch(0.95 0.035 150)', border: '1px solid oklch(0.82 0.07 150)' } : { ...ESTILO_TARJETA, background: '#FFFDF8' }}>
            <span className="flex items-center gap-2.5" style={pagado ? { color: 'oklch(0.42 0.1 150)' } : undefined}>
              <CarasDeLado c={c} lados={lados} id={b.acreedorId} tam={36} borde="#fff" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="opacity-60" style={ojo}>{aMi ? 'A ti' : `A ${acreedor}`}</span>
                <span data-frase-deuda className="text-[14.5px] font-semibold leading-[1.3]">
                  {aMi ? (
                    <>{nombre} {varios ? 'te deben' : 'te debe'} {grande}</>
                  ) : mio ? (
                    <>{varios ? 'Debéis' : 'Debes'} {grande} a {acreedor}</>
                  ) : (
                    <>{nombre} {varios ? 'deben' : 'debe'} {grande} a {acreedor}</>
                  )}
                </span>
              </span>
            </span>
            {lineas.length > 0 && (
              <span data-porque className="flex flex-col gap-1.5 rounded-[14px] p-2" style={{ background: pagado ? 'rgba(255,255,255,.55)' : '#F7F2E7' }}>
                {lineas.map((l) => {
                  const a = c.aportaciones.find((x) => x.id === l.id)
                  const entre = a?.entre.length ?? 0
                  return (
                    <span key={l.id} data-linea-deuda={l.nombre} className="flex items-center gap-2.5 rounded-[12px] bg-[#FFFDF8] px-2.5 py-2">
                      <IconoDeGasto categoria={a ? categoriaDeAportacion(a) : 'extras'} aspecto={aspectoDelGasto(a ? categoriaDeAportacion(a) : 'extras', l.nombre)} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-[13px] font-semibold leading-[1.3] text-text">{l.nombre}</span>
                        <span className="text-[11.5px] leading-[1.3] text-text/55">
                          {quienPago(lados.yoId, a?.pagan ?? [l.pagadorId], c.nombreDe)} · {dinero(l.total, c.texto)}{entre > 1 ? ` entre ${entre}` : ''}
                        </span>
                      </span>
                      <span className="flex-none text-text" style={{ font: `600 13px ${MONO}` }}>{l.centimos < 0 ? '−' : ''}{dinero(Math.abs(l.centimos), c.texto)}</span>
                    </span>
                  )
                })}
                {!pagado && yaPagado > 0 && (
                  <span data-ya-pagado-antes className="flex items-baseline justify-between gap-3 px-2.5 text-[12px] text-text/60">
                    <span>Ya pagado</span>
                    <span className="flex-none text-text" style={{ font: `600 12px ${MONO}` }}>−{dinero(yaPagado, c.texto)}</span>
                  </span>
                )}
                <span data-total-deuda className="flex items-baseline justify-between gap-3 border-t border-text/10 px-2.5 pt-1.5 text-[13px] font-bold text-text">
                  <span>Total</span>
                  <span className="flex-none" style={{ font: `700 13px ${MONO}` }}>{dinero(importe, c.texto)}</span>
                </span>
              </span>
            )}
            {pagado ? (
              <>
                <span data-pago-linea="pagado" className="flex h-11 items-center justify-center gap-2 rounded-[14px] text-[13.5px] font-bold" style={{ background: 'oklch(0.9 0.05 150)', color: 'oklch(0.36 0.09 150)' }}>
                  <Icono nombre="hecho" size={14} grosor={2.6} /> Pagado
                </span>
                {marca && b.pagos.length > 0 && (
                  <button type="button" data-pago-deshacer onClick={() => void onDeshacer(b.pagos.map((p) => p.id))} className="zona-toque self-center text-[12px] font-semibold text-text/55 underline">
                    Deshacer
                  </button>
                )}
              </>
            ) : (
              marca && (
                <button type="button" data-ya-pagado disabled={enCurso === `${lado.id}>${b.acreedorId}`} onClick={() => onPagar({ deudorId: lado.id, acreedorId: b.acreedorId, centimos: b.falta })} className="zona-toque h-11 w-full flex-none rounded-[14px] text-[13.5px] font-bold btn-claro">
                  Ya está pagado
                </button>
              )
            )}
          </div>
        )
      })}
    </>
  )
}
