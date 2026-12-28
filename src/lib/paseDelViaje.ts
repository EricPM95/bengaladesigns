/**
 * (V130d §1) ¿Hay pase en el viaje? El mío (sin preguntar nada) o, si no lo tengo, el de cualquiera de los que van: la ruta es compartida.
 * CADA CUÁNTO: solo al poner la vuelta con el último día vacío. CUÁNTO BAJA: ~50 bytes (`GET /api/pase/del-viaje`; en el servidor, ~1 KB).
 */
import { useSyncStore } from '../store/useSyncStore'
import { llamar } from './logros'
import { pagoActivo } from './pago'

export async function hayPaseEnElViaje(): Promise<boolean> {
  if (pagoActivo()) return true
  const tripId = useSyncStore.getState().activeTripId
  if (!tripId) return false
  const r = await llamar<{ ok?: boolean; con_pase?: boolean }>(`/api/pase/del-viaje?trip_id=${encodeURIComponent(tripId)}`).catch(() => null)
  return r?.con_pase === true
}
