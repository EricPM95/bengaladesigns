import type { LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'

/**
 * (V123e §3 y §4; V127a) «Este papel no es de tu viaje» y sus hermanas: el título, en gris lo que dice el papel y lo tuyo (con `lineas`, lo que no coincide en negrita) y un botón [Entendido] (o dos, si hay que elegir).
 * Sale en una ventana de abajo, por encima de la hoja que haya. No hay «guardarlo igualmente».
 */
export function HojaPapelNoCuadra({ titulo, gris, lineas, principal, secundario, onClose, datos }: { titulo: string; gris?: string | null; lineas?: readonly LineaDeNoCuadra[] | null; principal?: { texto: string; onClick: () => void }; secundario?: { texto: string; onClick: () => void }; onClose: () => void; datos: string }) {
  const boton = 'min-h-[54px] min-w-0 rounded-[18px] px-2 text-[14.5px] font-bold leading-[1.2]'
  const hacer = principal ?? { texto: 'Entendido', onClick: onClose }
  return (
    <HojaAbajo titleId="hoja-papel-no-cuadra" onClose={onClose} capa={126}>
      <div data-hoja-papel-no-cuadra={datos} className="flex flex-col gap-3">
        <h2 id="hoja-papel-no-cuadra" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.1] text-text">
          {titulo}
        </h2>
        {lineas ? (
          <div className="flex flex-col gap-1 text-[14.5px] leading-[1.45] text-text/60" data-papel-leido>
            {lineas.map((l) => (
              <p key={l.rotulo} className="m-0" data-papel-linea>
                {l.rotulo}:{' '}
                {l.partes.map((x, i) => (
                  <span key={i}>
                    {i > 0 && ' · '}
                    {x.mal ? <strong className="font-bold text-text" data-no-coincide>{x.texto}</strong> : x.texto}
                  </span>
                ))}
              </p>
            ))}
          </div>
        ) : (
          gris && <p className="m-0 text-[14.5px] leading-[1.45] text-text/60" data-papel-leido>{gris}</p>
        )}
        <div className={`mt-1 grid gap-2.5 ${secundario ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button type="button" data-papel-principal onClick={hacer.onClick} className={`${boton} border-none`} style={BOTON_ORO}>
            {hacer.texto}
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
