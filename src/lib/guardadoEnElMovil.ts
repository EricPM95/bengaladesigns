/**
 * (V104f) Datos que casi no cambian (la base de un destino, su página de actividades y alojamientos) guardados en el móvil para enseñarlos al momento.
 * Nunca llevan nada de la cuenta (son los mismos para todo el mundo). Si el almacenamiento no deja o está lleno, no pasa nada: se pide como siempre.
 */
const PREFIJO = 'jutrip:datos-fijos:v1:'

export function leerGuardado<T>(clave: string): { t: number; d: T } | null {
  try {
    const crudo = window.localStorage.getItem(PREFIJO + clave)
    if (!crudo) return null
    const j = JSON.parse(crudo) as { t?: unknown; d?: unknown }
    return typeof j.t === 'number' && j.d != null ? { t: j.t, d: j.d as T } : null
  } catch {
    return null
  }
}

export function guardar<T>(clave: string, d: T): void {
  try {
    window.localStorage.setItem(PREFIJO + clave, JSON.stringify({ t: Date.now(), d }))
  } catch {
    /* sin sitio o sin permiso: se pedirá otra vez */
  }
}

/** ¿Está guardado y es de hace menos de `ttlMs`? */
export const esFresco = (g: { t: number } | null, ttlMs: number, ahora = Date.now()): boolean => g !== null && ahora - g.t < ttlMs
