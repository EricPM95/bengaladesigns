import { EtiquetaPago } from './EtiquetaPago'
import { useState } from 'react'
import { useLoSuyoDelViaje } from '../../../hooks/useLoSuyoDelViaje'
import { useHuecoAlFinal } from '../../propuesta/BotonDePropuesta'
import { createPortal } from 'react-dom'
import { useRouteStore } from '../../../store/useRouteStore'
import { usePresupuestoUi } from '../../../store/usePresupuestoUi'
import { usePresupuesto } from '../../../lib/usePresupuesto'
import { importeDeTexto, formatoImporte, monedaConNombre, nombreDeMoneda, convertir, sumar, type Importe } from '../../../lib/dinero'
import { lineaCuenta, type BloquePresupuesto, type LineaPresupuesto } from '../../../lib/presupuesto'
import { CATEGORIAS_DE_RUTA, categoriaDeAportacion, categoriaDeLinea, type Categoria } from '../../../lib/lineasDelPresupuesto'
import { PrecioDeLaLinea } from './PrecioDeLaLinea'
import { CajaDeBloque, VACIO_DE_EXTRAS, VACIO_DE_RUTA } from './CajaDeBloque'
import { monedaDelViajero, useMonedas } from '../../../lib/useMoneda'
import { Icono } from '../../ui/Icono'
import type { Route } from '../../../lib/types'
import { ConHojaDeEliminar } from '../reservas/BotonesDeReserva'
import { ojoStyle } from '../reservas/HojaAbajo'
import { useGastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { ExtrasCompartidos } from './ExtrasCompartidos'
import { HojaAnadirGasto } from './HojaAnadirGasto'
import { HojaMonedaViajero } from '../../moneda/HojaMonedaViajero'
import { MONEDA_BASE, useMonedaViajero } from '../../../lib/moneda'
import { PantallaCuentas, TarjetaCuentas } from './PantallaCuentas'
import type { CuentaComun } from './BloqueDinero'
import { cuentaDelViaje, nombreDeLaCuentaComun } from '../../../lib/cuentaDelViaje'
import { ladoDe, quienPago } from '../../../lib/frasesDeCuentas'
import { sinLineaEnLaComun } from '../../../lib/cuentaPersonal'
import { CATEGORIA, DetalleDeGasto, ESTILO_DE_GASTO, IconoDeGasto, TituloDeGasto, aspectoDelGasto, type CategoriaDeGasto } from './TarjetaDeGasto'
import { partesDeUnaPersona, type ParteDeUnGasto } from '../../../lib/miCuenta'
import { rangoDePastilla } from '../../logros/momentos/hoja/textosHoja'
import { BOTON_ORO } from '../../ui/botonesOro'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import type { GastoCompartido } from '../../../lib/gastosCompartidos'
import { modoDelDinero, tocaPreguntarElModo, TEXTO_MODO } from '../../../lib/modoDinero'
import { CarasMontadas, ComoLlevaisElDinero, useAdultos } from './ComoLlevaisElDinero'
import { PastillasDeCategoria } from './PastillasDeCategoria'
import { juntarNombres } from '../../../lib/cuentaPersonal'
import { categoriaQueSuena, esCategoriaApuntada, type CategoriaApuntada } from '../../../lib/lineasDelPresupuesto'

/** La sombra de las cajas de la pantalla. */
const caja = { border: '1px solid rgba(28,34,48,.07)', boxShadow: '0 1px 2px rgba(28,34,48,.05),0 12px 30px -22px rgba(28,34,48,.35)' }

/** Una línea del presupuesto (V130h §2): el nombre y, debajo, «200 € entre 4» y quién lo pagó; a la derecha, el importe (en «Mi cuenta», mi parte). En otra moneda, «≈ 41 €» con «800 MXN». */
function Linea({ linea, categoria, titulo, moneda, nota, pago, pagoPrimero, detalle, parte, onClick }: { linea: LineaPresupuesto; categoria: CategoriaDeGasto; titulo: string; moneda: string; nota?: string; /** «Pagaste tú», «Pagó ALI». */ pago?: string; pagoPrimero: boolean; /** «200 € entre 4». */ detalle?: string; /** Mi parte de algo común (en vez del precio entero). */ parte?: Importe; onClick?: () => void }) {
  const otraMoneda = !parte && linea.precio.currency !== moneda
  const contenido = (
    <>
      <IconoDeGasto categoria={categoria} aspecto={aspectoDelGasto(categoria, linea.nombre, linea.abrir.tipo)} />
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <TituloDeGasto nombre={titulo} />
        <DetalleDeGasto detalle={detalle} pago={pago ? <EtiquetaPago texto={pago} /> : null} pagoPrimero={pagoPrimero} />
      </span>
      {nota && <span data-linea-nota className={nota === 'Mi cuenta' ? 'flex-none rounded-full bg-[#EDE8DE] px-2 py-0.5 text-[10.5px] font-semibold text-text/65' : 'flex-none text-[12px] text-text/55'}>{nota}</span>}
      <span className="flex flex-none flex-col items-end gap-px">
        <span data-linea-importe style={{ font: "600 14px 'Geist Mono',monospace" }}>{parte ? formatoImporte(parte) : linea.enMonedaViajero && linea.precio.currency !== moneda ? `≈ ${formatoImporte(linea.enMonedaViajero)}` : formatoImporte(linea.precio)}</span>
        {otraMoneda && (
          <span className="text-[11px] text-text/55" style={{ font: "500 11px 'Geist Mono',monospace" }}>
            {linea.enMonedaViajero ? formatoImporte(linea.precio) : 'Sin cambio a tu moneda'}
          </span>
        )}
      </span>
    </>
  )
  const clase = 'flex min-h-[52px] w-full flex-none items-center gap-2.5 px-3 py-2.5 text-left text-text'
  return onClick ? (
    <button type="button" onClick={onClick} className={clase} style={ESTILO_DE_GASTO} data-linea-presupuesto={linea.nombre}>
      {contenido}
    </button>
  ) : (
    <div className={clase} style={ESTILO_DE_GASTO} data-linea-presupuesto={linea.nombre}>{contenido}</div>
  )
}

/** Los «Extras»: lo que apunta el viajero a mano (propinas, comidas, compras…): nombre, importe con su moneda y [Añadir]; cada uno con su ✕. */
function Extras({ bloque, moneda, route }: { bloque: BloquePresupuesto | null; moneda: string; route: Route }) {
  const addGastoExtra = useRouteStore((state) => state.addGastoExtra)
  const removeGastoExtra = useRouteStore((state) => state.removeGastoExtra)
  const { opciones } = useMonedas()
  const [nombre, setNombre] = useState('')
  const [importe, setImporte] = useState('')
  const [monedaElegida, setMoneda] = useState<string | null>(null)
  const monedaDelCampo = monedaElegida ?? moneda
  const precio = importeDeTexto(importe, monedaDelCampo)
  const listo = Boolean(nombre.trim()) && precio !== null
  const lineas = bloque?.lineas ?? []
  // (Tanda 10N8 §0b-5; `Cuentas Modo` 01) Viajando solo: el bloque termina en «Añadir gasto» (punteado), que abre el formulario.
  const [formAbierto, setFormAbierto] = useState(false)
  const [categoriaElegida, setCategoria] = useState<CategoriaApuntada | null>(null)
  const categoria = categoriaElegida ?? categoriaQueSuena(nombre)
  const categoriaDe = (c: string | undefined): CategoriaApuntada => (esCategoriaApuntada(c) ? c : 'extras')
  return (
    <div className="flex flex-none flex-col gap-3.5">
      <CajaDeBloque grupo="extras" vacio={lineas.length === 0 ? VACIO_DE_EXTRAS : null} total={bloque ? formatoImporte(bloque.suma) : undefined}>
      <div className="flex flex-col gap-2" data-blk="extras">
      {lineas.map((linea) => {
        const extra = (route.gastosExtras ?? []).find((candidato) => `extra-${candidato.id}` === linea.id)
        return (
          <div key={linea.id} data-linea-presupuesto={linea.nombre} className="flex min-h-[52px] items-center gap-2.5 py-2 pl-3 pr-1" style={ESTILO_DE_GASTO}>
            <IconoDeGasto categoria={categoriaDe(extra?.categoria)} aspecto={aspectoDelGasto(categoriaDe(extra?.categoria), linea.nombre)} />
            <span className="min-w-0 flex-1"><TituloDeGasto nombre={linea.nombre} /></span>
            <span className="flex flex-none flex-col items-end gap-px">
              <span style={{ font: "600 13px 'Geist Mono',monospace" }}>{linea.enMonedaViajero && linea.precio.currency !== moneda ? `≈ ${formatoImporte(linea.enMonedaViajero)}` : formatoImporte(linea.precio)}</span>
              {linea.precio.currency !== moneda && (
                <span style={{ font: "500 11px 'Geist Mono',monospace" }} className="text-text/55">
                  {linea.enMonedaViajero ? formatoImporte(linea.precio) : 'Sin cambio a tu moneda'}
                </span>
              )}
            </span>
            <ConHojaDeEliminar que={`el gasto «${linea.nombre}»`} datos="gasto" aviso="Se borrará de tus gastos y no se puede deshacer." onEliminar={() => extra && removeGastoExtra(extra.id)}>
              {(abrir) => (
                <button type="button" aria-label={`Quitar ${linea.nombre}`} onClick={abrir} className="zona-toque flex h-9 w-9 flex-none items-center justify-center rounded-full text-text/50 hover:bg-[#EDE4D3]">
                  <Icono nombre="cerrar" size={14} />
                </button>
              )}
            </ConHojaDeEliminar>
          </div>
        )
      })}
      </div>
      </CajaDeBloque>
      {!formAbierto && (
        <button type="button" onClick={() => setFormAbierto(true)} data-anadir-gasto className="flex h-[54px] w-full flex-none items-center justify-center gap-2 rounded-[18px] text-[15px] font-semibold" style={BOTON_ORO}>
          <Icono nombre="anadir" size={16} />
          Añadir gasto
        </button>
      )}
      {formAbierto && <div className="flex flex-col gap-2.5 p-3.5" style={ESTILO_DE_GASTO}><div className="grid gap-1.5" style={{ gridTemplateColumns: 'minmax(0,1fr) 84px auto' }}>
        <input value={nombre} onChange={(event) => setNombre(event.target.value)} maxLength={60} placeholder="Cena el primer día" aria-label="Nombre del gasto" className="h-11 min-w-0 rounded-xl border border-text/[.12] bg-[#F5EFE4] px-3 text-[14px] outline-none" />
        <input value={importe} onChange={(event) => setImporte(event.target.value)} inputMode="decimal" placeholder="38" aria-label="Importe" className="h-11 min-w-0 rounded-xl border border-text/[.12] bg-[#F5EFE4] px-3 text-[14px] outline-none" style={{ fontFamily: "'Geist Mono',monospace" }} />
        <button
          type="button"
          disabled={!listo}
          onClick={() => {
            if (!precio) return
            addGastoExtra({ id: `extra-${Date.now()}`, nombre: nombre.trim(), precio, categoria })
            setCategoria(null)
            setNombre('')
            setImporte('')
            setFormAbierto(false)
          }}
          className="btn-champan h-11 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold transition-opacity"
          style={{ opacity: listo ? 1 : 0.45 }}
        >
          Añadir
        </button>
      </div>
      <PastillasDeCategoria valor={categoria} onElegir={setCategoria} />
      <label className="flex items-center gap-2 text-[12px] text-text/60">
        Moneda
        <select value={monedaDelCampo} onChange={(event) => setMoneda(event.target.value)} aria-label="Moneda del gasto" className="h-8 rounded-lg border border-text/[.12] bg-[#F5EFE4] px-2 text-[12.5px] font-semibold text-text">
          {opciones.map((opcion) => (
            <option key={opcion.codigo} value={opcion.codigo}>
              {opcion.etiqueta}
            </option>
          ))}
        </select>
      </label></div>}
    </div>
  )
}

/** Las dos pestañas de la tarjeta oscura (Tanda 10N10 §5b; `Piezas/Presupuesto Compartido` 01 y 03): «Mi cuenta» siempre a la izquierda. */
function InterruptorDeCuenta({ valor, onCambio, nombreComun }: { valor: 'mia' | 'comun'; onCambio: (v: 'mia' | 'comun') => void; nombreComun: string }) {
  const boton = (id: 'mia' | 'comun', texto: string) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={valor === id}
      data-pestana-cuenta={id}
      onClick={() => onCambio(id)}
      className="zona-toque flex h-[30px] flex-1 items-center justify-center rounded-full"
      style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.1em', textTransform: 'uppercase', background: valor === id ? '#FFFDF8' : 'transparent', color: valor === id ? '#1C2230' : 'rgba(255,253,248,.7)' }}
    >
      {texto}
    </button>
  )
  return (
    <div role="tablist" aria-label="Cuenta" data-interruptor-cuenta className="relative flex gap-1 rounded-full p-[3px]" style={{ background: 'rgba(255,253,248,.1)' }}>
      {boton('mia', 'Mi cuenta')}
      {boton('comun', nombreComun)}
    </div>
  )
}

