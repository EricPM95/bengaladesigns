import datos from '../../data/libro/libro.json'
import { supabase } from './supabaseClient'

/**
 * (V117b §2b) LA VENTANA DEL LIBRO («Tu viaje merece un libro»): la imagen de cada destino (data/libro/libro.json; sin la suya, la de Roma), la marca de «ya vista» (una vez por viaje, en el móvil) y apuntar el [Avísame].
 */
export function imagenDelLibro(destino: string | null | undefined): string {
  const clave = String(destino ?? '').split(',')[0].trim().toLowerCase()
  const porDestino = datos.imagenes as Record<string, string>
  return porDestino[clave] ?? datos.por_defecto
}

const claveVisto = (viaje: string) => `trazo:libro:visto:${viaje}`
const CLAVE_AVISAME = 'trazo:libro:avisame'
const leer = (k: string): boolean => {
  try {
    return window.localStorage.getItem(k) === 'si'
  } catch {
    return false
  }
}
const apuntar = (k: string): void => {
  try {
    window.localStorage.setItem(k, 'si')
  } catch {
    /* sin almacenamiento */
  }
}
export const libroYaVisto = (viaje: string): boolean => leer(claveVisto(viaje))
export const anotarLibroVisto = (viaje: string): void => apuntar(claveVisto(viaje))
export const yaPidioAviso = (): boolean => leer(CLAVE_AVISAME)

/**
 * [Avísame cuando esté disponible]: se apunta en el móvil y en la cuenta (migración 0101; sin ella, solo en el móvil). CADA CUÁNTO: una vez por persona, al tocar el botón. CUÁNTO BAJA: nada (respuesta vacía).
 * Desde desarrollo no llega a producción (el cliente de Supabase lo bloquea).
 */
export function pedirAvisoDelLibro(): void {
  apuntar(CLAVE_AVISAME)
  void supabase?.rpc('apuntar_aviso_libro').then(
    () => undefined,
    () => undefined,
  )
}
