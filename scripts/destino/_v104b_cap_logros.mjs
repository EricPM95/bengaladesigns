// Captura la pestaña «Logros» de la ficha para CADA colección de Roma / Lanzarote (390 px). Uso: node _conCola.mjs node _v104b_cap_logros.mjs [--lanza] <carpeta>
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'
const json = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const lanza = process.argv.includes('--lanza')
const carpeta = process.argv.filter((x) => !x.startsWith('--')).slice(2)[0]
fs.mkdirSync(carpeta, { recursive: true })
const d = JSON.parse(fs.readFileSync(`data/logros/${lanza ? 'lanzarote' : 'roma'}.json`, 'utf8'))
const places = JSON.parse(fs.readFileSync(`data/pipeline_v2/${lanza ? 'lanzarote' : 'roma'}.json`, 'utf8')).places
const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on' })
const { a } = v
const DATOS = { roma: { d: json('data/logros/roma.json'), places: json('data/pipeline_v2/roma.json').places, ciudad: 'Roma' }, lanzarote: { d: json('data/logros/lanzarote.json'), places: json('data/pipeline_v2/lanzarote.json').places, ciudad: 'Lanzarote' } }

/** Un estado como el que manda el servidor. `visto(idSitio)`; `quitarDeRuta(idSitio)`; el día de cada sitio sale de la ruta de prueba. */
function estadoDe(destino, { inicio, fin, hoy, dias, visto = () => false, fuera = () => false }) {
  const x = DATOS[destino]
  const nombre = (id) => x.places.find((p) => p.id === id)?.name ?? id
  const colecciones = x.d.colecciones.map((c) => {
    const v = c.sitios.filter((s) => visto(s))
    return { id: c.id, grupo: c.grupo, orden: c.orden, nombre: c.nombre, n: v.length, total: c.sitios.length, completa: v.length === c.sitios.length, en_tu_ruta: true, nuevo_hoy: false, al_completar: null, sitios: c.sitios.map((s) => { const d = fuera(s) ? null : dias[nombre(s)]; return { sitio: s, visto: v.includes(s), nombre: nombre(s), fecha: v.includes(s) ? (d ?? inicio) : null, en_ruta: Boolean(d), dia: d ? { fecha: d } : null } }) }
  })
  return { ok: true, destino, ciudad: x.ciudad, sellos: [], colecciones, secretos: { total: 8, encontrados: 0, texto: '', encontrados_lista: [] }, pendiente: { sorpresas: 0, pedazos: 0, dias_para_reclamar: null, texto: null }, puntito: false, con_tu_ruta_puedes_completar: null, viaje: { id: 'v103h', inicio, fin, hoy } }
}

const sinPase = (a, v) => a.evaluar(`(async () => { (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${v}, null); return true })()`)
const ponerEstado = (a, e) => a.evaluar(`(async () => { (await import('/src/components/logros/momentos/api.ts')).datosDePrueba.estado = ${JSON.stringify(e)}; return true })()`)
/** La pantalla grande pide su colección al servidor: se le contesta con los sitios del mismo estado (la demo tiene su propio viajero). */
const servirColeccion = (a, e) => a.evaluar(`(() => { const E = ${JSON.stringify(e)}; window.__servidorDemo = (ruta) => { const u = new URL(ruta, 'http://x'); if (u.pathname !== '/api/logros/coleccion') return undefined; const c = E.colecciones.find((x) => x.id === u.searchParams.get('coleccion')); if (!c) return undefined; return { ok: true, destino: E.destino, ciudad: E.ciudad, coleccion: { id: c.id, nombre: c.nombre, n: c.n, total: c.total, completa: c.completa, fecha: null, al_completar: null }, sitios: c.sitios.map((s) => s.visto ? { ...s, en_ruta: false, dia: null } : s), con_ruta: true, viaje: E.viaje } }; return true })()`)
const simular = (a, iso) => a.evaluar(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${iso}'); return true })()`)
const salida = []
try {
  const enRuta = JSON.parse(await a.evaluar(`(async () => JSON.stringify((${R}).getState().route.days.flatMap((d) => d.stops.map((s) => s.name))))()`))
  const { dia } = v
  const idx = JSON.parse(await a.evaluar(`(async () => { const r = (${R}).getState().route; const m = {}; r.days.forEach((d, i) => d.stops.forEach((s) => { if (!s.isBreak) m[s.name] ??= i + 1 })); return JSON.stringify({ m, n: r.days.length }) })()`))
  const fechas = { m: Object.fromEntries(Object.entries(idx.m).map(([n, i]) => [n, dia(i)])), ini: dia(1), fin: dia(idx.n) }
  const destino = lanza ? 'lanzarote' : 'roma'
  const estado = estadoDe(destino, { inicio: fechas.ini, fin: fechas.fin, hoy: fechas.ini, dias: fechas.m })
  await simular(a, fechas.ini)
  await ponerEstado(a, estado)
  await servirColeccion(a, estado)
  await sinPase(a, true)
  for (const c of d.colecciones) {
    const nombres = c.sitios.map((id) => places.find((p) => p.id === id)?.name).filter(Boolean)
    const sitio = nombres.find((n) => enRuta.includes(n))
    if (!sitio) { salida.push({ coleccion: c.id, sinSitioEnRuta: true }); continue }
    await a.evaluar("(() => { window.dispatchEvent(new CustomEvent('trazo:cerrar-ficha')); return true })()")
    await a.esp(800)
    await a.evaluar(`(async () => { const s = (${R}).getState(); const i = s.route.days.findIndex((d) => d.stops.some((x) => x.name === ${JSON.stringify(sitio)})); s.setActiveDayId(s.route.days[i].id); s.setMode('days'); return i })()`)
    await a.esp(2000)
    await a.evaluar(`(() => { const t = Array.from(document.querySelectorAll('span.font-display')).find((x) => x.textContent === ${JSON.stringify(sitio)} || x.textContent.startsWith(${JSON.stringify(sitio + ',')})); (t?.closest('button') ?? t)?.click(); return Boolean(t) })()`)
    let abierta = false
    for (let i = 0; i < 40 && !abierta; i++) { await a.esp(500); abierta = await a.evaluar("Boolean(document.querySelector('[data-ficha-panel] [data-ficha-cuerpo] [data-ficha-seccion], [data-ficha-panel] [data-ficha-cabecera]'))") }
    await a.esp(1200)
    await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-ficha-pestanas] button')].find((x) => x.textContent.startsWith('Logros')); b?.click(); return Boolean(b) })()`)
    await a.esp(1800)
    const info = JSON.parse(await a.evaluar(`(async () => JSON.stringify((() => { const t = document.querySelector('[data-logros-coleccion=${c.id}]'); if (!t) return null; t.scrollIntoView({ block: 'center' }); const svg = t.querySelector('svg'); return { gema: t.getAttribute('data-gema'), conSvg: Boolean(svg), eco: t.querySelectorAll('[data-eco], [style*=ecoLatido], [class*=eco]').length, rect: t.getBoundingClientRect().toJSON() } })()))()`))
    await a.esp(900)
    await a.captura(`${carpeta}/${c.id}.jpg`)
    salida.push({ coleccion: c.id, sitio, abierta, info })
  }
  console.log(JSON.stringify(salida))
} finally { await a.cerrar() }
