import { useEffect, useState } from 'react'
import { catalogoEnMemoria, fetchDestinationPlaces } from '../../lib/destinationPlacesApi'
import { useDestinationExcursions } from '../../lib/destinationExcursions'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { salidaDelDia } from '../../lib/horaDeSalir'
import { conSalidaPorDefecto } from '../../lib/migrarSalidaPorDefecto'
import { todayIso } from '../../lib/dateRange'
import type { DayPlan, Route } from '../../lib/types'
import { useRouteStore } from '../../store/useRouteStore'
import { usePasePintable } from '../../lib/pago'

/**
 * (V103b, V103d, V130c) «Sal de tu alojamiento a las 9:15» de HOY (en DÍAS ya no sale). La cuenta, `salidaDelDia`. Sin línea cuando no toca (sin alojamiento puesto, llegada, excursión).
 * Sin consultas a Supabase (0 KB): las zonas y la tabla de coche van con los datos del destino que la app ya pide una vez.
 */
export function LineaDeSalida({ route, day }: { route: Route; day: DayPlan }) {
  const selecciones = useRouteStore((s) => s.accommodationSelections)
  const estadoPase = usePasePintable()
  const info = useDestinationExcursions(route.destination)
  const enCoche = esDestinoDeCoche(route.destination)
  const [catalogo, setCatalogo] = useState(() => catalogoEnMemoria(route.destination))
  useEffect(() => {
    if (!enCoche) return
    let vivo = true
    void fetchDestinationPlaces(route.destination).then((c) => {
      if (!vivo) return
      setCatalogo(c)
      // Un viaje ya creado sin alojamiento ni zona: sus líneas «En coche» pasan a contar desde la salida por defecto (una vez).
      const st = useRouteStore.getState()
      if (!st.route) return
      const corregido = conSalidaPorDefecto(st.route, c.colocacion?.coche, st.dev_simulated_today_iso ?? todayIso())
      if (corregido !== st.route) useRouteStore.setState({ route: corregido })
    })
    return () => {
      vivo = false
    }
  }, [route.id, route.destination, route.accommodationZone, enCoche])
  const salida = salidaDelDia({ route, day, selections: selecciones, zonas: info.zonasAlojamiento, coche: catalogo?.colocacion?.coche ?? null })
  // (V105a, Eric) Es del pase: sin él (o mientras no se sabe) no sale nunca.
  if (!salida || estadoPase !== 'con') return null
  return (
    <p data-sal-del-alojamiento={salida.hora} className="flex-none px-1 text-[13px] font-medium text-text/80">
      {salida.texto}
    </p>
  )
}
