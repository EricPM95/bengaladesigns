/**
 * (V121b §1) QUIEN SE QUITA DEL VIAJE CON CUENTAS PENDIENTES. Sale de todas las reservas, pero lo que debía (o le debían) se queda COMO ESTABA: al quitarlo se apunta una foto de los gastos en los que estaba
 * (`route.salieron`) y las cuentas usan esa foto en vez de recalcularlos sin él. Cuando queda en paz, deja de verse.
 */
import type { Aportacion, Cuentas } from './cuentasGrupo'

export interface SalidaDelViaje {
  nombre: string
  en: string
  lineas: Aportacion[]
  /** Lo que debía al salir (para su tarjeta «Debes 70 € a ERIC», migración 0106). */
  deudas?: { acreedor: string; nombre: string; centimos: number }[]
  /** (V122) Lo que le debían al salir (para su tarjeta «ERIC te debe 70 €», migración 0107). */
  meDeben?: { deudor: string; nombre: string; centimos: number }[]
}

/** La foto de lo suyo: los gastos que pagó o le tocaban, con «entre quién» ya escrito (vacío = todos los de entonces). */
export function fotoDeSusCuentas(aportaciones: readonly Aportacion[], id: string, todos: readonly string[]): Aportacion[] {
  return aportaciones.map((a) => (a.entre.length > 0 ? a : { ...a, entre: [...todos] })).filter((a) => a.pagan.includes(id) || a.entre.includes(id))
}

/** Los gastos de ahora, con los de quien salió como estaban. */
export function conLoCongelado(aportaciones: Aportacion[], salieron: Record<string, SalidaDelViaje> | undefined): Aportacion[] {
  const fijas = new Map<string, Aportacion>()
  for (const s of Object.values(salieron ?? {})) for (const l of s.lineas) if (!fijas.has(l.id)) fijas.set(l.id, l)
  if (fijas.size === 0) return aportaciones
  const salida = aportaciones.map((a) => fijas.get(a.id) ?? a)
  const hay = new Set(salida.map((a) => a.id))
  return [...salida, ...[...fijas.values()].filter((a) => !hay.has(a.id))]
}

/** Lo que dice la hoja de [Quitar del viaje] sobre el dinero: «PEPE aún te debe 70 €. Seguirá en las cuentas hasta que estéis en paz.» (o null si está en paz). */
export function avisoDeDeuda(cuentas: Cuentas, id: string, yoId: string | null, nombreDe: (id: string) => string, texto: (c: number) => string): string | null {
  const quien = nombreDe(id).toUpperCase()
  const frases = cuentas.pendientes.flatMap((p) => {
    if (p.deudorId === id) return [`${quien} aún ${p.acreedorId === yoId ? 'te debe' : 'debe'} ${texto(p.centimos)}${p.acreedorId === yoId ? '' : ` a ${nombreDe(p.acreedorId).toUpperCase()}`}.`]
    if (p.acreedorId === id) return [p.deudorId === yoId ? `Aún debes ${texto(p.centimos)} a ${quien}.` : `${nombreDe(p.deudorId).toUpperCase()} aún debe ${texto(p.centimos)} a ${quien}.`]
    return []
  })
  return frases.length > 0 ? `${frases.join(' ')} Seguirá en las cuentas hasta que estéis en paz.` : null
}
