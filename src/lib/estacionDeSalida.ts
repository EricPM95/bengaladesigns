/**
 * (V132d §3) LA ESTACIÓN (o el puerto) DE SALIDA de un tren, autobús o ferry: qué se le pide al mapa para «cómo llegar». Puro (sin React ni red).
 * Sin estación escrita no hay nada que abrir (nunca un botón que no lleva a ningún sitio). Vale para todos los destinos.
 */
import type { ArrivalPoint } from './arrivalReturn'

const limpio = (t: string | null | undefined): string => (t ?? '').replace(/\s+/g, ' ').trim()
const sinAcentos = (t: string): string => limpio(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export interface Estacion {
  lugar: string
  /** La ciudad que se añade a la búsqueda (`null`: el texto ya la lleva o no se sabe). */
  ciudad: string | null
}

/** La salida de una mitad de «Llegada y vuelta»: la ida sale de la ciudad de partida (`ladoFuera`: «Barcelona (Sants)», de `ladoDeFuera`); la vuelta, del punto del destino. */
export function estacionDeLaMitad(e: { mode: string; esIda: boolean; ladoFuera: string; point: ArrivalPoint | null; ciudadFuera: string; destino: string }): Estacion | null {
  if (e.mode !== 'tren' && e.mode !== 'bus' && e.mode !== 'ferry') return null
  if (!e.esIda) return e.point ? { lugar: e.point.nombre, ciudad: e.destino } : null
  const lugar = limpio(e.ladoFuera)
  return !lugar || sinAcentos(lugar) === sinAcentos(e.ciudadFuera) ? null : { lugar, ciudad: null }
}

/** La salida de una reserva suelta (su «estación» o «puerto»). Si el viaje es DE VUELTA al destino, la estación está en otra ciudad: no se le añade la del viaje. */
export function estacionDeLaReserva(e: { kind: string; origen: string | null | undefined; destinoDeViaje: string | null | undefined; destino: string }): Estacion | null {
  if (e.kind !== 'tren' && e.kind !== 'bus' && e.kind !== 'ferry') return null
  const lugar = limpio(e.origen)
  if (!lugar) return null
  const vuelveAlDestino = limpio(e.destinoDeViaje) !== '' && sinAcentos(e.destinoDeViaje ?? '').includes(sinAcentos(e.destino))
  return { lugar, ciudad: vuelveAlDestino ? null : e.destino }
}
