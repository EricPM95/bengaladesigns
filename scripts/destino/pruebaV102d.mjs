// V102d · «EN COCHE» SIN MÁS PREGUNTAS Y EL BUSCADOR DE ORIGEN (docs/dias/DECISIONES_V102d.md).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV102d.mjs [codigo|flujo|app]
//   `codigo` y `flujo` no abren ningún navegador. `app` crea viajes enteros (un Chrome, cerrado al acabar). CAPTURAS=1 guarda las capturas en docs/dias/V102d_capturas/.
// Nada habla con Mapbox ni con Supabase: las respuestas de Mapbox son las guardadas en `_v102d_mapbox.json` y el transporte de Lanzarote se simula dentro de la página.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto = '') => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 600))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
const CAP = process.env.CAPTURAS ? 'docs/dias/V102d_capturas' : null
if (CAP) fs.mkdirSync(CAP, { recursive: true })
const FIXTURAS = JSON.parse(leer('scripts/destino/_v102d_mapbox.json')).busquedas

async function empaquetar(contenido) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v102d-'))
  const salida = path.join(dir, 'r.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'silent', define: { 'import.meta.env': '{"VITE_MAPBOX_TOKEN":"x"}' } })
  return { M: await import(pathToFileURL(salida).href), limpiar: () => fs.rmSync(dir, { recursive: true, force: true }) }
}

