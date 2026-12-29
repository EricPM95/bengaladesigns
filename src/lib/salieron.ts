/**
 * (V121b §1) QUIEN SE QUITA DEL VIAJE CON CUENTAS PENDIENTES. Sale de todas las reservas, pero lo que debía (o le debían) se queda COMO ESTABA: al quitarlo se apunta una foto de los gastos en los que estaba
 * (`route.salieron`) y las cuentas usan esa foto en vez de recalcularlos sin él. Cuando queda en paz, deja de verse.
 */
import type { Aportacion, Cuentas } from './cuentasGrupo'

export interface SalidaDelViaje {
  /** (V130j) No consta que pagara nada: no se guarda aquí, desaparece de las cuentas. */
  sinPagos?: boolean
  nombre: string
  en: string
  lineas: Aportacion[]
  /** Lo que debía al salir (para su tarjeta «Debes 70 € a ERIC», migración 0106). */
  deudas?: { acreedor: string; nombre: string; centimos: number }[]
  /** (V122) Lo que le debían al salir (para su tarjeta «ERIC te debe 70 €», migración 0107). */
  meDeben?: { deudor: string; nombre: string; centimos: number }[]
}

/**
 * (V123a §1) Cuánto vale hoy la reserva de un gasto congelado. `precios`: id de línea del presupuesto → céntimos de la base (`null` = tiene precio pero sin cambio: se deja como estaba).
 * Lo que puso quien salió (su billete, su seguro, una entrada que pagó ella) ya no se puede mirar porque ella no está: se queda como estaba.
 */
export function precioDeAhora(precios: ReadonlyMap<string, number | null>, salieron: Record<string, SalidaDelViaje> | undefined, /** Los gastos apuntados a mano que existen (`gasto-<id>`); `null` sin haberlos leído. */ gastos: ReadonlySet<string> | null = null): (l: Aportacion) => number | null {
  const fuera = Object.keys(salieron ?? {})
  return (l) => {
    const clave = l.clave ?? l.id
    if (precios.has(clave)) return precios.get(clave) ?? l.centimos
    // Un gasto apuntado a mano solo se va si se ha borrado de verdad.
    if (l.origen === 'gasto') return gastos && l.id.startsWith('gasto-') && !gastos.has(l.id) ? null : l.centimos
    const suyo = fuera.some((id) => l.id === `seguro-doc-${id}` || (l.id.startsWith('vuelo-aparte-') && l.id.endsWith(`-${id}`))) || (l.origen === 'reserva' && l.pagan.length > 0 && l.pagan.every((p) => fuera.includes(p)))
    return suyo ? l.centimos : null
  }
}

/** (V130j §1) ¿Consta en la app que ha pagado algo? (un gasto suyo, o un «Ya está pagado» que haya marcado o recibido). */
export function constaQuePago(id: string, d: { aportaciones: readonly { pagan: readonly string[] }[]; gastos: readonly { ambito?: string; pagadoPor: readonly string[] }[]; pagos: readonly { deudorId: string; acreedorId: string; marcadoPor?: string | null }[]; enMiCuenta?: Readonly<Record<string, string>> }): boolean {
  return (
    d.aportaciones.some((a) => a.pagan.includes(id)) ||
    d.gastos.some((g) => g.ambito !== 'mio' && g.pagadoPor.includes(id)) ||
    d.pagos.some((x) => x.deudorId === id || x.acreedorId === id || x.marcadoPor === id) ||
    Object.values(d.enMiCuenta ?? {}).includes(id)
  )
}

/** (V130j §1) Quien se quitó sin haber pagado nada desaparece de las cuentas: su parte se reparte entre los que quedan. Si el gasto era solo suyo, se queda en quien lo pagó (nadie debe). */
export function sinLosQueNoPagaron(a: Aportacion, fuera: ReadonlySet<string>): Aportacion {
  if (!a.entre.some((id) => fuera.has(id))) return a
  const entre = a.entre.filter((id) => !fuera.has(id))
  return { ...a, entre: entre.length > 0 ? entre : [...a.pagan] }
}

/** La foto de lo suyo: los gastos que pagó o le tocaban, con «entre quién» ya escrito (vacío = todos los de entonces). */
export function fotoDeSusCuentas(aportaciones: readonly Aportacion[], id: string, todos: readonly string[]): Aportacion[] {
  return aportaciones.map((a) => (a.entre.length > 0 ? a : { ...a, entre: [...todos] })).filter((a) => a.pagan.includes(id) || a.entre.includes(id))
}

/**
 * Los gastos de ahora, con los de quien salió como estaban: se congela ENTRE QUIÉN y QUIÉN PAGÓ, nunca el importe.
 * (V123a §1) El gasto es siempre copia del precio de su reserva: si la línea sigue hoy, lleva el importe de hoy; si no está en la lista de ahora, `sigue` dice cuánto vale
 * su reserva (céntimos) o `null` (sin precio o borrada: no hay gasto). Al volver a ponerle precio, vuelve con las partes de siempre.
 */
export function conLoCongelado(aportaciones: Aportacion[], salieron: Record<string, SalidaDelViaje> | undefined, sigue?: (l: Aportacion) => number | null): Aportacion[] {
  const fijas = new Map<string, Aportacion>()
  for (const s of Object.values(salieron ?? {})) for (const l of s.lineas) if (!fijas.has(l.id)) fijas.set(l.id, l)
  if (fijas.size === 0) return aportaciones
  const salida = aportaciones.map((a) => {
    const fija = fijas.get(a.id)
    return fija ? { ...fija, centimos: a.centimos } : a
  })
  const hay = new Set(salida.map((a) => a.id))
  return [
    ...salida,
    ...[...fijas.values()].flatMap((a) => {
      if (hay.has(a.id)) return []
      const centimos = sigue ? sigue(a) : a.centimos
      return centimos && centimos > 0 ? [{ ...a, centimos }] : []
    }),
  ]
}

/** Lo que dice la hoja de [Quitar del viaje] sobre el dinero: «PEPE aún te debe 70 €. Seguirá en las cuentas hasta que estéis en paz.» (o null si está en paz). */
export function avisoDeDeuda(cuentas: Cuentas, id: string, yoId: string | null, nombreDe: (id: string) => string, texto: (c: number) => string): string | null {
  const quien = nombreDe(id).toUpperCase()
  const frases = cuentas.pendientesSueltos.flatMap((p) => {
    if (p.deudorId === id) return [`${quien} aún ${p.acreedorId === yoId ? 'te debe' : 'debe'} ${texto(p.centimos)}${p.acreedorId === yoId ? '' : ` a ${nombreDe(p.acreedorId).toUpperCase()}`}.`]
    if (p.acreedorId === id) return [p.deudorId === yoId ? `Aún debes ${texto(p.centimos)} a ${quien}.` : `${nombreDe(p.deudorId).toUpperCase()} aún debe ${texto(p.centimos)} a ${quien}.`]
    return []
  })
  return frases.length > 0 ? `${frases.join(' ')} Seguirá en las cuentas hasta que estéis en paz.` : null
}
