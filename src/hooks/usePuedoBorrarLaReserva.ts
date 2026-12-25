import { useViajeCompartido } from '../store/useViajeCompartido'
import { usePermisosDelViaje } from './usePermisosDelViaje'

/**
 * (V122; regla de la V119b) QUIEN NO ADMINISTRA SOLO QUITA LO SUYO. Borrar para todos una reserva compartida (el hotel, un coche) es de quien administra o de quien la puso (`puestoPor`);
 * los demás, también con «Puede editar», solo se quitan a sí mismos.
 */
export function usePuedoBorrarLaReserva(): (puestoPor: string | null | undefined) => boolean {
  const { esAdmin } = usePermisosDelViaje()
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  // (V123d §3) Si quien la puso ya no está en el viaje, pasa a quienes siguen en ella (la tarjeta solo la ven ellos y el administrador).
  const gente = useViajeCompartido((s) => s.gente)
  return (puestoPor) => esAdmin || (Boolean(puestoPor) && (puestoPor === yoId || (gente.length > 0 && !gente.some((p) => p.id === puestoPor))))
}
