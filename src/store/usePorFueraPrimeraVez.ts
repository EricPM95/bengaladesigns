import { create } from 'zustand'

/** (V131e §1) «Ver por fuera» la primera vez: qué sitio y qué hacer al confirmar. La marca de «ya explicado» vive en el móvil (una vez por cuenta). Sin consultas. */
const CLAVE = 'trazo:por-fuera:explicado'

interface Estado {
  pendiente: { sitio: string; hacer: () => void } | null
  cancelar: () => void
  confirmar: () => void
}

export const usePorFueraPrimeraVez = create<Estado>((set, get) => ({
  pendiente: null,
  cancelar: () => set({ pendiente: null }),
  confirmar: () => {
    const p = get().pendiente
    set({ pendiente: null })
    try {
      localStorage.setItem(CLAVE, '1')
    } catch {
      /* sin espacio: volverá a salir, no pasa nada */
    }
    p?.hacer()
  },
}))

const yaExplicado = (): boolean => {
  if (import.meta.env.DEV && (window as unknown as { __sinHojaPorFuera?: boolean }).__sinHojaPorFuera) return true
  try {
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

/** La primera vez sale la hoja y `hacer` espera a [Verlo por fuera]; las demás veces, directo. */
export function conPrimeraVez(sitio: string, hacer: () => void): void {
  if (yaExplicado()) hacer()
  else usePorFueraPrimeraVez.setState({ pendiente: { sitio, hacer } })
}
