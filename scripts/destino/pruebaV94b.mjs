// V94b · LAS PIEZAS NUEVAS DEL COMPAÑERO (pastilla de hora, historia al llegar, ¿te ha gustado?, calor, emblema solo al llegar, sonidos y notificaciones).
//   APP_URL=http://localhost:5173 API_URL=http://localhost:8787 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV94b.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V94b_capturas/.
// No toca el Supabase de producción (cuentas=off) ni manda ninguna notificación de verdad. Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'
import { comprobarNotificaciones } from './_v94b_notificaciones.mjs'
import { queEnsenar } from '../../server/logros/cerca.js'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V94b_capturas'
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
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

async function empaquetar(contenido) {
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v94b-')), 'puras.mjs')
  await build({ stdin: { contents: contenido, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' }, jsx: 'automatic' })
  return import(pathToFileURL(salida).href)
}

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Cuentas, datos, sonidos y notificaciones (sin navegador)')
  const m = await empaquetar(`export { tiempoDeAhora } from './src/components/route/hoy/v2/PastillaDeHora'
export { calorDeHoy, inicioDelDescanso, hayAlgoFijoEn, inicioTrasComer } from './src/lib/calorDeHoy'
export { historiaDelSitio } from './src/lib/historiaAlLlegar'`)
  const prev = (temp, extra = {}) => ({ probability: Array(24).fill(0), precipitation: Array(24).fill(0), cloud: Array(24).fill(10), temp: Array(24).fill(temp), ...extra })
  debe(m.tiempoDeAhora(prev(24), 705)?.grados === 24 && m.tiempoDeAhora(prev(24), 705)?.cielo === 'sol' && m.tiempoDeAhora(null, 705) === null && m.tiempoDeAhora({ probability: [], precipitation: [] }, 705) === null, 't1-con-y-sin-dato', JSON.stringify(m.tiempoDeAhora(prev(24), 705)))
  debe(m.calorDeHoy(prev(31))?.grados === 31 && m.calorDeHoy(prev(28)) === null, 'calor-31-si-28-no', JSON.stringify(m.calorDeHoy(prev(31))))
  debe(m.inicioDelDescanso(15, 120) === 14 * 60 && m.inicioDelDescanso(13, 180) === 13 * 60 && m.inicioDelDescanso(17, 120) === 16 * 60, 'calor-entre-13-y-18', `${m.inicioDelDescanso(15, 120)} ${m.inicioDelDescanso(13, 180)} ${m.inicioDelDescanso(17, 120)}`)
  debe(m.inicioTrasComer(13 * 60, 120, 13 * 60 + 30, 11 * 60 + 30) === 14 * 60 + 45 && m.inicioTrasComer(14 * 60, 120, 13 * 60, 11 * 60) === 14 * 60 + 15 && m.inicioTrasComer(14 * 60, 120, 12 * 60, 12 * 60) === 14 * 60 && m.inicioTrasComer(13 * 60, 120, 16 * 60, 11 * 60) === 13 * 60, 'calor-primero-se-come', `${m.inicioTrasComer(13 * 60, 120, 13 * 60 + 30, 11 * 60 + 30)}`)
  debe(m.hayAlgoFijoEn([{ inicio: 15 * 60, minutos: 60 }], 14 * 60, 120) && !m.hayAlgoFijoEn([{ inicio: 17 * 60, minutos: 60 }], 14 * 60, 120), 'calor-con-entrada-no', 'una entrada a las 15:00 pisa el descanso')
  const roma = json('data/logros/roma.json')
  const junto = roma.historias_juntas?.find((j) => j.id === 'vaticano')
  debe(junto?.sitios.length === 3, 'vaticano-en-los-datos', JSON.stringify(junto))
  const c = await (await fetch(`${API}/api/destination-places`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: 'roma' }) })).json()
  const comp = c.companero
  const h = (n) => m.historiaDelSitio(n, comp)
  debe(comp.imprescindibles.length >= 8 && h('Coliseo') && h('Museos Vaticanos y Capilla Sixtina')?.clave === h('Plaza de San Pedro')?.clave && !h('Boca de la Verdad'), 'historia-solo-imprescindibles', `${comp.imprescindibles.length} · ${JSON.stringify(h('Basílica de San Pedro'))}`)

  // El emblema oculto: sin tarjetas de arriba; al lado de uno fuera de ruta, «Cerca de aquí».
  const avisos = sinComentarios(leer('src/components/route/hoy/AvisosDeCerca.tsx'))
  debe(!/TarjetaBrilla|Algo brilla|Más cerca/.test(avisos) && /HojaLlegadaOculta/.test(avisos), 'sin-algo-brilla', 'AvisosDeCerca solo tiene la hoja de llegada')
  const s = { sitio: 'x', hay_emblema: true, hay_pedazo: false, en_ruta_hoy: false, dentro: false, al_borde_m: 120 }
  debe(queEnsenar([s]).junto_a === 'x' && queEnsenar([{ ...s, dentro: true, al_borde_m: 0 }]).juego === 'llegada' && queEnsenar([{ ...s, en_ruta_hoy: true }]).junto_a === null, 'oculto-fuera-de-ruta', JSON.stringify(queEnsenar([s])))

  // Los sonidos: los dos de los mensajes y la notificación, con su tarjeta; el buenos días, la llegada, la vuelta, el fin del día y «Mañana», sin sonido.
  const estudio = leer('src/lib/sonidos/estudio.ts')
  const partituras = leer('src/lib/sonidos/partituras.ts')
  for (const id of ['mensaje_suave', 'mensaje_urgente', 'notificacion']) debe(estudio.includes(`'${id}'`) && partituras.includes(`'${id}'`), 'sonido-con-tarjeta', id)
  for (const f of ['BloqueBuenosDias', 'TarjetaDeLlegada', 'VueltaH14', 'TarjetaDeCierre', 'TarjetaDeManana']) {
    const ruta = `src/components/route/hoy/v2/${f}.tsx`
    if (fs.existsSync(ruta)) debe(!/sonarMensaje|useSonidoDeMensaje|urgente=/.test(leer(ruta)), 'sin-sonido', f)
  }

  console.log('   Las notificaciones (base de datos y envío de mentira)')
  comprobarNotificaciones && (await comprobarNotificaciones((c2, regla, texto) => debe(c2, regla, texto)))
}

