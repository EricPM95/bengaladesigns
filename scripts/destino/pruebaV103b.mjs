// (V103d, Eric: ahora «Sal de tu alojamiento a las…», SOLO con el alojamiento puesto y nunca el día de llegada; sin él se sigue contando por dentro y eso es lo que aquí se mide.)
// V103b: «Sal del alojamiento a las…» en todos los días (al cuarto de hora hacia abajo, la misma en DÍAS y en HOY) y Lanzarote sin alojamiento ni zona, TODO desde Arrecife. Sin Supabase real.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103b.mjs
//   PARTES=datos,motor,linea,app   CAPTURAS=1 deja las capturas en docs/dias/V103b_capturas/.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { buildCocheDay, diasCoche } from '../../server/engine/cocheDay.js'
import { cocheDataFor } from '../../server/engine/cocheData.js'
import { crearCoche } from '../../shared/routeEngine/cocheTrip.js'
import { alCuarto, horaAlCuarto } from '../../shared/viaje/horaDeSalir.js'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'

const PARTES = (process.env.PARTES ?? 'datos,motor,linea,app').split(',')
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103b_capturas'
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const hm = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m }
const lanza = json('data/pipeline_v2/lanzarote.json')
const roma = json('data/pipeline_v2/roma.json')
const salida = json('data/destinos/salida_sin_alojamiento.json')

if (PARTES.includes('datos')) {
  console.log('1. El redondeo y los datos')
  for (const [de, a] of [['10:13', '10:00'], ['8:27', '8:15'], ['9:46', '9:45'], ['09:00', '9:00'], ['14:59', '14:45']]) debe(horaAlCuarto(de) === a, 'al-cuarto', `${de} → ${horaAlCuarto(de)}`)
  debe(alCuarto(0) === 0 && alCuarto(14) === 0 && alCuarto(15) === 15, 'al-cuarto-min', 'siempre hacia abajo')
  debe(lanza.destination_config.zona_salida_por_defecto === salida.lanzarote.zona && salida.lanzarote.nombre === 'Arrecife', 'salida-por-defecto', `el motor y la app salen del mismo sitio (${salida.lanzarote.zona})`)
  // (Regla común: todo destino en coche tiene que decir su salida por defecto en los dos sitios.)
  for (const f of fs.readdirSync('data/pipeline_v2').filter((x) => x.endsWith('.json'))) {
    const d = json(`data/pipeline_v2/${f}`)
    if (d.destination_config?.medio !== 'coche') continue
    const id = f.replace('.json', '')
    debe(Boolean(d.destination_config.zona_salida_por_defecto) && d.destination_config.zona_salida_por_defecto === salida[id]?.zona, `salida-${id}`, `${id}: destino en coche con su salida por defecto en los dos sitios`)
  }
}

