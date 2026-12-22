import { useMemo } from 'react'
import type { DayPlan, Route } from './types'
import { medioOf, puntoDeLaMitad, tripModes, useArrivalInfo } from './arrivalReturn'
import { datosDelDiaDeVuelta } from './diaDeVuelta'
import { usePagoActivo } from './pago'

/**
 * (V113o, Eric) EL ÚLTIMO DÍA SIEMPRE SALE en «¿A qué día lo añadimos?» (EXPLORAR), con una línea debajo según el caso (como «Cerrado ese día» al poner una entrada):
 *  · con pase y hora del vuelo, con hueco: se puede elegir, «Tu último día · antes de tu vuelo de las 16:00»;
 *  · con pase y hora del vuelo, sin hueco: en gris, «Tu último día · tu vuelo sale a las 11:00»;
 *  · con pase y sin hora: en gris, «Tu último día · pon tu vuelo y te decimos si da tiempo»;
 *  · sin pase: se puede elegir (la ruta se cambia a mano, gratis), «Tu último día · mira la hora de tu vuelo».
 * La cuenta del hueco es la de DÍAS y HOY (`datosDelDiaDeVuelta`: vuelo − margen − trayecto). «Vuelo» es «tren», «autobús» o «barco» según el viaje; en coche no hay hora que mirar (siempre se puede).
 * Sin consultas a Supabase: la información de llegadas se baja una vez por destino y queda en memoria (la misma que usa DÍAS).
 */
export interface NotaDelUltimoDia {
  /** Por qué no se puede elegir (la fila sale apagada). */
  bloqueo: string | null
  /** La línea normal (se puede elegir). */
  nota: string | null
}

export function useUltimoDiaParaElegir(route: Route): (day: DayPlan) => NotaDelUltimoDia | null {
  const conPase = usePagoActivo()
  const ultimo = route.days.find((d) => d.isReturnLeg === true) ?? null
  const info = useArrivalInfo(route.destination, ultimo?.city ?? route.destination, route.origin)
  return useMemo(() => {
    const modes = tripModes(route)
    const medio = medioOf(info, modes.departure)
    const hora = modes.departure === 'coche' ? null : (route.departureFlightTime ?? null)
    const punto = puntoDeLaMitad(medio, route.departurePointId, Boolean(hora)).point
    const d = datosDelDiaDeVuelta({ modo: modes.departure, hora, punto, medio, info, zonaId: route.accommodationZone ?? null })
    return (day: DayPlan): NotaDelUltimoDia | null => {
      if (day.isReturnLeg !== true) return null
      const palabra = d.palabra ?? 'vuelo'
      if (d.modo === 'coche') return { bloqueo: null, nota: 'Tu último día · tú decides a qué hora sales' }
      if (!conPase) return { bloqueo: null, nota: `Tu último día · mira la hora de tu ${palabra}` }
      if (!d.conHora) return { bloqueo: `Tu último día · pon tu ${palabra} y te decimos si da tiempo`, nota: null }
      if (d.sinTiempo) return { bloqueo: `Tu último día · tu ${palabra} sale a las ${d.hora}`, nota: null }
      return { bloqueo: null, nota: `Tu último día · antes de tu ${palabra} de las ${d.hora}` }
    }
  }, [route, info, conPase])
}
