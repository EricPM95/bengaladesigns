// V94a · LAS FRASES DEL COMPAÑERO (guía docs/GUIA_DEL_COMPANERO.md).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV94a.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V94a_capturas/.
// No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { comprobarEnvio, comprobarNotificaciones } from './_v94a_notificaciones.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V94a_capturas'
const API = process.env.API_URL ?? 'http://localhost:8787'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 400))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const json = (f) => JSON.parse(leer(f))
const foto = async (a, nombre, sel = null) => {
  if (!CAPTURAS) return
  fs.mkdirSync(DIR, { recursive: true })
  // Para la foto, sin hojas que salen solas ni el aviso de abajo de una prueba anterior.
  await a.evaluar("(async () => { document.querySelector('[data-cierre-dejar]')?.click(); (await import('/src/store/useAvisoDeAbajo.ts')).useAvisoDeAbajo.getState().vaciar(); return true })()")
  await a.esp(700)
  if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
  else await a.evaluar("(() => { (document.querySelector('[data-hoy]') ?? document.body).scrollIntoView({ block: 'start' }); window.scrollTo(0, 0); return true })()")
  await a.esp(1200)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v94a-')), 'puras.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  return import(pathToFileURL(salida).href)
}
/** Un móvil de mentira para lo que se apunta (frases, ganchos, tope). */
function movilDeMentira() {
  const m = new Map()
  const localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
  const oyentes = new EventTarget()
  globalThis.window = { localStorage, dispatchEvent: (e) => oyentes.dispatchEvent(e), addEventListener: (...x) => oyentes.addEventListener(...x), removeEventListener: (...x) => oyentes.removeEventListener(...x) }
  globalThis.localStorage = localStorage
  return m
}

