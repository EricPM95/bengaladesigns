// V84: capturas de la app (iPhone 390 x 844) del resumen del día (R1, R1b, R2, R3) y del viaje (Roma y Lanzarote). Datos de EJEMPLO (la demo de logros; no toca Supabase). Un Chrome, cerrado al acabar.
//   node scripts/destino/capturasV84_resumenes.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { ROMA, LANZAROTE, conCuentas, unaSolaCosa, sinNada, abrirResumen } from './_datosV84.mjs'
const CAP = path.resolve('docs/dias/V84_capturas')
fs.mkdirSync(CAP, { recursive: true })
const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', ancho: 390, alto: 844 })
try {
  for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__momentos === 'object'").catch(() => false)); i++) await a.esp(500)
  await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  const cerrar = async () => { await a.evaluar("window.__momentos.cerrar(); true"); await a.esp(500) }
  const foto = async (nombre, scroll = false) => {
    if (scroll) await a.evaluar("(() => { const h = document.querySelector('[data-resumen-hoja]'); if (h) h.scrollTo(0, 99999); return true })()")
    await a.esp(700)
    await a.captura(path.join(CAP, `${nombre}_app.jpg`))
  }
  const casos = [
    ['R1', () => abrirResumen(a, conCuentas(ROMA), { fotosTotal: 9 })],
    ['R1b', () => abrirResumen(a, unaSolaCosa(), { fotos: [] })],
    ['R2', () => abrirResumen(a, conCuentas(ROMA), { manana: true, fotosTotal: 9 })],
    ['R3', () => abrirResumen(a, sinNada(), { fotosTotal: 9 })],
    ['L2', () => abrirResumen(a, conCuentas(LANZAROTE), { fotos: [] })],
  ]
  for (const [id, abrir] of casos) {
    await cerrar()
    await abrir()
    await a.esp(3800)
    await foto(id)
    if (id === 'R1') await foto('R1_abajo', true)
    console.log('captura', id)
  }
  await cerrar()
  await abrirResumen(a, ROMA, { tipo: 'viaje', fotosTotal: 43 })
  await a.esp(4000)
  await foto('viaje_roma')
  await foto('viaje_roma_abajo', true)
  await cerrar()
  await abrirResumen(a, LANZAROTE, { tipo: 'viaje', fotos: [], })
  await a.esp(4000)
  await foto('viaje_lanzarote')
  await foto('viaje_lanzarote_abajo', true)
  await cerrar()
} catch (e) {
  console.log('ERROR', e?.message ?? e)
} finally {
  a.cerrar()
}
process.exit(0)
