import { BOTON_CLARO } from '../../ui/botonesOro'
import { D_QR } from './BotonesDeReserva'

/** (V127a §2, Design «El botón dice lo que falta») El botón de abajo de la tarjeta del vuelo: gratis, sin candado, directo a elegir el archivo. */
export function BotonTarjetas({ texto, nota, onClick, datos }: { texto: string; /** (V129a §1) La línea gris de debajo. */ nota?: string; onClick: () => void; datos: string }) {
  return (
    <div className="flex flex-col gap-1.5">
    <button type="button" onClick={onClick} data-billete-anadir={datos} data-anadir-doc={datos} data-boton-tarjetas className="flex min-h-[50px] w-full items-center justify-between gap-2 rounded-[15px] py-1.5 pl-4 pr-2 text-left text-[14.5px] font-bold" style={BOTON_CLARO}>
      <span className="flex min-w-0 items-center gap-2.5">
        <svg className="flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        <span className="min-w-0 leading-[1.2]">{texto}</span>
      </span>
      <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ background: '#ECE8DE', border: '1.5px solid rgba(107,102,90,.4)', color: '#6B665A' }}>
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={D_QR} /></svg>
      </span>
    </button>
      {nota && (
        <span data-subir-de-golpe className="text-center text-[12.5px] leading-[1.4] text-text/55">
          {nota}
        </span>
      )}
    </div>
  )
}
