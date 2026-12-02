/**
 * (V79; P2c) LAS DOS MARCAS DEL CIERRE DE UN VIAJE, en este móvil: «la persona pulsó [Cerrar mi viaje]» y «el resumen del viaje ya salió». Van aparte de `cierreDelViaje.ts` (que tiene lo demás) para que la
 * regla de las fechas (`fechasDelViaje.ts`) pueda leerlas sin traer todo el cierre. Consultas a Supabase: ninguna.
 */
export const claveCerrado = (id: string) => `trazo:hoy:viaje-cerrado:${id}`
export const claveSalio = (id: string) => `trazo:hoy:resumen-salio:${id}`
/** Sin almacenamiento (modo privado): se recuerda mientras la página siga abierta. */
const enMemoria = new Set<string>()

export function hay(clave: string): boolean {
  try {
    return window.localStorage.getItem(clave) === 'si'
  } catch {
    return enMemoria.has(clave)
  }
}
export function poner(clave: string): void {
  try {
    window.localStorage.setItem(clave, 'si')
  } catch {
    enMemoria.add(clave) // sin almacenamiento: queda en memoria
  }
}

/** ¿La persona ya pulsó [Cerrar mi viaje]? */
export const viajeCerrado = (tripId: string): boolean => hay(claveCerrado(tripId))
/** ¿El resumen del viaje ya salió solo (o al cerrar el viaje)? */
export const resumenYaSalio = (tripId: string): boolean => hay(claveSalio(tripId))
