import { useEffect, useState } from 'react'
import type { Route } from '../../lib/types'
import { useRouteStore } from '../../store/useRouteStore'
import { usePruebasUi } from '../../store/usePruebasUi'
import { useModoPruebas } from '../../store/useModoPruebas'
import { useFlotantes } from '../flotantes/flotantes'
import { ponerDoradoDePrueba, quitarDoradoDePrueba, ubicacionAhora, useDoradoDePrueba } from '../../lib/doradoDePrueba'
import { fijarVersion, usePagoActivo } from '../../lib/pago'
import { esEntornoDePrueba } from '../../lib/recomendaciones'
import { fijarLluviaDePrueba, lluviaDePruebaActiva } from '../../lib/lluviaDePrueba'
import { getTodayTripStatus } from '../../lib/todayMode'
import { addDaysToIso } from '../../lib/dateRange'
import { diaCorto } from '../../lib/nombreDeDia'
import { HojaAbajo, ojoStyle } from '../route/reservas/HojaAbajo'
import { DevDateSimulator } from '../route/today/DevDateSimulator'
import { SeccionUbicacionSimulada } from './SeccionUbicacionSimulada'

const CLAVE_FECHA = 'trazo:fecha-simulada'

function leerFechaGuardada(): string | null {
  try {
    return window.sessionStorage.getItem(CLAVE_FECHA)
  } catch {
    return null
  }
}

function guardarFecha(iso: string | null) {
  try {
    if (iso) window.sessionStorage.setItem(CLAVE_FECHA, iso)
    else window.sessionStorage.removeItem(CLAVE_FECHA)
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
}

/** Un grupo de botones de los que se elige uno. */
export function Opciones({ opciones }: { opciones: { clave: string; texto: string; activa: boolean; onElegir: () => void }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opciones.map((opcion) => (
        <button
          key={opcion.clave}
          type="button"
          aria-pressed={opcion.activa}
          onClick={opcion.onElegir}
          className={`h-9 rounded-full px-3.5 text-[13px] font-medium transition-colors ${opcion.activa ? 'bg-[#1C2230] text-[#FFFDF8]' : 'border border-text/15 bg-white text-text'}`}
        >
          {opcion.texto}
        </button>
      ))}
    </div>
  )
}

