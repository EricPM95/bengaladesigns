/**
 * (V136a) DESDE DESARROLLO NO SE HABLA CON MAPBOX (`*.mapbox.com`), salvo con el interruptor `PERMITIR_MAPBOX_REAL=1`
 * (en el servidor, las pruebas y los scripts) o `VITE_PERMITIR_MAPBOX_REAL=1` (en el cliente; `vite.config.ts` lo pone solo si está el otro).
 * Producción no cambia: en el cliente solo actúa con `import.meta.env.DEV`; en el servidor, con `NODE_ENV !== 'production'` y sin `VERCEL`.
 * Pura y sin leer ningún .env. Peticiones: ninguna (las impide).
 */
export const AVISO_MAPBOX = 'Desarrollo: Mapbox está BLOQUEADO (cada petición se paga). Si hace falta de verdad, arranca con PERMITIR_MAPBOX_REAL=1.'

export function esMapbox(url) {
  try {
    const host = new URL(String(url), 'http://localhost').hostname.toLowerCase()
    return host === 'mapbox.com' || host.endsWith('.mapbox.com')
  } catch {
    return false
  }
}

/** Para el contador: qué clase de petición es. */
export function tipoDeMapbox(url) {
  const u = String(url)
  if (u.includes('/directions/')) return 'Directions'
  if (u.includes('/geocoding/') || u.includes('/search/')) return 'Geocoding'
  if (u.includes('/static/')) return 'Imágenes'
  if (/\/styles\/v1\/[^/]+\/[^/?]+\?/.test(u)) return 'Mapas'
  return 'Otras'
}

let avisado = false

/** En el servidor y en los scripts: ¿hay que dejar de pedir? (avisa una vez). */
export function mapboxBloqueado(env = process.env, aviso = (t) => console.warn(t)) {
  const bloqueado = env.NODE_ENV !== 'production' && !env.VERCEL && env.PERMITIR_MAPBOX_REAL !== '1'
  if (bloqueado && !avisado) {
    avisado = true
    aviso(AVISO_MAPBOX)
  }
  return bloqueado
}
