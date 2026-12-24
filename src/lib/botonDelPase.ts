import { useSyncExternalStore } from 'react'
import { abrirPase } from './pago'
import { nombreDelPase } from './nombrePase'

/**
 * (V117b §3) «VER EL PASE» O «COMPRAR EL PASE»: mientras la persona no ha abierto NUNCA el libro del pase de ese destino, el botón dice [Ver el Pase X] (abre el libro);
 * una vez visto, todos dicen [Comprar el Pase X] y van DIRECTO a los precios. Se apunta en el móvil (por destino). Vale para todos los destinos. Sin consultas.
 */
const EVENTO = 'trazo:libro-del-pase'
const clave = (destino: string) => `trazo:pase:libro-visto:${String(destino).split(',')[0].trim().toLowerCase()}`

export function libroDelPaseVisto(destino: string): boolean {
  try {
    return window.localStorage.getItem(clave(destino)) === 'si'
  } catch {
    return false
  }
}
export function anotarLibroDelPaseVisto(destino: string): void {
  try {
    window.localStorage.setItem(clave(destino), 'si')
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    /* sin almacenamiento: el botón seguirá diciendo «Ver» */
  }
}
const suscribir = (f: () => void) => {
  window.addEventListener(EVENTO, f)
  return () => window.removeEventListener(EVENTO, f)
}

/** El texto y lo que hace un botón del pase de ese destino. `abrirDe` = el destino que se pide al abrir (sin él, el del viaje abierto). */
export function useBotonDelPase(destino: string, abrirDe?: string): { texto: string; visto: boolean; abrir: () => void } {
  const visto = useSyncExternalStore(suscribir, () => libroDelPaseVisto(destino), () => false)
  return { texto: `${visto ? 'Comprar' : 'Ver'} el ${nombreDelPase(destino)}`, visto, abrir: () => abrirPase(abrirDe, { comprar: visto }) }
}
