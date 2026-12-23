/** (V115b §2) A qué día y parada va sola una foto subida de la galería. Pura. */
import type { Route } from './types'
import { paradaDeLaFoto } from './camaraViaje'
import { haversineMeters } from './distanceMock'
import { fechasDe } from './reclamar'

export function sitioDeLaFoto(
  route: Route,
  datos: { tomadaEn: string | null; lat: number | null; lng: number | null } | null,
  porDefecto: { dayId: string; dayNumber: number },
): { dayId: string; dayNumber: number; stopName: string | null } {
  const dias = route.days.filter((d) => !d.isReturnLeg)
  const inicio = fechasDe(route)?.inicio ?? null
  // El día en que se hizo (si cae dentro del viaje); sin fecha, el que se pedía.
  let dia = dias.find((d) => d.id === porDefecto.dayId) ?? null
  if (inicio && datos?.tomadaEn) {
    const numero = Math.round((Date.parse(`${datos.tomadaEn.slice(0, 10)}T12:00:00Z`) - Date.parse(`${inicio}T12:00:00Z`)) / 86_400_000) + 1
    dia = route.days.find((d) => d.dayNumber === numero) ?? dia
  }
  const donde = datos && typeof datos.lat === 'number' && typeof datos.lng === 'number' ? { lat: datos.lat, lng: datos.lng } : null
  const parada = paradaDeLaFoto(dia, donde, (a, b) => haversineMeters(a as never, b as never))
  return { dayId: dia?.id ?? porDefecto.dayId, dayNumber: dia?.dayNumber ?? porDefecto.dayNumber, stopName: parada?.nombre ?? null }
}
