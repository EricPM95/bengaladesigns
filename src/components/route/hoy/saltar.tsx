import { cierraEseDia } from '../../../lib/cierreAlAnadir'
import type { Stop } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { Icono } from '../../ui/Icono'
import { HojaV2 } from './v2/HojasV2'
import { Titulo } from './v2/CambiarPlan'
import { ListaDeDias } from '../dayDetail/ListaDeDias'
import { botonOro, clasesBotonBorde } from './piezas'

/**
 * «No me da tiempo» en HOY (Tanda 6z5, solo de pago, durante el viaje): las tres piezas que lo rodean. El botón vive en la tarjeta oscura de
 * «Siguiente parada» (HoyDurante); aquí están el aviso de una parada con la entrada reservada, el aviso «Saltada» con [Deshacer] y
 * [Pasarla a otro día] y la hoja con los días. La app no propone otra parada ni calcula nada: decide el viajero.
 */

/** El botón de la tarjeta oscura, con el aspecto de [✓ Visto] pero de ancho entero (debajo de los otros dos, para que quepa a 375 px). */
export function BotonNoMeDaTiempo({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex h-11 w-full items-center justify-center gap-[7px] rounded-full text-[14px] font-semibold ${clasesBotonBorde()}`}>
      <Icono nombre="reloj" size={15} grosor={1.8} />
      No me da tiempo
    </button>
  )
}

/** Dentro de la tarjeta oscura, en lugar de los botones: la parada tiene la entrada reservada, así que antes de saltarla se pregunta. */
export function AvisoEntradaReservada({ hora, onSaltarIgual, onCancelar }: { hora: string; onSaltarIgual: () => void; onCancelar: () => void }) {
  return (
    <div className="flex flex-col gap-2.5 px-2 pt-0.5" role="alert">
      <span className={`text-[14px] font-medium leading-[1.35] text-[#1C2230]`}>Tienes la entrada reservada a las {hora}</span>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancelar} className={`flex h-12 items-center justify-center rounded-full text-[14px] font-semibold `} style={botonOro()}>
          Cancelar
        </button>
        <button type="button" onClick={onSaltarIgual} className={`flex h-12 items-center justify-center rounded-full text-[14px] font-semibold ${clasesBotonBorde()}`}>
          Saltar igual
        </button>
      </div>
    </div>
  )
}

/** El aviso corto de debajo de la tarjeta oscura: «Saltada» con [Deshacer] y [Pasarla a otro día] (esta última no sale en lo reservado: la entrada fija el día). */
export function AvisoSaltada({ nombre, onDeshacer, onOtroDia }: { nombre: string; onDeshacer: () => void; onOtroDia: (() => void) | null }) {
  return (
    <div className="flex flex-none flex-col gap-2 rounded-2xl bg-white px-3.5 py-2.5" style={{ border: '1px solid rgba(28,34,48,.08)' }} role="status">
      <span className="min-w-0 truncate text-[13px] text-text/70">
        <span className="font-semibold text-text">Saltada</span> · {nombre}
      </span>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onDeshacer} className="zona-toque flex h-10 items-center gap-1.5 rounded-full border border-text/15 px-3.5 text-[13px] font-semibold text-text">
          <Icono nombre="recuperar" size={15} grosor={1.8} />
          Deshacer
        </button>
        {onOtroDia && (
          <button type="button" onClick={onOtroDia} className="zona-toque flex h-10 items-center gap-1.5 rounded-full border border-text/15 px-3.5 text-[13px] font-semibold text-text">
            <Icono nombre="adelante" size={15} grosor={1.8} />
            Pasarla a otro día
          </button>
        )}
      </div>
    </div>
  )
}

/** La hoja con los días a los que pasar la parada: la misma lista que «Mover a otro día» del menú de cada parada en DÍAS (ListaDeDias). */
export function HojaPasarAOtroDia({ dias, ahora, parada, onElegir, onCerrar }: { dias: { id: string; dayNumber: number; city: string }[]; ahora?: number; /** (V103k) La parada que se pasa: los días en que cierra lo dicen («Cerrado ese día») y se pueden elegir igual. */ parada?: Stop | null; onElegir: (dayId: string) => void; onCerrar: () => void }) {
  const route = useRouteStore((state) => state.route)
  const cerrados = new Set(route && parada ? dias.filter((d) => cierraEseDia(route, d.dayNumber, parada)).map((d) => d.id) : [])
  return (
    // (Noche 24-25 nov) La MISMA hoja que «Cambiar plan › Pasar a otro día»: HojaV2 + título con su X + la lista de días.
    <HojaV2 onCerrar={onCerrar} etiqueta="Pasar a otro día" fondo="#FBF3E2">
      <div data-hoja-pasar-a-otro-dia className="flex flex-col gap-2">
        <Titulo texto="Pasar a otro día" onCerrar={onCerrar} />
        <ListaDeDias dias={dias} ahora={ahora} onElegir={onElegir} cerrados={cerrados} />
      </div>
    </HojaV2>
  )
}
