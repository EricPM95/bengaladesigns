import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { ponerTraductorDeViaje } from './logros'
import { ponerResolutorDeIdsDeFotos } from './idDeFotosDelViaje'

/**
 * (V99b) EL ID DE VIAJE QUE CONOCE EL SERVIDOR. Un viaje tiene dos: `route.id` (`route-roma-…`, lo crea el móvil: fotos, marcas y tarjetas del Perfil) y el de su fila guardada (`trips.id`), que es el ÚNICO que conoce
 * el servidor de logros. Mandar el primero daba `ok: false` («el viaje no tiene fechas») y el resumen de un viaje de «Mis viajes» nunca cargaba.
 * Aquí se traduce una vez para TODAS las llamadas de logros (`llamar`): el viaje abierto, su fila; otro viaje guardado, la suya; lo que no sea un `route.id` guardado, tal cual. Sin consultas: sale de lo que ya hay en el móvil.
 */
export function idDeViajeEnLaNube(id: string): string | null {
  const { activeTripId, savedTrips } = useSyncStore.getState()
  if (activeTripId && useRouteStore.getState().route?.id === id) return activeTripId
  return savedTrips?.find((v) => v.route.id === id)?.id ?? null
}

ponerTraductorDeViaje(idDeViajeEnLaNube)

/**
 * (V113e) Los dos ids de un viaje para sus FOTOS: se guardan con `route.id` y se leen con los dos (`idDeFotosDelViaje.ts`). Sale de lo que ya hay en el móvil; sin consultas.
 */
ponerResolutorDeIdsDeFotos((id) => {
  const { activeTripId, savedTrips } = useSyncStore.getState()
  const ruta = useRouteStore.getState().route
  let propio = id
  let otro: string | null = null
  if (ruta && ruta.id === id) otro = activeTripId && activeTripId !== id ? activeTripId : null
  else if (ruta && activeTripId === id) {
    propio = ruta.id
    otro = id
  } else {
    const guardado = savedTrips?.find((v) => v.route.id === id || v.id === id)
    if (guardado) {
      propio = guardado.route.id
      otro = guardado.id !== propio ? guardado.id : null
    }
  }
  // (el viaje abierto también puede estar en la lista de guardados con su fila)
  if (!otro) {
    const guardado = savedTrips?.find((v) => v.route.id === propio)
    if (guardado && guardado.id !== propio) otro = guardado.id
  }
  return { propio, todos: otro ? [propio, otro] : [propio] }
})
