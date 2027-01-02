import type { Coordinates } from './types'
import { MAPBOX_BLOQUEADO, TOKEN_DE_PETICIONES as MAPBOX_TOKEN } from './mapbox'
import { tramoSabido } from './tramoSabido'

export type RoutingProfile = 'walking' | 'driving'

export interface RoutedDistance {
  meters: number
  minutes: number
}

interface DirectionsResponse {
  routes?: { distance: number; duration: number }[]
}

function cacheKey(profile: RoutingProfile, a: Coordinates, b: Coordinates): string {
  const round = (n: number) => n.toFixed(5)
  return `${profile}:${round(a.lat)},${round(a.lng)}:${round(b.lat)},${round(b.lng)}`
}

// (V136a) Lo preguntado se guarda en el móvil 30 días (clave: modo y par de puntos a 5 decimales), como mucho 500 tramos: abrir el día otra vez no vuelve a preguntar.
const GUARDADOS = 'jutrip:tramos'
const DIAS_30 = 30 * 24 * 3600 * 1000
type Guardado = Record<string, [number, number, number]>

function leerGuardados(): Guardado {
  try {
    return JSON.parse(localStorage.getItem(GUARDADOS) ?? '{}') as Guardado
  } catch {
    return {}
  }
}

function guardar(clave: string, d: RoutedDistance): void {
  try {
    const todo = leerGuardados()
    todo[clave] = [d.meters, d.minutes, Date.now()]
    const vivos = Object.entries(todo).filter(([, v]) => Date.now() - v[2] < DIAS_30).sort((x, y) => y[1][2] - x[1][2]).slice(0, 500)
    localStorage.setItem(GUARDADOS, JSON.stringify(Object.fromEntries(vivos)))
  } catch {
    // Sin sitio en el móvil: se preguntará otra vez.
  }
}

async function buscarTramo(profile: RoutingProfile, a: Coordinates, b: Coordinates, signal?: AbortSignal): Promise<RoutedDistance | null> {
  const sabido = await tramoSabido(profile, a, b)
  if (sabido) return sabido
  const clave = cacheKey(profile, a, b)
  const g = leerGuardados()[clave]
  if (g && Date.now() - g[2] < DIAS_30) return { meters: g[0], minutes: g[1] }
  const preguntado = await fetchRoute(profile, a, b, signal)
  if (preguntado) guardar(clave, preguntado)
  return preguntado
}

// Mapbox Directions: UNA petición por tramo que no esté en la matriz ni guardado (~1 KB). Gratis 100.000 al mes; después, unos 2 $ cada 1.000.
async function fetchRoute(profile: RoutingProfile, a: Coordinates, b: Coordinates, signal?: AbortSignal): Promise<RoutedDistance | null> {
  // (Solo en desarrollo, bloqueado) lo que se le habría preguntado a Mapbox, para poder medirlo sin gastar (pruebaV136a medir).
  if (MAPBOX_BLOQUEADO) ((window as unknown as { __tramosAMapbox?: Set<string> }).__tramosAMapbox ??= new Set()).add(cacheKey(profile, a, b))
  if (!MAPBOX_TOKEN) return null
  try {
    const url = new URL(`https://api.mapbox.com/directions/v5/mapbox/${profile}/${a.lng},${a.lat};${b.lng},${b.lat}`)
    url.searchParams.set('access_token', MAPBOX_TOKEN)
    url.searchParams.set('overview', 'false')
    url.searchParams.set('alternatives', 'false')

    const response = await fetch(url.toString(), { signal })
    if (!response.ok) return null

    const data = (await response.json()) as DirectionsResponse
    const route = data.routes?.[0]
    if (!route) return null

    return { meters: Math.round(route.distance), minutes: Math.max(1, Math.round(route.duration / 60)) }
  } catch {
    return null
  }
}

// Cacheado en memoria por (perfil, par de coordenadas) — misma sesión, mismo par de puntos nunca
// repite la llamada a la API, sea que lo pida un solo conector o varios renders del mismo.
const cache = new Map<string, Promise<RoutedDistance | null>>()

/** Distancia/tiempo real vía Mapbox Directions API (mismo proveedor/token que el resto de la app — geocoding, Search Box, mapas). null si falla (sin token, sin red, sin ruta encontrada) — quien llama decide el fallback. */
export function getRoutedDistance(profile: RoutingProfile, a: Coordinates, b: Coordinates, signal?: AbortSignal): Promise<RoutedDistance | null> {
  const key = cacheKey(profile, a, b)
  const cached = cache.get(key)
  if (cached) return cached

  const pending = buscarTramo(profile, a, b, signal)
  cache.set(key, pending)
  // Si falla, no dejamos el fallo cacheado para siempre — un reintento posterior (otro conector,
  // otro render) puede volver a intentarlo en vez de quedarse con `null` cacheado indefinidamente.
  pending.then((result) => {
    if (result === null) cache.delete(key)
  })
  return pending
}
