import { create } from 'zustand'
import type { BloqueDeSubida } from '../lib/subirReserva'

/**
 * (V107b) «Subir reserva»: estado de pantalla (no se guarda con el viaje, no toca Supabase).
 *  · `puertaPedida`: alguien pide que se abra la hoja «Subir reserva» de un bloque (p. ej. el aviso «¿La añadimos en Alojamiento?» tras subir un hotel en «Tu vuelo»). El dueño de ese bloque la abre y la limpia.
 *  · `pendiente`: el archivo que ya se subió en otro bloque y se manda a este: la hoja de este bloque lo recoge al abrirse y lo lee sin volver a pedirlo. Solo vive en memoria; no se guarda en ningún sitio.
 */
interface SubirReservaState {
  puertaPedida: { bloque: BloqueDeSubida; id: number } | null
  pendiente: { bloque: BloqueDeSubida; archivo: File; cuando: number } | null
  pedirPuerta: (bloque: BloqueDeSubida) => void
  limpiarPuerta: () => void
  mandar: (bloque: BloqueDeSubida, archivo: File) => void
  recoger: (bloque: BloqueDeSubida) => File | null
}

export const useSubirReservaStore = create<SubirReservaState>((set, get) => ({
  puertaPedida: null,
  pendiente: null,
  pedirPuerta: (bloque) => set({ puertaPedida: { bloque, id: Date.now() } }),
  limpiarPuerta: () => set({ puertaPedida: null }),
  mandar: (bloque, archivo) => set({ pendiente: { bloque, archivo, cuando: Date.now() } }),
  recoger: (bloque) => {
    const p = get().pendiente
    if (!p || p.bloque !== bloque || Date.now() - p.cuando > 60_000) return null // (un archivo que nadie recogió en un minuto se olvida)
    set({ pendiente: null })
    return p.archivo
  },
}))

if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __subirReserva: typeof useSubirReservaStore }).__subirReserva = useSubirReservaStore
