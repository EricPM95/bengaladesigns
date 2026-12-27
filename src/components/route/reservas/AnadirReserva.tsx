import { revisarFechasDelPapel } from '../../../lib/papelDelViaje'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { useAnadirReservaStore } from '../../../store/useAnadirReservaStore'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'
import { useAlojamientoUi } from '../../../store/useAlojamientoUi'
import { Hoja, BotonHoja, DosBotonesHoja } from '../../ui/Hoja'
import { DORADO } from '../../ui/botonesOro'
import { Icono } from '../../ui/Icono'
import type { NombreIcono } from '../../../lib/iconos'
import { buildDestinationSegments } from '../../../lib/destinationSegments'
import { adaptarDiasDeCoche } from '../../../lib/adaptarVuelos'
import { dayOnDate } from '../../../lib/bookings'
import { avisoDeColocada, guardarYLlevarAlDia } from '../../../lib/colocadaEnDias'
import { accionDeVuelo, CASILLAS_DE_ANADIR, esTipoExtra, type CasillaDeAnadir } from '../../../lib/reservasExtra'
import { ICONOS } from './BloqueReservas'
import { HojaReservaCoche } from './ReservaDelCoche'
import { guardarMiCoche } from './CocheMio'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { HojaEsOtroSitio } from './ReservaEnGrupo'
import { claveDeCoche, esOtroNombre } from '../../../lib/reservaEnGrupo'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { useSubirReservaStore } from '../../../store/useSubirReservaStore'
import { PuertaSubirReserva } from './PuertaSubirReserva'
import { esDestinoDeCoche } from '../../../lib/experienceCategoryBank'
import { mandarAOtroBloque } from '../../../lib/mandarAOtroBloque'
import { leerBillete, leerExcursion, leerReservaCoche, type DatosReservaCocheLeida } from '../../../lib/billeteLeer'
import type { LeidoExtra } from '../../../lib/borradorDeLoLeido'
import type { TipoExtra } from '../../../lib/reservasExtra'

/**
 * (V75; Design «Añadir una reserva» R1a, R2, R7a y R7b) «+ AÑADIR UNA RESERVA»: el botón ancho de borde dorado (el claro de siempre, `BOTON_CLARO`) justo debajo de «X de N reservas listas», y la hoja «Añade una reserva» con las nueve casillas.
 * LA HOJA SOLO REPARTE, no hay una segunda forma de guardar nada:
 *   · Vuelo, Alojamiento, Entrada, Excursión o tour y Coche de alquiler abren SU hoja de siempre (la del vuelo en «Llegada y vuelta», «Tu alojamiento», el buscador de la entrada, «¿Qué excursión tienes?», la hoja del coche) y se guardan donde siempre.
 *   · Tren, Autobús, Ferry y Otra abren la hoja nueva (`HojaReservaExtra`, carga perezosa) y crean su propio bloque en RESERVAS.
 * El vuelo, en un viaje de un solo destino, solo admite una ida y una vuelta: con la ida puesta abre directamente «Tu vuelo de vuelta»; con las dos, «Ya tienes tus vuelos. ¿Quieres cambiar alguno?» (R7a).
 * En un multidestino nada cambia: se abre su bloque de siempre (el primer destino).
 * El estado de la hoja abierta vive en `useAnadirReservaStore` (también `window.__anadirReserva` en desarrollo).
 */
const HojaReservaExtra = lazy(() => import('./HojaReservaExtra'))

/** El botón ancho «+ Añadir una reserva» (R1a). */
export function BotonAnadirUnaReserva() {
  const abrirMenu = useAnadirReservaStore((state) => state.abrirMenu)
  return (
    <button
      type="button"
      onClick={abrirMenu}
      data-anadir-una-reserva
      className="flex h-[54px] w-full items-center justify-center gap-1.5 rounded-[18px] text-[15.5px] font-bold"
      style={{ background: 'var(--azul-noche-degradado)', color: '#F3D88F', border: 'none' }}
    >
      <Icono nombre="anadir" size={16} />
      Añadir otra reserva
    </button>
  )
}

