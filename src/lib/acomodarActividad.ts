/**
 * (V87, punto 4; Eric 29-nov) AL GUARDAR UNA ACTIVIDAD A SU HORA («Otra» con hora: un paseo en barco con cena al atardecer), EL DÍA SE ACOMODA A ELLA: lo que ya no cabe en el día (la última parada tiene que acabar con
 * tiempo para llegar al punto de encuentro, lo que se tarda más 15 min; y con la cena incluida o sin hora de fin, desde la actividad, nada más) pasa al MEJOR día donde quepa (`cambioMinimo`, regla V43: nunca se quita
 * lo que se puede mover; a «Lugares pendientes» solo si no cabe en ningún día), con UN [Deshacer]. Sin nada que mover, no cambia nada. Todo lo demás del día se queda donde está.
 * Sin consultas a Supabase: todo sale de la ruta en memoria (y de los horarios del destino, que ya se piden una vez).
 */
import type { DayPlan } from './types'
import { useRouteStore } from '../store/useRouteStore'
import { dayOfReservation } from './bookings'
import { esDestinoDeCoche } from './experienceCategoryBank'
import { cambioMinimo } from './reorganizarMinimo'
import { ponerDiasAdaptados } from './adaptarVuelos'
import { displayStopName } from './format'
import { esActividad, paradasQueNoCaben, reservasDelDia } from './actividadDelDia'

/** Los días propuestos para acomodar el día de la reserva `reservaId`; null si no hay nada que mover. Pura salvo la carga de los horarios (una vez). */
export async function propuestaDeActividad(reservaId: string) {
  const { route, reservations } = useRouteStore.getState()
  const reserva = reservations.find((r) => r.id === reservaId)
  if (!route || !reserva || !esActividad(reserva)) return null
  const day = dayOfReservation(route, reserva)
  if (!day || day.isReturnLeg || day.isExcursionDay) return null
  const actividad = reservasDelDia(route, reservations, day).find((r) => r.reserva.id === reservaId)
  if (!actividad) return null
  // Solo una actividad que lleva la comida o la cena incluida recoloca el día (lo que pide Eric); una «Otra» cualquiera sigue como en la V76: se avisa si choca, y el día no se mueve solo.
  if (!actividad.incluida.comida && !actividad.incluida.cena) return null
  const sobran = paradasQueNoCaben(day, actividad)
  if (sobran.length === 0) return null
  const motivo = `No cabe hoy: ${reserva.name} a las ${reserva.time}. Lo tienes en Lugares pendientes para otro día.`
  const ids = new Set(sobran.map((s) => s.id))
  const next: DayPlan = {
    ...day,
    stops: day.stops.filter((s) => !ids.has(s.id)),
    spareStops: [...(day.spareStops ?? []), ...sobran.map((s) => ({ ...s, time: '', spareReason: motivo }))],
  }
  const dias = await cambioMinimo(route, [{ dayId: day.id, dayNumber: day.dayNumber, next, movidas: [] }], { hayLlegada: false, hayVuelta: false, enCoche: esDestinoDeCoche(route.destination) })
  return { dias, sobran }
}

/** Acomoda el día a la actividad recién guardada y lo dice con UN aviso con [Deshacer]. Devuelve cuántas paradas se han movido de sitio (0 = nada que hacer). */
export async function acomodarElDiaALaActividad(reservaId: string): Promise<number> {
  const propuesta = await propuestaDeActividad(reservaId)
  if (!propuesta || propuesta.dias.length === 0) return 0
  const nombres = propuesta.sobran.map((s) => displayStopName(s.name))
  const texto = nombres.length === 1 ? `${nombres[0]} ya no cabe hoy: lo hemos movido` : `${nombres.length} sitios ya no caben hoy: los hemos movido`
  ponerDiasAdaptados(propuesta.dias, texto)
  return propuesta.sobran.length
}
