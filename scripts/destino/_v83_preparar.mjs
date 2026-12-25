// V83: lo común de las capturas y de pruebaV83 en la app: abre la demo de logros (sin tocar Supabase), crea viajes de prueba con ORIGEN y destinos reales (las coordenadas de cada ciudad) y abre el Perfil.
import { abrirApp } from './_enLaApp.mjs'

export const APP = process.env.APP_URL ?? 'http://localhost:5173'

/** Viajes de ejemplo: origen, destino(s) con sus coordenadas, y el día de inicio respecto a hoy (negativo = ya empezó). */
export const CIUDADES = {
  Barcelona: { lat: 41.3851, lng: 2.1734, pais: 'es' },
  Madrid: { lat: 40.4168, lng: -3.7038, pais: 'es' },
  Roma: { lat: 41.9028, lng: 12.4964, pais: 'it' },
  Florencia: { lat: 43.7696, lng: 11.2558, pais: 'it' },
  Lanzarote: { lat: 29.0469, lng: -13.59, pais: 'es' },
  'Nueva York': { lat: 40.7128, lng: -74.006, pais: 'us' },
  Estambul: { lat: 41.0082, lng: 28.9784, pais: 'tr' },
  Sevilla: { lat: 37.3891, lng: -5.9845, pais: 'es' },
}
/** [id, origen, [destinos], inicio (días desde hoy), duración en días] */
export const VIAJES_DE_EJEMPLO = [
  ['v-roma-1', 'Barcelona', ['Roma'], -200, 4],
  ['v-roma-2', 'Barcelona', ['Roma'], -30, 4],
  ['v-nueva-york', 'Barcelona', ['Nueva York'], -120, 6],
  ['v-estambul', 'Madrid', ['Estambul'], -90, 5],
  ['v-lanzarote', 'Barcelona', ['Lanzarote'], -1, 5],
  ['v-sevilla', 'Madrid', ['Sevilla'], -60, 3],
  ['v-proximo', 'Barcelona', ['Florencia'], 40, 4],
]

export async function preparar({ ruta = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho = 390, alto = 844 } = {}) {
  const app = await abrirApp(APP, { ancho, alto, ruta })
  const ev = (js) => app.evaluar(js)
  const esperar = async (js, intentos = 40, ms = 400) => {
    for (let i = 0; i < intentos; i++) {
      if (await ev(js).catch(() => false)) return true
      await app.esp(ms)
    }
    return false
  }
  for (let i = 0; i < 120 && !(await ev("Boolean(document.querySelector('[data-primera-pantalla]'))").catch(() => false)); i++) await app.esp(500)
  for (let i = 0; i < 60 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
  await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  await ev('window.__rutaPrueba().then(() => true)')
  await esperar("__imp('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))", 90, 1000)
  await app.esp(3000)
  for (let i = 0; i < 6; i++) {
    const hecho = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!hecho) break
    await app.esp(700)
  }
  await ev("window.__miPerfil.getState().poner({ nombre: 'Eric' }); true")
  // Sin viajes y con cuenta, la app arranca en el Perfil (primera vez): se cierra, para que la prueba lo abra de cero con sus datos.
  await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
  return { app, ev, esperar }
}

/** Pone en el móvil los viajes de ejemplo (copias del viaje de pruebas con otro origen, destino y fechas). `lista`: como VIAJES_DE_EJEMPLO; [] = sin viajes. */
// `hoyDeLaApp`: las fechas se cuentan desde el «hoy» simulado de la app (la ruta de prueba lo fija en el 17-oct-2026); sin ella, desde la fecha real.
export async function ponerViajes({ ev, app }, lista = VIAJES_DE_EJEMPLO, { hoyDeLaApp = false } = {}) {
  await ev(`Promise.all([__imp('/src/store/useRouteStore.ts'), __imp('/src/store/useSyncStore.ts'), __imp('/src/components/sync/TripSync.tsx')]).then(([r, s, t]) => {
    const CIUDADES = ${JSON.stringify(CIUDADES)}
    const base = t.buildTripPayload()
    const simulado = ${hoyDeLaApp} ? r.useRouteStore.getState().dev_simulated_today_iso : null
    const hoy = simulado ? new Date(simulado + 'T12:00:00') : new Date()
    const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    const mas = (n) => new Date(hoy.getTime() + n * 86400000)
    const crear = ([id, origen, destinos, ini, dias]) => {
      const dia0 = base.route.days[0]
      const days = destinos.map((c, i) => ({ ...dia0, id: id + '-d' + i, dayNumber: i + 1, city: c, countryCode: CIUDADES[c].pais, stops: [0, 1, 2].map((k) => ({ ...dia0.stops[0], id: id + '-s' + i + '-' + k, name: c, checkedInAt: '2026-01-01T10:00:00Z', coordinates: { lat: CIUDADES[c].lat, lng: CIUDADES[c].lng } })) })) // (V97a) 3 paradas vistas por viaje: los km de un viaje las piden
      const o = CIUDADES[origen]
      return { ...base, id, route: { ...base.route, id, destination: destinos[0], days, answers: { ...base.route.answers, dateRange: { start: iso(mas(ini)), end: iso(mas(ini + dias)) }, originPlace: { name: origen, fullName: origen + ', ' + o.pais, coordinates: { lat: o.lat, lng: o.lng }, countryCode: o.pais } }, ligero: undefined }, generationState: null }
    }
    s.useSyncStore.getState().setSavedTrips(${JSON.stringify(lista)}.map(crear))
    return true
  })`)
  await app.esp(1500)
}

export async function abrirPerfil({ ev, esperar, app }) {
  await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().abrir(); return true })")
  await esperar("Boolean(document.querySelector('[data-vitrina-del-perfil]'))", 60, 300)
  await app.esp(1500)
}
