import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

/** (V123e §3 y §4) «Este billete no parece de tu viaje» y sus hermanas: el título, en gris lo leído y lo tuyo, y dos botones lado a lado. No hay «guardarlo igualmente». */
export function HojaPapelNoCuadra({ titulo, gris, principal, secundario, onClose, datos }: { titulo: string; gris?: string | null; principal: { texto: string; onClick: () => void }; secundario?: { texto: string; onClick: () => void }; onClose: () => void; datos: string }) {
  const boton = 'min-h-[54px] min-w-0 rounded-[18px] px-2 text-[14.5px] font-bold leading-[1.2]'
  return (
    <HojaAbajo titleId="hoja-papel-no-cuadra" onClose={onClose} capa={126}>
      <div data-hoja-papel-no-cuadra={datos} className="flex flex-col gap-3">
        <h2 id="hoja-papel-no-cuadra" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.1] text-text">
          {titulo}
        </h2>
        {gris && <p className="m-0 text-[14.5px] leading-[1.45] text-text/60" data-papel-leido>{gris}</p>}
        <div className={`mt-1 grid gap-2.5 ${secundario ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button type="button" data-papel-principal onClick={principal.onClick} className={`${boton} border-none`} style={BOTON_ORO}>
            {principal.texto}
          </button>
          {secundario && (
            <button type="button" data-papel-secundario onClick={secundario.onClick} className={boton} style={BOTON_CLARO}>
              {secundario.texto}
            </button>
          )}
        </div>
      </div>
    </HojaAbajo>
  )
}
