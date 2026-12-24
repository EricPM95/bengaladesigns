import { useEffect, useMemo } from 'react'
import type { Route } from '../lib/types'
import { medioOf, puntoCorto, tripModes, useArrivalInfo } from '../lib/arrivalReturn'
import { rutaConMiVuelo } from '../lib/miVuelo'
import { sincronizarDocumentosDeEntrada, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'

const SIN_DOCS: never[] = []

/**
 * (V121a §3) La ruta que ve ESTA persona en DÍAS y HOY: la del viaje o, si va en otro vuelo, con los datos del suyo (`lib/miVuelo.ts`).
 * CONSULTAS A SUPABASE: las de siempre de `documentos_de_entrada` (al abrir el viaje y como mucho cada 5 minutos con la pantalla visible; sellos ≈ 3 KB y solo los cuerpos nuevos; una sola petición aunque la pidan varias piezas),
 * y SOLO en un viaje con 2 personas o más. Viajando solo, ninguna.
 */
export function useRutaConMiVuelo<T extends Route | null | undefined>(route: T): T | Route {
  const tripId = useSyncStore((s) => s.activeTripId)
  const gente = useViajeCompartido((s) => s.gente)
  const cargado = useDocumentosDeEntrada((s) => s.tripId)
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : SIN_DOCS))
  const info = useArrivalInfo(route?.destination ?? '', route?.days[0]?.city ?? route?.destination ?? '', route?.origin ?? '')
  const enGrupo = gente.length > 1 && Boolean(tripId)
  useEffect(() => {
    if (!enGrupo) return
    if (cargado !== tripId) useDocumentosDeEntrada.getState().cargar(tripId)
    sincronizarDocumentosDeEntrada(tripId)
  }, [tripId, cargado, enGrupo])
  const yoId = gente.find((p) => p.esYo)?.id ?? null
  // Sin los datos del destino, `info` es un objeto nuevo en cada pintado: se depende de lo que trae, no de él (si no, la copia de la ruta cambiaría sin parar).
  const lugares = Object.values(info.medios).map((m) => m?.puntos.length ?? 0).join()
  return useMemo(() => {
    if (!route) return route
    const modos = tripModes(route)
    return rutaConMiVuelo(route, docs, yoId, gente.length, (kind, nombre) => medioOf(info, modos[kind])?.puntos.find((p) => puntoCorto(p) === nombre)?.id ?? null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, docs, yoId, gente.length, lugares])
}