/* ═══ 1. El buscador de origen (sin Mapbox: sus respuestas guardadas) ═══ */
if (va('codigo')) {
  console.log('1. El buscador de origen')
  const { M, limpiar } = await empaquetar("export { searchCities, searchPlaces } from './src/lib/mapboxGeocoding'")
  const pedidas = []
  const original = globalThis.fetch
  globalThis.fetch = async (u) => {
    const url = new URL(String(u))
    const texto = decodeURIComponent(url.pathname.split('/').pop().replace(/\.json$/, ''))
    pedidas.push({ texto, tipos: url.searchParams.get('types'), limite: url.searchParams.get('limit') })
    const tipos = url.searchParams.get('types')
    const features = tipos === 'place' ? FIXTURAS[texto] ?? [] : []
    return new Response(JSON.stringify({ features }), { headers: { 'content-type': 'application/json' } })
  }
  const buscar = async (q) => {
    pedidas.length = 0
    const r = await M.searchCities(q)
    return { r, peticiones: pedidas.length, tipos: pedidas.map((p) => p.tipos) }
  }
  const nombres = (r) => r.map((x) => `${x.name} (${x.countryCode})`).join(' · ')
  const todas = {}
  for (const q of Object.keys(FIXTURAS)) todas[q] = await buscar(q)

  for (const [q, primera, pais] of [['barce', 'Barcelona', 'es'], ['roma', 'Roma', 'it'], ['madr', 'Madrid', 'es'], ['las pal', 'Las Palmas de Gran Canaria', 'es'], ['méxi', 'Ciudad de México', 'mx'], ['bilb', 'Bilbao', 'es'], ['sevi', 'Sevilla', 'es'], ['paris', 'París', 'fr'], ['londr', 'Londres', 'gb'], ['tokio', 'Tokio', 'jp'], ['estambul', 'Estambul', 'tr'], ['arrecife', 'Arrecife', 'es'], ['valen', 'València', 'es'], ['ibiza', 'Eivissa', 'es'], ['córdoba', 'Córdoba', 'es'], ['león', 'León', 'es'], ['toledo', 'Toledo', 'es']]) {
    const x = todas[q]
    debe(x.r[0]?.name === primera && x.r[0]?.countryCode === pais, `primera-${q}`, nombres(x.r))
  }
  debe(todas['barce'].r[1]?.name === 'Barcelos' && todas['barce'].r[1]?.countryCode === 'pt', 'barcelona-antes-que-barcelos', nombres(todas['barce'].r))
  debe(!Object.values(todas).some((x) => x.r.some((l) => /^Barceloneta$/i.test(l.name))) || todas['barce'].r.every((l) => l.name !== 'Barceloneta'), 'sin-barceloneta', 'no sale «Barceloneta» en «barce»')
  debe(Object.entries(todas).every(([, x]) => x.peticiones === 1 && x.tipos[0] === 'place'), 'solo-place-y-una-peticion', JSON.stringify(Object.entries(todas).filter(([, x]) => x.peticiones !== 1 || x.tipos[0] !== 'place').map(([q, x]) => [q, x.tipos])))
  debe(Object.values(todas).every((x) => x.r.length <= 5 && x.r.every((l) => l.countryCode && /^[a-z]{2}$/.test(l.countryCode) && l.fullName.split(',').length >= 2)), 'todas-con-pais-y-bandera', 'cada resultado: código de país de dos letras y «Ciudad, País»')
  debe(!Object.values(todas).some((x) => x.r.some((l) => /^aeropuerto/i.test(l.name))), 'sin-aeropuertos', nombres(todas['londr'].r))
  debe(!/region|country/.test(JSON.stringify(pedidas)), 'no-pide-regiones', 'ninguna petición de regiones ni países')
  // Puerto Rico y Guam: Mapbox no da el país; sale por el nombre del territorio. Las ciudades-estado, por su propio nombre.
  const sj = todas['san juan'].r[0]
  debe(sj?.name === 'San Juan' && sj.countryCode === 'pr' && /Puerto Rico$/.test(sj.fullName), 'puerto-rico-con-bandera', JSON.stringify(sj))
  debe(todas['ponce'].r[0]?.countryCode === 'pr' && todas['hagat'].r[0]?.countryCode === 'gu', 'territorios', `${nombres(todas['ponce'].r.slice(0, 1))} · ${nombres(todas['hagat'].r.slice(0, 1))}`)
  for (const [q, codigo] of [['singap', 'sg'], ['hong kong', 'hk'], ['macao', 'mo'], ['mónaco', 'mc'], ['gibraltar', 'gi']]) debe(todas[q].r[0]?.countryCode === codigo, `ciudad-estado-${q}`, nombres(todas[q].r.slice(0, 2)))
  // La tocaya: «tenerife» da Santa Cruz de Tenerife antes que el pueblo de Colombia; y no mueve lo que ya está bien.
  debe(todas['tenerife'].r[0]?.name === 'Santa Cruz de Tenerife' && todas['tenerife'].r[0]?.countryCode === 'es' && todas['tenerife'].r[1]?.name === 'Tenerife', 'tenerife-primero-la-buena', nombres(todas['tenerife'].r))
  for (const q of ['santiago', 'mérida', 'guadalajara', 'cartagena', 'la palma', 'san juan', 'santa cruz', 'palma']) {
    const igual = JSON.stringify(FIXTURAS[q].filter((f) => f.place_type.includes('place') && !/^aeropuerto/i.test(f.text)).slice(0, 1).map((f) => f.text))
    debe(JSON.stringify(todas[q].r.slice(0, 1).map((l) => l.name)) === igual, `no-mueve-${q}`, `${nombres(todas[q].r.slice(0, 2))}`)
  }
  // Los demás usos de la búsqueda no cambian: siguen con `searchPlaces` (dos peticiones: lugares y regiones) y solo el primer paso usa `searchCities`.
  pedidas.length = 0
  await M.searchPlaces('tenerife')
  debe(pedidas.length === 2 && pedidas.some((p) => p.tipos === 'country,region') && pedidas.every((p) => p.limite === '4'), 'searchPlaces-igual', JSON.stringify(pedidas))
  const usos = []
  const recorrer = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) recorrer(p); else if (/\.tsx?$/.test(f.name) && /searchCities/.test(leer(p))) usos.push(p.replace(/\\/g, '/')) } }
  recorrer('src')
  debe(JSON.stringify(usos.sort()) === JSON.stringify(['src/components/trazo/PrimeraPantalla.tsx', 'src/lib/mapboxGeocoding.ts']), 'searchCities-solo-en-el-origen', usos.join(', '))
  const pp = sinComentarios(leer('src/components/trazo/PrimeraPantalla.tsx'))
  debe(/searchCities\(texto/.test(pp) && !/searchPlaces/.test(pp), 'primer-paso-usa-searchCities', 'el buscador del origen')
  globalThis.fetch = original
  limpiar()
}