/** El icono de cada casilla (los de los bloques de RESERVAS: `iconoDeMedio`, `ICONOS`; «Otra» lleva el «+»). */
const ICONO_DE_CASILLA: Record<CasillaDeAnadir, NombreIcono> = {
  vuelo: ICONOS.avion,
  tren: ICONOS.tren,
  bus: ICONOS.bus,
  ferry: ICONOS.ferry,
  coche: ICONOS.coche,
  aloj: ICONOS.hotel,
  entrada: ICONOS.ticket,
  excursion: ICONOS.excursion,
  otra: 'anadir',
}

function HojaAnade({ onElegir, onClose }: { onElegir: (casilla: CasillaDeAnadir) => void; onClose: () => void }) {
  return (
    <Hoja onCerrar={onClose} titulo="Añade una reserva" datos="anadir-reserva">
      <div className="flex flex-col gap-4" data-hoja-anade-reserva>
        <p className="m-0 text-[15px] leading-[1.45]" style={{ color: 'rgba(28,34,48,.7)' }}>
          Guarda aquí cualquier reserva de tu viaje: un tren entre ciudades, un ferry entre islas, un autobús, un tour…
        </p>
        <div className="grid grid-cols-3 gap-2.5" data-casillas-anadir>
          {CASILLAS_DE_ANADIR.map((casilla) => (
            <button
              key={casilla.id}
              type="button"
              onClick={() => onElegir(casilla.id)}
              data-casilla-anadir={casilla.id}
              className="flex min-h-[108px] flex-col items-center justify-center gap-2 rounded-[20px] px-1.5 py-3 text-center"
              style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)' }}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: DORADO, color: '#4A3510' }}>
                <Icono nombre={ICONO_DE_CASILLA[casilla.id]} size={22} />
              </span>
              <span className="text-[13.5px] font-bold leading-[1.15]" style={{ color: '#1C2230' }}>
                {casilla.nombre}
              </span>
            </button>
          ))}
        </div>
      </div>
    </Hoja>
  )
}

/** (R7a) «Ya tienes tus vuelos. ¿Quieres cambiar alguno?» con [Cambiar la ida] (dorado) y [Cambiar la vuelta] (blanco) lado a lado. */
function HojaYaTienesVuelos({ onMitad, onClose }: { onMitad: (mitad: 'arrival' | 'departure') => void; onClose: () => void }) {
  return (
    <Hoja onCerrar={onClose} titulo="Ya tienes tus vuelos. ¿Quieres cambiar alguno?" datos="ya-tienes-vuelos">
      <div className="flex flex-col gap-4" data-hoja-ya-tienes-vuelos>
        <p className="m-0 text-[14.5px] leading-[1.45]" style={{ color: 'rgba(28,34,48,.7)' }}>
          Un viaje de un solo destino solo lleva un vuelo de ida y uno de vuelta.
        </p>
        <DosBotonesHoja>
          <BotonHoja tipo="dorado" onClick={() => onMitad('arrival')} datos="cambiar-ida">
            Cambiar la ida
          </BotonHoja>
          <BotonHoja tipo="secundario" onClick={() => onMitad('departure')} datos="cambiar-vuelta">
            Cambiar la vuelta
          </BotonHoja>
        </DosBotonesHoja>
      </div>
    </Hoja>
  )
}

