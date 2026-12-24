import type { Importe } from './dinero'
import type { Route } from './types'
import type { GastoDeVuelo } from './vuelosDelGrupo'

/** (V120c) Lo que «pagué yo» de quien compró su billete aparte se suma al precio del vuelo del grupo (solo en la misma moneda; en otra, sale en su línea). */
export function sumadoDe(route: Pick<Route, 'arrivalPrecio' | 'departurePrecio'>, gastos: readonly GastoDeVuelo[]): Importe | null {
  const moneda = (route.arrivalPrecio ?? route.departurePrecio)?.currency
  const amount = gastos.filter((g) => g.sumado && !g.leg.startsWith('aloj-') && g.precio.currency === moneda).reduce((s, g) => s + g.precio.amount, 0)
  return moneda && amount > 0 ? { amount, currency: moneda } : null
}

export const conSumado = (base: Importe | null, sumado: Importe | null): Importe | null => (base && sumado && base.currency === sumado.currency ? { amount: base.amount + sumado.amount, currency: base.currency } : base)
