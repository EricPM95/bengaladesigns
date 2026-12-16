import { useEffect, useState } from 'react'
import { catalogoEnMemoria, fetchDestinationPlaces } from '../../lib/destinationPlacesApi'
import { useDestinationExcursions } from '../../lib/destinationExcursions'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { salidaDelDia } from '../../lib/horaDeSalir'
import { conSalidaPorDefecto } from '../../lib/migrarSalidaPorDefecto'
import { todayIso } from '../../lib/dateRange'
import type { DayPlan, Route } from '../../lib/types'
import { Icono } from '../ui/Icono'
import { useRouteStore } from '../../store/useRouteStore'
import { usePasePintable } from '../../lib/pago'

/**
 * (V103b, V103d) «Sal de tu alojamiento a las 9:15» arriba de cada día: UNA pieza para DÍAS y HOY (la cuenta, `salidaDelDia`). Sin línea cuando no toca (sin alojamiento puesto, llegada, excursión).
 * Sin consultas a Supabase (0 KB): las zonas y la tabla de coche van con los datos del destino que la app ya pide una vez.
 */
export function LineaDeSalida({ route, day, bloque = false, sub = 'Para disfrutar de tu día sin prisas' }: { route: Route; day: DayPlan; /** (V103e) El bloque suave de DÍAS (Design «Cabecera del día» B); sin él, la línea de HOY. */ bloque?: boolean; sub?: string }) {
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
  if (!bloque) {
    return (
      <p data-sal-del-alojamiento={salida.hora} className="flex-none px-1 text-[13px] font-medium text-text/80">
        {salida.texto}
      </p>
    )
  }
  return (
    <div data-sal-del-alojamiento={salida.hora} className="flex items-start gap-2.5 rounded-[18px] bg-[#FBF4E4] px-2.5 py-3 max-[379px]:gap-2 max-[379px]:px-2">
      <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-[#D8BE84] bg-[#F6E8BE] text-[#8E6820] max-[379px]:h-8 max-[379px]:w-8">
        <Icono nombre="amanecer" size={19} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span data-sal-frase className="flex items-center gap-2.5 max-[379px]:gap-1.5">
          <span data-sal-texto className="min-w-0 flex-1 whitespace-nowrap text-[14.5px] font-semibold text-text max-[409px]:text-[13.5px] max-[379px]:text-[12px]">{salida.texto.slice(0, -salida.hora.length).trim()}</span>
          <span className="flex h-9 flex-none items-center rounded-[11px] border-[1.5px] border-[#B58A2E] bg-[#1C2230] px-2.5 font-display text-[23px] leading-none text-[#F3D88F] max-[379px]:h-8 max-[379px]:px-2 max-[379px]:text-[20px]">{salida.hora}</span>
        </span>
        <span data-sal-sub className="font-display text-[15px] italic leading-[1.2] text-[#6E5018]">
          {sub}
        </span>
      </span>
    </div>
  )
}