export function AnadirReservaHost({ idaHecha, vueltaHecha, unDestino, onVueloMulti }: { idaHecha: boolean; vueltaHecha: boolean; unDestino: boolean; /** Multidestino: se abre el primer destino (nada cambia). */ onVueloMulti: () => void }) {
  const abierta = useAnadirReservaStore((state) => state.abierta)
  const cerrar = useAnadirReservaStore((state) => state.cerrar)
  const [coche, setCoche] = useState(false)
  // (V107b) La puerta «Subir reserva» de cada hoja de añadir de este anfitrión: el coche, y el tren, autobús, ferry u «otra». `leidoCoche` y `leidoExtra` es lo que se ha leído (la hoja sale como «Revisa los datos»).
  const [puertaCoche, setPuertaCoche] = useState(false)
  const [leidoCoche, setLeidoCoche] = useState<DatosReservaCocheLeida | null>(null)
  // (V113v §1b y 1c) El coche nuevo lleva su propio «¿Para quién es?» (`coche:<id>`); si el documento es de OTRO coche que el del grupo, se pregunta «¿Vas en otro coche?».
  const idCocheNuevo = useMemo(() => `coche-${Date.now()}`, [coche]) // eslint-disable-line react-hooks/exhaustive-deps
  const [otroCoche, setOtroCoche] = useState<DatosReservaCocheLeida | null>(null)
  const [vaEnOtro, setVaEnOtro] = useState(false)
  const [corregirPrimero, setCorregirPrimero] = useState<DatosReservaCocheLeida | null>(null)
  const [leidoExtra, setLeidoExtra] = useState<{ tipo: TipoExtra; leido: LeidoExtra | null } | null>(null)
  const [puertaExtra, setPuertaExtra] = useState<TipoExtra | null>(null)
  const aplicado = useRef(false) // la puerta ya entregó lo leído (o «a mano»): al cerrarse no cierra también la hoja
  const puertaPedida = useSubirReservaStore((state) => state.puertaPedida)
  useEffect(() => {
    if (puertaPedida?.bloque !== 'coche') return
    useSubirReservaStore.getState().limpiarPuerta()
    setPuertaCoche(true)
  }, [puertaPedida])
  // Al abrirse la hoja de un tren, autobús, ferry u «otra» NUEVA (no al cambiar una guardada con el lápiz), primero su puerta.
  const hojaAbierta = abierta?.hoja === 'formulario' && !abierta.editar ? abierta.tipo : null
  useEffect(() => {
    if (hojaAbierta) {
      setLeidoExtra(null)
      setPuertaExtra(hojaAbierta)
    } else setPuertaExtra(null)
  }, [hojaAbierta])
  const route = useRouteStore((state) => state.route)
  const { soloRecomienda } = usePermisosDelViaje()
  const anadirCoche = useRouteStore((state) => state.anadirCoche)
  const pedir = useReservasFocusStore((state) => state.pedir)
  const pedirHoja = useReservasFocusStore((state) => state.pedirHoja)
  const abrirTuAlojamiento = useAlojamientoUi((state) => state.abrirTuAlojamiento)
  if (!route) return null
  /** (V127a §3) El papel es de otro viaje. */
  const noEsDeEsteViaje = (fechas: (string | null | undefined)[]) => revisarFechasDelPapel(fechas, route.answers.dateRange?.start, route.answers.dateRange?.end, route.destination)

  const alElegir = (casilla: CasillaDeAnadir) => {
    if (esTipoExtra(casilla)) {
      useAnadirReservaStore.getState().abrirFormulario(casilla)
      return
    }
    cerrar()
    if (casilla === 'vuelo') {
      const accion = accionDeVuelo({ unDestino, idaHecha, vueltaHecha })
      if (accion.tipo === 'abrir') pedir('llegada', accion.mitad)
      else if (accion.tipo === 'ya-tiene-los-dos') useAnadirReservaStore.getState().abrirVuelos()
      else onVueloMulti()
    } else if (casilla === 'aloj') {
      const tramos = buildDestinationSegments(route.days).filter((segment) => segment.nights > 0)
      const primero = tramos.find((segment) => !useRouteStore.getState().accommodationSelections[segment.dayIds[0]]) ?? tramos[0]
      // (V107b) Un solo destino: lo primero es la puerta «Subir reserva» del bloque Alojamiento (que abre «Tu alojamiento» si ya hay reserva). Varios destinos, como siempre.
      if (primero && tramos.length > 1) abrirTuAlojamiento(primero.dayIds[0])
      else {
        pedir('aloj')
        useSubirReservaStore.getState().pedirPuerta('alojamiento')
      }
    } else if (casilla === 'entrada') {
      pedir('entradas')
      pedirHoja('entrada')
    } else if (casilla === 'excursion') {
      pedir('excursiones')
      pedirHoja('excursion')
    } else if (casilla === 'coche') {
      setPuertaCoche(true)
    }
  }

  return (
    <>
      {abierta?.hoja === 'menu' && <HojaAnade onElegir={alElegir} onClose={cerrar} />}
      {abierta?.hoja === 'vuelos' && (
        <HojaYaTienesVuelos
          onMitad={(mitad) => {
            cerrar()
            pedir('llegada', mitad)
          }}
          onClose={cerrar}
        />
      )}
      {abierta?.hoja === 'formulario' && puertaExtra === abierta.tipo && !abierta.editar && (
        <PuertaSubirReserva
          bloque={abierta.tipo === 'otra' ? 'otra' : abierta.tipo}
          clave={abierta.tipo === 'ferry' ? 'documento_barco' : abierta.tipo === 'otra' ? 'documento_excursion' : 'documento_tren'}
          kicker="Añadir una reserva"
          titulo={abierta.tipo === 'tren' ? 'Tu tren' : abierta.tipo === 'bus' ? 'Tu autobús' : abierta.tipo === 'ferry' ? 'Tu barco' : 'Tu reserva'}
          onMano={() => { aplicado.current = true; setLeidoExtra(null); setPuertaExtra(null) }}
          leer={async (archivo) => {
            const tipo = abierta.tipo
            const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
            if (tipo === 'otra') {
              const e = await leerExcursion(archivo, { anioPorDefecto: año })
              return { parece: e.parece, noVale: noEsDeEsteViaje([e.fecha]), aplicar: () => { aplicado.current = true; setLeidoExtra({ tipo, leido: { excursion: e } }); setPuertaExtra(null) } }
            }
            const b = await leerBillete(archivo, { modo: tipo === 'ferry' ? 'ferry' : tipo })
            return { parece: b.parece, noVale: noEsDeEsteViaje([b.fecha, b.fechaLlegada]), aplicar: () => { aplicado.current = true; setLeidoExtra({ tipo, leido: { billete: b } }); setPuertaExtra(null) } }
          }}
          alIrAOtroBloque={(bloque, archivo) => { cerrar(); mandarAOtroBloque(bloque, archivo) }}
          onClose={() => { if (!aplicado.current) cerrar(); aplicado.current = false }}
        />
      )}
      {abierta?.hoja === 'formulario' && (puertaExtra !== abierta.tipo || abierta.editar) && (
        <Suspense fallback={null}>
          <HojaReservaExtra key={`${abierta.tipo}-${abierta.editar ?? 'nueva'}-${leidoExtra ? 'leido' : 'vacia'}`} tipo={abierta.tipo} editar={abierta.editar} leido={leidoExtra?.tipo === abierta.tipo ? leidoExtra.leido : null} onClose={cerrar} />
        </Suspense>
      )}
      {puertaCoche && (
        <PuertaSubirReserva
          bloque="coche"
          clave="documento_coche"
          kicker="Coche de alquiler"
          titulo="Tu coche"
          onMano={() => { setLeidoCoche(null); setCoche(true) }}
          leer={async (archivo) => {
            const año = route.answers.dateRange ? Number(route.answers.dateRange.start.slice(0, 4)) : undefined
            const c = await leerReservaCoche(archivo, { anioPorDefecto: año })
            return {
              parece: c.parece,
              noVale: noEsDeEsteViaje([c.fechaRecogida, c.fechaDevolucion]),
              aplicar: () => {
                const primero = useRouteStore.getState().rentalVehicleBooking
                if (c.leida && primero && !soloRecomienda && useViajeCompartido.getState().gente.length >= 2 && esOtroNombre(c.compania, primero.provider)) {
                  setOtroCoche(c)
                  return
                }
                setLeidoCoche(c)
                setCoche(true)
              },
            }
          }}
          alIrAOtroBloque={mandarAOtroBloque}
          onClose={() => setPuertaCoche(false)}
        />
      )}
      {otroCoche && (
        <HojaEsOtroSitio
          tipo="coche"
          delDocumento={otroCoche.compania ?? 'otro coche'}
          delGrupo={useRouteStore.getState().rentalVehicleBooking?.provider ?? 'tu coche'}
          onClose={() => setOtroCoche(null)}
          onSi={() => { setLeidoCoche(otroCoche); setVaEnOtro(true); setOtroCoche(null); setCoche(true) }}
          onNo={() => { setCorregirPrimero(otroCoche); setOtroCoche(null) }}
        />
      )}
      {corregirPrimero && (
        <HojaReservaCoche
          reserva={useRouteStore.getState().rentalVehicleBooking}
          leidos={corregirPrimero}
          conParaQuien
          fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
          onGuardar={(nueva) => { useRouteStore.getState().cambiarCocheEn(0, nueva); setCorregirPrimero(null) }}
          onClose={() => setCorregirPrimero(null)}
        />
      )}
      {coche && (
        // (V106c, punto 1) «+ Añadir otra reserva › Coche de alquiler» crea SIEMPRE uno nuevo: hoja vacía y sin «Quitar la reserva» (cambiar uno guardado se hace con el lápiz de su tarjeta). El primero va en `rentalVehicleBooking`, los demás en `otrosCoches`.
        <HojaReservaCoche
          reserva={null}
          leidos={leidoCoche}
          permitirMiCoche={!soloRecomienda && esDestinoDeCoche(route.destination ?? '') && !useRouteStore.getState().rentalVehicleBooking}
          conParaQuien={!soloRecomienda}
          mio={soloRecomienda}
          claveDePara={claveDeCoche({ id: idCocheNuevo }, useRouteStore.getState().rentalVehicleBooking ? 1 : 0)}
          onMiCoche={() => {
            setCoche(false)
            setLeidoCoche(null)
            useRouteStore.getState().setCocheDeViaje('propio')
            void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          fechasDelViaje={{ start: route.answers.dateRange?.start ?? '', end: route.answers.dateRange?.end ?? '' }}
          onGuardar={(reserva) => {
            // (V124b §2) Quien solo «recomienda»: es su reserva, no el coche del viaje.
            if (soloRecomienda) {
              guardarMiCoche(reserva)
              setCoche(false)
              setLeidoCoche(null)
              return
            }
            const nuevo = { ...reserva, id: reserva.id ?? idCocheNuevo }
            // (V113v §1c) «Sí, voy en otro coche»: quien lo sube sale del coche del grupo (la app avisa, nunca prohíbe).
            if (vaEnOtro) {
              const st = useRouteStore.getState()
              const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id
              const todos = useViajeCompartido.getState().gente.map((p) => p.id)
              const previo = st.route?.cuentasEntre?.coche ?? todos
              const resto = yo ? previo.filter((id) => id !== yo) : previo
              if (resto.length > 0 && resto.length < previo.length) st.setCuentasEntre('coche', resto)
              setVaEnOtro(false)
            }
            const eraElPrimero = !useRouteStore.getState().rentalVehicleBooking
            const dia = dayOnDate(route, nuevo.startDate)
            setCoche(false)
            // (V113f) Con «Mi coche» puesto, un alquiler nuevo vuelve a ser un viaje con alquiler.
            if (esDestinoDeCoche(route.destination ?? '') && route.answers.coche === 'propio') useRouteStore.getState().setCocheDeViaje('alquiler')
            // (punto 3) A DÍAS, hasta el día de la recogida, con «Coche colocado a las 10:00 · Deshacer».
            if (dia) guardarYLlevarAlDia({ mensaje: avisoDeColocada('coche', nuevo.horaRecogida), dayId: dia.id, focoId: `${nuevo.id}-recoge`, guardar: () => anadirCoche(nuevo) })
            else anadirCoche(nuevo)
            // Con el primer coche y su hora, los días de coche se rehacen como siempre (con pase la recogida y la devolución cuentan).
            if (eraElPrimero && (nuevo.horaRecogida || nuevo.horaDevolucion)) void adaptarDiasDeCoche({ cambioDeCoche: true })
          }}
          onClose={() => { setCoche(false); setLeidoCoche(null); setVaEnOtro(false) }}
        />
      )}
    </>
  )
}
