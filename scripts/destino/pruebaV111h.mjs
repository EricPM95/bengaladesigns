// V111h «Las 14 películas de los emblemas ocultos de Roma y los emblemas de cristal».
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV111h.mjs [pura|app]   (sin argumento: todo)
//   Con «app ruta|mano|lanza|chico|reducido|resumen» corre solo ese caso. CAPTURAS=1 deja las capturas en docs/dias/V111h_capturas/.
//   Un solo Chrome cada vez (cada caso abre el suyo y lo cierra). Sin Supabase real (cuentas=off, demo de logros).
import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'
import { abrirResumen } from './_datosV84.mjs'
import { diaLlenoRoma } from './_datosV110c.mjs'

const QUE = process.argv[2] ?? 'todo'
const CASO = process.argv[3] ?? 'todos'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V111h_capturas'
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

const IDS = ['coliseo', 'foro_romano', 'museos_vaticanos', 'plaza_san_pedro', 'basilica_san_pedro', 'panteon', 'fontana_de_trevi', 'boca_de_la_verdad', 'ojo_cerradura', 'catacumbas', 'plaza_de_espana', 'castillo_de_santangelo', 'madrugador', 'nocturno']
const ARCHIVO = (id) => id.replace(/_/g, '-')
const MOMENTOS = { espera: 0, estalla: 5.22, naceLuz: 28.58, emblema: 30.28, textosApp: 30.78, fin: 40 }

