import type { Companion, Route } from './types'

/**
 * LA CUENTA DEL VIAJE (V130i). UNA sola «Cuenta común» para todos (pareja, familia o amigos):
 *   · una persona      -> 'solo'  (sin interruptor: «Total del viaje»);
 *   · dos o más        -> 'grupo' («Mi cuenta | Cuenta común»; cómo se reparte lo dice `modoDinero.ts`).
 * Ya no existe la «cuenta conjunta» ('conjunta' se queda en el tipo solo para el código que aún la nombra).
 * Pura, sin React ni red. Igual que `modo_cuentas_del_viaje` de la base de datos (migración 0120).
 */
export type CuentaDelViaje = 'solo' | 'conjunta' | 'grupo'

export const esFamilia = (route: Pick<Route, 'answers'> | null | undefined): boolean => route?.answers?.companion === 'family'

export function cuentaDelViaje(personas: number, _conQuien?: Companion | null): CuentaDelViaje {
  return personas <= 1 ? 'solo' : 'grupo'
}

/** Lo que se enseña en la pestaña común. */
export const nombreDeLaCuentaComun = (_cuenta?: CuentaDelViaje): string => 'Cuenta común'

/**
 * Las personas entre las que se reparte lo que se apuntó SIN decir «entre quién» (la cuenta conjunta de cuando eran dos). Al pasar de dos a tres (no familia) se queda con esas dos y no se reparte entre tres:
 * la app del administrador apunta en la ruta `cuentaConjuntaCon` quiénes eran cuando el viaje era de dos. Con tres o más sin eso, es entre todos.
 */
export function entreSinDecir(route: Pick<Route, 'answers' | 'cuentaConjuntaCon'> | null | undefined, cuenta: CuentaDelViaje, todos: readonly string[]): string[] {
  const con = route?.cuentaConjuntaCon
  if (cuenta === 'grupo' && Array.isArray(con) && con.length === 2) return [...con]
  return [...todos]
}
