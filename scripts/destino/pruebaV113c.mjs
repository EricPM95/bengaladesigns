// V113c · respuestas de Eric a las dudas de la V112: «Lo que has ganado en…» enseña TODO lo ganado en el sitio (también la gema que salió antes abajo), la EXP en grande es de mármol,
// «Tu primer día» espera a la pregunta de las 12:00, y la lluvia del libro del pase dice lo mismo en la línea y en el dibujo.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV113c.mjs [pura|roma|lanza]     (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas en docs/dias/V113c_capturas/. Un solo Chrome a la vez, cerrado al acabar. No toca el Supabase de producción (demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113c_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
const LF = String.fromCharCode(10)

async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v113c-')), 'm.mjs')
  const r = await build({
    stdin: { contents: ["export { planificar, resumenesDeSitio, ordenarComoElServidor } from './src/components/logros/momentos/plan.ts'", "export { apuntarGemasDeSitio, gemasApuntadasDe } from './src/components/logros/momentos/gemasDeSitio.ts'"].join(LF), resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' },
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
}

const mom = (o) => ({ nombre: '', primera_vez: true, en: '2026-10-17T10:00:00.000Z', ...o })
const suma = (id, nombre, n, de, sitios) => mom({ tipo: 'suma', cat: 'pedazo', clave: `roma|pedazo|${id}:${sitios[0]}`, coleccion: id, id, nombre, n, total: de, sitios })
const emblema = (id, sitio, nombre) => mom({ tipo: 'emblema', cat: 'emblema', clave: `roma|emblema|${id}`, id, destino: 'roma', sitio, sitio_nombre: nombre, linea: 'Una línea' })

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. El código y el plan (sin navegador)')
  const mem = new Map()
  globalThis.window = { localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) } }
  const M = await modulos()
  // §2 La gema que salió abajo antes de la foto vuelve a salir en «Lo que has ganado en…».
  const g1 = suma('imprescindibles', 'Los imprescindibles', 1, 8, ['coliseo'])
  const g2 = suma('cuatro_joyas', 'Las 4 joyas', 1, 4, ['coliseo'])
  const otra = suma('imprescindibles', 'Los imprescindibles', 2, 8, ['foro_romano_y_palatino'])
  M.apuntarGemasDeSitio([g1, g2, otra])
  const ronda = [emblema('coliseo', 'coliseo', 'Coliseo')]
  const r = M.planificar(M.ordenarComoElServidor(ronda)).find((p) => p.tipo === 'resumen_sitio')
  const sumas = r.momentos.filter((m) => m.tipo === 'suma')
  debe(sumas.length === 2 && sumas.every((m) => m.sitios.includes('coliseo')), 'gema-antes-dentro', `el resumen del Coliseo lleva las 2 gemas que salieron antes (y no la del Foro): ${sumas.map((m) => m.coleccion + ':' + m.sitios).join(' ')}`)
  const ronda2 = [g1, emblema('coliseo', 'coliseo', 'Coliseo')]
  const r2 = M.planificar(M.ordenarComoElServidor(ronda2)).find((p) => p.tipo === 'resumen_sitio')
  debe(r2.momentos.filter((m) => m.tipo === 'suma' && m.coleccion === 'imprescindibles').length === 1, 'sin-repetir', 'si la gema ya viene en la ronda, no sale dos veces')
  const sin = M.planificar(M.ordenarComoElServidor([suma('imprescindibles', 'I', 3, 8, ['panteon'])]))
  debe(sin.length === 1 && sin[0].tipo === 'pedazos', 'sin-pelicula', 'sin emblema oculto sigue la tarjeta pequeña (no hay resumen)')
  mem.set('jutrip.gemasDeSitio.v1', JSON.stringify([{ en: Date.now() - 13 * 3600 * 1000, m: g1 }]))
  debe(M.gemasApuntadasDe(['coliseo']).length === 0, 'caduca', 'lo apuntado caduca a las 12 horas')

  // Código
  const gp = sinComentarios(leer('src/components/logros/momentos/GemaPequena.tsx'))
  debe(/apuntarGemasDeSitio\(momentos\)/.test(gp), 'gema-apunta', 'la tarjeta pequeña de la gema apunta lo que enseña (por sitio)')
  const lg = sinComentarios(leer('src/components/logros/momentos/LoQueHasGanado.tsx'))
  debe(/InsigniaEncendiendo/.test(lg) && /sonar\('pedazo'/.test(lg) && /sonar\('patrimonio'/.test(lg), 'animadas', 'las gemas y el Patrimonio siguen animados y con su sonido del estudio')
  debe(/completas\.has\(f\.id\)/.test(lg), 'quieto-solo-completa', 'solo la colección que se completó (pantalla grande) sale quieta')
  // §3 EXP en grande en mármol
  const ex = sinComentarios(leer('src/components/logros/pantallas/perfil/ExpYNivel.tsx'))
  debe(/bg-marmol/.test(ex) && /BOTON_ORO/.test(ex), 'exp-marmol', 'la EXP en grande es de mármol y su [Seguir] es el único dorado')
  // §4 Primer día después de la pregunta
  const mh = sinComentarios(leer('src/components/logros/momentos/MomentosHost.tsx'))
  debe(/hayPregunta/.test(mh) && /!hayPregunta/.test(mh), 'primer-dia-espera', '«Tu primer día» espera mientras la pregunta de las 12:00 sigue en pantalla')
  // §4 Libro: la misma frase en la línea y en el dibujo
  const libro = leer('src/components/pase/libro/paginasDelLibro.ts')
  const frase = 'Si llueve, te propone un plan para el día.'
  debe((libro.match(new RegExp(frase.replace(/[.]/g, '\\.'), 'g')) ?? []).length === 2 && !/TE PROPONEMOS · BAJO TECHO/.test(libro), 'libro-frase', 'la frase de la lluvia sale en la línea Y en el dibujo de la página 4; ya no sale «TE PROPONEMOS · BAJO TECHO»')
  debe(/Si llueve, te propone un plan para el día\.<\/span>/.test(leer('scripts/destino/generarPaseLibro.mjs')), 'libro-generador', 'el generador del libro aplica el retoque cada vez que se regenera')
}

/* ═══ Ayudas de navegador ═══ */
const hay = (a, sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
const esperar = async (a, js, n = 60) => { for (let i = 0; i < n; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(300) } return false }
const NO_SEGUIR = "!document.querySelector('[data-lo-que-has-ganado]')"

async function recorrer(a, caso) {
  await a.evaluar("(() => { try { localStorage.removeItem('jutrip.gemasDeSitio.v1') } catch {} return true })()")
  await a.evaluar(`window.__momentos.serieLoGanado('${caso}')`)
  const vistas = []
  for (let i = 0; i < 16; i++) {
    if (await hay(a, '[data-lo-que-has-ganado]')) break
    const d = await a.evaluar("[...document.querySelectorAll('[role=dialog]')].map((x) => x.getAttribute('aria-label')).join(' | ')")
    if (d && !vistas.includes(d)) vistas.push(d)
    await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^Seguir$/.test(x.textContent.trim())).at(-1); if (b) { b.click(); return true } const p = document.querySelector('[data-pelicula-de-emblema]') ?? document.querySelector('[data-saltar]'); p?.click(); return true })()")
    await a.esp(1500)
  }
  return vistas
}

