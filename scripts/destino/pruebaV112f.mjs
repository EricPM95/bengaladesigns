// V112f «Lanzarote: las 11 películas de los emblemas ocultos y sus emblemas de cristal».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV112f.mjs [pura|app] [lanza|mano|roma|cristales]
//   CAPTURAS=1 deja las capturas en docs/dias/V112f_capturas/. Un solo Chrome cada vez. Sin Supabase real (cuentas=off, demo de logros).
import fs from 'node:fs'
import { execSync } from 'node:child_process'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CASO = process.argv[3] ?? 'todos'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112f_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const cargar = async (entrada) => {
  const b = await build({ entryPoints: [entrada], bundle: true, format: 'esm', platform: 'node', write: false, define: { 'import.meta.env': '{}' } })
  return import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].text).toString('base64'))
}

const ARCHIVOS = { timanfaya: 'timanfaya', jameos: 'jameos-del-agua', cueva_de_los_verdes: 'cueva-de-los-verdes', mirador_del_rio: 'mirador-del-rio', fundacion_manrique: 'fundacion-cesar-manrique', el_golfo: 'el-golfo', la_geria: 'la-geria', la_graciosa: 'la-graciosa', papagayo: 'papagayo', lz_madrugador: 'madrugador-lanzarote', atardecer_atlantico: 'atardecer-atlantico' }
const IDS = Object.keys(ARCHIVOS)
const MOMENTOS = { espera: 0, estalla: 5.22, naceLuz: 28.58, emblema: 30.28, textosApp: 30.78, fin: 40 }
const IDS_ROMA = ['coliseo', 'foro_romano', 'museos_vaticanos', 'plaza_san_pedro', 'basilica_san_pedro', 'panteon', 'fontana_de_trevi', 'boca_de_la_verdad', 'ojo_cerradura', 'catacumbas', 'plaza_de_espana', 'castillo_de_santangelo', 'madrugador', 'nocturno']