/* ═══ 2. Las preguntas de «cómo llegas» ═══ */
if (va('flujo')) {
  console.log('2. Las preguntas del transporte')
  const { M, limpiar } = await empaquetar("export { followUp, PREGUNTAR_VEHICULO } from './src/components/trazo/vehicleFlow'\nexport { getCapacityWarning, isCompanionFullyResolved } from './src/lib/companionFlow'\nexport { buildTransportRows } from './src/components/trazo/transportRows'")
  debe(M.PREGUNTAR_VEHICULO === false, 'escondido-no-borrado', 'la constante PREGUNTAR_VEHICULO existe y vale false (con true vuelven las preguntas)')
  const vacio = { vehicle_type: null, vehicle_ownership: null, vehicle_resolved: false, travel_mode: null, travel_pass_confirmed: null }
  const entrada = (arq, opcion, d, extra = {}) => ({ archetype: arq, optionId: opcion, destinationName: d, requiereCoche: false, paseDominante: null, camperOk: true, ...vacio, ...extra })
  /** Lo que haría StepTransport: aplica lo automático hasta que no cambia nada (y falla si da más de dos vueltas: sería un bucle). */
  const asentar = (arq, opcion, d, extra = {}) => {
    let estado = { ...vacio, ...extra }
    let vueltas = 0
    for (; vueltas < 5; vueltas++) {
      const f = M.followUp(entrada(arq, opcion, d, estado))
      if (!f.auto) return { f, estado, vueltas }
      estado = { ...estado, ...f.auto }
    }
    return { f: null, estado, vueltas }
  }
  const PREGUNTA_VEHICULO = /qué tipo de vehículo|camper|autocaravana|llevas tu vehículo|llevas el vehículo|con qué vehículo|propio vehículo|vienes con tu/i
  // Todas las llegadas de todos los tipos de destino, con y sin Camper posible: nunca sale la pregunta del vehículo.
  const malas = []
  for (const arq of ['urbano_clasico', 'roadtrip_exclusivo', 'base_y_excursiones', 'multidestino_tren_o_vuelo']) {
    for (const opcion of ['flight', 'train', 'bus', 'ferry', 'own_vehicle']) {
      for (const d of ['Roma', 'Lanzarote', 'Tenerife']) {
        for (const camperOk of [true, false]) {
          for (const requiereCoche of [false, true]) {
            const { f, vueltas } = asentar(arq, opcion, d, { camperOk, requiereCoche })
            if (!f || vueltas > 2) malas.push(`bucle ${arq}/${opcion}/${d}`)
            else if (f.question && PREGUNTA_VEHICULO.test(f.question.title + f.question.options.map((o) => o.label).join())) malas.push(`${arq}/${opcion}/${d}/${requiereCoche}: ${f.question.title}`)
            if (f && f.cards.some((c) => /Para moverte|Vehículo/.test(c.label) && (opcion === 'own_vehicle' || opcion === 'ferry'))) malas.push(`tarjeta ${arq}/${opcion}/${d}`)
          }
        }
      }
    }
  }
  debe(malas.length === 0, 'nunca-la-pregunta-del-vehiculo', malas.slice(0, 6).join(' | '))

  // Roma (urbano): En coche = coche propio; ferry = sin vehículo; avión, nada.
  let r = asentar('urbano_clasico', 'own_vehicle', 'Roma')
  debe(r.estado.vehicle_ownership === 'own' && r.estado.vehicle_type === 'car' && r.estado.vehicle_resolved === true && !r.f.question, 'roma-en-coche', JSON.stringify(r.estado))
  r = asentar('urbano_clasico', 'ferry', 'Roma')
  debe(r.estado.vehicle_ownership === null && r.estado.vehicle_type === null && r.estado.vehicle_resolved === true && !r.f.question, 'roma-ferry-sin-pregunta', JSON.stringify(r.estado))
  r = asentar('urbano_clasico', 'flight', 'Roma')
  debe(!r.f.question && r.estado.vehicle_resolved === false, 'roma-avion-igual', JSON.stringify(r.estado))
  r = asentar('urbano_clasico', 'flight', 'Roma', { requiereCoche: true })
  debe(/alquilar un coche/.test(r.f.question?.title ?? ''), 'urbano-sin-transporte-publico-igual', r.f.question?.title)
  // Lanzarote (base y excursiones, de coche): avión y ferry de alquiler; En coche, el propio. Base fija siempre.
  for (const [opcion, dueno] of [['flight', 'rental'], ['ferry', 'rental'], ['own_vehicle', 'own']]) {
    r = asentar('base_y_excursiones', opcion, 'Lanzarote', { camperOk: false })
    debe(r.estado.vehicle_ownership === dueno && r.estado.vehicle_type === 'car' && r.estado.vehicle_resolved === true && r.estado.travel_mode === 'base_fija' && !r.f.question && r.f.cards.length === 0, `lanzarote-${opcion}`, JSON.stringify(r.estado))
  }
  // Un destino de base y excursiones que no es de coche: sigue preguntando «¿alquilar?» (avión) y «¿Cómo exploras?»; En coche y ferry no preguntan el vehículo.
  r = asentar('base_y_excursiones', 'flight', 'Tenerife')
  debe(/alquilar un vehículo/.test(r.f.question?.title ?? ''), 'base-avion-sigue-preguntando-alquilar', r.f.question?.title)
  r = asentar('base_y_excursiones', 'flight', 'Tenerife', { vehicle_ownership: 'rental' })
  debe(r.estado.vehicle_type === 'car' && r.estado.vehicle_resolved === true && /explorar/.test(r.f.question?.title ?? ''), 'base-alquilar-sin-camper', `${JSON.stringify(r.estado)} ${r.f.question?.title}`)
  r = asentar('base_y_excursiones', 'own_vehicle', 'Tenerife')
  debe(r.estado.vehicle_ownership === 'own' && /explorar/.test(r.f.question?.title ?? ''), 'base-en-coche-pregunta-solo-como-explorar', `${JSON.stringify(r.estado)} ${r.f.question?.title}`)
  r = asentar('base_y_excursiones', 'ferry', 'Tenerife')
  debe(r.estado.vehicle_resolved === true && /explorar/.test(r.f.question?.title ?? ''), 'base-ferry-pregunta-solo-como-explorar', `${JSON.stringify(r.estado)} ${r.f.question?.title}`)
  // roadtrip: siempre coche (propio en «En coche», de alquiler en avión y ferry).
  for (const [opcion, dueno] of [['own_vehicle', 'own'], ['flight', 'rental'], ['ferry', 'rental']]) {
    r = asentar('roadtrip_exclusivo', opcion, 'Islandia')
    debe(r.estado.vehicle_ownership === dueno && r.estado.vehicle_type === 'car' && !r.f.question, `roadtrip-${opcion}`, JSON.stringify(r.estado))
  }
  // «Continuar» se habilita con lo asentado (misma regla que StepTransport).
  const { M: T, limpiar: l2 } = await empaquetar("export { isTransportFullyResolved } from './src/lib/transportFlow'")
  const e = asentar('urbano_clasico', 'own_vehicle', 'Roma').estado
  const opt = { id: 'own_vehicle' }
  debe(T.isTransportFullyResolved('urbano_clasico', opt, e.vehicle_type, e.vehicle_ownership, e.vehicle_resolved, null, false, null, null) === true, 'continuar-habilitado-roma', 'resuelto')
  const el = asentar('base_y_excursiones', 'own_vehicle', 'Lanzarote', { camperOk: false }).estado
  debe(T.isTransportFullyResolved('base_y_excursiones', opt, el.vehicle_type, el.vehicle_ownership, el.vehicle_resolved, el.travel_mode, false, null, null) === true, 'continuar-habilitado-lanzarote', 'resuelto')
  l2()
  // La fila se llama «En coche».
  const filas = M.buildTransportRows(null, 'urbano_clasico', null)
  debe(filas.find((f) => f.id === 'own_vehicle')?.label === 'En coche' && filas.find((f) => f.id === 'own_vehicle')?.en === 'coche', 'fila-en-coche', JSON.stringify(filas.find((f) => f.id === 'own_vehicle')))
  // Aviso de más de 5 personas: con SU coche no (no sabemos sus plazas); con el de alquiler sí; sin cambios para el camper de viajes antiguos.
  debe(M.getCapacityWarning('urbano_clasico', 'car', 6, 'own') === null, 'sin-aviso-con-su-coche', 'coche propio, 6 personas')
  debe(M.getCapacityWarning('base_y_excursiones', 'car', 6, 'rental')?.level === 'car_over' && M.getCapacityWarning('base_y_excursiones', 'car', 6)?.level === 'car_over', 'aviso-con-coche-de-alquiler', 'alquiler, 6 personas')
  debe(M.getCapacityWarning('roadtrip_exclusivo', 'camper', 9, 'rental')?.level === 'camper_over', 'camper-antiguo-igual', 'camper, 9 personas')
  debe(M.isCompanionFullyResolved('group', undefined, undefined, 6, 'urbano_clasico', 'car', false, 'own') === true && M.isCompanionFullyResolved('group', undefined, undefined, 6, 'urbano_clasico', 'car', false, 'rental') === false, 'compania-con-su-coche-no-bloquea', 'el aviso solo bloquea con coche de alquiler')
  limpiar()
}

