import type { Persona } from '../../../store/useViajeCompartido'
import { inicialDe } from '../../../store/useViajeCompartido'
import { tonoDePersona } from '../../../lib/ninos'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

/** (V132c §1, dibujo E5) Un adulto del viaje que no sale en el papel: «ALI no sale en la reserva. ¿Va a esta visita?». Cerrar sin contestar es como [Sí]: no le quita nada. Sin consultas. */
export function HojaNoSaleEnLaReserva({ persona, nombre, onNo, onSi, pregunta = '¿Va a esta visita?', sinCerrar = false }: { persona: Persona | null; nombre: string; onNo: () => void; onSi: () => void; pregunta?: string; /** (V132e §3) Hay que contestar: sin X, sin cerrar tocando fuera. */ sinCerrar?: boolean }) {
  const tono = tonoDePersona(persona ?? { id: nombre })
  return (
    <HojaAbajo titleId="hoja-no-sale" onClose={onSi} capa={123} sinCerrar={sinCerrar}>
      <div data-hoja-no-sale>
        <Avatar foto={persona?.foto ?? null} inicial={(persona ? inicialDe(persona) : nombre.charAt(0)) || '·'} tam={44} encuadre={persona?.encuadre ?? null} fondo={tono.fondo} color={tono.texto} />
        <h2 id="hoja-no-sale" data-titulo-de-hoja="1" className="mt-3 max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          {nombre} no sale en la reserva
        </h2>
        <p className="mt-2 text-[14.5px] text-text/70">{pregunta}</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" data-no-sale-no onClick={onNo} className="min-h-[54px] rounded-[16px] px-3 text-[14.5px] font-bold" style={BOTON_CLARO}>
            No
          </button>
          <button type="button" data-no-sale-si onClick={onSi} className="min-h-[54px] rounded-[16px] border-none px-3 text-[14.5px] font-bold" style={BOTON_ORO}>
            Sí
          </button>
        </div>
      </div>
    </HojaAbajo>
  )
}
