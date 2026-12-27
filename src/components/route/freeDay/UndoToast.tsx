import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { usePropuestaStore } from '../../../store/usePropuestaStore'
import { AvisoSobreLaBarra, PLAZO_DESHACER_MS } from '../../ui/AvisoSobreLaBarra'
import { AvisoArriba } from '../../ui/AvisoArriba'
import { mensajeDePropuesta } from '../../../lib/propuesta'
import { AVISO_DIA_ORDENADO } from '../../../lib/avisoDiaOrdenado'

/** (V106d) Todas las barras de «Deshacer» duran 4 s (antes 6 s); la línea dorada cuenta los mismos 4 s. «Viaje eliminado» se queda en 8 s (SEGUNDOS_PARA_DESHACER). */
const TOAST_MS = PLAZO_DESHACER_MS
/** Sin «Deshacer» (una confirmación sola, «Añadido al Día 3 ✓»): se va antes. */
const CONFIRM_MS = 3000

/** El aviso corto de abajo ("Añadido al Día 3 · Compras"), con "Deshacer". Se va solo a los pocos segundos. */
export function UndoToast() {
  const toast = useAddFlowStore((state) => state.toast)
  const dismiss = useAddFlowStore((state) => state.dismissToast)
  const undo = useAddFlowStore((state) => state.undo)
  // Tanda 10N: quien solo recomienda no cambia SU ruta, cambia su propuesta, y el aviso lo dice.
  const enPropuesta = usePropuestaStore((state) => state.activa)

  const plazoTotal = toast?.plazoMs ?? (toast?.previous ? TOAST_MS : CONFIRM_MS)
  useEffect(() => {
    if (!toast) return
    // (V58 §4) El plazo cuenta desde que SALE el aviso (`toast.id` es la hora en que se creó), no desde que se monta este componente: antes, cada cambio de pestaña lo volvía a montar y el aviso empezaba otros
    // 6 segundos («Tu Coliseo, el domingo 18 · Deshacer» se quedaba tapando el menú). Así se va a los 4 s pase lo que pase.
    const plazo = toast.plazoMs ?? (toast.previous ? TOAST_MS : CONFIRM_MS)
    const desdeQueSalio = toast.id > 1e12 ? Date.now() - toast.id : 0
    const timer = window.setTimeout(dismiss, Math.max(0, plazo - Math.max(0, desdeQueSalio)))
    return () => window.clearTimeout(timer)
  }, [toast, dismiss])

  if (!toast) return null
  // (V125g §1) Lo que hace otra persona: solo texto, arriba, sin botones.
  if (toast.arriba)
    return createPortal(
      <AvisoArriba datos={{ 'data-aviso-de-otro': '1' }} onIrse={dismiss}>
        <span>{toast.message}</span>
      </AvisoArriba>,
      document.body,
    )
  return createPortal(
    <AvisoSobreLaBarra z={toast.z ?? 95} datos={toast.conDeshacer ? { 'data-aviso-con-deshacer': '1' } : undefined} linea={{ total: plazoTotal, transcurrido: toast.id > 1e12 ? Date.now() - toast.id : 0, clave: toast.id }}>
      <>
        {/* (10S7, R3) «Hemos reorganizado tu día»: el círculo dorado con el ✓ de Design. */}
        {toast.message.startsWith('Hemos reorganizado') && (
          <span aria-hidden="true" data-aviso-reorganizado="1" style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', background: '#B58A2E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg>
          </span>
        )}
        {toast.accion ? (
          <div className="min-w-0 flex-1" data-aviso-con-accion="1">
            <p className="line-clamp-2 text-[14px] font-semibold leading-snug">{toast.message}</p>
            <button type="button" data-aviso-accion="1" onClick={() => { const hacer = toast.accion!.hacer; dismiss(); hacer() }} className="zona-toque text-[13.5px] font-semibold text-accent-gold underline underline-offset-2">{toast.accion.texto}</button>
          </div>
        ) : toast.detalle ? (
          <div className="min-w-0 flex-1" data-aviso-dos-lineas="1">
            <p className="truncate text-[14px] font-semibold"><span data-aviso-propuesta={enPropuesta ? '1' : undefined}>{enPropuesta ? mensajeDePropuesta(toast.message) : toast.message}</span></p>
            <p className="truncate text-[12.5px]" style={{ color: 'rgba(251,243,226,.72)' }} data-aviso-detalle="1">{toast.detalle}</p>
          </div>
        ) : (
          <p className={`min-w-0 flex-1 text-[14px] font-medium ${toast.entero || toast.message.startsWith(AVISO_DIA_ORDENADO) ? 'line-clamp-3 leading-snug' : 'truncate'}`}><span data-aviso-propuesta={enPropuesta ? '1' : undefined}>{enPropuesta ? mensajeDePropuesta(toast.message) : toast.message}</span></p>
        )}
        {(toast.previous || toast.conDeshacer) && (
          <button type="button" onClick={undo} className="shrink-0 text-[14px] font-semibold text-accent-gold">
            Deshacer
          </button>
        )}
      </>
    </AvisoSobreLaBarra>,
    document.body,
  )
}
