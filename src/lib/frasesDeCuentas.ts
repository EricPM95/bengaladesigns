/** (V124g §2-4) Cómo se nombra cada deuda: por grupos de «Pago compartido», en segunda persona lo mío. Puro. */
import { juntarNombres } from './cuentaPersonal'

export interface LadosDeCuentas {
  grupos: readonly (readonly string[])[]
  yoId: string | null
  nombreDe: (id: string) => string
}

/** La gente del mismo lado que `id` (su grupo, o solo esa persona). */
export const ladoDe = (l: Pick<LadosDeCuentas, 'grupos'>, id: string): readonly string[] => l.grupos.find((g) => g.includes(id)) ?? [id]

export const nombreDelLado = (l: LadosDeCuentas, id: string): string => juntarNombres(ladoDe(l, id).map(l.nombreDe))

export const esMiLado = (l: LadosDeCuentas, id: string): boolean => Boolean(l.yoId) && ladoDe(l, l.yoId as string).includes(id)

/** «ALI te debe 100 €», «PEPE y MARTA os deben 200 €», «Debes 20 € a ALI», «ALI debe 25 € a LUIS». `signo`: 1 me deben, -1 debo, 0 de otros. */
export function fraseDeDeuda(l: LadosDeCuentas, deudorId: string, acreedorId: string, dinero: string): { texto: string; signo: 1 | -1 | 0 } {
  const varios = (id: string) => ladoDe(l, id).length > 1
  const deudor = nombreDelLado(l, deudorId)
  const acreedor = nombreDelLado(l, acreedorId)
  if (esMiLado(l, acreedorId)) return { texto: `${deudor} ${varios(acreedorId) ? 'os' : 'te'} ${varios(deudorId) ? 'deben' : 'debe'} ${dinero}`, signo: 1 }
  if (esMiLado(l, deudorId)) return { texto: `${varios(deudorId) ? 'Debéis' : 'Debes'} ${dinero} a ${acreedor}`, signo: -1 }
  return { texto: `${deudor} ${varios(deudorId) ? 'deben' : 'debe'} ${dinero} a ${acreedor}`, signo: 0 }
}
