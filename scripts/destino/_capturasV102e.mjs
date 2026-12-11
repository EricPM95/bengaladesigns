// (V102e) Capturas a 390 px de 8 hojas, para comparar el título de antes y el de después.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/_capturasV102e.mjs antes|despues
// Crea un viaje a Lanzarote desde Madrid (en avión, con coche de alquiler) con las respuestas de Mapbox guardadas (_v102d_mapbox.json): ni Mapbox ni Supabase.
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { crearViajeEntero } from './_crearViajeV98.mjs'

const pre = process.argv[2] ?? 'antes'
const DIR = 'docs/dias/V102e_capturas'
fs.mkdirSync(DIR, { recursive: true })
const APP = process.env.APP_URL ?? 'http://localhost:5173'
process.env.APP_URL = APP
const FIXTURAS = JSON.parse(fs.readFileSync('scripts/destino/_v102d_mapbox.json', 'utf8')).busquedas
const FALSO = { flight: { feasible: true, recommended: true, duration_label: '1 h 50', price_label: '', via_label: '' }, ferry: { feasible: false, recommended: false, duration_label: '', price_label: '', route_label: '' }, train: { feasible: false, recommended: false, duration_label: '', price_label: '', station_label: '' }, bus: { feasible: false, recommended: false, duration_label: '', price_label: '', station_label: '' }, roadtrip: { feasible: false, recommended: false, duration_label: '', price_label: '', highlight: '' }, camper_access: { feasible: false, reason: '' }, source: 'tabla' }
const ANTES = `(() => {
  const F = ${JSON.stringify(FIXTURAS)}
  const norm = (s) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase()
  const original = window.fetch
  window.fetch = async (u, o) => {
    const url = new URL(typeof u === 'string' ? u : u.url, location.href)
    if (url.hostname === 'api.mapbox.com') {
      const q = decodeURIComponent(url.pathname.split('/').pop().replace(/\\.json$/, ''))
      const clave = Object.keys(F).find((k) => norm(q) === norm(k)) ?? Object.keys(F).find((k) => norm(q).startsWith(norm(k)) || norm(k).startsWith(norm(q)))
      const features = url.searchParams.get('types') === 'place' && clave ? F[clave] : []
      return new Response(JSON.stringify({ features }), { headers: { 'content-type': 'application/json' } })
    }
    if (/\\/api\\/transport-feasibility/.test(url.pathname) && o?.body && /Lanzarote/i.test(String(o.body))) return new Response(JSON.stringify(${JSON.stringify(FALSO)}), { headers: { 'content-type': 'application/json' } })
    return original(u, o)
  }
})()`
const PASOS_RESERVAS = [['2_coche', '^Añadir tu reserva'], ['3_seguro', '^Añadir$'], ['4_tu_vuelo', 'Llegada y vuelta'], ['_a', '^Alojamiento'], ['5_alojamiento', 'Añadir mi alojamiento'], ['_e', '^Entradas'], ['7_entrada', '^Añádela'], ['8_anadir_reserva', '^Añadir una reserva']]
const resultado = {}
const SOLO = process.argv[3] ?? ''

