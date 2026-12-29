/**
 * (V130i) «¿CÓMO LLEVÁIS EL DINERO?»: un dato DEL VIAJE (no de cada persona), `route.modoDinero`, y las parejas en `route.pagoCompartido`. Puro: sin React ni red.
 *   · `junto`   «Todo junto»: sin deudas, solo lo que gastáis. Cada gasto sigue guardando quién lo pagó.
 *   · `suyo`    «Cada uno lo suyo»: te decimos quién debe a quién. Es como funciona mientras no se conteste.
 *   · `parejas` «Por parejas»: cada pareja paga junta.
 */
import type { Companion, Route } from './types'

export type ModoDinero = 'junto' | 'suyo' | 'parejas'

export const TEXTO_MODO: Record<ModoDinero, string> = { junto: 'Todo junto', suyo: 'Cada uno lo suyo', parejas: 'Por parejas' }
export const LINEA_MODO: Record<ModoDinero, string> = { junto: 'Sin deudas: solo lo que gastáis', suyo: 'Te decimos quién debe a quién', parejas: 'Cada pareja paga junta' }

type RutaConModo = Pick<Route, 'modoDinero' | 'pagoCompartido'> | null | undefined

/** El modo que vale ahora. Un viaje de antes con «Pago compartido» y sin modo, ya va por parejas. */
export function modoDelDinero(route: RutaConModo): ModoDinero {
  return route?.modoDinero ?? (route?.pagoCompartido?.length ? 'parejas' : 'suyo')
}

/** ¿Sale sola la pregunta al abrir el Presupuesto? Solo en pareja o en familia, con dos adultos o más, y una vez por viaje (la respuesta queda en la ruta). */
export function tocaPreguntarElModo(a: { route: (Pick<Route, 'modoDinero' | 'pagoCompartido'> & { answers?: { companion?: Companion | null } | null }) | null | undefined; adultos: number; puedeCambiar: boolean }): boolean {
  if (!a.puedeCambiar || a.adultos < 2 || !a.route || a.route.modoDinero || a.route.pagoCompartido?.length) return false
  const con = a.route.answers?.companion
  return con === 'couple' || con === 'family'
}

/** Las filas de «Por parejas»: los grupos que hay (de dos o más) y, con quien queda suelto, filas de una persona. Sin ningún grupo todavía, se juntan de dos en dos. */
export function filasDeParejas(grupos: readonly (readonly string[])[] | undefined, adultos: readonly string[]): string[][] {
  const vistos = new Set<string>()
  const hechas = (grupos ?? []).flatMap((g) => {
    const suyo = g.filter((id) => adultos.includes(id) && !vistos.has(id))
    suyo.forEach((id) => vistos.add(id))
    return suyo.length > 1 ? [suyo] : []
  })
  const sueltos = adultos.filter((id) => !vistos.has(id))
  if (hechas.length > 0) return [...hechas, ...sueltos.map((id) => [id])]
  const filas: string[][] = []
  for (let i = 0; i < sueltos.length; i += 2) filas.push(sueltos.slice(i, i + 2))
  return filas
}

/** «¿Con quién va X?»: con `otra` (quien iba con esa persona se queda sin pareja) o sin pareja (`null`). */
export function ponerPareja(filas: readonly (readonly string[])[], persona: string, otra: string | null): string[][] {
  if (otra !== null && filas.some((f) => f.length === 2 && f.includes(persona) && f.includes(otra))) return filas.map((f) => [...f])
  const salida: string[][] = []
  let puesta = false
  for (const fila of filas) {
    const resto = fila.filter((id) => id !== persona && id !== otra)
    const dondeVaOtra = otra !== null && fila.includes(otra)
    const dondeIba = fila.includes(persona)
    // La pareja nueva se pone en la fila de quien se ha elegido.
    if (dondeVaOtra) {
      salida.push([otra, persona])
      puesta = true
    } else if (otra === null && dondeIba) salida.push([persona])
    if (resto.length > 0) salida.push(resto)
  }
  if (otra !== null && !puesta) salida.push([persona, otra])
  return salida
}
