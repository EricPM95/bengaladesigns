import { create } from 'zustand'
import type { GenerationResumeState } from '../lib/routeGenerationOrchestrator'
import type { SavedTrip, TripPayload } from '../lib/tripPersistence'

export type SyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error' | 'disabled'

interface SyncStoreState {
  status: SyncStatus
  travelerId: string | null
  lastError: string | null
  /** Generación a medias encontrada al cargar los viajes guardados (TripSync.tsx) — PreparandoViajeContainer (App.tsx) la consume una vez para retomarla y la limpia; null en cualquier otro caso. */
  pendingResume: GenerationResumeState | null
  /** Fila de `trips` que corresponde al viaje actualmente abierto — null mientras aún no se ha guardado por primera vez (recién creado) o mientras no hay ningún viaje abierto (pantalla "Mis viajes"). El autoguardado (TripSync.tsx) y el guardado de checkpoints (App.tsx) lo usan para saber si deben ACTUALIZAR esta fila o INSERTAR una nueva. */
  activeTripId: string | null
  /** Lista completa de viajes guardados de este traveler, cargada una vez al arrancar (TripSync.tsx) y usada por la pantalla "Mis viajes" — null mientras no se ha cargado todavía (o Supabase no está configurado). */
  savedTrips: SavedTrip[] | null
  /**
   * true en cuanto el checkpoint de generación llega con `phase: 'done'` (PreparandoViajeContainer,
   * App.tsx) — se pone a true en el store (no solo en estado local del componente) porque el
   * remate real (mapear + calcular horario real + `setStatus('done')`) es trabajo async que puede
   * quedarse colgado si el navegador congela la ejecución de JS de la pestaña en segundo plano
   * (móvil, cambio de pestaña o app minimizada) justo mientras corre — un flag persistente en el
   * store es lo que un listener de `visibilitychange` puede comprobar al volver a primer plano
   * para reintentar el remate, en vez de depender solo de que esa promesa suspendida se reanude
   * por su cuenta (BUG 2, feedback de calidad). Se resetea a false al arrancar cada generación
   * nueva (incluidos los reintentos).
   */
  generationComplete: boolean
  /** (10S10 §8) false hasta que TripSync sabe si hay un viaje que abrir (o no hay guardado en la nube): mientras, App.tsx pone la pantalla de carga con el logo y nunca la de crear viaje. */
  cargaInicialHecha: boolean
  setCargaInicialHecha: (value: boolean) => void
  /** (V1, 15-nov) true mientras el servidor (Supabase) no contesta (tiempo de espera, «upstream request timeout», sin red): la app NO cierra la sesión, enseña lo guardado en el móvil con «No llegamos al servidor…» y reintenta sola. */
  sinServidor: boolean
  setSinServidor: (value: boolean) => void
  setStatus: (status: SyncStatus) => void
  setTravelerId: (id: string | null) => void
  /** message = intento fallido (pone status en 'error'); null = limpia el error. */
  setError: (message: string | null) => void
  setPendingResume: (state: GenerationResumeState | null) => void
  setActiveTripId: (id: string | null) => void
  setSavedTrips: (trips: SavedTrip[] | null) => void
  /** Quita un viaje de la lista en memoria tras borrarlo en Supabase — sin recargar toda la lista. */
  removeSavedTrip: (id: string) => void
  setGenerationComplete: (value: boolean) => void
  /** El viaje que estaba abierto cuando se pulsó «+» (nuevo viaje): su copia exacta y su fila, para «Volver a mi viaje» desde el formulario. Null = no hay a dónde volver. */
  resumeTrip: { payload: TripPayload; tripId: string | null } | null
  setResumeTrip: (value: { payload: TripPayload; tripId: string | null } | null) => void
  /** (V103c) Cuántas veces se ha empezado un viaje nuevo: es la `key` del formulario, para que arranque limpio (con su destino y su origen) aunque ya estuviera abierto debajo del Perfil. */
  vezDeCrear: number
}

/**
 * Estado de sincronización con Supabase, separado de useRouteStore a propósito — es infraestructura
 * de guardado, no datos del viaje. Consumido por TripSync.tsx (quien lo actualiza) y
 * SyncStatusBanner.tsx (aviso discreto cuando status es 'error').
 */
export const useSyncStore = create<SyncStoreState>((set) => ({
  status: 'idle',
  travelerId: null,
  lastError: null,
  pendingResume: null,
  activeTripId: null,
  savedTrips: null,
  generationComplete: false,
  cargaInicialHecha: false,
  setCargaInicialHecha: (value) => set({ cargaInicialHecha: value }),
  sinServidor: false,
  setSinServidor: (value) => set({ sinServidor: value }),
  setStatus: (status) => set({ status }),
  setTravelerId: (id) => set({ travelerId: id }),
  setError: (message) => set({ lastError: message, status: message ? 'error' : 'idle' }),
  setPendingResume: (state) => set({ pendingResume: state }),
  setActiveTripId: (id) => set({ activeTripId: id }),
  setSavedTrips: (trips) => set({ savedTrips: trips }),
  removeSavedTrip: (id) => set((state) => ({ savedTrips: state.savedTrips?.filter((trip) => trip.id !== id) ?? null })),
  setGenerationComplete: (value) => set({ generationComplete: value }),
  resumeTrip: null,
  setResumeTrip: (value) => set({ resumeTrip: value }),
  vezDeCrear: 0,
}))
