// V95b · EL MAPA DE LOGROS (las cuentas del servidor, las dos entradas, los filtros, cada ficha con sus botones, [Añadir a hoy] con la regla de los 15 minutos, después del viaje y Lanzarote).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV95b.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V95b_capturas/.
// No toca el Supabase de producción (cuentas=off, logros de demo, repo en memoria). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { doradosParaElMovil } from '../../server/logros/dorados.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V95b_capturas'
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
const CAT = { roma: json('data/pipeline_v2/roma.json'), lanzarote: json('data/pipeline_v2/lanzarote.json') }
const unicos = (d) => [...new Set(DEST[d].colecciones.flatMap((c) => c.sitios))]
const normal = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\((noche|por fuera)\)\s*$/i, '').trim()
const idDe = (d, nombre) => CAT[d].places.find((p) => normal(p.name) === normal(nombre))?.id ?? null

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v95b-')), 'm.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' }, loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' } })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. El servidor y las cuentas (sin navegador)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const r = repoEnMemoria()
  const dias = [
    { id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 's1', name: 'Coliseo' }] },
    { id: 'd2', dayNumber: 2, city: 'Roma', stops: [{ id: 's2', name: 'Panteón' }, { id: 's3', name: 'Piazza Navona' }] },
  ]
  r.e.viajes.push({ id: 'trip-1', traveler_id: 'ana', route: { id: 'trip-1', destination: 'Roma', answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' } }, days: dias } })
  let ahora = new Date('2026-03-11T10:00:00Z')
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => ahora, cobro: false, azar: () => 0 })
  const dar = (destino, logro, escalon) => r.e.logros.push({ user_id: 'ana', destino, logro, escalon, ganado_en: '2026-03-10T10:20:00Z', trip_id: 'trip-1' })
  const vacio = await s.mapa('ana', { destino: 'roma', trip_id: 'trip-1' })
  debe(vacio.ok && vacio.gemas.length === unicos('roma').length && vacio.gemas.every((g) => Number.isFinite(g.lat) && Number.isFinite(g.lng) && g.nombre !== g.sitio) && vacio.trofeos.length === 0 && vacio.coleccion_dorada === null && vacio.dorados_hallados.length === 0, 'servidor-vacio', `${vacio.gemas.length} gemas, ${vacio.trofeos.length} trofeos`)
  const texto = JSON.stringify(vacio)
  const secretos = DEST.roma.dorados.sitios.filter((x) => texto.includes(x.nombre) || texto.includes(String(x.lat)))
  debe(secretos.length === 0 && !/Boca de la Verdad|Dorados de Roma"\s*,\s*"total/.test(texto), 'lo-no-encontrado-no-viaja', secretos.map((x) => x.nombre).join() || 'ni nombres ni puntos de lo no encontrado')

  for (const c of ['imprescindibles', 'cuatro_joyas', 'roma_antigua']) dar('roma', 'pedazo', `${c}:coliseo`)
  dar('roma', 'emblema', 'panteon')
  dar('*', 'dorado', 'roma:pasquino')
  const algo = await s.mapa('ana', { destino: 'roma', trip_id: 'trip-1' })
  const col = algo.gemas.find((g) => g.sitio === 'coliseo')
  debe(col.colecciones.filter((c) => c.ganada).length === 3 && col.colecciones.every((c) => c.fecha === '2026-03-10' && /^\d\d:\d\d$/.test(c.hora)) && col.zona && col.minutos > 0, 'gema-con-sus-colecciones', `${col.nombre} · ${col.zona} · ${col.minutos} min · ${col.colecciones.length} colecciones`)
  debe(algo.trofeos.map((t) => `${t.tipo}:${t.id}`).sort().join() === 'dorado:pasquino,emblema:panteon' && algo.coleccion_dorada === null && algo.viaje?.hoy === '2026-03-11', 'solo-lo-encontrado', algo.trofeos.map((t) => t.titulo).join(' · '))
  const navona = algo.gemas.find((g) => g.sitio === 'piazza_navona')
  debe(navona.paradas.some((p) => p.fecha === '2026-03-11'), 'paradas-de-la-ruta', JSON.stringify(navona.paradas))
  for (const x of ['abate_luigi', 'madama_lucrezia', 'facchino', 'babuino']) dar('*', 'dorado', `roma:${x}`)
  dar('*', 'coleccion_dorados', 'roma')
  const todo = await s.mapa('ana', { destino: 'roma', trip_id: 'trip-1' })
  debe(todo.coleccion_dorada?.total === 5 && todo.trofeos.filter((t) => t.tipo === 'dorado').length === 5, 'coleccion-oculta-solo-al-conseguirla', todo.coleccion_dorada?.nombre)
  ahora = new Date('2026-04-02T10:00:00Z')
  const despues = await s.mapa('ana', { destino: 'roma', trip_id: 'trip-1' })
  const sinViaje = await s.mapa('ana', { destino: 'roma' })
  debe(despues.reto === null && sinViaje.reto === null && sinViaje.viaje === null, 'sin-reto-fuera-del-viaje', 'el reto del día solo mientras dura el viaje')
  const lz = await s.mapa('ana', { destino: 'lanzarote' })
  debe(lz.ok && lz.gemas.length === unicos('lanzarote').length && lz.gemas.every((g) => g.lat > 28.7 && g.lat < 29.4), 'lanzarote-todas-con-su-punto', `${lz.gemas.length} de ${unicos('lanzarote').length} sitios (las bodegas incluidas)`)
  const momento = await (async () => {
    const q = repoEnMemoria()
    q.e.logros.push({ user_id: 'ana', destino: 'roma', logro: 'emblema', escalon: 'madrugador', ganado_en: '2026-03-10T06:00:00Z', trip_id: null })
    const t = crearServicioLogros({ repo: q, datos, catalogos, ahora: () => ahora, cobro: false })
    return (await t.mapa('ana', { destino: 'roma' })).trofeos
  })()
  debe(momento.length === 0, 'momento-sin-sitio-no-sale', 'un emblema de momento sin la foto que dice dónde fue no se pinta (no se inventa un punto)')
  debe(/'\/api\/logros\/mapa'/.test(leer('server/logros/rutas.js')) && /CADA CUÁNTO/.test(leer('server/logros/servicio.js').split('async function mapa(')[0].slice(-600)) && /CADA CUÁNTO/.test(leer('src/components/logros/mapa/api.ts')), 'v36-comentado', 'la consulta nueva dice cada cuánto y cuánto baja')

  const M = await empaquetar("export * from './src/components/logros/mapa/logica.ts'")
  const chips = M.chipsDelMapa(algo)
  const tuyas = algo.gemas.filter(M.gemaTuya).length
  debe(chips[0].texto === 'Todas' && chips[0].cuenta === `${tuyas}/${algo.gemas.length}` && chips[1].texto === 'Trofeos' && chips[1].cuenta === String(tuyas + algo.trofeos.length) && chips.length === 2 + DEST.roma.colecciones.length && !chips.some((c) => /Dorados/.test(c.texto)), 'filtros-con-cuenta', chips.slice(0, 5).map((c) => `${c.texto} ${c.cuenta}`).join(' · '))
  debe(chips.some((c) => c.texto === 'Imprescindibles' && c.cuenta === '1/8') && chips.some((c) => c.texto === 'La Roma antigua' && c.cuenta === '1/6'), 'filtro-por-coleccion', 'Imprescindibles 1/8 · La Roma antigua 1/6')
  debe(M.chipsDelMapa(todo).some((c) => c.id === 'dorados' && c.cuenta === '5/5'), 'filtro-dorados-al-conseguirla', 'con la colección oculta conseguida, su filtro')
  const en = (f) => M.pinesDelMapa(algo, f).filter((p) => p.que.tipo === 'gema' && p.que.gema.sitio === 'coliseo').length
  debe(en('todas') === 1 && en('imprescindibles') === 1 && en('cuatro_joyas') === 1 && en('roma_antigua') === 1 && en('miradores') === 0, 'gema-en-todos-sus-filtros', 'el Coliseo sale en sus tres colecciones')
  const trofeos = M.pinesDelMapa(algo, 'trofeos')
  debe(trofeos.length === tuyas + algo.trofeos.length && trofeos.every((p) => p.que.tipo === 'trofeo' || p.que.tuya), 'trofeos-sin-gris', `${trofeos.length}, ninguno en gris`)
  debe(M.fechaConDia('2026-03-10') === 'Martes 10 de marzo' && M.duracion(90) === '1 h 30 min' && M.duracion(30) === '30 min', 'textos', `${M.fechaConDia('2026-03-10')} · ${M.duracion(90)}`)
  const reto = { coleccion: 'roma_antigua', nombre: 'La Roma antigua', faltan: 1, total: 6, completable_hoy: false, faltan_fuera: [], sitios: [{ sitio: 'circo_maximo', nombre: 'Circo Máximo', ganado: false, estado: 'fuera' }] }
  debe(M.retoEnElMapa(reto, algo)?.texto === 'Con esta completas «La Roma antigua»' && M.retoEnElMapa(reto, algo, true)?.texto === 'Con esta completáis «La Roma antigua»', 'reto-texto', M.retoEnElMapa(reto, algo)?.texto)

  // Las imágenes quietas de los trofeos.
  const faltan = ['roma', 'lanzarote'].flatMap((d) => DEST[d].emblemas.filter((e) => !fs.existsSync(`public/trofeos/${d}/${e.id}.webp`)).map((e) => `${d}/${e.id}`))
  const kb = ['roma', 'lanzarote'].flatMap((d) => fs.readdirSync(`public/trofeos/${d}`).map((f) => fs.statSync(`public/trofeos/${d}/${f}`).size)).reduce((a, b) => a + b, 0) / 1024
  debe(faltan.length === 0 && kb < 500 && fs.existsSync('docs/dias/V95b_TROFEOS.html'), 'trofeos-quietos', faltan.join() || `${DEST.roma.emblemas.length} de Roma y ${DEST.lanzarote.emblemas.length} de Lanzarote, ${Math.round(kb)} KB; hoja docs/dias/V95b_TROFEOS.html`)
  const fuentes = fs.readdirSync('src/components/logros/mapa').map((f) => leer(`src/components/logros/mapa/${f}`)).join('\n')
  debe(!/animado(=\{true\}|\s*\/>|\s)|animation:|setInterval/.test(fuentes), 'nada-se-anima', 'en el mapa no se anima nada')
}

