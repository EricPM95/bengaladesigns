// V104d · EL DESCANSO (E1, E2 y E3), LA REGLA DE LAS HOJAS DE PROPUESTA, «+ Añadir» SIN CUADRITO, TEXTOS SUELTOS Y EL MOVIMIENTO AL TOCAR [···].
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV104d.mjs [pura|roma|lanza]      (sin argumento: todas)
// Con CAPTURAS=1 deja las capturas del repaso en docs/dias/V104d_capturas/ (390 px).
// No toca el Supabase de producción (cuentas=off, Supabase bloqueado). Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { abrirV80, R } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V104d_capturas'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 260))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')

/* ═══ 1. Sin navegador ═══ */
async function partePura() {
  console.log('1. Funciones puras y textos (sin navegador)')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v104d-')), 'puras.mjs')
  await build({ stdin: { contents: "export * from './src/lib/descanso.ts'; export * from './src/lib/tarjetasDePropuesta.ts'", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error', define: { 'import.meta.env': '{}' } })
  const m = await import(pathToFileURL(salida).href)
  debe(m.franjaDe(11 * 60 + 59) === 'tu mañana' && m.franjaDe(13 * 60) === 'tu tarde' && m.franjaDe(19 * 60 + 59) === 'tu tarde' && m.franjaDe(20 * 60) === 'tu noche', 'franja-del-dia', 'mañana hasta las 12:00, tarde hasta las 20:00, noche después (a las 13:00 ya es la tarde)')
  debe(m.textoDeRetraso(40) === '40 min' && m.textoDeRetraso(180) === '3 h' && m.textoDeRetraso(70) === '1 h 10 min', 'retraso-texto', '40 min · 3 h · 1 h 10 min')
  // La regla de toda hoja de propuesta: nada de tarjeta para quien solo cambia de hora; la franja verde nunca nombra lo de ANTES.
  const parada = (id, time, extra = {}) => ({ id, time, name: id.toUpperCase(), durationMinutes: 30, coordinates: { lat: 41.9, lng: 12.5 }, photoUrl: '', ...extra })
  const dia = { id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('a', '09:00'), parada('b', '10:00'), parada('c', '11:00'), parada('d', '12:00'), parada('e', '13:00')], meals: [] }
  const ruta = { id: 'r', destination: 'Roma', days: [dia], answers: { dateRange: { start: '2026-09-07', end: '2026-09-07' } } }
  const campo = (id, antes, despues) => ({ t: 'campo', dia: 'd1', id, antes: { time: antes, saltada: false }, despues: { time: despues, saltada: false } })
  const prop = (ops) => ({ id: 'p', tipo: 'retraso', intro: 'x', cambia: { titulo: 'x', detalle: '' }, mantiene: { titulo: 'tus reservas', detalle: '' }, ops, quitadas: [], corridas: ops.length, intactas: [] })
  const p1 = prop([campo('c', '11:00', '11:40'), campo('d', '12:00', '12:40')])
  debe(m.tarjetasDePropuesta(p1, ruta).length === 0 && m.corridasDePropuesta(p1, ruta) === 2, 'p3-sin-tarjeta', 'dos sitios que solo cambian de hora: ninguna tarjeta y 2 en la cuenta de la línea')
  debe(/2 sitios cambian de hora, el mismo día/.test(m.lineaDeCorridas(2) ?? '') && m.lineaDeCorridas(0) === null && /Otro sitio cambia de hora/.test(m.lineaDeCorridas(1) ?? ''), 'p3-linea', m.lineaDeCorridas(2))
  const f1 = m.franjaDePropuesta(p1, ruta)
  debe(f1 === 'Sigue igual: E' && !/A|B/.test((f1 ?? '').replace('Sigue igual: ', '')), 'p3-franja-solo-despues', `cambian C y D: la franja nombra solo lo de después que se queda («${f1}»), nunca A ni B`)
  const f2 = m.franjaDePropuesta(prop([campo('e', '13:00', '13:40')]), ruta)
  debe(f2 === null, 'p3-franja-vacia', `cambia lo último: nada de después se queda, sin franja (${f2})`)
  const f3 = m.franjaDePropuesta(prop([campo('a', '09:00', '09:40')]), ruta)
  debe(/B/.test(f3 ?? '') && !/A\b/.test(f3 ?? ''), 'p3-franja-primero', `cambia la primera: se nombran las de detrás (${f3})`)
  // Lo que sí lleva tarjeta: lo que sale a otro día.
  const sacar = { t: 'sacar', dia: 'd1', stop: dia.stops[3], indice: 3, mealAntes: undefined, mealDespues: undefined }
  const p2 = prop([sacar, { t: 'sobra_meter', dia: 'd1', stop: dia.stops[3] }])
  debe(m.tarjetasDePropuesta(p2, ruta).length === 1 && m.tarjetasDePropuesta(p2, ruta)[0].aPendientes === true, 'p3-lo-que-sale', 'lo que sale del día sí lleva tarjeta')
  // El catálogo de sitios de descanso no cambia; el texto del café, sí.
  const guia = leer('docs/GUIA_DEL_COMPANERO.md')
  const textos = leer('src/lib/textosCompanero.ts')
  debe(/Tómate un café o un helado\. Te enseñamos los sitios abiertos cerca cuando llegues\./.test(guia) && /un café o un helado\. \$\{g\(v, 'Os enseñamos', 'Te enseñamos'\)\} los sitios abiertos cerca cuando/.test(textos), 'p1-cafe-guia', 'la línea del café, en la guía y en textosCompanero (con su versión de grupo)')
}

/* ═══ Utilidades de DÍAS ═══ */
const anadirAntesDe = (a, nombre) => a.evaluar(`(() => {
  const hojas = [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === ${JSON.stringify(nombre)} && e.getClientRects().length)
  const botones = [...document.querySelectorAll('button')].filter((b) => (b.textContent || '').trim() === '+ Añadir' && b.getClientRects().length)
  for (const h of hojas) {
    const antes = botones.filter((b) => b.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)
    const b = antes[antes.length - 1]
    if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return true }
  }
  return false
})()`)
async function abrirDias(v, n) {
  await v.ev(`${R}.getState().setActiveDayId(null)`)
  await v.ev(`${R}.getState().setMode('days')`)
  await v.a.esp(700)
  await v.ev(`${R}.getState().setActiveDayId(${R}.getState().route.days.find((d) => d.dayNumber === ${n}).id)`)
  await v.a.esp(3000)
}
/** Con pase = `completa`; sin pase = `gratis` (la dirección manda; se lee al abrir la hoja). */
const ponerPase = (a, que) => a.evaluar(`sessionStorage.setItem('trazo:version', ${JSON.stringify(que === 'con' ? 'completa' : 'gratis')}); Object.keys(localStorage).filter((k) => k.startsWith('jutrip:descanso-pase:')).forEach((k) => localStorage.removeItem(k)); true`)
const fotoDe = async (a, nombre) => {
  if (!CAPTURAS) return
  await a.esp(900)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}
/** Elige un descanso en el hueco de antes de `antes` y deja la hoja de «cómo queda» abierta; devuelve su caso (e1, e2, e3) o null (se guardó sin preguntar). */
async function elegirDescanso(v, { n, antes, tipo, min, pase }) {
  const { a, ev, clic } = v
  await ev(`${R}.setState({ route: structuredClone(window.__orig), accommodationSelections: {} })`)
  await ponerPase(a, pase)
  await abrirDias(v, n)
  if (!(await anadirAntesDe(a, antes))) return 'sin-hueco'
  await a.esp(800)
  await clic('[data-opcion-hoja="tomarse-descanso"]')
  await a.esp(1200)
  await clic(`[data-opcion-hoja="${tipo}"]`)
  await clic(`[data-descanso-rato="${min}"]`)
  await clic('[data-descanso-anadir]')
  await a.esp(1800)
  return a.evaluar("document.querySelector('[data-descanso-despues]')?.dataset.descansoDespues ?? null")
}
const dia = (ev, n) => ev(`${R}.getState().route.days.find((d) => d.dayNumber === ${n})`)
const resumenDelDia = (d) => JSON.stringify({ s: d.stops.map((s) => [s.id, s.time, !!s.saltada]), p: (d.spareStops ?? []).map((s) => s.id) })

/* ═══ 2. Roma ═══ */
async function parteRoma() {
  console.log('2. DÍAS en Roma (iPhone 390x844): el descanso, E1, E2 y E3')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  try {
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
    await ev(`(window.__orig = structuredClone(${R}.getState().route)) && true`)
    const antesTodo = JSON.stringify((await ev(`${R}.getState().route.days`)).map((d) => resumenDelDia(d)))

    // ── P1: título y línea del café
    await ponerPase(a, 'con')
    await ev(`${R}.setState({ accommodationSelections: {} })`)
    await abrirDias(v, 3)
    await anadirAntesDe(a, 'Panteón')
    await a.esp(900)
    const filas = await texto('[data-hoja-opciones="anadir-en-hueco"]')
    debe(/Añadir parada Elige un lugar para visitar/.test(filas) && !/Elige un sitio para este hueco/.test(filas), 'p4-subtitulo', filas)
    debe(!(await hay('[data-hoja-opciones="anadir-en-hueco"] [data-hoja-opciones-foto]')), 'p4-sin-cuadrito', '«Añadir»: ni el cuadrito de la foto ni el degradado')
    debe(/ENTRE DOS PARADAS/i.test(filas) && /Añadir/.test(filas), 'p4-solo-titulo', 'solo «ENTRE DOS PARADAS» y «Añadir»')
    await fotoDe(v.a, 'roma_P4_anadir_sin_cuadrito')
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1500)
    const un = await texto('[data-hoja-opciones="un-descanso"]')
    debe(/^¿Cómo quieres descansar\?/.test(un) && !/Un descanso Un café/.test(un), 'p1-titulo', un.slice(0, 80))
    debe(/Un café o una pausa Tómate un café o un helado\. Te enseñamos los sitios abiertos cerca cuando llegues\./.test(un), 'p1-cafe', un.slice(0, 220))
    await fotoDe(v.a, 'roma_P1_como_quieres_descansar')
    await clic('[data-hoja-cerrar]')
    await a.esp(500)

    // ── E1 con pase y sin pase: café de 30 min
    for (const pase of ['con', 'sin']) {
      const caso = await elegirDescanso(v, { n: 3, antes: 'Panteón', tipo: 'cafe', min: 30, pase })
      const hoja = await texto('[data-descanso-despues]')
      debe(caso === 'e1', `e1-${pase}`, `${pase} pase, café de 30 min: ${caso}`)
      debe(/^¿Cómo quieres descansar\? Café de \d\d?:\d\d a \d\d?:\d\d Tu tarde sigue igual, solo \d+ min más tarde\. DESPUÉS SIGUES CON Panteón El \S+ a las \d\d?:\d\d/i.test(hoja), `e1-texto-${pase}`, hoja)
      debe(/Descansar de \d\d?:\d\d a \d\d?:\d\d/.test(hoja) && /Dejarlo como está/.test(hoja), `e1-botones-${pase}`, 'el dorado dice lo que hace y [Dejarlo como está]')
      debe(!(await hay('[data-propuesta-tarjetas]')) && !(await hay('[data-franja-sigue-igual]')) && !(await hay('[data-descanso-pase]')), `e1-sin-extras-${pase}`, 'sin tarjetas de cambios, sin franja verde y sin tarjeta del pase')
      debe((await ev("document.querySelectorAll('[data-propuesta-aplicar]').length")) === 1, `e1-un-dorado-${pase}`, 'un solo botón dorado')
      const foto1 = await ev("(() => { const i = document.querySelector('[data-descanso-siguiente] img'); return i ? i.naturalWidth : -1 })()")
      debe(foto1 > 0 || (await ev("Boolean(document.querySelector('[data-descanso-siguiente] [data-parada-foto], [data-descanso-siguiente] img')) ")), `e1-foto-real-${pase}`, `foto del primer sitio de después (ancho ${foto1})`)
      await fotoDe(v.a, `roma_E1_cafe30_${pase}_pase`)
      // Aceptar: el descanso entra y lo de después va más tarde.
      const antes = await dia(ev, 3)
      await clic('[data-propuesta-aplicar]')
      await a.esp(2000)
      const despues = await dia(ev, 3)
      const i = despues.stops.findIndex((s) => s.descanso)
      debe(i >= 0 && despues.stops.length === antes.stops.length + 1 && despues.stops[i + 1].name === 'Panteón' && despues.stops[i + 1].time > antes.stops.find((s) => s.name === 'Panteón').time, `e1-aplicar-${pase}`, `descanso a las ${despues.stops[i]?.time}; el Panteón pasa de ${antes.stops.find((s) => s.name === 'Panteón').time} a ${despues.stops[i + 1]?.time}`)
    }

    // ── Dejarlo como está
    await elegirDescanso(v, { n: 3, antes: 'Panteón', tipo: 'cafe', min: 30, pase: 'sin' })
    const guardada = resumenDelDia(await dia(ev, 3))
    await clic('[data-propuesta-dejar]')
    await a.esp(800)
    debe(!(await hay('[data-descanso-despues]')) && resumenDelDia(await dia(ev, 3)) === guardada, 'e1-dejar', '[Dejarlo como está] cierra y no cambia nada')

    // ── E2 (con pase y no cabe todo) y E3 (sin pase y el día ya no cuadra): 3 h de descanso en el alojamiento
    const e2 = await elegirDescanso(v, { n: 3, antes: 'Plaza del Campidoglio', tipo: 'alojamiento', min: 180, pase: 'con' })
    debe(e2 === 'e2', 'e2-caso', `con pase, 3 h antes del Campidoglio: ${e2}`)
    const h2 = await texto('[data-descanso-despues]')
    debe(/^¿Cómo quieres descansar\? Descanso en tu alojamiento de \d\d?:\d\d a \d\d?:\d\d El resto de tu tarde, 3 h( \d+ min)? más tarde\. /.test(h2), 'e2-texto', h2.slice(0, 200))
    debe(/(PASA A OTRO DÍA|SALE DE ESTE DÍA|VA A LUGARES PENDIENTES)/i.test(h2) && (await ev("document.querySelectorAll('[data-propuesta-tarjetas] [data-tarjeta-del-sitio]').length")) <= 3 && /y \d+ más/.test(h2), 'e2-tarjetas', 'tarjetas solo de lo que sale del día (3 y «y N más»)')
    debe((await ev("[...document.querySelectorAll('[data-propuesta-tarjetas] [data-tarjeta-del-sitio]')].every((t) => /Lugares pendientes|Pasa al|Se quita/.test(t.innerText))")), 'e2-solo-lo-que-sale', 'ninguna tarjeta de un sitio que sigue el mismo día')
    debe(/Descansar y ordenar mi día/.test(h2) && /Solo añadir el descanso/.test(h2) && /Dejarlo como está/.test(h2), 'e2-botones', 'dorado, claro y la salida')
    debe((await ev("document.querySelectorAll('[data-propuesta-aplicar]').length")) === 1 && (await hay('[data-descanso-solo]')) && (await hay('[data-propuesta-dejar]')), 'e2-un-dorado', 'un solo dorado; [Solo añadir…] claro; la salida, texto pequeño')
    const orden = await ev("(() => { const y = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1; return [y('[data-descanso-ordenar]'), y('[data-descanso-solo]'), y('[data-propuesta-dejar]')] })()")
    debe(orden[0] < orden[1] && orden[1] < orden[2], 'e2-orden', 'el dorado, debajo el claro y la salida al final')
    await fotoDe(v.a, 'roma_E2_alojamiento3h_con_pase')
    // [Solo añadir el descanso]: nada cambia de día y nada se quita.
    const antes2 = await dia(ev, 3)
    await clic('[data-descanso-solo]')
    await a.esp(2000)
    const despues2 = await dia(ev, 3)
    debe(despues2.stops.length === antes2.stops.length + 1 && !despues2.stops.some((s) => s.saltada) && (despues2.spareStops ?? []).length === (antes2.spareStops ?? []).length, 'e2-solo-anadir', 'solo añadir: ningún sitio se quita ni va a pendientes')
    debe(JSON.stringify((await ev(`${R}.getState().route.days`)).filter((d) => d.dayNumber !== 3).map(resumenDelDia)) === JSON.stringify(JSON.parse(antesTodo).filter((_, k) => k !== 2)), 'e2-otros-dias', 'los demás días, intactos')
    // [Descansar y ordenar mi día]: lo que no cabe sale a pendientes (aquí no hay otro día libre).
    await elegirDescanso(v, { n: 3, antes: 'Plaza del Campidoglio', tipo: 'alojamiento', min: 180, pase: 'con' })
    const antes3 = await dia(ev, 3)
    await clic('[data-descanso-ordenar]')
    await a.esp(2000)
    const despues3 = await dia(ev, 3)
    debe(despues3.stops.length < antes3.stops.length + 1 || (despues3.spareStops ?? []).length > (antes3.spareStops ?? []).length, 'e2-ordenar', `ordenar: sale lo que no cabe (${despues3.stops.length} paradas, ${(despues3.spareStops ?? []).length} en pendientes)`)

    const e3 = await elegirDescanso(v, { n: 3, antes: 'Plaza del Campidoglio', tipo: 'alojamiento', min: 180, pase: 'sin' })
    debe(e3 === 'e3', 'e3-caso', `sin pase, 3 h antes del Campidoglio: ${e3}`)
    const h3 = await texto('[data-descanso-despues]')
    debe(/^¿Cómo quieres descansar\? Descanso en tu alojamiento de \d\d?:\d\d a \d\d?:\d\d Tu día acabará sobre las \d\d?:\d\d\. DESPUÉS SIGUES CON /.test(h3), 'e3-texto', h3.slice(0, 220))
    debe(await hay('[data-descanso-pase]'), 'e3-pase', 'la tarjeta pequeña del pase, porque con el pase habría que mover algo')
    debe(/Con el Pase Roma, ordenamos tu día para que te dé tiempo a todo\./.test(await texto('[data-descanso-pase]')), 'e3-pase-texto', await texto('[data-descanso-pase]'))
    debe(!(await hay('[data-propuesta-tarjetas] [data-tarjeta-del-sitio]')) && !(await hay('[data-franja-sigue-igual]')), 'e3-sin-cambios', 'sin tarjetas de cambios ni franja verde')
    await fotoDe(v.a, 'roma_E3_alojamiento3h_sin_pase')
    const antes4 = await dia(ev, 3)
    await clic('[data-propuesta-aplicar]')
    await a.esp(2000)
    const despues4 = await dia(ev, 3)
    debe(despues4.stops.length === antes4.stops.length + 1 && !despues4.stops.some((s) => s.saltada) && (despues4.spareStops ?? []).length === (antes4.spareStops ?? []).length, 'e3-aplicar', 'sin pase se añade y punto: nada se quita ni cambia de día')
    // Una vez al día: la segunda vez, sin la tarjeta del pase.
    await ev(`${R}.setState({ route: structuredClone(window.__orig), accommodationSelections: {} })`)
    await abrirDias(v, 3)
    await anadirAntesDe(a, 'Plaza del Campidoglio')
    await a.esp(800)
    await clic('[data-opcion-hoja="tomarse-descanso"]')
    await a.esp(1200)
    await clic('[data-opcion-hoja="alojamiento"]')
    await clic('[data-descanso-rato="180"]')
    await clic('[data-descanso-anadir]')
    await a.esp(1800)
    debe((await a.evaluar("document.querySelector('[data-descanso-despues]')?.dataset.descansoDespues")) === 'e3' && !(await hay('[data-descanso-pase]')), 'e3-una-vez-al-dia', 'la tarjeta del pase sale como mucho una vez al día')
    await clic('[data-propuesta-dejar]')
    await a.esp(500)
    // Descanso de 30 min en lo último del día sin pase: «Tu día acabará…» solo si no cabe.
    await a.evaluar("sessionStorage.removeItem('trazo:version')")
  } finally {
    v.cerrar()
  }
}

/* ═══ 3. P4, P5 y P6 (Roma) ═══ */
async function parteHojas() {
  console.log('3. Hojas: cuadrito de la foto, textos sueltos, «Abierto siempre» y el movimiento al tocar [···]')
  const v = await abrirV80('roma', { demo: true })
  const { a, ev, clic, hay, texto } = v
  try {
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
    await ponerPase(a, 'con')
    await ev(`(async () => { const { paradaDeDescanso } = await import('/src/lib/descanso.ts'); const r = structuredClone(${R}.getState().route); const d = r.days.find((x) => x.dayNumber === 3); const s = paradaDeDescanso({ tipo: 'cafe', minutos: 30, desde: d.stops[0].coordinates }); s.time = '10:35'; d.stops.splice(1, 0, s); ${R}.setState({ route: r, accommodationSelections: {} }); return true })()`)
    await abrirDias(v, 3)
    // P6: los círculos [Ir] y [···] no se mueven al abrir la hoja.
    await a.evaluar("document.querySelector('[data-bloque-descanso]').scrollIntoView({ block: 'center' })")
    await a.esp(500)
    const pos = () => a.evaluar("(() => { const q = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10] : null }; return JSON.stringify([q('[data-bloque-descanso] [data-descanso-ir]'), q('[data-bloque-descanso] [data-descanso-menu]'), q('[data-bloque-descanso] [data-descanso-titulo]')]) })()")
    const p0 = await pos()
    await clic('[data-bloque-descanso] [data-descanso-menu]')
    await a.esp(900)
    const p1 = await pos()
    debe(p0 === p1, 'p6-no-se-mueven', `antes ${p0} · con la hoja ${p1}`)
    debe((await ev("document.querySelector('[data-hoja-menu]')?.style.display || getComputedStyle(document.querySelector('[data-hoja-menu]')).display")) === 'contents', 'p6-envoltorio', 'el envoltorio de la hoja del menú no ocupa sitio (display: contents)')
    await clic('[data-hoja-cerrar]')
    await a.esp(600)
    debe((await pos()) === p0, 'p6-al-cerrar', 'al cerrar, siguen en su sitio')
    // Una parada: el menú no mueve nada de la tarjeta.
    const snap = () => a.evaluar(`(() => { const o = []; for (const e of document.querySelectorAll('button, a, b, img')) { if (e.closest("[role='dialog']") || !e.getClientRects().length) continue; const r = e.getBoundingClientRect(); o.push(Math.round(r.left) + ',' + Math.round(r.top)) } return o.join(';') })()`)
    await a.evaluar("document.querySelector('button[data-menu-hoja=parada]')?.scrollIntoView({ block: 'center' })")
    await a.esp(500)
    const s0 = await snap()
    await clic('button[data-menu-hoja=parada]')
    await a.esp(900)
    // P4: la hoja de una parada CON foto lleva su cuadrito; SIN foto, no.
    const conFoto = await hay('[data-hoja-opciones="menu"] [data-hoja-opciones-foto], [data-hoja-menu] ~ * [data-hoja-opciones-foto], [role="dialog"] [data-hoja-opciones-foto]')
    const s1 = await snap()
    debe(s0 === s1, 'p6-parada', 'abrir el menú de una parada no mueve nada de la pantalla de debajo')
    // P5: «Cambiar parada» con su subtítulo.
    // V114b: el menú de una parada, solo títulos (sin línea gris en lo que sí se puede usar).
    debe(/Cambiar parada Solo lo veré por fuera Mover a otro día/ /* V130c */.test(await texto('[role="dialog"]')) && !/Elige otro sitio/.test(await texto('[role="dialog"]')), 'p5-cambiar', (await texto('[role="dialog"]')).slice(0, 200))
    await foto(a, 'roma_P5_menu_parada')
    await clic('[data-hoja-cerrar]')
    await a.esp(500)
    // Una parada CON foto de verdad: su cuadrito (una imagen mínima incluida en la propia dirección).
    await ev(`(async () => { const r = structuredClone(${R}.getState().route); const d = r.days.find((x) => x.dayNumber === 3); for (const s of d.stops) s.photoUrl = 'data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs='; ${R}.setState({ route: r }); return true })()`)
    await a.esp(600)
    await clic('button[data-menu-hoja=parada]')
    await a.esp(900)
    debe(await hay('[role="dialog"] [data-hoja-opciones-foto]'), 'p4-parada-con-foto', 'la hoja de una parada CON foto lleva su cuadrito')
    await clic('[data-hoja-cerrar]')
    await a.esp(500)
    // Una parada sin foto: sin cuadrito (nunca el degradado vacío).
    await ev(`(async () => { const r = structuredClone(${R}.getState().route); const d = r.days.find((x) => x.dayNumber === 3); for (const s of d.stops) { s.photoUrl = ''; delete s.fixedPhotoUrl }; ${R}.setState({ route: r }); return true })()`)
    await a.esp(600)
    await clic('button[data-menu-hoja=parada]')
    await a.esp(900)
    debe(!(await hay('[role="dialog"] [data-hoja-opciones-foto]')), 'p4-parada-sin-foto', `la hoja de una parada sin foto no lleva cuadrito (con foto: ${conFoto})`)
    // P5: quitar una parada → «Eliminado de tu ruta: X» con Deshacer.
    const nombre = await texto('[data-hoja-opciones-titulo]')
    await a.evaluar("(() => { const b = [...document.querySelectorAll(\"[role='dialog'] button\")].find((x) => /^Quitar parada/.test((x.innerText || '').trim())); b?.click(); return !!b })()")
    await a.esp(1200)
    const cuerpo = await a.evaluar('document.body.innerText.replace(/\\s+/g, " ")')
    debe(new RegExp(`Eliminado de tu ruta: ${nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(cuerpo) && /Deshacer/.test(cuerpo) && !/Quitada de tu ruta/.test(cuerpo), 'p5-aviso', `aviso: «${(cuerpo.match(/Eliminado de tu ruta: [^·]{0,60}/) ?? [''])[0]}»`)
    // P5: «Abierto siempre» en verde, en la tarjeta de DÍAS.
    await ev(`${R}.setState({ route: structuredClone(window.__orig ?? ${R}.getState().route) })`)
    await abrirDias(v, 3)
    const verde = await ev("(() => { const e = [...document.querySelectorAll('span')].find((s) => s.children.length <= 1 && (s.textContent || '').trim() === 'Abierto siempre'); return e ? getComputedStyle(e).color : null })()")
    debe(verde === null || verde === 'rgb(43, 127, 69)', 'p5-abierto-siempre', `«Abierto siempre» en verde (${verde ?? 'ninguna parada de este día lo dice'})`)
    // Las demás hojas con cuadrito: «¿De qué sitio es esta foto?» solo con una foto de verdad.
    const camara = leer('src/components/route/hoy/CamaraViaje.tsx')
    // V115b: al hacer o subir una foto no se pregunta nada (ya no hay «¿De qué sitio es esta foto?» con cuadrito).
    const sinComentarios = camara.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    debe(!/De qué (sitio|parada) es/.test(sinComentarios) && !/HojaDeParadas/.test(sinComentarios), 'p4-camara', 'la cámara ya no pregunta de qué sitio es la foto (V115b)')
    const ho = leer('src/components/ui/HojaOpciones.tsx')
    debe(/function FotoDeLaHoja/.test(ho) && /if \(!foto \|\| fallo === foto\) return null/.test(ho) && !/linear-gradient\(160deg,#C8B79A,#8A7A5A\)/.test(ho), 'p4-pieza', 'la pieza común solo pinta el cuadrito con una foto de verdad (y lo quita si no carga)')
    debe(!/foto=\{null\}/.test(leer('src/components/descanso/HojasDeDescanso.tsx')), 'p4-anadir-codigo', '«Añadir» ya no pide el cuadrito')
  } finally {
    v.cerrar()
  }
}
const foto = async (a, nombre) => {
  if (!CAPTURAS) return
  await a.esp(900)
  await a.captura(`${DIR}/${nombre}.jpg`, 82)
}

/* ═══ 4. Lanzarote ═══ */
async function parteLanza() {
  console.log('4. Lanzarote (en coche): E1 y E3')
  const v = await abrirV80('lanza')
  const { a, ev, clic, hay, texto } = v
  try {
    const n = v.sonda.dias.find((d) => d.tipo !== 'excursion' && !d.ret && d.n === 2)?.n ?? v.sonda.dias.find((d) => d.tipo !== 'excursion' && !d.ret).n
    await ev(`${R}.getState().setDevSimulatedTodayIso('2026-10-01')`)
    await ev(`(window.__orig = structuredClone(${R}.getState().route)) && true`)
    const nombres = await ev(`(async () => { const { displayStopName } = await import('/src/lib/format.ts'); return ${R}.getState().route.days.find((d) => d.dayNumber === ${n}).stops.filter((x) => !x.isBreak && !x.isNightExperience).map((s) => displayStopName(s.name)) })()`)
    console.log('   paradas del día', n, nombres.join(' | '))
    const hueco = nombres[1] ?? nombres[0]
    // E1: un café de 1 h y un descanso de 3 h en el alojamiento caben en el día (en 30 min, Lanzarote se guarda sin preguntar: sus huecos son largos).
    for (const [tipo, min] of [['cafe', 60], ['alojamiento', 180]]) {
      for (const pase of ['con', 'sin']) {
        const caso = await elegirDescanso(v, { n, antes: hueco, tipo, min, pase })
        debe(caso === 'e1', `lz-e1-${tipo}-${pase}`, `${pase} pase, ${tipo} de ${min} min en Lanzarote: ${caso}`)
        if (caso === 'e1') {
          const t = await texto('[data-descanso-despues]')
          debe(/Tu (mañana|tarde|noche) sigue igual/.test(t) && /DESPUÉS SIGUES CON/.test(t) && !(await hay('[data-descanso-pase]')) && !(await hay('[data-propuesta-tarjetas] [data-tarjeta-del-sitio]')), `lz-e1-texto-${tipo}-${pase}`, t.slice(0, 200))
          await fotoDe(a, `lanzarote_E1_${tipo}${min}_${pase}_pase`)
        }
      }
    }
    // Un día que acaba tarde (todo 2 h 30 min más tarde): 3 h de descanso ya no caben → E2 con pase y E3 sin pase.
    await ev(`(() => { const r = structuredClone(window.__orig); const d = r.days.find((x) => x.dayNumber === ${n}); const mover = (t) => { const [h, m] = String(t).split(':').map(Number); const x = h * 60 + m + 150; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0') }; for (const s of d.stops) if (/^\\d\\d?:\\d\\d/.test(s.time)) s.time = mover(s.time); for (const m of d.meals ?? []) if (/^\\d\\d?:\\d\\d/.test(m.time)) m.time = mover(m.time); window.__orig = r; return true })()`)
    const lz2 = await elegirDescanso(v, { n, antes: hueco, tipo: 'alojamiento', min: 180, pase: 'con' })
    debe(lz2 === 'e2', 'lz-e2', `con pase, 3 h en un día que acaba tarde en Lanzarote: ${lz2}`)
    if (lz2 === 'e2') {
      debe(await ev("[...document.querySelectorAll('[data-propuesta-tarjetas] [data-tarjeta-del-sitio]')].every((t) => /Lugares pendientes|Pasa al|Se quita|Al /.test(t.innerText))"), 'lz-e2-solo-lo-que-sale', 'solo tarjetas de lo que sale del día')
      await fotoDe(a, 'lanzarote_E2_alojamiento3h_con_pase')
    }
    const lz3 = await elegirDescanso(v, { n, antes: hueco, tipo: 'alojamiento', min: 180, pase: 'sin' })
    debe(lz3 === 'e3', 'lz-e3', `sin pase, 3 h en un día que acaba tarde en Lanzarote: ${lz3}`)
    if (lz3 === 'e3') {
      const antes = await dia(ev, n)
      debe(await hay('[data-descanso-pase]'), 'lz-e3-pase', 'con el pase habría que mover algo: sale la tarjeta del pase')
      await fotoDe(a, 'lanzarote_E3_alojamiento3h_sin_pase')
      await clic('[data-propuesta-aplicar]')
      await a.esp(2000)
      const despues = await dia(ev, n)
      debe(despues.stops.length === antes.stops.length + 1 && !despues.stops.some((s) => s.saltada) && (despues.spareStops ?? []).length === (antes.spareStops ?? []).length, 'lz-e3-aplicar', 'sin pase se añade y punto: nada se quita ni cambia de día')
    }
  } finally {
    v.cerrar()
  }
}

if (va('pura')) await partePura()
if (va('roma')) await parteRoma()
if (va('hojas')) await parteHojas()
if (va('lanza')) await parteLanza()
console.log(`\n${comprobaciones - fallos.length} de ${comprobaciones} comprobaciones bien · ${fallos.length} fallos`)
if (fallos.length) for (const f of fallos) console.log('FALLO', f.regla, String(f.texto).slice(0, 300))
process.exit(fallos.length ? 1 : 0)
