import { useState } from 'react'
import { nombreVisible } from '../../../lib/nombrePersona'
import { useHuecoAlFinal } from '../../propuesta/BotonDePropuesta'
import { createPortal } from 'react-dom'
import { formatoImporte, type Importe } from '../../../lib/dinero'
import { esMiLado, fraseDeDeuda, ladoDe, nombreDelLado, type LadosDeCuentas } from '../../../lib/frasesDeCuentas'
import { HojaCuantoPagado } from './HojaCuantoPagado'
import { esNino } from '../../../lib/quienVa'
import { deCentimos } from '../../../lib/cuentasGrupo'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { useGastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { HojaAbajo, ojoStyle } from '../reservas/HojaAbajo'
import { Icono } from '../../ui/Icono'
import { ParaQuienConNombres, preguntaDeReserva } from './ParaQuien'
import { CaraDePersona } from '../../compartir/CarasDelViaje'

const MONO = "'Geist Mono',monospace"
const ojo = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const }

/**
 * LA TARJETA «¿Quién debe a quién?» del presupuesto (V116b, Design «Presupuesto» C2): una línea con LO MÍO y la flecha; la lista completa está dentro. Solo en un viaje compartido y con gastos comunes.
 * (V122 §4, dibujo 6B) Cuando me deben, UNA TARJETA POR PERSONA («ALI te debe 70 €», «PEPE te debe 70 €»), nunca una sola frase.
 */
export function TarjetaCuentas({ onAbrir }: { onAbrir: () => void }) {
  const c = useCuentasDelGrupo()
  const gv = useGastosDelViaje()
  if (!c.compartido || !c.cuentas.hayGastos) return null
  const paz = c.cuentas.enPaz
  const yo = c.cuentas.personas.find((p) => p.id === gv.yoId)
  const saldo = paz ? 0 : (yo?.saldo ?? 0)
  // (V124g §4) TODAS las deudas del viaje, también las que no son mías; las mías, primero.
  const lados: LadosDeCuentas = { grupos: c.cuentas.grupos, yoId: gv.yoId, nombreDe: c.nombreDe }
  const lineas = paz || c.cuentas.pendientes.length === 0
    ? [{ clave: 'mio', texto: paz ? 'Estáis en paz' : saldo < 0 ? `Debes ${c.texto(-saldo)}` : 'Estás en paz', signo: paz ? 0 : Math.sign(saldo) }]
    : c.cuentas.pendientes
        .map((x) => ({ clave: `${x.deudorId}>${x.acreedorId}`, ...fraseDeDeuda(lados, x.deudorId, x.acreedorId, c.texto(x.centimos)) }))
        .sort((a, b) => Number(a.signo === 0) - Number(b.signo === 0))
  return (
    <>
      {lineas.map((l) => {
        const tono = l.signo < 0 ? { fondo: 'oklch(0.95 0.03 15)', color: 'oklch(0.47 0.17 15)' } : l.signo === 0 && !paz ? { fondo: '#EDE8DE', color: 'rgba(28,34,48,.7)' } : { fondo: 'oklch(0.95 0.035 150)', color: 'oklch(0.42 0.1 150)' }
        return (
          <button
            key={l.clave}
            type="button"
            onClick={onAbrir}
            data-tarjeta-cuentas
            data-en-paz={paz ? '1' : '0'}
            className="flex w-full flex-none items-center gap-3 rounded-[18px] bg-[#FFFDF8] px-3.5 py-3 text-left text-text"
            style={{ border: '1.5px solid rgba(181,138,46,.6)', boxShadow: '0 1px 2px rgba(28,34,48,.05)' }}
          >
            <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[19px] font-bold leading-none" style={{ background: tono.fondo, color: tono.color }}>
              {l.signo > 0 ? '+' : l.signo < 0 ? '−' : <Icono nombre={paz ? 'hecho' : 'flecha'} size={17} grosor={2.6} />}
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[11.5px] font-semibold text-text/50">¿Quién debe a quién?</span>
              <span data-cuentas-resumen className="text-[15.5px] font-bold leading-[1.2]" style={{ color: tono.color }}>
                {l.texto}
              </span>
            </span>
            <span className="flex-none text-text/45">
              <Icono nombre="adelante" size={14} />
            </span>
          </button>
        )
      })}
    </>
  )
}

