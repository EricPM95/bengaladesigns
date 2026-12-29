import { useEffect, type ReactNode } from 'react'
import { useAvisoDeLaReserva } from '../../lib/avisoDeLaReserva'
import { GRIS_RESERVA_ANADIDA, TITULO_RESERVA_ANADIDA } from '../../lib/reservaDelVuelo'
import { AvisoArriba } from './AvisoArriba'

/** (V126b §1) «Ya hemos añadido los datos de tu reserva»: el aviso claro de arriba, 5 s, sin [Deshacer]. */
export function AvisoDeLaReserva(): ReactNode {
  const en = useAvisoDeLaReserva((s) => s.en)
  const quitar = useAvisoDeLaReserva((s) => s.quitar)
  const completo = useAvisoDeLaReserva((s) => s.completo)
  useEffect(() => {
    if (!en) return
    const t = window.setTimeout(quitar, 5000)
    return () => window.clearTimeout(t)
  }, [en, quitar])
  if (!en) return null
  return (
    <AvisoArriba z={9500} datos={{ 'data-aviso-reserva-leida': '' }} onIrse={quitar}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span style={{ fontWeight: 700 }}>{TITULO_RESERVA_ANADIDA}</span>
        {!completo && <span className="text-text/60">{GRIS_RESERVA_ANADIDA}</span>}
      </span>
    </AvisoArriba>
  )
}
