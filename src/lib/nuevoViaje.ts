import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { buildTripPayload } from '../components/sync/TripSync'
import { lugarDeDestino, type DestinoCurado } from './destinosCurados'
import { classifyInBackground } from './classifyInBackground'
import type { Place, Route } from './types'

/** (V103c) La ciudad de salida del último viaje (el más nuevo de los guardados y el que está puesto); sin ninguno, null. Sale de lo que ya hay en el móvil: no pregunta nada a Supabase. */
function origenDelUltimoViaje(): Place | null {
  const actual = useRouteStore.getState().route
  const rutas: (Route | null | undefined)[] = [actual, ...(useSyncStore.getState().savedTrips ?? []).map((v) => v.route)]
  const conOrigen = rutas.filter((r): r is Route => Boolean(r?.answers?.originPlace))
  conOrigen.sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
  return conOrigen[0]?.answers.originPlace ?? null
}

/**
 * Empieza un viaje nuevo (el «+» de siempre, ahora en «Mis viajes» del Perfil y en «¿A dónde vamos ahora?» de HOY): el viaje de ahora no se toca, se guarda su copia exacta para poder volver a él
 * desde la cruz del formulario, y el próximo guardado crea una fila nueva.
 */
export function empezarViajeNuevo(destino?: DestinoCurado | null): void {
  const payload = buildTripPayload()
  const sync = useSyncStore.getState()
  // (V103c) Pulsar «crear» dos veces seguidas no pierde la fila del viaje al que se vuelve.
  const anterior = sync.resumeTrip
  const elMismo = !sync.activeTripId && anterior && payload && anterior.payload.route.createdAt === payload.route.createdAt
  sync.setResumeTrip(elMismo ? anterior : payload ? { payload, tripId: sync.activeTripId } : null)
  const origen = destino ? origenDelUltimoViaje() : null
  sync.setActiveTripId(null)
  useRouteStore.getState().resetQuestionnaire()
  // (V31) [Crear viaje] desde un destino (el mapa del Perfil o su página): la pantalla de ORIGEN y DESTINO de siempre, con ese destino ya elegido y (V103c) de origen la ciudad del último viaje, si lo hay. Se puede cambiar.
  if (destino) {
    useRouteStore.getState().setDestination(destino.nombre, lugarDeDestino(destino))
    // (V41 §5.2) Con el destino ya puesto desde el globo / la hoja del destino, el formulario NO lo vuelve a «cambiar»: nadie clasificaba el destino y el transporte se quedaba en «Conectando…» sin [Continuar]. Se clasifica ya (en segundo plano), como al elegirlo a mano.
    classifyInBackground(destino.nombre)
  }
  if (origen) useRouteStore.getState().updateAnswers({ origin: origen.name, originPlace: origen })
  useSyncStore.setState((s) => ({ vezDeCrear: s.vezDeCrear + 1 }))
  useRouteStore.getState().setScreen('destination')
}
