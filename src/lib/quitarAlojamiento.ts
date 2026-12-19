import { useRouteStore } from '../store/useRouteStore'
import { alojamientosDelViaje, esClaveExtra } from './alojamientosDelViaje'

/**
 * (V109b) QUITAR UN ALOJAMIENTO. Si es el primero y hay más, el siguiente (el de la entrada más temprana) pasa a ser el primero: la clave de siempre, y su dirección y su punto pasan al viaje.
 * Así «el alojamiento de la estancia» nunca queda vacío mientras quede algún hotel. Quitar uno que no es el primero, sin más.
 */
export function quitarAlojamiento(clave: string): void {
  const st = useRouteStore.getState()
  const lista = alojamientosDelViaje(st.route, st.accommodationSelections)
  const sigue = esClaveExtra(clave) ? null : (lista.find((a) => a.esExtra) ?? null)
  st.setAccommodationHotel(clave, null)
  if (!sigue) return
  const { lugar, ...resto } = sigue.hotel
  st.setAccommodationHotel(sigue.clave, null)
  st.setAccommodationHotel(clave, resto)
  st.setAccommodationAddress(lugar?.direccion ?? null)
  st.setAccommodationPoint(lugar && (lugar.lat !== 0 || lugar.lng !== 0) ? lugar : null)
}
