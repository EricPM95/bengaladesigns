import { create } from 'zustand'

/**
 * (V99, regla «todo toque responde al momento; se guarda por detrás») Si lo que se guarda por detrás falla, la pantalla vuelve atrás y se dice ARRIBA (el aviso que solo informa, 5 s).
 * Lo pinta `ui/AvisoDeFalloAlGuardar` (montado una vez, en `MomentosHost`).
 */
interface Estado {
  texto: string | null
  quitar: () => void
}
let reloj: ReturnType<typeof setTimeout> | undefined
export const useAvisoDeFallo = create<Estado>((set) => ({
  texto: null,
  quitar: () => set({ texto: null }),
}))
export function avisarFallo(texto = 'No se ha podido guardar. Vuelve a probar.'): void {
  useAvisoDeFallo.setState({ texto })
  clearTimeout(reloj)
  reloj = setTimeout(() => useAvisoDeFallo.setState({ texto: null }), 5000)
}

/** (V130d) La misma pieza de arriba para lo que solo informa («Hemos preparado tu último día»). */
export const avisarArriba = (texto: string): void => avisarFallo(texto)

/** Los guardados van de uno en uno y en el orden en que se tocó (así dos toques seguidos no llegan cruzados). */
let cola: Promise<unknown> = Promise.resolve()
let pendientes = 0
let toques = 0
export function enCola<T>(f: () => Promise<T>): Promise<T> {
  pendientes += 1
  toques += 1
  const p = cola.then(f, f)
  cola = p.then(
    () => void (pendientes -= 1),
    () => void (pendientes -= 1),
  )
  return p
}
/** Cuando no queda nada por guardar (para volver a pedir datos al servidor sin traer los de antes del toque). */
export const trasGuardar = (): Promise<unknown> => cola
export const hayGuardados = (): boolean => pendientes > 0
export const cuantosToques = (): number => toques