const dinero = (centimos: number, texto: (centimos: number) => string) => texto(centimos)
const conSigno = (centimos: number, texto: (centimos: number) => string) => (centimos > 0 ? `+${dinero(centimos, texto)}` : centimos < 0 ? `−${dinero(-centimos, texto)}` : dinero(0, texto))

const tonoDeSaldo = (saldo: number) => (saldo > 0 ? { fondo: 'oklch(0.96 0.035 150)', color: 'oklch(0.36 0.09 150)' } : saldo < 0 ? { fondo: 'oklch(0.95 0.03 25)', color: 'oklch(0.45 0.16 25)' } : { fondo: '#EDE8DE', color: 'rgba(28,34,48,.6)' })

const diaDePago = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '')

/**
 * (V116b, Design «Presupuesto» D, E y F) Sin estar en paz: total y «a cada uno», cada persona con lo que ha pagado y su saldo, «Para quedar en paz» y «Pagos hechos». En paz: la tarjeta verde «Estáis en paz» y los pagos hechos; la lista de saldos se esconde (vuelve con un gasto nuevo).
 *
 * LA PANTALLA «CUENTAS DEL GRUPO» (Tanda 10N2, `Piezas/Cuentas Grupo` 04, 05 y 06): el total, cada persona con lo que ha pagado, lo que le toca y su saldo (verde con «+», rojo con «−», «0 € ✓»), y «Para quedar en paz»,
 * lo mínimo de pagos para dejar a todos a cero, cada uno con [Ya está pagado]. Lo marcado queda en verde con «✓ Pagado» (y se puede deshacer). Lo ve todo el grupo; marca quien paga, quien cobra, el administrador y
 * quien puede editar. En directo (la lee `GastosCompartidosHost`).
 */
