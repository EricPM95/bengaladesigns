/**
 * (V120a) Apunta en la ruta abierta los días que se van acabando, para «Tu viaje en el mapa» (`cerrarDiasDelMapa`). Se mira al cambiar la ruta, al volver a la app y una vez por minuto con la
 * pantalla a la vista (es una cuenta en el móvil, sin red).
 * Supabase: ninguna lectura. Al apuntar, el viaje se guarda como con cualquier cambio de la ruta: como mucho dos veces por día de viaje, unos 0,2 KB más por parada.
 */
import { esInvitadoAhora } from '../hooks/useModoInvitado'
import { useRouteStore } from '../store/useRouteStore'
import { cerrarDiasDelMapa } from './mapaDelViaje'
import { todayIso } from './dateRange'
import type { Route } from './types'

export function iniciarCierreDeDias(): void {
  let anterior: Route | null = null
  let pendiente = false
  const mirar = () => {
    pendiente = false
    const { route, dev_simulated_today_iso } = useRouteStore.getState()
    const antes = anterior
    anterior = null
    // Quien está invitado no cambia el viaje: su mapa se calcula al momento.
    if (!route || esInvitadoAhora()) return
    const nueva = cerrarDiasDelMapa(route, antes, dev_simulated_today_iso ?? todayIso())
    if (nueva !== route) useRouteStore.setState({ route: nueva })
  }
  const pedir = () => {
    if (pendiente) return
    pendiente = true
    queueMicrotask(mirar)
  }
  useRouteStore.subscribe((s, prev) => {
    if (s.route === prev.route && s.dev_simulated_today_iso === prev.dev_simulated_today_iso) return
    if (!pendiente) anterior = prev.route
    pedir()
  })
  const alVerse = () => {
    if (document.visibilityState === 'visible') pedir()
  }
  document.addEventListener('visibilitychange', alVerse)
  window.setInterval(alVerse, 60_000)
  pedir()
}
