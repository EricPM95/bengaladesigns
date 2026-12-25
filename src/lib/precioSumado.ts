import type { Importe } from './dinero'
import type { Route } from './types'
import type { GastoDeVuelo } from './vuelosDelGrupo'

/** (V120c) Lo que «pagué yo» de quien compró su billete aparte se suma al precio del vuelo del grupo (solo en la misma moneda; en otra, sale en su línea). */
export function sumadoDe(route: Pick<Route, 'arrivalPrecio' | 'departurePrecio'>, gastos: readonly GastoDeVuelo[]): Importe | null {
  const moneda = (route.arrivalPrecio ?? route.departurePrecio)?.currency
  const amount = gastos.filter((g) => g.sumado && !g.leg.startsWith('aloj-') && g.precio.currency === moneda).reduce((s, g) => s + g.precio.amount, 0)
  return moneda && amount > 0 ? { amount, currency: moneda } : null
}

/** (V123a §1) Lo que hay en las filas «lo pagué yo» (de los vuelos, o del alojamiento `leg`) en esa moneda, haya o no precio del grupo ahora mismo: al volver a escribir el total no se cuenta dos veces. */
export const loSumado = (gastos: readonly GastoDeVuelo[], moneda: string | undefined, leg: 'vuelos' | `aloj-${string}` = 'vuelos'): number =>
  gastos.filter((g) => g.sumado && g.precio.currency === moneda && (leg === 'vuelos' ? !g.leg.startsWith('aloj-') : g.leg === leg)).reduce((s, g) => s + g.precio.amount, 0)

/** El precio del grupo que se guarda cuando se escribe el total: sin lo que ya va sumado. Vacío sigue vacío. */
export const sinLoSumado = (total: Importe | null, sumado: number): Importe | null => (total && sumado > 0 ? { ...total, amount: Math.max(0, total.amount - sumado) } : total)

export const conSumado = (base: Importe | null, sumado: Importe | null): Importe | null => (base && sumado && base.currency === sumado.currency ? { amount: base.amount + sumado.amount, currency: base.currency } : base)
