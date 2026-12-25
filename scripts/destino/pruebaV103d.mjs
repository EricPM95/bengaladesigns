// V103d: «Añade tu…» lleva a su bloque de RESERVAS; el pin de la excursión en el mapa; los recuadros de DÍAS alineados; la página del destino siempre completa (y la línea del pase solo desde RUTA sin pase);
// la maravilla solo donde la hay; «Sal de tu alojamiento a las…» solo con el alojamiento puesto y nunca el día de llegada. Roma y Lanzarote. Sin Supabase real.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103d.mjs
//   PARTES=datos,linea,app   CAPTURAS=1 deja las capturas en docs/dias/V103d_capturas/.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'
import { paginaDeDestino } from '../../server/logros/pantallas/destino.js'
import { cargarDatos } from '../../server/logros/datos.js'

const PARTES = (process.env.PARTES ?? 'datos,linea,app').split(',')
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103d_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const lanza = json('data/pipeline_v2/lanzarote.json')
const roma = json('data/pipeline_v2/roma.json')
const publicas = json('public/datos/excursiones.json')

if (PARTES.includes('datos')) {
  console.log('1. Los datos: el sitio de cada excursión y las maravillas')
  for (const [nombre, d] of [['roma', roma], ['lanzarote', lanza]]) {
    for (const o of d.excursions.options) {
      const c = o.destination_coords
      debe(Array.isArray(c) && c.length === 2 && JSON.stringify(publicas[o.id]?.coords) === JSON.stringify(c), 'excursion-con-sitio', `${nombre}: ${o.id} con su sitio (${c}) y el mismo en los datos públicos`, true)
    }
    debe(d.excursions.options.every((o) => o.destination_coords), 'excursiones', `${nombre}: las ${d.excursions.options.length} excursiones tienen sitio`)
  }
  const datos = cargarDatos()
  const pagina = (destino) => paginaDeDestino({ datos, destino, items: new Map() })
  debe(pagina('roma').maravilla?.id === 'coliseo' && pagina('roma').maravilla?.nombre === 'El Coliseo', 'maravilla-roma', 'Roma: «El Coliseo»')
  debe(pagina('lanzarote').maravilla === null, 'maravilla-lanzarote', 'Lanzarote: sin maravilla')
  const modal = leer('src/components/route/DestinationDetailModal.tsx')
  debe(/!sinViaje && city && <LineaDelPase datos="destino-logros"/.test(modal), 'linea-solo-desde-ruta', 'la línea del pase solo desde RUTA')
  debe(modal.indexOf('data-actividades') < modal.indexOf('data-donde-dormir') && modal.indexOf('data-donde-dormir') < modal.indexOf('<LoQueTePuedesLlevar'), 'orden', 'Actividades, Alojamientos y «Lo que te puedes llevar», en ese orden')
}

