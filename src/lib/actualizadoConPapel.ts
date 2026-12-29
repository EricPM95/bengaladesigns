import { avisarFallo } from './avisoDeFallo'
import { create } from 'zustand'

/**
 * (V123e §5) «Actualizado con la reserva: salida 08:30 → 09:10, asiento 31A»: lo que ha cambiado al subir un papel sobre lo que ya había. Solo en memoria: se va al tocarla o al salir de la pantalla. Sin consultas.
 */
export interface CambioDelPapel {
  rotulo: string
  antes?: string | number | null
  despues?: string | number | null
}

/** (V129x §2) Solo lo leído que CAMBIA algo que ya estaba escrito: rellenar huecos no cuenta. `null` si no cambia nada. */
export type DeDonde = 'la reserva' | 'la tarjeta de embarque' | 'la entrada'

/** (V131b §2) El día, la hora y el nº de reserva no van en la línea gris: se preguntan en la alerta (`lib/papelDiceOtra.ts`) y, con [Sí], se cambian sin más líneas. */
const SE_PREGUNTAN = new Set(['día', 'hora', 'salida', 'llegada', 'entrada', 'localizador', 'nº de reserva'])

export function lineaDeCambios(cambios: readonly CambioDelPapel[], de: DeDonde = 'la reserva'): string | null {
  const limpio = (v: string | number | null | undefined) => String(v ?? '').trim()
  const trozos = cambios
    .filter((c) => !SE_PREGUNTAN.has(c.rotulo.toLowerCase()))
    .filter((c) => limpio(c.antes) && limpio(c.despues) && limpio(c.despues).toUpperCase() !== limpio(c.antes).toUpperCase())
    .map((c) => `${c.rotulo} ${limpio(c.antes)} → ${limpio(c.despues)}`)
  return trozos.length ? `Actualizado con ${de}: ${trozos.join(', ')}` : null
}

export const useActualizadoConPapel = create<{ lineas: Record<string, string> }>(() => ({ lineas: {} }))

/** (V129w §8) La reserva leída no trae nada que no estuviera ya (y el papel ya estaba guardado): se dice, con la misma frase en todas. Cada par: [lo leído, lo que hay]. */
export function avisarSiYaEstaba(hayPapel: boolean, pares: readonly (readonly [unknown, unknown])[]): boolean {
  const limpio = (v: unknown) => String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase()
  if (!hayPapel || !pares.every(([leido, antes]) => !limpio(leido) || limpio(leido) === limpio(antes))) return false
  avisarFallo('Esta reserva ya estaba en tu viaje.')
  return true
}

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
