/** (V136a) Se importa ANTES que nada (main.tsx): si `fetch` ya no es el del navegador, lo ha cambiado una prueba para contestar ella las búsquedas de Mapbox. */
export const CAMBIADO_POR_UNA_PRUEBA = import.meta.env.DEV && !String(window.fetch).includes('[native code]')
