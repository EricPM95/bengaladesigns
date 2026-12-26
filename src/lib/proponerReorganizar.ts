/**
 * (V125g §2, Eric) REORGANIZAR CON «RECOMENDAR»: no cambia nada. Calcula cómo quedarían los días y se lo manda como propuesta a quien organiza el viaje, por el mismo camino que cualquier propuesta
 * («ALI te propone reorganizar los días»). 1 inserción en `trip_recommendations` (~5-30 KB) y solo al tocar el botón.
 */
import { conOrden } from './antesDeCenar'
import { construirPropuesta, textoMandadoA } from './propuesta'
import { recomendar } from './recomendacionesViaje'
import { mandarAvisosPendientes } from './permisoAvisos'
import { diasQueCambian } from './reorganizarDia'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { useAddFlowStore } from '../store/useAddFlowStore'

const aviso = (message: string) => useAddFlowStore.setState({ toast: { message, previous: null, id: Date.now() } })

export async function proponerReorganizar(dayIds: string[], nombreAdmin: string): Promise<boolean> {
  const cambios = await diasQueCambian(dayIds)
  const route = useRouteStore.getState().route
  const tripId = useSyncStore.getState().activeTripId
  if (!route || !tripId) return false
  const porId = new Map(cambios.map((c) => [c.dayId, c]))
  const nueva = {
    ...route,
    days: route.days.map((d) => {
      const c = porId.get(d.id)
      return c ? (c.reconstruido ?? conOrden(d, c.order)) : d
    }),
  }
  const paquete = construirPropuesta(route, nueva)
  if (!paquete) {
    aviso('Tu día ya está en buen orden')
    return false
  }
  const error = await recomendar(tripId, paquete.tipo, { ...paquete.payload, accion: 'reorganizar' })
  if (error) {
    aviso(error)
    return false
  }
  mandarAvisosPendientes()
  await useViajeCompartido.getState().cargar(tripId).catch(() => undefined)
  aviso(textoMandadoA(nombreAdmin))
  return true
}
