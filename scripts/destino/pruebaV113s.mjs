// V113s · HOY: «Todo lo que hace HOY» con 10 tarjetas, el regalo del día de prueba ARRIBA antes del viaje, y «Lo que te dejaste ayer» (H6 con recompensas pendientes + V8 con el estilo nuevo).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113s.mjs [codigo|roma|lanza]     (un solo Chrome a la vez, cerrado al acabar; cuentas=off, demo de logros: nada toca Supabase)
// Parte 1 (código, sin navegador). Parte 2 (navegador): Roma y Lanzarote, H6 solo con recompensas y con las dos cosas, y V8 de la prueba y del pase.
import fs from 'node:fs'
import { abrirViaje } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function parteCodigo() {
  console.log('1. Código')
  const t2 = sinComentarios(leer('src/components/pase/lista/tarjetasDeHoy2.ts'))
  const titulos = [...t2.matchAll(/titulo: '([^']+)'/g)].map((m) => m[1])
  debe(titulos.length === 10, 'diez-tarjetas', `${titulos.length} tarjetas: ${titulos.join(' | ')}`)
  for (const x of ['Tu día, sin pensar en nada', 'Guarda tus recuerdos', 'Gana recompensas en cada sitio', 'Rellena tu pasaporte', 'Que el tiempo no te pare', 'Cada sitio te cuenta su historia', 'Tus entradas, siempre a mano', 'Llega a tiempo sin mirar el móvil']) debe(titulos.includes(x), 'titulo', x)
  debe(!/La cámara y los logros|Tu día, paso a paso|Los avisos del tiempo|Las historias, para escuchar|sin internet|móvil bloqueado/.test(t2), 'sin-titulos-viejos', 'ningún título de antes')
  const sp = sinComentarios(leer('src/components/route/hoy/HoySinPase.tsx'))
  debe(/data-hoy-regalo-arriba/.test(sp) && !/pruebaDeAntes && diaDeLaPrueba && \(\s*<div\s+data-corte-tarjeta/.test(sp), 'regalo-arriba', 'el regalo va arriba y el bloque dorado de abajo ya no está')
  const ant = sinComentarios(leer('src/components/route/hoy/v2/AntesDelViaje.tsx'))
  debe(/Ver el día entero/.test(ant) && /Este día lo tienes gratis/.test(ant) && /candado=\{!esDePrueba\}/.test(ant), 'adelanto', '«+ N paradas más · Ver el día entero» y «Este día lo tienes gratis» sin candados')
  const rec = leer('src/lib/recompensasDeAyer.ts')
  debe(/Consulta a Supabase \(V36/.test(rec) && /CADA|UNA vez por viaje/i.test(rec), 'comentario-v36', 'la consulta nueva dice cada cuánto y cuánto baja')
  const h6 = sinComentarios(leer('src/components/route/hoy/v2/HojaDeAyer.tsx') + leer('src/components/route/hoy/v2/SitioDeLaTira.tsx'))
  for (const x of ['Ayer te dejaste', 'Lo que te dejaste ayer', 'SIN MARCAR', 'TE FALTA LA FOTO', 'Te falta la foto', 'Subir mi foto', 'Ahora no']) debe(h6.includes(x), 'h6-texto', x)
  const v8 = sinComentarios(leer('src/components/logros/visto/Hojas.tsx'))
  for (const x of ['TU DÍA DE PRUEBA', 'YA TIENES EL', 'Lo de estos días también cuenta', 'Lo de ayer también cuenta', 'Subir mis fotos']) debe(v8.includes(x), 'v8-texto', x)
  debe(!/\b(Roma|Lanzarote|Coliseo|Vaticano|Timanfaya)\b/.test(h6 + v8.replace(/Lo de ayer/g, '')), 'sin-destino-escrito', 'ninguna palabra de un destino escrita a mano')
  debe(!/\bsello\b|\bpedazo\b|\btrozo\b/i.test(h6.replace(/Rellena tu pasaporte/g, '')), 'sin-sello-pedazo', 'sin «sello», «pedazo» ni «trozo» en los textos')
}

const ruta = (lanza) => (lanza ? '2026-11-08' : '2026-10-17')

async function parteNavegador(lanza) {
  const NOM = lanza ? 'lanza' : 'roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza)
  const { a, ev, montar, dia, hay, texto, despejar } = v
  void ruta
  try {
    await ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.estado = null; api.datosDePrueba.resumen = null; return true })()`)
    // El servidor de mentira dice que la primera parada de AYER (día 2) que se marcó se quedó sin su foto (falta la gema).
    const setup = (k) => `{ const d = r.days.find((x) => x.dayNumber === 2); const ayer = '${dia(2)}'; const marcadas = d.stops.filter((s) => s.checkedInAt).slice(0, ${k}); window.__servidorDemo = (ruta) => (String(ruta).includes('/api/logros/lo-de-ayer') ? { ok: true, pendientes: marcadas.map((s) => ({ fecha: ayer, dia: 2, sitio: 'x', stop_id: s.id, nombre: s.name, foto_dentro: null, falta: ['pedazo'], colecciones: [] })) } : undefined) }`
    // Solo (b): todo marcado, una recompensa pendiente.
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 3, todas: true, setup: setup(1) })
    for (let i = 0; i < 30 && !(await hay('[data-hoja-cierre="h6"]')); i++) await despejar(1)
    await a.esp(1000)
    let t = await texto('[data-hoja-cierre="h6"]')
    debe(await hay('[data-h6-forma="recompensas"]'), `${NOM}-b-forma`, 'sale H6 solo con recompensas')
    debe(/Ayer te dejaste 1 recompensa/.test(t) && /sube tu foto y gana tu gema\./.test(t) && /Te falta la foto/.test(t), `${NOM}-b-textos`, t.slice(0, 200))
    const bot = await ev("JSON.stringify({ oro: document.querySelector('[data-cierre-subir]')?.innerText, dejar: document.querySelector('[data-cierre-dejar]')?.innerText, noTiempo: Boolean(document.querySelector('[data-cierre-no-me-dio-tiempo]')), gema: Boolean(document.querySelector('[data-sitio-recompensa]')) })")
    const b = JSON.parse(bot)
    debe(b.oro === 'Subir mi foto' && b.dejar === 'Ahora no' && !b.noTiempo && b.gema, `${NOM}-b-botones`, bot)
    // Las dos: 4 sin marcar y 1 recompensa.
    await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 2, setup: setup(1) })
    for (let i = 0; i < 30 && !(await hay('[data-hoja-cierre="h6"]')); i++) await despejar(1)
    await a.esp(1000)
    t = await texto('[data-hoja-cierre="h6"]')
    debe(await hay('[data-h6-forma="las_dos"]'), `${NOM}-ab-forma`, 'sale H6 con las dos cosas')
    debe(/Lo que te dejaste ayer/.test(t) && /\d sitios sin marcar y 1 recompensa por ganar\./.test(t) && /SIN MARCAR · \d/.test(t) && /TE FALTA LA FOTO · 1/.test(t), `${NOM}-ab-textos`, t.slice(0, 260))
    const bot2 = JSON.parse(await ev("JSON.stringify({ oro: document.querySelector('[data-cierre-subir]')?.innerText, noTiempo: Boolean(document.querySelector('[data-cierre-no-me-dio-tiempo]')), dejar: document.querySelector('[data-cierre-dejar]')?.innerText, sin: document.querySelectorAll('[data-sitio-sin-marcar]').length, rec: document.querySelectorAll('[data-sitio-recompensa]').length })"))
    debe(bot2.oro === 'Subir mis fotos' && bot2.noTiempo && bot2.dejar === 'Dejarlo como está' && bot2.sin >= 2 && bot2.rec === 1, `${NOM}-ab-botones`, JSON.stringify(bot2))
  } finally {
    a.cerrar()
  }
  // V8 con sus dos motivos.
  const w = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on' })
  try {
    const { a: b2, ev: e, montar: m, dia: d, hay: h, texto: tx } = w
    await m({ iso: d(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, limpiarMarcas: true })
    await b2.evaluar('window.__demo.dia(5); true')
    await b2.esp(1200)
    await e("(async () => { const ui = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; ui.setState({ ronda: null }); const v = await import('/src/components/logros/visto/VistoFlujo.tsx'); const id = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id; window.__okAyer = await v.mostrarLoDeAyer(id, true, 'prueba'); return true })()")
    await b2.esp(1500)
    let t = await tx('[data-visto="lo-de-ayer"]')
    debe((await h('[data-lo-de-ayer-motivo="prueba"]')) && /TU DÍA DE PRUEBA/.test(t) && /Lo de ayer también cuenta/.test(t) && /Ayer tenías en tu ruta:/.test(t) && /Subir mis fotos/.test(t) && /Ahora no/.test(t), `${NOM}-v8-prueba`, t.slice(0, 220))
    await e("(async () => { (await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore.getState().poner({ ayer: false }); const v = await import('/src/components/logros/visto/VistoFlujo.tsx'); const id = (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().route.id; localStorage.removeItem('trazo:logros:ayer:' + id); await v.mostrarLoDeAyer(id, true, 'pase'); return true })()")
    await b2.esp(1500)
    t = await tx('[data-visto="lo-de-ayer"]')
    debe((await h('[data-lo-de-ayer-motivo="pase"]')) && /YA TIENES EL PASE/.test(t) && /Lo de estos días también cuenta/.test(t) && /sitios? de tu ruta\./.test(t) && /Subir mis fotos/.test(t), `${NOM}-v8-pase`, t.slice(0, 260))
  } finally {
    w.a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'roma') await parteNavegador(false)
if (QUE === 'todo' || QUE === 'lanza') await parteNavegador(true)
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  FALLA', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
