import { create } from 'zustand'

/**
 * El Perfil (la hoja con el mapa de mis viajes, la lista de viajes y el álbum de cada uno): UN solo almacén para abrirlo desde donde haga falta (la cabecera, «Ver mis recuerdos» de HOY,
 * «Guarda tus recuerdos» de RUTA…). Tanda 6z6.
 */
interface PerfilUiState {
  abierto: boolean
  /** El viaje cuyo álbum está abierto (su id); null: no hay álbum abierto. */
  albumDe: string | null
  /** (V115b) Qué se ve de ese viaje: su página (dos bloques) o el álbum. */
  vista: VistaDeViaje
  /** [Editar] en «Mis viajes» (Tanda 10F): cada viaje enseña su papelera. Se apaga al cerrar el Perfil. */
  editando: boolean
  alternarEdicion: () => void
  abrir: () => void
  /** Abre el Perfil directamente en el álbum de ese viaje. */
  abrirAlbum: (viajeId: string, vista?: VistaDeViaje, volver?: () => void) => void
  /** (V116a) A dónde vuelve la flecha del álbum cuando se abrió directo (la tarjeta de «Mis viajes» o la página del viaje); null: a la página del viaje. */
  volverDelAlbum: (() => void) | null
  cerrarAlbum: () => void
  cerrar: () => void
}

export type VistaDeViaje = 'viaje' | 'album'

export const usePerfilUi = create<PerfilUiState>((set) => ({
  abierto: false,
  albumDe: null,
  vista: 'viaje',
  editando: false,
  alternarEdicion: () => set((s) => ({ editando: !s.editando })),
  abrir: () => set({ abierto: true }),
  volverDelAlbum: null,
  abrirAlbum: (viajeId, vista = 'viaje', volver) => set({ abierto: true, albumDe: viajeId, vista, volverDelAlbum: volver ?? null }),
  cerrarAlbum: () => set({ albumDe: null, volverDelAlbum: null }),
  cerrar: () => set({ abierto: false, albumDe: null, editando: false, volverDelAlbum: null }),
}))
