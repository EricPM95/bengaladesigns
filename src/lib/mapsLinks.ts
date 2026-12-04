import type { TransportMode } from './mockDayDetail'

/**
 * App web (no nativa) — no se puede invocar el selector nativo "Open in Maps" de iOS, así que se
 * muestran dos botones propios ("Abrir en Apple Maps" / "Abrir en Google Maps"), cada uno con su
 * propio enlace; el sistema operativo abre la app correspondiente si está instalada, la web si no.
 */

const APPLE_MAPS_DIRFLG: Record<TransportMode, string> = {
  driving: 'd',
  walking: 'w',
  transit: 'r',
}

export function buildAppleMapsUrl(origin: string, destination: string, mode: TransportMode): string {
  const params = new URLSearchParams({ saddr: origin, daddr: destination, dirflg: APPLE_MAPS_DIRFLG[mode] })
  return `https://maps.apple.com/?${params.toString()}`
}

export function buildGoogleMapsUrl(origin: string, destination: string, mode: TransportMode): string {
  const params = new URLSearchParams({ api: '1', origin, destination, travelmode: mode })
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

/** Modo Hoy — "Cómo llegar" desde donde está el viajero AHORA (sin `saddr`/`origin`, ambas apps usan la ubicación actual del dispositivo por defecto). */
export function buildAppleMapsUrlFromHere(destination: string, enCoche = false): string {
  const params = new URLSearchParams({ daddr: destination, dirflg: enCoche ? 'd' : 'w' })
  return `https://maps.apple.com/?${params.toString()}`
}

/** Abre un enlace de mapa en otra pestaña (un enlace que se pulsa, sin `window.open`: estos enlaces no llevan código de afiliado ni de campaña). */
export function abrirMapaEnOtraPestana(url: string): void {
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.click()
}

export function buildGoogleMapsUrlFromHere(destination: string, enCoche = false): string {
  const params = new URLSearchParams({ api: '1', destination, travelmode: enCoche ? 'driving' : 'walking' })
  return `https://www.google.com/maps/dir/?${params.toString()}`
}

/** Abre el mapa del propio móvil (el de Apple en iPhone y iPad, el de Google en el resto) con la ruta desde donde esté el viajero hasta ese punto. */
export function abrirComoLlegar(destino: string, enCoche = false): void {
  const esApple = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)
  abrirMapaEnOtraPestana(esApple ? buildAppleMapsUrlFromHere(destino, enCoche) : buildGoogleMapsUrlFromHere(destino, enCoche))
}

/** HOY, el día de vuelta: [Cómo llegar] al aeropuerto, la estación o el puerto (Google Maps, en transporte público, desde donde esté el viajero). Solo lleva el punto, nunca una hora. */
export function buildGoogleMapsUrlToPlaceTransit(destination: string): string {
  const params = new URLSearchParams({ api: '1', destination, travelmode: 'transit' })
  return `https://www.google.com/maps/dir/?${params.toString()}`
}
