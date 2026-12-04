import { create } from 'zustand'

/**
 * (V95b) QUÉ MAPA DE LOGROS ESTÁ ABIERTO. `durante`: se abre desde «Tus logros en…» (con tu posición, el reto y los botones de añadir).
 * `despues`: se abre desde «Todos mis logros» › la página del destino («Lo que te falta en …»): sin posición, sin reto y sin añadir.
 */
export interface MapaAbierto {
  modo: 'durante' | 'despues'
  destino: string
  ciudad: string
  tripId: string | null
  /** Lo que se hace al cerrarlo (volver a abrir la hoja desde la que se vino). */
  alCerrar?: () => void
}

interface Estado {
  abierto: MapaAbierto | null
  abrir: (m: MapaAbierto) => void
  /** `volver` false: se sale hacia otra parte de la app (DÍAS, HOY) y no se reabre lo de antes. */
  cerrar: (volver?: boolean) => void
}

export const useMapaDeLogros = create<Estado>((set, get) => ({
  abierto: null,
  abrir: (m) => set({ abierto: m }),
  cerrar: (volver = true) => {
    const m = get().abierto
    set({ abierto: null })
    if (volver) m?.alCerrar?.()
  },
}))
