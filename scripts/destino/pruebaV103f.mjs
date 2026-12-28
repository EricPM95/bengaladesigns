// V103f (respuestas de Eric): una entrada reservada a última hora remata el día (la Cúpula a las 18:00 acaba en el Vaticano); ninguna línea de salir sin hotel; la hora de la excursión exacta (lo que se redondea es la
// salida); en HOY la línea se va al marcar la primera parada y en DÍAS se queda; «Presumir de mi colección» con las cifras de «Mis logros»; «Alojamientos»; las dos hojas en Geist. Roma y Lanzarote. Sin Supabase real.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV103f.mjs
//   PARTES=codigo,motor,excursion,app   CAPTURAS=1 deja las capturas en docs/dias/V103f_capturas/.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'

const PARTES = (process.env.PARTES ?? 'codigo,motor,excursion,app').split(',')
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V103f_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
let ok = 0
const fallos = []
const debe = (cond, clave, texto, callado = false) => {
  if (cond) ok++
  else fallos.push(`${clave}: ${texto}`)
  if (!cond || !callado) console.log(`  ${cond ? 'ok   ' : 'FALLA'} [${clave}] ${texto}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const copia = (x) => JSON.parse(JSON.stringify(x))

if (PARTES.includes('codigo')) {
  console.log('1. Nombres, cifras y letra')
  const panel = leer('src/components/route/ExplorePanel.tsx')
  debe(/label: 'Alojamientos'/.test(panel) && !/label[=:] ?\{?[^\n]*'Hoteles'/.test(panel), 'alojamientos', 'la tarjeta de EXPLORAR se llama «Alojamientos»')
  const presumir = leer('src/components/logros/pantallas/TarjetaParaPresumir.tsx')
  const escaparates = leer('src/components/logros/pantallas/todos/Escaparates.tsx')
  debe(/<RejillaDeCifras g=\{g\} \/>/.test(presumir) && (escaparates.match(/<RejillaDeCifras g=\{g\} \/>/g) ?? []).length === 1, 'presumir-misma-pieza', '«Presumir» y la cabecera usan la misma pieza de cifras')
  for (const [f, textos] of [['src/components/logros/companero/Companero.tsx', ['¿Estabais juntos?', 'Lo que conseguisteis juntos']], ['src/components/logros/reclamar/Reclamar.tsx', ['¿De qué sitio es esta foto?', 'fraseDelResumen(s.pedazos', 'data-reclamar="progreso"']]]) {
    const lineas = leer(f).split('\n')
    for (const t of textos) {
      const i = lineas.findIndex((l) => l.includes('data-titulo-de-hoja') && (l.includes(t) || l.includes('tituloDeHoja')) && l.includes(t))
      debe(i >= 0 && /tituloDeHoja\(/.test(lineas[i]), 'geist', `«${t}» con la letra de las hojas (Geist)`)
    }
  }
}

if (PARTES.includes('motor')) {
  console.log('2. Una entrada a última hora remata el día (Roma andando, Lanzarote en coche)')
  const motor = await arrancarMotor()
  const C = motor.cliente
  const fechaDe = (n) => new Date(Date.parse('2027-05-03T12:00:00Z') + (n - 1) * 86400000).toISOString().slice(0, 10)
  const caso = (destino, extra = {}) => ({ id: `v103f-${destino}`, destino, dias: 3, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: null, coche: destino === 'Lanzarote' ? 'alquiler' : null, ...extra })
  const rutas = {}
  for (const d of ['Roma', 'Lanzarote']) {
    rutas[d] = (await generar(motor, caso(d))).ruta
    await C.cargaDatosDeHorario(d)
    await C.fetchDestinationPlaces(d)
  }
  let n = 0
  const reservar = async (destino, dia, sitio, hora) => {
    const ruta = copia(rutas[destino])
    const day = ruta.days[dia - 1]
    C.useRouteStore.setState({ destination: destino, route: ruta, reservations: [], rentalVehicleBooking: null })
    const id = `v103f-${n++}`
    // Como [Añadir otra reserva]: el sitio entra en el día elegido y después se guarda la reserva.
    if (!day.stops.some((x) => x.name === sitio)) {
      const place = (await C.fetchDestinationPlaces(destino)).places.find((p) => p.name === sitio)
      C.anadirComoPrimeraParada(day.id, { nombre: sitio, place, fotoNombre: sitio }, { id, name: sitio, placeNames: [sitio], time: hora })
    }
    C.useRouteStore.getState().addReservation({ id, kind: 'entrada', refId: sitio, name: sitio, placeNames: [sitio], dateIso: fechaDe(dia), dayNumber: dia, time: hora, attached: true })
    await new Promise((r) => setTimeout(r, 1000))
    return { antes: rutas[destino].days[dia - 1], queda: C.useRouteStore.getState().route.days[dia - 1] }
  }
  const deDia = (d) => d.stops.filter((x) => !x.isNightExperience && !x.isNightView)
  const resumen = (d) => d.stops.map((x) => `${x.time} ${x.name}`).join(' | ')
  const faltan = (a, b) => a.stops.filter((x) => !b.stops.some((y) => y.name === x.name)).map((x) => x.name)
  const enOrden = (d) => deDia(d).filter((x) => !x.passThrough).every((x, i, a) => i === 0 || x.time >= a[i - 1].time)

  const centro = rutas.Roma.days.find((d) => d.stops.some((x) => x.name === 'Panteón') && d.stops.some((x) => x.name === 'Piazza Navona'))
  debe(Boolean(centro), 'hay-centro', `día del centro: ${centro?.dayNumber}`)
  const cupula = await reservar('Roma', centro.dayNumber, 'Cúpula de San Pedro', '18:00')
  const dia = deDia(cupula.queda)
  debe(dia.at(-1)?.name === 'Cúpula de San Pedro' && dia.at(-1)?.time === '18:00', 'cupula-remata', `la Cúpula a las 18:00 es lo último del día: ${resumen(cupula.queda)}`)
  debe(faltan(cupula.antes, cupula.queda).length === 0 && enOrden(cupula.queda), 'cupula-nada-se-pierde', `no desaparece nada y las horas van en orden (faltan: ${faltan(cupula.antes, cupula.queda).join(', ')})`)
  // (El horario partido: la visita cabe entera en uno de sus tramos.)
  const horarios = JSON.parse(leer('data/pipeline_v2/roma.json')).places
  const hm = (h) => Number(h.split(':')[0]) * 60 + Number(h.split(':')[1])
  const cortadas = dia.filter((x) => !x.reservedId && !x.passThrough && x.visitMode !== 'fuera').filter((x) => {
    const tramos = String(horarios.find((p) => p.name === x.name)?.schedule ?? '').split(',').map((t) => /(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/.exec(t)).filter(Boolean)
    return tramos.length > 1 && !tramos.some((t) => hm(x.time) >= hm(t[1]) && hm(x.time) + (x.durationMinutes || 15) <= hm(t[2]))
  })
  debe(cortadas.length === 0, 'horario-partido', `ninguna visita cae en el cierre de mediodía (${cortadas.map((x) => `${x.time} ${x.name}`).join(', ')})`)

  // Lanzarote, la misma regla: tras la reserva de la tarde no se vuelve a la zona de antes (solo el atardecer, a la hora del sol).
  for (const [d, sitio] of [[1, 'Fundación César Manrique'], [2, 'Jameos del Agua']]) {
    const r = await reservar('Lanzarote', d, sitio, '17:00')
    const lista = deDia(r.queda)
    const i = lista.findIndex((x) => x.name === sitio)
    const despues = lista.slice(i + 1).filter((x) => !/^Atardecer/.test(x.name))
    debe(lista[i]?.time === '17:00' && despues.length === 0 && faltan(r.antes, r.queda).length === 0, 'lanzarote-remata', `«${sitio}» a las 17:00 remata el día ${d} y no se pierde nada: ${resumen(r.queda)}`)
  }
  // Una reserva a media mañana no remata: el día sigue después de ella.
  const temprano = await reservar('Roma', centro.dayNumber, 'Panteón', '11:00')
  debe(deDia(temprano.queda).at(-1)?.name !== 'Panteón' && faltan(temprano.antes, temprano.queda).length === 0, 'manana-no-remata', `a las 11:00 no remata: ${resumen(temprano.queda)}`)

  console.log('3. Sin hotel no hay línea de salir, con zona o sin ella')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v103f-'))
  const out = path.join(tmp, 'm.mjs')
  await build({
    stdin: { contents: "export * from './src/lib/horaDeSalir'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', jsx: 'automatic',
    define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', BASE_URL: '/', VITE_SUPABASE_URL: 'http://sin-red.invalid', VITE_SUPABASE_ANON_KEY: 'sin-clave', VITE_MAPBOX_TOKEN: '' }) },
    loader: { '.css': 'empty', '.png': 'empty', '.jpg': 'empty', '.svg': 'text', '.mp3': 'empty', '.woff2': 'empty', '.wasm': 'empty' },
    banner: { js: `import { createRequire as __cr } from 'node:module'; const require = __cr(${JSON.stringify(pathToFileURL(path.resolve('package.json')).href)});` },
  })
  const M = await import(pathToFileURL(out).href)
  for (const [destino, zona] of [['Roma', 'trastevere'], ['Lanzarote', 'costa_teguise'], ['Lanzarote', null]]) {
    const datos = JSON.parse(leer(`data/pipeline_v2/${destino.toLowerCase()}.json`))
    const ruta = { ...rutas[destino], accommodationZone: zona ?? undefined }
    const con = ruta.days.map((day) => M.salidaDelDia({ route: ruta, day, selections: {}, zonas: datos.destination_config.zonas_alojamiento, coche: null }))
    debe(con.every((s) => s === null), 'sin-hotel', `${destino}${zona ? ` con zona ${zona}` : ' sin zona'}: ningún día lleva «Sal de… a las…»`)
  }
  fs.rmSync(tmp, { recursive: true, force: true })
  motor.limpiar()
}

if (PARTES.includes('excursion')) {
  console.log('4. La hora de la excursión, exacta; lo que se redondea es la salida')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v103f-ex-'))
  const out = path.join(tmp, 'e.mjs')
  await build({ stdin: { contents: "export * from './src/lib/excursionHoy.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  const M = await import(pathToFileURL(out).href)
  const dg = JSON.parse(leer('data/dias/lanzarote/listas.json')).dias.DG
  const base = { nombre: 'La Graciosa', medio: 'barco', dia: dg, coche: { activo: true, ida: { minutos: 31, km: 30, salir: '08:52' }, vuelta: { minutos: 31, km: 30 } }, unidas: [], dateIso: '2027-05-04', ahoraMin: 7 * 60, gps: 'sin', gpsEnSalida: false, estado: { ...M.ESTADO_VACIO } }
  const cajas = (e) => M.cajasPorTuCuenta(e, M.pasosDeLaExcursion(e))
  const caja = (e, d) => cajas(e).find((c) => c.dato === d)
  debe(caja(base, 'transporte')?.grande === '10:00' && caja(base, 'salida')?.grande === '8:45', 'sin-billete', `ferry ${caja(base, 'transporte')?.grande}, salida ${caja(base, 'salida')?.grande} (8:52 hacia abajo)`)
  const billete = { id: 'f', kind: 'ferry', time: '9:32', origen: 'Órzola', returnTime: null, attached: true }
  const con = { ...base, unidas: [billete] }
  debe(caja(con, 'transporte')?.grande === '9:32' && caja(con, 'salida')?.grande === '8:15', 'billete-9-32', `el ferry a su hora exacta (${caja(con, 'transporte')?.grande}); salir ${caja(con, 'salida')?.grande} (8:52 − 28 min = 8:24, hacia abajo)`)
  const tren = { ...base, medio: 'tren', dia: null, coche: null, unidas: [{ id: 't', kind: 'tren', time: '9:32', origen: 'Roma Termini', returnTime: '11:01', attached: true }] }
  debe(caja(tren, 'salida')?.grande === '9:32' && caja(tren, 'llegada')?.grande === '11:01', 'roma-tren', `en Roma (tren) las horas del billete, exactas: ${cajas(tren).map((c) => `${c.etiqueta} ${c.grande}`).join(' · ')}`)
  fs.rmSync(tmp, { recursive: true, force: true })
}

if (PARTES.includes('app')) {
  console.log('5. En HOY la línea se va al marcar la primera parada; en DÍAS no sale, V130c (un Chrome cada vez)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const [lanzarote, nombre, zona] of [[false, 'roma', 'trastevere'], [true, 'lanzarote', 'costa_teguise']]) {
    const v = await abrirViaje(lanzarote)
    const { a, ev, montar, dia } = v
    try {
      await ev(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); r.accommodationZone = '${zona}'; window.__base = JSON.stringify(r); return true })()`)
      const leerLinea = () => a.evaluar("(() => { const l = [...document.querySelectorAll('[data-sal-del-alojamiento]')].filter((e) => e.offsetParent); return { n: l.length, t: l[0] ? (l[0].querySelector('[data-sal-texto]') ? l[0].querySelector('[data-sal-texto]').innerText.trim() + ' ' + l[0].getAttribute('data-sal-del-alojamiento') : l[0].innerText) : '' } })()")
      const hoy = async (espera) => {
        let l = await leerLinea()
        for (let i = 0; i < 15 && l.n !== espera; i++) { await a.esp(700); l = await leerLinea() }
        await a.esp(1200)
        return leerLinea()
      }
      const conHotel = "st.setState({ accommodationSelections: { [r.days[0].id]: { name: 'Hotel de prueba' } } })"
      await montar({ iso: dia(2), min: 7 * 60, setup: conHotel })
      await ev("(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().cerrar(); return true })()")
      const sin = await hoy(1)
      debe(sin.n === 1, `hoy-con-hotel-${nombre}`, `sin nada marcado: «${sin.t}»`)
      if (CAPTURAS) await a.captura(`${DIR}/hoy_${nombre}_antes.jpg`, 80)
      await montar({ iso: dia(2), min: 11 * 60, marcar: 2, hechas: 1, setup: conHotel })
      const marcada = await hoy(0)
      const vistas = await ev(`${R}.getState().route.days[1].stops.filter((s) => s.checkedInAt).length`)
      debe(vistas === 1 && marcada.n === 0, `hoy-marcada-${nombre}`, `con la primera parada marcada (${vistas}), en HOY no sale (líneas ${marcada.n})`)
      if (CAPTURAS) await a.captura(`${DIR}/hoy_${nombre}_marcada.jpg`, 80)
      await ev(`(${R}.getState().setActiveDayId(${R}.getState().route.days[1].id), ${R}.getState().setMode('days'), true)`)
      // (V130c) «Sal de tu alojamiento a las…» ya no sale en DÍAS (cambia la V103e); en HOY sí (comprobado arriba). Se espera a que DÍAS esté pintado.
      for (let i = 0; i < 15 && !(await a.evaluar("Boolean(document.querySelector('[data-cifras-dia], [data-dia-abierto], [data-stop-id]'))")); i++) await a.esp(700)
      const enDias = await hoy(0)
      debe((await ev(`${R}.getState().mode`)) === 'days' && enDias.n === 0, `dias-no-sale-${nombre}`, `en DÍAS ya no sale la hora de salir (líneas ${enDias.n}: «${enDias.t}»)`)
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\npruebaV103f: ${ok} bien, ${fallos.length} fallos`)
for (const f of fallos) console.log('  - ' + f)
process.exit(fallos.length ? 1 : 0)