async function partePura() {
  console.log('1. Código y archivos (sin navegador)')
  const ids = JSON.parse(leer('data/logros/roma.json')).emblemas.map((e) => e.id)
  debe(JSON.stringify([...ids].sort()) === JSON.stringify([...IDS].sort()), 'ids', 'los 14 emblemas de roma.json son los 14 de las películas')
  for (const id of IDS) {
    const a = ARCHIVO(id)
    const js = `src/components/logros/momentos/peliculas/roma/${a}.js`
    const mp3 = `public/peliculas/roma/${a}.mp3`
    debe(fs.existsSync(js) && fs.existsSync(mp3), `archivos-${id}`, `${js} y ${mp3}`)
    if (!fs.existsSync(js)) continue
    const t = leer(js)
    const m = JSON.parse(t.match(/export const MOMENTOS = (\{.*?\});/)[1])
    debe(JSON.stringify(m) === JSON.stringify(MOMENTOS), `momentos-${id}`, JSON.stringify(m))
    debe(new RegExp(`export const EMBLEMA = '${id}'`).test(t), `emblema-${id}`, 'el id de la película es el de la app')
    debe(fs.statSync(mp3).size > 300000 && fs.statSync(mp3).size < 700000, `mp3-${id}`, `${fs.statSync(mp3).size} bytes`)
  }
  // Los emblemas de cristal: los 14, con su CSS.
  const cr = await cargar('src/components/logros/dibujos/cristal/roma/emblemas-cristal.js')
  debe(IDS.every((id) => typeof cr.EMBLEMAS[id] === 'string' && cr.EMBLEMAS[id].length > 1000) && Object.keys(cr.EMBLEMAS).length === 14 && cr.EMBLEMAS_CSS.includes('@keyframes'), 'cristal', 'los 14 emblemas de cristal y su CSS')
  const emb = sinComentarios(leer('src/components/logros/dibujos/Emblema.tsx'))
  debe(/if \(!silueta\) return <EmblemaDeCristal/.test(emb), 'cristal-en-todo', 'todo emblema de Roma (menos la silueta «?») sale en su versión de cristal, desde el dibujo común')
  const cc = sinComentarios(leer('src/components/logros/dibujos/cristal/cristal.tsx'))
  debe(/import\('\.\/roma\/emblemas-cristal\.js'\)/.test(cc) && /getElementById\(idCss\)/.test(cc), 'cristal-una-vez', 'el cristal se baja al usarlo y su CSS se añade UNA vez')
  // La película.
  const esc = sinComentarios(leer('src/components/logros/momentos/EscenaDeEmblema.tsx'))
  debe(/tienePelicula\(id\)/.test(esc) && /<PeliculaDeRoma/.test(esc) && !/<Pelicula nombre/.test(esc), 'ruta-a-la-pelicula', 'EscenaDeEmblema pone la película para los 14 de Roma')
  debe(/function EscenaConEspera/.test(esc) && /Suspense3/.test(esc), 'pompeya', 'Pompeya sigue con su escena y su espera de siempre (Lanzarote, desde la V112f, con sus películas)')
  const pe = sinComentarios(leer('src/components/logros/momentos/escenas/PeliculaDeEmblema.tsx'))
  debe(!/\.iniciar\(/.test(pe) && /peli\.dibujar\(s\)/.test(pe), 'bucle-propio', 'no usa iniciar(): su propio bucle con dibujar(t)')
  debe(/Math\.max\(ultimoT, tiempo\(\)\)/.test(pe), 'nunca-atras', 'el tiempo nunca vuelve atrás')
  debe(/document\.fonts\.load/.test(pe) && /Instrument Serif/.test(pe) && /Geist Mono/.test(pe), 'fuentes', 'carga Instrument Serif y Geist Mono antes de empezar')
  debe(/Math\.min\(window\.devicePixelRatio \|\| 1, RATIOS\[0\]\)/.test(pe) && /RATIOS = \[2, 1\.5, 1\]/.test(pe) && /MINIMO_DE_IMAGENES = 24/.test(pe), 'resolucion', 'canvas × devicePixelRatio (máx. 2) y baja a 1,5 y 1 si va a tirones')
  debe(/peli\.dibujar\(momentos\.fin\)/.test(pe), 'reducido', 'con reducir movimiento: una sola imagen, la del final')
  debe(!/sonar\(|prepararSonido|cortarSonidoDe/.test(pe), 'sin-sonido-del-estudio', 'la película no pide el sonido del emblema del estudio (suena su .mp3)')
  debe(!/ecIRing|ecIPhrase|ecICore|data-suspense/.test(pe), 'sin-espera-propia', 'sin los aros ni la luz de la espera de la app')
  // Lo que NO se toca.
  for (const f of ['src/components/logros/momentos/escenas/pompeya.tsx', 'src/components/logros/momentos/escenas/cineLanza.tsx']) debe(fs.existsSync(f), `intacto-${f}`, f)
  // El sonido de estas 14.
  const s = await cargar('src/lib/sonidos/emblemasConPelicula.ts')
  debe(IDS.every((id) => s.sinSonidoDeEmblema('emblema', [{ tipo: 'emblema', id }])) && !s.sinSonidoDeEmblema('emblema', [{ tipo: 'emblema', id: 'pompeya' }]) && s.sinSonidoDeEmblema('emblema', [{ tipo: 'emblema', id: 'timanfaya', destino: 'lanzarote' }]) && !s.sinSonidoDeEmblema('pedazo', [{ tipo: 'emblema', id: 'panteon' }]), 'sonido', 'el sonido del estudio se calla en los 14 de Roma y (V112f) en los 11 de Lanzarote; Pompeya, igual que antes')
  const est = JSON.parse(leer('data/sonidos/estudio.json'))
  debe(JSON.stringify(est).length > 1000, 'estudio-guardado', 'el estudio guardado no se ha tocado')
  // Nada del paquete viejo suelto.
  debe(!fs.existsSync('public/peliculas/roma/prueba.html'), 'sin-prueba', 'el reproductor de prueba del paquete no entra en la app')
}

const PIE = "(() => { const b = document.querySelector('[data-textos-del-emblema]'); if (!b) return null; const s = document.querySelector('button[style*=\"bottom\"]'); const r = b.getBoundingClientRect(); const e = document.querySelector('[data-emblema-cristal]'); const er = e && e.getBoundingClientRect(); const hijos = [...b.children].map((x) => { const q = x.getBoundingClientRect(); return { t: x.textContent.slice(0, 24), top: q.top, bottom: q.bottom, left: q.left, right: q.right } }); const btn = [...document.querySelectorAll('button')].find((x) => /^Seguir$/.test(x.textContent.trim())); const br = btn && btn.getBoundingClientRect(); return JSON.stringify({ r: { top: r.top, bottom: r.bottom }, e: er && { top: er.top, bottom: er.bottom, left: er.left, right: er.right }, hijos, btn: br && { top: br.top }, alto: innerHeight, ancho: innerWidth }) })()"

async function casoApp(nombre, { lanza = false, aMano = false, ancho = 390, alto = 844, reducido = false, soloResumen = false } = {}) {
  console.log(`2. En la app · ${nombre}`)
  const app = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', sorpresas: true })
  const { a, ev } = app
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  try {
    await a.evaluar("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((x) => x.includes(p)); return import(e ?? p) }; true")
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual', days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
    if (ancho !== 390 || alto !== 844) await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
    if (reducido) await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await a.evaluar("(async () => { window.__estudioVisor = undefined; return true })()")
    const cerrar = async () => { await a.evaluar('window.__momentos.cerrar()'); await a.esp(500) }
    const tAhora = async () => Number(await ev("document.querySelector('[data-pelicula-de-emblema]')?.dataset.t ?? -1"))
    const foto = async (f) => { if (CAPTURAS) { await a.esp(500); await a.captura(`${DIR}/${f}.jpg`, 82) } }

    if (soloResumen) {
      // (V118b §5) La maravilla del resumen: al tocarla, la película ENTERA, como al ganarla (latidos y frase de suspense) y hasta el final.
      await abrirResumen(a, diaLlenoRoma(), { tipo: 'dia' })
      debe(await a.hasta("Boolean(document.querySelector('[data-bloque-maravilla]'))", { segundos: 30 }), 'resumen-maravilla', 'el resumen del día enseña el bloque «Maravilla del mundo»')
      await a.esp(1500)
      await ev("(() => { document.querySelector('[data-bloque-maravilla]').click(); return true })()")
      debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema=\"coliseo\"]'))", { segundos: 30 }), 'resumen-pelicula', 'al tocarla sale la película del Coliseo')
      await a.esp(1200)
      const t0 = await tAhora()
      debe(t0 >= 0 && t0 < MOMENTOS.estalla, 'resumen-entera', `empieza desde el principio, con la espera y los latidos: ${t0} s`)
      debe(await hay('[data-frase-de-suspense]'), 'resumen-con-frase', 'con su frase de suspense')
      debe(!(await ev("[...document.querySelectorAll('button')].some((b) => /^Seguir$/.test(b.textContent.trim()) && b.closest('[data-pelicula-de-emblema]'))")), 'resumen-cruz', 'dentro de «volver a ver» no hay [Seguir]: se cierra con la cruz (V93c)')
      // Sigue hasta el final: la historia, la luz, el emblema y los textos.
      debe(await a.hasta("Boolean(document.querySelector('[data-textos-del-emblema]'))", { segundos: 45 }), 'resumen-textos', 'llega hasta los textos del final')
      await a.esp(1800)
      await foto('resumen_coliseo_final')
      debe(await hay('[data-cerrar-repeticion]'), 'resumen-cierra', 'y se cierra con la cruz')
      await ev("(() => { document.querySelector('[data-cerrar-repeticion]').click(); return true })()")
      await a.esp(500)
      debe(!(await hay('[data-pelicula-de-emblema]')), 'resumen-cerrada', 'la cruz cierra la película')
      return
    }

    if (lanza) {
      // (V112f) Lanzarote ya tiene sus películas (las vigila pruebaV112f): Timanfaya abre la suya, no una de Roma. Pompeya sigue igual.
      await a.evaluar("window.__momentos.lanzar('emblema:timanfaya')")
      debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), 'lanzarote', 'Timanfaya sale con su película')
      debe(a.peticiones.some((u) => /peliculas\/lanzarote\/timanfaya\.js/.test(u)) && !a.peticiones.some((u) => /peliculas\/roma\//.test(u)), 'lanzarote-sin-pelicula', 'y es la de Lanzarote, no una de Roma')
      await cerrar()
      await a.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: 195, y: 420, button: 'left', clickCount: 1 })
      await a.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 195, y: 420, button: 'left', clickCount: 1 })
      await a.evaluar('window.__sonidosPedidos = []')
      await a.evaluar("window.__momentos.lanzar('emblema:pompeya')")
      debe(await a.hasta("Boolean(document.querySelector('[data-suspense]')) || document.body.innerText.length > 0", { segundos: 20 }), 'pompeya', 'Pompeya abre')
      await a.esp(1500)
      debe(!(await hay('[data-pelicula-de-emblema]')), 'pompeya-sin-pelicula', 'Pompeya sigue con su escena, no con una película de Roma')
      // (V112f) «y suena con el sonido de siempre» miraba una lista que llenaba la escena vieja de Timanfaya; ahora Pompeya (que el atajo de pruebas ni tiene) se comprueba en la parte pura: `sinSonidoDeEmblema` no la calla.
      await cerrar()
      return
    }

    // Al abrir la app no se ha pedido ninguna película (ni su sonido).
    debe(!app.a.peticiones.some((u) => /peliculas\/roma\//.test(u)), 'carga-bajo-demanda', 'al abrir la app no se ha pedido ninguna película')

    const lista = reducido ? ['fontana_de_trevi', 'coliseo'] : ancho === 390 && !aMano ? IDS : ['coliseo', 'foro_romano', 'fontana_de_trevi', 'ojo_cerradura']
    for (const id of lista) {
      const p = `${nombre}_${id}`
      await a.evaluar(id === 'coliseo' ? "window.__momentos.lanzar('coliseo')" : `window.__momentos.lanzar('emblema:${id}')`)
      debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), `abre-${p}`, 'sale su película')
      if (id === lista[0]) debe(a.peticiones.some((u) => new RegExp(`peliculas/roma/${ARCHIVO(id)}\\.js`).test(u)) && a.peticiones.filter((u) => /peliculas\/roma\/[a-z-]+\.js/.test(u)).length === 1, `bajo-demanda-${id}`, 'se baja SOLO la suya')
      if (reducido) {
        // Una sola imagen fija, el emblema y los textos con [Seguir]; sin sonido ni «Saltar».
        debe(await a.hasta("Boolean(document.querySelector('[data-textos-del-emblema]'))", { segundos: 20 }), `reducido-textos-${p}`, 'salen los textos enseguida')
        await a.esp(600)
        debe((await tAhora()) === -1 || Number.isNaN(await tAhora()), `reducido-quieto-${p}`, 'no hay bucle de imágenes (data-t sin contar)')
        debe(await ev("[...document.querySelectorAll('button')].some((b) => /^Seguir$/.test(b.textContent.trim()))"), `reducido-seguir-${p}`, '[Seguir]')
        debe(!(await ev("[...document.querySelectorAll('button')].some((b) => /^Saltar$/.test(b.textContent.trim()))")), `reducido-sin-saltar-${p}`, 'sin [Saltar] (no hay película que saltar)')
        debe(await hay(`[data-emblema-cristal="${id}"]`), `reducido-emblema-${p}`, 'el emblema de cristal en su sitio')
        await foto(`${nombre}_${id}_final`)
        await cerrar()
        continue
      }
      // La primera vez: la espera de la película con la frase de suspense del servidor encima, centrada arriba.
      await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= 1.8', { segundos: 40 })
      const f = JSON.parse(await ev(`JSON.stringify((() => { const e = document.querySelector('[data-frase-de-suspense]'); if (!e) return null; const r = e.getBoundingClientRect(); return { op: Number(getComputedStyle(e).opacity), top: r.top, cx: (r.left + r.right) / 2, alto: innerHeight, ancho: innerWidth, texto: e.textContent } })())`))
      debe(f && f.op > 0.5 && f.top < f.alto * 0.3 && Math.abs(f.cx - f.ancho / 2) < 4 && f.texto.length > 3, `frase-${p}`, JSON.stringify(f))
      debe(!(await ev("document.body.innerText.includes('Aquí hay algo') && !document.querySelector('[data-frase-de-suspense]')")), `sin-doble-espera-${p}`, 'no hay una segunda espera de la app')
      debe(!(await hay('[data-suspense]')), `sin-aros-${p}`, 'ni aros que laten de la app')
      await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= 5.4', { segundos: 20 })
      debe(Number(await ev("document.querySelector('[data-frase-de-suspense]')?.style.opacity ?? 0")) < 0.05, `frase-se-va-${p}`, 'la frase se ha ido antes de que estalle')
      if (['coliseo', 'ojo_cerradura'].includes(id) || id === lista[0]) {
        // [Saltar]: va a «nace la luz» y la imagen nunca vuelve atrás.
        const antes = await tAhora()
        await ev("(() => { document.querySelector('[data-saltar]').closest('button').click(); return true })()")
        // La imagen llega a «nace la luz» enseguida (la primera vez, en un Chrome frío, puede tardar un poco en pintar) y desde ahí nunca baja.
        const llego = await a.hasta(`Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) >= ${MOMENTOS.naceLuz - 0.2}`, { segundos: 4 })
        const muestras = []
        for (let i = 0; i < 14; i++) {
          muestras.push(await tAhora())
          await a.esp(110)
        }
        debe(antes < MOMENTOS.naceLuz - 5 && llego && muestras[0] < MOMENTOS.naceLuz + 2.5 && muestras.every((x, i) => i === 0 || x >= muestras[i - 1]), `saltar-${p}`, `antes ${antes} → ${muestras[0]} … ${muestras.at(-1)} (sin volver atrás)`)
      } else {
        await ev("(() => { document.querySelector('[data-pelicula-de-emblema]').click(); return true })()")
        await a.esp(300)
      }
      debe(await a.hasta("Boolean(document.querySelector('[data-textos-del-emblema]'))", { segundos: 25 }), `textos-${p}`, 'salen los textos del final')
      await a.esp(2200)
      const g = JSON.parse(await ev(PIE))
      const hijosDentro = g.hijos.every((h) => h.top >= 0 && h.bottom <= g.alto && h.left >= 0 && h.right <= g.ancho)
      debe(g.hijos.length >= 3 && hijosDentro && g.r.bottom <= g.btn.top - 2, `caben-${p}`, `textos ${Math.round(g.r.top)}–${Math.round(g.r.bottom)} · botón ${Math.round(g.btn.top)} · pantalla ${g.ancho}×${g.alto}`)
      debe(g.e && g.e.bottom <= g.r.top + 2 && g.e.top >= 0, `emblema-sobre-textos-${p}`, `emblema ${Math.round(g.e?.top)}–${Math.round(g.e?.bottom)} y textos desde ${Math.round(g.r.top)}`)
      const orden = g.hijos.map((h) => h.t).join(' | ')
      debe(/DESCUBIERTO|descubierto/i.test(g.hijos[0].t) && g.hijos.every((h, i) => i === 0 || h.top >= g.hijos[i - 1].top), `orden-${p}`, orden)
      if (['coliseo', 'fontana_de_trevi', 'ojo_cerradura'].includes(id)) await foto(`${nombre}_${id}_final`)
      if (id === 'fontana_de_trevi' || id === 'coliseo') {
        const sonidos = await ev('window.__sonidosPedidos ?? []')
        debe(!sonidos.includes('emblema') && !sonidos.includes('escena'), `sin-sonido-del-estudio-${p}`, JSON.stringify(sonidos))
      }
      await cerrar()
    }

    if (!reducido) {
      // Al volver a verla: empieza en «estalla», sin la frase ni los latidos.
      for (const id of ['panteon', 'coliseo']) {
        await a.evaluar(`window.__momentos.repetir('${id}')`)
        debe(await a.hasta("Boolean(document.querySelector('[data-pelicula-de-emblema]'))", { segundos: 40 }), `repetir-abre-${id}`, 'sale la película')
        await a.hasta('Number(document.querySelector("[data-pelicula-de-emblema]")?.dataset.t) > 0', { segundos: 30 })
        const t0 = await tAhora()
        debe(t0 >= MOMENTOS.estalla && t0 < MOMENTOS.estalla + 3 && !(await hay('[data-frase-de-suspense]')), `repetir-desde-estalla-${id}`, `empieza en ${t0} s y sin frase de suspense`)
        await cerrar()
      }
      // Los emblemas de cristal en otros sitios de la app.
      debe(await hay('#emblemas-cristal-css-roma') && (await ev("document.querySelectorAll('#emblemas-cristal-css-roma').length")) === 1, 'css-una-vez', 'el CSS de los emblemas se añadió una sola vez')
    }
  } finally {
    a.cerrar()
  }
}

async function main() {
  if (QUE === 'todo' || QUE === 'pura') await partePura()
  if (QUE === 'todo' || QUE === 'app') {
    const casos = {
      ruta: ['roma_ruta', {}],
      mano: ['roma_mano', { aMano: true }],
      chico: ['roma_iphone_se', { ancho: 375, alto: 667 }],
      reducido: ['roma_reducido', { reducido: true }],
      resumen: ['roma_resumen', { soloResumen: true }],
      lanza: ['lanza_y_pompeya', { lanza: true }],
    }
    for (const [k, [nombre, o]] of Object.entries(casos)) if (CASO === 'todos' || CASO === k) await casoApp(nombre, o)
  }
  console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
  for (const f of fallos) console.log(' ·', f.regla, '—', String(f.texto).slice(0, 200))
  process.exit(fallos.length ? 1 : 0)
}
await main()
