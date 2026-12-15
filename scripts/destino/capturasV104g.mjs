// (V104g) Capturas a 390 px: el transporte entre paradas (regla final), el día con los números en orden, el hueco entre el vuelo y «Mañana», y «Lo que te puedes llevar» como bloque aparte (Roma y Lanzarote).
// Mapbox va FALSO (un `fetch` de la página contesta los números de cada caso), sin red. Un Chrome a la vez, cerrado al acabar.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV104g.mjs [trayectos|numeros|hueco|llevar]
// Hace falta el Vite con VITE_MAPBOX_TOKEN puesto a cualquier valor. Salida: docs/dias/V104g_capturas/
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

const QUE = process.argv[2] ?? 'todo'
const SALIDA = path.resolve('docs/dias/V104g_capturas')
fs.mkdirSync(SALIDA, { recursive: true })
const P = { espana: [41.906, 12.4825], escalinata: [41.9059, 12.4828], vaticanos: [41.9065, 12.4536], navona: [41.8992, 12.4731], trevi: [41.9009, 12.4833], sanpedro: [41.9021, 12.4555], torre: [41.8955, 12.4768], coliseo: [41.8902, 12.4922] }
const CASOS = [
  { id: 'freetour_vaticanos', de: 'espana', a: 'vaticanos', nombres: ['Free Tour por Roma', 'Museos Vaticanos y Capilla Sixtina'], walk: [50, 3900] },
  { id: 'navona_trevi_bus_detras', de: 'navona', a: 'trevi', nombres: ['Piazza Navona', 'Fontana de Trevi'], walk: [17, 1400] },
  { id: 'sanpedro_trevi_bus_delante', de: 'sanpedro', a: 'trevi', nombres: ['Basílica de San Pedro', 'Fontana de Trevi'], walk: [38, 3000] },
  { id: 'espana_escalinata_menos_de_15', de: 'espana', a: 'escalinata', nombres: ['Plaza de España', 'Escalinata de la Trinità dei Monti'], walk: [2, 150] },
]
const ANTES = `(() => {
  const CASOS = ${JSON.stringify(CASOS.map((c) => ({ de: P[c.de], a: P[c.a], walk: c.walk })))}
  const real = window.fetch.bind(window)
  window.fetch = (url, init) => {
    const u = String(url)
    const m = /directions\\/v5\\/mapbox\\/(walking|driving)\\/([-\\d.]+),([-\\d.]+);([-\\d.]+),([-\\d.]+)/.exec(u)
    if (!m) return real(url, init)
    const a = [Number(m[3]), Number(m[2])], b = [Number(m[5]), Number(m[4])]
    const cerca = (p, q) => Math.abs(p[0] - q[0]) < 0.0002 && Math.abs(p[1] - q[1]) < 0.0002
    const c = CASOS.find((x) => cerca(x.de, a) && cerca(x.a, b))
    if (!c || m[1] !== 'walking') return Promise.resolve(new Response('{}', { status: 404 }))
    return Promise.resolve(new Response(JSON.stringify({ routes: [{ distance: c.walk[1], duration: c.walk[0] * 60 }] }), { status: 200, headers: { 'content-type': 'application/json' } }))
  }
})()`
const CERRAR = "(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Siguiente|Entendido|Vale|Cerrar|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()"

