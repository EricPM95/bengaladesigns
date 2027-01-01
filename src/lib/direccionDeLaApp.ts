/**
 * (V134a) LA DIRECCIÓN DE LA APP, en un solo sitio. En la web, la de la propia página (no cambia nada). Dentro de la app de las tiendas (Capacitor) la página
 * vive en el móvil (`https://localhost` en Android, `capacitor://localhost` en el iPhone): ahí `/api` y los enlaces que se comparten salen a jutrip.app.
 * Capacitor pone `window.Capacitor` antes que la app; no se importa nada, así la web no carga ni un byte más.
 */
export const ORIGEN_PUBLICADO = 'https://jutrip.app'

export function enAppNativa(): boolean {
  try {
    return Boolean((globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
  } catch {
    return false
  }
}

/** Para los enlaces que salen de la app (invitar, compartir, el enlace del email). */
export function origenPublico(): string {
  if (enAppNativa() || typeof window === 'undefined') return ORIGEN_PUBLICADO
  return window.location.origin
}

/** `/api/…` → en la app, `https://jutrip.app/api/…`; en la web, tal cual. */
export function direccionDeApi(url: string): string {
  return enAppNativa() && url.startsWith('/api/') ? ORIGEN_PUBLICADO + url : url
}
