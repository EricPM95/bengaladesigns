import type { ReactNode } from 'react'
import { useAvisoDeFallo } from '../../lib/avisoDeFallo'
import { AvisoArriba } from './AvisoArriba'

/** (V99) El aviso de arriba cuando algo que ya se veía cambiado no se ha podido guardar. */
export function AvisoDeFalloAlGuardar(): ReactNode {
  const texto = useAvisoDeFallo((s) => s.texto)
  const quitar = useAvisoDeFallo((s) => s.quitar)
  if (!texto) return null
  return (
    <AvisoArriba z={9500} datos={{ 'data-aviso-fallo-al-guardar': '' }} onIrse={quitar}>
      {texto}
    </AvisoArriba>
  )
}
