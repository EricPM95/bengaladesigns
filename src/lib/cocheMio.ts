/** (V124b §2) Las cuentas puras del coche de quien solo «recomienda»: una fila suya de `documentos_de_entrada` (tipo `coche`). Sin React ni red. */
import { precioGuardado } from './dinero'
import type { DatosDeUnBillete, DocumentoGuardado } from './entradasPorPersona'
import type { GeneralBooking } from './readiness'

export const nuevoRefDeCoche = (): string => `suyo-coche-${Date.now()}`

/** Sus coches (solo los suyos), con `id` = la referencia de la fila. */
export function cochesMios(docs: readonly DocumentoGuardado[], yoId: string | null): GeneralBooking[] {
  if (!yoId) return []
  return docs.flatMap((d) => (d.tipo === 'coche' && d.clave === yoId && d.datos?.cocheSuyo ? [{ ...d.datos.cocheSuyo, id: d.refId, puestoPor: yoId }] : [])).sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? ''))
}

/** Lo que se guarda en la fila: el coche y su dinero (lo pagó él y es para él). */
export function datosDeMiCoche(coche: GeneralBooking, ref: string, yoId: string): DatosDeUnBillete {
  const precio = precioGuardado(coche)
  return { cocheSuyo: { ...coche, id: ref, puestoPor: yoId }, precio, pagadoPor: precio ? [yoId] : null, para: [yoId] }
}
