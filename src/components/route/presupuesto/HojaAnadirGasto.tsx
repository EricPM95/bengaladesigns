import { useState } from 'react'
import { HojaAbajo } from '../reservas/HojaAbajo'
import { InterruptorMiCuenta } from './InterruptorMiCuenta'
import { BloqueDinero, textoDelBoton, tituloAnadirGasto, type CuentaComun } from './BloqueDinero'
import { estadoInicial, type AmbitoGasto, type GastoCompartido } from '../../../lib/gastosCompartidos'
import type { GastosDelViaje } from '../../../hooks/useGastosDelViaje'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { usePrecioEditable } from '../../../lib/useMoneda'
import { inicialDe, nombreDe } from '../../../store/useViajeCompartido'
import { Icono } from '../../ui/Icono'
import { nombreVisible } from '../../../lib/nombrePersona'
import { nombreDeLaCuentaComun } from '../../../lib/cuentaDelViaje'
import { esNino } from '../../../lib/quienVa'
import { categoriaQueSuena, esCategoriaApuntada, type CategoriaApuntada } from '../../../lib/lineasDelPresupuesto'
import { PastillasDeCategoria } from './PastillasDeCategoria'
import { DiasDelGasto } from './DiasDelGasto'
import { ESTILO_PREGUNTA } from '../../ui/PersonasCuadradas'
import { useRouteStore } from '../../../store/useRouteStore'
import { hoyDelViaje } from '../../../lib/diasPasados'
import { diaDeLaFecha, diasDelViaje, fechaDeCuando } from '../../../lib/diaDelGasto'

const CAMPO = 'h-[52px] min-w-0 rounded-[16px] border border-text/[.12] bg-white px-4 text-[15px] outline-none focus:border-text/40'

/** El círculo con la inicial de una persona (el del administrador, oscuro; los demás, dorado), para ENSEÑAR quién es (nunca para elegir: para elegir, `PersonasCuadradas`). */
export function InicialDePersona({ nombre, esAdmin, tam = 20 }: { nombre: string; esAdmin: boolean; tam?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: tam, height: tam, flex: 'none', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: esAdmin ? '#1C2230' : 'linear-gradient(145deg,#FFF6DC,#E9C77A 55%,#C99A44)', color: esAdmin ? '#FFFDF8' : '#1C2230', font: `600 ${Math.round(tam * 0.5)}px/1 'Geist'` }}
    >
      {(nombre[0] ?? '·').toUpperCase()}
    </span>
  )
}

/**
 * «AÑADIR A MI CUENTA» / «AÑADIR A LA CUENTA COMÚN» (Tanda 10N10 §6; V130i: una sola cuenta común, categorías y «Todo junto»). El gasto suelto del presupuesto NO pregunta «¿Para quién es?»: va a la pestaña desde la que se abre,
 * y el título lo dice. Orden: 1) concepto; 3) «¿Cuánto ha costado en total?» con su moneda; 4) «¿Quién lo ha pagado?» (cuadrados, si es común y para más de uno); 5) la línea pequeña de a dónde va el dinero; 6) el botón.
 *   · «Mi cuenta»: solo el concepto y el precio; bajo el título, «Solo lo ves tú» (V130h).
 *   · cuenta común: «Lo ve todo el grupo», «¿Para quién es?» (todos marcados) y «¿Quién lo ha pagado?».
 *   · `editar`: la misma hoja para cambiar el precio, la cuenta o quién lo pagó, o quitarlo; al guardar todo se recalcula.
 */