/* ═══ 3. Lo escondido, lo escrito y lo que no se toca ═══ */
if (va('codigo')) {
  console.log('3. Código')
  const vf = leer('src/components/trazo/vehicleFlow.ts')
  debe(/'¿Qué tipo de vehículo tienes\?'/.test(vf) && /¿Te llevas tu vehículo en el ferry\?/.test(vf) && /'Camper'/.test(vf), 'escondido-no-borrado-texto', 'las preguntas siguen escritas dentro del archivo (solo se saltan)')
  const sc = leer('src/components/trazo/StepCompanion.tsx')
  debe(/Cambiar a Camper o Autocaravana/.test(sc) && /PREGUNTAR_VEHICULO && <RadioRow label="Cambiar a Camper/.test(sc), 'camper-de-compania-escondido', 'la fila «Cambiar a Camper» sigue escrita, tras PREGUNTAR_VEHICULO')
  debe(/llegaEnSuCoche \? 'propio' : 'alquiler'/.test(sc) && /llegaEnSuCoche\]/.test(sc), 'lanzarote-coche-segun-el-transporte', 'StepCompanion pone coche propio o de alquiler según «En coche»')
  debe(/En coche/.test(leer('src/components/trazo/StepSummary.tsx')) && !/'Tu coche'/.test(leer('src/components/trazo/StepSummary.tsx')), 'resumen-en-coche', 'el resumen dice «En coche»')
  const todo = []
  const recorrer = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/questionnaire/.test(p)) recorrer(p) } else if (/\.tsx?$/.test(f.name) && /En tu coche/.test(sinComentarios(leer(p)))) todo.push(p) } }
  recorrer('src')
  debe(todo.length === 0, 'ya-no-dice-En-tu-coche', todo.join(', '))
  debe(!/Tu coche|En tu coche/.test(sinComentarios(leer('src/components/trazo/transportRows.ts'))), 'fila-sin-tu', 'transportRows')
  const doc = fs.existsSync('docs/dias/DECISIONES_V102d.md') ? leer('docs/dias/DECISIONES_V102d.md') : ''
  debe(/PREGUNTAR_VEHICULO/.test(doc) && /camper/i.test(doc), 'decisiones-escritas', 'DECISIONES_V102d.md')
  const preg = fs.existsSync('docs/dias/PREGUNTAS_NOCHE_11DIC.md') ? leer('docs/dias/PREGUNTAS_NOCHE_11DIC.md') : ''
  debe(/## V102d/.test(preg), 'preguntas-escritas', 'PREGUNTAS_NOCHE_11DIC.md › V102d')
}

