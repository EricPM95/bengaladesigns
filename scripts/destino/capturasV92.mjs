// V92 · Capturas de la app (modo iPhone, 390 × 844) y de Design al lado: el mapa del pasaporte con Florencia, la excursión cancelada vista por quien solo mira, «¿Cómo vas a Pompeya?» con Coche, la ficha de Pompeya con [Escuchar],
// las 9 medallas de «La vuelta al mundo» y las dos tarjetas nuevas del estudio de sonidos.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV92.mjs [mapa|cancelada|pompeya|medallas|estudio|design]
// Sin Supabase (cuentas=off, demo de logros). Un Chrome a la vez, cerrado al acabar. Salida: docs/dias/V92_capturas/app_*.jpg y design_*.jpg
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { capturarDesign } from './capturaDesign.mjs'
import { construirPompeya } from './_datosV92.mjs'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const SALIDA = path.resolve('docs/dias/V92_capturas')
fs.mkdirSync(SALIDA, { recursive: true })
const quiero = (x) => QUE === 'todo' || QUE === x
const POMPEYA = { id: 'pompeya_sorrento', title: 'Pompeya y Sorrento', length: 'full-day', durationLabel: '13 h', price: 98 }
const FECHA = '2026-11-25'

if (quiero('mapa')) {
  // El mapa del pasaporte con Florencia: Italia abierta (vertical: el mapa sale girado, como en el móvil).
  const app = await abrirApp(APP, { ancho: 390, alto: 844, escala: 2, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  const ev = (js) => app.evaluar(js)
  try {
    for (let i = 0; i < 120 && !(await ev("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await app.esp(500)
    await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await ev("window.__demoMundo = { puntosExtra: [{ pais: 'Italia', destino: 'florencia', ciudad: 'Florencia', lat: 43.7696, lng: 11.2558 }] }; true")
    await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'mapa_plano' }); return true })")
    for (let i = 0; i < 120 && !(await ev("Boolean(document.querySelector('[data-mapa-mundo][data-pintado]'))").catch(() => false)); i++) await app.esp(250)
    await app.esp(1500)
    await ev('window.__mapaPlano.poner(8, 16, 0.1); true')
    await app.esp(900)
    for (let i = 0; i < 80 && !(await ev("[...document.querySelectorAll('[data-grupo-de-banderas]')].some((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))").catch(() => false)); i++) await app.esp(300)
    await ev("[...document.querySelectorAll('[data-grupo-de-banderas]')].find((e) => e.dataset.paisesDelGrupo.split(',').includes('it'))?.click(); true")
    for (let i = 0; i < 60 && !(await ev("Boolean(document.querySelector('[data-bandera-de-pais=it]'))").catch(() => false)); i++) await app.esp(400)
    await app.esp(1500)
    await ev("document.querySelector('[data-bandera-de-pais=it]').click(); true")
    for (let i = 0; i < 60 && !(await ev("document.querySelectorAll('[data-destino-del-mapa]').length >= 3").catch(() => false)); i++) await app.esp(300)
    await app.esp(2500)
    await app.captura(path.join(SALIDA, 'app_mapa_italia_con_florencia.jpg'))
    console.log('mapa hecho')
  } finally {
    app.cerrar()
  }
}

if (quiero('cancelada') || quiero('pompeya')) {
  const v = await abrirV80('roma', { demo: true })
  const { a, ev } = v
  try {
    if (quiero('cancelada')) {
      await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA })
      await ev(`(() => { try { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') } catch {} return true })()`)
      await ev(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 3); r.excursionesCanceladas = { [d.id]: ${JSON.stringify(FECHA)} }; r.excursionesCanceladasPor = { [d.id]: 'Marta' }; st.setState({ route: r }); return true })()`)
      await a.esp(2500)
      await a.evaluar("(() => { document.querySelector('[data-hoy-excursion-cancelada]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(800)
      await a.captura(path.join(SALIDA, 'app_cancelada_por_marta_lector.jpg'))
      console.log('cancelada hecho')
    }
    if (quiero('pompeya')) {
      await montar(v, { dia: 3, min: 9 * 60, fecha: FECHA, excursion: POMPEYA })
      await v.clic('[data-hoy-forma="coche"]')
      await a.esp(1500)
      await a.evaluar("(() => { document.querySelector('[data-hoy-como-vas]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(800)
      await a.captura(path.join(SALIDA, 'app_pompeya_como_vas_coche.jpg'))
      console.log('como vas hecho')
    }
  } finally {
    await v.cerrar()
  }
}

if (quiero('pompeya')) {
  const { g, clavePompeya } = await construirPompeya()
  const a2 = await abrirApp(APP, { ancho: 390, alto: 844, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  const ev2 = (js) => a2.evaluar(js)
  try {
    for (let i = 0; i < 120 && !(await ev2("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a2.esp(500)
    await ev2("import('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos', pestana: 'todos' }); return true })")
    await a2.esp(8000)
    await ev2(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useGanados.getState().poner(${JSON.stringify(g)}); return true })`)
    await a2.esp(900)
    await ev2(`import('/src/components/logros/pantallas/todos/api.ts').then((m) => { m.useHojasDeLogros.getState().abrirFicha(${JSON.stringify(clavePompeya)}); return true })`)
    await a2.esp(1800)
    await a2.captura(path.join(SALIDA, 'app_ficha_pompeya_arriba.jpg'))
    await ev2("(() => { document.querySelector('[data-historia-del-sitio]')?.scrollIntoView({ block: 'start' }); return true })()")
    await a2.esp(900)
    await a2.captura(path.join(SALIDA, 'app_ficha_pompeya_escuchar.jpg'))
    console.log('ficha hecho')
  } finally {
    a2.cerrar()
  }
}

