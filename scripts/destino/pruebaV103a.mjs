// V103a: «Mis logros» cuenta todo (de 5 a 8 cifras), las respuestas de la noche («A mi aire», el logo de la bienvenida, sin aviso de las personas y el coche, «En coche», Geist) y las dos fotos de Eric
// en EXPLORAR de Lanzarote. Sin Supabase real.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103a.mjs
//   PARTES=datos,app   CAPTURAS=1 deja las capturas en docs/dias/V103a_capturas/.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import sharp from 'sharp'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { abrirViaje, R } from './_montajeV84.mjs'

const PARTES = (process.env.PARTES ?? 'datos,app').split(',')
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103a_capturas'
let ok = 0
const fallos = []
const debe = (cond, clave, texto) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1')
const codigo = (f) => sinComentarios(leer(f))

const empaquetar = async (entrada) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v103a-'))
  const out = path.join(tmp, 'm.mjs')
  await build({ stdin: { contents: entrada, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' })
  return { M: await import(pathToFileURL(out).href), limpiar: () => fs.rmSync(tmp, { recursive: true, force: true }) }
}

if (PARTES.includes('datos')) {
  console.log('1. La cuenta de «Mis logros»')
  const { M, limpiar } = await empaquetar("export * from './src/components/logros/pantallas/todos/numeros.ts'")
  const it = (tipo, extra = {}) => ({ tipo, superado: false, clave: tipo, logro: tipo, ...extra })
  const de = (items, exclusivos = 0) => M.numerosDeColeccion({ items, paises: [], exclusivos: Array(exclusivos).fill({}) })
  const texto = (n) => M.cifrasDeLogros(n).map((c) => `${c.etiqueta}:${c.n}`).join(' ')
  const cero = de([])
  debe(cero.total === 0 && texto(cero) === 'Medallas:0 Colecciones:0 Emblemas:0 Viajero:0 Sitios únicos:0', 'cero', `sin nada: las 5 fijas a cero (${texto(cero)}), sin Exclusivos, Maravillas ni Dorados`)
  const uno = de([it('viajero', { def: 'escapada' })])
  debe(uno.total === 1 && uno.viajero === 1 && uno.medallas === 0, 'solo-un-logro-de-viajero', `con un logro de viajero cuenta 1, no 0·0·0·0 (${texto(uno)})`)
  const repetidos = de([it('viajero', { def: 'conocedor', clave: 'conocedor:roma' }), it('viajero', { def: 'conocedor', clave: 'conocedor:lanzarote' }), it('viajero', { def: 'viajes', superado: true }), it('viajero', { def: 'viajes' })])
  debe(repetidos.viajero === 2, 'viajero-una-vez', `cada logro de viajero una vez, en su nivel más alto (${repetidos.viajero})`)
  const todo = de([it('sello'), it('coleccion'), it('emblema'), it('viajero'), it('maravilla'), it('sitio_unico'), it('dorado'), it('dorado')], 1)
  debe(texto(todo) === 'Medallas:1 Colecciones:1 Emblemas:1 Exclusivos:1 Viajero:1 Maravillas:1 Sitios únicos:1 Dorados:2' && todo.total === 9, 'las-ocho-en-orden', `${texto(todo)} = ${todo.total} (cada Dorado cuenta)`)
  for (const [n, espera] of [[5, '3+2'], [6, '3+3'], [7, '4+3'], [8, '4+4']]) {
    const r = M.filasDeCifras(Array.from({ length: n }, (_, i) => i))
    debe(r.filas.map((f) => f.length).join('+') === espera, `filas-${n}`, `${n} cifras → ${espera}`)
  }
  limpiar()
  debe(/numerosDeColeccion\(g\)/.test(codigo('src/components/logros/pantallas/TarjetaParaPresumir.tsx')), 'presumir-mismo-total', '«Presumir de mi colección» enseña el total de la misma cuenta')
  debe(!/data-presumir/.test(codigo('src/components/logros/pantallas/todos/Escaparates.tsx').split('export function CabeceraDeColeccion')[1].split('export function Cifras')[0]), 'cabecera-sin-presumir', 'la cabecera no lleva [Presumir] (solo abajo, V100c)')

  console.log('2. Las respuestas de la noche')
  for (const f of ['StepCompanion', 'StepSummary', 'TrazoFlow']) debe(!/'Solo'/.test(codigo(`src/components/trazo/${f}.tsx`)) && /'A mi aire'/.test(codigo(`src/components/trazo/${f}.tsx`)), `a-mi-aire-${f}`, `${f}: «A mi aire»`)
  const bienvenida = codigo('src/components/primeraVez/PreguntasPrimeraVez.tsx')
  debe(/<LogoJutripSvg tam=\{46\} \/>/.test(bienvenida) && !/PalabraJutrip/.test(bienvenida), 'logo-dibujo', 'la bienvenida usa el logo dibujado, con la estrella')
  {
    const { M: C, limpiar: l } = await empaquetar("export { getCapacityWarning } from './src/lib/companionFlow'")
    debe(C.getCapacityWarning('urbano_clasico', 'car', 9) === null && C.getCapacityWarning('base_y_excursiones', 'car', 9) === null, 'sin-aviso-coche', 'con coche (alquiler o propio) no hay aviso con 9 personas')
    l()
  }
  debe(!/level === 'car_over'|level: 'car_over'|un coche de alquiler estándar|Varios coches/.test(codigo('src/components/trazo/StepCompanion.tsx') + codigo('src/lib/companionFlow.ts')), 'sin-aviso-coche-textos', 'ni la pantalla ni sus textos')
  for (const [f, re] of [
    ['src/components/trazo/TrazoFlow.tsx', /: 'En coche'/],
    ['src/components/trazo/vehicleFlow.ts', /car: 'En coche'/],
    ['src/components/route/TransportSection.tsx', /car: 'En coche'/],
    ['src/lib/mapGeneratedRoute.ts', /car: \{ label: 'En coche' \}/],
    ['src/lib/excursionHoy.ts', /coche: 'En coche'/],
  ]) debe(re.test(leer(f)), `en-coche-${path.basename(f)}`, `${f}: «En coche»`)
  for (const [f, veces] of [
    ['src/components/logros/visto/Hojas.tsx', 7],
    ['src/components/logros/AvisoInstalar.tsx', 1],
    ['src/components/layout/NoticesSheet.tsx', 1],
    ['src/components/route/dayDetail/ArrivalReturnSheet.tsx', 1],
    ['src/components/route/TripTipsSheet.tsx', 1],
  ]) {
    const n = (codigo(f).match(/data-titulo-de-hoja="1"/g) ?? []).length
    // (V112b) Una sola letra: los titulos de hoja salen de `tituloDeHoja` (Instrument Serif), no de Geist.
    const conPieza = codigo(f).split('\n').filter((l) => l.includes('data-titulo-de-hoja="1"')).every((l) => /tituloDeHoja\(\d+\)|titulo-de-hoja /.test(l))
    debe(n === veces && conPieza && /Instrument Serif|SERIF/.test(leer('src/components/ui/tituloDeHoja.ts')), `titulo-${path.basename(f, '.tsx')}`, `${f}: ${n} título(s) de hoja, con la pieza de título`)
  }

  console.log('3. Las dos fotos de Eric')
  const fotos = json('data/dias/lanzarote/_fotos.json').fotos
  const commons = leer('data/creditos/fotos_commons.json')
  for (const [id, lugar] of [['categoria_restaurantes_mesa', 'Restaurantes de Lanzarote'], ['categoria_alojamiento_piscina', 'Hoteles de Lanzarote']]) {
    const e = fotos.find((f) => (f.lugares ?? []).includes(lugar))
    debe(e?.archivo === `${id}.jpg` && e.autor === 'Eric Peña' && e.licencia === 'con permiso para Jutrip' && e.origen === 'Eric' && !e.credito && !commons.includes(id), `datos-${id}`, `${lugar}: ${e?.archivo}, de Eric, sin crédito`)
    const archivos = [`public/fotos/lanzarote/${id}.jpg`, `public/fotos/lanzarote/${id}_p.jpg`, `public/fotos/lanzarote/mini/${id}.webp`]
    const metas = archivos.every((f) => fs.existsSync(f)) ? await Promise.all(archivos.map((f) => sharp(f).metadata())) : []
    debe(metas.length === 3 && metas.every((m) => !m.exif && !m.xmp && !m.iptc), `archivos-${id}`, `grande, _p y mini, sin metadatos (${metas.map((m) => `${m.width}x${m.height}`).join(' ')})`)
  }
  debe(!/GerritR|Hotel_Volcan/.test(commons) && !fs.existsSync('public/fotos/lanzarote/categoria_restaurantes.jpg') && !fs.existsSync('public/fotos/lanzarote/categoria_hoteles.jpg'), 'wikimedia-fuera', 'las dos de Wikimedia, fuera (también de «Créditos»)')
}

if (PARTES.includes('app')) {
  console.log('4. En la app: la tarjeta del Perfil y la cabecera con 0, 1, 5 y 8 cifras (un Chrome cada vez)')
  for (const ancho of [390, 360]) {
    const P = await preparar({ ancho })
    const { app, ev, esperar } = P
    const J = async (js) => JSON.parse(await ev(js))
    try {
      await ponerViajes(P)
      await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
      await abrirPerfil(P)
      await esperar("Boolean(document.querySelector('[data-tarjeta-mis-logros]'))", 60, 300)
      // Lo ganado de la demo se guarda y se deja de pedir: cada caso pone lo suyo.
      await esperar("__imp('/src/components/logros/pantallas/todos/api.ts').then((a) => Boolean(a.useGanados.getState().datos))", 60, 300)
      await ev("__imp('/src/components/logros/pantallas/todos/api.ts').then((a) => { window.__demo = a.useGanados.getState().datos; a.useGanados.setState({ cargar: async () => {} }); return true })")
      for (const caso of [0, 1, 5, 8]) {
        await ev(`__imp('/src/components/logros/pantallas/todos/api.ts').then((a) => {
          const d = window.__demo
          const uno = (tipo) => { const i = d.items.find((x) => x.tipo === tipo && !x.superado) ?? { ...d.items.find((x) => !x.superado), tipo, clave: 'prueba_' + tipo, def: tipo }; return i }
          const caso = ${caso}
          const tipos = caso === 0 ? [] : caso === 1 ? ['viajero'] : caso === 5 ? ['sello', 'coleccion', 'emblema', 'viajero', 'sitio_unico'] : ['sello', 'coleccion', 'emblema', 'viajero', 'maravilla', 'sitio_unico', 'dorado']
          const items = tipos.map(uno)
          const exclusivos = caso === 8 ? (d.exclusivos ?? []).slice(0, 1) : []
          a.useGanados.setState({ datos: { ...d, items, exclusivos, total: items.length + exclusivos.length, titulo: caso === 0 ? null : d.titulo }, estado: 'listo' })
          return true
        })`)
        await app.esp(1200)
        const mide = (raiz, cifra) => `JSON.stringify((() => {
          const c = document.querySelector('${raiz}')
          if (!c) return null
          const caja = c.getBoundingClientRect()
          const cifras = [...c.querySelectorAll('${cifra}')].map((e) => { const r = e.getBoundingClientRect(); const et = e.lastElementChild; const rt = et.getBoundingClientRect(); return { e: et.textContent, n: e.firstElementChild.textContent, y: Math.round(r.top), cortada: et.scrollWidth > e.clientWidth + 1 || rt.right > caja.right + 0.5 || rt.left < caja.left - 0.5, cero: e.hasAttribute('data-cifra-a-cero') } })
          return { filas: [...c.querySelectorAll('[data-fila-de-cifras]')].map((f) => f.children.length).join('+'), cifras, total: c.querySelector('[data-total-de-coleccion]')?.textContent ?? null, iconos: c.querySelectorAll('[data-fila-de-cifras] svg, [data-fila-de-cifras] img').length, dorados: c.querySelectorAll('button[data-boton-oro]').length, texto: c.innerText.replace(/\\s+/g, ' ').trim() }
        })())`
        const t = await J(mide('[data-tarjeta-mis-logros]', '[data-cifra-mis-logros]'))
        if (caso === 0) {
          debe(t.cifras.length === 0 && t.total === null, `perfil-0-${ancho}`, `sin ningún logro, los tres primeros en gris (V102b), nunca ceros: «${t.texto.slice(0, 80)}»`)
        } else {
          const n = caso === 8 ? 8 : 5
          debe(t.cifras.length === n && t.filas === (n === 8 ? '4+4' : '3+2') && t.iconos === 0, `perfil-${caso}-${ancho}`, `${t.cifras.map((c) => `${c.e}:${c.n}`).join(' ')} en ${t.filas}`)
          debe(t.cifras.every((c) => !c.cortada && c.cero === (c.n === '0')), `perfil-${caso}-${ancho}-caben`, `ninguna etiqueta cortada y las de cero apagadas: ${t.cifras.filter((c) => c.cortada).map((c) => c.e).join(', ') || 'bien'}`)
        }
        if (CAPTURAS) {
          await ev("document.querySelector('[data-tarjeta-mis-logros]').scrollIntoView({ block: 'center' }); true")
          await app.esp(600)
          await app.captura(`${DIR}/perfil_mis_logros_${caso}_${ancho}.jpg`, 80)
        }
        await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir({ t: 'todos' }); return true })")
        await esperar("Boolean(document.querySelector('[role=tab]'))", 40, 300)
        await ev("(() => { [...document.querySelectorAll('[role=tab]')].find((b) => /Todos mis logros/.test(b.innerText))?.click(); return true })()")
        await esperar("Boolean(document.querySelector('[data-cabecera-de-coleccion]'))", 40, 300)
        await app.esp(1500)
        const c = await J(mide('[data-cabecera-de-coleccion]', '[data-cifra]'))
        const n = caso === 8 ? 8 : 5
        const suma = c.cifras.reduce((s, x) => s + Number(x.n), 0)
        debe(c.cifras.length === n && c.filas === (n === 8 ? '4+4' : '3+2') && Number(c.total) === suma && /MI COLECCIÓN/.test(c.texto) && !/Presumir/.test(c.texto), `cabecera-${caso}-${ancho}`, `${c.total} = ${c.cifras.map((x) => `${x.e}:${x.n}`).join(' ')} en ${c.filas}, sin [Presumir]`)
        debe(c.cifras.every((x) => !x.cortada), `cabecera-${caso}-${ancho}-caben`, `ninguna etiqueta cortada: ${c.cifras.filter((x) => x.cortada).map((x) => x.e).join(', ') || 'bien'}`)
        if (caso > 0) debe(c.cifras.map((x) => x.e + x.n).join() === t.cifras.map((x) => x.e + x.n).join(), `misma-cuenta-${caso}-${ancho}`, 'la tarjeta y la cabecera dicen lo mismo')
        if (CAPTURAS) await app.captura(`${DIR}/todos_cabecera_${caso}_${ancho}.jpg`, 80)
        await ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })")
        await app.esp(800)
        if (!(await ev("Boolean(document.querySelector('[data-tarjeta-mis-logros]'))"))) await abrirPerfil(P)
      }
    } finally {
      app.cerrar()
    }
  }

  console.log('5. EXPLORAR Lanzarote')
  const v = await abrirViaje(true)
  const { a, ev, montar, dia } = v
  try {
    await montar({ iso: dia(1), min: 9 * 60 })
    // El Perfil (primera vez) tapa EXPLORAR: se cierra para la captura.
    await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
    await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('explore'), true)`)
    let fondos = []
    for (let i = 0; i < 30; i++) {
      await a.esp(700)
      fondos = await a.evaluar("Array.from(document.querySelectorAll('[data-explorar-categorias=lanzarote] button')).map((b) => ({ n: b.innerText.split('\\n')[0].trim(), f: b.querySelector('[aria-hidden=true]')?.getAttribute('style') ?? '' }))")
      if (['Restaurantes', 'Alojamientos'].every((n) => /url\(/.test(fondos.find((x) => x.n === n)?.f ?? ''))) break
    }
    for (const [nombre, id] of [['Restaurantes', 'categoria_restaurantes_mesa'], ['Alojamientos', 'categoria_alojamiento_piscina']]) {
      const f = fondos.find((x) => x.n === nombre)?.f ?? ''
      debe(f.includes(`/fotos/lanzarote/${id}_p.jpg`), `explorar-${nombre}`, `la tarjeta «${nombre}» lleva la foto de Eric`)
    }
    await a.evaluar("(() => { const t = document.querySelector('[data-explorar-categorias=lanzarote]'); t?.lastElementChild?.scrollIntoView({ block: 'end' }); return true })()")
    await a.esp(1500)
    debe(await a.evaluar("!document.querySelector('[role=dialog][aria-label=Perfil]')"), 'explorar-a-la-vista', 'nada tapa EXPLORAR')
    if (CAPTURAS) await a.captura(`${DIR}/explorar_lanzarote_390.jpg`, 80)
  } finally {
    a.cerrar()
  }
}

console.log(`\npruebaV103a: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)
