import { useRouteStore } from '../store/useRouteStore'
import { alojamientosDelViaje, esClaveExtra } from './alojamientosDelViaje'
import { useSyncStore } from '../store/useSyncStore'
import { useBilleteStore } from '../store/useBilleteStore'
import { quitarFilasDeLaReserva } from '../store/useDocumentosDeEntrada'
import { claveDeAlojamiento } from './reservaCompartida'

/**
 * (V109b) QUITAR UN ALOJAMIENTO. Si es el primero y hay más, el siguiente (el de la entrada más temprana) pasa a ser el primero: la clave de siempre, y su dirección y su punto pasan al viaje.
 * Así «el alojamiento de la estancia» nunca queda vacío mientras quede algún hotel. Quitar uno que no es el primero, sin más.
 */
export function quitarAlojamiento(clave: string): void {
  const st = useRouteStore.getState()
  const lista = alojamientosDelViaje(st.route, st.accommodationSelections)
  const sigue = esClaveExtra(clave) ? null : (lista.find((a) => a.esExtra) ?? null)
  st.setAccommodationHotel(clave, null)
  // (V129h §1) Borrar es borrar todo: el papel de la reserva, el localizador y quién iba.
  const tripId = useSyncStore.getState().activeTripId
  quitarFilasDeLaReserva(tripId, 'alojamiento', clave)
  useBilleteStore.getState().ponerAlojamiento(tripId, clave, null)
  st.setCuentasEntre(claveDeAlojamiento(clave), null)
  if (!sigue) {
    // Y sin ningún otro hotel, la dirección vieja no se queda escondida (si no, al subir otra reserva preguntaba «¿Cuál dejamos?»).
    if (!lista.some((a) => a.clave !== clave)) {
      st.setAccommodationAddress(null)
      st.setAccommodationPoint(null)
    }
    return
  }
  const { lugar, ...resto } = sigue.hotel
  st.setAccommodationHotel(sigue.clave, null)
  st.setAccommodationHotel(clave, resto)
  st.setAccommodationAddress(lugar?.direccion ?? null)
  st.setAccommodationPoint(lugar && (lugar.lat !== 0 || lugar.lng !== 0) ? lugar : null)
}
