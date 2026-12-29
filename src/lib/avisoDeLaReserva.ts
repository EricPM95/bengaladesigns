import { create } from 'zustand'

/** (V126b §1) El aviso de arriba tras leer la reserva del vuelo (`ui/AvisoDeLaReserva.tsx`). Se va solo a los 5 s. CONSULTAS A SUPABASE: ninguna. */
export const useAvisoDeLaReserva = create<{ en: number | null; /** (V131a §2) Ya están todas las tarjetas: sin la frase de las tarjetas. */ completo: boolean; mostrar: (todasLasTarjetas?: boolean) => void; quitar: () => void }>((set) => ({
  en: null,
  completo: false,
  mostrar: (completo = false) => set({ en: Date.now(), completo }),
  quitar: () => set({ en: null }),
}))
