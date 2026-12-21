// V112d · «LO QUE HAS GANADO EN…»: la parada con película (emblema oculto) acaba SIEMPRE en esa pantalla; los grandes momentos van antes; sin película, nada.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV112d.mjs [pura|roma|lanza]     (sin argumento: todo)
// Con CAPTURAS=1 deja las capturas en docs/dias/V112d_capturas/. Un solo Chrome a la vez, cerrado al acabar. No toca el Supabase de producción (demo de logros, sin sesión).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112d_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const LF = String.fromCharCode(10)

async function modulos() {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v112d-')), 'm.mjs')
  const r = await build({
    stdin: { contents: ["export { planificar, resumenesDeSitio, ordenarComoElServidor, hayPelicula } from './src/components/logros/momentos/plan.ts'", "export { tiemposDeLoGanado } from './src/components/logros/momentos/LoQueHasGanado.tsx'"].join(LF), resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' },
    loader: { '.css': 'empty', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  return import(pathToFileURL(salida).href)
}

const mom = (o) => ({ nombre: '', primera_vez: true, en: '2026-10-17T10:00:00.000Z', ...o })
const suma = (id, nombre, n, de, sitios) => mom({ tipo: 'suma', cat: 'pedazo', clave: `roma|pedazo|${id}:${sitios[0]}`, id, nombre, n, de, sitios, sitios_nombres: sitios.map((s) => ({ sitio: s, nombre: s })) })
const emblema = (id, sitio, nombre) => mom({ tipo: 'emblema', cat: 'emblema', clave: `roma|emblema|${id}`, id, destino: 'roma', sitio, sitio_nombre: nombre, linea: 'Una línea' })
const maravilla = (sitio) => mom({ tipo: 'maravilla', cat: 'maravilla', clave: '*|maravilla|' + sitio, id: sitio, n: 1, sitio, sitio_nombre: 'Coliseo', maravillas: [sitio] })
const patrimonio = () => mom({ tipo: 'patrimonio', cat: 'patrimonio', clave: '*|patrimonio|centro', nombre: 'Centro histórico de Roma' })
const sello = () => mom({ tipo: 'sello', cat: 'sello', clave: 'roma|sello|roma:bronce', sello: 'roma', grado: 'bronce' })
const coleccion = (id) => mom({ tipo: 'coleccion', cat: 'coleccion', clave: `roma|coleccion|${id}`, id, nombre: id })
const exclusivo = () => mom({ tipo: 'viajero', cat: 'viajero', clave: 'x|fundador', logro: 'fundador', nombre: 'Viajero fundador' })

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. El orden y el código (sin navegador)')
  const M = await modulos()
  const tipos = (ms) => M.planificar(M.ordenarComoElServidor(ms)).map((p) => p.tipo).join()
  // Coliseo: película → maravilla → exclusivo → «Lo que has ganado» (las gemas y el Patrimonio van dentro).
  const coliseo = [suma('imprescindibles', 'I', 1, 8, ['coliseo']), suma('cuatro_joyas', 'J', 1, 4, ['coliseo']), suma('roma_antigua', 'A', 1, 6, ['coliseo']), emblema('coliseo', 'coliseo', 'Coliseo'), maravilla('coliseo'), patrimonio(), exclusivo()]
  const t = tipos(coliseo)
  debe(t === 'emblema,maravilla_nueva,viajero,resumen_sitio', 'coliseo-orden', `Coliseo: película, maravilla, exclusivo y «Lo que has ganado» al final: ${t}`)
  const r = M.planificar(M.ordenarComoElServidor(coliseo)).find((p) => p.tipo === 'resumen_sitio')
  const dentro = r.momentos.map((m) => m.tipo).join()
  debe(['emblema', 'suma', 'maravilla', 'patrimonio'].every((x) => dentro.includes(x)) && r.momentos.filter((m) => m.tipo === 'suma').length === 3, 'coliseo-dentro', `dentro van emblema, las 3 gemas, maravilla y Patrimonio: ${dentro}`)
  debe(tipos([suma('imprescindibles', 'I', 2, 8, ['foro_romano_y_palatino']), emblema('foro_romano', 'foro_romano_y_palatino', 'Foro Romano')]) === 'emblema,resumen_sitio', 'foro', 'Foro: película y «Lo que has ganado» con sus gemas')
  debe(tipos([emblema('panteon', 'panteon', 'Panteón'), suma('imprescindibles', 'I', 3, 8, ['panteon']), sello()]) === 'emblema,sello,resumen_sitio', 'panteon', 'Panteón: película, medalla que sube (pantalla grande) y «Lo que has ganado»')
  debe(tipos([emblema('b', 'basilica_san_pedro', 'Basílica'), suma('pais_mas_pequeno', 'P', 3, 3, ['basilica_san_pedro']), coleccion('pais_mas_pequeno')]) === 'emblema,coleccion,resumen_sitio', 'coleccion-completa', 'Colección completa: pantalla grande y, al final, «Lo que has ganado» (esa gema queda llena)')
  debe(tipos([suma('imprescindibles', 'I', 3, 8, ['panteon']), suma('cuatro_joyas', 'J', 3, 4, ['panteon'])]) === 'pedazos', 'sin-pelicula', 'sin película (sin emblema oculto): sin «Lo que has ganado»; las gemas siguen como antes (tarjeta pequeña abajo)')
  debe(M.resumenesDeSitio([maravilla('coliseo')]).length === 0 && !M.hayPelicula([maravilla('coliseo')]), 'sin-pelicula', 'una maravilla sin emblema tampoco saca el resumen')
  // Tiempos
  const a = M.tiemposDeLoGanado({ emblema: true, gemas: true, maravilla: true, patrimonio: true, medalla: true }, 3, 2.9, false)
  debe(a && a.entra && a.entra.maravilla > 0, 'tiempos', 'los bloques entran de uno en uno, con sus tiempos')
  // Código
  const l = leer('src/components/logros/momentos/LoQueHasGanado.tsx')
  debe(/bg-marmol/.test(l) && /BOTON_ORO/.test(l) && /InsigniaEncendiendo/.test(l), 'piezas', 'mármol, botón dorado único y la animación «Gema que entra en su círculo» del estudio')
  debe(!/QUIETO|ANIMADO|YA SALIÓ/.test(l.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'sin-etiquetas', 'las etiquetas «QUIETO · YA SALIÓ» y «ANIMADO» no salen en la app')
  const frases = (l.match(/>[^<>{}\n]+<|rotulo=`[^`]*`|titulo="[^"]*"/g) ?? [])
  debe(!frases.some((x) => /pedazo|trozo|\bsello\b/i.test(x)), 'sin-pedazo-ni-sello', 'sin «pedazo», «trozo» ni «sello» en los textos')
  const m7 = leer('src/components/logros/dibujos/MedallaSiete.css')
  debe(/rotateY\(360deg\)/.test(m7), 'moneda-gira', 'la moneda de «Una maravilla nueva» gira antes de colocarse')
}

/* ═══ Ayudas de navegador ═══ */
const hay = (a, sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
const esperar = async (a, js, n = 60) => { for (let i = 0; i < n; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(300) } return false }
const dialogos = (a) => a.evaluar("[...document.querySelectorAll('[role=dialog]')].map((d) => d.getAttribute('aria-label')).join(' | ')")
const NO_SEGUIR = "!document.querySelector('[data-lo-que-has-ganado]')"

/** Lanza el caso y avanza con [Seguir]/toques hasta «Lo que has ganado»; devuelve la lista de pantallas por las que ha pasado. */
async function recorrer(a, caso) {
  await a.evaluar(`window.__momentos.serieLoGanado('${caso}')`)
  const vistas = []
  for (let i = 0; i < 16; i++) {
    if (await hay(a, '[data-lo-que-has-ganado]')) break
    const d = await dialogos(a)
    if (d && !vistas.includes(d)) vistas.push(d)
    await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^Seguir$/.test(x.textContent.trim())).at(-1); if (b) { b.click(); return true } const p = document.querySelector('[data-pelicula-de-emblema]') ?? document.querySelector('[data-saltar]'); p?.click(); return true })()")
    await a.esp(1500)
  }
  return vistas
}

async function lee(a) {
  return a.evaluar(`(() => { const r = document.querySelector('[data-lo-que-has-ganado]'); if (!r) return null; const t = (s) => r.querySelectorAll(s).length
    const seg = r.querySelector('[data-lo-ganado-seguir]'); const caja = seg?.getBoundingClientRect()
    return { texto: r.innerText, emblema: t('[data-lo-ganado-emblema]'), gemas: t('[data-lo-ganado-gemas]'), insignias: t('[data-lo-ganado-coleccion]'), maravilla: t('[data-lo-ganado-maravilla]'), patrimonio: t('[data-lo-ganado-patrimonio]'), medalla: t('[data-lo-ganado-medalla]'), completa: t('[data-lo-ganado-completa]'), seguir: Boolean(seg), seguirDentro: caja ? caja.bottom <= innerHeight && caja.top >= 0 : false, ancho: document.documentElement.scrollWidth <= innerWidth + 1 } })()`)
}

async function casos(a, lanza, ancho, etiqueta) {
  await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 844, deviceScaleFactor: 1, mobile: true })
  for (let i = 0; i < 40 && !(await a.evaluar('Boolean(window.__momentos)').catch(() => false)); i++) await a.esp(500)
  const lista = lanza ? ['lz'] : ['coliseo', 'foro', 'panteon', 'san_pedro', 'solo']
  for (const caso of lista) {
    await a.evaluar("(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI?.getState?.()?.cerrarResumenDia?.(); return true })()").catch(() => 0)
    const vistas = await recorrer(a, caso)
    const ok = await esperar(a, "Boolean(document.querySelector('[data-lo-que-has-ganado]'))", 20)
    debe(ok, `${etiqueta}-${caso}-sale`, `${etiqueta} · ${caso}: acaba en «Lo que has ganado en…» (antes: ${vistas.join(' → ') || 'nada'})`)
    if (!ok) continue
    await a.esp(caso === 'coliseo' ? 11000 : 7000)
    const d = await lee(a)
    debe(/^Lo que has ganado\s+en /i.test(d.texto.trim().replace(/\s+/g, ' ')) && d.emblema === 1, `${etiqueta}-${caso}-emblema`, `${etiqueta} · ${caso}: título «Lo que has ganado en…» y el emblema`)
    debe(d.seguir && d.seguirDentro && d.ancho, `${etiqueta}-${caso}-seguir`, `${etiqueta} · ${caso}: [Seguir] a la vista y nada se sale de lado`)
    debe(!/QUIETO|ANIMADO|YA SALIÓ|pedazo|trozo/i.test(d.texto), `${etiqueta}-${caso}-textos`, `${etiqueta} · ${caso}: sin etiquetas de prueba ni «pedazo»`)
    if (caso === 'coliseo') debe(d.gemas === 1 && d.insignias === 3 && d.maravilla === 1 && d.patrimonio === 1, `${etiqueta}-coliseo-bloques`, `Coliseo: gemas (${d.insignias} colecciones), maravilla y Patrimonio dentro: ${JSON.stringify({ g: d.gemas, i: d.insignias, m: d.maravilla, p: d.patrimonio })}`)
    if (caso === 'foro') debe(d.gemas === 1 && d.maravilla === 0 && d.patrimonio === 0, `${etiqueta}-foro-bloques`, 'Foro: emblema y gemas, sin maravilla ni Patrimonio')
    if (caso === 'panteon') debe(d.gemas === 1 && d.medalla === 1, `${etiqueta}-panteon-medalla`, 'Panteón: dentro, la medalla que sube a bronce')
    if (caso === 'san_pedro') debe(d.completa === 1, `${etiqueta}-sanpedro-completa`, 'San Pedro: la colección completa sale llena con «Completa»')
    if (caso === 'solo') debe(d.gemas === 0 && d.emblema === 1, `${etiqueta}-solo`, 'solo el emblema: la pantalla sale igual, sin gemas')
    if (CAPTURAS) await a.captura(`${DIR}/${etiqueta}_${caso}.jpg`, 85)
    await a.evaluar("(() => { document.querySelector('[data-lo-ganado-seguir]')?.click(); return true })()")
    await esperar(a, NO_SEGUIR, 12)
    // cierra lo que quede de la ronda (la EXP, etc.)
    for (let i = 0; i < 4; i++) {
      const h = await a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar)$/.test(x.textContent.trim())).at(-1); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(600)
    }
  }
}

async function parteNavegador(lanza, mano) {
  const nombre = (lanza ? 'lanzarote' : 'roma') + (mano ? '_mano' : '')
  console.log(`2. ${lanza ? 'Lanzarote' : 'Roma'} · ${mano ? 'la hago yo' : 'nuestra ruta'}`)
  const { a } = await abrirViaje(lanza, { sorpresas: true })
  try {
    if (mano) await a.evaluar(`(async () => { ${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })); return true })()`)
    await a.evaluar("(async () => { await import('/src/components/logros/momentos/demoMomentos.ts'); return true })()").catch(() => 0)
    await casos(a, lanza, 390, nombre + '_390')
    if (!mano) await casos(a, lanza, 360, nombre + '_360')
  } finally { a.cerrar() }
}

try { os.setPriority(process.pid, os.constants.priority.PRIORITY_BELOW_NORMAL) } catch {}
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
if (va('pura')) await partePura()
if (va('roma')) { await parteNavegador(false, false); await parteNavegador(false, true) }
if (va('lanza')) await parteNavegador(true, false)
console.log(`${LF}Prueba de la V112d: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log('  ✗', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
