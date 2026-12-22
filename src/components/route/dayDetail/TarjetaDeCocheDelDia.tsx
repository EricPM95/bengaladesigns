import { useState } from 'react'
import type { EventoDeCoche } from '../../../lib/cochesDelViaje'
import { textoDeEventoDeCoche } from '../../../lib/cochesDelViaje'
import { Icono } from '../../ui/Icono'
import { LapizDeReserva } from '../reservas/BotonesDeReserva'
import { FranjaCoincideEnDias } from '../reservas/CoincideConTuVisita'
import type { Coincidencia } from '../../../lib/reservasQueCoinciden'
import { TARJETA_PARADA } from '../hoy/v2/ParadaHoy'
import { FilaQueDespliega, LINEA_PUNTOS } from '../reservas/BilleteMarmol'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { useRouteStore } from '../../../store/useRouteStore'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'

/**
 * (V106c, punto 2) DÍAS, el día de recogida y el de devolución de un coche de alquiler en un destino SIN coche (Roma): «Recoges el coche · aeropuerto · 10:00» / «Devuelves el coche · aeropuerto · antes de las 17:00», a su hora.
 * Es la misma tarjeta pequeña de una reserva suelta (`TarjetaDeReservaExtraHoy` sin foto: insignia oscura y título en serif), sin cajas ni QR (la reserva y su documento viven en RESERVAS). La ruta no cambia: el viaje NO pasa a ir en coche.
 */
export function TarjetaDeCocheDelDia({ evento, onEditar, coincidencias }: { evento: EventoDeCoche; /** (V108e) El lápiz de RESERVAS: abre la misma hoja de editar el coche. */ onEditar?: () => void; /** (V108e) Con qué otra reserva ya hecha coincide su hora. */ coincidencias?: Coincidencia[] }) {
  // (V113n) La misma fila fina «Datos de tu reserva» que el resto de reservas sueltas, siempre cerrada al pintarse. La reserva del coche (y su documento) vive en RESERVAS › Coche: abierta, [Ver tu reserva] lleva allí.
  const [abierta, setAbierta] = useState(false)
  return (
    <div data-coche-evento={evento.tipo} data-coche-evento-id={evento.id} data-tarjeta="clara" className="flex-none overflow-hidden rounded-[28px]" style={{ ...TARJETA_PARADA, border: '1.5px solid rgba(181,138,46,.7)', boxShadow: '0 14px 24px -18px rgba(110,80,24,.6)' }}>
      <div className="flex items-center gap-2.5 px-3.5 py-3.5">
        <span data-hoy-insignia className="flex h-7 flex-none items-center gap-1.5 rounded-full px-[11px]" style={{ background: '#1C2230', color: '#F3D88F', font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.12em' }}>
          <Icono nombre="coche" size={12} />
          COCHE
        </span>
        <span data-coche-evento-titulo className="min-w-0 flex-1 [overflow-wrap:anywhere]" style={{ font: "400 22px/1.12 'Instrument Serif',serif" }}>
          {textoDeEventoDeCoche(evento)}
        </span>
        {onEditar && <span className="-my-2 -mr-2.5 flex flex-none items-center"><LapizDeReserva onClick={onEditar} etiqueta="Cambiar la reserva del coche" datos="dias-coche" /></span>}
      </div>
      {coincidencias && coincidencias.length > 0 && (
        <div className="px-3.5 pb-3.5">
          <FranjaCoincideEnDias coincidencias={coincidencias} />
        </div>
      )}
      <div data-datos-de-tu-reserva="dias-coche" data-datos-estado={abierta ? 'abierta' : 'cerrada'} className="pb-1.5">
        <div aria-hidden="true" className="mx-3.5 mb-0.5" style={{ borderTop: LINEA_PUNTOS }} />
        <FilaQueDespliega abierta={abierta} onToggle={() => setAbierta((a) => !a)} datos="dias-coche" atributos={{ 'aria-label': abierta ? 'Cerrar los datos de tu reserva' : 'Abrir los datos de tu reserva' }}>
          <span style={{ font: "500 15px 'Geist'", color: '#6F6A60' }}>Datos de tu reserva</span>
        </FilaQueDespliega>
        {abierta && (
          <div data-datos-abiertos="dias-coche" className="px-3.5 pb-2 pt-1">
            <button
              type="button"
              data-coche-ver-reserva
              onClick={() => {
                useRouteStore.getState().setMode('bookings')
                useReservasFocusStore.getState().pedir('coche')
              }}
              className="flex h-[46px] w-full items-center justify-center rounded-[15px] text-[13.5px] font-bold"
              style={BOTON_CLARO}
            >
              Ver tu reserva
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
