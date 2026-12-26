import { useEffect } from 'react'
import { useCuentasDelGrupo } from '../../../hooks/useCuentasDelGrupo'
import { cambianLasDeudas, cuentasDeQuienSalio } from '../../../lib/deudasDeQuienSalio'
import { nombreVisible } from '../../../lib/nombrePersona'
import { supabase } from '../../../lib/supabaseClient'
import { useGastosCompartidos } from '../../../store/useGastosCompartidos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'

/**
 * (V123d §1) Si alguien salió del viaje y después cambia un precio de algo en lo que estaba, su tarjeta de «Mis viajes» se recalcula. Solo en el móvil del administrador (es quien puede apuntarlo).
 * CONSULTAS A SUPABASE: ninguna de lectura; 1 `rpc` de ~0,3 KB SOLO cuando cambia una cifra de quien salió (rara vez, nunca en bucle).
 */
export function CuentasDeQuienSalio() {
  const hay = useRouteStore((s) => Object.keys(s.route?.salieron ?? {}).length > 0)
  const soyAdmin = useViajeCompartido((s) => Boolean(s.gente.find((p) => p.esYo)?.esAdmin))
  return hay && soyAdmin ? <Recalcular /> : null
}

function Recalcular() {
  const c = useCuentasDelGrupo()
  const route = useRouteStore((s) => s.route)
  const tripId = useSyncStore((s) => s.activeTripId)
  const pagos = useGastosCompartidos((s) => s.pagos)
  const leidos = useGastosCompartidos((s) => s.disponible === true && s.tripId !== null)
  const gente = useViajeCompartido((s) => s.gente)
  useEffect(() => {
    // Sin los gastos leídos las cifras saldrían de menos: no se toca nada.
    if (!route?.salieron || !tripId || !leidos) return
    for (const [id, salida] of Object.entries(route.salieron)) {
      if (gente.some((p) => p.id === id)) continue
      const nuevas = cuentasDeQuienSalio(id, salida, c.cuentas.pendientesSueltos, pagos, (otro) => nombreVisible(c.nombreDe(otro)) || 'alguien')
      if (!cambianLasDeudas(salida, nuevas)) continue
      useRouteStore.setState((st) => (st.route?.salieron?.[id] ? { route: { ...st.route, salieron: { ...st.route.salieron, [id]: { ...st.route.salieron[id], ...nuevas } } } } : st))
      void supabase?.rpc('apuntar_deudas_de_quien_salio', { p_trip: tripId, p_user: id, p_cuentas: { destino: route.destination, deudas: nuevas.deudas, me_deben: nuevas.meDeben } }).then(undefined, () => undefined)
    }
  }, [c, route, tripId, pagos, leidos, gente])
  return null
}
