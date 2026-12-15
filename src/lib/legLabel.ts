import type { Coordinates, Stop } from './types'
import { getRoutedDistance } from './mapboxDirections'
import { hasRealCoordinates } from './distanceMock'

/**
 * El trayecto entre dos paradas como lo lee el viajero. (V104a, Eric 15-dic) Por defecto SIEMPRE andando («8 min andando»): un bus, un metro o un taxi solo se ofrecen cuando
 * el trayecto pasa de 15 min andando y no tardan más que andar (`shared/routeEngine/opcionesDeTrayecto.js`), y eso se elige en la hoja de DÍAS, no aquí.
 * Sin coordenadas reales, null (nunca un número inventado).
 */
export function formatTransitLeg(label: string): string {
  const minutes = /(\d+)\s*min/.exec(label)
  const clean = label.replace(/^[^\p{L}\p{N}]+/u, '')
  const head = clean.split(',')[0].split(/\s+o\s+/)[0].trim().replace(/^(un|una|el|la)\s+/i, '')
  const line = head.charAt(0).toUpperCase() + head.slice(1)
  return minutes ? `${line}, ${minutes[1]} min` : line
}

export async function legLabelBetween(from: Coordinates | undefined, to: Stop): Promise<string | null> {
  if (!hasRealCoordinates(from) || !hasRealCoordinates(to.coordinates)) return null
  const walking = await getRoutedDistance('walking', from, to.coordinates)
  return walking ? `${walking.minutes} min andando` : null
}

/** Minutos andando entre dos puntos (Mapbox), o null. Para la cuenta atrás de una reserva. */
export async function walkMinutesBetween(from: Coordinates | undefined, to: Coordinates | undefined): Promise<number | null> {
  if (!hasRealCoordinates(from) || !hasRealCoordinates(to)) return null
  const walking = await getRoutedDistance('walking', from, to)
  return walking ? walking.minutes : null
}
