/**
 * (V123d §3) «Si quien puso una reserva se va del viaje, pasa a quienes siguen en ella; si no va nadie, se borra.»
 * Aquí, lo segundo: el hotel o el coche que ELLA puso SOLO para ella (y que no pagó nadie más: si otro lo pagó, hay deuda y se queda). Sin consultas: es la ruta que se guarda igual.
 */
import { quitarAlojamiento } from './quitarAlojamiento'
import { claveDeAlojamiento } from './reservaCompartida'
import { claveDeCoche } from './reservaEnGrupo'
import { useRouteStore } from '../store/useRouteStore'

export function esSoloDeQuienSeVa(id: string, puestoPor: string | null | undefined, entre: readonly string[] | null | undefined, pagan: readonly string[] | null | undefined, conPrecio: boolean): boolean {
  if (puestoPor !== id || entre?.length !== 1 || entre[0] !== id) return false
  return !conPrecio || (Boolean(pagan?.length) && pagan!.every((p) => p === id))
}

export function quitarReservasSinNadie(id: string): void {
  const st = useRouteStore.getState()
  const solo = (clave: string, puestoPor: string | null | undefined, conPrecio: boolean) => esSoloDeQuienSeVa(id, puestoPor, st.route?.cuentasEntre?.[clave], st.route?.pagadoPorDe?.[clave], conPrecio)
  for (const [clave, hotel] of Object.entries(st.accommodationSelections)) {
    if (hotel && solo(claveDeAlojamiento(clave), hotel.puestoPor, Boolean(hotel.precio || (hotel as { totalPrice?: number | null }).totalPrice))) quitarAlojamiento(clave)
  }
  // De atrás adelante: quitar un coche recoloca los siguientes.
  const coches = [st.rentalVehicleBooking, ...st.otrosCoches]
  for (let i = coches.length - 1; i >= 0; i--) {
    const c = coches[i]
    if (c && solo(claveDeCoche(c, i), c.puestoPor, Boolean(c.precio))) useRouteStore.getState().quitarCocheEn(i)
  }
}
