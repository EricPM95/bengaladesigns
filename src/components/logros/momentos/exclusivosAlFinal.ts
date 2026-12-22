import { useRouteStore } from '../../../store/useRouteStore'
import { pagoActivo } from '../../../lib/pago'
import { puedenSalir, hayExclusivosApartados, type MotivoDeExclusivos } from '../../../lib/exclusivosDelViaje'
import { useMomentosUI } from './useMomentosUI'

/**
 * (V113k) CUÁNDO SALEN LOS EXCLUSIVOS: lo decide `puedenSalir` (lib/exclusivosDelViaje.ts); aquí solo se PIDE su turno en la fila de los momentos (`useMomentosUI.pedirExclusivos`, que va antes del resumen del día y del resumen del viaje).
 * Todo vive en el móvil: sin consultas a Supabase.
 *   · `alFinalDelDia`: al salir el resumen del día (también si ese día no se ganó nada: es la hora a la que saldría). Solo con pase y si ese día se ha usado HOY con pase.
 *   · `alComprarElPase`: unos segundos después de volver a la app con el pase comprado, si ya se había usado HOY en ese viaje.
 *   · `trasReclamar`: después del viaje, justo después de ver lo reclamado con fotos.
 *   · `alCerrarElViaje`: al cerrar el viaje, antes del resumen del viaje (si se usó HOY con pase ya habrían salido).
 */
export const SEGUNDOS_TRAS_COMPRAR = 4

const abiertoAhora = (): string | null => useRouteStore.getState().route?.id ?? null

function pedir(viaje: string | null | undefined, motivo: MotivoDeExclusivos): boolean {
  if (!viaje || !puedenSalir(viaje, motivo, pagoActivo())) return false
  useMomentosUI.getState().pedirExclusivos(viaje, motivo)
  return true
}

export const alFinalDelDia = (): boolean => pedir(abiertoAhora(), 'fin_del_dia')
export const alComprarElPase = (viaje: string | null | undefined): boolean => pedir(viaje, 'compra')
export const trasReclamar = (): boolean => pedir(abiertoAhora(), 'reclamo')
export const alCerrarElViaje = (...ids: (string | null | undefined)[]): boolean => {
  for (const id of [...ids, abiertoAhora()]) if (id && hayExclusivosApartados(id) && pedir(id, 'cierre')) return true
  return false
}
