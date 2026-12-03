import type { Route } from '../../../../lib/types'
import type { Reservation } from '../../../../lib/bookings'
import { TuEntradaEnHoy } from '../TuEntradaEnHoy'

/**
 * La pieza extra de la siguiente parada de HOY, debajo de sus botones: la fila «Tu entrada» (10S7, E4: solo con pase y si la entrada tiene su código).
 * (V93d, Eric) Aquí colgaba también la tira de debajo de las paradas (V6: «Guarda un recuerdo», «Te espera una sorpresa» y «Haz una foto y gana tu gema»): fuera.
 * Lo que falta se reclama desde el resumen y desde «Tus recuerdos» de la ficha del sitio.
 */
export function ExtraDeParada({ route, reserva }: { route: Route; reserva?: Reservation | null }) {
  return reserva ? <TuEntradaEnHoy route={route} reserva={reserva} /> : null
}
