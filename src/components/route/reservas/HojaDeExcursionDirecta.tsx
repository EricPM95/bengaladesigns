import { dayOfReservation } from '../../../lib/bookings'
import type { Route } from '../../../lib/types'
import { useReservasParaMi } from '../../../hooks/useEntradasDelGrupo'
import { AddReservationSheet } from './AddReservationSheet'
import { useDirecta } from './excursionDirecta'

/** (V133b §3) La hoja de UNA excursión abierta desde DÍAS u HOY, sin pasar por RESERVAS ni por otra ventana. */
export default function HojaDeExcursionDirecta({ route }: { route: Route }) {
  const pedida = useDirecta((s) => s.pedida)
  const reservations = useReservasParaMi()
  if (!pedida) return null
  const { excursion, dayId, id } = pedida
  const existing = reservations.find((item) => item.kind === 'excursion' && item.refId === excursion.id && dayOfReservation(route, item)?.id === dayId)
  return (
    <AddReservationSheet
      key={id}
      route={route}
      target={{ kind: 'excursion', refId: excursion.id, name: excursion.title, placeNames: [], excursion, currentDayId: dayId, sinPuerta: true, ...(existing ? { existing } : {}) }}
      onClose={() => useDirecta.getState().cerrar()}
    />
  )
}
