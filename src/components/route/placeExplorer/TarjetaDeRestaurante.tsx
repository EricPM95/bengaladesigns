import type { DestinationPlace } from '../../../lib/destinationPlacesApi'
import { abrirComoLlegar } from '../../../lib/mapsLinks'
import { Icono } from '../../ui/Icono'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { MeGusta } from '../../ui/MeGusta'

/**
 * (V130p §1, Design «Restaurantes sin ficha») UN RESTAURANTE EN LA LISTA: el icono de los cubiertos (naranja; en la lista de una cena, azul noche), el nombre entero, el corazón, cómo llegar y el botón.
 * Sin ficha (tocar la tarjeta no abre nada), sin foto y sin línea gris. «Cerrado este día» solo cuando toca: la app avisa, nunca prohíbe.
 */
export function TarjetaDeRestaurante({ place, destino, cena, enCoche, etiqueta, cerrado, marcada, estrecha = false, onBoton }: {
  place: DestinationPlace
  destino: string
  /** La lista es para la cena. */
  cena: boolean
  enCoche: boolean
  etiqueta: 'Añadir' | 'Elegir'
  cerrado: string | null
  /** Tocado en el mapa: se resalta. */
  marcada: boolean
  /** (V120h) La última de la lista, que quedaría debajo de la pestaña: más estrecha, como las demás tarjetas. */
  estrecha?: boolean
  onBoton: (() => void) | undefined
}) {
  return (
    <div
      data-restaurante={place.name}
      className="flex shrink-0 gap-3 rounded-[18px] bg-white p-3"
      style={{ border: `1px solid ${marcada ? '#B58A2E' : 'rgba(28,34,48,.08)'}`, boxShadow: '0 1px 2px rgba(28,34,48,.05),0 10px 24px -18px rgba(28,34,48,.35)', ...(estrecha ? { marginRight: 46 } : null) }}
      data-explorar-estrecha={estrecha ? '1' : undefined}
    >
      <span aria-hidden="true" data-restaurante-icono={cena ? 'cena' : 'comida'} className="flex h-[52px] w-[52px] shrink-0 items-center justify-center self-center rounded-[15px]" style={{ background: cena ? 'var(--azul-noche-degradado)' : 'linear-gradient(160deg,#EBA46C,#C86C3B)', color: cena ? 'var(--oro-sobre-noche)' : '#FFF8F0' }}>
        <Icono nombre="comida" size={22} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
        <span data-restaurante-nombre className="font-display text-text [overflow-wrap:anywhere]" style={{ fontSize: 19, lineHeight: 1.12 }}>
          {place.name}
        </span>
        {cerrado && <span className="text-caption font-semibold text-text-muted">{cerrado}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end justify-between gap-1">
        <MeGusta destino={destino} nombre={place.name} variante="tarjeta" className="zona-toque h-[28px] min-w-[28px] px-1" />
        <span className="flex items-center gap-2">
          <button type="button" data-restaurante-ir aria-label={`Cómo llegar: ${place.name}`} title="Cómo llegar" onClick={() => abrirComoLlegar(`${place.coordinates.lat},${place.coordinates.lng}`, enCoche)} className="zona-toque flex h-[38px] w-[38px] items-center justify-center rounded-full" style={BOTON_CLARO}>
            <Icono nombre="comoIr" size={16} />
          </button>
          {onBoton && (
            <button type="button" data-restaurante-boton onClick={onBoton} className="zona-toque h-[38px] rounded-[12px] px-3.5 text-[13px] font-bold" style={BOTON_CLARO}>
              {etiqueta}
            </button>
          )}
        </span>
      </span>
    </div>
  )
}
