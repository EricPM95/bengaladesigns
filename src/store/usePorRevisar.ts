import { useMemo } from 'react'
import { create } from 'zustand'
import { siguenPendientes, type CosaPorRevisar } from '../lib/releerConElPase'
import { useDocumentosDeEntrada } from './useDocumentosDeEntrada'
import { useViajeCompartido } from './useViajeCompartido'
import { useSyncStore } from './useSyncStore'

/** (V133f §1) Lo que dejó por preguntar la relectura con el pase, por viaje y guardado en el móvil. Sin consultas. */
const clave = (trip: string) => `trazo:porrevisar:v1:${trip}`
const leer = (trip: string): CosaPorRevisar[] => {
  try {
    const l = JSON.parse(window.localStorage.getItem(clave(trip)) ?? '[]')
    return Array.isArray(l) ? l : []
  } catch {
    return []
  }
}
const escribir = (trip: string, l: CosaPorRevisar[]) => {
  try {
    window.localStorage.setItem(clave(trip), JSON.stringify(l))
  } catch {
    // sin almacenamiento
  }
}

interface Estado {
  tripId: string | null
  cosas: CosaPorRevisar[]
  /** La pregunta que está abierta. */
  abierta: string | null
  cargar: (trip: string) => void
  apuntar: (trip: string, nuevas: readonly CosaPorRevisar[]) => void
  resolver: (id: string) => void
  abrir: (id: string | null) => void
}

export const usePorRevisar = create<Estado>((set, get) => ({
  tripId: null,
  cosas: [],
  abierta: null,
  cargar: (trip) => {
    if (get().tripId !== trip) set({ tripId: trip, cosas: leer(trip), abierta: null })
  },
  apuntar: (trip, nuevas) => {
    get().cargar(trip)
    const cosas = [...get().cosas.filter((c) => !nuevas.some((n) => n.id === c.id)), ...nuevas]
    escribir(trip, cosas)
    set({ cosas })
  },
  resolver: (id) => {
    const trip = get().tripId
    const cosas = get().cosas.filter((c) => c.id !== id)
    if (trip) escribir(trip, cosas)
    set({ cosas, abierta: null })
  },
  abrir: (id) => set({ abierta: id }),
}))

/** Lo que de verdad sigue pendiente en el viaje abierto (la campana y el «!» de RESERVAS). */
export function usePorRevisarVivas(): CosaPorRevisar[] {
  const cosas = usePorRevisar((s) => s.cosas)
  const trip = usePorRevisar((s) => s.tripId)
  const abierto = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const gente = useViajeCompartido((s) => s.gente)
  return useMemo(() => (trip && trip === abierto ? siguenPendientes(cosas, docs, gente) : []), [cosas, trip, abierto, docs, gente])
}
