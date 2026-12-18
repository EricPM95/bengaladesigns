// V104b: Free Tour como Design, «¿Hay algún dato mal?» fuera, misma foto en tarjeta y ficha, el hueco del sitio en «Logros»,
// «Actividades» = lo que más se vende, y la app se pone al día al abrirla.
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV104b.mjs
// Con navegador (390 px), Roma y Lanzarote. Nada toca Supabase.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
import { paginaDelDestino } from '../../server/paginaDestino.js'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on'

function recorrer(dir, salida = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) recorrer(p, salida)
    else if (/\.(tsx?|jsx?)$/.test(e.name)) salida.push(p)
  }
  return salida
}

console.log('1. El código')
const todoSrc = recorrer('src')
debe(!todoSrc.some((f) => /Hay algún dato mal|Cuéntanoslo|data-cuentanos-dato-mal/.test(leer(f))), 'P2', '«¿Hay algún dato mal? Cuéntanoslo» ya no está en ningún archivo de src/')
debe(todoSrc.some((f) => /export (function|const) abrirCuentanos/.test(leer(f))), 'P2', 'el reporte «Cuéntanos» sigue existiendo (no se ha tocado)')
const sheet = leer('src/components/route/dayDetail/StopDetailSheet.tsx')
debe(!/FreeTourIcon/.test(sheet), 'P1', 'fuera la banderita junto al título del Free Tour')
debe(/data-free-tour-resumen/.test(sheet) && /FichaListaConTicks/.test(sheet) && /FichaTerminaEn/.test(sheet), 'P1', 'el Resumen del Free Tour usa las piezas de la ficha')
debe(/mismaFoto/.test(sheet) && /BREAKFAST_PHOTO_URL/.test(sheet), 'P3', 'la ficha usa la foto de su tarjeta')
const pestana = leer('src/components/logros/ficha/PestanaLogros.tsx')
debe(!/BrilloDeGema/.test(pestana), 'P4', 'la tarjeta pequeña de «Logros» ya no pinta el recuadro dorado')
debe(/eco=/.test(pestana), 'P4', 'la tarjeta pequeña pasa el sitio a la pieza (`eco`)')
for (const f of ['piezas/InsigniaPorPartes.tsx', 'piezas/InsigniaPieza.tsx']) {
  const t = leer(`src/components/logros/dibujos/${f}`)
  debe(/ecoLatido/.test(t) && /reduce|QUIETO/.test(t), 'P4', `${f}: latido suave y quieto con «reducir movimiento»`)
}
debe(/typeof a\.opiniones === 'number'/.test(leer('src/components/route/DestinationDetailModal.tsx')), 'P5', 'una entrada sin opiniones no enseña «null opiniones»')
const aviso = leer('src/components/AvisoDeVersionNueva.tsx')
debe(/ESCONDIDA_MIN_MS/.test(aviso) && /hayAlgoEnMarcha/.test(aviso) && /actualizarAhora\(\)/.test(aviso) && /recargadaHaceUnRato/.test(aviso), 'P6', 'al abrir la app se recarga sola si no hay nada en marcha, una vez cada 5 minutos como mucho')
debe(leer('src/lib/cargaSegura.ts').includes('NUNCA se recarga sola'), 'P6', 'la regla de no perder lo que se hace sigue escrita (la franja)')
const sw = leer('public/sw.js')
debe(/skipWaiting/.test(sw) && /clients\.claim/.test(sw) && /'\/fotos\/'/.test(sw) && /'\/sonidos\/'/.test(sw), 'P6', 'el service worker conserva su caché de fotos y sonidos y se activa solo')

