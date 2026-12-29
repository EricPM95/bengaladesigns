import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useLoSuyoDelViaje } from '../../../hooks/useLoSuyoDelViaje'
import { useHuecoAlFinal } from '../../propuesta/BotonDePropuesta'
import { useRouteStore } from '../../../store/useRouteStore'
import { usePresupuestoUi } from '../../../store/usePresupuestoUi'
import { usePresupuesto } from '../../../lib/usePresupuesto'
import { formatoImporte, monedaConNombre, nombreDeMoneda, convertir, sumar, type Importe } from '../../../lib/dinero'
import { lineaCuenta, type LineaPresupuesto } from '../../../lib/presupuesto'
import { CATEGORIAS_DE_GASTO, categoriaDeAportacion, categoriaDeLinea, esCategoriaApuntada, type Categoria } from '../../../lib/lineasDelPresupuesto'
import { PrecioDeLaLinea } from './PrecioDeLaLinea'
import { monedaDelViajero } from '../../../lib/useMoneda'
import { Icono } from '../../ui/Icono'
import { useGastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { HojaAnadirGasto } from './HojaAnadirGasto'
import { HojaMonedaViajero } from '../../moneda/HojaMonedaViajero'
import { MONEDA_BASE, useMonedaViajero } from '../../../lib/moneda'
import { PantallaCuentas, TarjetaCuentas } from './PantallaCuentas'
import type { CuentaComun } from './BloqueDinero'
import { cuentaDelViaje, nombreDeLaCuentaComun } from '../../../lib/cuentaDelViaje'
import { ladoDe, quienPago } from '../../../lib/frasesDeCuentas'
import { sinLineaEnLaComun, juntarNombres } from '../../../lib/cuentaPersonal'
import { CATEGORIA } from './TarjetaDeGasto'
import { ListaDeGastos, type FilaDeLaLista, type GrupoDeGastos } from './ListaDeGastos'
import { DiasDelGasto } from './DiasDelGasto'
import { ANTES, diaDeLaFecha, diasDelViaje, fechaDeCuando, nombreDelDia } from '../../../lib/diaDelGasto'
import { partesDeUnaPersona, type ParteDeUnGasto } from '../../../lib/miCuenta'
import { rangoDePastilla } from '../../logros/momentos/hoja/textosHoja'
import { BOTON_ORO } from '../../ui/botonesOro'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import type { GastoCompartido } from '../../../lib/gastosCompartidos'
import { modoDelDinero, tocaPreguntarElModo, TEXTO_MODO } from '../../../lib/modoDinero'
import { CarasMontadas, ComoLlevaisElDinero, useAdultos } from './ComoLlevaisElDinero'

const VACIO = 'Aquí se irán añadiendo los gastos de tu ruta y lo que apuntes tú.'
const VACIO_DE_LO_TUYO = 'Aquí puedes apuntar tus compras o un regalo'
const SUB_DE_LO_TUYO = 'Todo lo que pongas aquí solo lo verás tú'

/** La sombra de las cajas de la pantalla. */
const caja = { border: '1px solid rgba(28,34,48,.07)', boxShadow: '0 1px 2px rgba(28,34,48,.05),0 12px 30px -22px rgba(28,34,48,.35)' }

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
      className="zona-toque flex h-[36px] flex-1 items-center justify-center rounded-full"
      style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.1em', textTransform: 'uppercase', background: valor === id ? '#FFFDF8' : 'transparent', color: valor === id ? '#1C2230' : 'rgba(255,253,248,.7)' }}
    >
      {texto}
    </button>
  )
  return (
    <div role="tablist" aria-label="Cuenta" data-interruptor-cuenta className="relative flex flex-none gap-1 rounded-full p-[3px]" style={{ background: '#1C2230' }}>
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
  const [filtro, setFiltro] = useState('todo')
  const [porCategorias, setPorCategorias] = useState(false)
  const [anadiendo, setAnadiendo] = useState(false)
  const resaltado = useGastosCompartidos((s) => s.resaltado)
  const quitarCompartido = useGastosCompartidos((s) => s.quitar)
  const removeGastoExtra = useRouteStore((s) => s.removeGastoExtra)
  const [error, setError] = useState<string | null>(null)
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
  const misDelGrupo = gv.compartido ? todasLasLineas.filter((l) => {
    const g = todosLosGastos.find((x) => x.id === l.compartido?.gastoId)
    if (!g || l.compartido?.vista !== 'grupo' || misPartes.has(l.id) || !gv.yoId) return false
    const pagan = g.pagadoPor?.length ? g.pagadoPor : [g.autorId]
    return g.entre?.length === 1 && g.entre[0] === gv.yoId && pagan.length === 1 && pagan[0] === gv.yoId
  }) : []
  const soloMiasDelGrupo = enMia ? misDelGrupo : []
  const lineasDeAhora = enMia ? [...comunesMias, ...soloMiasDelGrupo, ...enMiCuentaMias, ...loMio] : [...todasLasLineas, ...lineasSueltas]
  const gastoDe = (l: LineaPresupuesto) => {
    const id = l.compartido?.gastoId ?? (l.id.startsWith('gasto-') ? l.id.slice(6) : null)
    return id ? todosLosGastos.find((x) => x.id === id) : undefined
  }
  const extraDe = (l: LineaPresupuesto) => (route.gastosExtras ?? []).find((x) => `extra-${x.id}` === l.id)
  // (V130l §1) Lo apuntado a mano, en la categoría que se eligió; lo de una reserva, en la suya.
  const categoriaDe = (l: LineaPresupuesto): Categoria => {
    const manual = gastoDe(l) ?? extraDe(l)
    if (manual) return esCategoriaApuntada(manual.categoria) ? manual.categoria : 'extras'
    return categoriaSinLinea.get(l.id) ?? categoriaDeLinea(l, reservations)
  }
  // (V130l §2) El día de cada gasto.
  const dias = diasDelViaje(route)
  const diaDe = (l: LineaPresupuesto): string => {
    const g = gastoDe(l)
    if (g) return g.dia ? diaDeLaFecha(dias, g.dia) : diaDeLaFecha(dias, fechaDeCuando(g.creadoEn))
    const x = extraDe(l)
    if (x) return x.dia ? diaDeLaFecha(dias, x.dia) : diaDeLaFecha(dias, fechaDeCuando(Number(x.id.replace(/^extra-/, '')) || null))
    return diaDeLaFecha(dias, route.diaDelGasto?.[l.id])
  }
  // (V113z) Un gasto apuntado solo lo ve quien lo apuntó, quien lo pagó y para quien es.
  const loVeo = (l: LineaPresupuesto): boolean => {
    const g = gastoDe(l)
    if (!g || !gv.yoId) return true
    return g.autorId === gv.yoId || Boolean(g.pagadoPor?.includes(gv.yoId)) || !g.entre?.length || g.entre.includes(gv.yoId)
  }
  const visibles = lineasDeAhora.filter(loVeo)

  // En las pestañas comunes solo suma lo del grupo (ni lo pendiente ni lo «solo para mí»).
  const sumaDe = (ls: LineaPresupuesto[]) => sumar(ls.flatMap((l) => (l.enMonedaViajero ? [l.enMonedaViajero] : [])), moneda)
  const totalConLoMio = soloMiasDelGrupo.length > 0 ? sumar([totalMio, sumaDe(soloMiasDelGrupo)], moneda) : totalMio
  const importeArriba = enMia ? totalConLoMio : totalComun
  const sumaEnPantalla = (ls: LineaPresupuesto[]) => sumar(ls.filter((l) => enMia || lineaCuenta(l)).flatMap((l) => {
    const i = enMia ? (misPartes.get(l.id) ?? l.enMonedaViajero) : l.enMonedaViajero
    return i ? [i] : []
  }), moneda)

  // (V130l §1 y §3) Las categorías, en su orden; la barra de colores de la tarjeta.
  const segmentos = CATEGORIAS_DE_GASTO.flatMap((id) => {
    const lineas = visibles.filter((l) => categoriaDe(l) === id && (enMia || lineaCuenta(l)))
    return lineas.length > 0 ? [{ id, titulo: CATEGORIA[id].nombre, suma: sumaEnPantalla(lineas), color: CATEGORIA[id].color }] : []
  })

  // (V130l §3) «Has pagado» (lo que yo he puesto; «Por parejas», los dos) y «Te toca».
  const pagadoComun = cuentas.aportaciones.reduce((t, a) => t + (a.pagan.length ? (a.centimos * a.pagan.filter((p) => miLado.includes(p)).length) / a.pagan.length : 0), 0)
  const hasPagado = sumar([aMiMoneda(Math.round(pagadoComun)), ...(enMia ? [sumaDe(loMio), sumaDe(enMiCuentaMias)] : []), sumaDe(misDelGrupo)], moneda)
  const teToca = sumar([miParte, sumaDe(misDelGrupo)], moneda)

  const nombreDeFila = (categoria: Categoria, l: LineaPresupuesto) => `${categoria}|${l.nombre}`
  // Si dos líneas se leerían igual (dos coches de la misma compañía), se distinguen por quién la pagó (Design «Coche compartido»).
  const repetidos = new Set(visibles.map((l) => nombreDeFila(categoriaDe(l), l)).filter((k, i, todas) => todas.indexOf(k) !== i))
  const tituloDe = (l: LineaPresupuesto, categoria: Categoria): string => {
    const quien = repetidos.has(nombreDeFila(categoria, l)) ? aportacionDe(l)?.pagan[0] : undefined
    return quien ? `${l.nombre} · ${quien === gv.yoId ? 'tú' : cuentas.nombreDe(quien)}` : l.nombre
  }

  // (V123a §4) Tocar una línea: un gasto apuntado a mano abre su hoja de siempre; lo que viene de una reserva, la ventanita del precio (bloqueada sin permiso).
  const lineaDe = (id: string) => [...todasLasLineas, ...loMio, ...enMiCuentaMias].find((l) => l.id === id)
  const alTocar = (l: LineaPresupuesto): (() => void) | undefined => {
    const gasto = gastoDe(l)
    // (10N10) El mío y, si puedo decidir, los del grupo.
    if (gasto) return gasto.autorId === gv.yoId || (l.compartido?.vista === 'grupo' && gv.puedeDecidir) ? () => setGastoEditando(gasto) : undefined
    return lineaDe(l.id) && (l.abrir.tipo !== 'extra' || l.id.startsWith('mi-') || l.id.startsWith('seguro-doc-')) ? () => setHoja(l.id) : undefined
  }
  // (V123a §5) La cruz, solo en lo apuntado a mano y solo quien lo añadió o el administrador.
  const alQuitar = (l: LineaPresupuesto): (() => void) | undefined => {
    const local = extraDe(l)
    if (local) return gv.compartido && gv.esInvitado ? undefined : () => removeGastoExtra(local.id)
    const g = gastoDe(l)
    if (!g || !(g.autorId === gv.yoId || gv.personas.find((p) => p.id === gv.yoId)?.esAdmin)) return undefined
    return () => {
      setError(null)
      void quitarCompartido(g.id).then((fallo) => fallo && setError(fallo))
    }
  }

  const filaDe = (l: LineaPresupuesto, categoria: Categoria): FilaDeLaLista => {
    const gasto = gastoDe(l)
    const local = extraDe(l)
    const vista = gasto ? l.compartido?.vista : undefined
    const parte = enMia ? misPartes.get(l.id) : undefined
    const enMiMoneda = l.enMonedaViajero
    const otraMoneda = l.precio.currency !== moneda
    const entero = enMiMoneda && otraMoneda ? `≈ ${formatoImporte(enMiMoneda)}` : formatoImporte(l.precio)
    // (V116b) «Pagó ALI · para»: en lo común que no es solo de quien lo pagó.
    const x = !gv.compartido || junto || l.miCuenta ? undefined : (parteDe.get(l.id)?.aportacion ?? aportacionDe(l))
    const comun = x && !(x.entre.length === 1 && x.pagan.length === 1 && x.entre[0] === x.pagan[0]) ? x : undefined
    const privado = conInterruptor && enMia && !misPartes.has(l.id) && !junto && (vista === 'mio' || !gasto) && !l.miCuenta
    const debajo: string[] = []
    if (parte) {
      if (enMiMoneda && Math.round(parte.amount * 100) !== Math.round(enMiMoneda.amount * 100)) debajo.push(`de ${formatoImporte(enMiMoneda)}`)
    } else {
      if (otraMoneda) debajo.push(enMiMoneda ? formatoImporte(l.precio) : 'Sin cambio a tu moneda')
      // (V130l §1) En la común, lo que me toca a mí.
      const mia = comun && !enMia ? misPartes.get(l.id) : undefined
      if (mia && mia.amount > 0) debajo.push(`Tu parte ${formatoImporte(mia)}`)
    }
    const nota =
      vista === 'pendiente' ? `Pendiente de ${gv.nombreAdmin || 'el administrador'}`
      : vista === 'rechazado' ? `${gv.nombreAdmin || 'El administrador'} prefirió no sumarlo · ahora solo para ti`
      : conInterruptor && l.miCuenta ? 'Mi cuenta' : undefined
    return {
      id: l.id,
      nombre: l.nombre,
      titulo: tituloDe(l, categoria),
      categoria,
      abrir: l.abrir.tipo,
      importe: parte ? formatoImporte(parte) : entero,
      debajo,
      pago: comun ? quienPago(gv.yoId, comun.pagan, cuentas.nombreDe) : undefined,
      para: comun ? cuentas.personas.filter((p) => comun.entre.includes(p.id)) : undefined,
      privado,
      dia: junto && !enMia && dias.length > 0 ? nombreDelDia(diaDe(l)) : undefined,
      nota,
      vista,
      manual: Boolean(gasto || local),
      verde: Boolean(resaltado !== null && gasto?.id === resaltado),
      onClick: alTocar(l),
      onQuitar: alQuitar(l),
    }
  }

  // (V130l §2) Los filtros por día.
  const elegido = filtro === 'todo' || filtro === ANTES || dias.includes(filtro) ? filtro : 'todo'
  const delDia = (v: string) => (v === 'todo' ? visibles : visibles.filter((l) => diaDe(l) === v))
  const enLista = dias.length > 0 ? delDia(elegido) : visibles
  const grupos: GrupoDeGastos[] = CATEGORIAS_DE_GASTO.flatMap((id) => {
    const lineas = enLista.filter((l) => categoriaDe(l) === id)
    return lineas.length > 0 ? [{ id, total: formatoImporte(sumaEnPantalla(lineas)), filas: lineas.map((l) => filaDe(l, id)) }] : []
  })
  const cuantos = `${enLista.length} ${enLista.length === 1 ? 'gasto' : 'gastos'}`
  const debajoDelDia = (v: string) => {
    const ls = delDia(v)
    if (ls.length === 0) return '—'
    return formatoImporte({ ...sumaEnPantalla(ls), amount: Math.round(sumaEnPantalla(ls).amount) })
  }
  const lineaAbierta = hoja ? lineaDe(hoja) : undefined

  const fechaCambio = cambio?.fecha ? new Date(`${cambio.fecha}T12:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : null
  const rango = route.answers?.dateRange
  const bajoElTitulo = [route.destination, rango?.start && rango?.end ? rangoDePastilla(rango.start, rango.end) : '', conInterruptor ? `${gv.personas.length} viajeros` : ''].filter(Boolean).join(' · ')
  // (V130i) El nombre de la pareja.
  const nombresDeMiLado = enPareja ? miLado.filter((id) => id !== gv.yoId).map((id) => cuentas.nombreDe(id)) : []
  const subDeGastos = !enMia ? undefined : junto ? SUB_DE_LO_TUYO : enPareja ? `Lo que os toca a ti y a ${juntarNombres(nombresDeMiLado)}` : undefined
  const conDetalle = conInterruptor && !junto

  const dato = (nombre: string, texto: string, valor: string, rojo = false, atributo: Record<string, string> = {}) => (
    <span className="flex min-w-0 flex-1 flex-col gap-1" {...atributo}>
      <span className="text-[12px] text-[#FFFDF8]/70">{nombre}</span>
      <span data-dato={texto} className="whitespace-nowrap" style={{ font: "400 24px/1 'Instrument Serif',serif", color: rojo ? 'oklch(0.82 0.11 20)' : '#FFFDF8' }}>{valor}</span>
    </span>
  )

  return createPortal(
    <div className="map-cover-overlay fixed inset-0 z-[80] flex flex-col bg-marmol" role="dialog" aria-modal="true" aria-labelledby="titulo-presupuesto" data-flotantes>
      <div className="flex flex-none items-center gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] md:px-8">
        <button type="button" onClick={cerrar} aria-label="Atrás" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#FFFDF8] text-text shadow-[0_1px_2px_rgba(28,34,48,.08)]">
          <Icono nombre="atras" size={18} />
        </button>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span id="titulo-presupuesto" style={{ font: "400 28px/1 'Instrument Serif',serif" }}>
            Presupuesto
          </span>
          <span data-junto-al-total className="truncate text-[12px] text-text/55">{bajoElTitulo}</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 pt-1.5 md:px-8" style={{ paddingBottom: huecoAlFinal }}>
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3.5">
          {conInterruptor && <InterruptorDeCuenta valor={pestana} onCambio={setPestana} nombreComun={nombreComun} />}
          <div data-tarjeta-total className="relative flex flex-none flex-col gap-3 overflow-hidden rounded-[26px] bg-[#1C2230] px-[18px] pb-4 pt-[18px] text-[#FFFDF8]">
            <span aria-hidden="true" className="absolute -right-10 -top-[50px] h-40 w-40 rounded-full" style={{ background: 'rgba(233,199,122,.3)', filter: 'blur(28px)' }} />
            <span className="relative flex flex-col gap-1">
              <span data-total-del-viaje className="text-[13px] text-[#FFFDF8]/70">{!conInterruptor ? 'Total del viaje' : enMia ? 'Tu coste del viaje' : 'Gasto total del viaje'}</span>
              {/* El total se achica si es largo para no partirse en dos líneas. */}
              <span data-importe-arriba className="whitespace-nowrap" style={{ font: `400 ${formatoImporte(importeArriba).length <= 7 ? 54 : formatoImporte(importeArriba).length <= 9 ? 44 : 36}px/.95 'Instrument Serif',serif` }}>
                {formatoImporte(importeArriba)}
              </span>
            </span>
            {conInterruptor && !enMia && adultos.length > 1 && (
              <button type="button" data-pastilla-modo={modo} disabled={!gv.puedeDecidir} onClick={() => setEligiendoModo(true)} className="zona-toque relative flex h-9 w-fit items-center gap-2 rounded-full pl-1.5 pr-3 text-[12.5px] font-semibold" style={{ border: '1px solid rgba(233,199,122,.55)', background: 'rgba(255,253,248,.06)', color: '#F3D88F' }}>
                <CarasMontadas personas={adultos} tam={22} borde="#1C2230" />
                {TEXTO_MODO[modo]}
                {gv.puedeDecidir && <span aria-hidden="true">⌄</span>}
              </button>
            )}
            {conDetalle && (
              <span className="relative flex gap-4 pt-3" style={{ borderTop: '1px solid rgba(255,253,248,.14)' }}>
                {dato('Has pagado', 'pagado', formatoImporte(hasPagado))}
                <span aria-hidden="true" className="w-px self-stretch bg-[#FFFDF8]/15" />
                {enMia
                  ? dato('Pendiente de pagar', 'pendiente', cuentas.texto(debo), debo > 0)
                  : dato('Te toca', 'toca', formatoImporte(teToca))}
              </span>
            )}
            {segmentos.length > 0 && (
              <>
                <div className="relative flex h-2 gap-0.5 overflow-hidden rounded-lg bg-[#FFFDF8]/10">
                  {segmentos.map((s) => (
                    <span key={s.id} style={{ width: importeArriba.amount > 0 ? `${(s.suma.amount / importeArriba.amount) * 100}%` : '0%', background: s.color, transition: 'width .5s cubic-bezier(.2,.8,.2,1)' }} />
                  ))}
                </div>
                <button type="button" data-por-categorias aria-expanded={porCategorias} onClick={() => setPorCategorias((v) => !v)} className="zona-toque relative flex items-center justify-between text-left text-[13px] font-semibold">
                  <span>Por categorías · {segmentos.length}</span>
                  <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFFDF8]/10">{porCategorias ? '⌃' : '⌄'}</span>
                </button>
                {porCategorias && (
                  <div data-leyenda className="relative flex flex-col gap-2">
                    {segmentos.map((s) => (
                      <span key={s.id} data-leyenda-item={s.id} className="flex items-center gap-2 text-[13px] text-[#FFFDF8]/85">
                        <span className="h-2 w-2 flex-none rounded-full" style={{ background: s.color }} />
                        <span className="min-w-0 flex-1">{s.titulo}</span>
                        <span style={{ font: "500 13px 'Geist Mono',monospace" }}>{formatoImporte(s.suma)}</span>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* (V130l §3) «¿Quién debe a quién?», una fila, en las dos pestañas. */}
          {conDetalle && hayComunes && <TarjetaCuentas onAbrir={() => setCuentasAbiertas(true)} />}

          <div className="flex items-baseline justify-between gap-3 px-1 pt-1">
            <span style={{ font: "400 24px/1 'Instrument Serif',serif" }}>Gastos</span>
            <span data-cuantos-gastos className="text-[12px] text-text/55">{dias.length > 0 && elegido !== 'todo' ? `${elegido === ANTES ? 'Antes del viaje' : nombreDelDia(elegido)} · ${cuantos}` : cuantos}</span>
          </div>
          {subDeGastos && <span data-bloque-sub className="-mt-2 px-1 text-[12px] leading-[1.4] text-text/55">{subDeGastos}</span>}
          {dias.length > 0 && <DiasDelGasto datos="filtro" conTodo dias={dias} elegido={elegido} onElegir={setFiltro} debajo={debajoDelDia} />}
          {grupos.length > 0 ? (
            <ListaDeGastos grupos={grupos} />
          ) : (
            <span data-linea-vacia className="rounded-[18px] px-4 py-4 text-center text-[13px] leading-[1.45] text-text/55" style={{ border: '1.5px dashed rgba(181,138,46,.45)' }}>
              {elegido !== 'todo' ? 'Nada este día.' : junto && enMia ? VACIO_DE_LO_TUYO : VACIO}
            </span>
          )}
          {error && (
            <p role="alert" className="text-[12.5px] text-accent-red">
              {error}
            </p>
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

      {/* (V130l; Design 16) [Añadir gasto], siempre abajo. */}
      <div data-evitar-flotantes className="flex-none px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2 md:px-8">
        <button type="button" onClick={() => setAnadiendo(true)} data-anadir-gasto className="mx-auto flex h-[54px] w-full max-w-lg items-center justify-center gap-2 rounded-[18px] text-[15px] font-semibold" style={BOTON_ORO}>
          <Icono nombre="anadir" size={16} />
          Añadir gasto
        </button>
      </div>

      {lineaAbierta && <PrecioDeLaLinea key={lineaAbierta.id} linea={lineaAbierta} pagan={aportacionDe(lineaAbierta)?.pagan ?? null} onClose={() => setHoja(null)} />}
      {cuentasAbiertas !== false && gv.compartido && <PantallaCuentas persona={cuentasAbiertas === true ? null : cuentasAbiertas} onCerrar={() => setCuentasAbiertas(false)} />}
      {anadiendo && <HojaAnadirGasto gv={gv} moneda={moneda} local={!gv.compartido} pestana={enMia || !conInterruptor ? (conInterruptor ? 'mia' : 'comun') : 'comun'} cuenta={cuentaComun} onClose={() => setAnadiendo(false)} />}
      {gastoEditando && <HojaAnadirGasto gv={gv} moneda={moneda} pestana={gastoEditando.ambito === 'mio' ? 'mia' : 'comun'} cuenta={cuentaComun} editar={gastoEditando} onClose={() => setGastoEditando(null)} />}
      {(obligado || eligiendoModo) && (
        <ComoLlevaisElDinero
          obligada={obligado}
          onCerrar={() => {
            // (V130l §4) La primera vez (cuando sale sola), al elegir se abre la «Cuenta común».
            if (obligado) setPestana('comun')
            setEligiendoModo(false)
          }}
        />
      )}
      {hojaMoneda && <HojaMonedaViajero etiqueta="Presupuesto" onCerrar={() => setHojaMoneda(false)} />}
    </div>,
    document.body,
  )
}