const PROHIBIDAS = /civitatis|booking|getyourguide|\bsellos?\b|pedazos?|\btrozos?\b|\btranquil[oa]s?\b|\bbienvenid[oa]s\b|ha parado de llover|\p{Extended_Pictographic}/iu
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Frases, tope y datos (sin navegador)')
  movilDeMentira()
  const m = await empaquetar("export * from './src/lib/textosCompanero.ts'\nexport * from './src/lib/buenosDias.ts'\nexport * from './src/lib/topeCompanero.ts'\nexport * from './src/lib/ideasDeNoche.ts'")
  const yo = { nombre: 'Eric', grupo: false }
  const grupo = { nombre: null, grupo: true }
  const roma = json('data/pipeline_v2/roma.json')
  const ganchos = Object.fromEntries(roma.places.filter((p) => p.gancho).map((p) => [p.name, p.gancho]))
  const sitio = (nombre, conArticulo = nombre) => ({ nombre, conArticulo })
  const base = { voz: yo, viaje: 'p1', dateIso: '2026-12-02', destino: 'Roma', ganchos, paradas: [sitio('Coliseo', 'el Coliseo'), sitio('Panteón', 'el Panteón'), sitio('Piazza Navona', 'la Piazza Navona'), sitio('Fontana de Trevi', 'la Fontana de Trevi')], ultimoDia: null, excursion: null, reserva: null, primerDia: false }

  // Buenos días: normal y con entrada temprano; el último día.
  const normal = m.buenosDias(base)
  debe(normal.caso === 'normal' && normal.titulo === '¡Buenos días, Eric!' && /el Coliseo, .+/.test(normal.frase) && /Fontana de Trevi/.test(normal.frase), 'buenos-normal', normal.frase)
  const temprano = m.buenosDias({ ...base, viaje: 'p2', reserva: { sitio: sitio('Coliseo', 'el Coliseo'), hora: '9:00', llegada: '8:30' } })
  debe(temprano.caso === 'reserva' && /tenemos entrada a las 9:00, así que llega a las 8:30\./.test(temprano.frase), 'buenos-entrada-temprano', temprano.frase)
  const ultimoNuevo = m.buenosDias({ ...base, viaje: 'p3', ultimoDia: { destinoNuevo: true, conVuelo: true } })
  const ultimoRepetido = m.buenosDias({ ...base, viaje: 'p4', ultimoDia: { destinoNuevo: false, conVuelo: false } })
  debe(ultimoNuevo.titulo === '¡Hasta pronto, Eric!' && /un destino más para tu pasaporte/.test(ultimoNuevo.frase) && /buen vuelo/.test(ultimoNuevo.frase), 'buenos-ultimo-nuevo', ultimoNuevo.frase)
  debe(!/pasaporte/.test(ultimoRepetido.frase) && /buen viaje de vuelta/.test(ultimoRepetido.frase), 'buenos-ultimo-repetido', ultimoRepetido.frase)
  const enGrupo = m.buenosDias({ ...base, voz: grupo, viaje: 'p5', reserva: { sitio: sitio('Coliseo', 'el Coliseo'), hora: '9:00', llegada: '8:30' } })
  debe(enGrupo.titulo === '¡Buenos días!' && /llegad a las 8:30/.test(enGrupo.frase), 'buenos-grupo', enGrupo.frase)

  // Llegada: con y sin hora de entrada guardada; sin vuelo; a mediodía; tarde.
  const L = { destino: 'Roma', ganchoDestino: roma.gancho_destino, primera: 'el Panteón', min: 12, horaEntrada: '15:00', llegaMin: 11 * 60, llegaHora: '11:00', aMediodia: false, deNoche: null }
  const una = (x, v = yo) => m.frasesDeLlegada(v, { ...L, ...x }).map((f) => f.texto).join(' / ')
  debe(/Hasta las 15:00 no puedes entrar al alojamiento/.test(una({})) && /a solo 12 min/.test(una({})), 'llegada-con-hora', una({}))
  debe(!/15:00/.test(una({ horaEntrada: null })) && /Deja las maletas/.test(una({ horaEntrada: null })), 'llegada-sin-hora', una({ horaEntrada: null }))
  debe(/damos la bienvenida a Roma/.test(una({ llegaMin: null, llegaHora: null, horaEntrada: null })), 'llegada-sin-vuelo', una({ llegaMin: null, llegaHora: null }))
  debe(/comer cerca del alojamiento/.test(una({ aMediodia: true })), 'llegada-mediodia', una({ aMediodia: true }))
  const tarde = una({ llegaMin: 21 * 60, llegaHora: '21:00', primera: null, deNoche: { sitio: 'la Fontana de Trevi', min: 8 } })
  debe(/tarde/.test(tarde) && /a 8 min de tu alojamiento/.test(tarde), 'llegada-tarde', tarde)
  debe(/Dejad las maletas|dejad las maletas/.test(una({}, grupo)) && !/\bDeja\b|\btu\b/.test(una({}, grupo)), 'llegada-grupo', una({}, grupo))

  // Vuelta: destino nuevo y repetido; con comida, con parada y sin prisas.
  debe(/un destino más para tu pasaporte/.test(m.VUELTA.despedida(yo, 'Roma', true)) && /recuerdos de Roma\./.test(m.VUELTA.despedida(yo, 'Roma', false)), 'vuelta-nuevo-y-repetido', m.VUELTA.despedida(yo, 'Roma', false))
  debe(/comer con calma/.test(m.VUELTA.comer(yo, '18:00', '15:30')) && /sin prisas/.test(m.VUELTA.sinPrisas(grupo, '18:00', '15:30')) && /llegaréis/.test(m.VUELTA.sinPrisas(grupo, '18:00', '15:30')), 'vuelta-datos', m.VUELTA.sinPrisas(grupo, '18:00', '15:30'))
  debe(/salioBuenosDias/.test(leer('src/components/route/hoy/v2/useFraseDeVuelta.ts')), 'vuelta-sin-repetir-despedida', 'la tarjeta mira si ya salió el bloque de la mañana')

  // Fin del día con 2 y con 4 imprescindibles.
  const dos = m.segundaDeFinDelDia({ paradas: 5, imprescindibles: ['el Coliseo', 'el Panteón'], loMejor: 'el Coliseo', destino: 'Roma' })
  const cuatro = m.segundaDeFinDelDia({ paradas: 8, imprescindibles: ['a', 'b', 'c', 'd'], loMejor: 'a', destino: 'Roma' })
  debe(dos === '5 paradas y lo mejor: el Coliseo y el Panteón, ¡dos imprescindibles de Roma!', 'fin-2', dos)
  debe(cuatro === '8 paradas y 4 imprescindibles de Roma en un solo día.', 'fin-4', cuatro)

  // «Mañana» con reserva y el día de la vuelta (sin paradas nunca «Vamos a aprovecharlo»).
  debe(/tenemos entrada a las 9:00, así que llega a las 8:30/.test(m.fraseDeManana(yo, { caso: 'reserva', sitio: 'el Coliseo', hora: '9:00', llegada: '8:30' })), 'manana-reserva', 'con reserva')
  const casa = m.fraseDeManana(yo, { caso: 'vuelta', primera: null, vuelo: '11:00', destino: 'Roma' })
  debe(/volvemos a casa/.test(casa) && !/aprovecharlo/.test(casa) && /maleta hecha/.test(casa), 'manana-vuelta-sin-paradas', casa)
  const casaG = m.fraseDeManana(grupo, { caso: 'vuelta', primera: null, vuelo: null, destino: 'Roma' })
  debe(/hayáis/.test(casaG) && /acompañaros/.test(casaG), 'manana-vuelta-grupo', casaG)

  // Grupo y familia en lo demás.
  const comer = { cena: false, hora: '14:00', destino: 'Roma', zona: 'Monti', n: 3, primeraDelViaje: false, ninos: false }
  debe(/¿Hambre\?/.test(m.fraseDeComer(comer)) && /reponer fuerzas/.test(m.fraseDeComer({ ...comer, ninos: true })) && /Primera comida en Roma/.test(m.fraseDeComer({ ...comer, primeraDelViaje: true })) && m.fraseDeComer({ ...comer, n: 0 }) === null, 'comer-casos', m.fraseDeComer({ ...comer, ninos: true }))
  const familia = m.preguntaDeComoVais(grupo, { con: 'family', horas: 4, hechas: 4, quedan: 3, calor: false })
  const solo = m.preguntaDeComoVais(yo, { con: 'solo', horas: 4, hechas: 4, quedan: 3, calor: false })
  debe(familia !== solo && !/\bllevas\b|\btienes\b/i.test(familia), 'como-vais-familia', `${familia} / ${solo}`)
  debe(/Ya habéis visto 5 sitios/.test(m.COMO_VAIS.familia(5)) && /descanso/i.test(m.COMO_VAIS.siDescanso), 'familia-descanso', m.COMO_VAIS.familia(5))
  debe(/juntos/.test(m.ATARDECER.frase('el Pincio', { pareja: true, min: 8, salir: '16:20', enCoche: false })), 'atardecer-pareja', 'juntos')
  debe(/Relajaos/.test(m.DESCANSO.alojamiento(grupo)) && /Tómate/.test(m.DESCANSO.cafe(yo)), 'descanso-grupo', m.DESCANSO.alojamiento(grupo))
  debe(/Qué hacemos ahora, Eric/.test(m.QUE_HAGO.normal(yo)) && /Tenéis 45 min libres hasta/.test(m.QUE_HAGO.libre(grupo, '45 min', 'el Panteón')), 'que-hago', m.QUE_HAGO.normal(yo))

  // Un viaje de 5 días: ni una frase repetida ni un gancho dos veces.
  movilDeMentira()
  const dias = [
    ['Coliseo', 'Foro Romano y Palatino', 'Panteón', 'Piazza Navona', 'Fontana de Trevi'],
    ['Museos Vaticanos', 'Basílica de San Pedro', "Castillo de Sant'Angelo", 'Piazza Navona', 'Panteón'],
    ['Galería Borghese', 'Villa Borghese', 'Terraza del Pincio', 'Fontana de Trevi', 'Coliseo'],
    ['Coliseo', 'Panteón', 'Basílica de San Pedro', 'Piazza Navona', "Castillo de Sant'Angelo"],
    ['Fontana de Trevi', 'Terraza del Pincio', 'Galería Borghese', 'Museos Vaticanos', 'Foro Romano y Palatino'],
  ]
  const frases = []
  dias.forEach((d, i) => {
    const iso = `2026-12-0${i + 1}`
    frases.push(m.buenosDias({ ...base, viaje: 'cinco', dateIso: iso, paradas: d.map((n) => sitio(n)), primerDia: i === 0 }).frase)
    frases.push(m.elegirVariante('cinco', `fin:${iso}`, m.frasesDeFinDelDia(yo, { paradas: 5, todoVisto: true, coleccionCompleta: false, lluviaConCambio: false, primerDia: i === 0, penultimoDia: i === 3 })).texto)
    frases.push(m.elegirVariante('cinco', `noche:${iso}`, m.NOCHE.intros(yo, 'Roma').concat({ id: `x${i}`, texto: `otra ${i}` })).texto)
  })
  debe(new Set(frases).size === frases.length, 'cinco-dias-sin-frase-repetida', `${frases.length} frases, ${new Set(frases).size} distintas`)
  const usados = Object.values(ganchos).map((g) => [g, frases.filter((f) => f.includes(g)).length]).filter(([, n]) => n > 1)
  debe(usados.length === 0, 'cinco-dias-sin-gancho-repetido', usados.map((u) => u.join(' x')).join(' · ') || 'ninguno repetido')

  // El tope: buenos días + 4. Con tiempo, comer, «¿Cómo vais?» y atardecer, cerca (el 6.º) no sale.
  movilDeMentira()
  for (const id of ['tiempo', 'comer:lunch', 'como-vais', 'atardecer']) m.contarMensaje('t', '2026-12-02', id)
  debe(m.MAS_AL_DIA === 4 && !m.cabeHoy('t', '2026-12-02', 'cerca:x') && m.cabeHoy('t', '2026-12-02', 'atardecer') && m.cabeHoy('t', '2026-12-03', 'cerca:x'), 'tope', `${m.mensajesDeHoy('t', '2026-12-02').join()} · cerca no cabe`)
  const P = m.PRIO_DEL_COMPANERO
  const orden = ['entrada', 'tiempo', 'calor', 'comer', 'comoVais', 'reto', 'atardecer', 'cerca', 'historiaCoche', 'foto', 'gusta', 'ultimaFoto']
  debe(orden.every((k, i) => i === 0 || P[orden[i - 1]] < P[k]), 'tope-orden', orden.map((k) => P[k]).join(' < '))
  // (V94b §5, Eric: lo urgente suena) El aviso lleva además su clave de sonido `urgente`; sigue sin pasar por el tope (AvisoDeHoy, no AvisoDelCompanero).
  debe(/<AvisoDeHoy id="peligro" prio=\{1\}[^>]*>/.test(leer('src/components/route/hoy/v2/PeligroHoy.tsx')), 'urgente-no-cuenta', 'la entrada en peligro no pasa por el tope')

  // El día con paseo de noche no ofrece otro paseo.
  const c = await (await fetch(`${API}/api/destination-places`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'roma' }) })).json()
  const dia = { id: 'd', dayNumber: 3, stops: [], meals: [] }
  const pedir = (d) => m.ideasDeNoche({ route: { id: 'r', destination: 'Roma', days: [d] }, day: d, dateIso: '2026-12-03', ahoraMin: 19 * 60, origen: { lat: 41.9009, lng: 12.4833 }, enCoche: false, lugares: c.places ?? [], companero: c.companero ?? null })
  const conNoche = pedir({ ...dia, stops: [{ id: 'n1', name: 'Coliseo (noche)', time: '22:00', durationMinutes: 20, isNightExperience: true, coordinates: { lat: 41.8902, lng: 12.4922 } }] })
  debe(pedir(dia).some((i) => i.tipo === 'paseo') && !conNoche.some((i) => i.tipo === 'paseo' || i.tipo === 'experiencia'), 'noche-con-paseo-sin-otro', `sin: ${pedir(dia).map((i) => i.tipo).join()} · con: ${conNoche.map((i) => i.tipo).join() || 'nada'}`)
  const g = await (await fetch(`${API}/api/destination-excursions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'roma' }) })).json()
  debe(g.gancho_destino === roma.gancho_destino && g.ganchos?.Coliseo === ganchos.Coliseo, 'api-ganchos', `${g.gancho_destino} · ${Object.keys(g.ganchos ?? {}).length} ganchos`)

  // Los datos: cada gancho, corto; Lanzarote también.
  for (const d of ['roma', 'lanzarote']) {
    const datos = json(`data/pipeline_v2/${d}.json`)
    const con = datos.places.filter((p) => p.gancho)
    const largos = con.filter((p) => p.gancho.split(/\s+/).length > 9)
    debe(Boolean(datos.gancho_destino) && con.length >= datos.places.filter((p) => p.por_que_recomendamos).length - 2 && largos.length === 0 && con.every((p) => !PROHIBIDAS.test(p.gancho)), `ganchos-${d}`, `${datos.gancho_destino} · ${con.length}/${datos.places.length}`)
  }

  // Nunca «Civitatis», «sello», «pedazo» ni «tranquilo»; «ha parado de llover» ya no sale.
  const textos = sinComentarios(leer('src/lib/textosCompanero.ts')) + sinComentarios(leer('shared/avisos/textosDeNotificaciones.js'))
  // (V104e, Eric) El botón de la notificación es «❤ Me ha gustado» tal cual (guía §1.16b): es el único dibujo permitido.
  // (V113k, Eric) Las 6 notificaciones del móvil llevan su emoji en el título (🎁 🏅 📖 ⏳ 🎟️ ☀️): son los únicos permitidos, además del botón.
  const mala = textos.replace("'❤ Me ha gustado'", "''").replace(/[\u{1F381}\u{1F3C5}\u{1F4D6}\u{23F3}\u{1F39F}\u{2600}\u{2728}\u{1F686}\u{1F68C}\u{26F4}\u{2708}]\uFE0F?/gu, '') /* (V113t) billete de tren/bus/barco/avión; (V117b) «✨» del resumen del viaje */.match(PROHIBIDAS)
  debe(!mala, 'palabras-prohibidas', mala ? textos.slice(Math.max(0, mala.index - 80), mala.index + 60) : 'ninguna')
  const conParo = []
  const mirar = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const f = `${dir}/${e.name}`
      if (e.isDirectory()) mirar(f)
      else if (/\.(tsx?|js)$/.test(f) && /ha parado de llover|parece que ha parado/i.test(sinComentarios(leer(f)))) conParo.push(f)
    }
  }
  for (const d of ['src/components', 'server', 'shared', 'src/lib']) mirar(d)
  debe(conParo.every((f) => /sonidos|logrosDemo/.test(f)), 'sin-ha-parado', conParo.join(' · ') || 'en ningún texto de la app')

  // Las notificaciones.
  comprobarNotificaciones((c, t) => debe(c, 'notificaciones', t))
  await comprobarEnvio((c, t) => debe(c, 'envio', t))
}

/* ═══ Ayudas de navegador ═══ */
const ZONA = '[data-hoy-avisos]'
const abrirZona = async (a) => {
  await a.evaluar("(() => { if (!document.querySelector('[data-hoy-avisos-desplegados]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
  await a.esp(700)
}
const antesQue = (v, x, y) => v.ev(`(() => { const a = document.querySelector(${JSON.stringify(x)}); const b = document.querySelector(${JSON.stringify(y)}); return a && b ? Boolean(a.compareDocumentPosition(b) & 4) : null })()`)
const marcar = (v, n, cuantas = 99) =>
  v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); let k = 0; d.stops = d.stops.map((s) => ({ ...s, saltada: false, checkedInAt: !s.isBreak && k++ < ${cuantas} ? '2026-11-25T11:00:00Z' : null })); st.setState({ route: r }); return true })()`)
const limpiarMovil = async (a) => {
  // (Fuera de HOY mientras se limpia: la pantalla abierta volvería a apuntar lo que ve.)
  await a.evaluar(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
  await a.esp(600)
  return a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:companero:') || k.startsWith('trazo:buenos:') || k.startsWith('trazo:frases:') || k.startsWith('trazo:ganchos:')).forEach((k) => localStorage.removeItem(k)); return true })()")
}
const vuelos = (v, llega, sale) =>
  v.a.evaluar(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, arrivalFlightTime: ${JSON.stringify(llega)}, departureFlightTime: ${JSON.stringify(sale)} } }); return true })()`)
const paradasDe = (v, n) => v.ev(`(async () => { const K = await import('/src/lib/stopKind.ts'); const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === ${n}); return K.numberedStopsOf(d).map((s) => ({ id: s.id, n: s.name, t: s.time, lat: s.coordinates?.lat, lng: s.coordinates?.lng, noche: !!s.isNightExperience, reservedId: s.reservedId ?? null })) })()`)
const repiteTitulo = (titulo, frase) => {
  const norm = (t) => t.toLowerCase().replace(/[^a-záéíóúñ0-9 ]/g, '').replace(/\s+/g, ' ').trim()
  return norm(titulo).length > 6 && norm(frase).includes(norm(titulo))
}
const minDe = (t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1])
const SECO = { probability: Array(24).fill(0), precipitation: Array(24).fill(0), cloud: Array(24).fill(10), gust: Array(24).fill(10), temp: Array(24).fill(20) }
const poner = async (v, meteo = {}) => {
  await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify({ ...SECO, ...meteo })}; window.dispatchEvent(new Event('hoy1-tiempo')); true`)
  await v.a.esp(1200)
}

