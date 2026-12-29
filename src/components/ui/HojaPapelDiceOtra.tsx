import { createPortal } from 'react-dom'
import { usePapelDiceOtra } from '../../lib/papelDiceOtra'
import { BOTON_CLARO, BOTON_ORO } from './botonesOro'
import { FONDO_DE_HOJA } from './fondoDeHoja'
import { tituloDeHoja } from './tituloDeHoja'

/**
 * (V131b §2, Design «Tu papel dice otra cosa») La hoja que obliga a decidir: mármol, sin tirador, sin X y sin cerrarse tocando fuera. Solo sus dos botones.
 */
export function HojaPapelDiceOtra() {
  const p = usePapelDiceOtra((s) => s.pregunta)
  if (!p) return null
  return createPortal(
    <div className="fixed inset-0 flex items-end justify-center md:items-center" style={{ zIndex: 340 }} role="dialog" aria-modal="true" aria-label={p.titulo} data-papel-dice-otra>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} />
      <div className="hoja-marmol trazo-notice-panel relative flex w-full flex-col rounded-t-[32px] bg-bg-card px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 md:max-w-[440px] md:rounded-[32px]">
        <h2 data-titulo-de-hoja="1" className="titulo-de-hoja m-0 text-text" style={tituloDeHoja(27)}>
          {p.titulo}
        </h2>
        {p.texto && (
          <p className="mb-0 mt-2.5 text-[15px] leading-[1.45] text-text/75" data-papel-dice-texto>
            {p.texto}
          </p>
        )}
        {p.lineas.length > 0 && (
          <div className="mt-3.5 flex flex-col rounded-[18px] bg-white px-4" style={{ boxShadow: '0 4px 14px -8px rgba(28,34,48,.3)' }}>
            {p.lineas.map((l, i) => (
              <div key={`${l.nombre}-${i}`} data-papel-dice-linea className="flex items-baseline justify-between gap-3 py-2.5" style={i ? { borderTop: '1px solid rgba(181,138,46,.18)' } : undefined}>
                <span className="text-[13.5px] text-text/60">{l.nombre}</span>
                <span className="text-right text-[14.5px] text-text">
                  <s className="text-text/45">{l.antes}</s> → <b>{l.despues}</b>
                </span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => p.responder(false)} data-papel-dice-no className="min-h-[52px] rounded-[16px] px-2 text-[14.5px] font-bold leading-tight" style={BOTON_CLARO}>
            {p.no}
          </button>
          <button type="button" onClick={() => p.responder(true)} data-papel-dice-si className="min-h-[52px] rounded-[16px] border-none px-2 text-[14.5px] font-bold leading-tight" style={BOTON_ORO}>
            {p.si}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