async function abrir(ancho = 390, ruta = '/?cuentas=off&logros=off&apertura=0&version=pago') {
  const app = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta, antes: ANTES, ancho, alto: 844, escala: 2 })
  for (let i = 0; i < 120 && !(await app.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
  await app.evaluar('window.__rutaPrueba().then(() => true)')
  for (let i = 0; i < 300 && !(await app.evaluar('Boolean(window.__ruta?.getState?.().route)').catch(() => false)); i++) await app.esp(1000)
  await app.esp(2000)
  for (let i = 0; i < 6; i++) { if (!(await app.evaluar(CERRAR))) break; await app.esp(600) }
  return app
}

const PARADA = (id, nombre, clave, hora, extra = '') => `({ ...JSON.parse(JSON.stringify(plantilla)), id: ${JSON.stringify(id)}, name: ${JSON.stringify(nombre)}, title: ${JSON.stringify(nombre)}, coordinates: { lat: P[${JSON.stringify(clave)}][0], lng: P[${JSON.stringify(clave)}][1] }, time: ${JSON.stringify(hora)}, transitLabel: undefined, trayectoCoche: undefined, isArrival: false, isNightExperience: false, passThrough: false, descanso: undefined, isFreeTour: false, durationMinutes: 45, reservationTime: undefined${extra} })`

if (QUE === 'todo' || QUE === 'trayectos') {
  const app = await abrir()
  try {
    for (const caso of CASOS) {
      await app.evaluar(`(() => {
        const st = window.__ruta
        const r = JSON.parse(JSON.stringify(st.getState().route))
        const dia = r.days.find((d) => d.dayNumber === 2 && !d.isReturnLeg) ?? r.days[1]
        const plantilla = dia.stops[0]
        const P = ${JSON.stringify(P)}
        dia.stops = [${PARADA(`v104g-${caso.id}-1`, caso.nombres[0], caso.de, '10:00')}, ${PARADA(`v104g-${caso.id}-2`, caso.nombres[1], caso.a, '12:30')}]
        dia.meals = []
        st.setState({ route: r })
        st.getState().setMode('days'); st.getState().setActiveDayId(dia.id)
        return true })()`)
      await app.esp(3500)
      for (let i = 0; i < 4; i++) { if (!(await app.evaluar(CERRAR))) break; await app.esp(500) }
      const ok = await app.evaluar(`(() => { const f = document.querySelector('[data-trayecto-linea]'); const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Rutas'); const l = b?.parentElement; if (!l) return null; l.scrollIntoView({ block: 'center' }); const r = l.getBoundingClientRect(); return { texto: l.innerText.replace(/\\s+/g, ' '), modo: l.querySelector('[data-trayecto-modo]')?.getAttribute('data-trayecto-modo') ?? null, alto: Math.round(r.height), desborda: l.scrollWidth > l.clientWidth + 1 } })()`)
      console.log('trayecto', caso.id, JSON.stringify(ok))
      await app.esp(500)
      await app.captura(path.join(SALIDA, `trayecto_${caso.id}.jpg`))
      // La hoja «Modo de transporte», si el trayecto la tiene.
      const abre = await app.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Rutas'); const m = b?.parentElement?.querySelector('[data-trayecto-modo]'); if (!m || m.tagName !== 'BUTTON') return false; m.click(); return true })()`)
      if (abre) {
        await app.esp(900)
        console.log('   hoja:', await app.evaluar("([...document.querySelectorAll('[role=dialog]')].find((d) => /Modo de transporte/.test(d.innerText))?.innerText ?? 'SIN HOJA').replace(/\\s+/g, ' ')"))
        await app.captura(path.join(SALIDA, `trayecto_${caso.id}_hoja.jpg`))
        await app.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].find((x) => /Modo de transporte/.test(x.innerText)); d?.querySelector('button[aria-label*=Cerrar], [data-cruz-de-hoja]')?.click(); return true })()")
        await app.esp(500)
      }
    }
  } finally { app.cerrar() }
}

if (QUE === 'todo' || QUE === 'numeros') {
  const app = await abrir()
  try {
    // El caso de Eric con las paradas de verdad del primer día de la ruta de prueba: la 1.ª y la 2.ª con las horas cruzadas (la 1.ª, corrida hacia más tarde que una de hora fija que va detrás en la lista).
    const datos = await app.evaluar(`(() => {
      const st = window.__ruta
      const r = JSON.parse(JSON.stringify(st.getState().route))
      const dia = r.days[0]
      dia.stops[0].time = '12:35'
      dia.stops[1].time = '11:00'; dia.stops[1].reservedId = 'reserva-fija'
      dia.meals = []
      st.setState({ route: r })
      st.getState().setMode('days'); st.getState().setActiveDayId(dia.id)
      return dia.stops.map((x) => x.time + ' ' + x.name)
    })()`)
    console.log('horas en la lista:', JSON.stringify(datos.slice(0, 4)))
    await app.esp(3500)
    for (let i = 0; i < 4; i++) { if (!(await app.evaluar(CERRAR))) break; await app.esp(500) }
    console.log('numeros (en el orden en que salen):', JSON.stringify(await app.evaluar(`[...document.querySelectorAll('[data-stop-id]')].slice(0, 5).map((e) => (e.querySelector('[data-nombre-de-parada]')?.textContent ?? '?').slice(0, 24) + ' ← ' + (e.querySelector('[data-numero-de-parada]')?.textContent ?? e.textContent.match(/^\\s*(\\d+)/)?.[1] ?? '?'))`)))
    await app.evaluar("(() => { const e = document.querySelector('[data-stop-id]'); e?.scrollIntoView({ block: 'start' }); return true })()")
    await app.esp(800)
    await app.captura(path.join(SALIDA, 'dia_con_los_numeros_en_orden.jpg'))
  } finally { app.cerrar() }
}