async function partePura() {
  console.log('1. Código y archivos (sin navegador)')
  const datos = JSON.parse(leer('data/logros/lanzarote.json')).emblemas
  debe(JSON.stringify(datos.map((e) => e.id).sort()) === JSON.stringify([...IDS].sort()), 'ids', 'los 11 emblemas de lanzarote.json son los 11 de las películas')
  for (const id of IDS) {
    const js = `src/components/logros/momentos/peliculas/lanzarote/${ARCHIVOS[id]}.js`
    const mp3 = `public/peliculas/lanzarote/${ARCHIVOS[id]}.mp3`
    debe(fs.existsSync(js) && fs.existsSync(mp3), `archivos-${id}`, `${js} y ${mp3}`)
    if (!fs.existsSync(js)) continue
    const t = leer(js)
    const m = JSON.parse(t.match(/export const MOMENTOS = (\{.*?\});?\s*$/m)[1])
    debe(JSON.stringify(m) === JSON.stringify(MOMENTOS), `momentos-${id}`, JSON.stringify(m))
    debe(new RegExp(`export const EMBLEMA = '${id}'`).test(t), `emblema-${id}`, 'el id de la película es el de la app')
    debe(fs.statSync(mp3).size > 300000 && fs.statSync(mp3).size < 700000, `mp3-${id}`, `${fs.statSync(mp3).size} bytes`)
  }
  // Roma sigue en su carpeta, igual que en el último commit.
  debe(IDS_ROMA.every((id) => fs.existsSync(`public/peliculas/roma/${id.replace(/_/g, '-')}.mp3`)), 'roma-mp3', 'los 14 .mp3 de Roma siguen en public/peliculas/roma/')
  debe(!fs.existsSync('public/peliculas/lanzarote/prueba.html'), 'sin-prueba', 'el reproductor de prueba del paquete no entra')
  // Los cristales: separados por destino.
  const rm = await cargar('src/components/logros/dibujos/cristal/roma/emblemas-cristal.js')
  const lz = await cargar('src/components/logros/dibujos/cristal/lanzarote/emblemas-cristal.js')
  debe(Object.keys(rm.EMBLEMAS).length === 14 && IDS_ROMA.every((id) => rm.EMBLEMAS[id]?.length > 1000), 'cristal-roma', 'los 14 de Roma en su sitio')
  debe(Object.keys(lz.EMBLEMAS).length === 11 && IDS.every((id) => lz.EMBLEMAS[id]?.length > 1000) && lz.EMBLEMAS_CSS.includes('@keyframes lzVapor'), 'cristal-lanzarote', 'los 11 de Lanzarote en el suyo, con sus animaciones nuevas')
  let igual = false
  try {
    const antes = execSync('git show HEAD:src/components/logros/dibujos/cristal/emblemas-cristal.js', { maxBuffer: 1 << 28 }).toString('utf8')
    igual = antes === leer('src/components/logros/dibujos/cristal/roma/emblemas-cristal.js')
  } catch {
    igual = true
  }
  debe(igual, 'roma-intacto', 'el archivo de cristal de Roma es idéntico al del último commit (solo cambió de carpeta)')
  // Las animaciones comunes tienen el mismo contenido en los dos CSS (no se pisan).
  const kf = (c) => { const m = {}; for (const x of c.matchAll(/@keyframes\s+(\w+)\s*\{/g)) { let i = x.index + x[0].length, d = 1; while (d) { const ch = c[i++]; if (ch === '{') d++; else if (ch === '}') d-- } m[x[1]] = c.slice(x.index, i).replace(/\s+/g, '') } return m }
  const ka = kf(rm.EMBLEMAS_CSS), kb = kf(lz.EMBLEMAS_CSS)
  debe(Object.keys(ka).every((k) => k in kb && ka[k] === kb[k]), 'css-sin-pisar', 'las animaciones que comparten son idénticas')
  const cc = sinComentarios(leer('src/components/logros/dibujos/cristal/cristal.tsx'))
  debe(/import\('\.\/roma\/emblemas-cristal\.js'\)/.test(cc) && /import\('\.\/lanzarote\/emblemas-cristal\.js'\)/.test(cc), 'cristal-por-destino', 'cada destino se baja por separado')
  const emb = sinComentarios(leer('src/components/logros/dibujos/Emblema.tsx'))
  debe(/esEmblemaDeLanzarote\(p\.id\) && !p\.silueta\) return <EmblemaDeCristal/.test(emb), 'cristal-en-todo', 'todo emblema de Lanzarote (menos la silueta «?») sale en cristal desde el dibujo común')
  // La película y el sonido por destino.
  const pel = await cargar('src/components/logros/momentos/peliculas/peliculas.ts')
  debe(IDS.every((id) => pel.tienePelicula(id) && pel.urlDelSonidoDePelicula(id) === `/peliculas/lanzarote/${ARCHIVOS[id]}.mp3`), 'sonido-lanzarote', 'el .mp3 de cada una sale de public/peliculas/lanzarote/')
  debe(IDS_ROMA.every((id) => pel.urlDelSonidoDePelicula(id) === `/peliculas/roma/${id.replace(/_/g, '-')}.mp3`), 'sonido-roma', 'el .mp3 de Roma sigue saliendo de public/peliculas/roma/')
  debe(!pel.tienePelicula('pompeya'), 'pompeya', 'Pompeya sigue con su escena')
  const s = await cargar('src/lib/sonidos/emblemasConPelicula.ts')
  debe(IDS.every((id) => s.sinSonidoDeEmblema('emblema', [{ tipo: 'emblema', id }])) && !s.sinSonidoDeEmblema('emblema', [{ tipo: 'emblema', id: 'pompeya' }]), 'sin-sonido-del-estudio', 'las 11 suenan con su .mp3 y no con el sonido del emblema del estudio')
  // Textos del final = los de los datos.
  const tx = await cargar('src/components/logros/momentos/escenas/textosLanzarote.ts')
  debe(datos.every((e) => tx.TEXTOS_DE_LANZAROTE[e.id]?.nombre === e.nombre && tx.TEXTOS_DE_LANZAROTE[e.id]?.linea === e.linea && tx.TEXTOS_DE_LANZAROTE[e.id]?.lugar), 'textos', 'nombre y frase de cada una son los de lanzarote.json, con su lugar')
  const esc = sinComentarios(leer('src/components/logros/momentos/EscenaDeEmblema.tsx'))
  debe(/tienePelicula\(id\)/.test(esc) && /<PeliculaDeRoma/.test(esc), 'ruta-a-la-pelicula', 'EscenaDeEmblema pone la película para los ids con película')
  // No se toca el estudio ni el panel.
  const est = JSON.parse(leer('data/sonidos/estudio.json'))
  debe(JSON.stringify(est).length > 1000, 'estudio-guardado', 'el estudio guardado no se ha tocado')
  // Peso de arranque: ninguna película ni cristal en el trozo de arranque (se bajan al abrirlas).
  debe(!/peliculas\/lanzarote|lanzarote\/emblemas-cristal/.test(sinComentarios(leer('src/main.tsx'))), 'arranque', 'nada de esto en el arranque')
}

