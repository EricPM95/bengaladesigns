import { createPortal } from 'react-dom'
import { Icono } from '../../ui/Icono'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'

/**
 * «Ya has visto lo mejor de Roma» (Tanda 6g): la hoja del día 7 en adelante y de los destinos sin días escritos. Sube desde abajo con su
 * tirador y su cruz. «Elegir mis sitios» abre EXPLORAR en modo elegir varios (lo cablea quien la use).
 */
export function ExtraDaySheet({ destination, onChoose, onClose }: { destination: string; onChoose: () => void; onClose: () => void }) {
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-labelledby="extra-day-heading">
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={onClose} />
      <div className="hoja-marmol trazo-notice-panel relative flex max-h-[88dvh] w-full flex-col rounded-t-[32px] bg-bg-card shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:w-[440px] md:rounded-[28px]">
        <div className="flex shrink-0 justify-center pt-2.5" aria-hidden="true">
          <span className="h-1 w-[42px] rounded-full bg-text/20" />
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full text-text-soft hover:bg-bg-hover">
          <Icono nombre="cerrar" className="h-5 w-5" />
        </button>
        <div className="overflow-y-auto px-6 pt-5">
          <h2 data-titulo-de-hoja="1" id="extra-day-heading" className="max-w-[calc(100%-2.5rem)] titulo-de-hoja text-[28px] leading-[1.1] text-text">
            Ya has visto lo mejor de {destination}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-text-soft">
            A partir de aquí, el viaje lo eliges tú: monta cada día a tu gusto.
          </p>
        </div>
        <div className="px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6">
          <button type="button" onClick={onChoose} className="h-12 w-full rounded-full btn-champan text-[15px] font-medium transition-transform active:scale-[.98]">
            Elegir mis sitios
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
