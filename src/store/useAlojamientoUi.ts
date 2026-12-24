import { create } from 'zustand'

/**
 * «Lleva al alojamiento» (Tanda 6z): todos los sitios de la app que hablan de hoteles abren lo mismo, la pantalla del mapa de alojamientos (a pantalla completa) o la hoja «Tu alojamiento»; nunca otra web.
 * `segmentDayId` es el primer día del destino al que pertenece (null = el primero del viaje); (V109b) o la clave `extra:<id>` de un alojamiento que no es el primero.
 * `nuevo`: la hoja se abre vacía para un alojamiento NUEVO, con esas noches puestas. Estado de pantalla: no se guarda con el viaje.
 */
import type { DatosReservaLeida } from '../lib/billeteLeer'

export interface NochesDeHoja {
  entrada: string | null
  salida: string | null
}
interface AlojamientoUiState {
  mapa: { segmentDayId: string | null } | null
  hoja: { segmentDayId: string | null; nuevo?: NochesDeHoja | null; /** (V114d) Se abre con «Más datos» desplegado y la hoja baja hasta ahí. */ masDatos?: boolean; /** (V115a) Lo que acaba de leer la app de un documento: la MISMA hoja, con todo relleno. */ leida?: DatosReservaLeida | null; /** (V120d) «+ Su alojamiento»: viene marcada solo esa persona. */ para?: string[] } | null
  abrirMapa: (segmentDayId?: string | null) => void
  cerrarMapa: () => void
  abrirTuAlojamiento: (segmentDayId?: string | null, nuevo?: NochesDeHoja | null, masDatos?: boolean, leida?: DatosReservaLeida | null, para?: string[]) => void
  cerrarHoja: () => void
}

export const useAlojamientoUi = create<AlojamientoUiState>((set) => ({
  mapa: null,
  hoja: null,
  abrirMapa: (segmentDayId = null) => set({ mapa: { segmentDayId } }),
  cerrarMapa: () => set({ mapa: null }),
  abrirTuAlojamiento: (segmentDayId = null, nuevo = null, masDatos = false, leida = null, para) => set({ hoja: { segmentDayId, nuevo, ...(para ? { para } : {}), ...(masDatos ? { masDatos: true } : {}), ...(leida ? { leida } : {}) } }),
  cerrarHoja: () => set({ hoja: null }),
}))
