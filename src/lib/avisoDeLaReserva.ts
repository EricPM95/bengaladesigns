import { create } from 'zustand'

/** (V126b §1) El aviso de arriba tras leer la reserva del vuelo (`ui/AvisoDeLaReserva.tsx`). Se va solo a los 5 s. CONSULTAS A SUPABASE: ninguna. */
export const useAvisoDeLaReserva = create<{ en: number | null; mostrar: () => void; quitar: () => void }>((set) => ({
  en: null,
  mostrar: () => set({ en: Date.now() }),
  quitar: () => set({ en: null }),
}))