if (quiero('medallas')) {
  // Once viajes largos acabados (Sídney ↔ Madrid) para llegar a la Luna: se ven las 9 medallas conseguidas (con el metal lila desde la 6.ª).
  const a = await abrirApp(APP, { ancho: 390, alto: 844, ruta: '/?cuentas=off&logros=on&logrosDemo=1&version=pago&apertura=0' })
  for (let i = 0; i < 120 && !(await a.evaluar("typeof window.__rutaPrueba === 'function'").catch(() => false)); i++) await a.esp(500)
  const viaje = (id, inicio, fin) => ({ id, destination: 'Madrid', answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Sídney, Australia', countryCode: 'AU', coordinates: { lat: -33.8688, lng: 151.2093 } } }, days: [{ id: `${id}-d1`, dayNumber: 1, city: 'Madrid', stops: [{ id: `${id}-p`, name: 'Plaza Mayor', coordinates: { lat: 40.4155, lng: -3.7074 } }] }] })
  try {
    const viajes = Array.from({ length: 11 }, (_, i) => viaje(`m${i}`, `2025-${String((i % 9) + 1).padStart(2, '0')}-05`, `2025-${String((i % 9) + 1).padStart(2, '0')}-12`)).map((route) => ({ id: route.id, route, created_at: '2025-01-01T00:00:00Z', updated_at: '2026-01-13T00:00:00Z' }))
    await a.evaluar(`(async () => { const Y = await import('/src/store/useSyncStore.ts'); Y.useSyncStore.setState({ savedTrips: ${JSON.stringify(viajes)} }); return true })()`)
    await a.evaluar("(async () => { const P = await import('/src/components/logros/pantallas/useLogrosPantallas.ts'); P.useLogrosPantallas.getState().abrir({ t: 'vuelta_mundo' }); return true })()")
    await a.esp(5500)
    await a.evaluar("(() => { const e = document.querySelector('[data-metas]'); if (e) e.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(900)
    await a.captura(path.join(SALIDA, 'app_9_medallas_vuelta_al_mundo.jpg'))
    // La rejilla de las metas ampliada (3 veces: las medallas son pequeñas en la pantalla).
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true })
    await a.esp(1200)
    await a.evaluar("(() => { const e = document.querySelector('[data-metas]'); if (e) e.scrollIntoView({ block: 'center' }); return true })()")
    await a.esp(900)
    await a.captura(path.join(SALIDA, 'app_9_medallas_ampliadas.jpg'))
    console.log('medallas hecho')
  } finally {
    a.cerrar()
  }
}

if (quiero('estudio')) {
  const adm = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await adm.evaluar('Boolean(window.__estudioVisor)').catch(() => false)); i++) await adm.esp(500)
    for (const id of ['sorteo', 'exclusivo_holo']) {
      await adm.evaluar(`window.__estudioVisor.ver({ animacion: ${JSON.stringify(id)} }); true`)
      await adm.esp(3000)
      await adm.captura(path.join(SALIDA, `app_estudio_${id}.jpg`))
      await adm.evaluar('window.__estudioVisor.parar(); true')
      await adm.esp(500)
    }
    console.log('estudio hecho')
  } finally {
    adm.cerrar()
  }
}

if (quiero('design')) {
  // Design al lado: EX7 (Pompeya cancelada), EX14c (Pompeya · Coche) y la fila de las 9 medallas del Dashboard.
  for (const id of ['EX7', 'EX14c']) {
    const despues = `(async () => { const t = Array.from(document.querySelectorAll('span')).find((e) => (e.textContent || '').trim().startsWith('${id} ·')); if (!t) return 'no'; const tablero = t.parentElement; const rejilla = tablero.parentElement; Array.from(rejilla.children).forEach((x) => { if (x !== tablero && x.tagName !== 'SC-FOR') x.style.display = 'none' }); Array.from(rejilla.querySelectorAll(':scope > div')).forEach((x) => { if (x !== tablero) x.style.display = 'none' }); const raiz = rejilla.parentElement; Array.from(raiz.children).forEach((x) => { if (x !== rejilla) x.style.display = 'none' }); raiz.style.padding = '12px 10px'; rejilla.style.gridTemplateColumns = '390px'; window.scrollTo(0, 0); return 'ok' })()`
    await capturarDesign('Día de excursión en HOY.dc.html', path.join(SALIDA, `design_${id}.jpg`), { ancho: 410, alto: 844, despues, espera: 7 })
    console.log('design', id)
  }
  const medallas = `(async () => { const tab = Array.from(document.querySelectorAll('button,span,div')).find((e) => (e.textContent || '').trim() === 'De viajero' && e.children.length === 0); if (tab) tab.click(); await new Promise((r) => setTimeout(r, 1200)); const t = Array.from(document.querySelectorAll('span')).find((e) => (e.textContent || '').includes('La vuelta al mundo') && e.children.length === 0); if (!t) return 'no'; t.scrollIntoView({ block: 'start' }); const fila = Array.from(document.querySelectorAll('div')).find((d) => d.scrollWidth > d.clientWidth + 20 && (d.textContent || '').includes('384.400')); if (fila) fila.scrollLeft = 99999; return 'ok' })()`
  await capturarDesign('Dashboard.dc.html', path.join(SALIDA, 'design_9_medallas_dashboard.jpg'), { ancho: 1100, alto: 700, despues: medallas, espera: 8 })
  console.log('design medallas')
}