async function lee(a) {
  return a.evaluar(`(() => { const r = document.querySelector('[data-lo-que-has-ganado]'); if (!r) return null; const t = (s) => r.querySelectorAll(s).length
    return { texto: r.innerText, emblema: t('[data-lo-ganado-emblema]'), gemas: t('[data-lo-ganado-gemas]'), insignias: t('[data-lo-ganado-coleccion]'), completas: t('[data-lo-ganado-completa]'), maravilla: t('[data-lo-ganado-maravilla]'), patrimonio: t('[data-lo-ganado-patrimonio]') } })()`)
}

async function gemaAntes(a, lanza, mano, nombre) {
  const caso = lanza ? 'lz_gema_antes' : 'coliseo_gema_antes'
  for (let i = 0; i < 40 && !(await a.evaluar('Boolean(window.__momentos)').catch(() => false)); i++) await a.esp(500)
  const vistas = await recorrer(a, caso)
  const ok = await esperar(a, "Boolean(document.querySelector('[data-lo-que-has-ganado]'))", 20)
  debe(ok, `${nombre}-sale`, `${nombre}: la ronda (sin la gema) acaba en «Lo que has ganado en…» (antes: ${vistas.join(' → ') || 'nada'})`)
  if (!ok) return
  await a.esp(lanza ? 6000 : 11000)
  const d = await lee(a)
  debe(d.gemas === 1 && d.insignias === (lanza ? 2 : 3) && d.completas === 0, `${nombre}-gema-sale`, `${nombre}: la gema que salió abajo sale también aquí, ${d.insignias} colecciones animadas (ninguna quieta/«Completa»)`)
  if (!lanza) debe(d.maravilla === 1 && d.patrimonio === 1, `${nombre}-resto`, 'Coliseo: la maravilla y el Patrimonio siguen dentro')
  debe(!/pedazo|trozo/i.test(d.texto), `${nombre}-textos`, 'sin «pedazo» ni «trozo»')
  if (CAPTURAS) await a.captura(`${DIR}/${nombre}.jpg`, 85)
  await a.evaluar("(() => { document.querySelector('[data-lo-ganado-seguir]')?.click(); return true })()")
  await esperar(a, NO_SEGUIR, 12)
  for (let i = 0; i < 4; i++) {
    const h = await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
    if (!h) break
    await a.esp(600)
  }
}

