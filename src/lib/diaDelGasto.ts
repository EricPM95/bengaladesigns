/**
 * (V130l §2 y §5) EL DÍA DE CADA GASTO: «Antes» o un día del viaje. Puro.
 * Una reserva: el día en que se le puso el precio si fue DURANTE el viaje (`route.diaDelGasto[idDeLínea]`); si no hay nada apuntado, «Antes».
 * Un gasto a mano: el elegido en «¿Cuándo?»; los de antes de la V130l, por la fecha en que se apuntaron.
 */
import type { Route } from './types'

export const ANTES = 'antes'
export type DiaDeGasto = string

const dos = (n: number) => String(n).padStart(2, '0')
const aIso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`

/** Las fechas del viaje, una por día; sin fechas, ninguna (y entonces no hay filtros ni «¿Cuándo?»). */
export function diasDelViaje(route: Pick<Route, 'answers'> | null | undefined): string[] {
  const rango = route?.answers?.dateRange
  if (!rango?.start || !rango.end) return []
  const fin = rango.end.slice(0, 10)
  const d = new Date(`${rango.start.slice(0, 10)}T12:00:00`)
  const dias: string[] = []
  while (!Number.isNaN(d.getTime()) && aIso(d) <= fin && dias.length < 60) {
    dias.push(aIso(d))
    d.setDate(d.getDate() + 1)
  }
  return dias
}

/** El día en que cae una fecha: ese día si es del viaje; si no, «Antes». */
export const diaDeLaFecha = (dias: readonly string[], fecha: string | null | undefined): DiaDeGasto => (fecha && dias.includes(fecha.slice(0, 10)) ? fecha.slice(0, 10) : ANTES)

/** La fecha (del móvil) de cuando se apuntó algo: de un ISO o de los milisegundos de un id (`extra-1735…`). */
export function fechaDeCuando(cuando: string | number | null | undefined): string | null {
  if (cuando == null || cuando === '') return null
  const d = new Date(cuando)
  return Number.isNaN(d.getTime()) ? null : aIso(d)
}

/** El mapa con la línea apuntada HOY, solo durante el viaje y la primera vez; si no cambia nada, el mismo objeto. */
export function conDiaApuntado(route: Route, clave: string, hoy: string): Record<string, string> | undefined {
  if (route.diaDelGasto?.[clave] || !diasDelViaje(route).includes(hoy)) return route.diaDelGasto
  return { ...route.diaDelGasto, [clave]: hoy }
}

const SEMANA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const SEMANA_LARGA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const cuadradoDe = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`)
  return { semana: SEMANA[d.getDay()], numero: d.getDate() }
}
/** «Lunes 18». */
export const nombreDelDia = (dia: DiaDeGasto): string => {
  if (dia === ANTES) return 'Antes del viaje'
  const d = new Date(`${dia}T12:00:00`)
  return `${SEMANA_LARGA[d.getDay()]} ${d.getDate()}`
}