/* ═══ 2. Roma: un día entero ═══ */
async function parteRoma() {
  console.log('2. HOY en Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev, clic, hay, texto } = v
  try {
    await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)
    // La llegada (día 1, vuelo a las 11:00).
    await vuelos(v, '11:00', '18:00')
    await limpiarMovil(a)
    await montar(v, { dia: 1, min: 11 * 60 + 10 })
    await a.esp(2000)
    const llegada = await texto('[data-hoy-llegada-frase]')
    debe(/Roma/.test(llegada) && /vamos a ver|empezamos por|a comer/.test(llegada), 'hoy-llegada-frase', llegada)
    debe(!repiteTitulo(await texto('[data-hoy-llegada-titulo]'), llegada), 'llegada-no-repite-titulo', `${await texto('[data-hoy-llegada-titulo]')} / ${llegada}`)
    await foto(a, 'roma_1_llegada')

    // Los buenos días (día 2 a las 8:00).
    await limpiarMovil(a)
    await montar(v, { dia: 2, min: 8 * 60 })
    await a.esp(3000)
    const titulo = await texto('[data-hoy-buenos-dias-titulo]')
    const frase = await texto('[data-hoy-buenos-dias-frase]')
    debe(/^¡Buenos días/.test(titulo) && frase.length > 20 && !repiteTitulo(titulo, frase), 'hoy-buenos-dias', `${titulo} → ${frase}`)
    debe((await antesQue(v, '[data-hoy-buenos-dias]', '[data-hoy-siguiente]')) !== false, 'buenos-arriba', 'encima de la parada')
    await foto(a, 'roma_2_buenos_dias')

    // Antes de una entrada: el Coliseo (estricta) con la entrada a las 11:00, a unos minutos.
    const nCol = await ev(`${R}.getState().route.days.find((d) => d.stops.some((s) => s.name === 'Coliseo')).dayNumber`)
    // (V104g) El número de cada parada sigue el orden de la lista, no la hora: lo ya visto tiene que ir DELANTE del Coliseo, como en un día de verdad.
    const ponerEntrada = () => a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${nCol}); d.stops = d.stops.map((s) => (s.name === 'Coliseo' ? { ...s, time: '11:00', reservedId: 'ent1', checkedInAt: null, saltada: false } : { ...s, saltada: false, checkedInAt: s.time < '11:00' ? '2026-10-19T09:00:00Z' : null })); d.stops.sort((x, y) => String(x.time).localeCompare(String(y.time))); st.setState({ route: r }); return true })()`)
    await ponerEntrada()
    const coliseo = (await paradasDe(v, nCol)).find((s) => s.n === 'Coliseo')
    const entrada = { id: 'ent1', kind: 'entrada', name: 'Coliseo', refId: 'Coliseo', placeNames: ['Coliseo'], time: '11:00', createdAt: new Date().toISOString() }
    const lejos = { lat: coliseo.lat + 0.012, lng: coliseo.lng }
    const anda = await ev(`(async () => { const H = await import('/src/lib/hoyParada.ts'); return H.trayectoHasta({ siguiente: { id: 'x', name: 'Coliseo', coordinates: { lat: ${coliseo.lat}, lng: ${coliseo.lng} } }, ubicacion: ${JSON.stringify(lejos)}, enCoche: false }).totalMin })()`)
    await limpiarMovil(a)
    await montar(v, { dia: nCol, min: 11 * 60 - 30 - anda + 2, pos: lejos, reservas: [entrada] })
    await a.esp(2500)
    await abrirZona(a)
    const antes = await texto('[data-hoy-antes-entrada]')
    debe(/Se acerca uno de los grandes momentos del día/.test(antes) && /11:00 y allí son muy puntuales, así que si sales ya, llegas con calma/.test(antes) && /Cómo llegar/.test(antes), 'hoy-antes-de-entrada', antes || (await texto(ZONA)))
    debe((await hay('[data-hoy-antes-entrada] [data-hoy-aviso-x]')) && (await hay('[data-hoy-antes-entrada][data-hoy-tarjeta-companero]')), 'antes-de-entrada-con-cruz', 'la tarjeta del compañero, con la cruz')
    await foto(a, 'roma_3_antes_de_entrada', '[data-hoy-antes-entrada]')

    // El tope lleno: la entrada EN PELIGRO sale igual.
    await limpiarMovil(a)
    await montar(v, { dia: nCol, min: 10 * 60 + 55, pos: { lat: coliseo.lat + 0.03, lng: coliseo.lng }, reservas: [entrada] })
    await a.evaluar(`(async () => { const st = ${R}; const r = st.getState(); localStorage.setItem('trazo:companero:' + r.route.id + ':' + r.dev_simulated_today_iso, JSON.stringify(['a','b','c','d'])); window.dispatchEvent(new Event('trazo:tope-companero')); return true })()`)
    await a.esp(2000)
    await abrirZona(a)
    debe(await hay('[data-hoy-peligro]'), 'peligro-con-tope-lleno', await texto(ZONA))

    // El retraso no mueve una parada con reserva.
    const movida = await ev(`(async () => { const H = await import('/src/lib/hoyCambiarPlan.ts'); const st = ${R}.getState(); const d = st.route.days.find((x) => x.dayNumber === 2); const K = await import('/src/lib/stopKind.ts'); const s = K.numberedStopsOf(d); const fija = s[2]; const dia = { ...d, stops: d.stops.map((x) => x.id === fija.id ? { ...x, reservedId: 'fija', time: x.time } : { ...x, checkedInAt: null, saltada: false }) }; const ctx = { fijasDe: () => new Set([fija.id]), datos: { importanciaPorSitio: {}, nivelPorSitio: {} }, enCoche: false, fechaDe: () => null, horarioEn: () => null, etiquetaDia: () => 'mar', horaFijaMin: (x) => (x.id === fija.id ? Number(fija.time.split(':')[0]) * 60 + Number(fija.time.split(':')[1]) : null) }; let ps = []; try { ps = H.proponerRetraso({ route: st.route, day: dia, paradaId: s[0].id, minutos: 60, ctx, ahoraMin: 8 * 60 }) } catch (e) { return 'error ' + e.message } return { id: fija.id, nombre: fija.name, toca: ps.map((p) => JSON.stringify([p.ops, p.quitadas])).join('').includes(fija.id), n: ps.length } })()`)
    debe(typeof movida === 'object' && movida.toca === false, 'retraso-no-mueve-reserva', JSON.stringify(movida))

    // En medio del día: «¿Cómo vais?» y el atardecer, arriba; nunca debajo del reto.
    await limpiarMovil(a)
    await marcar(v, 2, 4)
    await montar(v, { dia: 2, min: 16 * 60 + 35, reservas: [] })
    await a.esp(3000)
    await abrirZona(a)
    const zona = await texto(ZONA)
    debe((await hay(`${ZONA} [data-hoy-atardecer]`)) && (await hay(`${ZONA} [data-hoy-como-vais]`)), 'comovais-y-atardecer-arriba', zona)
    const tAt = await texto(`${ZONA} [data-hoy-atardecer-titulo]`)
    debe(!repiteTitulo(tAt, await texto(`${ZONA} [data-hoy-atardecer-texto]`)), 'atardecer-no-repite', `${tAt} / ${await texto(`${ZONA} [data-hoy-atardecer-texto]`)}`)
    const cv = await texto(`${ZONA} [data-hoy-como-vais]`)
    debe(/¿Cómo vas\?/.test(cv) && (cv.match(/¿Cómo vas\?/g) ?? []).length === 1 && !/Ahora no|tranquil/i.test(cv), 'comovais-sin-repetir', cv)
    debe((await antesQue(v, ZONA, '[data-hoy-retos]')) !== false, 'zona-encima-del-reto', 'la zona va antes que el reto')
    await foto(a, 'roma_4_media_tarde')
    // El 6.º no sale: tiempo, comer, cómo vais y atardecer contados; cerca ya no cabe.
    await a.evaluar(`(async () => { const st = ${R}.getState(); localStorage.setItem('trazo:companero:' + st.route.id + ':' + st.dev_simulated_today_iso, JSON.stringify(['tiempo','comer:lunch','como-vais','atardecer'])); window.__hoy1Cerca = { ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: 'boca', reto: null, retos: [], cerca: [{ sitio: 'boca', nombre: 'Boca de la Verdad', en_sitio: 'en la Boca de la Verdad', a_sitio: 'a la Boca de la Verdad', metros: 210, radio_m: 60, al_borde_m: 120, dentro: false, en_ruta_hoy: false, hay_emblema: false, emblema_nombre: null, hay_pedazo: true, coleccion_nombre: 'Roma curiosa' }] }; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); window.dispatchEvent(new Event('trazo:tope-companero')); return true })()`)
    await a.esp(2000)
    await abrirZona(a)
    debe(!(await hay('[data-fuera-de-ruta]')), 'sexto-no-sale', await texto(ZONA))
    // Con sitio en el tope: la frase de «cerca», [Añadir a hoy] claro y la cruz.
    await limpiarMovil(a)
    await montar(v, { dia: 2, min: 11 * 60, reservas: [] })
    await a.evaluar("window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); true")
    await a.esp(2500)
    await abrirZona(a)
    const cerca = await texto('[data-fuera-de-ruta]')
    debe(/Estás a solo 3 min de la Boca de la Verdad/.test(cerca) && /ganas una gema de «Roma curiosa»/.test(cerca) && /¿Te desvías\?/.test(cerca) && /Añadir a hoy/.test(cerca) && !/Ahora no/.test(cerca), 'hoy-cerca', cerca || (await texto(ZONA)))
    await foto(a, 'roma_5_cerca', '[data-fuera-de-ruta]')
    await a.evaluar('window.__hoy1Cerca = { ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [] }; window.dispatchEvent(new Event("trazo:hoy1-repreguntar")); true')

    // ¿Qué hago ahora?: el título de la guía.
    await a.esp(1000)
    await clic('[data-hoy-que-hago-ahora]')
    await a.esp(1500)
    const q = await texto('[data-que-hago-hoja]')
    debe(/¿Qué hacemos ahora|libres hasta|Ya lo has visto todo/.test(q) && /Tomarse un descanso/.test(q) && /Añadir una parada/.test(q), 'hoy-que-hago', q.slice(0, 200))
    await a.evaluar("(() => { document.querySelector('[role=dialog] button[aria-label=Cerrar]')?.click(); return true })()")

    // Fin del día y «Mañana» debajo de todo.
    await marcar(v, 2)
    const ultima = (await paradasDe(v, 2)).at(-1)
    await montar(v, { dia: 2, min: 19 * 60, pos: { lat: ultima.lat, lng: ultima.lng } })
    await a.esp(3000)
    const fin = await texto('[data-hoy-todo-visto]')
    debe(fin.length > 20 && /paradas?/.test(fin), 'hoy-fin', fin)
    await foto(a, 'roma_6_fin_del_dia', '[data-hoy-todo-visto]')
    debe((await antesQue(v, '[data-hoy-todo-visto]', '[data-hoy-manana]')) === true, 'manana-debajo-del-cierre', 'Mañana, debajo')
    debe((await antesQue(v, ZONA, '[data-hoy-manana]')) !== false, 'manana-debajo-de-todo', 'debajo de la zona')
    const man = await texto('[data-hoy-manana-frase]')
    debe(/^Mañana/.test(man) && !repiteTitulo(await texto('[data-hoy-manana-titulo]'), man), 'hoy-manana', man)
    await foto(a, 'roma_7_manana', '[data-hoy-manana]')

    // «El centro iluminado» añadido: el mismo orden en HOY, «Tu día» y DÍAS, lo nuevo al final.
    await montar(v, { dia: 2, min: 19 * 60, pos: { lat: 41.9009, lng: 12.4833 } })
    await v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === 2); d.stops = d.stops.filter((s) => !s.isNightExperience).map((s) => ({ ...s, checkedInAt: '2026-11-25T12:00:00Z' })); st.setState({ route: r }); return true })()`)
    await a.esp(1500)
    const base = await paradasDe(v, 2)
    await clic('[data-hoy-ideas-noche]')
    await a.esp(2000)
    const intro = await texto('[data-noche-intro]')
    debe(/Aún es pronto|de noche merece la pena/.test(intro), 'hoy-ideas-frase', intro)
    await clic('[data-noche-anadir]')
    await a.esp(2500)
    const con = await paradasDe(v, 2)
    const nuevas = con.slice(base.length)
    const horas = con.map((s) => minDe(s.t))
    debe(nuevas.length > 0 && con.slice(0, base.length).map((s) => s.id).join() === base.map((s) => s.id).join() && nuevas.every((s) => minDe(s.t) >= Math.max(...base.map((b) => minDe(b.t)))), 'noche-lo-nuevo-al-final', nuevas.map((s) => `${s.t} ${s.n}`).join(' · '))
    const porHora = [...con].sort((x, y) => minDe(x.t) - minDe(y.t)).map((s) => s.id).join()
    debe(porHora === con.map((s) => s.id).join(), 'noche-orden-por-hora', horas.join(' '))
    const nombreLimpio = (t) => t.replace(/\s*\(noche\)\s*$/i, '').slice(0, 12).toLowerCase()
    const enOrden = (t) => {
      let i = 0
      for (const s of nuevas) {
        const k = t.toLowerCase().indexOf(nombreLimpio(s.n), i)
        if (k < 0) return false
        i = k + 1
      }
      return true
    }
    await a.evaluar("(() => { const c = document.querySelector('[data-hoy-tu-dia-cabecera]'); const d = document.querySelector('[data-hoy-tu-dia]'); if (c && d && d.innerText.length < 80) c.click(); return true })()")
    await a.esp(1000)
    const tu = await texto('[data-hoy-tu-dia]')
    debe(enOrden(tu), 'noche-orden-tu-dia', tu.slice(-300))
    await ev(`(() => { return true })()`)
    await v.a.evaluar(`(async () => { const st = ${R}.getState(); st.setActiveDayId(st.route.days.find((d) => d.dayNumber === 2).id); st.setMode('days'); return true })()`)
    await a.esp(3000)
    const enDias = await a.evaluar("document.body.innerText.replace(/\\s+/g, ' ')")
    debe(enOrden(enDias), 'noche-orden-dias', nuevas.map((s) => s.n).join(' · '))

    // La vuelta: «¡Hasta pronto!» por la mañana y la tarjeta no repite la despedida.
    const ultimoN = await ev(`${R}.getState().route.days.find((d) => d.isReturnLeg)?.dayNumber ?? ${R}.getState().route.days.length`)
    await limpiarMovil(a)
    await vuelos(v, '11:00', '18:00')
    await montar(v, { dia: ultimoN, min: 8 * 60 })
    await a.esp(3000)
    const hasta = await texto('[data-hoy-buenos-dias]')
    const vf = await texto('[data-hoy-vuelta-frase]')
    debe(/¡Hasta pronto/.test(hasta) && /Gracias por compartir este viaje/.test(hasta), 'hoy-hasta-pronto', hasta)
    debe(/Tu vuelo sale a las 18:00/.test(vf) && !/Se acaba el viaje/.test(vf), 'hoy-vuelta-sin-repetir', vf)
    await foto(a, 'roma_8_vuelta')
    // Sin el bloque de la mañana (primera vez por la tarde), la despedida va en la tarjeta.
    await limpiarMovil(a)
    await montar(v, { dia: ultimoN, min: 13 * 60 })
    await a.esp(2500)
    const vf2 = await texto('[data-hoy-vuelta-frase]')
    debe(/Se acaba el viaje/.test(vf2), 'hoy-vuelta-con-despedida', vf2)

    // Nada prohibido en lo que se ve.
    const todo = await a.evaluar("document.body.innerText")
    const mala = todo.match(PROHIBIDAS)
    debe(!mala, 'hoy-sin-palabras-prohibidas', mala ? mala[0] : 'ninguna')
  } finally {
    await v.cerrar()
  }
}