/**
 * La pantalla del presupuesto (Tanda 6z2; Tanda 10N10 §5 `Piezas/Presupuesto Compartido`): la tarjeta oscura con el importe y la barra de colores (la leyenda, siempre con importes), los bloques (Transporte y alojamiento, Ruta,
 * Útil para el viaje y Extras) y el total otra vez. Solo suma lo que el viajero puso con su precio: nunca un número inventado.
 *   · una persona: «Total del viaje», sin interruptor;
 *   · (V130i) dos o más: «Mi cuenta | Cuenta común», con el modo en la pastilla de debajo del total (Todo junto · Cada uno lo suyo · Por parejas);
 *   · (V116b) «Mi cuenta»: lo mío («solo tuyo») y mi parte de cada cosa común («tu parte»), juntos por categorías; el importe es lo que le cuesta el viaje a quien mira;
 *   · cuenta común: lo que es para varios, y la tarjeta «¿Quién debe a quién?»; el importe es todo lo común.
 */
export function PantallaPresupuesto() {
  const huecoAlFinal = useHuecoAlFinal(32) // (Tanda 10N4 §0b) hueco para el lápiz y los logros
  const abierto = usePresupuestoUi((state) => state.abierto)
  const cerrar = usePresupuestoUi((state) => state.cerrar)
  const route = useRouteStore((state) => state.route)
  const reservations = useRouteStore((state) => state.reservations)
  useMonedaViajero() // (10N7) se repinta al cambiar la moneda, también desde Ajustes
  const { presupuesto, cambio } = usePresupuesto()
  const [hoja, setHoja] = useState<string | null>(null)
  const [hojaMoneda, setHojaMoneda] = useState(false)
  const [cuentasAbiertas, setCuentasAbiertas] = useState<boolean | string>(false)
  const pestana = usePresupuestoUi((state) => state.pestana)
  const setPestana = usePresupuestoUi((state) => state.ponerPestana)
  const [gastoEditando, setGastoEditando] = useState<GastoCompartido | null>(null)
  const gv = useGastosDelViaje()
  const cuentas = useCuentasDelGrupo()
  const todosLosGastos = useGastosCompartidos((s) => s.gastos)
  useLoSuyoDelViaje()
  const adultos = useAdultos()
  const [eligiendoModo, setEligiendoModo] = useState(false)
  if (!abierto || !route || !presupuesto) return null

  const moneda = monedaDelViajero(route)
  // (V130i) Una sola «Cuenta común»; cómo se reparte lo dice el modo del viaje.
  const conInterruptor = gv.compartido && cuentaDelViaje(gv.personas.length) !== 'solo'
  const cuentaComun: CuentaComun = 'grupo'
  const nombreComun = nombreDeLaCuentaComun()
  const modo = modoDelDinero(route)
  const junto = conInterruptor && modo === 'junto'
  const obligado = conInterruptor && Boolean(gv.yoId) && tocaPreguntarElModo({ route, adultos: adultos.length, puedeCambiar: gv.puedeDecidir })
  const enMia = conInterruptor && pestana === 'mia'
  // (V130i §2b) «Todo junto»: en «Mi cuenta», SOLO lo apuntado con el candado; las reservas de una sola persona van a la «Cuenta común», como todo.
  const esGastoConCandado = (l: LineaPresupuesto) => Boolean(l.compartido?.gastoId) || l.id.startsWith('extra-') || l.id.startsWith('gasto-')
  const loMio = junto ? presupuesto.loTuyo.filter(esGastoConCandado) : presupuesto.loTuyo
  const limpia = (l: LineaPresupuesto): LineaPresupuesto => ({ ...l, personal: false, compartido: undefined, miCuenta: undefined })
  const deBloques = presupuesto.bloques.flatMap((b) => b.lineas)
  const lineasComunes = junto ? [...deBloques.map((l) => (l.miCuenta ? { ...l, miCuenta: undefined } : l)), ...presupuesto.loTuyo.filter((l) => !esGastoConCandado(l)).map(limpia)] : deBloques
  // Mi parte de lo común, al céntimo (el mismo reparto que las deudas). (V130i §2b) «Por parejas»: la de los dos juntas.
  const miLado = ladoDe(cuentas.cuentas, gv.yoId ?? '')
  const enPareja = conInterruptor && modo === 'parejas' && miLado.length > 1
  const partes = junto
    ? []
    : (enPareja ? miLado : [gv.yoId]).reduce<ParteDeUnGasto[]>((todas, id) => {
        for (const p of partesDeUnaPersona(cuentas.aportaciones, id)) {
          const hay = todas.findIndex((x) => x.aportacion.id === p.aportacion.id)
          if (hay < 0) todas.push(p)
          else todas[hay] = { ...todas[hay], centimos: todas[hay].centimos + p.centimos }
        }
        return todas
      }, [])
  const miParteCentimos = partes.reduce((t, p) => t + p.centimos, 0)
  const miParte: Importe = convertir({ amount: miParteCentimos / 100, currency: MONEDA_BASE }, moneda, cambio) ?? { amount: miParteCentimos / 100, currency: MONEDA_BASE }
  const aMiMoneda = (centimos: number): Importe => convertir({ amount: centimos / 100, currency: MONEDA_BASE }, moneda, cambio) ?? { amount: centimos / 100, currency: MONEDA_BASE }
  // (V124g §1) Lo que he pasado a «Mi cuenta»: entero para mí.
  const enMiCuentaMias = junto ? [] : [...deBloques, ...presupuesto.ocultas].filter((l) => Boolean(l.miCuenta) && l.miCuenta === gv.yoId)
  const totalMio = sumar([...loMio.flatMap((l) => (l.enMonedaViajero ? [l.enMonedaViajero] : [])), miParte, ...enMiCuentaMias.flatMap((l) => (l.enMonedaViajero ? [l.enMonedaViajero] : []))], moneda)
  // (V124g §4) Tu saldo (el de tu pareja, «Por parejas»).
  const meDeben = cuentas.cuentas.pendientes.filter((x) => miLado.includes(x.acreedorId)).reduce((t, x) => t + x.centimos, 0)
  const debo = cuentas.cuentas.pendientes.filter((x) => miLado.includes(x.deudorId)).reduce((t, x) => t + x.centimos, 0)
  // (V124g §5) Lo que cuenta en las deudas también tiene su línea en la común: un billete comprado aparte sin línea propia ni la del vuelo del grupo.
  const sinLinea = sinLineaEnLaComun(cuentas.aportaciones, lineasComunes, gv.yoId)
  const totalDeLineas = junto ? sumar(lineasComunes.flatMap((l) => (lineaCuenta(l) && l.enMonedaViajero ? [l.enMonedaViajero] : [])), moneda) : presupuesto.total
  const totalComun = sinLinea.length > 0 ? sumar([totalDeLineas, ...sinLinea.map((a) => aMiMoneda(a.centimos))], moneda) : totalDeLineas
  const hayComunes = cuentas.cuentas.hayGastos

  const todasLasLineas = lineasComunes
  const aportacionDe = (l: LineaPresupuesto) => cuentas.aportaciones.find((a) => (a.clave ?? a.id) === l.id || (l.compartido?.gastoId ? a.id === `gasto-${l.compartido.gastoId}` : false))
  // (V116b) «Mi cuenta»: lo solo mío y mi parte de cada cosa común, juntos por categorías.
  const misPartes = new Map<string, Importe>()
  const parteDe = new Map<string, ParteDeUnGasto>()
  const comunesMias: LineaPresupuesto[] = []
  /** (V123a §2) La categoría de lo que no tiene línea, por de dónde viene. */
  const categoriaSinLinea = new Map<string, Categoria>()
  for (const p of partes) {
    const hallada = todasLasLineas.find((l) => (p.aportacion.clave ?? p.aportacion.id) === l.id || (l.compartido?.gastoId && p.aportacion.id === `gasto-${l.compartido.gastoId}`))
    const l: LineaPresupuesto = hallada ?? { id: p.aportacion.clave ?? p.aportacion.id, nombre: p.aportacion.nombre, precio: aMiMoneda(p.aportacion.centimos), enMonedaViajero: aMiMoneda(p.aportacion.centimos), abrir: { tipo: 'extra' as const, id: p.aportacion.id }, compartido: { gastoId: null, vista: 'grupo' as const, autorId: null, pagadoPor: p.aportacion.pagan } }
    if (!hallada) categoriaSinLinea.set(l.id, categoriaDeAportacion(p.aportacion))
    misPartes.set(l.id, aMiMoneda(p.centimos))
    parteDe.set(l.id, p)
    comunesMias.push(l)
  }
  const lineasSueltas: LineaPresupuesto[] = sinLinea.map((a) => ({ id: a.clave ?? a.id, nombre: a.nombre, precio: aMiMoneda(a.centimos), enMonedaViajero: aMiMoneda(a.centimos), abrir: { tipo: 'extra' as const, id: a.id }, compartido: { gastoId: null, vista: 'grupo' as const, autorId: null, pagadoPor: a.pagan } }))
  if (!enMia) for (const [i, l] of lineasSueltas.entries()) categoriaSinLinea.set(l.id, categoriaDeAportacion(sinLinea[i]))
  // (V130h §2) Un gasto apuntado en la cuenta del grupo que es solo mío (lo pago yo y es para mí) no entra en las deudas, pero sí es mío: sale también en «Mi cuenta», entero.
  const soloMiasDelGrupo = enMia && gv.compartido ? todasLasLineas.filter((l) => {
    const g = todosLosGastos.find((x) => x.id === l.compartido?.gastoId)
    if (!g || l.compartido?.vista !== 'grupo' || misPartes.has(l.id) || !gv.yoId) return false
    const pagan = g.pagadoPor?.length ? g.pagadoPor : [g.autorId]
    return g.entre?.length === 1 && g.entre[0] === gv.yoId && pagan.length === 1 && pagan[0] === gv.yoId
  }) : []
  const lineasDeAhora = enMia ? [...comunesMias, ...soloMiasDelGrupo, ...enMiCuentaMias, ...loMio] : [...todasLasLineas, ...lineasSueltas]
  // (V130i §4) Lo apuntado a mano va en «Extras», pero en la barra de colores sale en SU categoría.
  const esManual = (l: LineaPresupuesto): boolean => (categoriaSinLinea.get(l.id) ?? categoriaDeLinea(l, reservations)) === 'extras'
  const categoriaApuntada = (l: LineaPresupuesto): CategoriaApuntada => {
    const gasto = gastoDe(l)
    const c = gasto ? gasto.categoria : (route.gastosExtras ?? []).find((x) => `extra-${x.id}` === l.id)?.categoria
    return esCategoriaApuntada(c) ? c : 'extras'
  }
  const gastoDe = (l: LineaPresupuesto) => {
    const id = l.compartido?.gastoId ?? (l.id.startsWith('gasto-') ? l.id.slice(6) : null)
    return id ? todosLosGastos.find((x) => x.id === id) : undefined
  }
  const categoriaDe = (l: LineaPresupuesto): Categoria => (esManual(l) ? categoriaApuntada(l) : (categoriaSinLinea.get(l.id) ?? categoriaDeLinea(l, reservations)))
  // En las pestañas comunes solo suma lo del grupo (ni lo pendiente ni lo «solo para mí»).
  const totalConLoMio = soloMiasDelGrupo.length > 0 ? sumar([totalMio, ...soloMiasDelGrupo.flatMap((l) => (l.enMonedaViajero ? [l.enMonedaViajero] : []))], moneda) : totalMio
  const importeArriba = enMia ? totalConLoMio : totalComun
  const sumaEnPantalla = (ls: LineaPresupuesto[]) => sumar(ls.filter((l) => enMia || lineaCuenta(l)).flatMap((l) => {
    const i = enMia ? (misPartes.get(l.id) ?? l.enMonedaViajero) : l.enMonedaViajero
    return i ? [i] : []
  }), moneda)

  // Las categorías (V123a §2), la barra y la leyenda. «Extras» es solo lo apuntado a mano.
  const TITULO: Record<Categoria, string> = { transporte: 'Transporte', alojamiento: 'Alojamiento', entradas: 'Entradas', ruta: 'Ruta', seguro: 'Seguro', util: 'Útil', extras: 'Extras', comida: 'Comida', compras: 'Compras' }
  const tarjetas: { id: Categoria; titulo: string; lineas: LineaPresupuesto[]; suma: Importe; color: string }[] = (['transporte', 'alojamiento', 'entradas', 'comida', 'compras', 'ruta', 'seguro', 'util', 'extras'] satisfies Categoria[]).flatMap((id) => {
    const lineas = lineasDeAhora.filter((l) => categoriaDe(l) === id)
    return lineas.length > 0 ? [{ id, titulo: TITULO[id], lineas, suma: sumaEnPantalla(lineas), color: CATEGORIA[id].color }] : []
  })
  // (V124g) En la común, una categoría que solo tiene cosas pasadas a «Mi cuenta» no sale en la leyenda con 0.
  const segmentos = tarjetas.filter((t) => enMia || t.lineas.some(lineaCuenta))
  const manuales = lineasDeAhora.filter(esManual)
  const deLaRuta: { id: Categoria; lineas: LineaPresupuesto[]; suma: Importe }[] = (CATEGORIAS_DE_RUTA as readonly Categoria[]).flatMap((id) => {
    const lineas = lineasDeAhora.filter((l) => !esManual(l) && categoriaDe(l) === id)
    return lineas.length > 0 ? [{ id, lineas, suma: sumaEnPantalla(lineas) }] : []
  })
  const hayGastos = tarjetas.length > 0
  // (V120g §1) Sin «pagó X»: quién pagó y quién debe va en «¿Quién debe a quién?». Solo «Mi cuenta» dice qué es mi parte y qué es solo mío.
  const notaDe = (l: LineaPresupuesto): string | undefined => (conInterruptor && l.miCuenta ? 'Mi cuenta' : enMia && !misPartes.has(l.id) ? 'solo tuyo' : undefined)
  // (V129n; V130h §1-2) «Pagaste tú» / «Pagó ALI» y, debajo del nombre, lo que costó y entre cuántos.
  const aportacionComun = (l: LineaPresupuesto) => {
    // (V130i §2) «Todo junto»: ni «Pagaste tú» ni «entre 4»: solo icono, nombre e importe.
    if (!gv.compartido || junto || l.miCuenta) return undefined
    const x = parteDe.get(l.id)?.aportacion ?? aportacionDe(l)
    return !x || (x.entre.length === 1 && x.pagan.length === 1 && x.entre[0] === x.pagan[0]) ? undefined : x
  }
  const pagoDe = (l: LineaPresupuesto): string | undefined => {
    const x = aportacionComun(l)
    return x ? quienPago(gv.yoId, x.pagan, cuentas.nombreDe) : undefined
  }
  const detalleDe = (l: LineaPresupuesto): string | undefined => {
    const x = aportacionComun(l)
    if (!x || x.entre.length < 2) return undefined
    return enMia ? `${formatoImporte(aMiMoneda(x.centimos))} entre ${x.entre.length}` : `entre ${x.entre.length}`
  }
  // Si dos líneas se leerían igual (dos coches de la misma compañía), se distinguen por quién la pagó (Design «Coche compartido»).
  const repetidos = new Set(tarjetas.flatMap((t) => t.lineas.map((l) => `${t.id}|${l.nombre}`)).filter((k, i, todas) => todas.indexOf(k) !== i))
  const tituloDe = (l: LineaPresupuesto, categoria: CategoriaDeGasto): string => {
    const quien = repetidos.has(`${categoria}|${l.nombre}`) ? aportacionDe(l)?.pagan[0] : undefined
    return quien ? `${l.nombre} · ${quien === gv.yoId ? 'tú' : cuentas.nombreDe(quien)}` : l.nombre
  }
  const rango = route.answers?.dateRange
  // (V130h) En las dos pestañas, el destino y las fechas (el dibujo): «cuántos» ya sale en cada línea («entre 4»).
  const juntoAlTotal = !conInterruptor ? '' : [route.destination, rango?.start && rango?.end ? rangoDePastilla(rango.start, rango.end) : ''].filter(Boolean).join(' · ')

  // (V123a §4) Tocar una línea: un gasto apuntado a mano abre su hoja de siempre; lo que viene de una reserva, la ventanita del precio (bloqueada sin permiso).
  const lineaDe = (id: string) => [...todasLasLineas, ...loMio, ...enMiCuentaMias].find((l) => l.id === id)
  const alTocar = (l: LineaPresupuesto): (() => void) | undefined => {
    const gasto = gastoDe(l)
    if (gasto) return () => setGastoEditando(gasto)
    return lineaDe(l.id) && (l.abrir.tipo !== 'extra' || l.id.startsWith('mi-') || l.id.startsWith('seguro-doc-')) ? () => setHoja(l.id) : undefined
  }
  const lineaAbierta = hoja ? lineaDe(hoja) : undefined

  const fechaCambio = cambio?.fecha ? new Date(`${cambio.fecha}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : null
  const extrasVisibles: BloquePresupuesto | null = manuales.length > 0 ? { id: 'extras', titulo: 'Extras', lineas: manuales, suma: sumaEnPantalla(manuales) } : null
  // (V130i) Quién sale en la pastilla del modo y el nombre de la pareja.
  const nombresDeMiLado = enPareja ? miLado.filter((id) => id !== gv.yoId).map((id) => cuentas.nombreDe(id)) : []
  const subDeRuta = !conInterruptor || junto ? undefined : !enMia ? 'Lo que ha costado cada gasto' : enPareja ? `Lo que os toca a ti y a ${juntarNombres(nombresDeMiLado)}` : 'Lo que te toca de cada gasto'

  return createPortal(
    <div className="map-cover-overlay fixed inset-0 z-[80] flex flex-col bg-marmol" role="dialog" aria-modal="true" aria-labelledby="titulo-presupuesto" data-flotantes>
      <div className="flex flex-none items-center gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
        <button type="button" onClick={cerrar} aria-label="Atrás" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#FFFDF8] text-text shadow-[0_1px_2px_rgba(28,34,48,.08)]">
          <Icono nombre="atras" size={18} />
        </button>
        {/* (10N10 §4) El título, solo: el destino y las fechas ya se ven en el mapa. */}
        <span id="titulo-presupuesto" className="min-w-0 flex-1" style={{ font: "400 28px/1 'Instrument Serif',serif" }}>
          Presupuesto
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-1.5 md:px-8" style={{ paddingBottom: huecoAlFinal }}>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3.5">
          <div className="relative flex flex-none flex-col gap-3.5 overflow-hidden rounded-[26px] bg-[#1C2230] px-[18px] pb-4 pt-[18px] text-[#FFFDF8]">
            <span aria-hidden="true" className="absolute -right-10 -top-[50px] h-40 w-40 rounded-full" style={{ background: 'rgba(233,199,122,.3)', filter: 'blur(28px)' }} />
            {conInterruptor ? (
              <InterruptorDeCuenta valor={pestana} onCambio={setPestana} nombreComun={nombreComun} />
            ) : (
              <span className="relative text-[#FFFDF8]/60" style={ojoStyle} data-total-del-viaje>
                Total del viaje
              </span>
            )}
            <div className="relative flex items-end justify-between gap-3">
              {/* El total se achica si es largo (489,23 €) para no partirse en dos líneas. */}
              <span data-importe-arriba className="whitespace-nowrap" style={{ font: `400 ${formatoImporte(importeArriba).length <= 7 ? 54 : formatoImporte(importeArriba).length <= 9 ? 44 : 36}px/.95 'Instrument Serif',serif` }}>
                {formatoImporte(importeArriba)}
              </span>
              <span data-junto-al-total className="min-w-0 pb-1.5 text-right text-[12px] leading-[1.3] text-[#FFFDF8]/70">
                {juntoAlTotal}
              </span>
            </div>
            {conInterruptor && !enMia && adultos.length > 1 && (
              <button type="button" data-pastilla-modo={modo} disabled={!gv.puedeDecidir} onClick={() => setEligiendoModo(true)} className="zona-toque relative -mt-1 flex h-9 w-fit items-center gap-2 rounded-full pl-1.5 pr-3 text-[12.5px] font-semibold" style={{ border: '1px solid rgba(233,199,122,.55)', background: 'rgba(255,253,248,.06)', color: '#F3D88F' }}>
                <CarasMontadas personas={adultos} tam={22} borde="#1C2230" />
                {TEXTO_MODO[modo]}
                {gv.puedeDecidir && <span aria-hidden="true">⌄</span>}
              </button>
            )}
            {enMia && !junto && gv.compartido && cuentas.cuentas.hayGastos && (
              <button
                type="button"
                data-tu-saldo={meDeben > 0 && debo > 0 ? 'ambos' : meDeben > 0 ? 'te-deben' : debo > 0 ? 'debes' : 'en-paz'}
                onClick={() => setCuentasAbiertas(true)}
                className="relative flex w-full items-center gap-2 rounded-[14px] border py-2 pl-2 pr-3 text-left text-[13.5px] font-semibold"
                style={{ background: 'rgba(255,253,248,.06)', borderColor: 'rgba(255,253,248,.14)' }}
              >
                {[
                  meDeben > 0 ? { signo: '+', texto: `${enPareja ? 'Os deben' : 'Te deben'} ${cuentas.texto(meDeben)}`, color: 'oklch(0.86 0.11 150)' } : null,
                  debo > 0 ? { signo: '−', texto: `${enPareja ? 'Debéis' : 'Debes'} ${cuentas.texto(debo)}`, color: 'oklch(0.82 0.11 20)' } : null,
                  meDeben === 0 && debo === 0 ? { signo: '✓', texto: enPareja ? 'Estáis en paz' : 'Estás en paz', color: '#F3D88F' } : null,
                ].flatMap((x, i) => (x ? [(
                  <span key={x.signo} className="flex min-w-0 flex-1 items-center gap-2" style={{ color: x.color, borderLeft: i === 1 && meDeben > 0 ? '1px solid rgba(255,253,248,.18)' : undefined, paddingLeft: i === 1 && meDeben > 0 ? 8 : 0 }}>
                    <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[15px] leading-none" style={{ background: 'rgba(255,253,248,.1)' }}>{x.signo}</span>
                    <span className="min-w-0 truncate">{x.texto}</span>
                  </span>
                )] : []))}
                <Icono nombre="adelante" size={13} />
              </button>
            )}
            {hayGastos && (
              <>
                <div className="relative flex h-2 overflow-hidden rounded-lg bg-[#FFFDF8]/10">
                  {segmentos.map((s) => (
                    <span key={s.id} style={{ width: importeArriba.amount > 0 ? `${(s.suma.amount / importeArriba.amount) * 100}%` : '0%', background: s.color, transition: 'width .5s cubic-bezier(.2,.8,.2,1)' }} />
                  ))}
                </div>
                <div data-leyenda className="relative flex flex-wrap gap-x-3.5 gap-y-1.5">
                  {segmentos.map((s) => (
                    <span key={s.id} data-leyenda-item={s.id} className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-[#FFFDF8]/80">
                      <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                      {s.titulo} · {formatoImporte(s.suma)}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* (10N10 §5b) «¿Quién debe a quién?»: solo en las pestañas comunes y cuando hay gastos comunes. */}
          {conInterruptor && !enMia && !junto && hayComunes && <TarjetaCuentas onAbrir={() => setCuentasAbiertas(true)} />}

          {/* (V123a §3) Dos bloques, siempre los dos: «Ruta» (lo de la ruta y las reservas, sin cruz) y «Extras» (lo apuntado a mano). */}
          {!(junto && enMia) && (
          <CajaDeBloque grupo="ruta" vacio={deLaRuta.length === 0 ? VACIO_DE_RUTA : null} sub={subDeRuta} total={formatoImporte(sumar(deLaRuta.map((t) => t.suma), moneda))}>
            {deLaRuta.map((t) => (
              <div key={t.id} className="flex flex-none flex-col gap-2" data-blk={t.id}>
                {t.lineas.map((linea) => (
                  <Linea key={linea.id} linea={linea} categoria={t.id} titulo={tituloDe(linea, t.id)} moneda={moneda} nota={notaDe(linea)} pago={pagoDe(linea)} pagoPrimero={!enMia} detalle={detalleDe(linea)} parte={enMia ? misPartes.get(linea.id) : undefined} onClick={alTocar(linea)} />
                ))}
              </div>
            ))}
          </CajaDeBloque>
          )}

          {gv.compartido ? (
            <ExtrasCompartidos
              partes={enMia ? misPartes : undefined}
              soloTuyo={junto && enMia}
              pagoDe={pagoDe}
              detalleDe={detalleDe}
              bloque={extrasVisibles}
              gv={gv}
              moneda={moneda}
              pestana={enMia ? 'mia' : 'comun'}
              cuenta={cuentaComun}
            />
          ) : (
            <Extras bloque={extrasVisibles} moneda={moneda} route={route} />
          )}

          {junto && enMia && (
            <span data-linea-todo-junto className="px-1.5 text-[12px] leading-[1.45] text-text/55">
              Lo lleváis todo junto: el coche, los vuelos y las cenas están enteros en la Cuenta común.
            </span>
          )}

          <div className="flex flex-col gap-1 px-1.5 text-[11.5px] leading-[1.4] text-text/55">
            {presupuesto.hayConversion && fechaCambio && <span>Cambio aproximado del {fechaCambio}.</span>}
            {presupuesto.sinCambio.length > 0 && (
              <span>
                Sin sumar: {presupuesto.sinCambio.map((linea) => `${linea.nombre} (${formatoImporte(linea.precio)}, sin cambio para ${linea.precio.currency})`).join('; ')}.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setHojaMoneda(true)}
            data-fila-moneda
            aria-label={`Moneda: ${nombreDeMoneda(moneda)}. Cambiar`}
            className="flex min-h-[52px] w-full flex-none items-center gap-2.5 rounded-[22px] bg-[#FFFDF8] px-4 text-left text-text"
            style={caja}
          >
            <span className="flex-1 text-[14px] font-medium">Moneda</span>
            <span className="text-[14px] font-semibold" style={{ fontFamily: "'Geist Mono',monospace" }}>
              {monedaConNombre(moneda)}
            </span>
            <span className="flex-none text-text/45">
              <Icono nombre="adelante" size={14} />
            </span>
          </button>
        </div>
      </div>

      {lineaAbierta && <PrecioDeLaLinea key={lineaAbierta.id} linea={lineaAbierta} pagan={aportacionDe(lineaAbierta)?.pagan ?? null} onClose={() => setHoja(null)} />}
      {cuentasAbiertas !== false && gv.compartido && <PantallaCuentas persona={cuentasAbiertas === true ? null : cuentasAbiertas} onCerrar={() => setCuentasAbiertas(false)} />}
      {gastoEditando && <HojaAnadirGasto gv={gv} moneda={moneda} pestana={gastoEditando.ambito === 'mio' ? 'mia' : 'comun'} cuenta={cuentaComun} editar={gastoEditando} onClose={() => setGastoEditando(null)} />}
      {(obligado || eligiendoModo) && <ComoLlevaisElDinero obligada={obligado} onCerrar={() => setEligiendoModo(false)} />}
      {hojaMoneda && <HojaMonedaViajero etiqueta="Presupuesto" onCerrar={() => setHojaMoneda(false)} />}
    </div>,
    document.body,
  )
}