/* ═══ Ayudas de navegador ═══ */
const ZONA = '[data-hoy-avisos]'
const abrirZona = async (a) => {
  await a.evaluar("(() => { if (!document.querySelector('[data-hoy-avisos-desplegados]')) document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()")
  await a.esp(700)
}
const SECO = { probability: Array(24).fill(0), precipitation: Array(24).fill(0), cloud: Array(24).fill(10), gust: Array(24).fill(10), temp: Array(24).fill(20) }
const grados = (n) => ({ ...SECO, temp: Array(24).fill(n) })
const poner = async (a, p) => {
  await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(p)}; window.dispatchEvent(new Event('hoy1-tiempo')); true`)
  await a.esp(1200)
}
const limpiar = async (a) => {
  await a.evaluar(`(async () => { ${R}.getState().setMode('explore'); return true })()`)
  await a.esp(600)
  await a.evaluar("(() => { delete window.__adelantoOpinionMs; Object.keys(localStorage).filter((k) => /^trazo:(companero|buenos|frases|ganchos|historia|opinion|calor|mensaje|aviso)/.test(k)).forEach((k) => localStorage.removeItem(k)); return true })()")
}
const paradasDe = (v, n) => v.ev(`(async () => { const K = await import('/src/lib/stopKind.ts'); const r = ${R}.getState().route; const d = r.days.find((x) => x.dayNumber === ${n}); return K.numberedStopsOf(d).map((s) => ({ id: s.id, n: s.name, t: s.time, lat: s.coordinates?.lat, lng: s.coordinates?.lng })) })()`)
const diaDe = (v, nombre) => v.ev(`${R}.getState().route.days.find((d) => d.stops.some((s) => s.name === ${JSON.stringify(nombre)}))?.dayNumber ?? null`)
/** Todo visto antes de `nombre` en el día `n` (para que sea la siguiente). */
const siguienteEs = (v, n, nombre) =>
  v.a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); const i = d.stops.findIndex((s) => s.name === ${JSON.stringify(nombre)}); d.stops = d.stops.map((s, k) => ({ ...s, saltada: false, checkedInAt: k < i ? '2026-10-19T08:00:00Z' : null })); st.setState({ route: r }); return true })()`)
