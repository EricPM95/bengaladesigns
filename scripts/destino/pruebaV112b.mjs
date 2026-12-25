// V112b «Decisiones de Eric sobre la V111 y el pase; fotos con más calidad».
//   1. Código: letra única (títulos de hoja en Instrument Serif), X pequeñas en azul noche, «Por reservar» sin billete, 4 lunas y «+N» (V113d), «Ver cómo» con 5 tarjetas,
//      «Tu país nº 2: Francia», 14 emblemas, textos del libro del pase (lluvia, sin «Atracciones»), cámara a máxima resolución y copia buena de ~2.500 px.
//   2. Navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin pase y con pase): el título de «¿Cuántos sois?» y de «Guarda un recuerdo» en serif, la página 4 y la 6 del libro,
//      «Ver cómo» con sus 5 tarjetas y la medalla del destino.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV112b.mjs [codigo|roma|lanza]     CAPTURAS=1 deja las capturas en docs/dias/V112b_capturas/
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V112b_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')

async function parteCodigo() {
  console.log('1. Código')
  const th = leer('src/components/ui/tituloDeHoja.ts')
  const css = leer('src/index.css')
  const clase = css.slice(css.indexOf('.titulo-de-hoja {'), css.indexOf('}', css.indexOf('.titulo-de-hoja {')))
  debe(/Instrument Serif/.test(sinComentarios(th)) && !/Geist/.test(sinComentarios(th)), 'letra-pieza', '`tituloDeHoja` da Instrument Serif (la letra de Design)')
  debe(/Instrument Serif/.test(clase) && /font-weight:\s*400/.test(clase), 'letra-clase', '`.titulo-de-hoja` es Instrument Serif 400')
  // Ningún título de hoja marcado se queda en Geist.
  const malos = []
  const recorre = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const f = path.join(d, e.name)
      if (e.isDirectory()) recorre(f)
      else if (/\.tsx$/.test(e.name)) {
        for (const l of leer(f).split('\n')) if (/data-titulo-de-hoja/.test(l) && /Geist/.test(l) && !/tituloDeHoja|titulo-de-hoja/.test(l)) malos.push(`${f}: ${l.trim().slice(0, 80)}`)
      }
    }
  }
  recorre('src')
  debe(malos.length === 0, 'titulos-marcados', `todo título marcado usa la pieza (${malos.slice(0, 2).join(' | ')})`)
  // X pequeñas en azul noche.
  const cruz = sinComentarios(leer('src/components/route/hoy/v2/AvisosHoy.tsx'))
  debe(/oscuro \? 'rgba\(251,243,226,\.7\)' : 'var\(--azul-noche\)'/.test(cruz), 'x-aviso', 'la X de un aviso claro es azul noche (sobre fondo oscuro se queda clara)')
  debe(/var\(--azul-noche\)/.test(leer('src/components/pase/FranjaDelPase.tsx')), 'x-franja', 'la X de la franja del pase es azul noche')
  debe(/azul-noche/.test(leer('src/components/route/ContextBanner.tsx')) && /azul-noche/.test(leer('src/components/route/MissingAccommodationBanner.tsx')), 'x-banners', 'las X de los avisos de RUTA, azul noche')
  // «Por reservar» no es un billete.
  const ent = sinComentarios(leer('src/components/route/reservas/TarjetasEntradas.tsx'))
  const porReservar = ent.slice(ent.indexOf('export function TarjetaPorReservar'))
  debe(!/BilleteMarmol|TalonDelBillete/.test(porReservar), 'por-reservar', '«Por reservar» no usa el billete (el billete es solo para lo reservado)')
  // Lunas.
  const pleg = leer('src/components/route/reservas/ReservaPlegable.tsx')
  debe(/Math\.min\(noches, 4\)/.test(pleg) && /data-lunas-mas/.test(pleg) && /noches - 4/.test(pleg), 'lunas', 'más de 4 noches: 4 lunas y «+N» (V113d)')
  // Ver cómo.
  const v = leer('src/components/pase/VentanaDelPase.tsx')
  debe((v.match(/<Ventaja /g) ?? []).length === 5 && /Gana todas tus gemas/.test(v), 'ver-como-5', '«Ver cómo» página 3: 5 tarjetas con «Gana todas tus gemas»')
  // 14 emblemas.
  const roma = JSON.parse(leer('data/logros/roma.json')).emblemas.length
  debe(roma === 14, 'emblemas-14', `Roma tiene ${roma} emblemas ocultos en los datos (12 de sitios + madrugador y nocturno)`)
  const viejos = []
  for (const f of ['src/components/pase/lista/disenoLista.ts', ...fs.readdirSync('src/dev/escaparates/datos').filter((x) => /^hoja_/.test(x)).map((x) => 'src/dev/escaparates/datos/' + x)]) if (/\b12 (emblemas )?secretos/.test(leer(f))) viejos.push(f)
  debe(viejos.length === 0, 'sin-12', `ningún «12 secretos» escrito a mano (${viejos.join(', ')})`)
  // País nº 2.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v112b-'))
  const salida = path.join(dir, 'm.mjs')
  const r = await build({ stdin: { contents: "export { tituloDeFila } from './src/lib/coleccionCrece.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error' })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const M = await import(pathToFileURL(salida).href)
  debe(M.tituloDeFila({ id: 'paises', antes: 1, despues: 2, nombre_nuevo: 'Francia' }, false) === 'Tu país nº 2: Francia', 'pais-2', 'segundo país sin medalla nueva: «Tu país nº 2: Francia»')
  debe(M.tituloDeFila({ id: 'paises', antes: 3, despues: 4, nombre_nuevo: null }, false) === 'Países: 4', 'pais-sin-nombre', 'sin saber cuál, «Países: 4»')
  debe(M.tituloDeFila({ id: 'capitales', antes: 1, despues: 2, nombre_nuevo: 'Roma' }, false) === 'Capitales: 2', 'capitales', 'las capitales siguen igual')
  // Libro del pase.
  const gen = leer('src/components/pase/libro/paginasDelLibro.ts')
  debe(/"linea": "Si llueve, te propone un plan para el día\."/.test(gen) && !/Sitios cerca que sí van bien/.test(gen), 'lluvia', 'página 4: «Si llueve, te propone un plan para el día»')
  debe(!/"titulo": "Atracciones"/.test(gen), 'sin-atracciones', 'página 6: sin «Atracciones» en «Cerca de ti»')
  const ej = leer('src/components/pase/libro/ejemplosDelDestino.ts')
  const sitios = new Set()
  const caminaH = (o) => {
    if (Array.isArray(o)) return o.forEach(caminaH)
    if (o && typeof o === 'object') {
      if (typeof o.historia === 'string' && o.historia.length > 40) sitios.add(o.nombre ?? o.name ?? o.id)
      Object.values(o).forEach(caminaH)
    }
  }
  for (const f of fs.readdirSync('data/pipeline_v2/detalle/lanzarote')) caminaH(JSON.parse(leer(`data/pipeline_v2/detalle/lanzarote/${f}`)))
  debe(sitios.has('Cueva de los Verdes'), 'historia-lanza', 'el sitio del ejemplo de historia de Lanzarote (Cueva de los Verdes) tiene historia en los datos')
  debe(new RegExp(`La historia de los ${sitios.size} sitios que la tienen`).test(ej), 'historia-lanza-n', `«La historia de los ${sitios.size} sitios…» sale de los datos`)
  // Pruebas viejas del pase borradas.
  debe(!fs.existsSync('scripts/destino/pruebaTanda10N11_c.mjs') && !fs.existsSync('scripts/destino/pruebaTanda10N12_b.mjs'), 'pruebas-viejas', 'las pruebas de la lista vieja del pase están borradas')
  // Fotos.
  const cam = leer('src/components/logros/visto/CamaraApp.tsx')
  debe(/width: \{ ideal: 4096 \}/.test(cam) && /height: \{ ideal: 3072 \}/.test(cam), 'camara-resolucion', 'la cámara pide la máxima resolución (ideal 4096 x 3072)')
  const fv = sinComentarios(leer('src/lib/fotosViaje.ts'))
  debe(/LADO_MAXIMO_PX = 3500/.test(fv) && /OBJETIVO_BYTES = 2600 \* 1024/.test(fv) && /LADO_MINIATURA_PX = 400/.test(fv), 'copia-buena', '(V115b) la copia buena es de 3.500 px (~2 MB) y la ligera de 400 px se queda')
  // Cómo se comprueba una foto: sin tocar.
  debe(!/V112b/.test(leer('server/logros/fotos.js')), 'comprobacion-intacta', 'la comprobación de la foto (ubicación y fecha) no se ha tocado')
  // Sin consultas nuevas.
  const tocados = ['src/components/pase/VentanaDelPase.tsx', 'src/lib/coleccionCrece.ts', 'src/components/route/reservas/ReservaPlegable.tsx'].map((f) => sinComentarios(leer(f))).join('')
  debe(!/supabase|fetch\(/.test(tocados), 'sin-consultas', 'ninguna consulta nueva a Supabase')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis'
const INICIO = '2027-06-08'

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const cap = async (nombre) => { if (CAPTURAS) await a.captura(`${DIR}/${nombre}.jpg`) }
  const P = `(await import('/src/lib/pago.ts'))`
  const clic = async (sel) => { await ev(`(() => { document.querySelector('${sel}')?.click(); return true })()`); await a.esp(450) }
  try {
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('2027-06-05'); const b = JSON.parse(window.__base); const k = b.days.filter((d) => !d.isReturnLeg).length; const fin = new Date(Date.UTC(2027, 5, 8 + k - 1)).toISOString().slice(0, 10); b.answers = { ...b.answers, dateRange: { start: '${INICIO}', end: fin } }; ${aMano ? "b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' }));" : ''} window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    for (const conPase of [false, true]) {
      const E = `${NOM}-${conPase ? 'con' : 'sin'}-pase`
      await ev(`(async () => { window.__pruebaDelPase = { cobro: true, conPase: ${conPase}, puede: ${conPase}, pruebaGastada: true, sabido: true }; ${P}.abrirPase(); return true })()`)
      const ok = await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 40 })
      debe(ok, `${E}-libro`, 'el pase abre el libro')
      await a.esp(700)
      // Página 4 (HOY · 2 de 3) y 6 (Cerca de ti).
      for (let p = 0; p < 4; p++) await clic('[data-libro-siguiente]')
      let t = await ev(`(() => { const l = document.querySelector('[data-libro-del-pase]'); const pg = l.querySelectorAll('[data-libro-pagina]')[4]; return pg ? pg.innerText : '' })()`)
      debe(/Si llueve, te propone un plan para el día/.test(t) && !/Sitios cerca que sí van bien/.test(t), `${E}-p4`, `página 4: la lluvia dice la verdad (${t.replace(/\s+/g, ' ').slice(0, 90)})`)
      if (!conPase) await cap(`${NOM}_libro_p4_lluvia`)
      await clic('[data-libro-siguiente]'); await clic('[data-libro-siguiente]')
      t = await ev(`(() => { const l = document.querySelector('[data-libro-del-pase]'); const pg = l.querySelectorAll('[data-libro-pagina]')[6]; return pg ? pg.innerText : '' })()`)
      debe(/Cerca de ti/.test(t) && !/Atracciones/.test(t) && /Restaurantes/.test(t), `${E}-p6`, 'página «Cerca de ti»: sin «Atracciones»')
      if (!conPase) await cap(`${NOM}_libro_p6_cerca`)
      await ev(`(() => { document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar]')?.click(); return true })()`)
      await a.esp(500)
    }
    // Una hoja de abajo: «¿Cuántos sois?» con su título en serif.
    await ev(`(async () => { window.__pruebaDelPase = { cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true }; ${P}.abrirPase(); return true })()`)
    await a.hasta(`Boolean(document.querySelector('[data-libro-del-pase]'))`, { segundos: 40 })
    await a.esp(600)
    await clic('[data-elegir-pase]')
    const fuente = await ev(`(() => { const t = document.querySelector('[data-hoja-cuantos-sois] [data-titulo-de-hoja]'); return t ? getComputedStyle(t).fontFamily + '|' + getComputedStyle(t).fontWeight + '|' + t.textContent : null })()`)
    debe(fuente && /Instrument Serif/.test(fuente) && /\|400\|/.test(fuente), `${NOM}-titulo-serif`, `el título de «¿Cuántos sois?» va en Instrument Serif (${fuente})`)
    await cap(`${NOM}_hoja_cuantos_sois_serif`)
    await ev(`(() => { document.querySelector('[data-hoja-cuantos-sois] [data-cruz-de-hoja]')?.click(); document.querySelector('[data-libro-del-pase] [data-pelicula-cerrar]')?.click(); return true })()`)
    await a.esp(500)

    // «Ver cómo»: cinco tarjetas.
    await ev(`(async () => { const d = { ciudad: '${DEST}', destino: '${DEST.toLowerCase()}', enCoche: ${lanza}, sin: [{ numero: 1, lat: 41.89, lng: 12.49, hora: null }, { numero: 2, lat: 41.90, lng: 12.47, hora: '09:15' }, { numero: 3, lat: 41.90, lng: 12.45, hora: null }], con: [{ numero: 1, lat: 41.89, lng: 12.49, hora: null }, { numero: 3, lat: 41.90, lng: 12.45, hora: null }, { numero: 2, lat: 41.90, lng: 12.47, hora: '09:15' }], vueltas: [], km: 5.2, duracionMin: 190, gananciaMin: 14, gananciaKm: 1.1, hotel: null, sitio: 'el Coliseo' }; (await import('/src/store/useVentanaDelPase.ts')).useVentanaDelPase.getState().abrir(d); return true })()`)
    const okv = await a.hasta(`Boolean(document.querySelector('[data-ventana-del-pase]'))`, { segundos: 20 })
    debe(okv, `${NOM}-ver-como`, '«Ver cómo» se abre')
    await clic('[data-punto-de-pagina="3"]')
    await a.esp(500)
    const vt = await ev(`(() => { const w = document.querySelector('[data-ventana-del-pase]'); return w ? w.innerText : '' })()`)
    debe(/Y no solo hoy/.test(vt) && /Gana todas tus gemas/.test(vt) && /Y la medalla/.test(vt) && /Se adapta a tus vuelos/.test(vt) && /Empieza donde duermes/.test(vt) && /Reorganiza tu día/.test(vt) && /Escucha la historia/.test(vt), `${NOM}-ver-como-5`, '«Ver cómo» V3 con las 5 tarjetas y «Gana todas tus gemas»')
    debe(!/sello/i.test(vt), `${NOM}-ver-como-medalla`, 'ni «sello» ni nombres de proveedores')
    await cap(`${NOM}_ver_como_v3`)
    await ev(`(() => { document.querySelector('[data-ventana-del-pase] [data-ahora-no]')?.click(); return true })()`)
    await a.esp(400)
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') await parteCodigo()
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
console.log(`\n${n - fallos.length}/${n} ok, ${fallos.length} fallos`)
if (fallos.length) {
  console.log(fallos.map((f) => ` - ${f.regla}: ${f.texto}`).join('\n'))
  process.exit(1)
}
process.exit(0)