/* ═══ 3. Lanzarote con lluvia ═══ */
async function parteLanza() {
  console.log('3. HOY en Lanzarote, con lluvia')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a, ev, hay, texto, clic } = v
  const tarde = (p) => ({ probability: Array.from({ length: 24 }, (_, h) => (h >= 14 && h <= 19 ? p : 0)), precipitation: Array.from({ length: 24 }, (_, h) => (h >= 14 && h <= 19 ? 1.2 : 0)) })
  try {
    await v.a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; window.__hoy1HoraLocal = 9; true`)
    await limpiarMovil(a)
    await montar(v, { dia: 2, min: 8 * 60 })
    await a.esp(2500)
    const frase = await texto('[data-hoy-buenos-dias-frase]')
    debe(frase.length > 15 && !/Roma/.test(frase), 'lanza-buenos-dias', frase)
    await foto(a, 'lanzarote_1_buenos_dias')
    for (const [p, regla, patron, no] of [
      [55, 'lluvia-55', /[Ee]s posible que .*llueva|puede llover/, /va a llover|previsión marca/],
      [80, 'lluvia-80', /previsión marca lluvia|va a llover/, /es posible/i],
    ]) {
      await v.a.evaluar("Object.keys(localStorage).filter((k) => k.startsWith('trazo:hoy') || k.startsWith('jutrip:avisos')).forEach((k) => localStorage.removeItem(k)); true")
      await limpiarMovil(a)
      await ev(`${R}.getState().setMode('today')`)
      await a.esp(3000)
      await poner(v, tarde(p))
      await abrirZona(a)
      const t = await texto('[data-tiempo-tarjeta=lluvia]')
      debe(patron.test(t) && !no.test(t), regla, t || (await texto(ZONA)))
      await foto(a, `lanzarote_2_${regla}`, '[data-tiempo-tarjeta=lluvia]')
    }
    await poner(v, {})
    await a.esp(1000)
    const seco = await a.evaluar('document.body.innerText')
    debe(!/ha parado de llover/i.test(seco), 'lanza-sin-ha-parado', 'deja de llover y no sale nada')
    await marcar(v, 2)
    await montar(v, { dia: 2, min: 20 * 60, pos: { lat: 29.157, lng: -13.43 } })
    await a.esp(2500)
    const fin = await texto('[data-hoy-todo-visto]')
    debe(fin.length > 10 && !/Roma/.test(fin), 'lanza-fin', fin)
    const man = await texto('[data-hoy-manana-frase]')
    debe(/^Mañana/.test(man) && !/Roma/.test(man), 'lanza-manana', man)
    await foto(a, 'lanzarote_3_fin_y_manana', '[data-hoy-manana]')
  } finally {
    await v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanza()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, String(f.texto).slice(0, 400))
process.exit(fallos.length ? 1 : 0)
