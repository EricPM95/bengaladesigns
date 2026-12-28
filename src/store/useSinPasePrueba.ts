import { create } from 'zustand'

/**
 * «VERME COMO VIAJERO SIN PASE» (Tanda 10B, solo pruebas del administrador). Lo decide SIEMPRE el servidor (`GET /api/pase/sin-pase`: solo dice «encendido» a una cuenta de administrador que lo
 * encendió); aquí solo se recuerda lo que contestó. Encendido, `pagoActivo()` es falso (lo de pago, cerrado) y el servidor contesta a HOY como a quien no compró el pase.
 */
interface Estado {
  activo: boolean
  /** (V110e) El servidor ya contestó si está encendido (hasta entonces, con cuenta, lo del pase queda cerrado). */
  leido: boolean
  poner: (activo: boolean) => void
}

// (V129r §1) Lo último que contestó el servidor, guardado en el móvil: así, recién abierta la app, no hay un rato «sin saber».
const CLAVE = 'trazo:sin-pase-prueba'
const guardado = ((): string | null => {
  try {
    return window.localStorage.getItem(CLAVE)
  } catch {
    return null
  }
})()

export const useSinPasePrueba = create<Estado>((set) => ({
  activo: guardado === '1',
  leido: guardado !== null,
  poner: (activo) => {
    try {
      window.localStorage.setItem(CLAVE, activo ? '1' : '0')
    } catch {
      /* sin almacenamiento */
    }
    set({ activo, leido: true })
  },
}))

export const sinPasePruebaActivo = (): boolean => useSinPasePrueba.getState().activo