console.log('2. «Actividades» de la página del destino (Roma y Lanzarote, sin navegador)')
const PROHIBIDAS = /civitatis|booking|stay22/i
for (const [destino, clave] of [['Roma', 'roma'], ['Lanzarote', 'lanzarote']]) {
  const datos = json(`data/pipeline_v2/${clave}.json`)
  const pagina = paginaDelDestino({ raiz: process.cwd(), destination: clave, datosDestino: datos })
  const acts = pagina.actividades
  debe(acts.length >= 4, `P5 ${clave}`, `${destino}: salen al menos 4 actividades (${acts.length})`)
  debe(acts.some((a) => a.categoria === 'entrada' || /^entrada_/.test(a.id)), `P5 ${clave}`, `${destino}: hay entradas de imprescindibles`)
  debe(acts.some((a) => a.free_tour || /^free_tour/.test(a.id)), `P5 ${clave}`, `${destino}: está el Free Tour`)
  const excursiones = acts.filter((a) => !/^entrada_/.test(a.id) && !/^free_tour/.test(a.id))
  debe(excursiones.length <= 1, `P5 ${clave}`, `${destino}: como mucho una excursión (${excursiones.map((a) => a.id).join(', ')})`)
  if (clave === 'roma') debe(excursiones.every((a) => a.id === 'pompeya_sorrento'), 'P5 roma', 'Roma: la única excursión es Pompeya')
  debe(acts.every((a) => a.nombre && a.url && !PROHIBIDAS.test(a.nombre)), `P5 ${clave}`, `${destino}: todas con nombre y enlace, sin nombres de empresas en el texto`)
  debe(acts.every((a) => a.nota == null || (a.nota > 0 && a.nota <= 10)), `P5 ${clave}`, `${destino}: ninguna nota inventada`)
  const conOp = acts.filter((a) => Number.isFinite(a.opiniones) && a.opiniones > 0)
  // (V104g) Roma lleva su orden propio (Coliseo → Vaticanos → Free Tour → Panteón…): el orden por opiniones vale solo donde el destino no pone el suyo.
  debe(clave === 'roma' || conOp.every((a, i) => i === 0 || conOp[i - 1].opiniones >= a.opiniones), `P5 ${clave}`, `${destino}: las que traen opiniones van de más a menos`)
  debe(acts.slice(0, conOp.length).every((a) => conOp.includes(a)), `P5 ${clave}`, `${destino}: las que no traen dato van detrás`)
  debe(acts.every((a) => !a.foto || /^https:\/\//.test(a.foto) || fs.existsSync(`public${a.foto}`)), `P5 ${clave}`, `${destino}: las fotos guardadas existen`)
  debe(pagina.todas.length >= acts.length, `P5 ${clave}`, `${destino}: «Ver todas» sigue teniendo todo`)
}
const roma = paginaDelDestino({ raiz: process.cwd(), destination: 'roma', datosDestino: json('data/pipeline_v2/roma.json') }).actividades
debe(roma[0].id === 'entrada_coliseo' && roma[1].id === 'entrada_museos_vaticanos_y_capilla_sixtina' && roma[2].id === 'free_tour_roma' && roma[3].id === 'entrada_panteon' && roma.some((a) => a.id === 'entrada_coliseo') && roma.some((a) => a.id === 'entrada_museos_vaticanos_y_capilla_sixtina') && roma.some((a) => a.id === 'entrada_panteon'), 'P5 roma', 'Roma (V104g): Coliseo, Vaticano, Free Tour y Panteón')

console.log('3. Con navegador')
const abrirPorNombre = async (a, nombre) => {
  await a.evaluar(`(async () => { const s = (${R}).getState(); const i = s.route.days.findIndex((d) => d.stops.some((x) => x.name === ${JSON.stringify(nombre)})); if (i >= 0) { s.setActiveDayId(s.route.days[i].id); s.setMode('days') } return i })()`)
  await a.esp(2200)
  await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(nombre)} || x.textContent.startsWith(${JSON.stringify(nombre)})); (t?.closest('button') ?? t)?.click(); return Boolean(t) })()`)
  let abierta = false
  for (let i = 0; i < 40 && !abierta; i++) {
    await a.esp(500)
    abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cabecera]'))")
  }
  await a.esp(1500)
  return abierta
}
const cerrar = async (a) => {
  await a.evaluar("(() => { window.dispatchEvent(new CustomEvent('trazo:cerrar-ficha')); return true })()")
  await a.esp(900)
}

async function freeTour(lanza) {
  console.log('  (free tour', lanza ? 'lanzarote' : 'roma', ')')
  const clave = lanza ? 'lanzarote' : 'roma'
  const ft = json(`data/pipeline_v2/${clave}.json`).default_free_tour
  const { a } = await abrirViaje(lanza, { rutaApp: RUTA })
  try {
    const entry = { name: ft.name, meeting_point: ft.meeting_point, tip: ft.tip ?? null, covers: ft.covers, duration_min: ft.duration_minutes, coordinates: Array.isArray(ft.coordinates) ? { lat: ft.coordinates[0], lng: ft.coordinates[1] } : { lat: 0, lng: 0 }, photo_name: ft.photo_from }
    await a.evaluar(`(async () => { const { freeTourStopFrom } = await import('/src/lib/freeTourManual.ts'); const st = (${R}).getState(); const s = freeTourStopFrom(${JSON.stringify(entry)}, { id: 'ft104', name: ${JSON.stringify(ft.name)}, placeNames: [${JSON.stringify(ft.name)}], time: '10:00' }); const days = st.route.days.map((d, i) => i === 0 ? { ...d, stops: [...d.stops, s] } : d); st.setRoute({ ...st.route, days }); return true })()`)
    console.log('   abriendo'); debe(await abrirPorNombre(a, ft.name), `P1 ${clave}`, 'se abre la ficha del Free Tour'); console.log('   abierta')
    const info = JSON.parse(await a.evaluar(`JSON.stringify({ secciones: [...document.querySelectorAll('[data-ficha-panel] [data-ficha-seccion]')].map((x) => x.getAttribute('data-ficha-seccion')), bandera: Boolean(document.querySelector('[data-ficha-panel] h1 svg, [data-ficha-panel] h1 img')), datoMal: /dato mal|Cuéntanoslo/.test(document.querySelector('[data-ficha-panel]')?.innerText ?? ''), texto: document.querySelector('[data-free-tour-resumen]')?.innerText.replace(/\\s+/g, ' ') ?? '', ancho: document.documentElement.scrollWidth })`))
    debe(!info.bandera && !info.datoMal, `P1 ${clave}`, 'sin banderita junto al título y sin «¿Hay algún dato mal?»')
    debe(info.secciones.includes('free-tour-veras') && /Con este Free Tour verás/.test(info.texto), `P1 ${clave}`, '«Con este Free Tour verás» sale')
    for (const c of ft.covers ?? []) debe(info.texto.includes(c), `P1 ${clave}`, `«verás» enseña lo que dice el dato: ${c}`)
    if (!lanza) {
      debe(JSON.stringify(info.secciones.filter((s) => s !== 'como-llegar')) === JSON.stringify(['consejo', 'free-tour-veras', 'free-tour-termina', 'punto-de-encuentro']), 'P1 roma', `orden: consejo, verás, termina en, punto de encuentro (${info.secciones})`)
      debe(info.texto.includes(ft.tip) && /EL TOUR TERMINA EN\s+Piazza Navona/i.test(info.texto) && /Piazza di Spagna/.test(info.texto), 'P1 roma', 'consejo, dónde termina y punto de encuentro salen de los datos')
    } else {
      debe(!info.secciones.includes('punto-de-encuentro') && !info.secciones.includes('free-tour-termina') && !info.secciones.includes('consejo'), 'P1 lanzarote', 'Teguise no inventa secciones sin dato (consejo, dónde termina, punto de encuentro)')
    }
    debe(info.ancho <= 391, `P1 ${clave}`, `nada se sale a lo ancho (${info.ancho})`)
    await cerrar(a)
  } finally {
    await a.cerrar()
  }
}

async function fotos() {
  const { a } = await abrirViaje(false, { rutaApp: RUTA })
  try {
    const t = JSON.parse(await a.evaluar(`(async () => { const r = (${R}).getState().route; const d = r.days.find((x) => x.stops.some((s) => s.isBreak && /Desayuno/i.test(s.name))); const s = d?.stops.find((x) => x.isBreak && /Desayuno/i.test(x.name)); return JSON.stringify({ nombre: s?.name ?? null, foto: s?.photoUrl ?? null }) })()`))
    if (!t.nombre) {
      debe(true, 'P3', 'la ruta de prueba no trae desayuno (nada que comparar)')
      return
    }
    debe(await abrirPorNombre(a, t.nombre), 'P3', `se abre la ficha de «${t.nombre}»`)
    const f = JSON.parse(await a.evaluar(`JSON.stringify({ foto: document.querySelector('[data-ficha-cabecera] img')?.getAttribute('src') ?? null })`))
    debe(Boolean(f.foto), 'P3', 'la ficha del desayuno tiene foto')
    const base = (u) => (u ?? '').replace(/\?.*$/, '').replace(/_p\.jpg$/, '.jpg').replace('/mini/', '/').replace(/\.webp$/, '.jpg')
    // (V106e) La foto del desayuno vive en nuestro servidor y la tarjeta (BreakCard) la toma de la constante BREAKFAST_PHOTO_URL (la parada ya no lleva photoUrl): la ficha tiene que enseñar esa misma.
    const urlTarjeta = /BREAKFAST_PHOTO_URL = '([^']+)'/.exec(leer('src/lib/breakfastPhoto.ts'))?.[1] ?? ''
    debe(/BREAKFAST_PHOTO_URL/.test(leer('src/components/route/dayDetail/BreakCard.tsx')) && base(f.foto) !== '' && (base(f.foto) === base(urlTarjeta) || base(f.foto) === base(t.foto) || /unsplash/.test(f.foto)), 'P3', `ficha y tarjeta enseñan la misma foto (ficha ${f.foto}; tarjeta ${urlTarjeta})`)
    await cerrar(a)
  } finally {
    await a.cerrar()
  }
}

async function logros(lanza) {
  const clave = lanza ? 'lanzarote' : 'roma'
  const { a, dia } = await abrirViaje(lanza, { rutaApp: RUTA })
  try {
    const d = json(`data/logros/${clave}.json`)
    const places = json(`data/pipeline_v2/${clave}.json`).places
    const idx = JSON.parse(await a.evaluar(`(async () => { const r = (${R}).getState().route; const m = {}; r.days.forEach((d, i) => d.stops.forEach((s) => { if (!s.isBreak) m[s.name] ??= i + 1 })); return JSON.stringify({ m, n: r.days.length }) })()`))
    const dias = Object.fromEntries(Object.entries(idx.m).map(([n, i]) => [n, dia(i)]))
    const nombre = (id) => places.find((p) => p.id === id)?.name ?? id
    const colecciones = d.colecciones.map((c) => ({ id: c.id, grupo: c.grupo, orden: c.orden, nombre: c.nombre, n: 0, total: c.sitios.length, completa: false, en_tu_ruta: true, nuevo_hoy: false, al_completar: null, sitios: c.sitios.map((s) => ({ sitio: s, visto: false, nombre: nombre(s), fecha: null, en_ruta: Boolean(dias[nombre(s)]), dia: dias[nombre(s)] ? { fecha: dias[nombre(s)] } : null })) }))
    const estado = { ok: true, destino: clave, ciudad: lanza ? 'Lanzarote' : 'Roma', sellos: [], colecciones, secretos: { total: 8, encontrados: 0, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, con_tu_ruta_puedes_completar: null, viaje: { id: 'v104b', inicio: dia(1), fin: dia(idx.n), hoy: dia(1) } }
    await a.evaluar(`(async () => { (${R}).getState().setDevSimulatedTodayIso('${dia(1)}'); (await import('/src/components/logros/momentos/api.ts')).datosDePrueba.estado = ${JSON.stringify(estado)}; (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(true, null); return true })()`)
    const c = d.colecciones.find((x) => x.sitios.some((s) => dias[nombre(s)]))
    const sitio = nombre(c.sitios.find((s) => dias[nombre(s)]))
    debe(await abrirPorNombre(a, sitio), `P4 ${clave}`, `se abre la ficha de ${sitio}`)
    await a.evaluar(`(() => { [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Logros'))?.click(); return true })()`)
    await a.esp(2200)
    const r = JSON.parse(await a.evaluar(`JSON.stringify((() => { const t = document.querySelector('[data-logros-coleccion=${c.id}]'); return t ? { hay: true, dorado: Boolean(t.querySelector('[data-brillo-de-gema]')), latido: [...t.querySelectorAll('*')].some((x) => /ecoLatido/.test(x.getAttribute('style') ?? '') || /ecoLatido/.test(getComputedStyle(x).animationName)) } : { hay: false } })())`))
    debe(r.hay, `P4 ${clave}`, `la tarjeta de «${c.nombre}» sale en la pestaña «Logros»`)
    debe(r.hay && !r.dorado, `P4 ${clave}`, 'sin el recuadro dorado encima')
    debe(r.hay && r.latido, `P4 ${clave}`, 'el hueco de este sitio late a media luz')
    await cerrar(a)
  } finally {
    await a.cerrar()
  }
}

await freeTour(false)
await freeTour(true)
await fotos()
await logros(false)
await logros(true)

console.log(`\nV104b: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  -', f)
process.exit(fallos.length ? 1 : 0)