/** Antes de una captura: fuera SOLO lo que se abre solo encima («Tus logros», una pantalla de logro y «Hoy ya no da tiempo a todo»); la hoja que se quiere capturar no se toca. */
const despejar = async (a) => {
  for (let i = 0; i < 10; i++) {
    const hubo = await a.evaluar("(() => { const t = (x) => (x.textContent || '').trim(); const botones = Array.from(document.querySelectorAll('button')); let b = botones.find((x) => /^(Saltar|Seguir)$/.test(t(x)) && !x.closest('[data-hoy-siguiente]') && !x.closest('[data-hoy-avisos]') && !x.closest('[data-hoy-descanso]')); for (const d of document.querySelectorAll('[role=dialog]')) { if (b) break; const s = t(d); if (/Hoy ya no da tiempo a todo/.test(s)) b = Array.from(d.querySelectorAll('button')).find((x) => t(x) === 'Dejarlo como está'); else if (/^Tus logros/.test(s)) b = d.querySelector('button[aria-label=Cerrar]') } if (!b) return false; b.click(); return true })()")
    if (!hubo) break
    await a.esp(900)
  }
}
const foto = async (a, nombre, sel = null) => {
  if (!CAPTURAS) return
  await despejar(a)
  fs.mkdirSync(DIR, { recursive: true })
  await a.evaluar("(async () => { (await import('/src/store/useAvisoDeAbajo.ts')).useAvisoDeAbajo.getState().vaciar(); return true })()")
  await a.esp(500)
  if (sel) await a.evaluar(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
  else await a.evaluar("(() => { (document.querySelector('[data-hoy]') ?? document.body).scrollIntoView({ block: 'start' }); window.scrollTo(0, 0); return true })()")
  await a.esp(1100)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
const sonados = (a) => a.evaluar("Object.keys(localStorage).filter((k) => k.startsWith('trazo:mensaje:sonado:'))")

async function parteRoma() {
  console.log('2. HOY en Roma (iPhone 390x844)')
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a, ev, hay, texto, clic } = v
  try {
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(grados(24))}; true`)
    const n = await diaDe(v, 'Coliseo')
    const coliseo = (await paradasDe(v, n)).find((s) => s.n === 'Coliseo')
    const cerca = { lat: coliseo.lat + 0.0002, lng: coliseo.lng }

    // T1: la pastilla con tiempo y sin él.
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 11 * 60 + 45 })
    await a.esp(2500)
    const conDato = await texto('[data-hoy-pastilla-hora]')
    debe(/11:45/.test(conDato) && /24 °C/.test(conDato) && (await hay('[data-hoy-pastilla-hora=sol]')), 't1-pastilla', conDato)
    await foto(a, '1_t1_pastilla')
    await poner(a, { ...SECO, temp: undefined })
    const sinDato = await texto('[data-hoy-pastilla-hora]')
    debe(sinDato.trim() === '11:45', 't1-sin-dato-solo-la-hora', sinDato)
    await poner(a, grados(24))

    // S1: al llegar al Coliseo.
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.esp(4000)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(900)
    const msg = await texto('[data-hoy-historia]')
    debe(/Ya estás en el Coliseo\. ¿Te cuento su historia mientras lo ves\?/.test(msg), 's1-al-llegar', msg || (await texto('[data-hoy-siguiente]')))
    const botones = () => a.evaluar("['que-vas-a-ver','escuchar','haz-tu-foto'].map((d) => document.querySelector('[data-hoy-icono=' + d + ']')).filter(Boolean).length")
    const arriba = () => a.evaluar("(() => { const b = document.querySelector('[data-hoy-icono=escuchar]'); const s = document.querySelector('[data-hoy-siguiente]'); return b && s ? Math.round(b.getBoundingClientRect().top - s.getBoundingClientRect().top) : null })()")
    const con = await arriba()
    const cuantos = await botones()
    debe(cuantos === 3 && (await hay('[data-hoy-icono=escuchar]')), 's1-los-botones-siguen', `${cuantos} botones`)
    await foto(a, '2_s1_a_pie', '[data-hoy-historia]')
    debe((await sonados(a)).some((k) => k.includes('historia:')), 's1-suena-suave', (await sonados(a)).join(' '))
    await clic('[data-hoy-historia-x] button')
    await a.esp(900)
    const sin = await arriba()
    debe(!(await hay('[data-hoy-historia]')) && con != null && sin != null && Math.abs(con - sin) <= 1, 's1-no-empuja', `con el mensaje ${con} · sin él ${sin}`)
    // Otra llegada, para probar el botón de las ondas.
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 11 * 60, pos: cerca })
    await a.esp(4000)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(900)
    // El Chrome de prueba no tiene voces ni deja sonar el audio: se hace como que suena.
    await a.evaluar("(() => { HTMLMediaElement.prototype.play = () => Promise.resolve(); window.speechSynthesis.speak = () => {}; return true })()")
    await clic('[data-hoy-icono=escuchar]')
    await a.esp(1500)
    debe(!(await hay('[data-hoy-historia]')) && (await hay('[data-hoy-icono=escuchar][data-sonando]')), 's1-al-pulsar-las-ondas', `mensaje ${(await hay('[data-hoy-historia]')) ? 'sigue' : 'fuera'} · encendido ${await hay('[data-hoy-icono=escuchar][data-sonando]')}`)
    await a.evaluar("(async () => { window.speechSynthesis?.cancel(); return true })()")
    await montar(v, { dia: n, min: 11 * 60 + 5, pos: cerca })
    await a.esp(3500)
    debe(!(await hay('[data-hoy-historia]')), 's1-una-vez', 'no vuelve a salir')

    // S1 no sale en un sitio que no es imprescindible.
    const otra = (await paradasDe(v, n)).find((s) => !/Coliseo|Foro|Trevi|Panteón|Navona|España|Angelo|Trastevere|Vatican|San Pedro/.test(s.n))
    if (otra) {
      await limpiar(a)
      await siguienteEs(v, n, otra.n)
      await montar(v, { dia: n, min: 13 * 60, pos: { lat: otra.lat, lng: otra.lng } })
      await a.esp(3500)
      debe(!(await hay('[data-hoy-historia]')), 's1-solo-imprescindibles', otra.n)
    }

    // G1: después de [He terminado].
    await limpiar(a)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 11 * 60 + 30, pos: cerca })
    await a.esp(3500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(600)
    await clic('[data-hoy-he-terminado]')
    await a.esp(2500)
    // (V104e) La pregunta ya NO sale al momento: sale unos 10 min después, la última y sin nada encima.
    await abrirZona(a)
    debe(!(await hay('[data-hoy-gusta]')), 'g1-no-al-momento', 'justo después de [He terminado] no sale (V104e)')
    await a.evaluar("(() => { window.__adelantoOpinionMs = 10.5 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1200)
    for (let i = 0; i < 8; i++) { const hubo = await a.evaluar("(() => { const d = document.querySelector('[role=dialog][aria-modal=true]'); if (!d) return false; const b = [...d.querySelectorAll('button')].find((x) => /^(Saltar|Seguir|Cerrar|Entendido|Vale)$/.test((x.textContent || '').trim()) || x.getAttribute('aria-label') === 'Cerrar'); if (!b) return false; b.click(); return true })()"); if (!hubo) break; await a.esp(900) }
    await abrirZona(a)
    const g = await texto('[data-hoy-gusta]')
    debe(/Coliseo/.test(g) && (await hay('[data-hoy-gusta][data-sitio="Coliseo"]')) && (await hay('[data-gusta-corazon]')), 'g1-con-el-sitio', g || (await texto(ZONA)))
    await foto(a, '4_g1_te_ha_gustado', '[data-hoy-gusta]')
    await clic('[data-gusta-corazon]')
    await a.esp(120)
    debe((await hay('[data-hoy-gusta="apuntado"]')) && !/Apuntado/.test(await texto('[data-hoy-gusta]')), 'g1-apuntado', 'el corazón se llena y ya no dice «¡Apuntado!» (V104e)')
    await a.esp(900)
    debe(!(await hay('[data-hoy-gusta]')), 'g1-se-va-sola', 'la tarjeta se va al momento (V104e)')
    // El tope: 3 al día.
    await limpiar(a)
    await a.evaluar(`(async () => { const st = ${R}.getState(); const ini = st.route.answers.dateRange.start; const iso = new Date(new Date(ini + 'T12:00:00Z').getTime() + (${n} - 1) * 86400000).toISOString().slice(0, 10); window.__iso = iso; return true })()`)
    await siguienteEs(v, n, 'Coliseo')
    await montar(v, { dia: n, min: 11 * 60 + 30, pos: cerca })
    await a.evaluar(`(async () => { const st = ${R}.getState(); localStorage.setItem('trazo:opinion:preguntadas:' + st.route.id, JSON.stringify(['a','b','c'].map((x) => ({ nombre: x, fecha: st.dev_simulated_today_iso })))); return true })()`)
    await a.esp(2500)
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
    await a.esp(600)
    await clic('[data-hoy-he-terminado]')
    await a.esp(2500)
    await a.evaluar("(() => { window.__adelantoOpinionMs = 10.5 * 60000; window.dispatchEvent(new Event('trazo:opinion-cambia')); return true })()")
    await a.esp(1200)
    await abrirZona(a)
    debe(!(await hay('[data-hoy-gusta]')), 'g1-maximo-tres', 'la cuarta no sale')

    // Calor.
    const calor = async ({ t, familia = false, entrada = false }) => {
      await limpiar(a)
      await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(grados(t))}; true`)
      await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); r.answers.companion = ${familia ? "'family'" : "'couple'"}; r.days.forEach((d) => { d.stops = d.stops.filter((s) => !s.isBreak).map((s) => ({ ...s, saltada: false, checkedInAt: null, reservedId: undefined, reservationTime: undefined })) }); st.setState({ route: r }); return true })()`)
      const reservas = entrada ? [{ id: 'ent-calor', kind: 'entrada', name: 'Coliseo', refId: 'Coliseo', placeNames: ['Coliseo'], time: '15:00', createdAt: new Date().toISOString() }] : []
      await montar(v, { dia: 2, min: 11 * 60 + 30, reservas })
      await poner(a, grados(t))
      await a.esp(2500)
      await abrirZona(a)
      return (await hay('[data-hoy-calor]')) ? texto('[data-hoy-calor]') : ''
    }
    const si = await calor({ t: 31 })
    debe(/31/.test(si) && /Sí, descansamos/.test(si), 'calor-31', si || (await texto(ZONA)))
    await foto(a, '6_calor_c1', '[data-hoy-calor]')
    await clic('[data-calor-si]')
    await a.esp(2000)
    debe(await hay('[data-descanso-rato="120"][aria-pressed=true]'), 'calor-2-horas-relleno', 'Un descanso con 2 h')
    await foto(a, '7_calor_un_descanso', '[data-descanso-anadir]')
    await clic('[data-descanso-anadir]')
    await a.esp(2000)
    const queda = await a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')
    const intro = await texto('[data-propuesta-intro]')
    const horas = /a las (d{1,2}):(d{2}), descansas.* de (d{1,2}):(d{2})/.exec(intro)
    debe(/Así queda tu tarde/.test(queda) && (await hay('[data-propuesta-aplicar]')) && (!horas || Number(horas[3]) * 60 + Number(horas[4]) > Number(horas[1]) * 60 + Number(horas[2])), 'calor-asi-queda-tu-tarde', (await texto('[data-propuesta-intro]')) || queda.slice(-300))
    await foto(a, '8_calor_asi_queda', '[data-propuesta-aplicar]')
    await a.evaluar("(() => { document.querySelector('[data-propuesta-dejar]')?.click(); return true })()")
    const fam = await calor({ t: 33, familia: true })
    debe(/niños|peques/i.test(fam), 'calor-familia-su-frase', fam || (await texto(ZONA)))
    await clic('[data-calor-si]')
    await a.esp(2000)
    debe(await hay('[data-descanso-rato="180"][aria-pressed=true]'), 'calor-familia-3-horas', 'Un descanso con 3 h')
    await a.evaluar("(() => { document.querySelector('[role=dialog] button[aria-label=Cerrar]')?.click(); return true })()")
    debe((await calor({ t: 28 })) === '', 'calor-28-no', 'no sale')
    debe((await calor({ t: 31, entrada: true })) === '', 'calor-con-entrada-a-las-15-no', 'no sale')
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; true`)

    // El emblema oculto: la hoja al llegar, también fuera de ruta; al lado, «Cerca de aquí» sin decirlo; nunca «Algo brilla» ni «Más cerca…».
    const sitio = { sitio: 'boca', nombre: 'Boca de la Verdad', en_sitio: 'en la Boca de la Verdad', a_sitio: 'a la Boca de la Verdad', metros: 210, radio_m: 60, al_borde_m: 120, dentro: false, en_ruta_hoy: false, hay_emblema: true, emblema_nombre: 'La mentira', hay_pedazo: false, coleccion_nombre: null }
    const cercaDe = async (extra) => {
      await a.evaluar(`window.__hoy1Cerca = ${JSON.stringify({ ok: true, juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null, retos: [], cerca: [], ...extra })}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); true`)
      await a.esp(2500)
    }
    await limpiar(a)
    await montar(v, { dia: 2, min: 11 * 60 })
    await cercaDe({ juego: 'brilla', juego_sitio: 'boca', junto_a: 'boca', cerca: [sitio] })
    await abrirZona(a)
    const junto = await texto('[data-fuera-de-ruta]')
    const pantalla = await a.evaluar('document.body.innerText')
    debe(/Boca de la Verdad/.test(junto) && !/emblema|oculto/i.test(junto), 'oculto-cerca-sin-decirlo', junto || (await texto(ZONA)))
    debe(!/Algo brilla|Más cerca\.\.\.|Más cerca…/.test(pantalla), 'oculto-sin-tarjetas-de-arriba', 'ni «Algo brilla» ni «Más cerca…»')
    await foto(a, '9_oculto_cerca', '[data-fuera-de-ruta]')
    await limpiar(a)
    await a.evaluar("Object.keys(localStorage).filter((k) => /juego|salio|oculto/.test(k)).forEach((k) => localStorage.removeItem(k)); true")
    await montar(v, { dia: 2, min: 11 * 60 })
    await cercaDe({ juego: 'llegada', juego_sitio: 'boca', cerca: [{ ...sitio, dentro: true, al_borde_m: 0, metros: 10 }] })
    const hoja = await texto('[data-juego=llegada]')
    debe(/Emblema Oculto/.test(hoja) && /Hacer la foto/.test(hoja), 'oculto-hoja-al-llegar-fuera-de-ruta', hoja || 'no sale')
    await foto(a, '10_oculto_al_llegar')
    await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); window.__hoy1Cerca = undefined; return true })()")

    // Los buenos días, sin sonido.
    await limpiar(a)
    await montar(v, { dia: 2, min: 8 * 60 })
    await a.esp(3000)
    const s = await sonados(a)
    debe((await hay('[data-hoy-buenos-dias]')) && !s.some((k) => /buenos|manana/.test(k)), 'buenos-dias-sin-sonido', s.join(' ') || 'ningún mensaje ha sonado')

    // El Vaticano: un solo mensaje.
    const nv = await diaDe(v, 'Museos Vaticanos y Capilla Sixtina')
    if (nv) {
      const museos = (await paradasDe(v, nv)).find((x) => /Museos Vaticanos/.test(x.n))
      await limpiar(a)
      await siguienteEs(v, nv, museos.n)
      await montar(v, { dia: nv, min: 10 * 60, pos: { lat: museos.lat, lng: museos.lng } })
      await a.esp(4000)
      await a.evaluar("(() => { document.querySelector('[data-juego-boton=cerrar]')?.click(); return true })()")
      await a.esp(900)
      const t = await texto('[data-hoy-historia]')
      debe(/Ya estás en el Vaticano/.test(t), 's1-vaticano', t || (await texto('[data-hoy-siguiente]')).slice(0, 200))
      await foto(a, '3_s1_vaticano', '[data-hoy-historia]')
    }
  } finally {
    await v.cerrar()
  }
}

