import { create } from 'zustand'
import type { DatosDeLaVentana } from '../lib/ventanaDelPase'

/** (V103j) La ventana del pase que está pendiente de salir (o a la vista). Estado de pantalla: no se guarda con el viaje. */
export const useVentanaDelPase = create<{ datos: DatosDeLaVentana | null; pedir: (datos: DatosDeLaVentana) => void; cerrar: () => void }>((set) => ({
  datos: null,
  pedir: (datos) => set({ datos }),
  cerrar: () => set({ datos: null }),
}))