/* ═══ 4. En la app: el buscador de origen y viajes de verdad ═══ */
if (va('app')) {
  console.log('4. En la app')
  const { abrirApp } = await import('./_enLaApp.mjs')
  const { crearViajeEntero } = await import('./_crearViajeV98.mjs')
  const APP = process.env.APP_URL ?? 'http://localhost:5173'
  process.env.APP_URL = APP
  const NOMBRE = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  // Dentro de la página: Mapbox contesta con lo guardado (por el principio de lo escrito), y el transporte hacia Lanzarote lo simula (sin gastar una consulta de Claude): avión, ferry y coche posibles.
  const FALSO_LANZAROTE = { flight: { feasible: true, recommended: true, duration_label: '1 h 50', price_label: '', via_label: '' }, ferry: { feasible: true, recommended: false, duration_label: '26 h', price_label: '', route_label: 'Cádiz - Arrecife' }, train: { feasible: false, recommended: false, duration_label: '', price_label: '', station_label: '' }, bus: { feasible: false, recommended: false, duration_label: '', price_label: '', station_label: '' }, roadtrip: { feasible: true, recommended: false, duration_label: '2 h', price_label: '', highlight: '' }, camper_access: { feasible: false, reason: '' }, source: 'tabla' }
  const ANTES = `(() => {
    const F = ${JSON.stringify(FIXTURAS)}
    const norm = (s) => s.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase()
    const original = window.fetch
    window.__peticionesMapbox = []
    window.fetch = async (u, o) => {
      const url = new URL(typeof u === 'string' ? u : u.url, location.href)
      if (url.hostname === 'api.mapbox.com') {
        const q = decodeURIComponent(url.pathname.split('/').pop().replace(/\\.json$/, ''))
        window.__peticionesMapbox.push({ q, tipos: url.searchParams.get('types') })
        const clave = Object.keys(F).find((k) => norm(q) === norm(k)) ?? Object.keys(F).find((k) => norm(q).startsWith(norm(k)) || norm(k).startsWith(norm(q)))
        const features = url.searchParams.get('types') === 'place' && clave ? F[clave] : []
        return new Response(JSON.stringify({ features }), { headers: { 'content-type': 'application/json' } })
      }
      if (/\\/api\\/transport-feasibility/.test(url.pathname) && o?.body && /Lanzarote/i.test(String(o.body))) return new Response(JSON.stringify(${JSON.stringify(FALSO_LANZAROTE)}), { headers: { 'content-type': 'application/json' } })
      return original(u, o)
    }
  })()`
  const abrir = () => abrirApp(APP, { ruta: '/?cuentas=off&logros=off&version=completa&apertura=0', ancho: 390, alto: 844, antes: ANTES })
  const store = (a, js) => a.evaluar(`import('/src/store/useRouteStore.ts').then((m) => { const s = m.useRouteStore.getState(); return JSON.stringify(${js}) })`).then((t) => JSON.parse(t))

  /* 4a. El buscador de origen, escribiendo de verdad */
  {
    const a = await abrir()
    try {
      for (let i = 0; i < 120 && !(await a.evaluar("Boolean(document.querySelector('[data-primera-pantalla]'))").catch(() => false)); i++) await a.esp(500)
      await a.esp(1500)
      const opciones = () => a.evaluar("JSON.stringify(Array.from(document.querySelectorAll('[data-origen-opcion]')).map((e) => ({ nombre: e.getAttribute('data-origen-opcion'), pais: e.getAttribute('data-origen-pais'), bandera: (e.querySelector('[data-origen-bandera]')?.className ?? ''), texto: e.innerText.replace(/\\s+/g, ' ').trim() })))").then(JSON.parse)
      const esperarOpciones = async (nombre) => {
        for (let i = 0; i < 40; i++) {
          const o = await opciones()
          if (o.length && NOMBRE(o[0].nombre) === NOMBRE(nombre)) return o
          await a.esp(300)
        }
        return opciones()
      }
      const limpiar = async () => {
        await a.evaluar("(() => { const e = document.querySelector('[data-campo-origen]'); e.focus(); e.select(); return true })()")
        await a.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
        await a.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 })
        await a.esp(400)
      }
      for (const [q, primera, pais, foto] of [['barce', 'Barcelona', 'es', 'origen_barce'], ['roma', 'Roma', 'it', null], ['madr', 'Madrid', 'es', null], ['las pal', 'Las Palmas de Gran Canaria', 'es', null], ['méxi', 'Ciudad de México', 'mx', null], ['san juan', 'San Juan', 'pr', 'origen_san_juan_puerto_rico'], ['tenerife', 'Santa Cruz de Tenerife', 'es', 'origen_tenerife']]) {
        await limpiar()
        await a.escribir('[data-campo-origen]', q)
        const o = await esperarOpciones(primera)
        debe(o.length > 0 && NOMBRE(o[0].nombre) === NOMBRE(primera), `app-primera-${q}`, JSON.stringify(o.map((x) => x.nombre)))
        debe(o.length > 0 && o.length <= 5 && o.every((x) => /\bfi-[a-z]{2}\b/.test(x.bandera) && x.pais && x.texto.includes(x.pais)), `app-con-pais-y-bandera-${q}`, JSON.stringify(o.map((x) => [x.nombre, x.pais, x.bandera.match(/fi-[a-z]{2}/)?.[0]])))
        debe(o[0] && new RegExp(`fi-${pais}\\b`).test(o[0].bandera), `app-bandera-de-la-primera-${q}`, o[0]?.bandera)
        if (q === 'barce') debe(!o.some((x) => /Barceloneta/i.test(x.nombre)), 'app-barce-sin-barceloneta', JSON.stringify(o.map((x) => x.nombre)))
        if (foto && CAP) await a.captura(`${CAP}/${foto}_390.jpg`)
      }
      const reg = await a.evaluar('JSON.stringify(window.__peticionesMapbox)').then(JSON.parse)
      debe(reg.length > 0 && reg.every((p) => p.tipos === 'place'), 'app-solo-pide-place', JSON.stringify([...new Set(reg.map((p) => p.tipos))]))
    } finally {
      a.cerrar()
    }
  }

  /* 4b. Viajes enteros */
  const caso = async (nombre, { destino, origen, transporte, esperado }) => {
    console.log(`  · ${nombre}`)
    const a = await abrir()
    try {
      const r = await crearViajeEntero(a, { destino, origen, transporte, log: () => undefined, captura: CAP ? (n) => a.captura(`${CAP}/${nombre}_${n}.jpg`) : null })
      debe(r.ok, `${nombre}-el-viaje-se-crea`, r.pasos.filter((p) => !p.ok).map((p) => p.n).join(' | ') || `${r.ruta?.dias} días`)
      const t = r.textoTransporte ?? ''
      debe(!PREGUNTAS.test(t), `${nombre}-sin-pregunta-del-vehiculo`, t.replace(/\s+/g, ' ').slice(-300))
      if (esperado.boton) debe(t.includes(esperado.boton), `${nombre}-boton`, t.slice(-120))
      const s = await store(a, "{ opcion: s.transport_option?.id ?? null, tipo: s.route?.transportContext?.vehicle_type ?? null, dueno: s.route?.transportContext?.vehicle_ownership ?? null, coche: s.route?.answers?.coche ?? null, dias: s.route?.days?.length ?? 0, diasEnCoche: (s.route?.days ?? []).filter((d) => d.coche?.activo).length, idaCoche: s.route?.days?.[0]?.coche?.activo ?? null, paradas: (s.route?.days ?? []).map((d) => d.stops.length), vuelta: s.route?.days?.at(-1)?.isReturnLeg ?? null }")
      debe(s.opcion === esperado.opcion && s.tipo === esperado.tipo && s.dueno === esperado.dueno && (s.coche ?? null) === esperado.coche, `${nombre}-respuestas-guardadas`, JSON.stringify(s))
      debe(s.dias >= 1 && s.paradas.some((n) => n > 0), `${nombre}-ruta-con-paradas`, JSON.stringify(s.paradas))
      if (esperado.diasEnCoche) debe(s.diasEnCoche > 0, `${nombre}-motor-de-coche`, `días en coche: ${s.diasEnCoche}`)
      else debe(s.diasEnCoche === 0, `${nombre}-roma-sin-motor-de-coche`, `días en coche: ${s.diasEnCoche}`)
      // RESERVAS
      await a.evaluar("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setMode('bookings'); return true })")
      await a.esp(2500)
      const cuerpo = (await a.evaluar('document.body.innerText')).replace(/\s+/g, ' ')
      if (esperado.diasEnCoche) {
        const estado = await a.evaluar("document.querySelector('[data-coche-estado]')?.getAttribute('data-coche-estado') ?? null")
        debe(estado !== null, `${nombre}-reservas-tiene-el-bloque-del-coche`, 'el bloque «Coche»')
        await a.evaluar("(() => { const e = document.querySelector('[data-coche-estado]'); (e.closest('button') ?? e).click(); return true })()")
        await a.esp(900)
        const abierto = await a.evaluar("JSON.stringify({ alquiler: Boolean(document.querySelector('[data-coche-fila=\"recogida\"]')), propio: Boolean(document.querySelector('[data-coche-listo]')), marcado: Array.from(document.querySelectorAll('[role=radiogroup] [role=radio], [role=radiogroup] button')).filter((b) => b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-pressed') === 'true').map((b) => b.innerText.trim()) })").then(JSON.parse)
        debe(esperado.coche === 'propio' ? abierto.propio && !abierto.alquiler : abierto.alquiler && !abierto.propio, `${nombre}-reservas-coche-${esperado.coche}`, JSON.stringify(abierto))
        if (CAP) await a.captura(`${CAP}/${nombre}_reservas_coche.jpg`)
        if (esperado.despues) {
          // «Mi coche» puesto en RESERVAS después (el caso del ferry con coche propio).
          await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('[role=radiogroup] button, [role=radiogroup] [role=radio]')).find((x) => /^Mi coche/.test(x.innerText.trim())); b.click(); return true })()")
          await a.esp(2500)
          const d = await store(a, "{ coche: s.route.answers.coche, dueno: s.route.transportContext.vehicle_ownership, diasEnCoche: s.route.days.filter((d) => d.coche?.activo).length }")
          debe(d.coche === 'propio' && d.dueno === 'own' && d.diasEnCoche > 0, `${nombre}-despues-mi-coche`, JSON.stringify(d))
          const listo = await a.evaluar("JSON.stringify({ propio: Boolean(document.querySelector('[data-coche-listo]')), alquiler: Boolean(document.querySelector('[data-coche-fila=\"recogida\"]')), estado: document.querySelector('[data-coche-estado]')?.getAttribute('data-coche-estado') })").then(JSON.parse)
          debe(listo.propio && !listo.alquiler && listo.estado === 'listo', `${nombre}-despues-ficha-hecha-sin-alquiler`, JSON.stringify(listo))
          if (CAP) await a.captura(`${CAP}/${nombre}_reservas_mi_coche.jpg`)
        }
      } else {
        debe(!/Vehículo de alquiler|Añade tu vehículo de alquiler|Coche de alquiler/.test(cuerpo), `${nombre}-reservas-sin-bloque-de-alquiler`, cuerpo.match(/.{40}(Vehículo de alquiler|Coche de alquiler).{40}/)?.[0] ?? '')
        if (CAP) await a.captura(`${CAP}/${nombre}_reservas.jpg`)
      }
    } finally {
      a.cerrar()
    }
  }
  const PREGUNTAS = /¿Qué tipo de vehículo tienes|En camper|Camper|¿Te llevas tu vehículo|¿Vienes con tu propio vehículo|¿Con qué vehículo/
  await caso('roma_en_coche', { destino: 'Roma', origen: 'Barcelona', transporte: 'En coche', esperado: { opcion: 'own_vehicle', tipo: 'car', dueno: 'own', coche: null, boton: 'Ir en coche · Continuar' } })
  await caso('roma_ferry_sin_coche', { destino: 'Roma', origen: 'Barcelona', transporte: 'Ferry', esperado: { opcion: 'ferry', tipo: null, dueno: null, coche: null, boton: 'Ir en ferry · Continuar' } })
  await caso('lanza_en_coche', { destino: 'Lanzarote', origen: 'Arrecife', transporte: 'En coche', esperado: { opcion: 'own_vehicle', tipo: 'car', dueno: 'own', coche: 'propio', boton: 'Ir en coche · Continuar', diasEnCoche: true } })
  await caso('lanza_ferry_y_mi_coche', { destino: 'Lanzarote', origen: 'Madrid', transporte: 'Ferry', esperado: { opcion: 'ferry', tipo: 'car', dueno: 'rental', coche: 'alquiler', boton: 'Ir en ferry · Continuar', diasEnCoche: true, despues: true } })
  await caso('lanza_avion_como_siempre', { destino: 'Lanzarote', origen: 'Madrid', transporte: null, esperado: { opcion: 'flight', tipo: 'car', dueno: 'rental', coche: 'alquiler', boton: 'Ir en avión · Continuar', diasEnCoche: true } })
}

console.log(`\nV102d: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
if (fallos.length) console.log(fallos.map((f) => `  - ${f.regla}: ${String(f.texto).slice(0, 200)}`).join('\n'))
process.exit(fallos.length ? 1 : 0)
