import { useEffect } from 'react'
import type { Route } from '../../../../lib/types'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useSyncStore } from '../../../../store/useSyncStore'
import { useLogrosStore } from '../../../../store/useLogrosStore'
import { getTodayTripStatus } from '../../../../lib/todayMode'
import { responderPregunta } from '../../../../lib/logros'
import { usePaseEstado } from '../../../../lib/paseEstado'
import { HoyDespuesV2 } from './HoyDespuesV2'
import { CabeceraHoy, HoyAntesV2, ojoDeViaje } from './HoyAntesV2'
import { HoyConPaseAntes } from './AntesDelViaje'
import { HoyDuranteV2 } from './HoyDuranteV2'
import { HojaPregunta } from './HojasV2'
import { filaDeHoySinPase } from '../../../../lib/diaDePrueba'
import { todayIso } from '../../../../lib/dateRange'
import { TarjetaDeLaPrueba } from '../TarjetaDeLaPrueba'
import { useAhoraMin } from './ParadaHoy'
import { fechasDelViaje, hoyLocal } from '../../../logros/visto/fechas'
import { marcarPreguntaHecha, tocaPreguntarAlAbrir, TEXTO_DE_LA_PREGUNTA } from '../../../../lib/usoDelDiaDePrueba'

/** HOY, versión 2 (Tanda 8B). Lo elige HoyView cuando `hoyV2Activo()`. Antes, durante o después, y la pregunta de las 12:00 del día de prueba cuando el servidor la pide. */
export function HoyV2({ route, onPonFechas }: { route: Route; onPonFechas: () => void }) {
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const tripId = useSyncStore((s) => s.activeTripId)
  const pregunta = useLogrosStore((s) => s.pregunta)
  const pase = usePaseEstado(tripId)
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  // (Tanda 10H) Sin el pase, lo que toca decir de la prueba según el momento (src/lib/diaDePrueba.ts).
  const sinPase = pase.cobro && !pase.conPase
  const fila = sinPase ? filaDeHoySinPase({ fase: estado?.startIso ? (estado.phase ?? null) : null, hoyIso: simulada ?? todayIso(), inicioIso: estado?.startIso ?? null, prueba: pase.prueba ?? { estado: pase.pruebaGastada ? 'gastada' : 'pendiente' }, tripId, destino: route.destination }) : null

  // (V112a §3) «Te queda medio día…» se pregunta UNA vez: al abrir HOY por primera vez ese día, de las 12:00 en adelante y antes de nada. Si la persona ya ha empezado a usar el día, no (src/lib/usoDelDiaDePrueba.ts).
  const horaReal = useAhoraMin()
  // (Solo en desarrollo, para las pruebas: `window.__horaFalsa` = minutos del día.)
  const ahoraMin = import.meta.env.DEV && typeof (window as unknown as { __horaFalsa?: number }).__horaFalsa === 'number' ? (window as unknown as { __horaFalsa: number }).__horaFalsa : horaReal
  const hoy = hoyLocal()
  const hayManana = (fechasDelViaje(route)?.fin ?? '') > hoy
  // (V113j) Si el regalo es la tarde del día de llegada, no se pregunta «Te queda medio día…».
  const pruebaPendienteHoy = sinPase && pase.prueba?.motivo !== 'tarde_del_dia_1' && pase.puede && estado?.phase === 'during' && pase.prueba?.estado === 'pendiente' && pase.prueba.fecha?.slice(0, 10) === hoy && (!pase.prueba.tripId || !tripId || pase.prueba.tripId === tripId)
  useEffect(() => {
    if (!pruebaPendienteHoy || !tocaPreguntarAlAbrir({ pruebaPendienteHoy, hayManana, ahoraMin, dia: hoy })) return
    marcarPreguntaHecha(hoy)
    if (!useLogrosStore.getState().pregunta) useLogrosStore.setState({ pregunta: { texto: TEXTO_DE_LA_PREGUNTA, opciones: [{ id: 'hoy', texto: 'Hoy' }, { id: 'manana', texto: 'Mañana' }] } })
  }, [pruebaPendienteHoy, hayManana, ahoraMin, hoy])

  const responder = async (r: 'hoy' | 'manana') => {
    const store = useLogrosStore.getState()
    store.limpiarPregunta()
    marcarPreguntaHecha(hoy)
    if (!tripId) return
    const res = await responderPregunta(tripId, r)
    res?.respuestas.forEach((x) => useLogrosStore.getState().recibir(x))
  }

  // (V113h) Con fechas, HOY antes del viaje es «Tu día 1 está preparado» (Design B); sin fechas, lo de siempre («Pon tus fechas»).
  const conAntes = Boolean(estado?.startIso) && estado?.phase === 'before'
  return (
    <div className={`flex min-h-0 flex-1 flex-col gap-[18px] overflow-y-auto px-[18px] pt-1 ${conAntes ? 'pb-0' : 'pb-[190px]'}`} data-hoy={estado?.phase ?? 'antes-sin-fechas'} data-hoy-v2="1">
      {!estado || estado.phase === 'before' ? (
        conAntes && estado?.startIso ? (
          <>
            <HoyConPaseAntes route={route} startIso={estado.startIso} simulada={simulada} />
            {fila && <TarjetaDeLaPrueba fila={fila} destino={route.destination} />}
          </>
        ) : (
          <>
            <CabeceraHoy ojo={ojoDeViaje(route, estado?.startIso ?? null)} titulo={`Tu viaje a ${route.destination}`} />
            <HoyAntesV2 startIso={estado?.startIso ?? null} simulada={simulada} pase={pase} destino={route.destination} onPonFechas={onPonFechas} />
            {fila && <TarjetaDeLaPrueba fila={fila} destino={route.destination} />}
          </>
        )
      ) : estado.phase === 'during' ? (
        <HoyDuranteV2 route={route} day={estado.context.day} dateIso={estado.context.dateIso} pase={pase} />
      ) : (
        <>
          <HoyDespuesV2 route={route} startIso={estado.startIso} />
          {fila?.tipo === 'viaje_terminado' && <TarjetaDeLaPrueba fila={fila} destino={route.destination} enOscuro />}
        </>
      )}
      {pregunta && estado?.phase === 'during' && <HojaPregunta texto={pregunta.texto} onResponder={responder} />}
    </div>
  )
}
