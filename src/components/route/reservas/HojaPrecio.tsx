import { useState, type ReactNode } from 'react'
import { HojaAbajo, ojoStyle } from './HojaAbajo'
import { CampoPrecio } from '../../ui/CampoPrecio'
import { ESTILO_PREGUNTA } from '../../ui/PersonasCuadradas'
import { usePrecioEditable } from '../../../lib/useMoneda'
import { formatoImporte, type Importe } from '../../../lib/dinero'
import { ConHojaDeEliminar } from './BotonesDeReserva'

/**
 * La hoja pequeña de «Precio» (Tanda 6z2) para lo que ya está añadido y solo falta ponerle su precio o cambiárselo: el seguro, la eSIM, el coche de alquiler, un billete…
 * Total de todas las personas, en la moneda del viajero (o la que se elija). Sin precio escrito, [Guardar] lo deja vacío: nunca lo rellena la app.
 * Tanda 6y4: con `conDonde`, un campo opcional «¿Dónde lo has comprado?» (texto libre que escribe el viajero; nosotros nunca ponemos un nombre) y, con `sinPrecio`, la hoja es solo ese campo (la tarjeta sin comisiones no lleva precio).
 */
export function HojaPrecio({
  titulo,
  eyebrow = 'Precio',
  cta = 'Guardar',
  inicial,
  onGuardar,
  onQuitar,
  queEliminar,
  onClose,
  conDonde = false,
  sinPrecio = false,
  dondeInicial = '',
  ayuda = 'Lo que pagaste en total, todas las personas.',
  etiqueta,
  bloqueada,
  arriba,
}: {
  /** (V124g §1) Lo que va arriba del todo, bajo el título (el interruptor «Mi cuenta»). */
  arriba?: ReactNode
  /** (V123a §4) Sin permiso: la misma ventanita, con el precio, quién va y quién lo pagó, y nada se toca. */
  bloqueada?: { quienes: string; pago: string }
  titulo: string
  eyebrow?: string
  cta?: string
  inicial: Importe | null
  onGuardar: (precio: Importe | null, donde: string) => void
  onQuitar?: () => void
  /** (V86) Lo que se borra, para la hoja de confirmar («tu seguro de viaje»). Sin él: «tu» + el título. */
  queEliminar?: string
  onClose: () => void
  conDonde?: boolean
  sinPrecio?: boolean
  dondeInicial?: string
  /** La frase de ayuda bajo «Precio» (por defecto, que es el total de todas las personas). */
  ayuda?: string
  /** (10S8) La pregunta sobre el campo (por defecto, «Precio»): «¿Cuánto ha costado en total?» en el vuelo. */
  etiqueta?: string
}) {
  const precio = usePrecioEditable(inicial)
  const [donde, setDonde] = useState(dondeInicial)
  return (
    <HojaAbajo titleId="hoja-precio" onClose={onClose} capa={100}>
      <p className="max-w-[calc(100%-2.5rem)] text-text/50" style={ojoStyle}>
        {eyebrow}
      </p>
      <h2 data-titulo-de-hoja="1" id="hoja-precio" className="mt-1.5 max-w-[calc(100%-3rem)] titulo-de-hoja text-[21px] leading-[1.05] text-text">
        {titulo}
      </h2>
      {arriba && <div className="mt-4">{arriba}</div>}
      {bloqueada && (
        <div className="mt-4 flex flex-col gap-2" data-precio-bloqueado>
          <span style={ESTILO_PREGUNTA}>{etiqueta ?? 'Precio'}</span>
          <div aria-disabled="true" data-precio-solo-mirar className="campo-marmol flex h-12 items-center rounded-[14px] px-3.5 text-[15px] text-text/55">
            {inicial ? formatoImporte(inicial) : 'Sin poner'}
          </div>
          {bloqueada.quienes && <span className="text-[13.5px] text-text/70" data-precio-quienes>{`Van: ${bloqueada.quienes}`}</span>}
          {bloqueada.pago && <span className="text-[13.5px] text-text/70" data-precio-pago>{`Lo pagó: ${bloqueada.pago}`}</span>}
          <span className="mt-1 text-[13px] text-text/50" data-sin-permiso>Necesitas permiso para editar</span>
        </div>
      )}
      {!sinPrecio && !bloqueada && (
        <div className="mt-4">
          <CampoPrecio estado={precio} ayuda={ayuda} etiqueta={etiqueta} />
        </div>
      )}
      {conDonde && !bloqueada && (
        <label className="mt-4 block">
          <span style={ESTILO_PREGUNTA}>¿Dónde lo has comprado?</span>
          <input
            value={donde}
            onChange={(event) => setDonde(event.target.value)}
            maxLength={60}
            aria-label="¿Dónde lo has comprado?"
            data-donde-comprado
            className="mt-1.5 h-12 w-full rounded-[14px] campo-marmol px-3.5 text-[15px] outline-none focus:border-text/50"
          />
        </label>
      )}
      {!bloqueada && <button
        type="button"
        onClick={() => {
          onGuardar(sinPrecio ? null : precio.importe, donde.trim())
          onClose()
        }}
        className="mt-4 h-[54px] w-full rounded-full btn-champan text-[15px] font-semibold transition-transform active:scale-[.98]"
      >
        {cta}
      </button>}
      {onQuitar && !bloqueada && (
        // (V86 §1) Borrar siempre pregunta: la hoja de confirmar de siempre.
        <ConHojaDeEliminar
          que={queEliminar ?? `tu ${/^[A-Z][a-z]/.test(titulo) ? titulo[0].toLowerCase() + titulo.slice(1) : titulo}`}
          datos="precio"
          onEliminar={() => {
            onQuitar()
            onClose()
          }}
        >
          {(abrir) => (
            <button type="button" onClick={abrir} data-eliminar-precio className="mt-2 h-11 w-full text-[13.5px] font-medium text-accent-red underline underline-offset-2">
              Eliminar
            </button>
          )}
        </ConHojaDeEliminar>
      )}
    </HojaAbajo>
  )
}
