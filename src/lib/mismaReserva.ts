import { create } from 'zustand'

/**
 * (V129q §1) Volver a subir o a escribir una reserva que ya está (mismo hotel y fechas, mismo coche, misma entrada) NUNCA crea otra: se entra en esa.
 * Cómo se compró, para saber si el precio se reparte otra vez: el mismo nº de reserva (o el papel me nombra) = juntos; otro nº = aparte; sin nº ni nombres, se pregunta.
 */
export type ComoSeCompro = 'juntos' | 'aparte' | 'preguntar'

const limpio = (v: string | null | undefined) => (v ?? '').replace(/[\s-]/g, '').toUpperCase()

export function comoSeCompro(e: { mio?: string | null; suyo?: string | null; meNombra?: boolean }): ComoSeCompro {
  if (e.meNombra) return 'juntos'
  const a = limpio(e.mio)
  const b = limpio(e.suyo)
  if (!a || !b) return 'preguntar'
  return a === b ? 'juntos' : 'aparte'
}

/** La única pregunta (solo sin nº de reserva ni nombres, y solo si hay un precio que repartir o no). La hoja: `PreguntaMismaCompra`. */
export const usePreguntaMismaCompra = create<{ de: string | null; responder: ((juntos: boolean) => void) | null }>(() => ({ de: null, responder: null }))

export function preguntarMismaCompra(de: string): Promise<boolean> {
  return new Promise((ok) => usePreguntaMismaCompra.setState({ de, responder: (juntos) => { usePreguntaMismaCompra.setState({ de: null, responder: null }); ok(juntos) } }))
}

/** ¿Juntos? Con `preguntar`, sin precio no hay nada que repartir distinto: juntos sin preguntar. */
export async function compradoJunto(como: ComoSeCompro, hayPrecio: boolean, de: string): Promise<boolean> {
  if (como === 'juntos') return true
  if (como === 'aparte') return false
  return hayPrecio ? preguntarMismaCompra(de) : true
}
