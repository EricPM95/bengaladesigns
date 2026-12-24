import { useSyncExternalStore } from 'react'
import { abrirPase } from './pago'
import { nombreDelPase } from './nombrePase'

/**
 * (V121a §5; sustituye a la regla de V117b) EL PASE SE EXPLICA LAS 3 PRIMERAS VECES Y DESPUÉS VAN LOS PRECIOS. Las 3 primeras veces que se abre el pase de un destino (desde cualquier sitio) sale su libro;
 * desde la 4.ª, directo «¿Cuántos sois?» (los precios), con «Ver todo lo que incluye» para volver al libro. Lo decide `ListaDelPaseHost` (el único que lo abre). Los botones dicen [Ver el Pase X] mientras toque libro y
 * después [Comprar el Pase X]. Se apunta en el móvil (por destino). Vale para todos los destinos. Sin consultas.
 */
export const VECES_CON_EXPLICACION = 3
const EVENTO = 'trazo:libro-del-pase'
const nombreDeDestino = (destino: string) => String(destino).split(',')[0].trim().toLowerCase()
const clave = (destino: string) => `trazo:pase:veces:${nombreDeDestino(destino)}`
/** La marca de la V117b («ya he abierto el libro»): cuenta como una vez. */
const claveVieja = (destino: string) => `trazo:pase:libro-visto:${nombreDeDestino(destino)}`

export function vecesAbiertoElPase(destino: string): number {
  try {
    const n = Number(window.localStorage.getItem(clave(destino)))
    if (Number.isInteger(n) && n > 0) return n
    return window.localStorage.getItem(claveVieja(destino)) === 'si' ? 1 : 0
  } catch {
    return 0
  }
}
export const tocanLosPrecios = (destino: string): boolean => vecesAbiertoElPase(destino) >= VECES_CON_EXPLICACION
export function anotarPaseAbierto(destino: string): void {
  try {
    window.localStorage.setItem(clave(destino), String(vecesAbiertoElPase(destino) + 1))
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    /* sin almacenamiento: seguirá saliendo el libro */
  }
}
const suscribir = (f: () => void) => {
  window.addEventListener(EVENTO, f)
  return () => window.removeEventListener(EVENTO, f)
}

/** El texto y lo que hace un botón del pase de ese destino. `abrirDe` = el destino que se pide al abrir (sin él, el del viaje abierto). */
export function useBotonDelPase(destino: string, abrirDe?: string): { texto: string; visto: boolean; abrir: () => void } {
  const visto = useSyncExternalStore(suscribir, () => tocanLosPrecios(destino), () => false)
  return { texto: `${visto ? 'Comprar' : 'Ver'} el ${nombreDelPase(destino)}`, visto, abrir: () => abrirPase(abrirDe) }
}
