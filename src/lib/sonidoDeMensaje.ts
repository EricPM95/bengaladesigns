import { useEffect } from 'react'
import { sonar } from './sonidos'

/**
 * (V94b §5; guía §1.15) El sonido de lo que aparece SOLO en medio del día: uno SUAVE para lo que sugiere (calor, atardecer, cerca, historia, reto a punto, ¿cómo vais?, ¿te ha gustado?) y otro que SE NOTA MÁS para lo urgente
 * (retraso, entrada en peligro, ya no llegas, el vuelo). El buenos días, la llegada, la vuelta, el fin del día y «Mañana» no suenan. Una vez por mensaje y solo con la app abierta y a la vista.
 */
export type TipoDeSonidoDeMensaje = 'suave' | 'urgente'

export function sonarMensaje(tipo: TipoDeSonidoDeMensaje, clave: string): void {
  if (typeof document === 'undefined' || document.visibilityState !== 'visible') return
  const k = `trazo:mensaje:sonado:${clave}`
  try {
    if (window.localStorage.getItem(k) === '1') return
    window.localStorage.setItem(k, '1')
  } catch {
    return
  }
  void sonar(`mensaje_${tipo}`)
}

/** Con `clave` null no suena (el mensaje no está en pantalla). */
export function useSonidoDeMensaje(tipo: TipoDeSonidoDeMensaje, clave: string | null): void {
  useEffect(() => {
    if (clave) sonarMensaje(tipo, clave)
  }, [tipo, clave])
}
