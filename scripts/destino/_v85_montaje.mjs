// V85: lo común de las capturas y de pruebaV85 en la app: abre la demo de logros (sin tocar Supabase) y deja abierto el pasaporte o el mapa plano, con el tamaño de pantalla pedido.
import { abrirApp } from './_enLaApp.mjs'

export const APP = process.env.APP_URL ?? 'http://localhost:5199'
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0'

/** Países de ejemplo con SUS destinos (como los de Design): España con cuatro y Lanzarote lejos, Italia con Roma, Reino Unido, Estados Unidos y Japón (los viajes reales de Eric no se pueden leer desde aquí). */
export const EXTRA_COMO_DESIGN = [
  { pais: 'España', entrada: '2026-11-08', sellos: [['barcelona', 'Barcelona', '2026-03-10'], ['madrid', 'Madrid', '2026-05-10'], ['sevilla', 'Sevilla', '2026-06-10'], ['lanzarote', 'Lanzarote', '2026-11-08']] },
  { pais: 'Reino Unido', sellos: [['londres', 'Londres', '2026-02-02']] },
  { pais: 'Estados Unidos', sellos: [['nueva-york', 'Nueva York', '2026-04-02']] },
  { pais: 'Japón', sellos: [['tokio', 'Tokio', '2026-07-02']] },
]

export async function abrir({ ancho = 844, alto = 390, escala = 2, extra = null, pantalla = 'mapa_plano' } = {}) {
  const app = await abrirApp(APP, { ancho, alto, escala, ruta: RUTA })
  const ev = (js) => app.evaluar(js)
  for (let i = 0; i < 120 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
  await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  if (extra) await ev(`window.__demoMundo = { paginasExtra: ${JSON.stringify(extra)} }; true`)
  const t0 = Date.now()
  await ev(`__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: ${JSON.stringify(pantalla)} }); return true })`)
  return { app, ev, t0 }
}
export const esperar = async (app, ev, js, intentos = 60, ms = 250) => {
  for (let i = 0; i < intentos; i++) {
    if (await ev(js).catch(() => false)) return true
    await app.esp(ms)
  }
  return false
}