async function primerDiaYPregunta(a, nombre) {
  const ev = (e) => a.evaluar('(async () => (' + e + '))()')
  // La pregunta de las 12:00 en pantalla y «Tu primer día» pendiente: primero la pregunta.
  await ev("(async () => { const m = await import('/src/store/useLogrosStore.ts'); m.useLogrosStore.setState({ pregunta: { texto: 'Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?', opciones: [{ id: 'hoy', texto: 'Hoy' }, { id: 'manana', texto: 'Mañana' }] } }); const u = await import('/src/components/logros/momentos/useMomentosUI.ts'); u.useMomentosUI.getState().ponerPrimerDia(true); return true })()")
  await a.esp(2500)
  const durante = await ev("Boolean(document.querySelector('[data-primer-dia]'))")
  debe(durante === false, `${nombre}-pregunta-primero`, `${nombre}: con la pregunta de las 12:00 en pantalla, «Tu primer día» NO sale todavía (sale: ${durante})`)
  await ev("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.getState().limpiarPregunta(); return true })()")
  const despues = await esperar(a, "Boolean(document.querySelector('[data-primer-dia]'))", 20)
  debe(despues, `${nombre}-primer-dia-despues`, `${nombre}: al contestar la pregunta, sale «Tu primer día»`)
  await ev("(() => { document.querySelector('[data-primer-dia]')?.querySelector('button')?.click(); return true })()")
  await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().ponerPrimerDia(false); return true })()")
}

async function expEnGrande(a, nombre) {
  const resumen = (n, ex, para) => `{ nivel: ${n}, rango: 'Explorador', rango_ix: 1, estrellas: 1, leyenda_estrellas: '', exp_en_nivel: ${ex}, exp_para_siguiente: ${para}, falta: ${para - ex}, exp_total: ${ex} }`
  await a.evaluar(`(async () => { const m = await import('/src/store/useLogrosStore.ts'); m.useLogrosStore.setState({ exp: { ganada: 120, antes: ${resumen(4, 100, 400)}, despues: ${resumen(4, 220, 400)} } }); return true })()`)
  const hayTarjeta = await esperar(a, "Boolean(document.querySelector('[data-exp-ganada]'))", 60)
  debe(hayTarjeta, `${nombre}-exp-tarjeta`, `${nombre}: sale la tarjeta de EXP`)
  if (!hayTarjeta) return
  await a.evaluar("(() => { document.querySelector('[data-exp-flecha]')?.click(); return true })()")
  const grande = await esperar(a, "Boolean(document.querySelector('[data-exp-y-nivel]'))", 20)
  debe(grande, `${nombre}-exp-grande`, `${nombre}: al tocar la tarjeta sale la EXP en grande`)
  if (grande) {
    await a.esp(3000)
    const f = await a.evaluar("(() => { const e = document.querySelector('[data-exp-y-nivel]'); const c = getComputedStyle(e); return JSON.stringify({ img: c.backgroundImage, col: c.backgroundColor }) })()").then(JSON.parse)
    debe(/marmol/.test(f.img) && !/rgb\(2[0-9], ?[0-9]+, ?[0-9]+\)/.test(f.col), `${nombre}-exp-fondo`, `${nombre}: fondo de mármol (${f.img.slice(0, 60)})`)
    if (CAPTURAS) await a.captura(`${DIR}/${nombre}_exp_grande.jpg`, 85)
    await a.evaluar("(() => { document.querySelector('[data-exp-seguir]')?.click(); return true })()")
    await a.esp(600)
  }
  await a.evaluar("(async () => { (await import('/src/store/useLogrosStore.ts')).useLogrosStore.setState({ exp: null }); return true })()").catch(() => 0)
}

async function parteNavegador(lanza, mano) {
  const nombre = (lanza ? 'lanzarote' : 'roma') + (mano ? '_mano' : '')
  console.log(`2. ${lanza ? 'Lanzarote' : 'Roma'} · ${mano ? 'la hago yo' : 'nuestra ruta'}`)
  const { a } = await abrirViaje(lanza, { sorpresas: true })
  try {
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    if (mano) await a.evaluar(`(async () => { ${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true })()`)
    await a.evaluar("(async () => { await import('/src/components/logros/momentos/demoMomentos.ts'); return true })()").catch(() => 0)
    await gemaAntes(a, lanza, mano, nombre)
    if (!lanza && !mano) {
      await primerDiaYPregunta(a, nombre)
      await expEnGrande(a, nombre)
    }
  } finally { a.cerrar() }
}

try { os.setPriority(process.pid, os.constants.priority.PRIORITY_BELOW_NORMAL) } catch {}
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
if (va('pura')) await partePura()
if (va('roma')) { await parteNavegador(false, false); await parteNavegador(false, true) }
if (va('lanza')) await parteNavegador(true, false)
console.log(`${LF}Prueba de la V113c: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  ✗', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
