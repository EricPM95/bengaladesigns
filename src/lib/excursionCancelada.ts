import { useCallback, useSyncExternalStore } from 'react'
import { useRouteStore } from '../store/useRouteStore'
import { nombreDe, useViajeCompartido } from '../store/useViajeCompartido'

/**
 * (V80, apartado 4; V86 §4) LA EXCURSIÓN CANCELADA, por viaje y día: «¿Se ha cancelado la excursión?» → HOY pasa a «Tu día libre en …». No se borra nada: la reserva sigue en RESERVAS.
 * (V86) Se guarda en la CUENTA: dentro del propio viaje (`route.excursionesCanceladas`, día → fecha; va en el `route` que ya se guarda, SIN migración y sin consulta nueva a Supabase), así la ve todo el grupo y otro móvil.
 * Lo que se canceló antes de la V86 (copia en el móvil, localStorage) se sigue leyendo hasta que se deshace.
 * Lo que se guarda es la FECHA en que se canceló (no un «sí»): si la excursión se cambia a otro día (`[Hacer La Graciosa otro día]`), esa fecha ya no es la del día de excursión y deja de estar cancelada sola;
 * si se deshace el cambio, vuelve a estarlo.
 */
const clave = (rutaId: string, diaId: string) => `jutrip:excursion-cancelada:${rutaId}:${diaId}`
const memoria = new Map<string, string>()
const oyentes = new Set<() => void>()

const leerLocal = (rutaId: string, diaId: string): string | null => {
  const k = clave(rutaId, diaId)
  try {
    const t = window.localStorage.getItem(k)
    if (t) return t
  } catch {
    /* sin almacenamiento: vale la memoria de esta sesión */
  }
  return memoria.get(k) ?? null
}

/** La fecha en que se canceló la excursión de ese día: la de la cuenta (el viaje) y, si no hay, la del móvil. */
export function leerExcursionCancelada(rutaId: string, diaId: string): string | null {
  const ruta = useRouteStore.getState().route
  const enLaCuenta = ruta && ruta.id === rutaId ? (ruta.excursionesCanceladas?.[diaId] ?? null) : null
  return enLaCuenta ?? leerLocal(rutaId, diaId)
}

/**
 * Apunta (con la fecha) o borra (null) que la excursión de ese día está cancelada. Se apunta SOLO en la cuenta (el viaje): una copia en el móvil se quedaría vieja si otra persona la deshace desde otro móvil.
 * Lo que se canceló antes de la V86 (copia del móvil) se sigue leyendo; al deshacer se borra también.
 */
export function ponerExcursionCancelada(rutaId: string, diaId: string, dateIso: string | null, por: string | null = null): void {
  const ruta = useRouteStore.getState().route
  if (ruta && ruta.id === rutaId) useRouteStore.getState().setExcursionCancelada(diaId, dateIso, por)
  else if (dateIso) memoria.set(clave(rutaId, diaId), dateIso) // sin ese viaje abierto (no pasa en la app): solo esta sesión
  if (!dateIso) {
    const k = clave(rutaId, diaId)
    try {
      window.localStorage.removeItem(k)
    } catch {
      /* sin almacenamiento */
    }
    memoria.delete(k)
  }
  for (const o of [...oyentes]) o()
}

const suscribir = (cb: () => void) => {
  oyentes.add(cb)
  return () => void oyentes.delete(cb)
}

/** `cancelada` = la excursión de ESTE día (y esta fecha) está cancelada. `cancelar` / `deshacer` la apuntan y la borran. */
export function useExcursionCancelada(rutaId: string, diaId: string, dateIso: string): { cancelada: boolean; cancelar: () => void; deshacer: () => void; por: string | null } {
  // La de la cuenta se repinta sola cuando cambia el viaje (otro móvil, otra persona del grupo); la del móvil, con `oyentes`.
  const enLaCuenta = useRouteStore((s) => (s.route && s.route.id === rutaId ? (s.route.excursionesCanceladas?.[diaId] ?? null) : null))
  const local = useSyncExternalStore(suscribir, () => leerLocal(rutaId, diaId), () => null)
  // (V92 §2) Quién la canceló: el nombre de quien pulsó (el mío al cancelar) y, para los demás, el que quedó apuntado en el viaje.
  const porQuien = useRouteStore((s) => (s.route && s.route.id === rutaId ? (s.route.excursionesCanceladasPor?.[diaId] ?? null) : null))
  const miNombre = useViajeCompartido((s) => nombreDe(s.gente.find((p) => p.esYo)))
  const cancelar = useCallback(() => ponerExcursionCancelada(rutaId, diaId, dateIso, miNombre || null), [rutaId, diaId, dateIso, miNombre])
  const deshacer = useCallback(() => ponerExcursionCancelada(rutaId, diaId, null), [rutaId, diaId])
  return { cancelada: (enLaCuenta ?? local) === dateIso, cancelar, deshacer, por: porQuien }
}