if (PARTES.includes('linea')) {
  console.log('2. «Sal de tu alojamiento a las…» y los pines de excursión (Roma y Lanzarote)')
  const motor = await arrancarMotor()
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v103d-'))
  const out = path.join(tmp, 'm.mjs')
  await build({
    stdin: { contents: "export * from './src/lib/horaDeSalir'; export { buildExcursionPins } from './src/lib/routeMapMarkers'", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', BASE_URL: '/', VITE_SUPABASE_URL: 'http://sin-red.invalid', VITE_SUPABASE_ANON_KEY: 'sin-clave', VITE_MAPBOX_TOKEN: '' }) },
    loader: { '.css': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'text', '.mp3': 'empty', '.woff2': 'empty' },
    banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(pathToFileURL(path.resolve('package.json')).href)});` },
  })
  const M = await import(pathToFileURL(out).href)
  const zonas = (d) => d.destination_config.zonas_alojamiento
  const tabla = (await (await fetch('/api/destination-places', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: 'Lanzarote' }) })).json()).colocacion.coche
  const caso = (destino, extra = {}) => ({ id: `v103d-${destino}`, destino, dias: 6, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: null, coche: destino === 'Lanzarote' ? 'alquiler' : null, ...extra })
  for (const [destino, datos, zona, coche] of [['Roma', roma, 'trastevere', null], ['Lanzarote', lanza, 'costa_teguise', tabla]]) {
    const r = (await generar(motor, caso(destino, { excursion: destino === 'Roma' ? 'excursion' : null }))).ruta
    const conZona = { ...r, accommodationZone: zona }
    const hotel = { [r.days[0].id]: { name: 'Hotel de prueba' } }
    const linea = (ruta, day, selections) => M.salidaDelDia({ route: ruta, day, selections, zonas: zonas(datos), coche })
    debe(r.days.every((d) => linea(r, d, {}) === null && linea(conZona, d, {}) === null), `${destino}-sin-alojamiento`, `${destino}: sin alojamiento (con o sin zona), ningún día lleva línea`)
    debe(linea(conZona, r.days[0], hotel) === null && linea({ ...conZona, arrivalFlightTime: '10:00' }, r.days[0], hotel) === null, `${destino}-llegada`, `${destino}: el día de llegada, sin línea (con y sin hora de vuelo)`)
    const conLinea = r.days.map((d, i) => [i, d, linea(conZona, d, hotel)]).filter(([, , s]) => s)
    debe(conLinea.length >= 2 && conLinea.every(([, , s]) => /^Sal de tu alojamiento a las \d{1,2}:(00|15|30|45)$/.test(s.texto)), `${destino}-con-alojamiento`, `${destino}: ${conLinea.map(([i, , s]) => `D${i + 1} ${s.hora}`).join(' · ')}`)
    const excursiones = r.days.filter((d) => d.dayType === 'excursion' || d.interruptor?.mode === 'excursion')
    debe(excursiones.length >= 1 && excursiones.every((d) => linea(conZona, d, hotel) === null), `${destino}-excursion`, `${destino}: el día de excursión, sin línea (${excursiones.length})`)
    debe(Boolean(M.cuentaDeSalida({ route: r, day: r.days[1], selections: {}, zonas: zonas(datos), coche })) === (destino === 'Lanzarote'), `${destino}-por-dentro`, `${destino}: por dentro se sigue contando (Lanzarote desde Arrecife), sin enseñarlo`)
    const vuelta = r.days[r.days.length - 1]
    if (vuelta.isReturnLeg) {
      const otras = r.days[1].stops
      debe(linea(conZona, { ...vuelta, stops: [] }, hotel) === null, `${destino}-vuelta-sin-paradas`, 'el día de vuelta sin paradas, sin línea')
      debe(Boolean(linea(conZona, { ...vuelta, stops: otras }, hotel)), `${destino}-vuelta-con-paradas`, 'el día de vuelta con paradas, con línea')
    }

    // El pin de cada día de excursión: uno, en el sitio, del color del día, sin nombre.
    const pines = M.buildExcursionPins(r.days, publicas)
    debe(pines.length === excursiones.length && pines.every((p) => p.icon === 'excursion' && p.sinNombre === true && p.text === '#FFFFFF' && /^#/.test(p.bg)), `${destino}-pin`, `${destino}: ${pines.length} pin(es) de excursión (${pines.map((p) => `${p.coordinates.lat},${p.coordinates.lng} ${p.bg}`).join(' · ')})`)
    // Un viaje ya guardado sin las coordenadas: salen de los datos públicos.
    const viejo = r.days.map((d) => ({ ...d, excursions: d.excursions?.map((e) => ({ ...e, destinationCoords: null })) }))
    debe(M.buildExcursionPins(viejo, publicas).length === pines.length, `${destino}-pin-viaje-guardado`, `${destino}: un viaje guardado sin coordenadas también lleva su pin`)
  }
  fs.rmSync(tmp, { recursive: true, force: true })
  motor.limpiar()
}

if (PARTES.includes('app')) {
  console.log('3. En la app (un Chrome cada vez)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { relojEn } = await import('./_relojEn.mjs') // (V114c) los viajes de la prueba son de oct/nov 2026: el «hoy» del Chrome va antes
  const abierto = (bloque) => `(() => { const e = document.querySelector('[data-blk="${bloque}"]'); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), alto: Math.round(r.height) } })()`
  for (const [lanzarote, nombre, pase] of [[true, 'lanzarote', true], [false, 'roma', true], [true, 'lanzarote_gratis', false], [false, 'roma_gratis', false]]) {
    const v = await abrirViaje(lanzarote, { ...(pase ? {} : { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis' }), antes: relojEn(lanzarote ? '2026-11-01' : '2026-10-10') })
    const { a, ev, montar, dia } = v
    const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector('${sel}'); if (!e) return false; e.click(); return true })()`)
    const esperar = async (js, n = 40) => {
      for (let i = 0; i < n; i++) {
        const r = await a.evaluar(js)
        if (r) return r
        await a.esp(500)
      }
      return null
    }
    try {
      await montar({ iso: dia(-7), min: 600 })
      const aDias = async (i = 0) => {
        await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
        await a.esp(1500)
        await ev(`(${R}.getState().setActiveDayId(${R}.getState().route.days[${i}].id), true)`)
        await a.esp(1500)
      }
      if (pase) {
        // ── Los recuadros de puntos, alineados con las tarjetas de día ──
        await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('days'), true)`)
        await a.esp(3000)
        const cajas = await a.evaluar(`(() => { const izq = (e) => e ? Math.round(e.getBoundingClientRect().left) : null; return { dia: izq(document.querySelector('[data-day-id]')), aloj: izq(document.querySelector('[data-alojamiento-dia-bloque="vacio"]')), coche: izq(document.querySelector('[data-vehiculo-bloque]')), anadir: izq([...document.querySelectorAll('button')].find((b) => /Añadir día/.test(b.textContent))) } })()`)
        const esperados = lanzarote ? ['aloj', 'coche', 'anadir'] : ['aloj', 'anadir']
        debe(cajas.dia != null && esperados.every((k) => cajas[k] === cajas.dia), `${nombre}-alineados`, `DÍAS: tarjeta de día en ${cajas.dia}px; recuadros ${esperados.map((k) => `${k} ${cajas[k]}`).join(', ')}`)
        if (CAPTURAS) await a.captura(`${DIR}/despues_3_dias_arriba_${nombre}.jpg`, 85)
        // ── «Añade tu…» lleva a su bloque de RESERVAS ──
        for (const [sel, bloque] of [['[data-alojamiento-dia-bloque="vacio"] button', 'aloj'], ...(lanzarote ? [['[data-vehiculo-anadir]', 'coche']] : [])]) {
          await ev(`(${R}.getState().setMode('days'), true)`)
          await a.esp(1500)
          debe(await clic(sel), `${nombre}-boton-${bloque}`, `DÍAS: el [+] de ${bloque} está`, true)
          await a.esp(2500)
          const modo = await ev(`${R}.getState().mode`)
          const b = await a.evaluar(abierto(bloque))
          const hojaSuelta = await a.evaluar("/Empresa de alquiler/.test(document.body.innerText) && Boolean(document.querySelector('[role=dialog]'))")
          debe(modo === 'bookings' && Boolean(b) && b.top < 700 && b.top > -20 && !hojaSuelta, `${nombre}-reservas-${bloque}`, `DÍAS [+] ${bloque}: RESERVAS con su bloque a la vista (top ${b?.top})`)
          if (CAPTURAS) await a.captura(`${DIR}/despues_1_reservas_${bloque}_${nombre}.jpg`, 80)
        }
        await montar({ iso: dia(2), min: 9 * 60, setup: 'st.setState({ accommodationSelections: {} })' })
        debe(await clic('[data-alojamiento-hoy-anadir]'), `${nombre}-hoy-anadir`, 'HOY: «Pon tu alojamiento…» [Añadir] está')
        await a.esp(2500)
        const b = await a.evaluar(abierto('aloj'))
        debe((await ev(`${R}.getState().mode`)) === 'bookings' && Boolean(b) && b.top < 700, `${nombre}-hoy-reservas`, `HOY [Añadir]: RESERVAS en «Alojamiento» (top ${b?.top})`)

        // ── El pin de la excursión ──
        if (lanzarote) {
          // (Durante el viaje, DÍAS entra con el día de hoy abierto: se cierra para ver el mapa de todos los días.)
          await ev(`(${R}.getState().setMode('days'), true)`)
          await a.esp(1500)
          await ev(`(${R}.getState().setActiveDayId(null), true)`)
          await a.esp(2000)
          const pin = await esperar(`(() => { const p = [...document.querySelectorAll('[data-pin-id$="-excursion"]')].filter((e) => e.offsetParent); return p.length === 1 ? { color: p[0].firstChild.style.backgroundColor, svg: Boolean(p[0].querySelector('svg')), texto: p[0].textContent.trim() } : null })()`)
          debe(Boolean(pin) && pin.svg && !pin.texto, `${nombre}-pin-general`, `mapa de DÍAS: un pin de excursión con su icono, sin texto (${pin?.color})`)
          await a.evaluar(`(() => { document.querySelector('[data-pin-id$="-excursion"]').click(); return true })()`)
          await a.esp(600)
          debe(!(await a.evaluar("Boolean(document.querySelector('.stops-map-popup'))")), `${nombre}-pin-sin-nombre`, 'al tocarlo no sale ningún nombre')
          if (CAPTURAS) await a.captura(`${DIR}/despues_2_mapa_general_${nombre}.jpg`, 80)
          const i = await ev(`${R}.getState().route.days.findIndex((d) => d.dayType === 'excursion')`)
          await aDias(i)
          await a.esp(3000)
          const abiertoDia = await a.evaluar(`(() => { const p = [...document.querySelectorAll('[data-pin-id$="-excursion"]')].filter((e) => e.offsetParent); const casas = [...document.querySelectorAll('[data-pin-id$="-base"]')].filter((e) => e.offsetParent).length; const c = p[0]?.closest('.mapboxgl-map')?.getBoundingClientRect(); const r = p[0]?.getBoundingClientRect(); const centrado = Boolean(c && r && Math.abs((r.x + r.width / 2) - (c.x + c.width / 2)) < 40 && Math.abs((r.y + r.height / 2) - (c.y + c.height / 2)) < 90); return { n: p.length, casas, centrado } })()`)
          debe(abiertoDia.n === 1 && abiertoDia.casas === 0 && abiertoDia.centrado, `${nombre}-pin-dia`, `al abrir el día: un pin, sin la casa, y el mapa va a La Graciosa (${JSON.stringify(abiertoDia)})`)
          if (CAPTURAS) await a.captura(`${DIR}/despues_2_dia_excursion_${nombre}.jpg`, 80)
        }
      }

      // ── La página del destino, desde RUTA ──
      await ev(`(${R}.getState().setActiveDayId(null), ${R}.getState().setMode('route'), true)`)
      await a.esp(2000)
      const destino = await ev(`${R}.getState().route.destination`)
      // (V111e) La tarjeta del destino de RUTA es TarjetaDeDestino: se abre con su flecha azul noche.
      await a.evaluar("(() => { const b = document.querySelector('[data-abrir-destino]'); b?.click(); return Boolean(b) })()")
      await esperar("Boolean(document.querySelector('[data-pagina-destino] [data-lo-que-te-puedes-llevar]') && document.querySelector('[data-pagina-destino] [data-actividades]'))", 80)
      await a.esp(1500)
      const p = await a.evaluar(`(() => { const c = document.querySelector('[data-pagina-destino]'); const y = (s) => c?.querySelector(s)?.getBoundingClientRect().top ?? null; return { a: y('[data-actividades]'), d: y('[data-donde-dormir]'), l: y('[data-lo-que-te-puedes-llevar]'), m: c?.querySelector('[data-llevar-maravilla]')?.innerText.replace(/\\s+/g, ' ') ?? null, pieza: Boolean(c?.querySelector('[data-llevar-maravilla] svg')), pase: c?.querySelector('[data-linea-pase="destino-logros"]')?.innerText.replace(/\\s+/g, ' ') ?? null, ym: y('[data-llevar-medallas]'), ymar: y('[data-llevar-maravilla]'), ycol: y('[data-llevar-colecciones-titulo]') } })()`)
      debe(p.a != null && p.d != null && p.l != null && p.a < p.d && p.d < p.l, `${nombre}-completa`, 'desde RUTA: Actividades, Alojamientos y «Lo que te puedes llevar»')
      if (lanzarote) debe(p.m === null, `${nombre}-sin-maravilla`, 'Lanzarote: sin tarjeta de maravilla')
      else debe(/MARAVILLA DEL MUNDO El Coliseo Una de las 7 maravillas del mundo · Solo aquí/i.test(p.m ?? '') && p.pieza && p.ym < p.ymar && p.ymar < p.ycol, `${nombre}-maravilla`, `Roma: «${p.m}», entre las medallas y las colecciones`)
      if (pase) debe(p.pase === null, `${nombre}-sin-linea`, 'con pase, sin la línea del pase')
      else {
        debe(/^Los logros vienen con el Pase (Roma|Lanzarote): cada sitio que ves suma\.$/.test(p.pase ?? ''), `${nombre}-linea`, `sin pase: «${p.pase}»`)
        await clic('[data-pagina-destino] [data-linea-pase="destino-logros"]')
        debe(Boolean(await esperar("Boolean(document.querySelector('[data-lista-del-pase]'))")), `${nombre}-abre-lista`, 'al tocarla se abre la lista del pase')
        await a.evaluar("(() => { const l = document.querySelector('[data-lista-del-pase]'); l?.querySelector('[aria-label=Cerrar]')?.click(); return true })()")
        await a.esp(900)
      }
      if (CAPTURAS) {
        await a.evaluar(`(() => { document.querySelector('[data-pagina-destino] ${pase ? (lanzarote ? '[data-llevar-medallas]' : '[data-llevar-maravilla]') : '[data-llevar-emblemas]'}')?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(1800)
        await a.captura(`${DIR}/despues_4_destino_${nombre}.jpg`, 85)
      }
    } finally {
      a.cerrar()
    }
  }

  // ── Desde «¿A dónde te apetece ir?» (sin viaje): completa y sin la línea del pase ──
  const { abrirApp } = await import('./_enLaApp.mjs')
  const NUEVA = "try{localStorage.setItem('trazo:demo:primera_vez_nueva','si');localStorage.removeItem('trazo:demo:primera_vez_hecha');localStorage.removeItem('trazo:primera_vez:avisados')}catch(e){}"
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=on&logros=on&logrosDemo=1&apertura=0&version=gratis', ancho: 390, alto: 844, antes: NUEVA })
  try {
    const esperar = async (js, n = 120) => {
      for (let i = 0; i < n; i++) {
        if (await a.evaluar(js).catch(() => false)) return true
        await a.esp(500)
      }
      return false
    }
    const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector('${sel}'); if (!e) return false; e.click(); return true })()`)
    await esperar("Boolean(document.querySelector('[data-bienvenida-primera-vez]'))")
    await clic('[data-empezar]')
    await a.esp(1000)
    await esperar("Boolean(document.querySelector('[data-pregunta=\"1\"]'))")
    for (let i = 0; i < 5; i++) {
      await clic('[data-continuar]')
      await a.esp(400)
    }
    await esperar("Boolean(document.querySelector('[data-tarjeta-donde-ir]'))")
    await clic('[data-tarjeta-donde-ir]')
    await esperar("Boolean(document.querySelector('[data-globo-tarjeta=\"roma\"][data-listo=\"1\"]'))", 200)
    await clic('[data-globo-tarjeta="roma"]')
    await esperar("Boolean(document.querySelector('[data-ver-destino]'))")
    await clic('[data-ver-destino]')
    const completa = await esperar("Boolean(document.querySelector('[data-pagina-destino] [data-lo-que-te-puedes-llevar]') && document.querySelector('[data-pagina-destino] [data-actividades]') && document.querySelector('[data-pagina-destino] [data-donde-dormir]'))")
    debe(completa, 'sin-viaje-completa', 'desde «¿A dónde te apetece ir?»: las tres secciones')
    await a.esp(2000)
    debe(await a.evaluar("Boolean(document.querySelector('[data-pagina-destino] [data-llevar-maravilla=coliseo]')) && !document.querySelector('[data-linea-pase=\"destino-logros\"]')"), 'sin-viaje-maravilla-sin-linea', 'sin viaje: la maravilla de Roma y sin la línea del pase')
    if (CAPTURAS) {
      await a.evaluar("(() => { document.querySelector('[data-llevar-maravilla]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(1800)
      await a.captura(`${DIR}/despues_5_maravilla_sin_viaje.jpg`, 85)
    }
  } finally {
    a.cerrar()
  }
}

console.log(`\npruebaV103d: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  -', f)
process.exit(fallos.length ? 1 : 0)
