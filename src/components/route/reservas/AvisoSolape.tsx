import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouteStore } from '../../../store/useRouteStore'
import { reservationOverlaps, type ReservationOverlap } from '../../../lib/reservationOverlaps'
import { reservasEnCierre, type ReservaEnCierre } from '../../../lib/reservaEnCierre'
import { useDatosDeHorario } from '../../../lib/horarioDeParada'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { HojaRevisaLasHoras } from './HojaRevisaLasHoras'
import { lineaDeChoque } from '../../../lib/revisarLasHoras'

/**
 * El aviso de dos reservas que se pisan (Tanda 6v) o de una reserva que cae con el sitio cerrado ese día (Tanda 6z5, «Ese día (25 dic) el Coliseo cierra a las 14:00. Revisa tu reserva.» con [Ver mi reserva]): lo único que avisa de las horas de las reservas (la app nunca propone otra hora ni prohíbe ninguna). Sube desde abajo cuando, al guardar una reserva, aparece un solape nuevo
 * («Tu Free Tour y tu entrada a los Museos coinciden. Revisa una de las dos reservas.» con [Ver mis reservas]); y el mismo texto sale en la campana (useAppNotices.ts) mientras siga habiéndolo.
 * Se va solo cuando se arregla. Al abrir un viaje que ya tenía un solape no sube la hoja (solo la campana).
 */
export function AvisoSolape() {
  const route = useRouteStore((state) => state.route)
  const reservations = useRouteStore((state) => state.reservations)
  const setMode = useRouteStore((state) => state.setMode)
  const nombresCortos = useDestinationExcursions(route?.destination).nombresCortos
  const datosDeHorario = useDatosDeHorario(route?.destination)
  // (Los que se pisan, y las reservas cuya hora cae con el sitio cerrado ese día: los dos avisan igual, en la hoja y en la campana.)
  const solapes = useMemo<(ReservationOverlap | ReservaEnCierre)[]>(() => (route ? [...reservationOverlaps(route, reservations, nombresCortos), ...reservasEnCierre(route, reservations, datosDeHorario, nombresCortos).filter((c) => !c.reservation.revisarHoras)] : []), [route, reservations, nombresCortos, datosDeHorario])
  const vistos = useRef<{ viaje: string | null; ids: Set<string> }>({ viaje: null, ids: new Set() })
  const [aviso, setAviso] = useState<ReservationOverlap | ReservaEnCierre | null>(null)

  useEffect(() => {
    const ids = new Set(solapes.map((solape) => solape.id))
    if (!route || vistos.current.viaje !== route.id) {
      vistos.current = { viaje: route?.id ?? null, ids }
      setAviso(null)
      return
    }
    const nuevo = solapes.find((solape) => !vistos.current.ids.has(solape.id))
    vistos.current.ids = ids
    if (nuevo) setAviso(nuevo)
    else setAviso((actual) => (actual && ids.has(actual.id) ? actual : null))
  }, [route, solapes])

  if (!aviso) return null
  return (
    // (V106d) El mismo aspecto que todos los avisos de «no cuadra» (la hoja «Revisa las horas»): una línea con lo que no cuadra y un solo botón dorado.
    <HojaRevisaLasHoras
      guardada
      onCerrar={() => setAviso(null)}
      revision={{
        caso: aviso.kind === 'cierra' ? 'cerrado' : 'reservas',
        texto: aviso.text,
        otro: { tipo: 'hora', etiqueta: aviso.kind === 'cierra' ? 'Ver mi reserva' : 'Ver mis reservas' },
        esta: aviso.kind === 'cierra' ? 'Ver mi reserva' : 'Ver mis reservas',
        cosas: [{ titulo: aviso.kind === 'cierra' ? 'El sitio cierra antes de tu hora' : 'Dos reservas a la vez', detalle: aviso.text }],
        // (V111d) Con dos reservas, su línea de tiempo (la de «Revisa las horas»); «justo» dice «Vas justo» en vez de «Coinciden».
        linea: route && 'first' in aviso ? ((l) => (l ? { ...l, estado: aviso.kind === 'justo' ? 'Vas justo' : l.estado } : undefined))(lineaDeChoque(route, aviso.first, aviso.second)) : undefined,
      }}
      onOtro={() => undefined}
      onEsta={() => {
        setAviso(null)
        setMode('bookings')
      }}
      onGuardarIgualmente={() => undefined}
    />
  )
}
