/**
 * (V131a §6) UN HOTEL QUE DEJA DE ESTAR (lo borra otra persona, o yo) NO DEJA NADA EN ESTE APARATO: ni el localizador guardado en el móvil, ni el papel.
 * Causa del fallo: al llegar el borrado de otro móvil se iba el hotel, pero el localizador (guardado aquí) y las filas del papel (que se preguntan como mucho cada 5 minutos) se quedaban.
 * CONSULTAS A SUPABASE: solo cuando desaparece un hotel, una vez, los sellos de los documentos del viaje (~1 KB).
 */
import { useBilleteStore } from '../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'

export function iniciarLimpiezaDeHoteles(): void {
  useRouteStore.subscribe((s, antes) => {
    if (s.accommodationSelections === antes.accommodationSelections || !s.route || s.route.id !== antes.route?.id) return
    const idos = Object.keys(antes.accommodationSelections).filter((clave) => !s.accommodationSelections[clave])
    const tripId = useSyncStore.getState().activeTripId
    if (idos.length === 0 || !tripId) return
    useBilleteStore.getState().cargar(tripId)
    for (const clave of idos) useBilleteStore.getState().ponerAlojamiento(tripId, clave, null)
    void useDocumentosDeEntrada.getState().sincronizar(tripId)
  })
}
