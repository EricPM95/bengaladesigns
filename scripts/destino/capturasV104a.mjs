// (V104a) Capturas de los trayectos entre paradas a 390 y 360 px: Plaza de España → Escalinata, Galería Borghese → Parque, Basílica de San Pedro → Fontana de Trevi, Coliseo → Museos Vaticanos
// y Plaza de España → Termini (metro). Mapbox va FALSO (los números de cada trayecto son los que vio Eric y se ven en el código), sin red.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV104a.mjs antes|despues
// Hace falta el Vite con VITE_MAPBOX_TOKEN puesto a cualquier valor (para que la app pida los trayectos). Un Chrome a la vez, cerrado al acabar. Salida: docs/dias/V104a_capturas/
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'

const FASE = process.argv[2] ?? 'despues'
const SALIDA = path.resolve('docs/dias/V104a_capturas')
fs.mkdirSync(SALIDA, { recursive: true })
const P = { espana: [41.906, 12.4825], escalinata: [41.9059, 12.4828], borghese: [41.9142, 12.4921], parque: [41.91491, 12.48279], sanpedro: [41.9021, 12.4555], trevi: [41.9009, 12.4833], coliseo: [41.8902, 12.4922], vaticanos: [41.9065, 12.4536], termini: [41.9015, 12.5006] }
const CASOS = [
  { id: 'espana_escalinata', de: 'espana', a: 'escalinata', nombres: ['Plaza de España', 'Escalinata de la Trinità dei Monti'], mapbox: { walk: [2, 150], drive: [3, 420] } },
  { id: 'borghese_parque', de: 'borghese', a: 'parque', nombres: ['Galería Borghese', 'Parque de Villa Borghese'], mapbox: { walk: [13, 1000], drive: [24, 3600] } },
  { id: 'basilica_trevi', de: 'sanpedro', a: 'trevi', nombres: ['Basílica de San Pedro', 'Fontana de Trevi'], mapbox: { walk: [33, 2700], drive: [14, 3038] } },
  { id: 'coliseo_vaticanos', de: 'coliseo', a: 'vaticanos', nombres: ['Coliseo', 'Museos Vaticanos y Capilla Sixtina'], mapbox: { walk: [64, 5000], drive: [48, 6528] } },
  { id: 'espana_termini', de: 'espana', a: 'termini', nombres: ['Plaza de España', 'Estación de Termini'], mapbox: { walk: [27, 2100], drive: [9, 2600] } },
]
// Mapbox falso: contesta con los números de cada caso (clave = coordenadas con 5 decimales, como la caché de la app).
const ANTES = `(() => {
  const CASOS = ${JSON.stringify(CASOS.map((c) => ({ de: P[c.de], a: P[c.a], mapbox: c.mapbox })))}
  const real = window.fetch.bind(window)
  window.fetch = (url, init) => {
    const u = String(url)
    const m = /directions\\/v5\\/mapbox\\/(walking|driving)\\/([-\\d.]+),([-\\d.]+);([-\\d.]+),([-\\d.]+)/.exec(u)
    if (!m) return real(url, init)
    const perfil = m[1], a = [Number(m[3]), Number(m[2])], b = [Number(m[5]), Number(m[4])]
    const cerca = (p, q) => Math.abs(p[0] - q[0]) < 0.0002 && Math.abs(p[1] - q[1]) < 0.0002
    const c = CASOS.find((x) => cerca(x.de, a) && cerca(x.a, b))
    if (!c) return Promise.resolve(new Response('{}', { status: 404 }))
    const [min, metros] = perfil === 'walking' ? c.mapbox.walk : c.mapbox.drive
    return Promise.resolve(new Response(JSON.stringify({ routes: [{ distance: metros, duration: min * 60 }] }), { status: 200, headers: { 'content-type': 'application/json' } }))
  }
})()`

