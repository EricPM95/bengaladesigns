import { create } from 'zustand'
import type { AvisoDelPase, DatosDeLaVentana } from '../lib/ventanaDelPase'

/**
 * (V105d) La franja del pase de cada viaje (guardada en el móvil, sin consultas) y la ventana abierta. Una franja por viaje: la cruz la quita para siempre; si su reserva se deshace o se borra,
 * la siguiente reserva puede volver a ponerla.
 */
const CLAVE = 'jutrip:aviso-del-pase'

function leer(): Record<string, AvisoDelPase> {
  try {
    return (JSON.parse(window.localStorage.getItem(CLAVE) ?? '{}') ?? {}) as Record<string, AvisoDelPase>
  } catch {
    return {}
  }
}
function guardar(avisos: Record<string, AvisoDelPase>): void {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(avisos))
  } catch {
    /* sin almacenamiento: dura lo que dure la app abierta */
  }
}

interface EstadoDelAviso {
  /** La ventana a la vista (las 3 páginas), o null. */
  datos: DatosDeLaVentana | null
  abrir: (datos: DatosDeLaVentana) => void
  cerrar: () => void
  avisos: Record<string, AvisoDelPase>
  /** `reservas`: los ids de las reservas que hay ahora en el viaje. */
  poner: (tripId: string, aviso: AvisoDelPase, reservas: string[]) => void
  quitar: (tripId: string) => void
}

export const useVentanaDelPase = create<EstadoDelAviso>((set, get) => ({
  datos: null,
  abrir: (datos) => set({ datos }),
  cerrar: () => set({ datos: null }),
  avisos: leer(),
  poner: (tripId, aviso, reservas) => {
    const antes = get().avisos[tripId]
    if (antes && (antes.quitado || (antes.reservaId !== aviso.reservaId && reservas.includes(antes.reservaId)))) return
    const avisos = { ...get().avisos, [tripId]: aviso }
    guardar(avisos)
    set({ avisos })
  },
  quitar: (tripId) => {
    const antes = get().avisos[tripId]
    if (!antes) return
    const avisos = { ...get().avisos, [tripId]: { ...antes, quitado: true } }
    guardar(avisos)
    set({ avisos })
  },
}))
