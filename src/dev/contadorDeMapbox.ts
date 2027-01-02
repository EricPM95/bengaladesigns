/** (V136a) Solo en desarrollo: corta lo que quisiera salir a Mapbox y cuenta las peticiones (aviso en la consola cada minuto; `window.__mapboxContador`). No hace ninguna petición. */
import { AVISO_MAPBOX, esMapbox, tipoDeMapbox } from '../../shared/dev/sinMapboxReal.js'
import { MAPBOX_BLOQUEADO } from '../lib/mapbox'
import { respuestaDeLugares } from './lugaresDeDesarrollo'
// Si una prueba contesta ella, no se le quita la palabra (el Chrome de prueba corta lo que quisiera salir).
import { CAMBIADO_POR_UNA_PRUEBA } from './fetchAlArrancar'

const cuenta: Record<string, number> = { Directions: 0, Geocoding: 0, Mapas: 0, Imágenes: 0, Otras: 0 }
const total = () => Object.values(cuenta).reduce((a, b) => a + b, 0)

export function instalarContadorDeMapbox(): void {
  ;(window as unknown as { __mapboxContador?: typeof cuenta }).__mapboxContador = cuenta
  const base = window.fetch.bind(window)
  let avisado = false
  window.fetch = (entrada, init) => {
    const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url
    // Con `fetch` cambiado por una prueba: contesta ella; lo que deje pasar (y el Chrome corta) lo contesta la lista corta.
    if (MAPBOX_BLOQUEADO && esMapbox(url) && CAMBIADO_POR_UNA_PRUEBA) {
      return base(entrada, init).catch((e) => {
        const lista = respuestaDeLugares(url)
        if (lista) return new Response(JSON.stringify(lista), { headers: { 'Content-Type': 'application/json' } })
        throw e
      })
    }
    if (MAPBOX_BLOQUEADO && esMapbox(url)) {
      // El buscador de lugares contesta con la lista corta de desarrollo; lo demás, como sin red.
      const lugares = respuestaDeLugares(url)
      if (lugares) return Promise.resolve(new Response(JSON.stringify(lugares), { headers: { 'Content-Type': 'application/json' } }))
      if (!avisado) console.warn(AVISO_MAPBOX)
      avisado = true
      return Promise.reject(new TypeError('Mapbox bloqueado en desarrollo (PERMITIR_MAPBOX_REAL=1 para permitirlo)'))
    }
    return base(entrada, init)
  }
  // Lo que de verdad ha salido (fetch, imágenes y mapas), lo dice el propio navegador.
  new PerformanceObserver((lista) => {
    for (const e of lista.getEntries()) if (esMapbox(e.name)) cuenta[tipoDeMapbox(e.name)] += 1
  }).observe({ type: 'resource', buffered: true })
  window.setInterval(() => {
    console.info(`Mapbox: ${total()} peticiones (Directions ${cuenta.Directions} · Geocoding ${cuenta.Geocoding} · Mapas ${cuenta.Mapas} · Imágenes ${cuenta.Imágenes})`)
  }, 60_000)
}