function ayudas(a) {
  const ev = (js) => a.evaluar(js)
  const cerrarHoja = async () => {
    await ev("(() => { const h = [...document.querySelectorAll('[role=dialog]')].at(-1); const c = h?.querySelector('[aria-label=Cerrar]'); if (c) c.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true })()")
    await a.esp(700)
  }
  const titulo = () => ev("(() => { const h = [...document.querySelectorAll('[role=dialog]')].at(-1); if (!h) return null; const t = [...h.querySelectorAll('*')].find((e) => /Instrument|Geist/.test(getComputedStyle(e).fontFamily) && e.children.length === 0 && e.textContent.trim().length > 2 && parseFloat(getComputedStyle(e).fontSize) >= 19); return t ? t.textContent.trim().slice(0, 50) + ' | ' + getComputedStyle(t).fontFamily.slice(0, 30) + ' ' + getComputedStyle(t).fontSize + ' ' + getComputedStyle(t).fontWeight : 'SIN TITULO: ' + (h.innerText || '').slice(0, 40) })()")
  const foto = async (nombre) => {
    await a.esp(900)
    await a.captura(`${DIR}/${pre}_${nombre}.jpg`)
    resultado[nombre] = await titulo()
    console.log(nombre, '->', resultado[nombre])
  }
  const pulsarTexto = (re) => ev(`(() => { const l = [...document.querySelectorAll('button, [role=button]')].filter((x) => ${re}.test((x.innerText || '').trim()) && x.getBoundingClientRect().width > 0); const b = l[0]; if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()`)
  const botones = async () => JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => (b.getAttribute('aria-label') ? '[' + b.getAttribute('aria-label') + '] ' : '') + b.innerText.trim().replace(/\\s+/g, ' ')).filter(Boolean).slice(0, 70))"))
  const pasos = async (lista) => {
    for (const [nombre, re] of lista) {
      if (!(await pulsarTexto(new RegExp(re)))) { console.log('NO ENCUENTRO', nombre, re); continue }
      if (nombre.startsWith('_')) { await a.esp(900); continue }
      await foto(nombre)
      await cerrarHoja()
    }
  }
  return { ev, cerrarHoja, foto, pulsarTexto, botones, pasos }
}

if (!SOLO || SOLO === 'reservas') {
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=off&version=completa&apertura=0', ancho: 390, alto: 844, antes: ANTES })
  const { ev, foto, cerrarHoja, pasos } = ayudas(a)
  try {
    const r = await crearViajeEntero(a, { destino: 'Lanzarote', origen: 'Madrid', transporte: null, log: () => undefined })
    console.log('viaje', r.ok)
    await ev("import('/src/store/useRouteStore.ts').then((x) => { x.useRouteStore.getState().setMode('bookings'); return true })")
    await a.esp(3000)
    await ev("(() => { const e = document.querySelector('[data-coche-estado]'); (e.closest('button') ?? e).click(); return true })()")
    await a.esp(900)
    await pasos(JSON.parse(process.env.PASOS ?? JSON.stringify(PASOS_RESERVAS)))
  } finally { a.cerrar() }
}

if (!SOLO || SOLO === 'dias') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { a, montar, dia } = await abrirViaje(false)
  const { ev, foto, cerrarHoja, pulsarTexto, botones } = ayudas(a)
  const evr = (e) => a.evaluar('(async () => (' + e + '))()')
  try {
    await montar({ iso: dia(1), min: 10 * 60 })
    await a.evaluar("(async () => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes('/src/store/usePerfilUi.ts')); (await import(e ?? '/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await a.esp(1500)
    console.log('HOY', JSON.stringify(await botones()))
    for (const [nombre, re] of JSON.parse(process.env.HOY ?? JSON.stringify([['10_hoy_cambiar_plan', '^Cambiar plan'], ['11_hoy_que_hago_ahora', '^¿Qué hago ahora']]))) {
      if (!(await pulsarTexto(new RegExp(re)))) { console.log('NO ENCUENTRO', nombre, re); continue }
      if (nombre.startsWith('_')) { await a.esp(900); continue }
      await foto(nombre)
      await cerrarHoja()
    }
    await evr(`${R}.getState().setMode('days')`)
    await evr(`${R}.getState().setActiveDayId(null)`)
    await a.esp(2000)
    await ev("document.querySelector('[data-day-id] [aria-label=\"Más opciones del día\"]').click()")
    await a.esp(900)
    await foto('menu_del_dia')
    await ev("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Cambiar el nombre/.test(x.textContent)); b.click(); return true })()")
    await a.esp(1000)
    await foto('9_cambiar_el_nombre')
    await cerrarHoja()
    await cerrarHoja()
    const d1 = await evr(`${R}.getState().route.days[0].id`)
    await evr(`${R}.getState().setActiveDayId(${JSON.stringify(d1)})`)
    await a.esp(2500)
    console.log('DIA', JSON.stringify(await botones()))
    await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /Opciones de la parada/.test(x.getAttribute('aria-label') ?? '')); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()")
    await a.esp(1000)
    await foto('menu_de_parada')
  } finally { a.cerrar() }
}
fs.writeFileSync(`${DIR}/_${pre}${SOLO ? '_' + SOLO : ''}.json`, JSON.stringify(resultado, null, 1))