async function parteLanza() {
  console.log('3. HOY en Lanzarote: la historia en el coche')
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a, ev, hay, texto } = v
  try {
    await a.evaluar(`window.__hoy1Tiempo = ${JSON.stringify(SECO)}; window.__hoy1HoraLocal = 10; true`)
    const n = await ev(`${R}.getState().route.days.find((d) => d.stops.some((s) => /Montañas del Fuego|Timanfaya/.test(s.name)))?.dayNumber ?? null`)
    const nombre = await ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.find((s) => /Montañas del Fuego|Timanfaya/.test(s.name)).name`)
    const carretera = async (min) => {
      await limpiar(a)
      await siguienteEs(v, n, nombre)
      await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.dayNumber === ${n}); const s = d.stops.find((x) => x.name === ${JSON.stringify(nombre)}); s.trayectoCoche = { ...(s.trayectoCoche ?? {}), modo: 'coche', minutos: ${min}, aparcar_min: 0 }; if (d.coche?.ida && d.stops.filter((x) => !x.isBreak)[0]?.id === s.id) d.coche.ida = { ...d.coche.ida, minutos: ${min}, aparcar_min: 0 }; st.setState({ route: r }); return true })()`)
      await montar(v, { dia: n, min: 10 * 60 })
      await a.esp(3500)
      await abrirZona(a)
      return (await hay('[data-hoy-historia-coche]')) ? texto('[data-hoy-historia-coche]') : ''
    }
    const largo = await carretera(25)
    debe(/Nos quedan 25 min de carretera hasta .*¿Te cuento su historia por el camino\?/.test(largo) && /Escuchar/.test(largo), 's1-coche-25', largo || (await texto(ZONA)))
    await foto(a, '11_s1_coche', '[data-hoy-historia-coche]')
    const corto = await carretera(8)
    debe(corto === '', 's1-coche-8-no', corto || 'no sale')
    await limpiar(a)
    await montar(v, { dia: n, min: 11 * 60 + 45 })
    await a.esp(2000)
    debe(/11:45/.test(await texto('[data-hoy-pastilla-hora]')), 't1-lanzarote', await texto('[data-hoy-pastilla-hora]'))
    await poner(a, grados(31))
    await a.esp(2000)
    await abrirZona(a)
    const c = (await hay('[data-hoy-calor]')) ? await texto('[data-hoy-calor]') : ''
    console.log('   (calor en Lanzarote)', c || 'no sale este día (excursión, hora fija o descanso)')
  } finally {
    await v.cerrar()
  }
}

try {
  if (va('pura')) await partePura()
  if (va('roma')) await parteRoma()
  if (va('lanza')) await parteLanza()
} catch (e) {
  console.error(e)
  fallos.push({ regla: 'excepcion', texto: String(e?.stack ?? e) })
}
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
console.log(`\npruebaV94b${QUE === 'todo' ? '' : ` (${QUE})`}: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log('  -', f.regla, String(f.texto).slice(0, 600))
process.exit(fallos.length ? 1 : 0)