export function HojaAnadirGasto({ gv, onClose, editar, pestana = 'comun', cuenta = 'grupo', local = false }: { /** (V130l) Viajando solo: el gasto se guarda en la ruta. */ local?: boolean; gv: GastosDelViaje; moneda: string; onClose: () => void; editar?: GastoCompartido; pestana?: 'mia' | 'comun'; cuenta?: CuentaComun }) {
  const route = useRouteStore((s) => s.route)
  const addGastoExtra = useRouteStore((s) => s.addGastoExtra)
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  // (V130l §5) «¿Cuándo?»: hoy durante el viaje, «Antes» antes de empezar.
  const dias = diasDelViaje(route)
  const hoy = route ? hoyDelViaje(route, simulada) : ''
  const [dia, setDia] = useState(() => (editar ? (editar.dia ? diaDeLaFecha(dias, editar.dia) : diaDeLaFecha(dias, fechaDeCuando(editar.creadoEn))) : diaDeLaFecha(dias, hoy)))
  const diaFinal = dias.length > 0 ? dia : undefined
  const anadir = useGastosCompartidos((s) => s.anadir)
  const editarGasto = useGastosCompartidos((s) => s.editar)
  const quitar = useGastosCompartidos((s) => s.quitar)
  const exMiembros = useGastosCompartidos((st) => st.exMiembros)
  const [nombre, setNombre] = useState(editar?.nombre ?? '')
  // (V130i §4) La que suena por el nombre, hasta que se toque otra; lo apuntado antes sin categoría, «Extras».
  const [categoriaElegida, setCategoria] = useState<CategoriaApuntada | null>(editar ? (esCategoriaApuntada(editar.categoria) ? editar.categoria : 'extras') : null)
  const categoria = categoriaElegida ?? categoriaQueSuena(nombre)
  const precioEstado = usePrecioEditable(editar?.precio ?? null)
  // La cuenta: al añadir, la de la pestaña; al editar, la del gasto (se puede cambiar).
  const [cuentaElegida, setCuentaElegida] = useState<'mia' | 'comun'>(editar ? (editar.ambito === 'mio' ? 'mia' : 'comun') : pestana)
  const comun = !local && cuentaElegida === 'comun'
  const todosIds = gv.personas.map((p) => p.id)
  const idsDeSalidas = editar ? [...new Set([...editar.pagadoPor, ...editar.entre])].filter((id) => !todosIds.includes(id)) : []
  // Quien añade el gasto, el primero de la lista (y ya marcado en «¿Quién lo ha pagado?»).
  const personasConYoPrimero = [...gv.personas].sort((a, b) => Number(b.id === gv.yoId) - Number(a.id === gv.yoId))
  const lista = [...personasConYoPrimero, ...idsDeSalidas.map((id) => ({ id, nombre: exMiembros.find((e) => e.id === id)?.nombre ?? null, foto: null, esAdmin: false }))]
  // (V120g §2) Los niños salen con su etiqueta: van en el gasto, pero no pagan ni cuentan al repartir.
  // (V130h §1) Mi casilla dice «TÚ» (con mi inicial).
  const personas = lista.map((p) => ({ id: p.id, nombre: p.id === gv.yoId ? 'TÚ' : nombreDe(p), inicial: p.id === gv.yoId ? inicialDe({ ...p, nombre: nombreDe(p) || null, inicial: null }) : undefined, nino: esNino(p as { edad?: number | null }) }))
  const [pagadoPor, setPagadoPor] = useState<string[]>(editar && editar.pagadoPor.length > 0 ? editar.pagadoPor : gv.yoId ? [gv.yoId] : [])
  // (V130h §5) «¿Para quién es?»: todos marcados de entrada.
  const [entre, setEntre] = useState<string[]>(editar && editar.entre.length > 0 ? editar.entre : todosIds)
  const [enCurso, setEnCurso] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmarQuitar, setConfirmarQuitar] = useState(false)
  // (V124g §1) La cuenta solo la cambia quien pagó el gasto (lo «solo mío» es de quien lo apuntó).
  const loPagueYo = !editar || editar.ambito === 'mio' || (editar.pagadoPor.length === 1 ? editar.pagadoPor[0] === gv.yoId : editar.pagadoPor.length === 0 && editar.autorId === gv.yoId)
  const precio = precioEstado.importe
  const admin = nombreVisible(gv.nombreAdmin) || 'el administrador'
  const alternar = (lista: string[], id: string) => (lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id])

  const paraTodos = todosIds.every((id) => entre.includes(id))
  const entreFinal = !comun || entre.length === 0 ? [] : !paraTodos ? entre : cuenta === 'grupo' ? todosIds : []
  const pagadoFinal = comun ? (pagadoPor.length > 0 ? pagadoPor : gv.yoId ? [gv.yoId] : []) : []
  const listo = Boolean(nombre.trim()) && precio !== null && (!comun || pagadoFinal.length > 0)
  const marcadosParaLinea = comun ? (entreFinal.length > 0 ? entreFinal : todosIds) : gv.yoId ? [gv.yoId] : []
  const normal = editar ? 'Guardar cambios' : 'Añadir gasto'
  const boton = editar ? normal : textoDelBoton({ normal, solo: !comun, marcados: comun ? marcadosParaLinea : [], yoId: gv.yoId, permiso: gv.puedeDecidir ? 'editar' : 'recomendar', nombreAdmin: gv.nombreAdmin })
  const titulo = editar ? 'Editar gasto' : local ? 'Añadir gasto' : tituloAnadirGasto(pestana === 'mia' ? 'mia' : cuenta)

  const enviar = async () => {
    if (!listo || !precio || enCurso) return
    if (local) {
      addGastoExtra({ id: `extra-${Date.now()}`, nombre: nombre.trim(), precio, categoria, ...(diaFinal ? { dia: diaFinal } : null) })
      onClose()
      return
    }
    setEnCurso(true)
    setError(null)
    const ambito: AmbitoGasto = comun ? 'grupo' : 'mio'
    let fallo: string | null
    if (editar && (editar.ambito === 'mio') === comun) {
      // Cambia de cuenta: se quita y se vuelve a apuntar en la otra (la base de datos no deja cambiar el ámbito de un gasto).
      fallo = await quitar(editar.id)
      if (!fallo) fallo = await anadir({ categoria, dia: diaFinal, nombre: nombre.trim(), precio, ambito, estado: estadoInicial(ambito, gv.puedeDecidir), pagadoPor: pagadoFinal, entre: entreFinal })
    } else if (editar) {
      fallo = await editarGasto(editar.id, { categoria, dia: diaFinal, nombre: nombre.trim(), precio, pagadoPor: pagadoFinal, entre: entreFinal })
    } else {
      fallo = await anadir({ categoria, dia: diaFinal, nombre: nombre.trim(), precio, ambito, estado: estadoInicial(ambito, gv.puedeDecidir), pagadoPor: pagadoFinal, entre: entreFinal })
    }
    setEnCurso(false)
    if (fallo) setError(fallo)
    else onClose()
  }

  const quitarGasto = async () => {
    if (!editar) return
    setEnCurso(true)
    const fallo = await quitar(editar.id)
    setEnCurso(false)
    if (fallo) setError(fallo)
    else onClose()
  }

  return (
    <HojaAbajo titleId="hoja-anadir-gasto" onClose={onClose} capa={100}>
      <h2 data-titulo-de-hoja="1" id="hoja-anadir-gasto" data-titulo-hoja-gasto className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
        {titulo}
      </h2>
      {/* (V130h §5) Quién lo ve, bajo el título. */}
      <p data-quien-lo-ve={comun ? 'grupo' : 'yo'} className="mt-1.5 flex items-center gap-1.5 text-[12px] text-text/50">
        <Icono nombre={comun ? 'compartido' : 'candado'} size={13} />
        {comun ? 'Lo ve todo el grupo' : 'Solo lo ves tú'}
      </p>
      <div className="mt-3 flex flex-col gap-5">
        {editar && (
          <InterruptorMiCuenta
            datos="gasto-cuenta"
            valor={cuentaElegida}
            nombreComun={nombreDeLaCuentaComun()}
            bloqueado={!loPagueYo}
            sinPermiso={!loPagueYo}
            onCambio={setCuentaElegida}
          />
        )}
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Cena el primer día" aria-label="Nombre del gasto" data-gasto-nombre className={CAMPO} />
        <BloqueDinero
          tipo="gasto"
          solo={!comun}
          trasElPrecio={
            <>
              {dias.length > 0 && (
                <div className="flex flex-col gap-2" data-gasto-cuando>
                  <span style={ESTILO_PREGUNTA}>¿Cuándo?</span>
                  <DiasDelGasto datos="cuando" dias={dias} elegido={dia} onElegir={setDia} hoy={hoy} />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <span style={ESTILO_PREGUNTA}>¿Qué es?</span>
                <PastillasDeCategoria valor={categoria} onElegir={setCategoria} />
              </div>
            </>
          }
          personas={personas}
          yoId={gv.yoId}
          paraQuien={entre}
          onParaQuien={(id) => setEntre((actual) => (actual.includes(id) && actual.length <= 1 ? actual : alternar(actual, id)))}
          precio={precioEstado}
          pagadoPor={pagadoPor}
          onPagadoPor={(id) => setPagadoPor((actual) => (actual.includes(id) && actual.length <= 1 ? actual : alternar(actual, id)))}
          cuenta={cuenta}
          permiso={gv.puedeDecidir ? 'editar' : 'recomendar'}
          nombreAdmin={admin}
        />
        {error && (
          <p role="alert" className="text-[13px] text-accent-red">
            {error}
          </p>
        )}
        <button type="button" disabled={!listo || enCurso} onClick={() => void enviar()} data-gasto-enviar className="btn-champan mt-1 h-[54px] w-full rounded-full text-[15px] font-semibold transition-transform active:scale-[.98] disabled:opacity-40">
          {boton}
        </button>
        {editar && (
          confirmarQuitar ? (
            <div className="flex items-center justify-center gap-4" data-gasto-confirmar-quitar>
              <button type="button" onClick={() => void quitarGasto()} disabled={enCurso} className="text-[14px] font-semibold text-accent-red">
                Sí, quitar el gasto
              </button>
              <button type="button" onClick={() => setConfirmarQuitar(false)} className="text-[14px] font-medium text-text/60">
                No
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmarQuitar(true)} data-gasto-quitar className="text-center text-[14px] font-semibold text-accent-red">
              Quitar este gasto
            </button>
          )
        )}
      </div>
    </HojaAbajo>
  )
}
