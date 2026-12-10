import { useEffect, useState } from 'react'
import type { Place } from '../lib/types'
import type { TransportFeasibility } from '../lib/transportFeasibility'

interface UseTransportFeasibilityResult {
  loading: boolean
  error: boolean
  feasibility: TransportFeasibility | null
}

type Status = 'idle' | 'loading' | 'done' | 'error'

/**
 * (V98, «Origen Destino» b) LO ÚLTIMO QUE CONTESTÓ EL SERVIDOR, por pareja origen-destino, para que el primer paso de crear el viaje («≈ 1 h 50 en avión») y la pantalla de transporte usen LA MISMA respuesta (nunca dos
 * números distintos) y la pregunta se haga UNA vez por pareja (no una al elegir y otra al pulsar [Trazar ruta]). Se guarda solo en memoria (no sobrevive a recargar la app) y solo lo que salió bien.
 * CONSULTA (regla V36): `POST /api/transport-feasibility` (el servidor la guarda en su caché de Supabase por pareja): una vez por pareja y por carga de la app, en cuanto se eligen origen y destino (antes, al pulsar [Trazar ruta];
 * el mismo número de preguntas); baja ~2-4 KB (los 5 tramos). Nada en bucle, ni en segundo plano.
 */
const respuestas = new Map<string, TransportFeasibility>()
/** La petición en vuelo de cada pareja: si el primer paso y la pantalla de transporte la piden a la vez, es UNA sola. */
const enVuelo = new Map<string, Promise<TransportFeasibility>>()
function pedirViabilidad(origin: Place, destination: Place): Promise<TransportFeasibility> {
  const clave = claveDe(origin, destination)
  const ya = enVuelo.get(clave)
  if (ya) return ya
  const p = fetch('/api/transport-feasibility', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ origin, destination }),
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('request_failed')
      const data = (await response.json()) as TransportFeasibility
      respuestas.set(clave, data)
      return data
    })
    .finally(() => enVuelo.delete(clave))
  enVuelo.set(clave, p)
  return p
}
const claveDe = (o: Place, d: Place): string => `${o.name}|${o.coordinates.lat}|${o.coordinates.lng}>${d.name}|${d.coordinates.lat}|${d.coordinates.lng}`

/**
 * Pide a Claude (vía nuestro backend) los hechos de viabilidad geográfica entre origen y
 * destino — Paso A, universal para cualquier arquetipo. Nada de copy ni de qué preguntar: eso
 * lo decide cada arquetipo a partir de este mismo resultado (Paso B).
 */
export function useTransportFeasibility(origin: Place | null, destination: Place | null): UseTransportFeasibilityResult {
  const [status, setStatus] = useState<Status>('idle')
  const [feasibility, setFeasibility] = useState<TransportFeasibility | null>(null)

  useEffect(() => {
    if (!origin || !destination) {
      setStatus('idle')
      setFeasibility(null)
      return
    }

    const guardada = respuestas.get(claveDe(origin, destination))
    if (guardada) {
      setFeasibility(guardada)
      setStatus('done')
      return
    }

    let vivo = true
    setStatus('loading')
    pedirViabilidad(origin, destination)
      .then((data) => {
        if (!vivo) return
        setFeasibility(data)
        setStatus('done')
      })
      .catch(() => {
        if (!vivo) return
        setFeasibility(null)
        setStatus('error')
      })

    return () => {
      vivo = false
    }
  }, [origin?.name, origin?.coordinates.lat, origin?.coordinates.lng, destination?.name, destination?.coordinates.lat, destination?.coordinates.lng])

  const hasInputs = Boolean(origin && destination)
  const loading = hasInputs && (status === 'idle' || status === 'loading')
  const error = status === 'error'

  return { loading, error, feasibility }
}
