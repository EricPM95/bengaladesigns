import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'

/**
 * La hoja que sube desde abajo de RESERVAS (Tanda 6s): con su tirador y su cruz, igual que la hoja de la hora de las entradas. En el ordenador, centrada.
 * `titleId` es el id del título que lleva (para los lectores de pantalla); `onClose` también al pulsar fuera o Escape.
 */
export function HojaAbajo({ titleId, onClose, children, ancha = false, capa = 90, pie, junto, sinCerrar = false }: { /** (V132e) Hay que contestar: ni X, ni tocar fuera, ni Escape. */ sinCerrar?: boolean; /** (V126a §2) Lo que va a la izquierda de la X (subir la reserva). */ junto?: ReactNode; titleId: string; onClose: () => void; children: ReactNode; ancha?: boolean; capa?: number; /** (Tanda 10N9) Lo que va fijo abajo, pegado al pie de la hoja (el botón de guardar), fuera del scroll. */ pie?: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !sinCerrar) onClose()
    }
    window.addEventListener('keydown', onKey)
    // (V132a §3) Un papel que va a otro bloque cierra la hoja desde la que se subió.
    window.addEventListener('jutrip:cerrar-hoja', onClose)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('jutrip:cerrar-hoja', onClose)
    }
  }, [onClose, sinCerrar])
  return createPortal(
    <div className="fixed inset-0 flex items-end justify-center md:items-center" style={{ zIndex: capa }} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={sinCerrar ? undefined : onClose} />
      <div className={`hoja-marmol trazo-notice-panel relative flex max-h-[92dvh] w-full flex-col rounded-t-[32px] bg-bg-card shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:rounded-[28px] ${ancha ? 'md:w-[560px]' : 'md:w-[440px]'}`}>
        <div className="flex shrink-0 justify-center pt-2.5" aria-hidden="true">
          <span className="h-1 w-[42px] rounded-full bg-text/20" />
        </div>
        {junto && <div className="absolute z-10 empty:hidden" style={{ right: 60, top: 16 }} data-junto-a-la-x>{junto}</div>}
        {!sinCerrar && <CruzDeHoja onCerrar={onClose} estilo={{ right: 12, top: 12 }} />}
        <div className={`min-h-0 flex-1 overflow-y-auto px-6 pt-4 ${pie ? "pb-3" : "pb-[max(1.25rem,env(safe-area-inset-bottom))]"}`}>{junto && <div data-linea-del-papel />}{children}</div>
        {pie && <div className="shrink-0 px-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2" data-pie-de-hoja>{pie}</div>}
      </div>
    </div>,
    document.body,
  )
}

/** La etiqueta pequeña de arriba de una hoja (mono, mayúsculas). */
export const ojoStyle = { font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' as const }
