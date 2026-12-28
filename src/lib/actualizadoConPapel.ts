import { create } from 'zustand'

/**
 * (V123e §5) «Actualizado con la reserva: salida 08:30 → 09:10, asiento 31A»: lo que ha cambiado al subir un papel sobre lo que ya había. Solo en memoria: se va al tocarla o al salir de la pantalla. Sin consultas.
 */
export interface CambioDelPapel {
  rotulo: string
  antes?: string | number | null
  despues?: string | number | null
}

/** Solo lo leído que de verdad cambia; lo que no se ha leído no sale. `null` si no cambia nada. */
export type DeDonde = 'la reserva' | 'la tarjeta de embarque' | 'la entrada'

export function lineaDeCambios(cambios: readonly CambioDelPapel[], de: DeDonde = 'la reserva'): string | null {
  const limpio = (v: string | number | null | undefined) => String(v ?? '').trim()
  const trozos = cambios
    .filter((c) => limpio(c.despues) && limpio(c.despues).toUpperCase() !== limpio(c.antes).toUpperCase())
    .map((c) => (limpio(c.antes) ? `${c.rotulo} ${limpio(c.antes)} → ${limpio(c.despues)}` : `${c.rotulo} ${limpio(c.despues)}`))
  return trozos.length ? `Actualizado con ${de}: ${trozos.join(', ')}` : null
}

export const useActualizadoConPapel = create<{ lineas: Record<string, string> }>(() => ({ lineas: {} }))

export function apuntarActualizado(clave: string, cambios: readonly CambioDelPapel[], de?: DeDonde): void {
  const texto = lineaDeCambios(cambios, de ?? (clave.startsWith('entrada:') ? 'la entrada' : 'la reserva'))
  if (texto) useActualizadoConPapel.setState((s) => ({ lineas: { ...s.lineas, [clave]: texto } }))
}

export function quitarActualizado(clave: string): void {
  useActualizadoConPapel.setState((s) => {
    if (!(clave in s.lineas)) return s
    const { [clave]: _fuera, ...resto } = s.lineas
    return { lineas: resto }
  })
}