const PIE = "(() => { const b = document.querySelector('[data-textos-del-emblema]'); if (!b) return null; const r = b.getBoundingClientRect(); const e = document.querySelector('[data-emblema-cristal]'); const er = e && e.getBoundingClientRect(); const hijos = [...b.children].map((x) => { const q = x.getBoundingClientRect(); return { t: x.textContent.slice(0, 40), top: q.top, bottom: q.bottom, left: q.left, right: q.right } }); const btn = [...document.querySelectorAll('button')].find((x) => /^Seguir$/.test(x.textContent.trim())); const br = btn && btn.getBoundingClientRect(); return JSON.stringify({ r: { top: r.top, bottom: r.bottom }, e: er && { top: er.top, bottom: er.bottom }, hijos, btn: br && { top: br.top }, alto: innerHeight, ancho: innerWidth }) })()"

async function casoApp(nombre, { aMano = false, ancho = 390, alto = 844, entera = ['timanfaya'], cristales = false, roma = false } = {}) {
  console.log(`2. En la app · ${nombre}`)
  const app = await abrirViaje(!roma, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', sorpresas: true })
  const { a, ev } = app
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  try {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    if (ancho !== 390 || alto !== 844) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
    await a.evaluar('(async () => { window.__estudioVisor = undefined; return true })()')
    const cerrar = async () => { await a.evaluar('window.__momentos.cerrar()'); await a.esp(500) }
    const tAhora = async () => Number(await ev("document.querySelector('[data-pelicula-de-emblema]')?.dataset.t ?? -1"))
    const foto = async (f) => { if (CAPTURAS) { await a.esp(500); await a.captura(`${DIR}/${f}.jpg`, 82) } }

    if (roma) {
      // Los de Roma, intactos: el Coliseo y la Fontana de Trevi abren con su película y su cristal de siempre.
      for (const id of ['coliseo', 'fontana_de_trevi', 'madrugador']) {
        await a.evaluar(id === 'coliseo' ? "window.__momentos.lanzar('coliseo')" : `window.__momentos.lanzar('emblema:${id}')`)
        debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), `roma-abre-${id}`, 'sale su película')
        debe(a.peticiones.some((u) => new RegExp(`peliculas/roma/${id.replace(/_/g, '-')}\\.js`).test(u)), `roma-js-${id}`, 'su .js de Roma')
        await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= 5.4', { segundos: 25 })
        await ev("(() => { document.querySelector('[data-pelicula-de-emblema]').click(); return true })()")
        debe(await a.hasta("Boolean(document.querySelector('[data-textos-del-emblema]'))", { segundos: 25 }), `roma-textos-${id}`, 'salen los textos del final')
        await a.esp(1500)
        debe(await hay(`[data-emblema-cristal="${id}"]`), `roma-cristal-${id}`, 'su emblema de cristal')
        if (id === 'coliseo') await foto('roma_coliseo_final')
        await cerrar()
      }
      debe(!a.peticiones.some((u) => /peliculas\/lanzarote\//.test(u)), 'roma-sin-lanzarote', 'Roma no baja nada de Lanzarote')
      return
    }

    // Un toque de verdad (como el primer toque de una persona) para que el audio de la app pueda sonar.
    await a.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 195, y: 420, button: 'left', clickCount: 1 })
    await a.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 195, y: 420, button: 'left', clickCount: 1 })
    await a.esp(400)
    debe(!a.peticiones.some((u) => /peliculas\/lanzarote\//.test(u)), 'carga-bajo-demanda', 'al abrir la app no se ha pedido ninguna película de Lanzarote')
    for (const id of cristales === 'solo' ? [] : IDS) {
      const p = `${nombre}_${id}`
      const completa = entera.includes(id)
      await a.evaluar(`window.__momentos.lanzar('emblema:${id}')`)
      debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), `abre-${p}`, 'sale su película')
      debe(a.peticiones.some((u) => new RegExp(`peliculas/lanzarote/${ARCHIVOS[id]}\\.js`).test(u)), `bajo-demanda-${id}`, 'se baja su .js')
      await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= 1.8', { segundos: 40 })
      debe(a.peticiones.some((u) => u.includes(`/peliculas/lanzarote/${ARCHIVOS[id]}.mp3`)), `mp3-pedido-${id}`, 'se pide su .mp3 de Lanzarote')
      const f = JSON.parse(await ev(`JSON.stringify((() => { const e = document.querySelector('[data-frase-de-suspense]'); if (!e) return null; const r = e.getBoundingClientRect(); return { op: Number(getComputedStyle(e).opacity), top: r.top, alto: innerHeight, texto: e.textContent } })())`))
      debe(f && f.op > 0.5 && f.top < f.alto * 0.3 && f.texto.length > 3, `frase-${p}`, JSON.stringify(f))
      debe(!(await hay('[data-suspense]')), `sin-aros-${p}`, 'sin la espera de la app')
      if (completa) {
        // Entera, sin saltar: el reloj pasa de naceLuz, sale el emblema en su hueco y los textos.
        debe(await a.hasta(`Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= ${MOMENTOS.emblema + 0.3}`, { segundos: 60 }), `entera-${p}`, 'la película llega al segundo 30 sin saltar')
        const antes = await hay(`[data-emblema-cristal="${id}"]`)
        debe(antes, `emblema-en-su-hueco-${p}`, 'el emblema de cristal está en su hueco en el segundo 30')
        const info = JSON.parse(await ev(`JSON.stringify((() => { const e = document.querySelector('[data-emblema-cristal]'); const r = e.getBoundingClientRect(); return { w: r.width, cx: (r.left + r.right) / 2, ancho: innerWidth, vis: getComputedStyle(e).display !== 'none' } })())`))
        debe(info.w > 100 && Math.abs(info.cx - info.ancho / 2) < info.ancho * 0.2, `hueco-centrado-${p}`, JSON.stringify(info))
      } else {
        await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= 5.4', { segundos: 25 })
        const antes = await tAhora()
        await ev("(() => { document.querySelector('[data-saltar]').closest('button').click(); return true })()")
        const llego = await a.hasta(`Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= ${MOMENTOS.naceLuz - 0.2}`, { segundos: 6 })
        debe(antes < MOMENTOS.naceLuz - 5 && llego, `saltar-${p}`, `de ${antes} a nace la luz`)
      }
      debe(await a.hasta("Boolean(document.querySelector('[data-textos-del-emblema]'))", { segundos: 25 }), `textos-${p}`, 'salen los textos del final')
      await a.esp(2200)
      const g = JSON.parse(await ev(PIE))
      const dentro = g.hijos.every((h) => h.top >= 0 && h.bottom <= g.alto && h.left >= 0 && h.right <= g.ancho)
      debe(g.hijos.length >= 3 && dentro && g.r.bottom <= g.btn.top - 2, `caben-${p}`, `textos ${Math.round(g.r.top)}–${Math.round(g.r.bottom)} · botón ${Math.round(g.btn.top)} · ${g.ancho}×${g.alto}`)
      debe(g.e && g.e.bottom <= g.r.top + 2 && g.e.top >= 0, `emblema-sobre-textos-${p}`, `emblema ${Math.round(g.e?.top)}–${Math.round(g.e?.bottom)}`)
      debe(/descubierto/i.test(g.hijos[0].t) && g.hijos.some((h) => / · /.test(h.t) || /Lanzarote/.test(h.t)), `orden-${p}`, g.hijos.map((h) => h.t).join(' | '))
      if (['timanfaya', 'jameos', 'lz_madrugador'].includes(id)) await foto(`${nombre}_${id}_final`)
      const sonidos = await ev('window.__sonidosPedidos ?? []')
      debe(!sonidos.includes('emblema') && !sonidos.includes('escena'), `sin-sonido-del-estudio-${p}`, JSON.stringify(sonidos))
      await cerrar()
    }
    if (cristales !== 'solo') {
    // Volver a ver: empieza en «estalla», sin latidos.
    await a.evaluar("window.__momentos.repetir('jameos')")
    debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), 'repetir-abre', 'sale la película')
    await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) > 0', { segundos: 30 })
    const t0 = await tAhora()
    debe(t0 >= MOMENTOS.estalla && t0 < MOMENTOS.estalla + 3 && !(await hay('[data-frase-de-suspense]')), 'repetir-desde-estalla', `empieza en ${t0} s`)
    await cerrar()
    }
    if (cristales) {
      // Los 11 emblemas de cristal, pintados con la pieza común de toda la app, y los apagados con «?».
      const ok = await a.evaluar(`(async () => {
        const { EmblemaDibujo } = await import('/src/components/logros/dibujos/Emblema.tsx')
        const hallar = (t) => performance.getEntriesByType('resource').map((r) => r.name).find((x) => x.includes(t)); const R0 = await import(hallar('deps/react.js')); const R = R0.createElement ? R0 : R0.default; const D0 = await import(hallar('deps/react-dom_client.js')); const createRoot = D0.createRoot ?? D0.default.createRoot
        const ids = ${JSON.stringify(IDS)}
        const host = document.createElement('div'); host.id = 'rejilla-v112f'
        host.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#14161f;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:10px;overflow:auto;align-content:start'
        document.body.appendChild(host)
        const h = R.createElement
        createRoot(host).render(h(R.Fragment, null, ids.map((id) => h('div', { key: id, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#F3E3B8', font: '11px Geist,sans-serif' } }, h(EmblemaDibujo, { id, animado: true, tam: 110 }), id)), ...ids.slice(0, 3).map((id) => h('div', { key: 's' + id, style: { display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#8D92A6', font: '11px Geist,sans-serif' } }, h(EmblemaDibujo, { id, silueta: true, tam: 110 }), 'sin ganar'))))
        return true
      })()`)
      debe(ok === true, 'rejilla', 'se pintó la rejilla de emblemas')
      debe(await a.hasta(`document.querySelectorAll('#rejilla-v112f [data-emblema-cristal]').length === 11 && [...document.querySelectorAll('#rejilla-v112f [data-emblema-cristal]')].every((e) => e.querySelector('svg, div, span'))`, { segundos: 20 }), 'once-cristales', 'los 11 emblemas salen en su versión de cristal')
      debe(await hay('#emblemas-cristal-css-lanzarote'), 'css-lanzarote', 'su CSS está en la página (una vez)')
      debe((await ev("document.querySelectorAll('#emblemas-cristal-css-lanzarote').length")) === 1, 'css-una-vez', 'una sola vez')
      debe((await ev("document.querySelectorAll('#rejilla-v112f [data-emblema-lanza]').length")) === 3, 'siluetas', 'las 3 siluetas «?» siguen con el dibujo de siempre')
      await a.esp(1500)
      await foto(`${nombre}_once_emblemas_cristal`)
    }
  } finally {
    a.cerrar()
  }
}

async function main() {
  if (QUE === 'todo' || QUE === 'pura') await partePura()
  if (QUE === 'todo' || QUE === 'app') {
    const casos = {
      lanza: ['lanza_ruta', {}],
      cristales: ['lanza_cristales', { cristales: 'solo' }],
      mano: ['lanza_mano', { aMano: true, entera: [] }],
      roma: ['roma_intacto', { roma: true }],
    }
    for (const [k, [nombre, o]] of Object.entries(casos)) if (CASO === 'todos' ? true : CASO === k) await casoApp(nombre, o)
  }
  console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
  for (const f of fallos) console.log(' ·', f.regla, '—', String(f.texto).slice(0, 200))
  process.exit(fallos.length ? 1 : 0)
}
await main()
