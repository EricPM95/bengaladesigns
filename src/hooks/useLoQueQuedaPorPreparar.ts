import { useRouteStore } from '../store/useRouteStore'
import { buildEntradasBloque } from '../lib/bookings'
import { useDestinationExcursions } from '../lib/destinationExcursions'
import { useArrivalInfo } from '../lib/arrivalReturn'
import { legsOf } from '../lib/reservasLegs'
import { usePagoActivo } from '../lib/pago'
import { buildDestinationSegments } from '../lib/destinationSegments'
import { alojamientoCubierto } from '../lib/tuAlojamiento'
import { alojamientosDelViaje } from '../lib/alojamientosDelViaje'
import { esDestinoDeCoche } from '../lib/experienceCategoryBank'
import { useEntradasDelGrupo } from './useEntradasDelGrupo'

/**
 * (V113h, HOY con pase antes del viaje) «Lo que te queda por preparar»: entradas, alojamiento y vuelos, cada una con su ✓ si ya está. Las MISMAS cuentas de RESERVAS y del «!» del menú
 * (`buildEntradasBloque`, `alojamientoCubierto`, `legsOf`), sin ninguna consulta nueva (todo sale de la ruta abierta y de los datos del destino que ya cargó la app). Solo cuentan las entradas
 * que la persona quiere ver POR DENTRO: «Solo por fuera» no entra en `enRuta` y «Ya la tengo» (V113g) tampoco cuenta como algo por preparar.
 */
export interface QuedaPorPreparar {
  /** null = el viaje no tiene entradas por dentro: la fila no sale. */
  entradas: { total: number; hechas: number; nombres: string[]; faltan: string[] } | null
  alojamiento: { hecho: boolean; conHotel: boolean }
  /** null = el viaje es en coche de ida y vuelta: no hay nada que reservar. */
  /** (V114a) null = el destino no es de coche (o el viaje es de otro): la fila no sale. */
  coche: { hecho: boolean; propio: boolean } | null
  vuelos: { ida: boolean; vuelta: boolean; palabra: 'Vuelos' | 'Llegada y vuelta' } | null
}

export function useLoQueQuedaPorPreparar(): QuedaPorPreparar | null {
  const route = useRouteStore((s) => s.route)
  const accommodationSelections = useRouteStore((s) => s.accommodationSelections)
  const reservations = useRouteStore((s) => s.reservations)
  const info = useDestinationExcursions(route?.destination)
  const arrivalInfo = useArrivalInfo(route?.destination ?? '', route?.days[0]?.city ?? '', route?.origin ?? '')
  const pago = usePagoActivo()
  const rentalBooking = useRouteStore((s) => s.rentalVehicleBooking)
  const grupo = useEntradasDelGrupo()
  if (!route) return null

  const bloque = buildEntradasBloque(route, info.entradasOrden, info.entradas, reservations, Object.keys(info.entradasPorSitio ?? {}))
  // Por dentro y sin decidir de otra forma: no «ya la tengo», ni una reserva cuya parada ya no está en la ruta.
  const lasQueCuentan = bloque.enRuta.filter((item) => item.marca !== 'tengo' && !item.reservation?.fueraDeRuta)
  const entradas = lasQueCuentan.length > 0
    ? { total: lasQueCuentan.length, hechas: lasQueCuentan.filter((item) => item.reservation).length, nombres: lasQueCuentan.map((item) => item.name), faltan: lasQueCuentan.filter((item) => !item.reservation).map((item) => item.name) }
    : null

  const segmentos = buildDestinationSegments(route.days)
  const unDestino = segmentos.length <= 1
  const primerTramo = segmentos.find((s) => s.nights > 0)
  const hecho = alojamientoCubierto({ pago, unDestino, selections: accommodationSelections, zona: route.accommodationZone, segmentDayId: primerTramo?.dayIds[0] })
  const conHotel = alojamientosDelViaje(route, accommodationSelections).length > 0

  const legs = legsOf(route, arrivalInfo)
  const enCoche = legs.arrival.mode === 'coche' && legs.departure.mode === 'coche'
  const vuelos = enCoche ? null : { ida: legs.arrival.done, vuelta: legs.departure.done, palabra: legs.arrival.mode === 'avion' && legs.departure.mode === 'avion' ? ('Vuelos' as const) : ('Llegada y vuelta' as const) }
  // (V114a, Eric) En un destino de coche, también «Coche»: la MISMA cuenta que el bloque «Coche» de RESERVAS (`llevaCoche`, `hecho`).
  const propio = route.answers?.coche === 'propio'
  const coche = esDestinoDeCoche(route.destination) && unDestino && !(grupo.esInvitado && grupo.compartido) ? { hecho: propio || Boolean(rentalBooking), propio } : null
  return { entradas, alojamiento: { hecho, conHotel }, coche, vuelos }
}
