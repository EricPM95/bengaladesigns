// V87: capturas en modo iPhone (390 de ancho) del probador de Reorganizar (/admin/reorganizar): el último día con vuelo a las 15:30 y a las 17:30 en Lanzarote y Roma, y el primer día de Roma con el Free Tour reservado a las 10:00.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/capturasV87_probador.mjs
// Un Chrome, cerrado al acabar. Ninguna petición a Supabase (solo la API del motor). Escribe docs/dias/V87_capturas/probador_*.jpg y _textos_probador.json.
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

const CAP = path.resolve('docs/dias/V87_capturas')
fs.mkdirSync(CAP, { recursive: true })
const BASE = process.env.APP_URL ?? 'http://localhost:5173'
const CASOS = [
  { id: 'free_tour_10_roma', url: 'destino=Roma&dias=3&ft=10:00&probar=1', fila: 'primero' },
  { id: 'lanzarote_1530', url: 'destino=Lanzarote&dias=6&llegada=14:00&salida=15:30&probar=1', fila: 'ultimo' },
  { id: 'lanzarote_1730', url: 'destino=Lanzarote&dias=6&llegada=14:00&salida=17:30&probar=1', fila: 'ultimo' },
  { id: 'roma_1530', url: 'destino=Roma&dias=4&llegada=14:00&salida=15:30&probar=1', fila: 'ultimo' },
  { id: 'roma_1730', url: 'destino=Roma&dias=4&llegada=14:00&salida=17:30&probar=1', fila: 'ultimo' },
]
const quiero = (process.argv[2] ?? CASOS.map((c) => c.id).join(',')).split(',')
const textos = {}
const a = await abrirApp(BASE, {
  ruta: '/admin/reorganizar?logrosDemo=1',
  ancho: 390,
  alto: 2400,
  sinEsperarRuta: true,
  antes: `const f0 = window.fetch.bind(window); window.fetch = (u, o) => (String(u && u.url ? u.url : u).includes('/api/admin/inicio') ? Promise.resolve(new Response(JSON.stringify({ ok: true, reportes_nuevos: 0, fotos_por_aprobar: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } })) : f0(u, o))`,
})
try {
  for (const c of CASOS.filter((x) => quiero.includes(x.id))) {
    await a.cdp('Page.navigate', { url: `${BASE}/admin/reorganizar?logrosDemo=1&${c.url}` })
    let linea = ''
    for (let i = 0; i < 300; i++) {
      await a.esp(1000)
      linea = await a.evaluar("document.querySelector('[data-probador=\"linea-del-motor\"]')?.innerText ?? ''").catch(() => '')
      if (linea.length > 10) break
    }
    await a.esp(3000)
    textos[c.id] = await a.evaluar(`(() => { const f = document.querySelector('[data-probador-fila="${c.fila}"]'); return f ? f.innerText.replace(/\s+/g, ' ').slice(0, 2500) : '' })()`)
    await a.evaluar(`(() => { const f = document.querySelector('[data-probador-fila="${c.fila}"]'); if (f) f.scrollIntoView({ block: 'start' }); return true })()`)
    await a.esp(1200)
    await a.captura(path.join(CAP, `probador_${c.id}.jpg`))
    console.log(c.id, linea.slice(0, 100))
  }
} finally {
  fs.writeFileSync(path.join(CAP, '_textos_probador.json'), JSON.stringify(textos, null, 1))
  a.cerrar()
}
process.exit(0)
