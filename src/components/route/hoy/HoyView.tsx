import type { Route } from '../../../lib/types'
import { useRutaConMiVuelo } from '../../../hooks/useRutaConMiVuelo'
import { useRouteStore } from '../../../store/useRouteStore'
import { getTodayTripStatus } from '../../../lib/todayMode'
import { useEffect, useRef } from 'react'
import { pagoPendiente, fijarDiaDePrueba, usePagoActivo } from '../../../lib/pago'
import { useSyncStore } from '../../../store/useSyncStore'
import { usePaseEstado } from '../../../lib/paseEstado'
import { filaDeHoySinPase } from '../../../lib/diaDePrueba'
import { todayIso } from '../../../lib/dateRange'
import { FranjaDiaDePrueba } from './TarjetaDeLaPrueba'
import { CON_PASE, HoyAntesDelDiseno, HoySinPase } from './HoySinPase'
import { HoyDurante } from './HoyDurante'
import { HoyDespues } from './HoyDespues'
import { hoyV2Activo } from '../../../lib/hoyV2'
import { HoyV2 } from './v2/HoyV2'
import { AvisoDeDestinoSinCargar } from '../reservas/AvisoDeDestinoSinCargar'

/**
 * La pestaña HOY (Tanda 6z3 y 6z6): SOLO de pago (en la gratis la pestaña no está; ver src/lib/barra.ts). Lo de dentro cambia según el momento del viaje —antes, durante o después (el día siguiente al último)— y la barra no cambia.
 * Sin fechas (solo el mes), HOY es siempre «antes», con [Pon tus fechas]: nunca pasa a «durante». Un viaje con varios destinos enseña el del día de hoy. El simulador de fecha vive ahora en el panel de pruebas (solo en local y vistas previas).
 */
/** (V84) «Lo de ayer también cuenta» (V8) sale al EMPEZAR el día de prueba si ya había paradas en la ruta (una vez al día; nunca con H6). Carga perezosa: no suma al arranque. */
function AlEmpezarElDiaDePrueba({ tripId }: { tripId: string }): null {
  useEffect(() => {
    void import('../../logros/visto/VistoFlujo').then((m) => m.mostrarLoDeAyer(tripId))
  }, [tripId])
  return null
}

