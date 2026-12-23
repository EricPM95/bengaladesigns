import type { Route } from './types'
import type { Reservation } from './bookings'
import { isManualRoute } from './manualPlan'
import { accesoLibreSabido } from './paseEstado'
import { diasQueCambian } from './reorganizarDia'
import { compararDias, huellaDeLaRuta, type DatosDeLaVentana } from './ventanaDelPase'

/**
 * (V114c, Eric) «VER CÓMO» USA EL MISMO CÁLCULO QUE [REORGANIZAR]. El orden con el pase NO sale de otra cuenta: es lo que devuelve `diasQueCambian` (la función del botón flotante y del menú «···» del día: el servidor `/api/reorganizar-dia`
 * para el orden suelto y el motor de los vuelos en el primer y el último día). Si Reorganizar no cambiaría nada, no hay pantalla. Si cambia, los km y los minutos de «Ahora» y de «Con el pase» se miden sobre ESE orden y el dibujo enseña ESE recorrido.
 * Las paradas de noche no entran en el ahorro (`compararDias` las deja fuera) y Reorganizar ya las deja de noche, con la comida y la cena en su sitio.
 * Consulta: una petición a /api/reorganizar-dia (nuestro servidor, ~1 KB) solo al reservar una entrada sin pase; ninguna a Supabase.
 */
export async function ventanaConReorganizar(ahora: Route, reservation: Reservation): Promise<DatosDeLaVentana | null> {
  const dia = ahora.days.find((d) => d.stops.some((s) => s.reservedId === reservation.id))
  if (!dia) return null
  const cambios = await diasQueCambian([dia.id])
  const cambio = cambios.find((c) => c.dayId === dia.id)
  if (!cambio) return null
  const conReorganizar = cambio.reconstruido ?? { ...dia, stops: cambio.order.map((id) => dia.stops.find((s) => s.id === id)).filter((s): s is NonNullable<typeof s> => Boolean(s)) }
  if (conReorganizar.stops.length !== dia.stops.length && !cambio.reconstruido) return null
  return compararDias(ahora, dia, conReorganizar, reservation)
}

/** ¿Toca la franja? Con el cobro encendido, ruta nuestra y una entrada que mueve algo (como `ventanaParaLaReserva`), pero con el cálculo de Reorganizar. */
export async function ventanaParaLaReservaConReorganizar(antes: Route, despues: Route, reservation: Reservation): Promise<DatosDeLaVentana | null> {
  if (reservation.kind !== 'entrada' || reservation.noMueve || isManualRoute(despues) || accesoLibreSabido()) return null
  if (huellaDeLaRuta(antes) === huellaDeLaRuta(despues)) return null
  return ventanaConReorganizar(despues, reservation)
}
