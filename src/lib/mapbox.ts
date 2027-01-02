/** (V136a) La clave de Mapbox del cliente. En desarrollo, sin `VITE_PERMITIR_MAPBOX_REAL=1`, está BLOQUEADO: nada pide a `*.mapbox.com` y los mapas son un recuadro gris (`dev/mapboxDeMentira.ts`). En producción no cambia nada. */
export const MAPBOX_BLOQUEADO = Boolean(import.meta.env?.DEV) && import.meta.env?.VITE_PERMITIR_MAPBOX_REAL !== '1'
const LA_DE_VERDAD = import.meta.env?.VITE_MAPBOX_TOKEN as string | undefined
/** Para lo que se pide con `fetch` (direcciones y búsquedas). Bloqueado: una de mentira; la petición se corta en `dev/contadorDeMapbox.ts` antes de salir. */
export const TOKEN_DE_PETICIONES: string | undefined = MAPBOX_BLOQUEADO ? 'desarrollo-sin-mapbox' : LA_DE_VERDAD
/** Para las imágenes fijas (`<img>`, que no pasa por `fetch`). Bloqueado: no hay. */
export const TOKEN_DE_IMAGENES: string | undefined = MAPBOX_BLOQUEADO ? undefined : LA_DE_VERDAD