if (PARTES.includes('motor')) {
  console.log('2. Lanzarote sin zona: todo desde Arrecife (el motor)')
  const manual = (n) => ({ day_number: n, title: 'manual', stops: [] })
  const dia = (total, n, inicio, options) => buildCocheDay(lanza, 'lanzarote', { totalDays: total, dayNumber: n, dateRangeStartIso: inicio, experiencesPositive: [], options, buildManualDay: manual })
  const coche = crearCoche(cocheDataFor('lanzarote'))
  const huella = (d) => JSON.stringify({ stops: d.stops.map((s) => [s.name, s.suggested_time, s.duration_minutes]), ida: d.coche?.ida, vuelta: d.coche?.vuelta, min: d.coche?.coche_min, zona: d.coche?.zona?.id, ll: d.llegada_ll ?? null })
  const idDe = new Map(lanza.places.map((p) => [p.name, p.id]))
  const casos = [
    { nombre: 'sin vuelos, sin pase', total: 6, inicio: '2026-11-08', extra: {} },
    { nombre: 'sin vuelos, con pase', total: 8, inicio: '2026-11-08', extra: { pase: true } },
    { nombre: 'con vuelos', total: 6, inicio: '2026-11-08', extra: { pase: true, llegada: { hora: '08:25', medio: 'avion' }, vuelta: { hora: '19:40', modo: 'flight' } } },
    { nombre: 'vuelos en julio', total: 7, inicio: '2027-07-13', extra: { pase: true, llegada: { hora: '12:00', medio: 'avion' }, vuelta: { hora: '15:00', modo: 'flight' } } },
  ]
  const vistos = new Set()
  for (const c of casos) {
    let dias = 0
    for (let n = 1; n <= c.total; n++) {
      const sin = dia(c.total, n, c.inicio, { coche: 'alquiler', ...c.extra })
      const con = dia(c.total, n, c.inicio, { coche: 'alquiler', ...c.extra, zona: 'arrecife' })
      if (!sin?.coche?.activo) continue
      dias++
      vistos.add(sin.dia_id)
      debe(sin.coche.zona.id === 'arrecife' && sin.coche.desde === 'zona_por_defecto', 'desde-arrecife', `${c.nombre} día ${n} (${sin.dia_id}): zona ${sin.coche.zona.id}`, true)
      // Sin zona es lo mismo que elegir Arrecife: paradas, horas y coche. (Sin pase la zona elegida no cuenta: también Arrecife.)
      debe(huella(sin) === huella(con), 'igual-que-arrecife', `${c.nombre} día ${n} (${sin.dia_id}): sin zona = zona Arrecife`, true)
      const primera = idDe.get(sin.stops[0]?.place_name)
      if (primera && !sin.coche.ida.desde_aeropuerto && coche.tiene(primera)) debe(sin.coche.ida.minutos === coche.min('arrecife', primera), 'ida-desde-arrecife', `${c.nombre} día ${n} (${sin.dia_id}): ida ${sin.coche.ida.minutos} min = tabla ${coche.min('arrecife', primera)}`, true)
      if (sin.return_day?.tarjeta) debe(/Sal hacia el aeropuerto a las \d{2}:(00|15|30|45) /.test(sin.return_day.tarjeta.texto), 'vuelta-al-cuarto', sin.return_day.tarjeta.texto)
    }
    debe(dias > 0, 'hay-dias', `${c.nombre}: ${dias} días en coche comprobados (${diasCoche(lanza, 'lanzarote', { totalDays: c.total, dateRangeStartIso: c.inicio, options: { coche: 'alquiler', ...c.extra } }).join(',')})`)
  }
  debe(vistos.has('DG') && vistos.has('LL') && vistos.has('V'), 'tipos-de-dia', `entre ellos la excursión, la llegada y la vuelta (${[...vistos].join(' ')})`)
  const conZona = dia(6, 2, '2026-11-08', { pase: true, coche: 'alquiler', zona: 'playa_blanca' })
  debe(conZona.coche.zona.id === 'playa_blanca' && conZona.coche.desde === 'zona', 'con-zona', 'con zona elegida se sigue contando desde ella')
}

