/** (V136a) Un tramo entre dos sitios del destino ya está en su matriz (`data/pipeline_v2/travel/`): se lee de ahí, sin preguntar a Mapbox. Los archivos viajan con la app y se bajan la primera vez que hace falta un trayecto. 0 peticiones a Mapbox y 0 a Supabase. */
import { createTravelTimes } from '../../shared/routeEngine/travelTimes.js'
import type { Coordinates } from './types'

type Modo = 'walking' | 'driving'
interface Matriz { points: { coordinates: [number, number] }[] }

const clave = (lat: number, lng: number) => `${lat.toFixed(4)},${lng.toFixed(4)}`

let cargadas: Promise<{ puntos: Map<string, [number, number]>; tiempos: ReturnType<typeof createTravelTimes> }[]> | null = null

// (`import.meta.glob` va DENTRO: las pruebas que empaquetan el cliente con Node no lo tienen y así no se rompen al importar.)
function cargar() {
  const ARCHIVOS = import.meta.glob(['../../data/pipeline_v2/travel/*.json', '!../../data/pipeline_v2/travel/*.ajustes.json'], { import: 'default' })
  const AJUSTES = import.meta.glob('../../data/pipeline_v2/travel/*.ajustes.json', { import: 'default' })
  cargadas ??= Promise.all(
    Object.entries(ARCHIVOS).map(async ([ruta, traer]) => {
      const matriz = (await traer()) as Matriz
      const ajustes = (await AJUSTES[ruta.replace('.json', '.ajustes.json')]?.()) as { tramos?: [] } | undefined
      const puntos = new Map(matriz.points.map((p) => [clave(p.coordinates[0], p.coordinates[1]), p.coordinates]))
      return { puntos, tiempos: createTravelTimes(matriz, ajustes?.tramos ?? []) }
    }),
  )
  return cargadas
}

export async function tramoSabido(modo: Modo, a: Coordinates, b: Coordinates): Promise<{ meters: number; minutes: number } | null> {
  if (import.meta.env?.DEV && (window as unknown as { __sinTramosSabidos?: boolean }).__sinTramosSabidos) return null
  try {
    for (const { puntos, tiempos } of await cargar()) {
      const desde = puntos.get(clave(a.lat, a.lng))
      const hasta = puntos.get(clave(b.lat, b.lng))
      if (!desde || !hasta) continue
      const tramo = tiempos.leg(desde, hasta, modo)
      if (tramo && tramo.source !== 'estimate') return { meters: tramo.meters, minutes: Math.max(1, tramo.minutes) }
    }
  } catch {
    cargadas = null
  }
  return null
}
