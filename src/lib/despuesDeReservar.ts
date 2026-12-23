import type { Route, Stop } from './types'
import type { Reservation } from './bookings'
import { sinPaseParaColocar } from './bookings'
import { AVISO_DIA_ORDENADO } from './avisoDiaOrdenado'
import { llevarALaParada } from './cambiarParada'
import { catalogoEnMemoria } from './destinationPlacesApi'
import { normalizaNombre } from './horarioDeParada'
import { huellaDeLaRuta, ordenDelDia } from './ventanaDelPase'
import { ventanaParaLaReservaConReorganizar } from './ventanaConReorganizar'
import { useAddFlowStore } from '../store/useAddFlowStore'
import { useRouteStore } from '../store/useRouteStore'
import { useVentanaDelPase } from '../store/useVentanaDelPase'

/**
 * (V103j, Eric) Lo que se ve después de guardar una entrada que ya está puesta en la ruta.
 *   · Sin pase: DÍAS baja hasta la parada y la resalta un momento; el aviso de abajo «Hemos colocado tu entrada · Deshacer» (V103l); y, si el pase ahorraría 10 minutos o más, la franja del día (V105d).
 *   · Con pase: si el día se ha ordenado (algo más se ha movido), el aviso de abajo con «Deshacer».
 */
export function despuesDeReservar(antes: Route, reservasAntes: Reservation[], reservation: Reservation, alDeshacer?: () => void): void {
  const ahora = useRouteStore.getState().route
  if (!ahora || reservation.kind !== 'entrada' || reservation.revisarHoras) return
  if (sinPaseParaColocar()) {
    const dia = ahora.days.find((d) => d.stops.some((s) => s.reservedId === reservation.id))
    const parada = dia?.stops.find((s) => s.reservedId === reservation.id)
    if (dia && parada) llevarALaParada(dia.id, parada.id)
    if (dia && parada) avisoDeColocada(antes, reservasAntes, reservation, alDeshacer)
    // (V105d) La ventana no se abre sola: se deja la franja «Puedes ahorrarte … este día» en ese día.
    // (V114c) El ahorro sale del cálculo de [Reorganizar] (`ventanaConReorganizar`): se pide por detrás y, si Reorganizar no cambiaría nada o no ahorra 10 min, no hay franja. Si mientras tanto el día cambia, no se pone.
    if (dia && parada) {
      const huella = huellaDeLaRuta(ahora)
      void ventanaParaLaReservaConReorganizar(antes, ahora, reservation)
        .then((datos) => {
          const actual = useRouteStore.getState().route
          if (!datos || !actual || huellaDeLaRuta(actual) !== huella) return
          useVentanaDelPase.getState().poner(actual.id, { reservaId: reservation.id, dayId: dia.id, orden: ordenDelDia(dia, reservation), datos }, useRouteStore.getState().reservations.map((r) => r.id))
        })
        .catch(() => undefined)
    }
    return
  }
  const message = avisoDelDiaOrdenado(antes, ahora, reservation)
  if (message) useAddFlowStore.setState({ toast: { message, previous: antes, previousReservations: reservasAntes, id: Date.now() } })
}

/**
 * (V103l, Eric) Sin pase, al poner una reserva: abajo, «Hemos colocado tu entrada · Deshacer». [Deshacer] deja el día y RESERVAS como antes (y lo que se guardó con ella en el móvil, `alDeshacer`). Si el mismo cambio
 * ya ha dejado su propio aviso con [Deshacer] (corregir desde un documento, mover la excursión), se queda ese.
 */
export function avisoDeColocada(antes: Route, reservasAntes: Reservation[], reservation: Reservation, alDeshacer?: () => void): void {
  if (useAddFlowStore.getState().toast?.previous === antes) return
  const message = reservation.kind === 'excursion' ? 'Hemos colocado tu excursión' : reservation.refId === 'Free Tour' ? 'Hemos colocado tu Free Tour' : 'Hemos colocado tu entrada'
  useAddFlowStore.setState({ toast: { message, previous: antes, previousReservations: reservasAntes, id: Date.now(), alDeshacer } })
}

const lista = (nombres: string[]) => (nombres.length <= 1 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`)

/** El texto del aviso con pase, o null si aparte de la propia reserva no se ha movido nada. Si no cabe todo, lo dice: nunca se quita nada en silencio. */
export function avisoDelDiaOrdenado(antes: Route, ahora: Route, reservation: Reservation): string | null {
  const esLaReserva = (s: Stop) => s.reservedId === reservation.id
  const reservadas = new Set(ahora.days.flatMap((d) => d.stops.filter(esLaReserva).map((s) => s.name)))
  if (reservadas.size === 0) return null
  // (Lo demás: el mismo orden, el mismo día y las mismas horas que antes; y la reserva, en el mismo puesto.)
  const sinSuHora = (route: Route) => huellaDeLaRuta({ ...route, days: route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (reservadas.has(s.name) ? { ...s, time: '' } : s)) })) })
  if (sinSuHora(antes) === sinSuHora(ahora)) return null

  const tour = new Set((catalogoEnMemoria(ahora.destination)?.colocacion?.cubre ?? []).map(normalizaNombre))
  const nombresAhora = new Set(ahora.days.flatMap((d) => d.stops.map((s) => s.name)))
  const fuera = [...new Set(antes.days.flatMap((d) => d.stops.map((s) => s.name)))].filter((n) => !nombresAhora.has(n) && !(reservation.refId === 'Free Tour' && tour.has(normalizaNombre(n))))
  const durabaAntes = new Map(antes.days.flatMap((d) => d.stops.map((s) => [s.name, s.durationMinutes] as const)))
  const masCortas = ahora.days.some((d) => d.stops.some((s) => !esLaReserva(s) && (s.durationMinutes ?? 0) < (durabaAntes.get(s.name) ?? 0)))
  return `${AVISO_DIA_ORDENADO}${fuera.length > 0 ? `. Ya no ${fuera.length === 1 ? 'está' : 'están'} en la ruta: ${lista(fuera)}` : ''}${masCortas ? '. No cabe todo: hay visitas más cortas' : ''}`
}
