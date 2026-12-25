// V95c · LA VELETA DE ARRIETA, LAS DOS FOTOS DE ERIC (Abate Luigi y El Róbalo) Y LOS AVISOS DEL TIEMPO FUERA DEL TOPE.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV95c.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V95c_capturas/.
// No toca el Supabase de producción (cuentas=off, logros de demo, repo en memoria). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import sharp from 'sharp'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { construirGanados } from '../../server/logros/pantallas/ganados.js'
import { doradosParaElMovil } from '../../server/logros/dorados.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V95c_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const DEST = { roma: json('data/logros/roma.json'), lanzarote: json('data/logros/lanzarote.json') }
const dorado = (d, id) => DEST[d].dorados.sitios.find((s) => s.id === id)
const aMetros = (p, m, precision = 8) => ({ lat: p.lat + m / 111195, lng: p.lng, precision })
const FOTOS_DE_ERIC = [['roma', 'abate_luigi', '/fotos/dorados/abate_luigi_eric.jpg'], ['lanzarote', 'robalo', '/fotos/dorados/robalo.jpg']]

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v95c-')), 'm.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' }, loader: { '.css': 'empty', '.json': 'json' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Datos, fotos, créditos, servidor y tope (sin navegador)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const v = dorado('lanzarote', 'veleta_arrieta')
  const lista = doradosParaElMovil(datos, 'lanzarote', new Map()).lista
  debe(!v.pendiente && lista.length === 5 && lista.some((x) => x.id === 'veleta_arrieta') && DEST.lanzarote.dorados.sitios.every((s) => !s.pendiente), 'cinco-de-lanzarote', lista.map((x) => x.nombre).join(' · '))
  debe(/primer juguete del viento que se puso en la isla/.test(v.texto) && /1990/.test(v.texto) && v.texto.length <= 260 && /Arrieta/.test(v.donde) && Math.abs(v.lat - 29.13343) < 1e-4 && Math.abs(v.lng + 13.464463) < 1e-4, 'veleta-texto-y-donde', `${v.texto} — ${v.donde}`)
  debe(v.foto?.autor === 'H. Zell' && fs.existsSync(`public${v.foto.src}`) && v.dibujo === 'veleta_arrieta' && /veleta_arrieta:/.test(leer('src/components/logros/dorados/dibujos.ts')) && /data-escudo-dorado="veleta_arrieta"/.test(leer('docs/dias/V95b_TROFEOS.html')), 'veleta-foto-libre-y-trofeo', 'su foto libre de siempre, su dibujo quieto y su sitio en la hoja de trofeos')

  const creditos = json('data/creditos/fotos_dorados.json')
  for (const [d, id, src] of FOTOS_DE_ERIC) {
    const f = dorado(d, id).foto
    const archivo = `public${src}`
    const bytes = fs.existsSync(archivo) ? fs.readFileSync(archivo) : Buffer.alloc(0)
    const m = bytes.length ? await sharp(bytes).metadata() : {}
    debe(f?.src === src && f.autor === 'Eric Peña' && f.licencia === 'con permiso para Jutrip' && f.origen === 'Eric' && !f.enlace, `foto-de-eric-${id}`, JSON.stringify(f))
    debe(m.format === 'jpeg' && m.isProgressive && m.width <= 900 && m.height <= 1200 && !m.exif && !m.xmp && !m.iptc && !/c2pa|Exif/.test(bytes.toString('latin1')), `sin-metadatos-${id}`, `${m.width}x${m.height}, ${Math.round(bytes.length / 1024)} KB`)
    const c = creditos.filter((x) => x.lugar === `${dorado(d, id).nombre} (Dorado)`)
    debe(c.length === 1 && c[0].autor === 'Eric Peña' && !c[0].enlace, `credito-${id}`, JSON.stringify(c))
  }
  debe(!fs.existsSync('public/fotos/dorados/abate_luigi.jpg') && !/Lalupa|Abate_luigi_1/.test(JSON.stringify(creditos) + leer('data/logros/roma.json')), 'la-de-2005-fuera', 'ni el archivo ni su crédito')
  // (Eric, 5-dic) Sus fotos, sin línea de crédito: ni bajo la foto ni en «Créditos».
  debe(creditos.length === 10 && /origen !== 'Eric'/.test(leer('src/components/perfil/Creditos.tsx')) && !/fotos_cedidas/.test(leer('src/components/perfil/Creditos.tsx')), 'creditos-sin-las-de-eric', `${creditos.filter((x) => x.origen !== 'Eric').length} de ${creditos.length} salen en «Créditos»`)
  const p = dorado('roma', 'pasquino')
  const l = dorado('roma', 'madama_lucrezia')
  debe(/Pasquino fue el primer "periódico" de Roma/.test(p.texto) && /"contestaba" con versos a Pasquino/.test(l.texto), 'textos-que-no-se-tocan', 'Pasquino y Madama Lucrezia, como estaban')

  // El servidor: la colección de Lanzarote se completa con los 5, y la ficha y el mapa llevan la foto.
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'trip-1', traveler_id: 'ana', route: { id: 'trip-1', destination: 'Lanzarote', answers: { dateRange: { start: '2026-11-07', end: '2026-11-12' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } }, days: [{ id: 'd1', dayNumber: 1, city: 'Lanzarote', stops: [] }] } })
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date('2026-11-09T12:00:00Z'), cobro: false, azar: () => 0 })
  const hallar = (id) => s.dorado('ana', { trip_id: 'trip-1', id, modo: 'boton', instante: '2026-11-09T10:00:00Z', ubicacion: aMetros(dorado('lanzarote', id), 10) })
  for (const id of ['fobos', 'robalo', 'montana_blanca', 'diablo_timanfaya']) await hallar(id)
  const ganados = async () => {
    const c = await s.cargar('ana')
    return { items: s.aItems(c.logros), g: construirGanados({ datos, catalogos, items: s.aItems(c.logros), cuentan: [], viajes: c.viajes, perfil: { vitrina: { baldas: {}, titulo: null } }, ahora: new Date('2026-11-09T12:00:00Z') }) }
  }
  const cuatro = (await ganados()).g.dorados.find((b) => b.destino === 'lanzarote')
  debe(cuatro.encontrados === 4 && !cuatro.completa, 'con-cuatro-no-se-completa', `${cuatro.encontrados} de ${cuatro.total}`)
  const quinto = await hallar('veleta_arrieta')
  const tipos = (quinto.nuevos ?? []).map((m) => m.tipo)
  const despues = (await ganados()).g
  const b = despues.dorados.find((x) => x.destino === 'lanzarote')
  debe(quinto.cuenta && tipos[0] === 'dorado' && tipos[1] === 'coleccion_dorados' && b.completa && b.encontrados === 5 && b.total === 5, 'la-veleta-completa-la-coleccion', `${tipos.join()} · ${b.encontrados} de ${b.total}`)
  const it = despues.items.find((x) => x.tipo === 'dorado' && x.dorado === 'robalo')
  const mapa = await s.mapa('ana', { destino: 'lanzarote', trip_id: 'trip-1' })
  const enMapa = mapa.trofeos.filter((t) => t.tipo === 'dorado')
  debe(it?.foto_dorado?.src === '/fotos/dorados/robalo.jpg' && enMapa.length === 5 && enMapa.find((t) => t.id === 'robalo')?.foto?.src === '/fotos/dorados/robalo.jpg' && enMapa.find((t) => t.id === 'veleta_arrieta')?.dibujo === 'veleta_arrieta', 'ficha-y-mapa-con-la-foto', `ficha ${it?.foto_dorado?.src} · mapa ${enMapa.map((t) => t.id).join()}`)

  // La guía y el tope.
  const guia = leer('docs/GUIA_DEL_COMPANERO.md')
  debe(/Tampoco los avisos del tiempo\*\* \(lluvia, nubes, viento y el calor/.test(guia), 'guia-1-9', 'la guía nueva')
  const M = await empaquetar("export * from './src/lib/topeCompanero.ts'")
  const todos = Object.keys(M.PRIO_DEL_COMPANERO)
  const fuera = todos.filter((t) => !M.cuentaParaElTope(t))
  debe(fuera.sort().join() === 'calor,tiempo' && M.MAS_AL_DIA === 4, 'fuera-del-tope', `${fuera.join()}; los demás siguen contando (${todos.length - fuera.length})`)
}

