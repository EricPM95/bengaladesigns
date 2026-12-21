// V106d «Avisos de no cuadra iguales, la cartera, el Deshacer a 4 s y la tabla de la IA». Roma y Lanzarote (ruta nuestra y «la hago yo»: los avisos y la cartera salen igual).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV106d.mjs [pura|roma|lanza]      (sin argumento: todo)
//   CAPTURAS=1 deja las capturas a 390 px en docs/dias/V106d_capturas/. Sin Supabase real. Un solo Chrome cada vez.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { abrir } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V106d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const require = createRequire(import.meta.url)
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

async function partePura() {
  console.log('1. Código y cuentas (sin navegador)')
  const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-v106d-'))
  const salida = path.join(carpeta, 'revisar.cjs')
  await build({ entryPoints: ['src/lib/revisarLasHoras.ts'], outfile: salida, bundle: true, platform: 'node', format: 'cjs', logLevel: 'silent', define: { 'import.meta.env': '{"DEV":false,"VITE_SUPABASE_URL":"http://localhost:1","VITE_SUPABASE_ANON_KEY":"x"}' } })
  const V = require(salida)
  // 1 · La hora rara
  const tren = V.horaRaraDeUnaReserva({ kind: 'tren', time: '19:30', returnTime: '18:15' })
  debe(tren && tren.titulo === 'Llegas antes de salir' && tren.detalle === 'Sale a las 19:30 y llega a las 18:15', 'hora-rara', JSON.stringify(tren))
  debe(V.horaRaraDeUnaReserva({ kind: 'tren', time: '22:00', returnTime: '06:00' }) === null, 'tren-de-noche', 'un tren de noche (22:00 → 06:00) no avisa')
  debe(V.horaRaraDeUnaReserva({ kind: 'tren', time: '08:00', returnTime: '10:15' }) === null && V.horaRaraDeUnaReserva({ kind: 'tren', time: '08:00', returnTime: null }) === null, 'hora-normal', 'sin llegada o con llegada normal, nada')
  const otra = V.horaRaraDeUnaReserva({ kind: 'otra', time: '18:00', returnTime: '17:00' })
  debe(otra && /Acaba antes de empezar/.test(otra.titulo), 'otra', JSON.stringify(otra))
  const rev = V.revisionDeHoraRara({ kind: 'tren', dateIso: '2026-10-20', time: '19:30', returnTime: '18:15' }, 'tu tren a Florencia', 'Revisar el tren')
  debe(rev && rev.caso === 'hora' && rev.resumen.titulo === 'Tu tren a Florencia' && /19:30 → 18:15/.test(rev.resumen.cuando) && rev.cosas.length === 1, 'revision-hora', JSON.stringify(rev))
  // C · varias cosas en una sola hoja
  const dos = V.juntarRevisiones([{ caso: 'parada', texto: 'A.', otro: { tipo: 'hora', etiqueta: 'x' }, esta: 'y', cosas: [{ titulo: 'a', detalle: 'b' }] }, rev, null])
  debe(dos && V.cosasDe(dos).length === 2 && dos.caso === 'parada', 'juntar', 'dos avisos a la vez = una sola hoja con las dos cosas (Design C)')
  debe(V.juntarRevisiones([null, undefined]) === null && V.juntarRevisiones([rev]) === rev, 'juntar-vacio', 'sin avisos, nada; con uno, el mismo')
  debe(V.cosasDe({ caso: 'vuelo', texto: 'Frase.', otro: { tipo: 'hora', etiqueta: 'x' }, esta: 'y' })[0].detalle === 'Frase.', 'cosas-por-defecto', 'una revisión sin «cosas» enseña su frase')

  // 3 · Deshacer a 4 s
  const ab = leer('src/components/ui/AvisoSobreLaBarra.tsx')
  debe(/PLAZO_DESHACER_MS = 4000/.test(ab), 'plazo-4s', 'una sola constante: 4 s')
  const undo = leer('src/components/route/freeDay/UndoToast.tsx')
  debe(/const TOAST_MS = PLAZO_DESHACER_MS/.test(undo) && /linea=\{\{ total: plazoTotal/.test(undo), 'undo-toast-4s', 'UndoToast usa los 4 s y su línea dorada cuenta el mismo plazo')
  debe(/PLAZO_DESHACER_MS/.test(leer('src/components/route/hoy/v2/AvisoDeAbajo.tsx')) && /PLAZO_DESHACER_MS/.test(leer('src/components/logros/mapa/AvisoDelMapa.tsx')) && /MS_DEL_AVISO = 4000/.test(leer('src/components/logros/visto/VistoFlujo.tsx')), 'otras-barras', 'los avisos de HOY, del mapa y «Has visto» con [Deshacer] también a 4 s')
  debe(!/deshacer: true/.test(leer('src/lib/eliminarViaje.ts').replace(/\/\/.*$/gm, '')), 'viaje-eliminado-sin-deshacer', '(V112a §6) «Viaje eliminado» ya no lleva [Deshacer]: la hoja «¿Eliminar tu viaje?» ya era la confirmación')

  // 2 · La cartera
  const pv = leer('src/components/route/presupuesto/PrecioVuela.tsx')
  debe(!/!reducirMovimiento\) void sonar/.test(pv) && (pv.match(/sonar\('dinero'\)/g) ?? []).length === 1, 'un-sonido', 'UN solo sonar(dinero), al salir el número')
  const part = leer('src/lib/sonidos/partituras.ts')
  const bloque = /case 'dinero':[\s\S]*?case 'vuelo':/.exec(part)?.[0] ?? ''
  debe(bloque && !/archivo\('vuelo'/.test(bloque), 'sin-sonido-de-vuelo', 'el sonido del dinero ya no es el del vuelo')
  const lib = sinComentarios(leer('src/lib/precioVuela.ts'))
  debe(!/function pastilla\(/.test(lib) && /data-cartera-importe/.test(lib), 'sin-pastilla', 'ya no vuela una pastilla')
  debe(/AnimacionesSueltas/.test(leer('src/lib/sonidos/estudio.ts')) || /El importe sale de la cartera/.test(leer('src/lib/sonidos/estudio.ts')), 'estudio', 'la tarjeta del estudio se llama «El importe sale de la cartera»')

  // 1 · Un solo aspecto
  const hoja = leer('src/components/route/reservas/HojaRevisaLasHoras.tsx')
  debe(/LO QUE NO CUADRA/.test(hoja) && /data-revisa-reserva/.test(hoja) && /Puedes guardarlo igualmente/.test(hoja) && /cosas no cuadran/.test(hoja), 'hoja-b-c', 'la hoja lleva la reserva en oscuro, «Lo que no cuadra» y los subtítulos de Design')
  debe(/FilaQueNoCuadra/.test(leer('src/components/route/reservas/HojaDelVuelo.tsx')) && /HojaRevisaLasHoras/.test(leer('src/components/route/reservas/AvisoSolape.tsx')) && /HojaRevisaLasHoras/.test(leer('src/components/route/reservas/ReservaDelCoche.tsx')), 'mismas-piezas', 'las escalas del vuelo, el aviso de RESERVAS y el coche usan la misma pieza')
  debe(fs.readdirSync('supabase/migrations').every((f) => !/V106d/i.test(f)), 'sin-migracion', 'no hace falta ninguna migración')
  debe(!/supabase\.from|\.rpc\(/.test(sinComentarios(leer('src/lib/revisarLasHoras.ts'))), 'sin-supabase', 'sin consultas nuevas a Supabase')
  const textos = [hoja, leer('src/lib/revisarLasHoras.ts')].map(sinComentarios).join('\n')
  debe(!/sello/i.test(textos), 'sin-sello', 'sin «sello»')
}

async function parteDestino(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '_a_mano' : ''}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, clicSel, montar } = x
  const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const t = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const foto = async (nombre, espera = 700) => {
    if (!CAPTURAS) return
    if (espera > 0) await a.esp(espera)
    await a.captura(`${DIR}/${NOM}_${nombre}.png`)
  }
  try {
    await montar({})
    if (aMano) await ev(`(${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } })), true)`)
    // — Los avisos de «no cuadra», con el mismo aspecto —
    for (const [caso, titulo, cuantas] of [['b', 'Coincide con Trastevere', 1], ['c', 'Llegas antes de salir', 3], ['hora', 'Llegas antes de salir', 1]]) {
      await ev(`(window.__avisosNoCuadra.abrir('${caso}'), true)`)
      await a.esp(900)
      const h = await ev("(() => { const e = document.querySelector('[data-hoja-revisa-las-horas]'); return e ? { caso: e.getAttribute('data-hoja-revisa-las-horas'), texto: e.innerText.replace(/\\s+/g, ' '), filas: e.querySelectorAll('[data-revisa-cosa]').length, reserva: Boolean(e.querySelector('[data-revisa-reserva]')), otro: Boolean(e.querySelector('[data-revisa-otro]')), esta: Boolean(e.querySelector('[data-revisa-esta]')), enlace: Boolean(e.querySelector('[data-enlace-hoja=\"guardarla-igualmente\"]')), ancho: e.getBoundingClientRect().width } : null })()")
      debe(h && h.filas === cuantas && h.reserva && h.enlace && h.texto.includes(titulo) && h.texto.includes('Revisa las horas') && h.texto.includes('LO QUE NO CUADRA'), `${NOM}·aviso-${caso}`, JSON.stringify(h))
      if (caso === 'c') debe(/3 cosas no cuadran · puedes guardarlo igualmente/.test(h.texto) && /Sale a las 19:30 y llega a las 18:15/.test(h.texto), `${NOM}·c-textos`, h.texto)
      if (caso === 'b') debe(h.otro && h.esta && /Ver el día/.test(h.texto) && /Revisar el tren/.test(h.texto), `${NOM}·b-botones`, h.texto)
      if (caso === 'hora') debe(!h.otro && h.esta, `${NOM}·hora-un-boton`, 'sin «lo otro» a lo que ir: un solo botón de revisar')
      await foto(`aviso_${caso}`)
      await ev('(window.__avisosNoCuadra.cerrar(), true)')
      await a.esp(300)
    }
    await ev("(window.__avisosNoCuadra.abrir('guardada'), true)")
    await a.esp(900)
    const g = await ev("(() => { const e = document.querySelector('[data-hoja-revisa-las-horas]'); return e ? { enlace: Boolean(e.querySelector('[data-enlace-hoja=\"guardarla-igualmente\"]')), botones: e.querySelectorAll('[data-revisa-esta], [data-revisa-otro]').length } : null })()")
    debe(g && !g.enlace && g.botones === 1, `${NOM}·aviso-de-reservas`, 'el aviso de algo ya guardado: un solo botón, sin «Guardarla igualmente»')
    await foto('aviso_reservas')
    await ev('(window.__avisosNoCuadra.cerrar(), true)')

    // — La cartera: sale el importe de la cartera, siempre la diferencia —
    await ev(`(${R}.getState().setMode('days'), true)`)
    await a.esp(1500)
    const leerNumero = () => ev("(() => { const e = document.querySelector('[data-precio-vuela]'); if (!e) return null; const r = e.getBoundingClientRect(); const c = [...document.querySelectorAll('[data-cartera]')].map((w) => w.getBoundingClientRect()).find((b) => b.width > 0); return { texto: e.textContent, tipo: e.getAttribute('data-cartera-importe'), color: getComputedStyle(e).color, cerca: c ? Math.abs((r.left + r.width / 2) - (c.left + c.width / 2)) < 40 : null } })()")
    const poner = (importe) => ev(`(${R}.getState().setLegPrecio('arrival', ${importe == null ? 'null' : `{ amount: ${importe}, currency: 'EUR' }`}), true)`)
    await poner(100)
    await a.esp(250)
    const n1 = await leerNumero()
    debe(n1 && n1.texto === '+100 €' && n1.tipo === 'suma' && n1.color === 'rgb(47, 125, 79)' && n1.cerca, `${NOM}·cartera-mas-100`, JSON.stringify(n1))
    await foto('cartera_mas_100', 0)
    await a.esp(1500)
    await poner(150)
    await a.esp(450)
    const n2 = await leerNumero()
    debe(n2 && n2.texto === '+50 €' && n2.tipo === 'suma', `${NOM}·cartera-mas-50`, JSON.stringify(n2))
    await a.esp(1500)
    await poner(100)
    await a.esp(450)
    const n3 = await leerNumero()
    debe(n3 && n3.texto === '−50 €' && n3.tipo === 'resta' && n3.color === 'rgb(192, 57, 43)', `${NOM}·cartera-menos-50`, JSON.stringify(n3))
    await foto('cartera_menos_50', 0)
    await a.esp(1500)
    await poner(null)
    await a.esp(450)
    const n4 = await leerNumero()
    debe(n4 && n4.texto === '−100 €' && n4.tipo === 'resta', `${NOM}·cartera-quitar`, JSON.stringify(n4))
    await a.esp(1800)
    debe(!(await hay('[data-precio-vuela]')), `${NOM}·numero-desaparece`, 'el número se desvanece y se quita')
    await ev(`(${R}.getState().setLegPrecio('arrival', { amount: 7, currency: 'MXN' }), true)`)
    await a.esp(450)
    const n5 = await leerNumero()
    debe(n5 && /^\+7\s?\S+$/.test(n5.texto) && !n5.texto.includes('€'), `${NOM}·otra-moneda`, JSON.stringify(n5))
    await a.esp(1800)
    await ev(`(${R}.getState().setLegPrecio('arrival', null), true)`)
    await a.esp(2000)

    // — Deshacer: 4 s —
    await ev("(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: { message: 'Prueba añadida · Deshacer', previous: JSON.parse(JSON.stringify(window.__base ? JSON.parse(window.__base) : null)), id: Date.now() } }); return true })()")
    await a.esp(700)
    debe(await hay('[data-aviso-abajo], [data-aviso-sobre-la-barra]') || (await ev("[...document.querySelectorAll('button')].some((b) => /Deshacer/.test(b.textContent))")), `${NOM}·deshacer-sale`, 'sale la barra con [Deshacer]')
    await a.esp(2400)
    const aun = await ev("[...document.querySelectorAll('button')].some((b) => /^Deshacer$/.test(b.textContent.trim()))")
    debe(aun, `${NOM}·deshacer-sigue-a-los-3s`, 'a los ~3,1 s sigue')
    await a.esp(1700)
    const sigue = await ev("[...document.querySelectorAll('button')].some((b) => /^Deshacer$/.test(b.textContent.trim()))")
    debe(!sigue, `${NOM}·deshacer-se-va-a-los-4s`, 'a los ~4,8 s ya se ha ido (antes, 6 s)')
  } finally {
    await a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'roma') {
  await parteDestino(false, false)
  await parteDestino(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteDestino(true, false)
  await parteDestino(true, true)
}
console.log(fallos.length === 0 ? `\nTODO BIEN: ${n} comprobaciones, 0 fallos` : `\n${fallos.length} FALLOS de ${n}`)
for (const f of fallos) console.log(' ✗', f.regla, f.texto)
process.exit(fallos.length === 0 ? 0 : 1)
