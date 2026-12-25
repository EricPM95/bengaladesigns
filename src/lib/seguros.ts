import { precioGuardado, type Importe } from './dinero'
import type { GeneralBooking } from './readiness'
import type { DocumentoGuardado } from './entradasPorPersona'

/**
 * (V120e §4) EL SEGURO ES UNA RESERVA MÁS, POR GRUPO CUBIERTO. Cuentas puras:
 *   · Los de la ruta (los pone quien puede editar): el primero en `insuranceBooking` y los demás en `insuranceBooking.otros`; a quién cubre, `cuentasEntre[claveDeSeguro]` (sin dato, todos).
 *   · El de quien va invitado: su documento (`documentos_de_entrada`, tipo 'seguro', refId 'suyo', clave = su persona), con `datos.seguro`; a quién cubre, su `para`.
 *   · «Ya tengo seguro» (banco, tarjeta…) es SOLO de quien lo pulsa: en la ruta, el de siempre (quien administra); invitado, su documento 'util'. Nunca cubre a los demás.
 */
export const YA_TENGO_SEGURO = 'Ya tengo seguro'
export const esYaTengo = (s: GeneralBooking | null | undefined): boolean => s?.provider === YA_TENGO_SEGURO
export const claveDeSeguro = (s: GeneralBooking): string => (s.id ? `seguro:${s.id}` : 'seguro')

export interface SeguroDelViaje {
  seguro: GeneralBooking
  /** La clave de su «¿A quién cubre?», su pago y su póliza. */
  clave: string
  /** Ids de las personas cubiertas. Vacío: todas. */
  cubre: string[]
  origen: 'ruta' | 'doc'
  /** Posición en la lista de la ruta (para cambiar el precio o quitarlo); -1 en los de un invitado. */
  indice: number
}

export const segurosDeLaRuta = (primero: GeneralBooking | null | undefined): GeneralBooking[] => (primero ? [primero, ...(primero.otros ?? [])] : [])

/** La lista vuelve a ser `insuranceBooking` (con los demás dentro). */
export const unirSeguros = (lista: readonly GeneralBooking[]): GeneralBooking | null => (lista.length === 0 ? null : { ...lista[0], otros: lista.length > 1 ? lista.slice(1).map((s) => ({ ...s, otros: undefined })) : undefined })

export function todosLosSeguros(primero: GeneralBooking | null | undefined, cuentasEntre: Record<string, string[]> | undefined, docs: readonly DocumentoGuardado[]): SeguroDelViaje[] {
  const deLaRuta: SeguroDelViaje[] = segurosDeLaRuta(primero).flatMap((seguro, indice) => (esYaTengo(seguro) ? [] : [{ seguro, clave: claveDeSeguro(seguro), cubre: cuentasEntre?.[claveDeSeguro(seguro)] ?? [], origen: 'ruta' as const, indice }]))
  const deInvitados: SeguroDelViaje[] = docs.flatMap((d) => (d.tipo === 'seguro' && d.datos?.seguro ? [{ seguro: d.datos.seguro, clave: `doc:${d.clave}`, cubre: d.datos.para ?? d.para, origen: 'doc' as const, indice: -1 }] : []))
  return [...deLaRuta, ...deInvitados]
}

export const cubreA = (s: SeguroDelViaje, personaId: string | null): boolean => !personaId || s.cubre.length === 0 || s.cubre.includes(personaId)

/** Lo que cada uno ve: los que le cubren y los que puso él. */
export const segurosQueVeo = (todos: readonly SeguroDelViaje[], yoId: string | null): SeguroDelViaje[] => todos.filter((s) => cubreA(s, yoId) || (Boolean(yoId) && s.seguro.puestoPor === yoId))

/** El teléfono de urgencias para `tel:` (sin espacios ni guiones). */
export const enlaceDeTelefono = (numero: string): string => `tel:${numero.replace(/[^+\d]/g, '')}`

/** (V122 §2) El dinero del seguro de quien va invitado (está en SU documento): quién lo pagó y para quién es. Entra en el presupuesto y en las cuentas como cualquier reserva. */
export function gastosDeSeguros(docs: readonly DocumentoGuardado[]): GastoDeSeguro[] {
  return docs.flatMap((d): GastoDeSeguro[] => {
    if (d.tipo !== 'seguro' || d.refId !== 'suyo' || !d.datos?.seguro) return []
    const precio = precioGuardado(d.datos.seguro)
    if (!precio) return []
    const cubre = d.datos.para ?? d.para
    return [{ personaId: d.clave, precio, pagan: d.datos.pagadoPor?.length ? d.datos.pagadoPor : [d.clave], entre: cubre.length > 0 ? cubre : [d.clave] }]
  })
}

export interface GastoDeSeguro {
  personaId: string
  precio: Importe
  pagan: string[]
  entre: string[]
}
