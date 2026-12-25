// (V99b) El motor de Safari (WebKit) para las pruebas: la app en un iPhone emulado, con la demo de logros y SIN hablar con Supabase. Chrome no reproduce los fallos de dibujo de Safari.
// Playwright no está en el package.json (no hace falta en la app): se busca en node_modules y, si no, en %LOCALAPPDATA%/jutrip-pruebas/webkit. Para instalarlo allí:
//   cd %LOCALAPPDATA%/jutrip-pruebas/webkit && npm i playwright && npx playwright install webkit
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import os from 'node:os'

function cargarPlaywright() {
  const sitios = [process.cwd(), path.join(process.env.LOCALAPPDATA ?? os.homedir(), 'jutrip-pruebas', 'webkit')]
  for (const base of sitios) {
    if (!fs.existsSync(path.join(base, 'node_modules', 'playwright'))) continue
    return createRequire(path.join(base, 'x.js'))('playwright')
  }
  throw new Error('No encuentro Playwright (WebKit). Mira las instrucciones arriba de scripts/destino/_webkit.mjs.')
}

export async function abrirEnSafari({ base = process.env.APP_URL ?? 'http://localhost:5173', ruta = '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho = 390, alto = 844 } = {}) {
  const { webkit, devices } = cargarPlaywright()
  const navegador = await webkit.launch()
  const contexto = await navegador.newContext({ ...devices['iPhone 13'], viewport: { width: ancho, height: alto } })
  // Red de seguridad: este navegador NO habla con Supabase de verdad.
  await contexto.route(/supabase\.co/, (r) => r.abort())
  // (V118b) Como en _enLaApp.mjs: la ventana de la ubicación taparía las piezas que se miran; apagada salvo window.__conVentanaDeUbicacion.
  await contexto.addInitScript('if (!window.__conVentanaDeUbicacion) window.__sinVentanaDeUbicacion = true')
  const pagina = await contexto.newPage()
  const errores = []
  pagina.on('pageerror', (e) => errores.push(String(e)))
  const esp = (ms) => new Promise((r) => setTimeout(r, ms))
  const ev = (js) => pagina.evaluate(js)
  const esperar = async (js, intentos = 60, ms = 500) => {
    for (let i = 0; i < intentos; i++) {
      if (await ev(js).catch(() => false)) return true
      await esp(ms)
    }
    return false
  }
  await pagina.goto(base + ruta, { timeout: 240000 })
  await esperar("typeof window.__rutaPrueba === 'function'", 600)
  await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  await ev('window.__rutaPrueba().then(() => true)')
  await esperar("__imp('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))", 90, 1000)
  await esp(2500)
  for (let i = 0; i < 6; i++) {
    const hecho = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
    if (!hecho) break
    await esp(700)
  }
  await ev("window.__miPerfil.getState().poner({ nombre: 'Eric' }); true")
  return { pagina, navegador, ev, esp, esperar, errores, cerrar: () => navegador.close() }
}
