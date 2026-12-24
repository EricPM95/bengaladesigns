import type { Companion, Route } from './types'

/**
 * LA CUENTA DEL VIAJE (Tanda 10N10 §5a; V120g §3). No se elige «cómo llevar las cuentas»: lo decide lo contestado en «¿Con quién viajas?», no cuántos son.
 *   · una persona                       -> 'solo'     (sin interruptor: «Total del viaje»);
 *   · en pareja o en familia            -> 'conjunta' («Mi cuenta | Cuenta conjunta», a medias);
 *   · con amigos (sean 2 o 30)          -> 'grupo'    («Mi cuenta | Cuenta del grupo»: lo que se paga por otro se le debe entero);
 *   · sin respuesta (viajes de antes)   -> como antes: dos = conjunta; tres o más = grupo.
 * Pura, sin React ni red. Igual que `modo_cuentas_del_viaje` de la base de datos (migración 0105).
 */
export type CuentaDelViaje = 'solo' | 'conjunta' | 'grupo'

export const esFamilia = (route: Pick<Route, 'answers'> | null | undefined): boolean => route?.answers?.companion === 'family'

export function cuentaDelViaje(personas: number, conQuien: Companion | null | undefined): CuentaDelViaje {
  if (personas <= 1) return 'solo'
  if (conQuien === 'couple' || conQuien === 'family') return 'conjunta'
  if (conQuien === 'group') return 'grupo'
  return personas === 2 ? 'conjunta' : 'grupo'
}

/** Lo que se enseña en la pestaña común: «Cuenta conjunta» / «Cuenta del grupo». */
export const nombreDeLaCuentaComun = (cuenta: CuentaDelViaje): string => (cuenta === 'grupo' ? 'Cuenta del grupo' : 'Cuenta conjunta')

/**
 * Las personas entre las que se reparte lo que se apuntó SIN decir «entre quién» (la cuenta conjunta de cuando eran dos). Al pasar de dos a tres (no familia) se queda con esas dos y no se reparte entre tres:
 * la app del administrador apunta en la ruta `cuentaConjuntaCon` quiénes eran cuando el viaje era de dos. Con tres o más sin eso, es entre todos.
 */
export function entreSinDecir(route: Pick<Route, 'answers' | 'cuentaConjuntaCon'> | null | undefined, cuenta: CuentaDelViaje, todos: readonly string[]): string[] {
  const con = route?.cuentaConjuntaCon
  if (cuenta === 'grupo' && Array.isArray(con) && con.length === 2) return [...con]
  return [...todos]
}