let motor = null
if (PARTES.includes('linea')) {
  console.log('3. La línea «Sal de… a las…» (Roma andando, Lanzarote en coche)')
  motor = await arrancarMotor()
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v103b-'))
  const out = path.join(tmp, 'm.mjs')
  await build({
    stdin: { contents: "export * from './src/lib/horaDeSalir'; export * from './src/lib/migrarSalidaPorDefecto'; export { datosDeLaSalida } from './src/components/route/hoy/v2/VueltaH14'", resolveDir: process.cwd(), loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', BASE_URL: '/', VITE_SUPABASE_URL: 'http://sin-red.invalid', VITE_SUPABASE_ANON_KEY: 'sin-clave', VITE_MAPBOX_TOKEN: '' }) },
    loader: { '.css': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'text', '.mp3': 'empty', '.woff2': 'empty' },
    banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(pathToFileURL(path.resolve('package.json')).href)});` },
  })
  const M = await import(pathToFileURL(out).href)
  const zonas = (d) => d.destination_config.zonas_alojamiento
  const colocacion = (await (await fetch('/api/destination-places', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: 'Lanzarote' }) })).json()).colocacion
  const tabla = colocacion.coche
  const metros = (a, b) => { const r = Math.PI / 180; const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r); const y = (b.lat - a.lat) * r; return Math.sqrt(x * x + y * y) * 6371000 }
  const caso = (destino, extra = {}) => ({ id: `v103b-${destino}`, destino, dias: 6, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: null, coche: destino === 'Lanzarote' ? 'alquiler' : null, ...extra })
  const linea = (ruta, day, selections = {}, z = null) => M.salidaDelDia({ route: ruta, day, selections, zonas: zonas(ruta.destination === 'Roma' ? roma : lanza), coche: z })
  const cuenta = (ruta, day, selections = {}, z = null) => M.cuentaDeSalida({ route: ruta, day, selections, zonas: zonas(ruta.destination === 'Roma' ? roma : lanza), coche: z })
  const conHotel = (ruta) => ({ [ruta.days[0].id]: { name: 'Hotel de prueba' } })

  // ── Roma, andando ──
  const r = (await generar(motor, caso('Roma', { excursion: 'excursion', llegada: '10:00', vuelta: '20:30' }))).ruta
  const hotel = { ...r, accommodationZone: 'trastevere' }
  let conLinea = 0
  const tabla2 = []
  for (const [i, day] of hotel.days.entries()) {
    const s = linea(hotel, day, conHotel(hotel))
    const primera = M.primeraParadaDelDia(day)
    tabla2.push(`D${i + 1} ${primera?.time ?? '-'}→${s?.hora ?? 'sin línea'}`)
    const excursion = day.dayType === 'excursion' || day.interruptor?.mode === 'excursion'
    if (i === 0) debe(s === null, 'roma-llegada', 'el día de llegada, sin línea')
    else if (excursion) debe(s === null, 'roma-excursion', `D${i + 1} de excursión, sin línea`)
    else if (!primera) debe(s === null, 'roma-sin-paradas', `D${i + 1} sin paradas, sin línea`)
    else {
      conLinea++
      const paseo = Math.max(1, Math.round(metros({ lat: 41.8896, lng: 12.4698 }, primera.coordinates) / 80))
      debe(s?.min === alCuarto(hm(primera.time) - paseo) && s.min % 15 === 0 && s.texto === `Sal de tu alojamiento a las ${s.hora}`, `roma-D${i + 1}`, `«${s?.texto}» (primera ${primera.time} ${primera.name}, ${paseo} min a pie)`)
    }
  }
  debe(conLinea >= 2 && hotel.days.some((d) => d.dayType === 'excursion' || d.interruptor?.mode === 'excursion'), 'roma-casos', tabla2.join(' · '))
  const ultimo = hotel.days[hotel.days.length - 1]
  if (ultimo.isReturnLeg) {
    debe(linea(hotel, { ...ultimo, stops: [] }, conHotel(hotel)) === null, 'vuelta-sin-paradas', 'el día de vuelta sin paradas, sin línea')
    debe(Boolean(linea(hotel, { ...ultimo, stops: hotel.days[1].stops }, conHotel(hotel))), 'vuelta-con-paradas', 'el día de vuelta con paradas, con línea')
    debe(linea({ ...hotel, departureFlightTime: '09:00' }, { ...ultimo, stops: hotel.days[1].stops }, conHotel(hotel)) === null, 'vuelta-ya-en-el-aeropuerto', 'con el vuelo a las 9:00 las paradas de después ya no dan línea')
  }
  debe(hotel.days.slice(1).every((d) => linea(r, d) === null), 'roma-sin-alojamiento', 'sin alojamiento ni zona en Roma, ningún día lleva línea')
  const soloZona = cuenta(hotel, hotel.days[1])
  debe(linea(hotel, hotel.days[1]) === null && soloZona?.origen.de === 'de Trastevere', 'roma-solo-zona', `solo con zona: sin línea; por dentro ${soloZona?.origen.de} a las ${soloZona?.hora}`)
  const centro = cuenta({ ...r, accommodationZone: 'centro' }, r.days[1])
  debe(linea({ ...r, accommodationZone: 'centro' }, r.days[1]) === null && centro?.origen.de === 'del centro', 'roma-zona-centro', `sin línea; por dentro ${centro?.origen.de}`)

  // ── Lanzarote, en coche ──
  for (const [nombre, zona, pase] of [['sin nada', null, false], ['con zona y hotel', 'costa_teguise', true]]) {
    const l = (await generar(motor, caso('Lanzarote', { zona }))).ruta
    const sel = pase ? conHotel(l) : {}
    const de = zona ? 'del alojamiento' : 'de Arrecife'
    const origen = tabla.puntos.findIndex((p) => p.id === (zona ?? 'arrecife'))
    let n = 0
    const resumen = []
    for (const [i, day] of l.days.entries()) {
      // Con alojamiento, la línea (menos el día de llegada); sin él, ninguna y se mide la cuenta por dentro.
      const vista = linea(l, day, sel, tabla)
      const s = cuenta(l, day, sel, tabla)
      debe(pase && i > 0 && s ? vista?.hora === s.hora && vista.texto === `Sal de tu alojamiento a las ${s.hora}` : vista === null, `lanza-${nombre}-linea`, `D${i + 1}: «${vista?.texto ?? 'sin línea'}»`, true)
      const primera = M.primeraParadaDelDia(day)
      if (day.dayType === 'excursion') { debe(s === null, `lanza-${nombre}-excursion`, `D${i + 1} de excursión, sin línea`); continue }
      if (!primera) continue
      n++
      resumen.push(`D${i + 1} ${primera.time}→${s?.hora}`)
      const ida = day.coche.ida
      debe(day.coche.zona.id === (zona ?? 'arrecife'), `lanza-${nombre}-zona`, `D${i + 1}: coche desde ${day.coche.zona.id}`, true)
      debe(Boolean(s) && s.origen.de === de && s.min % 15 === 0 && s.min <= hm(primera.time) - ida.minutos && s.min >= alCuarto(hm(ida.salir)) - 15, `lanza-${nombre}-D${i + 1}`, `«${s?.texto}» (primera ${primera.time}, ${ida.minutos} min en coche, el motor ${ida.salir})`, true)
      debe(tabla.min[origen][tabla.puntos.findIndex((p) => !p.zona && metros(p, ida.destino) < 5)] === ida.minutos, `lanza-${nombre}-ida`, `D${i + 1}: la línea «En coche» sale de ${zona ?? 'arrecife'} (${ida.minutos} min)`, true)
    }
    debe(n >= 3, `lanza-${nombre}`, `${de}: ${resumen.join(' · ')}`)
  }

  // ── Un viaje ya creado sin zona (guardaba la zona lejana) ──
  const viejo = (await generar(motor, caso('Lanzarote', { zona: 'playa_blanca' }))).ruta
  const antiguo = { ...viejo, accommodationZone: undefined, days: viejo.days.map((d) => (d.coche ? { ...d, coche: { ...d.coche, desde: 'zona_mas_lejana' } } : d)) }
  const nuevo = M.conSalidaPorDefecto(antiguo, tabla, '2027-01-01')
  const paradas = (x) => JSON.stringify(x.days.map((d) => d.stops.map((s) => [s.id, s.name, s.time, s.durationMinutes])))
  debe(nuevo !== antiguo && nuevo.days.filter((d) => d.coche?.activo).every((d) => d.coche.zona.id === 'arrecife'), 'migrar-zona', 'un viaje ya creado pasa a contar desde Arrecife')
  debe(paradas(nuevo) === paradas(antiguo), 'migrar-paradas', 'sin mover, quitar ni cambiar la hora de ninguna parada')
  debe(M.conSalidaPorDefecto(nuevo, tabla, '2027-01-01') === nuevo, 'migrar-una-vez', 'la segunda vez no cambia nada')
  debe(M.conSalidaPorDefecto(antiguo, tabla, '2028-01-01') === antiguo, 'migrar-pasados', 'un día ya pasado no se toca')
  const visto = { ...antiguo, days: antiguo.days.map((d) => ({ ...d, stops: d.stops.map((s) => ({ ...s, checkedInAt: '2027-05-03T10:00:00Z' })) })) }
  debe(M.conSalidaPorDefecto(visto, tabla, '2027-01-01').days.every((d, i) => d.stops.length === 0 || d === visto.days[i]), 'migrar-vistos', 'un día con algo visto no se toca')
  debe(M.conSalidaPorDefecto({ ...antiguo, accommodationZone: 'playa_blanca' }, tabla, '2027-01-01').days.every((d) => !d.coche || d.coche.zona.id === 'playa_blanca'), 'migrar-con-zona', 'con zona elegida no se toca')

  // ── «Sal hacia el aeropuerto», al cuarto ──
  const vuelta = { id: 'V', dayNumber: 6, isReturnLeg: true, stops: [], coche: { activo: true, vuelta: { al_aeropuerto: true, sale: '14:52', minutos: 23, limite_t1: '15:30' } } }
  const d = M.datosDeLaSalida({ route: { destination: 'Lanzarote', departureFlightTime: '18:00' }, day: vuelta, mitad: { mode: 'avion', hora: '18:00', point: null }, info: { medios: {}, zonas: [] }, tren: null })
  debe(d.hasta === '14:45' && d.hastaExacta === '14:52' && d.trayectoMin === 23, 'aeropuerto-al-cuarto', `14:52 → ${d.hasta} (para saber si caben las paradas, ${d.hastaExacta})`)
  fs.rmSync(tmp, { recursive: true, force: true })
  motor.limpiar()
}

if (PARTES.includes('app')) {
  console.log('4. En la app: la misma línea en DÍAS y en HOY (un Chrome cada vez)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
  for (const [lanzarote, nombre, zona] of [[false, 'roma', 'trastevere'], [true, 'lanzarote_zona', 'costa_teguise'], [true, 'lanzarote_sin_nada', null]]) {
    const v = await abrirViaje(lanzarote)
    const { a, ev, montar, dia } = v
    try {
      await ev(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); r.accommodationZone = ${zona ? `'${zona}'` : 'undefined'}; window.__base = JSON.stringify(r); return true })()`)
      const conAloj = nombre !== 'lanzarote_sin_nada'
      await montar({ iso: dia(2), min: 7 * 60, setup: conAloj ? "st.setState({ accommodationSelections: { [r.days[0].id]: { name: 'Hotel de prueba' } } })" : "st.setState({ accommodationSelections: {} })" })
      await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
      const leerLinea = () => a.evaluar("(() => { const l = [...document.querySelectorAll('[data-sal-del-alojamiento]')].filter((e) => e.offsetParent); return { n: l.length, t: l[0] ? (l[0].querySelector('[data-sal-texto]') ? l[0].querySelector('[data-sal-texto]').innerText.trim() + ' ' + l[0].getAttribute('data-sal-del-alojamiento') : l[0].innerText) : '', casa: /Sal de casa/i.test(document.body.innerText), dorados: 0 } })()")
      let hoy = await leerLinea()
      for (let i = 0; i < (conAloj ? 15 : 3) && hoy.n === 0; i++) { await a.esp(700); hoy = await leerLinea() }
      await a.esp(1500)
      hoy = await leerLinea()
      debe((conAloj ? hoy.n === 1 && /^Sal de tu alojamiento a las \d{1,2}:(00|15|30|45)$/.test(hoy.t) : hoy.n === 0) && !hoy.casa, `hoy-${nombre}`, `HOY: «${hoy.t}» (líneas ${hoy.n}, «Sal de casa» ${hoy.casa})`)
      if (CAPTURAS) await a.captura(`${DIR}/hoy_${nombre}.jpg`, 80)
      const id = await ev(`${R}.getState().route.days[1].id`)
      await ev(`(${R}.getState().setActiveDayId('${id}'), ${R}.getState().setMode('days'), true)`)
      await a.esp(2500)
      let dias = await leerLinea()
      for (let i = 0; i < (conAloj ? 15 : 3) && dias.n === 0; i++) { await a.esp(700); dias = await leerLinea() }
      debe(dias.n === hoy.n && dias.t === hoy.t && !dias.casa, `dias-${nombre}`, `DÍAS: «${dias.t}», la misma que en HOY`)
      await a.evaluar("(() => { document.querySelector('[data-sal-del-alojamiento]')?.scrollIntoView({ block: 'center' }); return true })()")
      await a.esp(900)
      if (CAPTURAS) await a.captura(`${DIR}/dias_${nombre}.jpg`, 80)
      // El primer día (llegada o no): con hora de vuelo, sin línea.
      await ev(`(${R}.setState((s) => ({ route: { ...s.route, arrivalFlightTime: '10:00' } })), ${R}.getState().setActiveDayId(${R}.getState().route.days[0].id), true)`)
      await a.esp(2000)
      debe((await leerLinea()).n === 0, `llegada-${nombre}`, 'el día de llegada, sin línea')
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\npruebaV103b: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)
