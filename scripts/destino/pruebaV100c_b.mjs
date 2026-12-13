// (V100c, parte B) Sin los nombres de los socios en los textos, «Desde Arrecife», las dos fotos de EXPLORAR de Lanzarote y el título de «Navidad en Roma». Sin Supabase real.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV100c_b.mjs
//   SOLO_DATOS=1 pasa solo lo que no necesita navegador.   CAPTURAS=docs/dias/V100c_capturas deja las capturas (JPEG).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import sharp from 'sharp'
import { photosFor, fotoPropiaDeParada } from '../../server/engine/writtenDays.js'
import { buildDayBlockV3 } from '../../server/engine/index.js'
import { findPipelineV2Data } from '../../server/routeAlgorithm.js'
import { abrirApp } from './_enLaApp.mjs'
import { abrirViaje, R } from './_montajeV84.mjs'

let ok = 0
const fallos = []
const debe = (cond, clave, texto) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const CAPTURAS = process.env.CAPTURAS ?? ''
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const SOCIOS = /(?<![A-Za-z_])(Booking|Civitatis|Stay ?22)(?![A-Za-z_(])/

// ── 1. Los nombres de los socios ──
console.log('\n== socios')
{
  const archivos = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivos(`${dir}/${e.name}`) : /\.(tsx?|jsx?)$/.test(e.name) ? [`${dir}/${e.name}`] : []))
  // Fuera: el panel de administrador (no lo ve el viajero), su demo, la privacidad (la ley pide nombrar a quien recibe datos) y las instrucciones al lector de billetes.
  const FUERA = /^src\/components\/panel\/|^src\/lib\/logrosDemo|^src\/lib\/privacidad\.ts$|^server\/billete\/|^server\/panel\//
  const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1')
  const hallados = []
  for (const f of ['src', 'shared', 'server'].flatMap(archivos).filter((f) => !FUERA.test(f))) {
    sinComentarios(leer(f)).split('\n').forEach((linea, i) => {
      // (El `sin_coche = null` del motor de coche lleva su nota; ya sin comentarios, no queda nada.)
      if (SOCIOS.test(linea)) hallados.push(`${f}:${i + 1}`)
    })
  }
  debe(hallados.length === 0, 'socios/codigo', `ningún texto del código los nombra (${hallados.join(', ') || 'limpio'})`)

  // Lo que sale del motor y los datos del destino que se enseñan.
  const malos = []
  const mirar = (nodo, donde) => {
    if (typeof nodo === 'string') {
      if (SOCIOS.test(nodo) && !/^https?:\/\//.test(nodo)) malos.push(`${donde}: ${nodo.slice(0, 60)}`)
    } else if (nodo && typeof nodo === 'object') {
      // Lo que no se enseña: notas internas, fuentes y comprobaciones, lo de `sin_coche` (fuera desde la LZ2b-1) y `excursion.doc` (la app no lo lee).
      for (const [k, v] of Object.entries(nodo)) if (!/^_|^(checked|fuente|verificar|sin_coche|comprobado.*|foto_origen)$/.test(k) && !(k === 'doc' && /excursion$/.test(donde))) mirar(v, `${donde}.${k}`)
    }
  }
  for (const destino of ['roma', 'lanzarote']) mirar(json(`data/pipeline_v2/${destino}.json`), destino)
  const habla = { log: console.log, warn: console.warn, info: console.info }
  console.log = console.warn = console.info = () => {}
  try {
    for (const destino of ['roma', 'lanzarote']) {
      const data = json(`data/pipeline_v2/${destino}.json`)
      for (const iso of ['2027-01-12', '2027-06-14']) {
        for (const dias of [2, 4, 6, 8]) {
          for (let d = 1; d <= dias; d++) {
            const day = await buildDayBlockV3(data, dias + 1, false, d, null, iso, [], [], { city: data.destination, scheduler: 'v3', engine: 'v4', month: null, diaCuatro: 'roma', kayak: true })
            if (day) mirar(day, `${destino}.dia`)
          }
        }
      }
    }
  } finally {
    Object.assign(console, habla)
  }
  debe(malos.length === 0, 'socios/datos', `ni los datos que se enseñan ni los días del motor (${[...new Set(malos)].slice(0, 4).join(' | ') || 'limpio'})`)
  debe(!/Civitatis/.test(leer('shared/routeEngine/cocheTrip.js').split('\n').find((l) => l.includes("lugar: 'Kayak y snorkel")) ?? 'x Civitatis'), 'socios/kayak', 'la parada del kayak se llama sin el nombre del socio')
  debe(/Stay22, Booking\.com, Civitatis/.test(leer('src/lib/privacidad.ts')), 'socios/privacidad', '/privacidad sigue nombrando a quien recibe datos (no se toca)')
  debe(/stay22/i.test(JSON.stringify(json('data/pipeline_v2/roma.json').destination_config.mapa_alojamiento)), 'socios/mapa', 'el buscador de alojamientos (con su «Propulsado por Stay22», que va dentro del mapa) sigue igual')
}

