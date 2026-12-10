// (V98b) Capturas a 390 px de cada fila de «Todos mis logros», cada página de «Mi colección» y las páginas de Roma y Lanzarote. Uso: node scripts/destino/_capturasV98b.mjs antes|despues
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
const APP = process.env.APP_URL ?? 'http://localhost:5199'
const pre = process.argv[2] ?? 'antes'
const DIR = 'docs/dias/V98b_capturas'
fs.mkdirSync(DIR, { recursive: true })
const AP = "import('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0', ancho: 390, alto: 844 })
const abrir = (p) => a.evaluar(`${AP}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
try {
  await a.hasta("typeof window.__momentos === 'object'", { segundos: 200 })
  await abrir({ t: 'mi_coleccion' })
  await a.hasta("document.querySelectorAll('[data-chapa-igual]').length > 6", { segundos: 60 })
  await a.esp(4500)
  const n = await a.evaluar("document.querySelectorAll('[data-pagina-de-coleccion]').length")
  // página alta para que quepa entera
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 1400, deviceScaleFactor: 1, mobile: true })
  await a.esp(800)
  for (let i = 0; i < n; i++) {
    await a.evaluar(`(() => { const p = document.querySelectorAll('[data-pagina-de-coleccion]')[${i}].parentElement; p.parentElement.scrollLeft = p.clientWidth * ${i}; return true })()`)
    await a.esp(900)
    await a.captura(`${DIR}/${pre}_coleccion_${i + 1}.jpg`, 85)
  }
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await abrir({ t: 'todos' })
  await a.esp(2500)
  await a.evaluar("[...document.querySelectorAll('button')].find((b) => /Todos mis logros/.test(b.textContent))?.click(); true")
  await a.hasta("document.querySelectorAll('[data-tarjeta-de-viajero]').length > 3", { segundos: 60 })
  await a.esp(4500)
  const grupos = JSON.parse(await a.evaluar("JSON.stringify([...document.querySelectorAll('[data-grupo]')].map((g) => g.getAttribute('data-grupo')))"))
  for (const g of grupos) {
    const paginas = await a.evaluar(`(() => { const f = document.querySelector('[data-grupo="${g}"] [data-fila-de-viajero]'); f.scrollIntoView({ block: 'center' }); return Math.ceil((f.scrollWidth - 120) / 328) })()`)
    for (let i = 0; i < paginas; i++) {
      await a.evaluar(`(() => { const f = document.querySelector('[data-grupo="${g}"] [data-fila-de-viajero]'); f.style.scrollSnapType = 'none'; f.scrollLeft = ${i} * 328; return true })()`)
      await a.esp(600)
      await a.captura(`${DIR}/${pre}_fila_${g}_${i + 1}.jpg`, 85)
    }
  }
  console.log('grupos', grupos.join(' '))
  await a.evaluar("document.querySelector('[data-zona-azul]')?.scrollIntoView({ block: 'start' }); true")
  await a.esp(1500)
  await a.captura(`${DIR}/${pre}_zona_azul.jpg`, 85)
  for (const destino of ['roma', 'lanzarote']) {
    await abrir({ t: 'destino', destino })
    await a.hasta("document.querySelectorAll('[data-coleccion-de-pagina]').length > 2", { segundos: 40 })
    await a.esp(3500)
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 2400, deviceScaleFactor: 1, mobile: true })
    await a.esp(1500)
    await a.captura(`${DIR}/${pre}_destino_${destino}.jpg`, 85)
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  }
} finally { a.cerrar() }
