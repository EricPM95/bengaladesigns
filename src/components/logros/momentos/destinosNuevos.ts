import { llamar } from '../../../lib/logros'
import type { PantallaDeDestino } from './DestinoNuevo'
import { useMomentosUI } from './useMomentosUI'

/**
 * (V91 §7) ¿Ha llegado a la app algún destino nuevo que enseñar? Se pregunta al servidor como MUCHO UNA vez al día en este móvil (apuntado en el móvil, 0 KB de red) y solo con la pantalla a la vista.
 * Consulta: `GET /api/logros/destinos-nuevos`, una vez al día; baja ~1-2 KB (las pantallas pendientes, normalmente ninguna). Nada en bucle ni en segundo plano.
 */
export const CLAVE_DESTINOS_NUEVOS = 'trazo:destinos-nuevos:dia'

const hoyLocal = (): string => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const leer = (): string | null => {
  try {
    return window.localStorage.getItem(CLAVE_DESTINOS_NUEVOS)
  } catch {
    return null
  }
}
const apuntar = (v: string): void => {
  try {
    window.localStorage.setItem(CLAVE_DESTINOS_NUEVOS, v)
  } catch {
    /* sin almacenamiento */
  }
}

export async function comprobarDestinosNuevos(): Promise<void> {
  if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
  const hoy = hoyLocal()
  if (leer() === hoy) return
  apuntar(hoy)
  const r = await llamar<{ ok: boolean; pantallas?: PantallaDeDestino[] }>('/api/logros/destinos-nuevos')
  if (r?.ok && r.pantallas && r.pantallas.length > 0) useMomentosUI.getState().abrirDestinosNuevos(r.pantallas)
}
