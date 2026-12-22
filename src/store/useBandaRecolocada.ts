import { create } from 'zustand'

/**
 * (V113g) La banda de DÍAS «Tu día se ha recolocado · ganas 55 min»: sale SOLO con pase, justo después de poner un sitio «solo por fuera» (lo que se libera). Vive en memoria (no se guarda): se va con su cruz,
 * al cambiar de día o al marcar otra cosa. Sin consultas.
 */
interface BandaRecolocada {
  dayId: string | null
  minutos: number
  poner: (dayId: string, minutos: number) => void
  quitar: () => void
}
export const useBandaRecolocada = create<BandaRecolocada>((set) => ({
  dayId: null,
  minutos: 0,
  poner: (dayId, minutos) => set({ dayId, minutos }),
  quitar: () => set({ dayId: null, minutos: 0 }),
}))