// ── 2. «Desde Arrecife» ──
console.log('\n== desde dónde')
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v100cb-'))
  const empaqueta = async (entrada, nombre) => {
    const salida = path.join(tmp, nombre)
    await build({ entryPoints: [entrada], bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'silent', define: { 'import.meta.env': '{}' } })
    return import(pathToFileURL(salida).href)
  }
  try {
    const S = await empaqueta('src/lib/salidaSinAlojamiento.ts', 'salida.mjs')
    const H = await empaqueta('src/lib/hoyParada.ts', 'parada.mjs')
    const ruta = (destination, accommodationZone) => ({ destination, accommodationZone, days: [1, 2, 3].map((n) => ({ id: `d${n}`, dayNumber: n, city: destination, stops: [] })) })
    const lz = S.salidaSinAlojamiento(ruta('Lanzarote'), {})
    debe(lz?.nombre === 'Arrecife', 'desde/ciudad', `Lanzarote sin nada: Arrecife (${lz?.nombre})`)
    debe(S.salidaSinAlojamiento(ruta('Lanzarote', 'nose'), {})?.nombre === 'Arrecife', 'desde/nose', '«Aún no lo sé» cuenta como sin zona')
    debe(S.salidaSinAlojamiento(ruta('Lanzarote', 'costa_teguise'), {}) === null, 'desde/zona', 'con zona manda la zona')
    debe(S.salidaSinAlojamiento(ruta('Roma'), {}) === null, 'desde/roma', 'Roma sigue con «Desde el centro»')
    // La tabla de Arrecife es la del motor (si cambia la del motor, hay que volver a copiar su fila).
    const m = json('data/pipeline_v2/travel/lanzarote_coche.json')
    const i = m.points.findIndex((p) => p.refs[0].id === 'arrecife')
    const fila = m.points.map((p, j) => [p.coordinates[0], p.coordinates[1], Math.round(m.modes.driving.seconds[i][j] / 60), Math.round(m.modes.driving.meters[i][j] / 100) / 10]).filter((_, j) => j !== i)
    debe(JSON.stringify(fila) === JSON.stringify(lz.trayectos), 'desde/tabla', `los trayectos desde Arrecife son los de la tabla del motor (${lz.trayectos.length})`)
    // El motor cuenta desde una zona supuesta: sin zona no se usa su cifra.
    const siguiente = { id: 'a', name: 'Jameos', coordinates: { lat: 29.15805, lng: -13.43165 }, trayectoCoche: { minutos: 55, km: 50, aparcar_min: 5 } }
    const con = H.trayectoHasta({ siguiente, ubicacion: null, anterior: null, enCoche: true, casa: lz.coordinates, ida: { minutos: 55, km: 50 } })
    const sin = H.trayectoHasta({ siguiente: S.paradaDesdeLaSalida(lz, siguiente), ubicacion: null, anterior: null, enCoche: true, casa: lz.coordinates, ida: null })
    debe(con.min === 55 && sin.min === 34 && sin.origen === 'casa' && sin.aparcar === 5, 'desde/minutos', `los minutos salen de Arrecife (${sin.min}), no de la zona supuesta (${con.min})`)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

// ── 3. Las dos fotos de EXPLORAR ──
console.log('\n== fotos')
for (const [id, lugar] of [['categoria_restaurantes_mesa', 'Restaurantes de Lanzarote'], ['categoria_alojamiento_piscina', 'Hoteles de Lanzarote']]) {
  const foto = fotoPropiaDeParada(photosFor('lanzarote'), findPipelineV2Data('Lanzarote'), lugar, '2027-06-15')
  const archivos = [`public/fotos/lanzarote/${id}.jpg`, `public/fotos/lanzarote/${id}_p.jpg`, `public/fotos/lanzarote/mini/${id}.webp`]
  debe(foto?.archivo === `${id}.jpg` && archivos.every((f) => fs.existsSync(f)), 'fotos/guardada', `${lugar}: ${foto?.archivo}, con grande, tarjeta y miniatura`)
  const metas = await Promise.all(archivos.map((f) => sharp(f).metadata()))
  debe(metas.every((m) => !m.exif && !m.xmp && !m.iptc), 'fotos/metadatos', `${id}: sin metadatos`)
  const enDatos = json('data/dias/lanzarote/_fotos.json').fotos.find((f) => f.archivo === `${id}.jpg`)
  // (V103a, cambia a propósito) Ahora son dos fotos de Eric: sin crédito y fuera de «Créditos».
  debe(enDatos?.origen === 'Eric' && enDatos?.autor === 'Eric Peña' && !enDatos?.credito && !/GerritR|Hotel_Volcan/.test(fs.readFileSync('data/creditos/fotos_commons.json', 'utf8')), 'fotos/creditos', `${id}: ${enDatos?.autor}, ${enDatos?.licencia}, sin línea de crédito`)
}

// ── 4. En la app ──
if (!process.env.SOLO_DATOS) {
  const URL_APP = process.env.APP_URL ?? 'http://localhost:5173'
  try {
    console.log('\n== el título de la tarjeta de temporada')
    for (const ancho of [390, 360]) {
      for (const temporada of ['navidad', 'semana_santa', 'cumpleanos']) {
        const a = await abrirApp(URL_APP, { ruta: `/?cuentas=off&tarjeta=${temporada}`, ancho, alto: 780, sinEsperarRuta: true })
        try {
          for (let i = 0; i < 120 && !(await a.evaluar("Boolean(document.querySelector('[data-tarjeta-titulo]'))")); i++) await a.esp(500)
          await a.evaluar('document.fonts.ready.then(() => true)')
          await a.esp(1500)
          const m = await a.evaluar("(() => { const h = document.querySelector('[data-tarjeta-titulo]'); const r = document.createRange(); r.selectNodeContents(h); const t = r.getBoundingClientRect(); const c = h.parentElement.getBoundingClientRect(); return { izq: Math.round(t.left - c.left), der: Math.round(c.right - t.right), letra: parseFloat(getComputedStyle(h).fontSize), titulo: h.textContent } })()")
          debe(m.izq >= 14 && m.der >= 14 && m.letra >= 28, `titulo/${temporada}-${ancho}`, `«${m.titulo}»: ${m.izq} y ${m.der} px a los lados, letra de ${Math.round(m.letra)} px`)
          if (CAPTURAS && temporada === 'navidad') await a.captura(`${CAPTURAS}/titulo_navidad_${ancho}.jpg`, 60)
        } finally {
          a.cerrar()
        }
      }
    }

    console.log('\n== Lanzarote: HOY y EXPLORAR')
    const v = await abrirViaje(true)
    const { a, ev, montar, dia } = v
    try {
      const SIN_ZONA = "st.setState({ route: { ...st.getState().route, accommodationZone: 'nose' }, accommodationSelections: {} })"
      const caja = () => a.evaluar("(() => { const e = document.querySelector('[data-hoy-siguiente] [data-hoy-cajas]'); return e ? Array.from(e.querySelectorAll('[data-caja-parada]')).map((c) => c.innerText.replace(/\\s+/g, ' ')).join(' | ') : '' })()")
      const verCaja = () => a.evaluar("(() => { document.querySelector('[data-hoy-siguiente] [data-hoy-cajas]')?.scrollIntoView({ block: 'center' }); return true })()")
      for (const [clave, setup, espera] of [
        ['sin-nada', SIN_ZONA, /Desde Arrecife/],
        ['zona', "st.setState({ accommodationSelections: {} })", /Desde Costa Teguise/],
        ['alojamiento', "st.setState({ accommodationSelections: { [st.getState().route.days[0].id]: { name: 'Casa de prueba' } } })", /Desde el alojamiento/],
      ]) {
        await montar({ iso: dia(2), min: 8 * 60, setup })
        await verCaja()
        await a.esp(500)
        const t = await caja()
        debe(espera.test(t) && !/Desde el centro/.test(t), `hoy/${clave}`, `la primera parada dice ${espera.source} (${t.slice(0, 120)})`)
        if (CAPTURAS) await a.captura(`${CAPTURAS}/hoy_desde_${clave}_lanzarote.jpg`, 55)
      }
      // La vuelta sin vuelo: la caja del aeropuerto.
      const ultimo = await ev(`${R}.getState().route.days.length`)
      await montar({ iso: dia(ultimo), min: 9 * 60, setup: `${SIN_ZONA}; st.setState({ route: { ...st.getState().route, departureFlightTime: undefined, planVuelta: undefined } })` })
      const vuelta = await a.evaluar("(() => { const c = document.querySelector('[data-caja-parada=aeropuerto]'); c?.scrollIntoView({ block: 'center' }); return (c?.innerText ?? '').replace(/\\s+/g, ' ') })()")
      await a.esp(500)
      debe(/\d+ min/.test(vuelta) && /Desde Arrecife/.test(vuelta), 'hoy/vuelta', `la vuelta sin vuelo: ${vuelta}`)
      if (CAPTURAS) await a.captura(`${CAPTURAS}/vuelta_desde_arrecife_lanzarote.jpg`, 55)

      await montar({ iso: dia(1), min: 9 * 60 })
      await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('explore'), true)`)
      let fondos = []
      for (let i = 0; i < 30; i++) {
        await a.esp(700)
        fondos = await a.evaluar("Array.from(document.querySelectorAll('[data-explorar-categorias=lanzarote] button')).map((b) => ({ n: b.innerText.split('\\n')[0].trim(), f: b.querySelector('[aria-hidden=true]')?.getAttribute('style') ?? '' }))")
        if (['Restaurantes', 'Alojamientos'].every((n) => /url\(/.test(fondos.find((x) => x.n === n)?.f ?? ''))) break
      }
      for (const [nombre, id] of [['Restaurantes', 'categoria_restaurantes_mesa'], ['Alojamientos', 'categoria_alojamiento_piscina']]) {
        const f = fondos.find((x) => x.n === nombre)?.f ?? ''
        debe(f.includes(`/fotos/lanzarote/${id}_p.jpg`), `explorar/${nombre}`, `la tarjeta «${nombre}» lleva su foto guardada`)
      }
      debe(fondos.length >= 8 && fondos.every((x) => /url\(/.test(x.f)), 'explorar/todas', `las ${fondos.length} tarjetas de Lanzarote tienen foto (${fondos.filter((x) => !/url\(/.test(x.f)).map((x) => x.n).join(', ') || 'todas'})`)
      await a.evaluar("(() => { const t = document.querySelector('[data-explorar-categorias=lanzarote]'); t?.lastElementChild?.scrollIntoView({ block: 'end' }); return true })()")
      await a.esp(1500)
      if (CAPTURAS) await a.captura(`${CAPTURAS}/explorar_lanzarote.jpg`, 65)
    } finally {
      a.cerrar()
    }
  } catch (e) {
    fallos.push(`la prueba se ha roto: ${e.stack?.slice(0, 500)}`)
  }
}

console.log(`\npruebaV100c_b: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)