/* ═══ Ayudas de navegador ═══ */
const importador = (a) => a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
const esperar = async (v, js, n = 50) => {
  for (let i = 0; i < n; i++) {
    if (await v.a.evaluar(js).catch(() => false)) return true
    await v.a.esp(300)
  }
  return false
}
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const noHay = (sel) => `!document.querySelector(${JSON.stringify(sel)})`
const cerrarPantallas = async (v) => {
  for (let i = 0; i < 6; i++) {
    const hubo = await v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar|Dejarlo como está)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
    if (!hubo) break
    await v.a.esp(800)
  }
}
const foto = async (v, nombre, ms = 1500) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  await v.a.esp(ms)
  await v.a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const estadoDe = (v, d, hoy) => {
  const ini = v.sonda.start
  const fin = new Date(new Date(`${ini}T12:00:00Z`).getTime() + (v.sonda.dias.length - 1) * 86400000).toISOString().slice(0, 10)
  const ciudad = d === 'roma' ? 'Roma' : 'Lanzarote'
  const s = DEST[d].sellos[0]
  return { ok: true, destino: d, ciudad, sellos: [{ id: s.id, nombre: s.nombre, grado: 'bronce', nombre_grado: 'Primer paso', linea: null, n: 3, total: 8, siguiente: { grado: 'plata', faltan: 2, nombre: 'Plata' }, alcanzados: ['bronce'] }], colecciones: [], secretos: { total: 14, encontrados: 2, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, viaje: { id: 'demo-viaje', inicio: ini, fin, hoy } }
}
const ponerEstado = async (v, estado) => {
  await importador(v.a)
  await v.a.evaluar(`(async () => { const api = await window.__imp('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = ${JSON.stringify(estado)}; return true })()`)
}
const abrirHoja = async (v) => {
  await v.a.evaluar("(async () => { const m = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); m.useMomentosUI.getState().abrirHojaLogros(); return true })()")
  await esperar(v, hay('[data-hoja-logros]'))
  await v.a.esp(1200)
}
const demoMapa = (v, p, d = 'roma') => v.a.evaluar(`(async () => { await window.__imp('/src/lib/logrosDemo.ts'); window.__demoMapa.deNuevo(); window.__demoMapa.poner(${JSON.stringify(p)}, ${JSON.stringify(d)}); return true })()`)
const abrirDesdeLaHoja = async (v) => {
  await v.clic('[data-abrir-mapa-de-logros="hoja"]')
  await esperar(v, hay('[data-pantalla-mapa-logros] [data-mapa-filtros]'))
  await esperar(v, hay('[data-pantalla-mapa-logros] [data-mapa-de-logros="mapa"]'), 30)
  await v.a.esp(1500)
}
const cerrarMapa = async (v) => {
  await v.clic('[data-pantalla-mapa-logros] [data-cruz-de-hoja]')
  await v.a.esp(900)
}
const pines = (v) => v.a.evaluar("JSON.stringify([...document.querySelectorAll('[data-pantalla-mapa-logros] [data-pin]')].filter((e) => e.dataset.pin !== 'yo').map((e) => ({ t: e.dataset.pin, id: e.dataset.pinId ?? null, estado: e.dataset.estado ?? null, w: e.querySelector('[data-pin-dibujo]')?.getBoundingClientRect().width ?? 0, reto: Boolean(e.querySelector('[data-etiqueta-reto]')) })))").then(JSON.parse)
const chips = (v) => v.a.evaluar("JSON.stringify([...document.querySelectorAll('[data-filtro-del-mapa]')].map((e) => `${e.querySelector('[data-filtro-texto]').textContent} ${e.querySelector('[data-filtro-cuenta]').textContent}`))").then(JSON.parse)
const filtrar = async (v, id) => {
  await v.clic(`[data-filtro-del-mapa="${id}"]`)
  await v.a.esp(700)
}
const tocar = async (v, id, tipo = 'gema') => {
  const ok = await v.a.evaluar(`(() => { const b = document.querySelector('[data-pantalla-mapa-logros] [data-pin="${tipo}"]${id ? `[data-pin-id="${id}"]` : ''}'); if (!b) return false; b.click(); return true })()`)
  await v.a.esp(900)
  return ok
}
const ficha = (v) => v.a.evaluar("(() => { const f = document.querySelector('[data-ficha-del-mapa]'); if (!f) return 'null'; return JSON.stringify({ tipo: f.dataset.fichaDelMapa, texto: f.innerText.replace(/\\s+/g, ' '), botones: [...f.querySelectorAll('button')].map((b) => b.textContent.trim()), oros: [...f.querySelectorAll('button')].filter((b) => /F7E8BA|F3D88F|rgb\\(2\\d\\d, 1\\d\\d/i.test(b.style.backgroundImage || b.style.background)).length, colecciones: f.querySelectorAll('[data-ficha-coleccion]').length, foto: Boolean(f.querySelector('[data-album-foto], [data-trofeo-quieto] img, [data-escudo-dorado]')) }) })()").then(JSON.parse)

async function parteRoma() {
  console.log('2. En Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev } = v
  try {
    await a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:dorado')).forEach((k) => localStorage.removeItem(k)); window.__hoy1Ubicacion = null; return true })()")
    await montar(v, { dia: 2, min: 7 * 60 })
    await cerrarPantallas(v)
    const ruta = await ev(`(async () => { const r = ${R}.getState().route; return r.days.map((d) => ({ id: d.id, n: d.dayNumber, paradas: d.stops.filter((s) => !s.isBreak).map((s) => ({ id: s.id, name: s.name, time: s.time })) })) })()`)
    const hoyIso = new Date(new Date(`${v.sonda.start}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10)
    const gemas = unicos('roma')
    const sitiosDe = (n) => ruta.find((d) => d.n === n).paradas.map((p) => idDe('roma', p.name)).filter((x) => x && gemas.includes(x))
    const hoy = sitiosDe(2)
    const futuro = ruta.filter((d) => d.n > 2).flatMap((d) => sitiosDe(d.n)).filter((x) => !hoy.includes(x))
    const enRuta = new Set(ruta.filter((d) => d.n >= 2).flatMap((d) => sitiosDe(d.n)))
    const fuera = gemas.filter((x) => !enRuta.has(x) && CAT.roma.places.some((p) => p.id === x))
    const tuyas = ['coliseo', 'fontana_de_trevi', 'panteon'].filter((x) => x !== hoy[0] && x !== futuro[0])
    // El reto: una colección en la que, ganando lo demás, solo falte un sitio de fuera de la ruta.
    const colReto = DEST.roma.colecciones.find((c) => c.sitios.some((s) => fuera.includes(s)) && !c.sitios.includes(hoy[0]) && !c.sitios.includes(futuro[0]))
    const retoSitio = colReto.sitios.find((s) => fuera.includes(s))
    const fuera2 = fuera.find((s) => s !== retoSitio && !colReto.sitios.includes(s))
    const llevo = [...tuyas, ...colReto.sitios.filter((s) => s !== retoSitio).map((s) => `${colReto.id}:${s}`)]
    debe(hoy.length > 0 && futuro.length > 0 && retoSitio && fuera2, 'ruta-de-prueba', `hoy ${hoy[0]} · otro día ${futuro[0]} · fuera ${fuera2} · reto ${colReto.nombre} (${retoSitio})`)

    // La entrada durante el viaje.
    await ponerEstado(v, estadoDe(v, 'roma', hoyIso))
    await demoMapa(v, { gemas: llevo, emblemas: ['panteon', 'fontana_de_trevi'], dorados: ['pasquino'], reto: colReto.id })
    await abrirHoja(v)
    const entrada = await a.evaluar("(() => { const b = document.querySelector('[data-abrir-mapa-de-logros=\"hoja\"]'); const t = document.querySelector('[data-hoja-logros] [data-tarjeta-de-sello], [data-hoja-logros] [data-sello], [data-hoja-logros] [data-colecciones-con-algo]'); if (!b) return 'null'; const r = b.getBoundingClientRect(); return JSON.stringify({ texto: b.textContent.trim(), icono: Boolean(b.querySelector('svg')), y: r.top, alto: r.height }) })()").then(JSON.parse)
    debe(entrada?.texto === 'Ver en el mapa' && entrada.icono && entrada.alto >= 44, 'entrada-durante', JSON.stringify(entrada))
    await foto(v, '1_entrada_durante')
    await a.evaluar("(() => { window.__hoy1Ubicacion = { lat: 41.8955, lng: 12.4823, precision: 10 }; return true })()")
    await abrirDesdeLaHoja(v)
    const caja = await a.evaluar("(() => { const d = document.querySelector('[data-pantalla-mapa-logros]'); const r = d.getBoundingClientRect(); const x = d.querySelector('[data-cruz-de-hoja]').getBoundingClientRect(); const abajo = document.elementFromPoint(innerWidth / 2, innerHeight - 8); return JSON.stringify({ w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, cruz: x.right, cruzY: x.top, sinMenu: d.contains(abajo), titulo: d.querySelector('[data-mapa-titulo]').textContent, ficha: Boolean(d.querySelector('[data-ficha-del-mapa]')), hoja: Boolean(document.querySelector('[data-hoja-logros]')), mapa: d.querySelector('[data-mapa-de-logros]').dataset.mapaDeLogros, yo: Boolean(d.querySelector('[data-pin=\"yo\"]')) }) })()").then(JSON.parse)
    debe(caja.w === caja.vw && caja.h === caja.vh && caja.cruz > caja.vw - 20 && caja.cruzY < 60 && caja.sinMenu, 'pantalla-completa-cruz-derecha', JSON.stringify(caja))
    debe(caja.titulo === 'Roma · Mapa de logros' && !caja.ficha && !caja.hoja, 'nada-abajo', `${caja.titulo}; sin hoja ni ficha hasta tocar`)
    debe(caja.yo, 'tu-posicion', `tu punto en el mapa (${caja.mapa})`)
    const c = await chips(v)
    const nTuyas = new Set(llevo.map((x) => x.split(':').pop())).size
    debe(c[0] === `Todas ${nTuyas}/${gemas.length}` && c[1] === `Trofeos ${nTuyas + 3}` && c.length === 2 + DEST.roma.colecciones.length, 'filtros', c.slice(0, 5).join(' · '))
    let p = await pines(v)
    debe(p.filter((x) => x.t === 'gema').length === gemas.length && p.filter((x) => x.t === 'emblema').map((x) => x.id).sort().join() === 'fontana_de_trevi,panteon' && p.filter((x) => x.t === 'dorado').map((x) => x.id).join() === 'pasquino' && p.every((x) => x.t === 'circulo' || x.w === 40), 'que-sale', `${p.length} iconos, todos de 40 px; de trofeos solo los encontrados`)
    debe(p.filter((x) => x.reto).map((x) => x.id).join() === retoSitio, 'reto-de-hoy', `«Reto de hoy» en ${p.filter((x) => x.reto).map((x) => x.id).join()}`)
    const imgs = await a.evaluar("(() => { const i = [...document.querySelectorAll('[data-pantalla-mapa-logros] [data-trofeo-quieto] img')]; return JSON.stringify({ n: i.length, bien: i.filter((x) => x.complete && x.naturalWidth > 0).length, anim: [...document.querySelectorAll('[data-pantalla-mapa-logros] [data-pin]')].reduce((s, e) => s + e.getAnimations({ subtree: true }).length, 0) }) })()").then(JSON.parse)
    debe(imgs.n === 2 && imgs.bien === 2 && imgs.anim === 0, 'imagenes-quietas', JSON.stringify(imgs))
    await foto(v, 'n1_mapa', 3500)

    // N2: una gema tuya.
    await tocar(v, 'coliseo')
    let f = await ficha(v)
    debe(f?.tipo === 'gema-tuya' && /AQUÍ GANASTE 3 GEMAS/i.test(f.texto) && f.colecciones === 3 && /La gema del Coliseo/.test(f.texto) && /CONSEGUIDA/i.test(f.texto) && /de (octubre|noviembre|marzo|abril|mayo|junio)/.test(f.texto) && /A las \d\d:\d\d · en tu viaje/.test(f.texto) && f.botones.length === 0 && f.foto, 'n2-tuya', f?.texto)
    await foto(v, 'n2_gema_tuya', 2500)

    // N3: gris en tu ruta (otro día) y N3b: de hoy.
    await tocar(v, futuro[0])
    f = await ficha(v)
    debe(f?.tipo === 'gema-en_ruta' && /AQUÍ PUEDES GANAR \d GEMAS?/i.test(f.texto) && /Te falta la gema/.test(f.texto) && /En tu ruta/.test(f.texto) && f.botones.join() === 'Ver en DÍAS ›', 'n3-en-ruta', f?.texto)
    await foto(v, 'n3_gris_en_ruta', 2500)
    await tocar(v, hoy[0])
    f = await ficha(v)
    debe(f?.tipo === 'gema-hoy' && /Hoy, a las \d{1,2}:\d\d/.test(f.texto) && f.botones.join() === 'Ver en HOY ›', 'n3b-de-hoy', f?.texto)
    await foto(v, 'n3b_de_hoy', 2000)

    // N4: fuera de la ruta.
    await tocar(v, fuera2)
    await esperar(v, hay('[data-ficha-anadir="hoy"]'))
    await a.esp(1200)
    f = await ficha(v)
    debe(f?.tipo === 'gema-fuera' && /No está en tu ruta( · a \d+ min)?/.test(f.texto) && f.botones.join() === 'Añadir a hoy,Añadir a mi viaje', 'n4-fuera', f?.texto)
    debe(/a \d+ min/.test(f.texto), 'n4-minutos', f.texto.match(/No está en tu ruta[^A]*/)?.[0])
    await foto(v, 'n4_fuera_de_ruta', 2500)

    // N7: el reto.
    await tocar(v, retoSitio)
    await a.esp(1200)
    f = await ficha(v)
    debe(/RETO DEL DÍA/i.test(f.texto) && f.texto.includes(`«${colReto.nombre}»`) && /Con esta complet/.test(f.texto), 'n7-reto', f.texto)
    await foto(v, 'n7_reto', 2500)

    // N5 y N5b: trofeos, y «Trofeos» sin gris.
    await filtrar(v, 'trofeos')
    p = await pines(v)
    debe(p.length === nTuyas + 3 && p.every((x) => x.estado !== 'falta' && !x.reto) && !(await ficha(v)), 'trofeos-sin-gris', `${p.length} iconos, ninguno en gris`)
    await foto(v, '2_filtro_trofeos', 2000)
    await tocar(v, 'panteon', 'emblema')
    f = await ficha(v)
    debe(f?.tipo === 'trofeo-emblema' && /Panteón/.test(f.texto) && /ENCONTRADO/i.test(f.texto) && /\d{1,2} de \w+/.test(f.texto) && f.botones.length === 0 && f.foto, 'n5-emblema', f?.texto)
    await foto(v, 'n5_trofeo_emblema', 2000)
    await tocar(v, 'pasquino', 'dorado')
    f = await ficha(v)
    debe(f?.tipo === 'trofeo-dorado' && /Pasquino/.test(f.texto) && f.texto.includes(DEST.roma.dorados.sitios[0].linea) && /ENCONTRADO/i.test(f.texto) && f.botones.length === 0, 'n5b-dorado', f?.texto)
    await foto(v, 'n5b_trofeo_dorado', 1500)
    // Un filtro de colección: sus sitios, y la gema de varias colecciones en cada uno.
    const enFiltros = []
    for (const id of ['imprescindibles', 'cuatro_joyas', 'roma_antigua']) {
      await filtrar(v, id)
      p = await pines(v)
      enFiltros.push(p.some((x) => x.id === 'coliseo') && p.length === DEST.roma.colecciones.find((x) => x.id === id).sitios.length)
    }
    debe(enFiltros.every(Boolean), 'gema-en-sus-filtros', 'el Coliseo en Imprescindibles, 4 joyas y La Roma antigua; cada filtro con sus sitios')
    await filtrar(v, 'todas')

    // La cruz: vuelve a «Tus logros en…».
    await cerrarMapa(v)
    debe(!(await v.hay('[data-pantalla-mapa-logros]')) && (await v.hay('[data-hoja-logros]')), 'cruz-vuelve', 'la cruz cierra el mapa y vuelve a «Tus logros en…»')

    // N6: el círculo de un Dorado que ya ha avisado (lo apunta la tarjeta de HOY).
    await a.evaluar("(() => { document.querySelector('[data-hoja-logros] [data-cruz-de-hoja]')?.click(); window.__hoy1Ubicacion = null; return true })()")
    await a.esp(900)
    const abate = DEST.roma.dorados.sitios.find((x) => x.id === 'abate_luigi')
    const cerca = { ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], dorados: doradosParaElMovil({ destinos: DEST }, 'roma', new Map()) }
    cerca.dorados.lista = cerca.dorados.lista.filter((x) => x.id === 'abate_luigi')
    await a.evaluar(`(() => { window.__hoy1Cerca = ${JSON.stringify(cerca)}; window.__hoy1Ubicacion = ${JSON.stringify({ lat: abate.lat + 150 / 111195, lng: abate.lng, precision: 8 })}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); return true })()`)
    const salio = await esperar(v, hay('[data-dorado-tarjeta]'))
    const marca = await a.evaluar("localStorage.getItem('trazo:dorado:avisados:roma')")
    debe(salio && /abate_luigi/.test(marca ?? ''), 'aviso-apuntado', marca)
    await abrirHoja(v)
    await abrirDesdeLaHoja(v)
    p = await pines(v)
    debe(p.filter((x) => x.t === 'circulo').length === 1 && !p.some((x) => x.t === 'dorado' && x.id === 'abate_luigi'), 'circulo-sin-el-dorado', 'su círculo, sin su icono')
    const secreto = await a.evaluar(`document.querySelector('[data-pantalla-mapa-logros]').innerHTML.includes(${JSON.stringify(abate.nombre)})`)
    await tocar(v, null, 'circulo')
    f = await ficha(v)
    debe(!secreto && f?.tipo === 'circulo' && /Un Dorado de Roma anda cerca/.test(f.texto) && /a unos 150 m/.test(f.texto) && f.botones.length === 0, 'n6-circulo', f?.texto)
    await foto(v, 'n6_circulo', 2500)
    await filtrar(v, 'trofeos')
    debe((await pines(v)).every((x) => x.t !== 'circulo'), 'trofeos-sin-circulo', 'en «Trofeos» no está el círculo')
    await filtrar(v, 'todas')

    // [Añadir a hoy] con la regla de los 15 minutos: si mueve el día, antes la propuesta.
    await esperar(v, `true`)
    await tocar(v, fuera2)
    await esperar(v, hay('[data-ficha-anadir="hoy"]'))
    const nombreFuera = CAT.roma.places.find((x) => x.id === fuera2).name
    const deHoy = () => ev(`(async () => ${R}.getState().route.days.find((d) => d.dayNumber === 2).stops.map((s) => s.name))()`)
    const antes = await deHoy()
    await v.clic('[data-ficha-anadir="hoy"]')
    await a.esp(1500)
    const pregunta = await v.hay('[data-propuesta-aplicar]')
    debe(pregunta && (await deHoy()).length === antes.length, 'anadir-hoy-pregunta', 'mueve el resto del día más de 15 minutos: sale la hoja de propuesta y todavía no cambia nada')
    await foto(v, '3_anadir_hoy_propuesta', 1500)
    await v.clic('[data-propuesta-aplicar]')
    await a.esp(1500)
    const tras = await deHoy()
    const aviso = await a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')
    debe(tras.includes(nombreFuera) && /en tu día/.test(aviso) && /Deshacer/.test(aviso) && (await v.hay('[data-pantalla-mapa-logros]')), 'anadir-hoy-aplica', `${nombreFuera} en hoy, con «… en tu día · Deshacer», sin salir del mapa`)
    await a.evaluar("(() => { [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /^Deshacer$/.test(b.textContent.trim())).at(-1)?.click(); return true })()")
    await a.esp(1500)
    debe(!(await deHoy()).includes(nombreFuera), 'anadir-hoy-deshacer', '[Deshacer] lo quita')
    // Sin nada que mover (el día ya visto): se añade directamente.
    await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 2); d.stops = d.stops.map((s) => ({ ...s, checkedInAt: new Date().toISOString() })); st.setState({ route: r }); return true })()`)
    await a.esp(900)
    await tocar(v, fuera2)
    await esperar(v, hay('[data-ficha-anadir="hoy"]'))
    await v.clic('[data-ficha-anadir="hoy"]')
    await a.esp(1500)
    const directo = (await deHoy()).includes(nombreFuera)
    const preguntaDos = await v.hay('[data-propuesta-aplicar]')
    debe(directo !== preguntaDos, 'anadir-hoy-sin-nada-que-mover', directo ? 'sin nada que mover, entra directo con [Deshacer]' : 'la propuesta de siempre')
    if (preguntaDos) await a.evaluar("(() => { document.querySelector('[data-propuesta-dejar]')?.click(); return true })()")
    else await a.evaluar("(() => { [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /^Deshacer$/.test(b.textContent.trim())).at(-1)?.click(); return true })()")
    await a.esp(1200)

    // [Añadir a mi viaje]: la elección del día de siempre.
    await tocar(v, fuera2)
    await esperar(v, hay('[data-ficha-anadir="viaje"]'))
    await v.clic('[data-ficha-anadir="viaje"]')
    await a.esp(1500)
    const eleccion = await a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => !x.hasAttribute('data-pantalla-mapa-logros') && !x.hasAttribute('data-hoja-logros') && x.getClientRects().length).at(-1); return d ? d.innerText.replace(/\\s+/g, ' ') : '' })()")
    debe(eleccion.toLowerCase().includes(nombreFuera.toLowerCase()) && /¿A qué día lo añadimos/.test(eleccion), 'anadir-a-mi-viaje', eleccion.slice(0, 160))
    await foto(v, '4_anadir_a_mi_viaje', 1500)
    await a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((x) => !x.hasAttribute('data-pantalla-mapa-logros') && x.getClientRects().length).at(-1); (d?.querySelector('[data-cruz-de-hoja], button[aria-label=Cerrar]'))?.click(); return true })()")
    await a.esp(1000)

    // [Ver en DÍAS] y [Ver en HOY] llevan allí y cierran el mapa.
    await tocar(v, futuro[0])
    await v.clic('[data-ficha-ver="dias"]')
    await a.esp(1500)
    debe((await ev(`${R}.getState().mode`)) === 'days' && !(await v.hay('[data-pantalla-mapa-logros]')) && !(await v.hay('[data-hoja-logros]')), 'ver-en-dias', 'abre DÍAS y cierra el mapa')
    await abrirHoja(v)
    await abrirDesdeLaHoja(v)
    await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 2); d.stops = d.stops.map((s) => ({ ...s, checkedInAt: undefined })); st.setState({ route: r }); return true })()`)
    await a.esp(900)
    await tocar(v, hoy[0])
    await v.clic('[data-ficha-ver="hoy"]')
    await a.esp(1500)
    debe((await ev(`${R}.getState().mode`)) === 'today' && !(await v.hay('[data-pantalla-mapa-logros]')), 'ver-en-hoy', 'abre HOY y cierra el mapa')

    // La colección oculta: ni rastro antes; su filtro, después.
    await a.evaluar("(() => { window.__hoy1Cerca = null; window.__hoy1Ubicacion = null; return true })()")
    await demoMapa(v, { gemas: llevo, emblemas: ['panteon'], dorados: ['pasquino', 'abate_luigi', 'madama_lucrezia', 'facchino'] })
    await abrirHoja(v)
    await abrirDesdeLaHoja(v)
    let cs = await chips(v)
    debe(!cs.some((x) => /Dorados/.test(x)) && (await pines(v)).filter((x) => x.t === 'dorado').length === 4, 'oculta-no-antes', 'con 4 de 5 no hay filtro ni se nombra la colección')
    await cerrarMapa(v)
    await demoMapa(v, { gemas: llevo, emblemas: ['panteon'], dorados: ['pasquino', 'abate_luigi', 'madama_lucrezia', 'facchino', 'babuino'] })
    await abrirDesdeLaHoja(v)
    cs = await chips(v)
    debe(cs.some((x) => /Dorados.*5\/5/.test(x)), 'oculta-despues', cs.at(-1))
    await cerrarMapa(v)
    await a.evaluar("(() => { document.querySelector('[data-hoja-logros] [data-cruz-de-hoja]')?.click(); return true })()")
    await a.esp(900)

    // Durante el viaje, la página del destino no lleva la otra entrada.
    await demoMapa(v, { gemas: llevo, emblemas: ['panteon'], dorados: ['pasquino'], reto: colReto.id })
    const pagina = async () => {
      await a.evaluar("(async () => { const m = await window.__imp('/src/components/logros/pantallas/useLogrosPantallas.ts'); m.useLogrosPantallas.getState().cerrarTodo(); m.useLogrosPantallas.getState().abrir({ t: 'destino', destino: 'roma' }); return true })()")
      await esperar(v, hay('[data-colecciones-del-destino]'))
      await a.esp(1500)
      await cerrarPantallas(v)
    }
    await pagina()
    debe(!(await v.hay('[data-abrir-mapa-de-logros="destino"]')), 'durante-sin-la-otra-entrada', 'en el viaje se entra por «Tus logros en…»')

    // Después del viaje.
    const despuesIso = new Date(new Date(`${v.sonda.start}T12:00:00Z`).getTime() + (v.sonda.dias.length + 3) * 86400000).toISOString().slice(0, 10)
    await a.evaluar(`(async () => { ${R}.getState().setDevSimulatedTodayIso(${JSON.stringify(despuesIso)}); window.__hoy1Ubicacion = { lat: 41.8955, lng: 12.4823, precision: 10 }; return true })()`)
    // Al acabar el viaje salen solos, una vez, «La vuelta al mundo» y el Resumen del viaje: se cierran aquí para que no tapen el mapa.
    await a.esp(6000)
    await cerrarPantallas(v)
    await esperar(v, hay('[data-resumen-del-viaje]'), 20)
    await a.evaluar("(async () => { const m = await window.__imp('/src/components/logros/momentos/useMomentosUI.ts'); m.useMomentosUI.getState().cerrarResumenViaje(); return true })()")
    await a.esp(900)
    await pagina()
    debe(!(await v.hay('[data-resumen-del-viaje]')), 'despues-nada-encima', 'la página del destino sin pantallas encima')
    const bot = await a.evaluar("(() => { const b = document.querySelector('[data-abrir-mapa-de-logros=\"destino\"]'); return b ? b.textContent.trim() : '' })()")
    debe(bot === 'Lo que te falta en Roma', 'entrada-despues', bot)
    await foto(v, '5_entrada_despues', 2000)
    await v.clic('[data-abrir-mapa-de-logros="destino"]')
    await esperar(v, hay('[data-pantalla-mapa-logros="despues"] [data-mapa-filtros]'))
    await cerrarPantallas(v)
    await esperar(v, hay('[data-pantalla-mapa-logros] [data-mapa-de-logros="mapa"]'), 30)
    await a.esp(1500)
    const d = await a.evaluar("(() => { const d = document.querySelector('[data-pantalla-mapa-logros]'); return JSON.stringify({ titulo: d.querySelector('[data-mapa-titulo]').textContent, yo: Boolean(d.querySelector('[data-pin=\"yo\"]')), reto: Boolean(d.querySelector('[data-etiqueta-reto]')) }) })()").then(JSON.parse)
    debe(d.titulo === 'Lo que te falta en Roma' && !d.yo && !d.reto, 'despues-sin-posicion-ni-reto', JSON.stringify(d))
    await tocar(v, futuro[0])
    f = await ficha(v)
    debe(!(await a.evaluar("Boolean(document.querySelector('[data-pantalla-mapa-logros] [data-etiqueta-reto]'))")) && f?.tipo === 'gema-falta' && /AQUÍ PUEDES GANAR/i.test(f.texto) && f.botones.length === 0 && !/En tu ruta|RETO|No está en tu ruta/i.test(f.texto), 'despues-sin-botones', f?.texto)
    await cerrarPantallas(v)
    debe(!(await v.hay('[data-resumen-del-viaje]')), 'despues-mapa-sin-nada-encima', 'el mapa y su ficha sin pantallas encima')
    await foto(v, 'n8_despues', 3000)
    await tocar(v, retoSitio)
    f = await ficha(v)
    debe(f?.tipo === 'gema-falta' && !/RETO/i.test(f.texto) && f.botones.length === 0, 'despues-sin-reto', f?.texto)
    await cerrarMapa(v)
    debe(!(await v.hay('[data-pantalla-mapa-logros]')) && (await v.hay('[data-colecciones-del-destino]')), 'despues-cruz-vuelve', 'vuelve a la página de Roma')
  } finally {
    await v.cerrar()
  }
}

async function parteLanza() {
  console.log('3. En Lanzarote (en coche)')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a, ev } = v
  try {
    await montar(v, { dia: 1, min: 9 * 60 })
    await cerrarPantallas(v)
    const hoyIso = v.sonda.start
    await ponerEstado(v, estadoDe(v, 'lanzarote', hoyIso))
    await demoMapa(v, { gemas: ['jameos_del_agua', 'jardin_de_cactus'], emblemas: ['jameos'], dorados: ['fobos'] }, 'lanzarote')
    await abrirHoja(v)
    await abrirDesdeLaHoja(v)
    const c = await chips(v)
    const gemas = unicos('lanzarote')
    const titulo = await v.texto('[data-mapa-titulo]')
    const p = await pines(v)
    debe(titulo === 'Lanzarote · Mapa de logros' && c[0] === `Todas 2/${gemas.length}` && c[1] === 'Trofeos 4' && p.filter((x) => x.t === 'gema').length === gemas.length && p.filter((x) => x.t === 'emblema').length === 1 && p.filter((x) => x.t === 'dorado').map((x) => x.id).join() === 'fobos', 'lanza-mapa', `${titulo} · ${c.slice(0, 3).join(' · ')} · ${p.length} iconos`)
    await foto(v, '6_lanzarote_mapa', 3500)
    await tocar(v, 'jameos_del_agua')
    let f = await ficha(v)
    debe(f?.tipo === 'gema-tuya' && /Jameos del Agua/.test(f.texto) && /La gema de(l| los)? ?/.test(f.texto), 'lanza-ficha', f?.texto)
    await tocar(v, 'fobos', 'dorado')
    f = await ficha(v)
    debe(f?.tipo === 'trofeo-dorado' && /ENCONTRADO/i.test(f.texto), 'lanza-dorado', f?.texto)
    const ruta = await ev(`(async () => { const r = ${R}.getState().route; return r.days.flatMap((d) => d.stops.map((s) => s.name)) })()`)
    const enRuta = new Set(ruta.map((n) => idDe('lanzarote', n)))
    const fuera = gemas.find((x) => !enRuta.has(x) && !['jameos_del_agua', 'jardin_de_cactus'].includes(x) && CAT.lanzarote.places.some((y) => y.id === x))
    await tocar(v, fuera)
    await esperar(v, hay('[data-ficha-anadir="viaje"]'))
    await a.esp(1500)
    f = await ficha(v)
    debe(f?.tipo === 'gema-fuera' && f.botones.join() === 'Añadir a hoy,Añadir a mi viaje', 'lanza-fuera', f?.texto)
    await foto(v, '7_lanzarote_ficha', 2500)
    await cerrarMapa(v)
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanza()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  -', f.regla, String(f.texto).slice(0, 300))
process.exit(fallos.length ? 1 : 0)
