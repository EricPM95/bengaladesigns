import type { Place } from '../../lib/types'
import type { DestinationArchetype } from '../../lib/types'
import type { TransportFeasibility } from '../../lib/transportFeasibility'
import { esDestinoDeCoche } from '../../lib/experienceCategoryBank'
import { buildTransportRows, type TransportRow } from './transportRows'

/**
 * (V98, «Origen Destino» b) UNA SOLA CUENTA del tiempo de viaje: la fila de transporte que se marca sola al llegar a la pantalla «¿Cómo quieres llegar a…?» (Lanzarote, en avión desde la Península; si solo hay una apta,
 * esa; si hay varias, la recomendada) y su tiempo («≈ 1 h 50»). La pantalla de transporte (`StepTransport`) marca esa fila con esta función y el primer paso enseña «≈ 1 h 50 en avión» con la MISMA: nunca dan números distintos.
 */
export function filaPorDefecto(aptas: TransportRow[], nombreDelDestino: string): TransportRow | null {
  if (aptas.length === 0) return null
  const recomendada = aptas.find((r) => r.recommended) ?? null
  return esDestinoDeCoche(nombreDelDestino) ? aptas.find((r) => r.id === 'flight') ?? aptas[0] : aptas.length === 1 ? aptas[0] : recomendada ?? aptas[0]
}

/**
 * «≈ 1 h 50 en avión», o null si no hay un dato fiable (no hay respuesta, o la fila elegida no trae tiempo): entonces no se pone nada.
 * El tipo de destino (`archetype`) se conoce al pulsar [Trazar ruta], no antes. Sin él solo se da el tiempo cuando la fila elegida es el AVIÓN: el avión sigue siendo la elegida con cualquier tipo de destino (todos lo permiten),
 * así que la pantalla de transporte dará el mismo número. Con otra fila (el tren de Barcelona a Madrid) no se da hasta saber el tipo: un tipo de destino puede apagarla y el número cambiaría.
 */
export function tiempoDeViaje(feasibility: TransportFeasibility | null, archetype: DestinationArchetype | null, origin: Place | null, nombreDelDestino: string): { tiempo: string; modo: string; texto: string } | null {
  if (!feasibility) return null
  const filas = buildTransportRows(feasibility, archetype, origin)
  const fila = filaPorDefecto(filas.filter((r) => r.apt), nombreDelDestino)
  if (!fila || !fila.time) return null
  if (!archetype && fila.id !== 'flight') return null
  return { tiempo: fila.time, modo: fila.en, texto: `${fila.time} en ${fila.en}` }
}
