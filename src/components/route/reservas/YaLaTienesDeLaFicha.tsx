import { useState } from 'react'
import type { FreeTourEnFicha } from '../../../lib/destinationExcursions'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../../ui/HojaOpciones'
import { AddReservationSheet, type ReservationTarget } from './AddReservationSheet'
import { useFreeTourDeEsteViaje } from './FreeTourEnEntradas'
import { useStopEntradas } from './useStopEntradas'
import { useRouteStore } from '../../../store/useRouteStore'

/**
 * (V105c, Eric) UN SOLO «¿Ya la tienes? Añádela» en la pestaña «Entradas» de una ficha, al final de toda la lista (antes había uno debajo de cada tarjeta).
 * Abre la hoja de día y hora de siempre; si se pueden añadir las dos cosas (la entrada del sitio y el Free Tour que pasa por él), primero pregunta cuál (la hoja de opciones de siempre).
 * Sin nada que añadir (ya reservado, la tiene otro del grupo —lleva sus botones—, el sitio no está en el viaje o no necesita entrada), no sale.
 */
export function YaLaTienesDeLaFicha({ stop, sinEntrada, tour, ciudad }: { stop: { id: string; name: string; isFreeTour?: boolean }; sinEntrada: boolean; tour: FreeTourEnFicha | null; ciudad: string }) {
  const route = useRouteStore((state) => state.route)
  const data = useStopEntradas(stop)
  const freeTour = useFreeTourDeEsteViaje(tour, ciudad)
  const [preguntando, setPreguntando] = useState(false)
  const [target, setTarget] = useState<ReservationTarget | null>(null)
  const laEntrada = !sinEntrada && data && !data.reservation && data.inTrip && !data.delGrupo ? data.target : null
  const elTour = freeTour?.sePuedeAnadir ? freeTour.target : null
  if (!route || (!laEntrada && !elTour && !target)) return null
  return (
    <>
      {(laEntrada || elTour) && (
        <p data-ya-la-tienes-ficha className="text-center" style={{ font: "400 14px 'Geist'", color: 'rgba(28,34,48,.6)' }}>
          ¿Ya la tienes?{' '}
          <button
            type="button"
            data-anadir-entrada-ficha
            {...(!laEntrada ? { 'data-anadir-free-tour': '' } : {})}
            onClick={() => (laEntrada && elTour ? setPreguntando(true) : setTarget(laEntrada ?? elTour))}
            className="zona-toque"
            style={{ fontWeight: 700, color: '#8A6A2C', textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            Añádela
          </button>
        </p>
      )}
      {preguntando && laEntrada && elTour && (
        <HojaOpciones etiqueta="Añadir lo que ya tienes" titulo="¿Cuál tienes?" z={96} datos="cual-tienes" onCerrar={() => setPreguntando(false)}>
          <OpcionTarjeta
            icono={ICONOS_OPCION.ficha}
            titulo="La entrada"
            linea={laEntrada.name}
            flecha
            datos="cual-entrada"
            onClick={() => {
              setPreguntando(false)
              setTarget(laEntrada)
            }}
          />
          <OpcionTarjeta
            icono={ICONOS_OPCION.pin}
            titulo="El Free Tour"
            linea={elTour.name}
            flecha
            datos="cual-free-tour"
            onClick={() => {
              setPreguntando(false)
              setTarget(elTour)
            }}
          />
        </HojaOpciones>
      )}
      {target && <AddReservationSheet route={route} target={target} onClose={() => setTarget(null)} />}
    </>
  )
}