/* ═══ Ayudas de navegador ═══ */
const esperar = async (v, js, n = 50) => {
  for (let i = 0; i < n; i++) {
    if (await v.a.evaluar(js).catch(() => false)) return true
    await v.a.esp(300)
  }
  return false
}
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const cercaDe = (d) => ({ ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], dorados: doradosParaElMovil({ destinos: DEST }, d, new Map()) })
const limpiar = (a) => a.evaluar("(() => { Object.keys(localStorage).filter((k) => /^trazo:(dorado|companero|calor|mensaje|aviso)/.test(k) || k.startsWith('trazo:hoy1:tiempo') || k.startsWith('trazo:hoy:aviso')).forEach((k) => localStorage.removeItem(k)); window.__hoy1Ubicacion = null; return true })()")
const donde = async (v, pos, d) => {
  await v.a.evaluar(`(() => { window.__hoy1Cerca = ${JSON.stringify(cercaDe(d))}; window.__hoy1Ubicacion = ${JSON.stringify(pos)}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); return true })()`)
  await v.a.esp(1100)
}
const cerrarPantallas = async (v) => {
  for (let i = 0; i < 8; i++) {
    const hubo = await v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar|Dejarlo como está)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
    if (!hubo) break
    await v.a.esp(900)
  }
}
const seguir = (v) => v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^Seguir$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
const foto = async (v, nombre, ms = 1500) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await v.a.evaluar("(() => { [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.textContent.trim() === 'Dejarlo como está').at(-1)?.click(); return true })()")
  await v.a.esp(ms)
  await v.a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const imagen = async (v, sel) => {
  await esperar(v, `(() => { const i = document.querySelector(${JSON.stringify(sel)}); return Boolean(i && i.complete && i.naturalWidth > 0) })()`)
  return v.a.evaluar(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return 'null'; const r = i.getBoundingClientRect(); const cs = getComputedStyle(i); return JSON.stringify({ src: i.getAttribute('src'), nw: i.naturalWidth, nh: i.naturalHeight, w: r.width, h: r.height, izq: r.left, der: r.right, vw: innerWidth, ajuste: cs.objectFit, encuadre: cs.objectPosition }) })()`).then(JSON.parse)
}
/** La foto se ve entera: su caja tiene la misma forma que la foto (no se recorta nada) y no se sale de la pantalla. */
const entera = (f) => Boolean(f && f.nw > 0 && f.h >= 200 && Math.abs(f.w / f.h - f.nw / f.nh) < 0.02 && f.izq >= 0 && f.der <= f.vw)

/** La pantalla «¡Has encontrado un Dorado!», acercándose a él. */
async function encontrar(v, destino, id, metros) {
  await donde(v, aMetros(dorado(destino, id), metros), destino)
  await esperar(v, hay(`[data-dorado-pantalla=${id}]`))
  await v.a.esp(3200)
  const f = await imagen(v, '[data-dorado-foto]')
  const t = await v.texto(`[data-dorado-pantalla=${id}]`)
  return { f, t }
}

const importador = (a) => a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")

/** La ficha en grande de un Dorado ya encontrado, desde la página de su destino en «Todos mis logros» (V96e: en la página principal los Dorados ya no salen). */
async function fichaEnGrande(v, destino, id) {
  await importador(v.a)
  await v.a.evaluar(`(async () => { window.__demoDorados.poner('${destino}', ['${id}']); const t = await window.__imp('/src/components/logros/pantallas/todos/api.ts'); await t.useGanados.getState().cargar(true); (await window.__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().abrir({ t: 'destino', destino: '${destino}' }); return true })()`)
  await esperar(v, hay(`[data-bloque-dorados=${destino}] [data-dorado-hueco=${id}] button`))
  await v.a.esp(900)
  await v.clic(`[data-bloque-dorados=${destino}] [data-dorado-hueco=${id}] button`)
  await esperar(v, hay('[data-ficha-dorado=dorado] [data-dorado-foto-entera]'))
  await v.a.esp(900)
  const f = await imagen(v, '[data-ficha-dorado] [data-dorado-foto-entera]')
  return { f }
}
const cerrarLogros = async (v) => {
  await v.a.evaluar("(async () => { (await window.__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')).useLogrosPantallas.getState().cerrarTodo(); (await window.__imp('/src/components/logros/pantallas/todos/api.ts')).useHojasDeLogros.getState().cerrarFicha(); return true })()")
  await v.a.esp(900)
}

/** La ficha del trofeo en el mapa de logros. */
async function enElMapa(v, destino, id) {
  await importador(v.a)
  await v.a.evaluar(`(async () => { await window.__imp('/src/lib/logrosDemo.ts'); window.__demoMapa.deNuevo(); window.__demoMapa.poner({ gemas: [], emblemas: [], dorados: ['${id}'] }, '${destino}'); window.__err = []; (await window.__imp('/src/components/logros/mapa/useMapaDeLogros.ts')).useMapaDeLogros.getState().abrir({ modo: 'despues', destino: '${destino}', ciudad: '${destino === 'roma' ? 'Roma' : 'Lanzarote'}', tripId: null }); return true })()`)
  await esperar(v, hay(`[data-pantalla-mapa-logros] [data-pin="dorado"][data-pin-id="${id}"]`))
  await v.a.esp(2500)
  const escudo = await v.hay(`[data-pantalla-mapa-logros] [data-pin-id="${id}"] [data-escudo-dorado="${dorado(destino, id).dibujo}"]`)
  await v.clic(`[data-pantalla-mapa-logros] [data-pin="dorado"][data-pin-id="${id}"]`)
  await esperar(v, hay('[data-ficha-del-mapa] [data-dorado-foto-entera]'))
  await v.a.esp(900)
  const f = await imagen(v, '[data-ficha-del-mapa] [data-dorado-foto-entera]')
  if (!f) console.log('   (mapa sin foto)', await v.a.evaluar("JSON.stringify({ ficha: document.querySelector('[data-ficha-del-mapa]')?.outerHTML.slice(-900) ?? null, pines: document.querySelectorAll('[data-pin=dorado]').length, mapas: document.querySelectorAll('[data-pantalla-mapa-logros]').length, dialogos: [...document.querySelectorAll('[role=dialog]')].map((d) => d.getAttribute('aria-label')) })"))
  return { f, escudo }
}
const cerrarMapa = async (v) => {
  await v.clic('[data-pantalla-mapa-logros] [data-cruz-de-hoja]')
  await v.a.esp(900)
}

/* El tope lleno: cuatro mensajes ya dichos hoy. */
const llenarTope = (v) => v.a.evaluar(`(async () => { const st = ${R}.getState(); localStorage.setItem('trazo:companero:' + st.route.id + ':' + st.dev_simulated_today_iso, JSON.stringify(['a','b','c','d'])); window.dispatchEvent(new Event('trazo:tope-companero')); return true })()`)
const tope = (v) => v.a.evaluar(`(async () => { const st = ${R}.getState(); return localStorage.getItem('trazo:companero:' + st.route.id + ':' + st.dev_simulated_today_iso) })()`)
const SECO = { probability: Array(24).fill(0), precipitation: Array(24).fill(0), cloud: Array(24).fill(10), gust: Array(24).fill(10), temp: Array(24).fill(20) }
const poner = async (v, p) => {
  await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(p)}; window.dispatchEvent(new Event('hoy1-tiempo')); true`)
  await v.a.esp(1500)
}
const abrirZona = async (v) => {
  await v.a.evaluar("(() => { if (!document.querySelector('[data-hoy-avisos-desplegados]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
  await v.a.esp(900)
}

async function parteRoma() {
  console.log('2. En Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a } = v
  try {
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)
    const { f, t } = await encontrar(v, 'roma', 'abate_luigi', 20)
    debe(f?.src === '/fotos/dorados/abate_luigi_eric.jpg' && f.nw === 436 && f.encuadre === '50% 25%' && !/Foto:|Eric Peña/.test(t), 'abate-pantalla', `${JSON.stringify(f)}`)
    await foto(v, '2_abate_encontrado', 600)
    await seguir(v)
    await a.esp(2000)
    await cerrarPantallas(v)

    const ficha = await fichaEnGrande(v, 'roma', 'abate_luigi')
    debe(ficha.f?.src === '/fotos/dorados/abate_luigi_eric.jpg' && entera(ficha.f) && !(await v.hay('[data-ficha-dorado] [data-dorado-foto-credito]')) && (await v.hay('[data-ficha-dorado] [data-escudo-dorado="abate_luigi"]')), 'abate-ficha-entera', JSON.stringify(ficha.f))
    await foto(v, '3_abate_ficha', 600)
    await a.evaluar("(() => { document.querySelector('[data-ficha-dorado] [data-dorado-foto-entera]')?.scrollIntoView({ block: 'center' }); return true })()")
    await foto(v, '3b_abate_ficha_foto', 600)
    await cerrarLogros(v)

    const mapa = await enElMapa(v, 'roma', 'abate_luigi')
    debe(mapa.escudo && mapa.f?.src === '/fotos/dorados/abate_luigi_eric.jpg' && entera(mapa.f), 'abate-mapa', JSON.stringify(mapa.f))
    await foto(v, '4_abate_mapa', 1500)
    await cerrarMapa(v)

    // El tope lleno: la lluvia sale igual (y no gasta sitio), y el calor también.
    await limpiar(a)
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    await montar(v, { dia: 2, min: 11 * 60 + 30 })
    await cerrarPantallas(v)
    await llenarTope(v)
    await poner(v, { ...SECO, temp: Array(24).fill(33) })
    await abrirZona(v)
    const calor = (await v.hay('[data-hoy-calor]')) ? await v.texto('[data-hoy-calor]') : ''
    debe(/33/.test(calor) && /Sí, descansamos/.test(calor) && (await tope(v)) === '["a","b","c","d"]', 'calor-con-el-tope-lleno', calor || (await v.texto('[data-hoy-avisos]')))
    await foto(v, '6_calor_con_tope_lleno', 600)

    await limpiar(a)
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    // Un día de Roma que tenga su línea «Si llueve».
    const conPlan = await v.ev(`(async () => { const r = ${R}.getState().route; return r.days.find((d) => d.dayNumber > 2 && (d.rainPlan?.text || d.rainPlanB?.note) && d.stops.length > 2)?.dayNumber ?? null })()`)
    debe(Boolean(conPlan), 'dia-con-si-llueve', `día ${conPlan}`)
    await montar(v, { dia: conPlan ?? 3, min: 9 * 60 })
    await cerrarPantallas(v)
    await llenarTope(v)
    // La «lluvia de prueba» de siempre (solo en local) y HOY se vuelve a montar.
    await v.ev(`${R}.getState().setMode('explore')`)
    await a.esp(700)
    await a.evaluar("(() => { sessionStorage.setItem('trazo:lluvia-de-prueba', '1'); return true })()")
    await v.ev(`${R}.getState().setMode('today')`)
    await a.esp(3500)
    await abrirZona(v)
    const lluvia = (await v.hay('[data-aviso-lluvia]')) ? await v.texto('[data-aviso-lluvia]') : ''
    debe(/lluvia|llover/i.test(lluvia) && (await v.hay('[data-hoy-companero=tiempo] [data-aviso-lluvia]')) && (await tope(v)) === '["a","b","c","d"]', 'roma-lluvia-con-el-tope-lleno', lluvia || (await v.texto('[data-hoy-avisos]')))
    await foto(v, '5_roma_lluvia_con_tope_lleno', 600)
  } finally {
    await v.cerrar()
  }
}

async function parteLanzarote() {
  console.log('3. En Lanzarote (iPhone 390x844)')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a } = v
  try {
    // La Veleta: la tarjeta, la pantalla del Dorado encontrado y, con los otros cuatro ya hallados, la colección.
    await limpiar(a)
    await montar(v, { dia: 2, min: 9 * 60 })
    await cerrarPantallas(v)
    await a.evaluar("(() => { window.__demoDorados.poner('lanzarote', ['fobos', 'robalo', 'montana_blanca', 'diablo_timanfaya']); return true })()")
    const veleta = dorado('lanzarote', 'veleta_arrieta')
    await donde(v, aMetros(veleta, 1500), 'lanzarote')
    await esperar(v, hay('[data-dorado-tarjeta]'))
    debe(/DORADO \d DE 5[\s\S]*Hay un Dorado cerca/.test(await v.texto('[data-dorado-tarjeta]')) /* (V112c) */, 'veleta-tarjeta', await v.texto('[data-dorado-tarjeta]'))
    const e = await encontrar(v, 'lanzarote', 'veleta_arrieta', 20)
    debe(/Veleta de Arrieta/.test(e.t) && /primer juguete del viento/.test(e.t) && e.t.includes(veleta.donde) && e.f?.src === '/fotos/dorados/veleta_arrieta.jpg' && e.f.nw > 0, 'veleta-encontrada', e.t)
    await foto(v, '1_veleta_encontrada', 600)
    await seguir(v)
    await esperar(v, hay('[data-coleccion-dorada]'))
    await a.esp(8200)
    const cd = await a.evaluar("(() => (document.querySelector('[data-coleccion-dorada]')?.closest('[role=dialog]') ?? document.body).innerText.replace(/\\s+/g, ' '))()")
    debe(/colección oculta de los Dorados de Lanzarote/i.test(cd) && /5 de 5/i.test(cd) && (await v.hay('[data-coleccion-dorada=volcan]')), 'coleccion-de-lanzarote-5-de-5', cd)
    await foto(v, '1b_coleccion_5_de_5', 400)
    await seguir(v)
    await a.esp(2000)
    await cerrarPantallas(v)

    // El Róbalo.
    await limpiar(a)
    await a.evaluar("(() => { window.__demoDorados.poner('lanzarote', []); return true })()")
    await montar(v, { dia: 2, min: 9 * 60 + 10 })
    await cerrarPantallas(v)
    const r = await encontrar(v, 'lanzarote', 'robalo', 20)
    debe(r.f?.src === '/fotos/dorados/robalo.jpg' && r.f.nw === 900 && r.f.encuadre === '50% 10%' && !/Foto:|Eric Peña/.test(r.t), 'robalo-pantalla', JSON.stringify(r.f))
    await foto(v, '7_robalo_encontrado', 600)
    await seguir(v)
    await a.esp(2000)
    await cerrarPantallas(v)
    const ficha = await fichaEnGrande(v, 'lanzarote', 'robalo')
    debe(ficha.f?.src === '/fotos/dorados/robalo.jpg' && entera(ficha.f) && !(await v.hay('[data-ficha-dorado] [data-dorado-foto-credito]')), 'robalo-ficha-entera', JSON.stringify(ficha.f))
    await foto(v, '8_robalo_ficha', 600)
    await a.evaluar("(() => { document.querySelector('[data-ficha-dorado] [data-dorado-foto-entera]')?.scrollIntoView({ block: 'center' }); return true })()")
    await foto(v, '8b_robalo_ficha_foto', 600)
    await cerrarLogros(v)
    const mapa = await enElMapa(v, 'lanzarote', 'robalo')
      debe(mapa.escudo && mapa.f?.src === '/fotos/dorados/robalo.jpg' && entera(mapa.f) && !(await v.hay('[data-ficha-del-mapa] [data-dorado-foto-credito]')), 'robalo-mapa', JSON.stringify(mapa.f))
    await foto(v, '9_robalo_mapa', 1500)
    await cerrarMapa(v)
    const mv = await enElMapa(v, 'lanzarote', 'veleta_arrieta')
    debe(mv.escudo && mv.f?.src === '/fotos/dorados/veleta_arrieta.jpg' && entera(mv.f), 'veleta-trofeo-en-el-mapa', JSON.stringify(mv.f))
    await foto(v, '10_veleta_mapa', 1500)
    await cerrarMapa(v)

    // El tope lleno: lluvia, nubes y viento salen igual, de uno en uno, y no gastan sitio.
    await limpiar(a)
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; window.__hoy1HoraLocal = 9; true`)
    await montar(v, { dia: 2, min: 8 * 60 })
    await cerrarPantallas(v)
    await llenarTope(v)
    await poner(v, { ...SECO, probability: Array.from({ length: 24 }, (_, h) => (h >= 10 && h <= 19 ? 80 : 0)), precipitation: Array.from({ length: 24 }, (_, h) => (h >= 10 && h <= 19 ? 1.2 : 0)) })
    const filas = await a.evaluar("document.querySelectorAll('[data-hoy-avisos] [data-hoy-aviso-id]').length")
    debe(filas === 1, 'de-uno-en-uno', `${filas} aviso a la vista`)
    await abrirZona(v)
    const lz = (await v.hay('[data-tiempo-tarjeta=lluvia]')) ? await v.texto('[data-tiempo-tarjeta=lluvia]') : ''
    debe(/lluvia|llover/i.test(lz) && (await tope(v)) === '["a","b","c","d"]', 'lanza-lluvia-con-el-tope-lleno', lz || (await v.texto('[data-hoy-avisos]')))
    await foto(v, '11_lanza_lluvia_con_tope_lleno', 600)
    // La cruz: una vez cada uno.
    await v.clic('[data-tiempo-tarjeta=lluvia] [data-tiempo-cerrar] button')
    await a.esp(900)
    await poner(v, { ...SECO, probability: Array(24).fill(80), precipitation: Array(24).fill(1.2) })
    debe(!(await v.hay('[data-tiempo-tarjeta=lluvia]')), 'una-vez-cada-uno', 'cerrado con su cruz, no vuelve ese día')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanzarote()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ${f.regla}: ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)