function Panel({ route, completo }: { route: Route; completo: boolean }) {
  const abierto = usePruebasUi((state) => state.abierto)
  const abrir = usePruebasUi((state) => state.abrir)
  const cerrar = usePruebasUi((state) => state.cerrar)
  const repintar = usePruebasUi((state) => state.repintar)
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  const setSimulada = useRouteStore((state) => state.setDevSimulatedTodayIso)
  // (V95d) El «Dorado de prueba»: solo con el modo de pruebas (administrador).
  const modoPruebas = useModoPruebas((s) => s.activo)
  const doradoDePrueba = useDoradoDePrueba()
  const [avisoDorado, setAvisoDorado] = useState<string | null>(null)
  const ponerDorado = async (enCoche: boolean) => {
    setAvisoDorado('Buscando dónde estás…')
    const donde = await ubicacionAhora()
    if (!donde) return setAvisoDorado('No sé dónde estás: activa la ubicación del móvil y vuelve a probar.')
    ponerDoradoDePrueba(donde, enCoche)
    setAvisoDorado(enCoche ? 'Puesto a unos 2 km al norte de ti. Sale en HOY.' : 'Puesto a unos 300 m al norte de ti. Sale en HOY.')
  }

  // La fecha elegida se recuerda mientras dure la sesión: al abrir un viaje (que la borra) se vuelve a poner.
  useEffect(() => {
    const guardada = leerFechaGuardada()
    if (guardada && useRouteStore.getState().dev_simulated_today_iso === null) useRouteStore.getState().setDevSimulatedTodayIso(guardada)
  }, [route.id])

  const ponerFecha = (iso: string | null) => {
    guardarFecha(iso)
    setSimulada(iso)
  }

  const pago = usePagoActivo()
  const lluvia = lluviaDePruebaActiva()
  const { debajo } = useFlotantes()
  const inicio = route.answers.dateRange?.start ?? null
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  const ultimo = route.days[route.days.length - 1]
  const momento = !simulada ? 'real' : estado?.phase === 'before' ? 'antes' : estado?.phase === 'after' ? 'despues' : estado?.phase === 'during' ? `dia-${estado.context.day.dayNumber}` : 'otra'

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        data-panel-pruebas="1"
        // (V102c) Con una ventana, hoja o aviso encima, no se ve (la misma condición que la pestaña flotante).
        style={{ visibility: debajo ? 'hidden' : 'visible' }}
        className="fixed bottom-[92px] left-3 z-40 h-8 rounded-full border border-dashed border-text/35 bg-bg-card/95 px-3 text-[12px] font-medium text-text/70 shadow-sm backdrop-blur-sm"
      >
        Pruebas
      </button>
      {abierto && (
        <HojaAbajo titleId="hoja-pruebas" onClose={cerrar} capa={95}>
          <p className="max-w-[calc(100%-2.5rem)] text-text/50" style={ojoStyle}>
            {completo ? 'Solo en pruebas' : 'Modo viajes de prueba'}
          </p>
          <h2 id="hoja-pruebas" className="mt-1 font-display text-[26px] leading-none text-text">
            Pruebas
          </h2>

          {completo && (
            <div className="mt-5 flex flex-col gap-2">
              <span className="text-text/50" style={ojoStyle}>
                Versión
              </span>
              <Opciones
                opciones={[
                  { clave: 'gratis', texto: 'Gratis', activa: !pago, onElegir: () => { fijarVersion('gratis'); repintar() } },
                  { clave: 'completa', texto: 'De pago', activa: pago, onElegir: () => { fijarVersion('completa'); repintar() } },
                ]}
              />
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2">
            <span className="text-text/50" style={ojoStyle}>
              Momento del viaje
            </span>
            {inicio ? (
              <Opciones
                opciones={[
                  { clave: 'real', texto: 'Fecha real', activa: momento === 'real', onElegir: () => ponerFecha(null) },
                  { clave: 'antes', texto: 'Antes del viaje', activa: momento === 'antes', onElegir: () => ponerFecha(addDaysToIso(inicio, -10)) },
                  ...route.days.map((day) => ({
                    clave: `dia-${day.dayNumber}`,
                    texto: `Durante · ${diaCorto(route, day.dayNumber)}`,
                    activa: momento === `dia-${day.dayNumber}`,
                    onElegir: () => ponerFecha(addDaysToIso(inicio, day.dayNumber - 1)),
                  })),
                  { clave: 'despues', texto: 'Después del viaje', activa: momento === 'despues', onElegir: () => ponerFecha(addDaysToIso(inicio, (ultimo?.dayNumber ?? 1))) },
                ]}
              />
            ) : (
              <p className="text-[13px] text-text/60">Este viaje no tiene fechas: pon las fechas para probar los momentos.</p>
            )}
            <div className="-mx-4 mt-1">
              <DevDateSimulator value={simulada} onChange={ponerFecha} />
            </div>
          </div>

          {completo && (
            <div className="mt-5 flex flex-col gap-2">
              <span className="text-text/50" style={ojoStyle}>
                Lluvia de prueba
              </span>
              <Opciones
                opciones={[
                  { clave: 'lluvia-si', texto: 'Sí', activa: lluvia, onElegir: () => { fijarLluviaDePrueba(true); repintar() } },
                  { clave: 'lluvia-no', texto: 'No', activa: !lluvia, onElegir: () => { fijarLluviaDePrueba(false); repintar() } },
                ]}
              />
            </div>
          )}

          {modoPruebas && <SeccionUbicacionSimulada route={route} />}

          {modoPruebas && (
            <div data-dorado-prueba-panel className="mt-5 flex flex-col gap-2">
              <span className="text-text/50" style={ojoStyle}>
                Dorado de prueba
              </span>
              <Opciones
                opciones={[
                  { clave: 'dorado-pie', texto: 'Poner un Dorado de prueba aquí cerca', activa: Boolean(doradoDePrueba && !doradoDePrueba.en_coche), onElegir: () => void ponerDorado(false) },
                  { clave: 'dorado-coche', texto: 'A 2 km, en coche', activa: Boolean(doradoDePrueba?.en_coche), onElegir: () => void ponerDorado(true) },
                  { clave: 'dorado-quitar', texto: 'Quitar el Dorado de prueba', activa: false, onElegir: () => { quitarDoradoDePrueba(); setAvisoDorado('Quitado.') } },
                ]}
              />
              <p className="text-[13px] text-text/60">{avisoDorado ?? 'Solo en este móvil: no suma nada.'}</p>
            </div>
          )}
        </HojaAbajo>
      )}
    </>
  )
}

/**
 * EL PANEL DE PRUEBAS (Tanda 6z6; V92b: también en producción, solo para el administrador con el «Modo viajes de prueba» encendido y solo con «Momento del viaje»): un botón «Pruebas» abajo a la izquierda, por encima de la barra, que abre una hoja con la versión (gratis o de pago), la ubicación simulada (V101, solo con el modo de pruebas), el momento del viaje (con el simulador de fecha) y, desde la 6z6d, la «lluvia de prueba» (la app se porta como si el servidor dijera que llueve). (Los números de «me gusta» de prueba se quitaron en la 6y10: los de partida son datos reales.) SOLO en local y en las vistas previas (`esEntornoDePrueba`, src/lib/recomendaciones.ts); en producción no se pinta nada.
 */
export function PanelDePruebas({ route }: { route: Route }) {
  // (V92b) En producción (jutrip.app) el panel NO existe para nadie, salvo para el administrador con el «Modo viajes de prueba» encendido (lo decide el servidor, `useModoPruebas`): entonces solo trae «Momento del viaje»
  // (la fecha simulada, para ponerse en cualquier día del viaje y ver HOY como si estuviera allí; la «Ubicación simulada», V101, y el Dorado de prueba). La versión gratis/de pago y la lluvia de prueba siguen siendo solo de local y de las vistas previas.
  const modo = useModoPruebas((s) => s.activo)
  const entorno = esEntornoDePrueba()
  if (!entorno && !modo) return null
  return <Panel route={route} completo={entorno} />
}
