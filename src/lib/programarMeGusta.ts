import { llamar } from './logros'
import type { Opinion } from './opinionDeHoy'

/**
 * (V106e §9; migración 0097, SIN APLICAR) Al terminar un sitio ([He terminado]) o una comida, la app avisa al servidor para que programe, 10 minutos después, la notificación
 * «¿Qué te ha parecido…?» (solo se enseña si la app está cerrada; el service worker lo decide).
 * CADA CUÁNTO: una vez por [He terminado] (como mucho 3 al día), y solo con las notificaciones permitidas en este móvil. CUÁNTO BAJA: menos de 0,1 KB (`{ok}`); el servidor lee 1 fila y 2 columnas.
 * Si la migración no está aplicada o la llamada falla, no pasa nada: la tarjeta de dentro de la app sale igual.
 */
const AL_MOVIL = false
export function programarMeGustaEnElServidor(tripId: string, o: Opinion, dicho: string, plural = false): void {
  // (V113k, Eric) «¿Qué te ha parecido…?» YA NO va al móvil con la app cerrada (solo dentro de la app): no se programa nada. Se conserva la función para no tocar a quien la llama.
  if (!AL_MOVIL) return
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  } catch {
    return
  }
  void llamar<{ ok: boolean }>('/api/avisos-viaje/me-gusta', { cuerpo: { trip_id: tripId, tipo: o.tipo, nombre: o.nombre, fecha: o.fecha, en: o.en ?? Date.now(), dicho, plural } })
}