if (QUE === 'todo' || QUE === 'hueco') {
  const app = await abrir()
  try {
    await app.evaluar(`(() => { const st = window.__ruta; const r = st.getState().route; st.getState().setMode('days'); st.getState().setActiveDayId(r.days[0].id); return true })()`)
    await app.esp(3500)
    for (let i = 0; i < 4; i++) { if (!(await app.evaluar(CERRAR))) break; await app.esp(500) }
    const medidas = await app.evaluar(`(() => { const m = document.querySelector('[data-period-header]'); if (!m) return null; const hermano = m.parentElement.previousElementSibling; const g = (m.getBoundingClientRect().top - (hermano ? hermano.getBoundingClientRect().bottom : 0)); const pila = [...m.closest('[data-day-id]').querySelectorAll('[data-billete], [data-barra-llegada-vuelta], [data-sal-del-alojamiento]')].map((e) => e.getBoundingClientRect()); return { huecoHastaManana: Math.round(g), bloques: pila.length } })()`)
    console.log('hueco', JSON.stringify(medidas))
    await app.evaluar("(() => { const m = document.querySelector('[data-period-header]'); m?.scrollIntoView({ block: 'center' }); return true })()")
    await app.esp(800)
    await app.captura(path.join(SALIDA, 'hueco_vuelo_y_manana.jpg'))
  } finally { app.cerrar() }
}
if (QUE === 'todo' || QUE === 'llevar') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  // El servidor de desarrollo no monta las rutas de logros (sin cuentas ni Supabase): la base de cada destino se calcula aquí, con la MISMA función del servidor, y la página la recibe por un fetch falso.
  const { paginaDeDestino } = await import('../../server/logros/pantallas/destino.js')
  const { cargarDatos } = await import('../../server/logros/datos.js')
  const datosLogros = cargarDatos()
  const base = Object.fromEntries(['roma', 'lanzarote'].map((d) => [d, paginaDeDestino({ datos: datosLogros, destino: d, items: new Map(), viaje: null, hoy: '2026-10-17' })]))
  const FALSO = `(() => { const B = ${JSON.stringify(base)}; const real = window.fetch.bind(window); window.fetch = (u, i) => { const m = /\\/api\\/logros\\/destino-base\\?destino=([a-z]+)/.exec(String(u)); return m && B[m[1]] ? Promise.resolve(new Response(JSON.stringify(B[m[1]]), { status: 200, headers: { 'content-type': 'application/json' } })) : real(u, i) } })()`
  for (const [lanza, nombre] of [[false, 'roma'], [true, 'lanzarote']]) {
    const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=off&apertura=0&version=gratis', antes: FALSO })
    const a = v.a ?? v
    try {
      const ev = (e) => a.evaluar('(async () => (' + e + '))()')
      await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('route'), true)`)
      await a.esp(2000)
      const destino = await ev(`${R}.getState().route.destination`)
      await a.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && x.textContent.includes(${JSON.stringify(destino)}) && x.querySelector('img,svg')); b?.click(); return Boolean(b) })()`)
      for (let i = 0; i < 80 && !(await a.evaluar("Boolean(document.querySelector('[data-pagina-destino] [data-bloque-consiguelo] [data-llevar-medallas]'))").catch(() => false)); i++) await a.esp(500)
      await a.esp(1500)
      const m = await a.evaluar(`(() => { const c = document.querySelector('[data-pagina-destino]'); const b = c?.querySelector('[data-bloque-consiguelo]'); const r = b?.getBoundingClientRect(); const medida = (s) => { const e = c?.querySelector(s); const q = e?.getBoundingClientRect(); return q ? [Math.round(q.width), Math.round(q.height)] : null }; return { bloque: r ? [Math.round(r.left), Math.round(r.width)] : null, maravilla: medida('[data-llevar-maravilla]'), medallas: medida('[data-llevar-medallas]'), emblemas: medida('[data-llevar-emblemas]'), titulo: b?.querySelector('[data-consiguelo-viajando]')?.textContent ?? null } })()`)
      console.log('llevar', nombre, JSON.stringify(m))
      await a.evaluar("(() => { document.querySelector('[data-pagina-destino] [data-bloque-consiguelo]')?.scrollIntoView({ block: 'start' }); return true })()")
      await a.esp(1500)
      await a.captura(path.join(SALIDA, `llevar_bloque_aparte_${nombre}_1.jpg`))
      await a.evaluar("(() => { const c = document.querySelector('[data-pagina-destino] [data-bloque-consiguelo]'); c?.querySelector('[data-llevar-emblemas]')?.scrollIntoView({ block: 'end' }); return true })()")
      await a.esp(1200)
      await a.captura(path.join(SALIDA, `llevar_bloque_aparte_${nombre}_2.jpg`))
    } finally { a.cerrar() }
  }
}
console.log('listo')
process.exit(0)
