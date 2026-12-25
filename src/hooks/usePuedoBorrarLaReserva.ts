import { useViajeCompartido } from '../store/useViajeCompartido'
import { usePermisosDelViaje } from './usePermisosDelViaje'

/**
 * (V122; regla de la V119b) QUIEN NO ADMINISTRA SOLO QUITA LO SUYO. Borrar para todos una reserva compartida (el hotel, un coche) es de quien administra o de quien la puso (`puestoPor`);
 * los demás, también con «Puede editar», solo se quitan a sí mismos.
 */
export function usePuedoBorrarLaReserva(): (puestoPor: string | null | undefined) => boolean {
  const { esAdmin } = usePermisosDelViaje()
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  return (puestoPor) => esAdmin || (Boolean(puestoPor) && puestoPor === yoId)
}
