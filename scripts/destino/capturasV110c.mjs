// V110c: capturas (iPhone 390 x 844) de los resúmenes nuevos: día lleno, día flojo, viaje (Roma y Lanzarote). Datos de EJEMPLO (demo de logros; sin Supabase). Un Chrome, cerrado al acabar.
//   node scripts/destino/capturasV110c.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { abrirResumen } from './_datosV84.mjs'
import { diaLlenoRoma, diaFlojoRoma, viajeRoma, diaLlenoLanzarote, viajeLanzarote, FOTOS } from './_datosV110c.mjs'
const CAP = path.resolve('docs/dias/V110c_capturas')
fs.mkdirSync(CAP, { recursive: true })
const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', ancho: 390, alto: 844 })
try {
  for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__momentos === 'object'").catch(() => false)); i++) await a.esp(500)
  await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
  await a.evaluar('window.__rutaPrueba().then(() => true)')
  for (let i = 0; i < 90 && !(await a.evaluar("window.__imp('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))").catch(() => false)); i++) await a.esp(1000)
  // Un día de la ruta de prueba: así salen las cifras reales del día y «Mañana».
  const iso = await a.evaluar("window.__imp('/src/store/useRouteStore.ts').then(async (m) => { const t = await window.__imp('/src/lib/tarjetasDePropuesta.ts'); const r = m.useRouteStore.getState().route; return r ? t.fechaDelDia(r, r.days[1] ?? r.days[0]) : null })")
  const cerrar = async () => { await a.evaluar("window.__momentos.cerrar(); true"); await a.esp(500) }
  const foto = async (nombre, abajo = false) => {
    await a.evaluar(`(() => { const h = document.querySelector('[data-resumen-cuerpo]'); if (h) h.scrollTo(0, ${abajo ? 99999 : 0}); return true })()`)
    await a.esp(700)
    await a.captura(path.join(CAP, `${nombre}.jpg`))
  }
  const casos = [
    ['A_dia_lleno_roma', diaLlenoRoma(), { fotos: FOTOS.concat(FOTOS), fotosTotal: 9 }, 'dia'],
    ['B_dia_flojo_roma', diaFlojoRoma(), { fotos: [] }, 'dia'],
    ['C_viaje_roma', viajeRoma(), { fotos: FOTOS.concat(FOTOS), fotosTotal: 26 }, 'viaje'],
    ['L_dia_lanzarote', diaLlenoLanzarote(), { fotos: FOTOS.slice(0, 3) }, 'dia'],
    ['L_viaje_lanzarote', viajeLanzarote(), { fotos: FOTOS.slice(0, 2), fotosTotal: 2 }, 'viaje'],
  ]
  for (const [id, datos, op, tipo] of casos) {
    await cerrar()
    if (iso && tipo === 'dia') datos.estado.viaje.fin = iso
    await abrirResumen(a, datos, { tipo, ...op })
    await a.esp(4200)
    await foto(id)
    await foto(`${id}_abajo`, true)
    console.log('captura', id)
  }
  await cerrar()
} catch (e) {
  console.log('ERROR', e?.message ?? e)
} finally {
  a.cerrar()
}
process.exit(0)