export function HoyView({ route: routeDelViaje, onPonFechas }: { route: Route; onPonFechas: () => void }) {
  // (V121a §3) Quien va en otro vuelo ve HOY con la hora del suyo.
  const route = useRutaConMiVuelo(routeDelViaje) as Route
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  const estado = getTodayTripStatus(route, simulada ?? undefined)
  const tripId = useSyncStore((s) => s.activeTripId)
  const pase = usePaseEstado(tripId)
  const completa = usePagoActivo()
  // El día de prueba (Tanda 10H) se apaga al salir de HOY.
  useEffect(() => () => fijarDiaDePrueba(false), [])
  // (V110e) Si una HOY nueva sustituye a la vieja, el apagado de la vieja corre DESPUÉS del pintado de la nueva: cada vez que se pinta, la nueva vuelve a poner lo suyo.
  const valorDelDia = useRef(false)
  useEffect(() => {
    fijarDiaDePrueba(valorDelDia.current)
  })
  // (Tanda 10N4 §1) Mientras no se sabe lo del pase, HOY no se pinta ni «con pase» ni «sin pase» (sin parpadeo).
  if (pase.sabido === false) valorDelDia.current = false
  if (pase.sabido === false) fijarDiaDePrueba(false)
  if (pase.sabido === false) return <div className="min-h-0 flex-1" data-hoy="cargando" />
  // (V110e) El pase de VERDAD (sin el día de prueba, que se decide justo debajo).
  // (V2) Encima de la foto, nada: ni la cámara ni la cama van ya arriba; la cámara es un flotante (CamaraViaje.tsx) y la cama es la fila «Volver al alojamiento» al final de HOY.
  const envoltorio = (conCama: boolean) => (conCama ? 'relative flex min-h-0 flex-1 flex-col' : 'relative flex min-h-0 flex-1 flex-col')
  // Sin el pase (Tanda 10C): la pestaña está, y enseña lo de antes del viaje y la invitación al pase.
  const fila = !completa
    ? filaDeHoySinPase({ fase: estado?.startIso ? (estado.phase ?? null) : null, hoyIso: simulada ?? todayIso(), inicioIso: estado?.startIso ?? null, prueba: pase.prueba ?? { estado: pase.pruebaGastada ? 'gastada' : 'pendiente' }, tripId, destino: route.destination })
    : null
  // El día de la prueba (de 00:00 a 23:59, hora del destino): HOY entero y, arriba, la franja. (Se enciende ANTES de pintar lo de dentro: todo lo de pago de HOY sale abierto ese día.)
  const diaDePrueba = fila?.tipo === 'hoy_es_prueba' && pase.puede && !pagoPendiente()
  // (V110e, V111g) El día de prueba solo se enciende con el pase ya sabido. (V111g: «Sin pase (prueba)» ya no lo apaga: con ese modo la prueba sigue su estado real y el día de prueba abre SOLO HOY; el servidor dice `puede` solo ese día.)
  valorDelDia.current = diaDePrueba
  fijarDiaDePrueba(diaDePrueba)
  // (Tanda 10N12 §4) El botón de la cama, fijo arriba a la derecha durante todos los días del viaje; el título deja sitio a su derecha.
  // (Tanda 10S §1) En el día de prueba sin pase NO sale: sin pase no hay dirección y el botón llevaría a un candado.
  const conCama = estado?.phase === 'during' && !diaDePrueba
  // (HOY1) La cámara de viaje se ve SIEMPRE (antes, durante y después, con y sin pase; sin pase, con candado). A su izquierda, el botón de la cama si lo hay.
  // (V5, 4b) La cámara de viaje ya no la monta HOY: es un flotante de TODAS las pantallas del viaje (RouteScreen › CamaraDeViajeGlobal).
  const camara = null
  if (!completa && !diaDePrueba) {
    return (
      <div className={envoltorio(false)} data-hoy-con-camara="1">
        {/* (V108b) Si no llega la información del destino: «No hemos podido cargar Roma · [Reintentar]» (la misma pieza que RESERVAS y DÍAS). */}
        <AvisoDeDestinoSinCargar destino={route.destination} className="mx-4 mt-1 flex-none" />
        {/* (V113h) La pantalla azul noche va de lado a lado y hasta abajo (el menú flota encima); el botón de abajo deja su propio sitio al menú. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pt-1" data-hoy="sin-pase">
          <HoySinPase route={route} startIso={estado?.startIso ?? null} fase={estado?.phase ?? null} simulada={simulada} onPonFechas={onPonFechas} />
        </div>
        {camara}
      </div>
    )
  }
  if (hoyV2Activo()) {
    return (
      <div className={envoltorio(conCama)} data-hoy-con-cama={conCama ? '1' : undefined} data-hoy-con-camara="1">
        <AvisoDeDestinoSinCargar destino={route.destination} className="mx-4 mt-1 flex-none" />
        <HoyV2 route={route} onPonFechas={onPonFechas} />
        {diaDePrueba && tripId ? <AlEmpezarElDiaDePrueba tripId={tripId} /> : null}
        {camara}
      </div>
    )
  }

  const contenido = (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-[calc(var(--alto-menu)+1.25rem)] pt-1" data-hoy={estado?.phase ?? 'antes-sin-fechas'}>
      {!estado || estado.phase === 'before' ? (
        // (Tanda 10D: con el pase, lo mismo que sin él pero sin el candado «Pase Roma» ni [Ver el Pase Roma].)
        <HoyAntesDelDiseno route={route} startIso={estado?.startIso ?? null} simulada={simulada} pase={CON_PASE} onPonFechas={onPonFechas} />
      ) : estado.phase === 'during' ? (
        <>
          {diaDePrueba && fila ? <FranjaDiaDePrueba fila={fila} /> : null}
          <HoyDurante route={route} day={estado.context.day} dateIso={estado.context.dateIso} />
        </>
      ) : (
        <HoyDespues route={route} startIso={estado.startIso} />
      )}
    </div>
  )
  return (
    <div className={envoltorio(conCama)} data-hoy-con-cama={conCama ? '1' : undefined} data-hoy-con-camara="1">
      <AvisoDeDestinoSinCargar destino={route.destination} className="mx-4 mt-1 flex-none" />
      {contenido}
      {camara}
    </div>
  )
}
