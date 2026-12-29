import type { ReactNode } from 'react'
import type { Reservation } from '../../../lib/bookings'
import type { Excursion } from '../../../lib/types'

/**
 * (V131b §2) Antes (V66) aquí salía una hoja solo para el día. Ahora el día, la hora y el nº de reserva se preguntan juntos en UNA alerta («Tu papel dice otra cosa», `lib/papelDiceOtra.ts`),
 * al abrirse «Revisa los datos». Se conserva la forma de llamarlo: sigue adelante con lo leído.
 */
type Doc = { fecha: string | null; hora: string | null }
type Continuar = (existing: Reservation, usarDocumento: boolean) => void

export function usePreguntaDeDia(): { preguntar: (reserva: Reservation, doc: Doc, nombre: 'entrada' | 'reserva', excursion: Excursion | null, continuar: Continuar) => void; hoja: ReactNode } {
  return { preguntar: (reserva, _doc, _nombre, _excursion, continuar) => continuar(reserva, true), hoja: null }
}