export function PantallaCuentas({ onCerrar }: { onCerrar: () => void }) {
  const huecoAlFinal = useHuecoAlFinal(32) // (Tanda 10N4 §0b) hueco para el lápiz y los logros
  const c = useCuentasDelGrupo()
  const gv = useGastosDelViaje()
  const marcarPago = useGastosCompartidos((s) => s.marcarPago)
  const deshacerPago = useGastosCompartidos((s) => s.deshacerPago)
  const [error, setError] = useState<string | null>(null)
  const [enCurso, setEnCurso] = useState<string | null>(null)
  const [cambiando, setCambiando] = useState<string | null>(null)
  const { cuentas, moneda } = c
  const enPaz = cuentas.enPaz && cuentas.hayGastos
  // (V124g §2-3) Las deudas, por grupos y en segunda persona lo mío (lo mío, primero).
  const lados: LadosDeCuentas = { grupos: cuentas.grupos, yoId: gv.yoId, nombreDe: c.nombreDe }
  const esMia = (x: { deudorId: string; acreedorId: string }) => esMiLado(lados, x.deudorId) || esMiLado(lados, x.acreedorId)
  const pendientes = [...cuentas.pendientes].sort((a, b) => Number(esMia(b)) - Number(esMia(a)))
  const [pagando, setPagando] = useState<{ deudorId: string; acreedorId: string; centimos: number } | null>(null)
  const salidos = Object.values(useRouteStore((s) => s.route?.salieron) ?? {}).map((s) => s.nombre.toUpperCase())
  // (Tanda 10N3) Lo que entra solo desde RESERVAS (alojamiento y coche) y quién puede cambiar su «¿Para quién es?»: el administrador.
  const adminId = c.personas.find((x) => x.esAdmin)?.id ?? null
  const soyAdmin = Boolean(adminId) && gv.yoId === adminId
  const entranSolas = c.aportaciones.filter((a) => a.origen === 'alojamiento' || a.origen === 'coche')
  const cambiandoLinea = entranSolas.find((a) => a.clave === cambiando) ?? null
  // (V124g §3) Lo marca quien cobra. Por quien no tiene la app (no puede), quien puede editar.
  const sinCuenta = (id: string) => Boolean(gv.personas.find((p) => p.id === id)?.sinJutrip)
  const puede = (acreedorId: string) => c.puedeMarcarPagos && (esMiLado(lados, acreedorId) || (ladoDe(lados, acreedorId).every(sinCuenta) && gv.puedeDecidir))
  const quienes = cuentas.personas.length
  const grupos = new Set(cuentas.personas.map((p) => ladoDe(lados, p.id)[0])).size
  // (V120g §2) Con niños en el viaje, el reparto es entre adultos.
  const cadaQuien = gv.personas.some(esNino) ? 'cada adulto' : 'cada uno'

  const marcar = async (deudorId: string, acreedorId: string, importe: Importe) => {
    setEnCurso(`${deudorId}>${acreedorId}`)
    setError(null)
    const fallo = await marcarPago({ deudorId, acreedorId, importe })
    setEnCurso(null)
    if (fallo) setError(fallo)
  }
  const deshacer = async (id: string) => {
    setEnCurso(id)
    setError(null)
    const fallo = await deshacerPago(id)
    setEnCurso(null)
    if (fallo) setError(fallo)
  }

  return createPortal(
    <div className="map-cover-overlay fixed inset-0 z-[85] flex flex-col bg-marmol" role="dialog" aria-modal="true" aria-labelledby="titulo-cuentas" data-pantalla-cuentas data-flotantes>
      <div className="flex flex-none items-center gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
        <button type="button" onClick={onCerrar} aria-label="Atrás" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#FFFDF8] text-text shadow-[0_1px_2px_rgba(28,34,48,.08)]">
          <Icono nombre="atras" size={18} />
        </button>
        <span className="flex min-w-0 flex-col gap-1">
          <span id="titulo-cuentas" style={{ font: "400 27px/1 'Instrument Serif',serif" }}>
            ¿Quién debe a quién?
          </span>
          <span style={{ ...ojo, color: '#8A6420' }}>
            {quienes} {quienes === 1 ? 'persona' : 'personas'}
            {cuentas.grupos.length > 0 ? ` · ${grupos} grupos` : cuentas.aPartesIguales ? ' · a partes iguales' : ''}
          </span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-2 md:px-8" style={{ paddingBottom: huecoAlFinal }}>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5">
          {!enPaz && (
            <div data-cuentas-total className="flex flex-none items-stretch justify-between gap-3 rounded-[20px] bg-[#1C2230] px-4 py-3.5 text-[#FFFDF8]">
              <span className="flex flex-col gap-1.5">
                <span className="text-[#FFFDF8]/60" style={ojo}>Total del grupo</span>
                <span style={{ font: "400 30px/1 'Instrument Serif',serif" }}>{dinero(cuentas.total, c.texto)}</span>
              </span>
              {cuentas.porPersona !== null && (
                <span className="flex flex-col items-end gap-1.5 pl-4" style={{ borderLeft: '1px solid rgba(233,199,122,.35)' }}>
                  <span className="text-[#FFFDF8]/60" style={ojo}>A {cadaQuien}</span>
                  <span style={{ font: "400 30px/1 'Instrument Serif',serif", color: '#E9C77A' }}>{dinero(cuentas.porPersona, c.texto)}</span>
                </span>
              )}
            </div>
          )}

          {enPaz && (
            <div data-en-paz className="flex flex-none flex-col items-center gap-3 rounded-[22px] px-4 py-6" style={{ background: 'linear-gradient(180deg,oklch(0.97 0.03 150),oklch(0.94 0.04 150))', border: '1px solid oklch(0.82 0.07 150)' }}>
              <span className="flex h-14 w-14 items-center justify-center rounded-full text-white" style={{ background: 'oklch(0.5 0.12 150)', boxShadow: '0 10px 20px -8px oklch(0.4 0.12 150 / .6)' }}>
                <Icono nombre="hecho" size={26} grosor={2.4} />
              </span>
              <span style={{ font: "400 28px/1 'Instrument Serif',serif" }}>Estáis en paz</span>
              <span data-cuentas-total className="text-[12.5px] text-text/65">
                Total del grupo {dinero(cuentas.total, c.texto)}
                {cuentas.porPersona !== null ? ` · ${dinero(cuentas.porPersona, c.texto)} ${cadaQuien}` : ''}
              </span>
              {/* (V121b §1) Quien se quitó y ya está en paz no vuelve a salir. */}
              {salidos.length > 0 && (
                <span data-ya-no-sale className="text-center text-[13px] font-semibold" style={{ color: 'oklch(0.36 0.09 150)' }}>
                  {salidos.join(' y ')} ya no {salidos.length === 1 ? 'sale' : 'salen'} en las cuentas
                </span>
              )}
            </div>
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

          {!cuentas.hayGastos && (
            <div className="flex flex-none flex-col gap-0.5 rounded-[14px] border border-dashed border-text/[.18] px-3.5 py-3.5">
              <span className="text-[13px] font-medium">Todavía no hay gastos del grupo</span>
              <span className="text-[12px] leading-[1.4] text-text/60">Los gastos comunes y las entradas para varios aparecerán aquí, repartidos entre quienes toquen.</span>
            </div>
          )}

          {!enPaz && cuentas.grupos.map((g) => {
            const suyas = cuentas.personas.filter((p) => g.includes(p.id))
            const saldo = suyas.reduce((t, p) => t + p.saldo, 0)
            const tono = tonoDeSaldo(saldo)
            return (
              <div key={g[0]} data-cuentas-grupo={g.join(' ')} className="flex flex-none items-center gap-3 rounded-[18px] bg-[#FFFDF8] px-3.5 py-3" style={{ border: '1px solid rgba(28,34,48,.07)' }}>
                <span className="flex flex-none items-center">
                  {suyas.map((p, i) => (
                    <span key={p.id} style={{ marginLeft: i ? -14 : 0 }}>
                      <CaraDePersona persona={c.personas.find((x) => x.id === p.id)!} tam={40} tono={i} borde="#FFFDF8" />
                    </span>
                  ))}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold leading-[1.2]">{nombreDelLado(lados, g[0])}</span>
                  <span className="text-[11.5px] leading-[1.35] text-text/55">Han pagado {dinero(suyas.reduce((t, p) => t + p.pagado + p.enviado, 0), c.texto)}</span>
                </span>
                <span data-saldo={saldo} className="flex-none rounded-full px-3 py-1" style={{ background: tono.fondo, color: tono.color, font: `600 13px ${MONO}` }}>
                  {conSigno(saldo, c.texto)}
                </span>
              </div>
            )
          })}

          {!enPaz && cuentas.personas.filter((p) => !cuentas.grupos.some((g) => g.includes(p.id)) && (p.saldo !== 0 || !c.personas.find((x) => x.id === p.id)?.salio)).map((p) => {
            const persona = c.personas.find((x) => x.id === p.id)!
            const nombre = nombreVisible(p.nombre) || 'Alguien'
            const tono = tonoDeSaldo(p.saldo)
            return (
              <div key={p.id} data-cuentas-persona={p.id} className="flex flex-none items-center gap-3 rounded-[18px] bg-[#FFFDF8] px-3.5 py-3" style={{ border: '1px solid rgba(28,34,48,.07)' }}>
                <CaraDePersona persona={persona} tam={44} tono={0} borde="#FFFDF8" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[15px] font-semibold leading-[1.2]">{nombre}</span>
                  <span className="text-[11.5px] leading-[1.35] text-text/55">
                    {persona.salio && <span data-ya-no-esta className="mr-1 mb-0.5 inline-block w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold" style={{ background: '#EDE8DE', color: 'rgba(28,34,48,.6)' }}>Ya no está en el viaje</span>}Ha pagado {dinero(p.pagado + p.enviado, c.texto)}
                  </span>
                </span>
                <span data-saldo={p.saldo} className="flex-none rounded-full px-3 py-1 text-[13px] font-semibold" style={{ background: tono.fondo, color: tono.color, font: `600 13px ${MONO}` }}>
                  {conSigno(p.saldo, c.texto)}
                </span>
              </div>
            )
          })}

          {!enPaz && pendientes.length > 0 && (
            <span className="mt-2" style={{ ...ojo, color: '#8A6420' }}>
              Para quedar en paz
            </span>
          )}

          {!enPaz && pendientes.map((x) => (
            <div key={`${x.deudorId}>${x.acreedorId}`} data-pago-linea="pendiente" className="flex flex-none items-center gap-2.5 rounded-[16px] px-3 py-2.5" style={{ background: '#FBEFD6', border: '1px solid rgba(181,138,46,.35)' }}>
              <Flecha deudor={c.nombreDe(x.deudorId)} acreedor={c.nombreDe(x.acreedorId)} />
              <span className="min-w-0 flex-1 text-[13px] font-semibold leading-[1.3]">
                {esMia(x) ? fraseDeDeuda(lados, x.deudorId, x.acreedorId, dinero(x.centimos, c.texto)).texto : `${nombreDelLado(lados, x.deudorId)} le paga ${dinero(x.centimos, c.texto)} a ${nombreDelLado(lados, x.acreedorId)}`}
              </span>
              {puede(x.acreedorId) && (
                <button type="button" data-ya-pagado disabled={enCurso === `${x.deudorId}>${x.acreedorId}`} onClick={() => setPagando(x)} className="zona-toque h-10 flex-none rounded-[12px] px-3 text-[12.5px] font-bold btn-claro" >
                  Ya está pagado
                </button>
              )}
            </div>
          ))}

          {cuentas.pagados.length > 0 && (
            <span className="mt-2" style={{ ...ojo, color: '#8A6420' }}>
              Pagos hechos
            </span>
          )}

          {cuentas.pagados.map((pg) => (
            <div key={pg.id} data-pago-linea="pagado" className="flex flex-none items-center gap-2.5 rounded-[16px] bg-[#FFFDF8] px-3 py-2.5" style={{ border: '1px solid rgba(28,34,48,.07)' }}>
              <Flecha deudor={c.nombreDe(pg.deudorId)} acreedor={c.nombreDe(pg.acreedorId)} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[13px] font-semibold leading-[1.3]">
                  {esMiLado(lados, pg.acreedorId) ? `${nombreDelLado(lados, pg.deudorId)} · ${dinero(pg.centimos, c.texto)}` : `${nombreDelLado(lados, pg.deudorId)} le pagó ${dinero(pg.centimos, c.texto)} a ${nombreDelLado(lados, pg.acreedorId)}`}
                </span>
                {pg.fecha && <span data-pago-fecha className="text-[11.5px] text-text/55">{diaDePago(pg.fecha)}</span>}
              </span>
              {puede(pg.acreedorId) && (
                <button type="button" data-pago-deshacer disabled={enCurso === pg.id} onClick={() => void deshacer(pg.id)} className="zona-toque flex h-8 flex-none items-center gap-1 rounded-full bg-[#F1EBDF] px-2.5 text-[11.5px] font-semibold text-text/70">
                  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 7H5V3M5 7a8 8 0 1 1-1 6" />
                  </svg>
                  Deshacer
                </button>
              )}
            </div>
          ))}

          {error && (
            <p role="alert" className="text-[12.5px] text-accent-red">
              {error}
            </p>
          )}

          {entranSolas.length > 0 && (
            <>
              <span className="mt-2 text-text/55" style={ojoStyle}>
                Entra solo desde RESERVAS
              </span>
              {entranSolas.map((a) => (
                <div key={a.id} data-entra-sola={a.clave} className="flex flex-none items-center gap-3 rounded-[16px] bg-[#FFFDF8] px-3.5 py-3" style={{ border: '1px solid rgba(28,34,48,.07)' }}>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[14px] font-semibold">{a.nombre}</span>
                    <span className="text-[11.5px] text-text/55">
                      {c.nombreDe(a.pagan[0])} lo pagó · entre {a.entre.length} de {c.personas.filter((x) => !x.salio).length}
                    </span>
                  </span>
                  <span style={{ font: `600 13px ${MONO}` }}>{dinero(a.centimos, c.texto)}</span>
                  {soyAdmin && (
                    <button type="button" data-cambiar-entre onClick={() => setCambiando(a.clave ?? null)} className="zona-toque h-9 flex-none rounded-[10px] border border-text/[.14] px-2.5 text-[12px] font-semibold">
                      Para quién es
                    </button>
                  )}
                </div>
              ))}
            </>
          )}

        </div>
      </div>
      {pagando && (
        <HojaCuantoPagado
          caras={[nombreDelLado(lados, pagando.deudorId).charAt(0), nombreDelLado(lados, pagando.acreedorId).charAt(0)]}
          titulo={esMiLado(lados, pagando.acreedorId) ? '¿Cuánto te ha pagado?' : `¿Cuánto le ha pagado a ${nombreDelLado(lados, pagando.acreedorId)}?`}
          debia={deCentimos(pagando.centimos, moneda)}
          frase={`${esMiLado(lados, pagando.acreedorId) ? `Te debía ${c.texto(pagando.centimos)}` : `Le debía ${c.texto(pagando.centimos)}`}. Si ${esMiLado(lados, pagando.acreedorId) ? 'te paga' : 'le paga'} menos, el resto queda pendiente.`}
          onGuardar={(importe) => void marcar(pagando.deudorId, pagando.acreedorId, importe)}
          onClose={() => setPagando(null)}
        />
      )}
      {cambiandoLinea && <HojaEntreAlojamiento linea={cambiandoLinea} onClose={() => setCambiando(null)} personas={c.personas.filter((x) => !x.salio)} yoId={gv.yoId} />}
    </div>,
    document.body,
  )
}

/** «¿Para quién es?» del alojamiento o el coche que entran solos (solo el administrador lo cambia; se guarda con el viaje). */
function HojaEntreAlojamiento({ linea, personas, yoId, onClose }: { linea: { clave?: string; nombre: string; entre: string[] }; personas: { id: string; nombre: string | null }[]; yoId: string | null; onClose: () => void }) {
  const setCuentasEntre = useRouteStore((st) => st.setCuentasEntre)
  const todos = personas.map((x) => x.id)
  const [marcadas, setMarcadas] = useState<string[]>(linea.entre.filter((id) => todos.includes(id)))
  const alternar = (id: string) => setMarcadas((m) => (m.includes(id) ? (m.length > 1 ? m.filter((x) => x !== id) : m) : [...m, id]))
  return (
    <HojaAbajo titleId="hoja-entre-alojamiento" onClose={onClose} capa={120}>
      <h2 id="hoja-entre-alojamiento" className="max-w-[calc(100%-3rem)] font-display text-[24px] leading-[1.05] text-text">
        {linea.nombre}
      </h2>
      <div className="mt-4">
        <ParaQuienConNombres
          pregunta={preguntaDeReserva(linea.clave.startsWith('coche') ? 'coche' : 'alojamiento')}
          personas={personas.map((x) => ({ id: x.id, nombre: x.nombre ?? '', esAdmin: false }))}
          marcados={marcadas}
          onAlternar={alternar}
          yoId={yoId}
          nombreDe={(id) => nombreVisible(personas.find((x) => x.id === id)?.nombre) || 'Alguien'}
          datos="entre-aloj"
        />
      </div>
      <button
        type="button"
        data-guardar-entre
        onClick={() => {
          if (linea.clave) setCuentasEntre(linea.clave, marcadas.length === todos.length ? null : marcadas)
          onClose()
        }}
        className="btn-champan mt-5 h-[54px] w-full rounded-full text-[15px] font-semibold"
      >
        Guardar
      </button>
    </HojaAbajo>
  )
}

function Flecha({ deudor, acreedor }: { deudor: string; acreedor: string }) {
  const ini = (n: string) => (n[0] ?? '·').toUpperCase()
  return (
    <span className="flex flex-none items-center gap-1.5" aria-hidden="true">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1C2230] text-[12px] font-semibold text-[#F3D59A]">{ini(deudor)}</span>
      <Icono nombre="flecha" size={13} />
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1C2230] text-[12px] font-semibold text-[#F3D59A]">{ini(acreedor)}</span>
    </span>
  )
}
