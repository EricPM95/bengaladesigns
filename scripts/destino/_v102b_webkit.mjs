// (V102b §5) Las hojas con casilla de texto en el motor de Safari (WebKit, iPhone a 390 px) con el teclado SIMULADO (la vista visible, 336 px más baja). Contra el Vite que ya esté encendido; sin Supabase.
// node scripts/destino/_v102b_webkit.mjs
import path from 'node:path'
import { abrirEnSafari } from './_webkit.mjs'

const OUT = path.resolve('docs/dias/V102b_capturas')
const t = await abrirEnSafari({ base: process.env.APP_URL ?? 'http://localhost:5173' })
const { pagina, ev, esp, errores } = t
let fallos = 0
const mira = (ok, texto, dato = '') => {
  if (!ok) fallos++
  console.log(`${ok ? 'ok  ' : 'FALLA'} ${texto}${dato ? ' · ' + dato : ''}`)
}
const caja = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) } })()`)
const alto = await ev('window.innerHeight')
const visible = alto - 336
const dentro = (c) => Boolean(c) && c.top >= 0 && c.bottom <= visible + 1
const sacarTeclado = (sel) => ev(`(() => { const vv = window.visualViewport; Object.defineProperty(vv, 'height', { configurable: true, get: () => window.innerHeight - 336 }); Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => 0 }); document.querySelector(${JSON.stringify(sel)}).focus(); vv.dispatchEvent(new Event('resize'));
  const d = document.createElement('div'); d.id = '__teclado'; d.textContent = 'TECLADO (simulado)'; d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:336px;background:#c9ccd3;z-index:99999;display:flex;align-items:center;justify-content:center;font:600 16px sans-serif'; document.body.appendChild(d); return true })()`)
const guardarTeclado = () => ev("(() => { document.getElementById('__teclado')?.remove(); const vv = window.visualViewport; delete vv.height; delete vv.offsetTop; document.activeElement?.blur(); vv.dispatchEvent(new Event('resize')); return true })()")

try {
  // 1. «Unirme con un código» (la MISMA hoja desde «Origen Destino», el [+] del Perfil y Ajustes).
  await ev("__imp('/src/store/useUnirseUi.ts').then((m) => { m.useUnirseUi.getState().abrir(); return true })")
  await pagina.waitForSelector('[data-hoja-unirse]', { timeout: 60000 })
  await esp(900)
  mira(await ev("!document.activeElement?.matches('[data-campo-codigo]')"), 'unirme: el teclado NO sale solo (la casilla no tiene el foco al abrir)')
  await pagina.screenshot({ path: path.join(OUT, 'webkit390_unirme_al_abrir.png') })
  await sacarTeclado('[data-campo-codigo]')
  await esp(900)
  const casilla = await caja('[data-campo-codigo]')
  const boton = await caja('[data-unirme-codigo]')
  mira(dentro(casilla), 'unirme con teclado: la casilla a la vista', JSON.stringify(casilla) + ' de 0 a ' + visible)
  mira(dentro(boton), 'unirme con teclado: el botón a la vista', JSON.stringify(boton))
  await pagina.screenshot({ path: path.join(OUT, 'webkit390_unirme_con_teclado.png') })
  await guardarTeclado()
  await ev("__imp('/src/store/useUnirseUi.ts').then((m) => { m.useUnirseUi.getState().cerrar(); return true })")
  await esp(700)

  // 2. Las piezas de hoja comunes, con una casilla al final: Modal (reservas de coche, seguro y transporte) y las demás.
  for (const nombre of ['Modal', 'Hoja', 'HojaOpciones', 'HojaAbajo', 'HojaV2']) {
    await ev(`window.__hojasPrueba.abrir(${JSON.stringify(nombre)}); true`)
    await esp(900)
    await ev("(() => { const b = document.querySelector('[data-prueba-cerrar]'); const i = document.createElement('input'); i.id = '__casilla'; i.style.cssText = 'display:block;height:44px;width:100%;border:1px solid #333'; b.parentElement.insertBefore(i, b); return true })()")
    await sacarTeclado('#__casilla')
    await esp(900)
    const c = await caja('#__casilla')
    const b = await caja('[data-prueba-cerrar]')
    mira(dentro(c) && dentro(b), `${nombre} con teclado: casilla y botón a la vista`, JSON.stringify({ casilla: c, boton: b }))
    await guardarTeclado()
    await ev('window.__hojasPrueba.cerrar(); true')
    await esp(600)
  }
} finally {
  mira(errores.length === 0, 'sin errores de página', errores.slice(0, 3).join(' | '))
  await t.cerrar()
}
console.log(`\n_v102b_webkit: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
