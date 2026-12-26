/**
 * (V123a) LAS LÍNEAS DEL PRESUPUESTO: de qué categoría es cada una y quién puede cambiar su precio. Puro: sin React ni red.
 */
import type { BloqueId, LineaPresupuesto } from './presupuesto'
import type { Aportacion } from './cuentasGrupo'
import type { Reservation } from './bookings'

export type Categoria = BloqueId | 'alojamiento' | 'seguro' | 'entradas'

/** El orden dentro del bloque «Ruta» (lo que viene de la ruta y de las reservas); «extras» es su propio bloque. */
export const CATEGORIAS_DE_RUTA: readonly Categoria[] = ['transporte', 'alojamiento', 'entradas', 'ruta', 'seguro', 'util']

const TRANSPORTE = ['tren', 'bus', 'ferry']

/** La categoría sale de la reserva. «Extras» es solo lo que se apunta a mano. */
export function categoriaDeLinea(l: Pick<LineaPresupuesto, 'id' | 'abrir' | 'compartido'>, reservas: readonly Pick<Reservation, 'id' | 'kind'>[]): Categoria {
  if (l.compartido?.gastoId || l.id.startsWith('extra-') || l.id.startsWith('gasto-')) return 'extras'
  if (l.id.startsWith('aloj-') || l.id.startsWith('vuelo-aparte-aloj-') || l.id === 'mi-aloj') return 'alojamiento'
  if (l.id.startsWith('seguro-doc-') || l.abrir.tipo === 'seguro') return 'seguro'
  if (l.id.startsWith('mi-')) return 'transporte'
  const abrir = l.abrir
  switch (abrir.tipo) {
    case 'llegada':
    case 'vuelta':
    case 'transporte':
    case 'coche':
      return 'transporte'
    case 'alojamiento':
      return 'alojamiento'
    case 'esim':
      return 'util'
    case 'reserva': {
      const kind = reservas.find((r) => r.id === abrir.reservationId)?.kind
      return kind && TRANSPORTE.includes(kind) ? 'transporte' : kind === 'entrada' ? 'entradas' : 'ruta'
    }
    default:
      return 'ruta'
  }
}

/** Un gasto de las cuentas que no tiene línea (lo de quien salió, lo sumado de quien compró aparte): su categoría por de dónde viene. */
export function categoriaDeAportacion(a: Pick<Aportacion, 'origen' | 'id'>): Categoria {
  if (a.origen === 'gasto') return 'extras'
  if (a.origen === 'alojamiento') return 'alojamiento'
  if (a.origen === 'seguro') return 'seguro'
  return a.origen === 'reserva' ? 'ruta' : 'transporte'
}

export interface QuienMira {
  /** null: viajo solo (o sin lista de gente): todo es mío. */
  yoId: string | null
  esAdmin: boolean
  /** Administrador o «Puede editar». */
  puedeEditar: boolean
}

/**
 * La MISMA regla que la reserva en RESERVAS. Lo de una sola persona (su billete aparte, lo suyo) solo lo cambia ella; una reserva de varios, quien la añadió, el administrador
 * y quien va en ella con «Puede editar».
 */
export function puedeCambiarElPrecio(yo: QuienMira, reserva: { puestoPor?: string | null; entre?: readonly string[] | null; soloDe?: string | null }): boolean {
  if (!yo.yoId) return true
  if (reserva.soloDe) return reserva.soloDe === yo.yoId
  // (V123d §1) Lo que una persona puso SOLO para ella es suyo: ni el administrador lo cambia.
  if (reserva.puestoPor && reserva.puestoPor !== yo.yoId && reserva.entre?.length === 1 && reserva.entre[0] === reserva.puestoPor) return false
  if (yo.esAdmin || reserva.puestoPor === yo.yoId) return true
  return yo.puedeEditar && (!reserva.entre?.length || reserva.entre.includes(yo.yoId))
}
