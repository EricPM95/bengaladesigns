import { create } from 'zustand'
import type { Excursion } from '../../../lib/types'

/** (V133b §3) Qué excursión hay que abrir en su hoja, desde DÍAS u HOY. */
export const useDirecta = create<{
  pedida: { excursion: Excursion; dayId: string; id: number } | null
  abrir: (excursion: Excursion, dayId: string) => void
  cerrar: () => void
}>((set) => ({
  pedida: null,
  abrir: (excursion, dayId) => set({ pedida: { excursion, dayId, id: Date.now() } }),
  cerrar: () => set({ pedida: null }),
}))
