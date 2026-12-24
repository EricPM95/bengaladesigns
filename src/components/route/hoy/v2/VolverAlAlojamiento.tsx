import type { Coordinates, Route } from '../../../../lib/types'
import { enlaceComoLlegarAlojamiento } from '../../../../lib/direccionAlojamiento'
import { direccionDelDia, puntoDelDia } from '../../../../lib/hotelDelDia'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { viajeMin } from '../../../../lib/hoyCambiarPlan'
import { usePagoActivoEnHoy } from '../../../../lib/pago'
import { useReservasFocusStore } from '../../../../store/useReservasFocusStore'
import { Icono } from '../../../ui/Icono'
import { useAlojamientoDelViaje } from '../../alojamiento/useAlojamientoDelViaje'
import { useRouteStore } from '../../../../store/useRouteStore'
import { alojamientoCubierto } from '../../../../lib/tuAlojamiento'
import { BOTON_CLARO, BOTON_ORO } from '../../../ui/botonesOro'
import { RecuadroDePuntos } from '../piezas'

/**
 * LA FILA «VOLVER AL ALOJAMIENTO» (V2, H4 y H4b). Sustituye al botón de la cama de arriba de HOY (fuera):
 *  · con dirección: el nombre, «25 min en coche» (o a pie) y [Cómo llegar]; con el día acabado (V93b), el botón dorado [Volver al alojamiento] con la cama y, pequeño, el nombre y los minutos;
 *  · sin dirección: «Pon tu alojamiento para volver con un toque» y [Añadir], que lleva a RESERVAS, a su bloque «Alojamiento» (V103d; como en DÍAS).
 * Solo con el pase (sin él no hay dirección y llevaría a un candado).
 */
export function VolverAlAlojamiento({ route, dayId, desde, casa, enCoche, diaAcabado = false }: { route: Route; dayId: string; /** Dónde está el viajero (o la última parada). */ desde: Coordinates | null; /** El centro de la zona del alojamiento (para los minutos). */ casa: Coordinates | null; enCoche: boolean; /** (V93b) Con el día acabado es lo que más se necesita: el botón dorado a lo ancho «Volver al alojamiento», con la cama. */ diaAcabado?: boolean }) {
  const viaje = useAlojamientoDelViaje()
  const setMode = useRouteStore((s) => s.setMode)
  const selections = useRouteStore((s) => s.accommodationSelections)
  const conPaseHoy = usePagoActivoEnHoy()
  if (!conPaseHoy) return null
  // (V58 §1) La misma respuesta que RESERVAS y DÍAS: con el hotel puesto (aunque sin dirección) HOY no lo pide; solo falta la dirección para [Cómo llegar].
  const tieneAloj = alojamientoCubierto({ selections, segmentDayId: viaje.primeraEstanciaId })
  // (V120d §3) Con un cambio de hotel, el de esta noche.
  const direccion = direccionDelDia(route, selections, dayId)
  const enlace = enlaceComoLlegarAlojamiento(direccion, route.destination, puntoDelDia(route, selections, dayId, 'vuelta'))
  const llegaA = puntoDelDia(route, selections, dayId, 'vuelta') ?? casa
  const minutos = (direccion || tieneAloj) && desde && llegaA && hasRealCoordinates(desde) && hasRealCoordinates(llegaA) ? viajeMin({ coordinates: desde }, { coordinates: llegaA }, enCoche) : null
  const caja = { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)' }
  const cama = (
    <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-[14px]" style={{ background: '#F1EADC', color: '#6E5018' }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 18V8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-8v5" />
      </svg>
    </span>
  )
  if (diaAcabado && enlace) {
    const sub = [viaje.nombre ?? direccion, minutos != null ? `${minutos} min ${enCoche ? 'en coche' : 'a pie'}` : null].filter(Boolean).join(' · ')
    return (
      <div data-alojamiento-hoy="fila" className="flex flex-none flex-col">
        <a href={enlace} target="_blank" rel="noopener noreferrer" aria-label="Volver al alojamiento" data-alojamiento-hoy-como-llegar data-alojamiento-hoy-volver className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl px-4 py-2 no-underline" style={BOTON_ORO}>
          <span className="flex items-center gap-2 text-[15px] font-bold">
            <Icono nombre="cama" size={18} grosor={2} />
            Volver al alojamiento
          </span>
          {sub && <span data-alojamiento-hoy-sub className="max-w-full truncate text-[12px] font-medium opacity-80">{sub}</span>}
        </a>
      </div>
    )
  }
  if (tieneAloj || (direccion && enlace)) {
    return (
      <div data-alojamiento-hoy="fila" className="flex flex-none items-center gap-3 rounded-[22px] p-3.5" style={caja}>
        {cama}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#6F4E37' }}>VOLVER AL ALOJAMIENTO</span>
          <span className="truncate text-[16px] font-bold">{viaje.nombre ?? direccion}</span>
          {minutos != null && <span className="text-[12.5px]" style={{ color: 'rgba(28,34,48,.55)' }}>{minutos} min {enCoche ? 'en coche' : 'a pie'}</span>}
        </span>
        {enlace && <a href={enlace} target="_blank" rel="noopener noreferrer" aria-label="Cómo llegar a tu alojamiento" data-alojamiento-hoy-como-llegar className="flex h-11 flex-none items-center gap-1.5 rounded-2xl px-3.5 text-[13px] font-bold no-underline" style={BOTON_ORO}>
          <Icono nombre="comoIr" size={15} grosor={1.9} />
          Cómo llegar
        </a>}
      </div>
    )
  }
  return (
    <RecuadroDePuntos data-alojamiento-hoy="sin-direccion" className="items-center gap-3">
      {cama}
      <span className="min-w-0 flex-1 text-[13.5px] font-medium leading-[1.3]">Pon tu alojamiento para volver con un toque</span>
      <button type="button" onClick={() => { setMode('bookings'); useReservasFocusStore.getState().pedir('aloj') }} data-alojamiento-hoy-anadir className="flex h-11 flex-none items-center gap-1.5 rounded-2xl px-3.5 text-[13px] font-bold" style={BOTON_CLARO}>
        <Icono nombre="anadir" size={13} grosor={2.4} />
        Añadir
      </button>
    </RecuadroDePuntos>
  )
}
