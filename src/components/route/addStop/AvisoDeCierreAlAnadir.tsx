import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AvisoArriba } from '../../ui/AvisoArriba'
import { Icono } from '../../ui/Icono'
import { quitarAvisoDeCierre, useAvisoDeCierre } from '../../../lib/avisoDeCierre'

/**
 * (V63 §12; V103k) El aviso de arriba cuando se pone una parada en un día en que cierra: con su icono, solo informa (la parada ya está puesta) y se va a los 3 s. Pieza común de la app: `AvisoArriba`.
 * Se monta UNA vez (App.tsx); quien pone la parada llama a `avisarSiCierra`.
 */
export function AvisoDeCierreAlAnadir() {
  const texto = useAvisoDeCierre((s) => s.texto)
  useEffect(() => {
    if (!texto) return
    const t = window.setTimeout(quitarAvisoDeCierre, 3000)
    return () => window.clearTimeout(t)
  }, [texto])
  if (!texto) return null
  return createPortal(
    <AvisoArriba z={9400} datos={{ 'data-aviso-cierre-al-anadir': '' }} onIrse={quitarAvisoDeCierre}>
      <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDF1DC] text-[#B4570F]">
        <Icono nombre="reloj" size={16} />
      </span>
      <span className="min-w-0 flex-1">{texto}</span>
    </AvisoArriba>,
    document.body,
  )
}