for (const ancho of [390, 360]) {
  const app = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=off&apertura=0&version=pago', antes: ANTES, ancho, alto: 844, escala: 2 })
  try {
    for (let i = 0; i < 120 && !(await app.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
    await app.evaluar('window.__rutaPrueba().then(() => true)')
    for (let i = 0; i < 300 && !(await app.evaluar("Boolean(window.__ruta?.getState?.().route)").catch(() => false)); i++) await app.esp(1000)
    await app.esp(2000)
    const cerrarAvisos = async () => { for (let i = 0; i < 6; i++) { const h = await app.evaluar("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Siguiente|Entendido|Vale|Cerrar|Continuar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()"); if (!h) break; await app.esp(600) } }
    for (const caso of CASOS) {
      await app.evaluar(`(() => {
        const st = window.__ruta
        const r = JSON.parse(JSON.stringify(st.getState().route))
        const dia = r.days.find((d) => d.dayNumber === 2 && !d.isReturnLeg) ?? r.days[1]
        const plantilla = dia.stops[0]
        const P = ${JSON.stringify(P)}
        const hacer = (n, clave, nombre, hora) => ({ ...JSON.parse(JSON.stringify(plantilla)), id: 'v104a-' + ${JSON.stringify(caso.id)} + '-' + n, name: nombre, title: nombre, coordinates: { lat: P[clave][0], lng: P[clave][1] }, time: hora, transitLabel: undefined, trayectoCoche: undefined, isArrival: false, isNightExperience: false, passThrough: false, descanso: undefined, isFreeTour: false, durationMinutes: 45, reservationTime: undefined })
        dia.stops = [hacer(1, ${JSON.stringify(caso.de)}, ${JSON.stringify(caso.nombres[0])}, '10:00'), hacer(2, ${JSON.stringify(caso.a)}, ${JSON.stringify(caso.nombres[1])}, '12:30')]
        dia.meals = []
        st.setState({ route: r })
        st.getState().setMode('days'); st.getState().setActiveDayId(dia.id)
        return true })()`)
      await app.esp(3500)
      await cerrarAvisos()
      const ok = await app.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Rutas'); if (!b) return null; const f = b.parentElement; f.scrollIntoView({ block: 'center' }); const r = f.getBoundingClientRect(); return { texto: f.innerText.replace(/\\s+/g, ' '), alto: Math.round(r.height), ancho: Math.round(r.width), desborda: f.scrollWidth > f.clientWidth + 1 } })()`)
      console.log(FASE, ancho, caso.id, JSON.stringify(ok))
      await app.esp(500)
      await app.captura(path.join(SALIDA, `${FASE}_${ancho}_${caso.id}.jpg`))
      // La hoja «Modo de transporte» (si el trayecto la tiene).
      const abre = await app.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Rutas'); const f = b?.parentElement; const m = f ? [...f.querySelectorAll('button')].find((x) => x !== b && /min/.test(x.textContent)) : null; if (!m) return false; m.click(); return true })()`)
      if (abre) {
        await app.esp(900)
        const hoja = await app.evaluar("([...document.querySelectorAll('[role=dialog]')].find((d) => /Modo de transporte/.test(d.innerText))?.innerText ?? 'SIN HOJA').replace(/\\s+/g, ' ')")
        console.log('   hoja:', hoja)
        await app.captura(path.join(SALIDA, `${FASE}_${ancho}_${caso.id}_hoja.jpg`))
        // Elegir el transporte público si lo hay, para ver la línea con todo.
        const elegido = await app.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].find((x) => /Modo de transporte/.test(x.innerText)); const o = d && [...d.querySelectorAll('button')].find((x) => /Bus|Metro|Tranv/.test(x.textContent)); if (!o) return false; o.click(); return true })()")
        if (elegido) {
          await app.esp(900)
          const ok2 = await app.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Rutas'); const f = b.parentElement; f.scrollIntoView({ block: 'center' }); const r = f.getBoundingClientRect(); return { texto: f.innerText.replace(/\\s+/g, ' '), alto: Math.round(r.height), desborda: f.scrollWidth > f.clientWidth + 1 } })()`)
          console.log('   con transporte elegido:', JSON.stringify(ok2))
          await app.captura(path.join(SALIDA, `${FASE}_${ancho}_${caso.id}_elegido.jpg`))
        } else {
          await app.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].find((x) => /Modo de transporte/.test(x.innerText)); d?.querySelector('button[aria-label*=Cerrar], [data-cruz-de-hoja]')?.click(); return true })()")
        }
      }
    }
  } finally {
    app.cerrar()
  }
}
console.log('listo')
process.exit(0)
