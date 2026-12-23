// V113i Las ventanas de fechas especiales y de cierres (Roma y Lanzarote).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113i.mjs [codigo|motor|roma|lanza]     CAPTURAS=1 deja capturas en docs/dias/V113i_capturas/
//   1 código · 2 motor (Roma 21-25 dic, Semana Santa, 21 abril; Lanzarote Navidad+1 enero, Carnaval, 15 sept) · 3 navegador (Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase, 390 y 360 px).
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113i_capturas'
if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function parteCodigo() {
  console.log('1. Código')
  const tc = sinComentarios(leer('src/components/route/fechas/TarjetaDeCierre.tsx'))
  const mo = sinComentarios(leer('src/components/route/DateNoticesModal.tsx'))
  const sc = sinComentarios(leer('src/components/route/SeasonCard.tsx'))
  const av = sinComentarios(leer('src/components/route/hoy/v2/AvisoDeTransporte.tsx'))
  debe(/btn-champan/.test(mo), 'un-dorado', 'la ventana usa el botón dorado único')
  debe(!/MAX_DATE_NOTICE_CARDS|AvisosMasTarjeta|y \$\{.*\} más/.test(mo), 'sin-tope', 'la ventana ya no corta en 3 ni dice «y N más»')
  debe(/CruzDeHoja/.test(mo) && /FONDO_DE_HOJA/.test(mo), 'piezas', 'cruz y sombra de siempre')
  debe(!/\b(Roma|Lanzarote|Coliseo|Vaticano|Timanfaya|Panteón)\b/.test(tc + mo + av), 'sin-destino-escrito', 'cierres, ventana y aviso de transporte no escriben ningún destino a mano')
  debe(!/\bsello\b/i.test(tc.replace(/data-calendario-sello/, '')), 'sin-sello', 'sin «sello» en los textos')
  debe(/escenasDeLanzarote/.test(sc) && /dibujoDe/.test(sc), 'dibujo-propio', 'cada destino con su dibujo (la tarjeta elige por icono)')
  debe(/AvisoDeHoy/.test(av) && /FilaDeAviso/.test(av) && /useAvisoCerrado/.test(av), 'aviso-hoy', 'el transporte usa las piezas de avisos de HOY')
  debe(!/supabase|supabase\.from\(|\.rpc\(/.test(tc + mo + av + sc), 'sin-consultas', 'ninguna consulta nueva a Supabase')
}

async function parteMotor() {
  console.log('2. Motor')
  const { buildDayBlockV3 } = await import('../../server/engine/index.js')
  const { findPipelineV2Data } = await import('../../server/routeAlgorithm.js')
  const dia1 = async (dest, inicio, total) => buildDayBlockV3(findPipelineV2Data(dest), total, false, 1, null, inicio, [], ['imprescindibles'], { city: dest, scheduler: 'v3', month: null, pase: false })
  const Z = [
    ['Roma', '2026-12-21', 5, 'navidad', 'roma_navidad'],
    ['Roma', '2027-03-24', 4, 'semana_santa', 'roma_semana_santa'],
    ['Roma', '2027-04-20', 3, 'cumpleanos_ciudad', 'roma_cumpleanos'],
    ['Lanzarote', '2026-12-30', 4, 'navidad', 'lanzarote_navidad'],
    ['Lanzarote', '2027-02-03', 4, 'carnaval', 'lanzarote_carnaval'],
    ['Lanzarote', '2027-09-14', 3, 'virgen_volcanes', 'lanzarote_virgen_volcanes'],
  ]
  for (const [dest, ini, total, season, icono] of Z) {
    const d = await dia1(dest, ini, total)
    const nota = d?.season_note
    debe(nota?.season === season && nota?.icon === icono, `${dest}-${ini}-nota`, `${dest} ${ini}: ${JSON.stringify(nota && { s: nota.season, i: nota.icon })}`)
    debe(Boolean(nota?.title) && Boolean(nota?.text) && !/\{destino\}/.test(nota.text + nota.title), `${dest}-${ini}-textos`, 'título y frase, sin marcas sin rellenar')
    if (dest === 'Roma' && ini === '2027-04-20') debe(/21 de abril/.test(nota?.linea ?? ''), 'Roma-21abril-linea', 'la línea de arriba es aparte del título')
    if (dest === 'Lanzarote') debe(!/Semana Santa|cumpleaños|Coliseo|Roma/i.test(JSON.stringify(nota)), `${dest}-${ini}-sin-roma`, 'sin nada de Roma en Lanzarote')
    if (ini === '2026-12-21' || ini === '2026-12-30') {
      const avisos = d?.date_notices ?? []
      const cierres = avisos.filter((a) => a.cierre)
      debe(cierres.length >= 1, `${dest}-${ini}-cierres`, `${cierres.length} cierres con datos del motor`)
      debe(cierres.every((a) => a.cierre.sitios.length > 0 && a.hecho), `${dest}-${ini}-cierres-completos`, 'cada cierre trae sus sitios y lo que hemos hecho')
      if (dest === 'Roma') {
        debe(avisos.some((a) => a.transporte), 'Roma-transporte', 'el transporte útil viaja aparte (va a HOY)')
        debe(avisos.filter((a) => /Nochebuena|Navidad/.test(a.title) && a.cierre).every((a) => a.cierre.sitios.length > 0), 'Roma-sin-vacios', 'Nochebuena/Navidad sin cierre vacío')
      } else {
        debe(cierres.some((a) => (a.date_iso ?? '').endsWith('-01-01')), 'Lanzarote-1enero', 'el 1 de enero cierran la Fundación y la Casa-Museo de César Manrique')
      }
    }
  }
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  console.log(`3. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  const nota = lanza
    ? { season: 'carnaval', icon: 'lanzarote_carnaval', title: 'Carnaval en Lanzarote', text: 'Llegas en pleno Carnaval. Arrecife se llena de música, disfraces y desfiles.' }
    : { season: 'cumpleanos_ciudad', icon: 'roma_cumpleanos', title: 'Feliz cumpleaños, Roma', text: 'Roma cumple años.', linea: '21 de abril · Hemos preparado tu viaje para este día' }
  const cierre = (id, dia, sitios, motivo = 'semanal') => ({ id, dayNumber: 1, dateIso: dia, icon: 'cierre', title: 't', tag: 'x', texts: ['Cierran.', 'Por eso los hemos puesto en otros días de tu viaje, para que los disfrutes con calma.'], hecho: 'Por eso los hemos puesto en otros días de tu viaje, para que los disfrutes con calma.', kind: 'auto', cierran: sitios.map((s) => s.nombre), campana: 'c', cierre: { motivo, dia_semana: 'lunes', sitios } })
  const AVISOS = [
    cierre('c1', IDA, [{ nombre: 'Sitio A', estado: 'movido', a: IDA }, { nombre: 'Sitio B', estado: 'movido', a: IDA }]),
    cierre('c2', IDA, [{ nombre: 'Sitio C', estado: 'movido', a: IDA.slice(0, 9) + '9' }]),
    { id: 't1', dayNumber: 1, dateIso: IDA, icon: 'fiesta', title: 'Nochebuena', tag: 'x', texts: ['Info.'], kind: 'curado', cierran: [], campana: 'n', transporte: 'El bus y el metro paran a las 21:00.' },
  ]
  try {
    // (V113r) En «la hago yo» los avisos los pide la app al servidor y pisarían los de la prueba: aquí esa petición no contesta.
    if (aMano) await ev(`(() => { const f = window.fetch.bind(window); window.fetch = (u, ...r) => (String(u).includes('avisos-de-ruta-a-mano') ? new Promise(() => {}) : f(u, ...r)); return true })()`)
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    const ventana = () => ev(`(() => { const v = document.querySelector('[data-ventana-avisos]'); if (!v) return null; return { slides: v.querySelectorAll('[data-aviso-tarjeta]').length, flechas: [...v.querySelectorAll('[data-aviso-flecha]')].map((b) => b.getAttribute('data-aviso-flecha') + (b.disabled ? ':off' : '')), puntos: v.querySelectorAll('[data-aviso-punto]').length, boton: v.querySelector('[data-aviso-boton]')?.textContent, titulos: [...v.querySelectorAll('[data-aviso-titulo]')].map((e) => e.textContent), chapitas: v.querySelectorAll('[data-aviso-chapita]').length, calendario: Boolean(v.querySelector('[data-calendario-de-oro]')), mas: /y \\d+ más/.test(v.innerText), transporte: /metro paran/.test(v.innerText) } })()`)
    for (const [ancho, alto] of [[390, 844], [360, 640]]) {
      await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: true })
      // 3a. Primero la fecha especial, sola; las filas y las fechas no están.
      await ev(`(async () => { const r = structuredClone(${R}.getState().route); r.seasonNote = ${JSON.stringify(nota)}; r.seasonNoteDismissed = false; r.dateNotices = ${JSON.stringify(AVISOS)}; r.dateNoticesSeenKey = null; ${R}.setState({ route: r, mode: 'route', openDateNoticeId: null }); return true })()`)
      await a.esp(1200)
      const t = await ev(`(() => { const t = document.querySelector('[data-tarjeta-especial]'); if (!t) return null; const ti = t.querySelector('[data-tarjeta-titulo]')?.getBoundingClientRect(); const eb = t.querySelector('[data-tarjeta-linea]')?.getBoundingClientRect(); return { season: t.getAttribute('data-tarjeta-especial'), dibujo: t.getAttribute('data-tarjeta-dibujo'), texto: t.innerText, solape: ti && eb ? !(ti.top >= eb.bottom - 1 || eb.top >= ti.bottom - 1) : null } })()`)
      debe(t?.season === (nota.season === 'cumpleanos_ciudad' ? 'cumpleanos' : nota.season), `${NOM}-${ancho}-fecha-primero`, `sale la fecha especial primero (${t?.season})`)
      debe(t && !/Sitio A|cierran|CERRADO/i.test(t.texto), `${NOM}-${ancho}-fecha-sola`, 'la fecha especial no enseña cierres ni filas')
      debe(t?.solape === false || t?.solape === null, `${NOM}-${ancho}-sin-solape`, 'título y línea de arriba no se pisan')
      debe(!lanza || !/roma/i.test(t?.dibujo ?? ''), `${NOM}-${ancho}-dibujo-propio`, `dibujo: ${t?.dibujo}`)
      debe((await ventana()) === null, `${NOM}-${ancho}-cierres-esperan`, 'los cierres esperan a que se cierre la fecha')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_1_fecha.jpg`)
      await ev(`(() => { [...document.querySelectorAll('[data-tarjeta-especial] button')].find((b) => (b.textContent || '').trim() === 'Entendido')?.click(); return true })()`)
      await a.esp(1000)
      // 3b. Los cierres, todos, uno tras otro; el transporte no sale aquí.
      let w = await ventana()
      debe(w?.slides === 2 && w.calendario, `${NOM}-${ancho}-cierres`, `salen los 2 cierres con el calendario (${JSON.stringify(w)})`)
      debe(!w?.mas && !w?.transporte, `${NOM}-${ancho}-sin-mas-ni-transporte`, 'sin «y N más» y sin el transporte dentro')
      debe(w?.flechas?.join() === 'prev:off,next' && w.puntos === 2 && w.boton === 'Siguiente', `${NOM}-${ancho}-flechas`, `atrás apagada, puntos y «Siguiente» ${JSON.stringify([w?.flechas, w?.puntos, w?.boton])}`)
      debe(/Dos sitios cierran los lunes/.test((w?.titulos ?? []).join('|')) && w.chapitas === 2, `${NOM}-${ancho}-titulo-chapitas`, `varios sitios: título y chapitas (${w?.titulos})`)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_2_cierre_1.jpg`)
      await ev(`(() => { document.querySelector('[data-aviso-boton]').click(); return true })()`)
      await a.esp(900)
      w = await ventana()
      debe(w?.boton === 'Entendido', `${NOM}-${ancho}-entendido`, 'en el último, «Entendido»')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_${ancho}_3_cierre_2.jpg`)
      await ev(`(() => { document.querySelector('[data-aviso-boton]').click(); return true })()`)
      await a.esp(700)
      debe((await ventana()) === null, `${NOM}-${ancho}-cerrada`, '«Entendido» cierra')
    }
    // 3c. El transporte, arriba en HOY ese día; con y sin pase.
    for (const pase of [false, true]) {
      await ev(`(async () => { window.__pruebaDelPase = ${pase ? "{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }" : "{ cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '" + IDA + "' } }"}; (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${!pase}, null); const r = structuredClone(${R}.getState().route); r.seasonNote = null; r.dateNotices = ${JSON.stringify(AVISOS)}; r.dateNoticesSeenKey = (await import('/src/lib/dateNotices.ts')).dateNoticesKey(r.dateNotices); ${R}.setState({ route: r }); ${R}.getState().setDevSimulatedTodayIso('${IDA}'); window.__horaFalsa = 600; window.__pos = null; window.__perm = 'denied'; ${R}.getState().setMode('today'); return true })()`)
      await a.esp(3000)
      let hay = await ev(`Boolean(document.querySelector('[data-hoy-aviso-transporte]')) || /metro paran/.test(document.body.innerText)`)
      // (V54: arriba, UNA fila; si otro aviso va antes —la lluvia en Lanzarote—, el transporte queda tras el «+N».)
      if (!hay) {
        await ev(`(() => { document.querySelector('[data-hoy-aviso-mas]')?.click(); return true })()`)
        await a.esp(700)
        hay = await ev(`/metro paran/.test(document.body.innerText)`)
      }
      const diaConParadas = !aMano
      if (diaConParadas || true) debe(hay, `${NOM}-${pase ? 'pase' : 'sinpase'}-transporte-hoy`, `el aviso de transporte sale en HOY ese día (${hay})`)
      if (CAPTURAS && !pase) await a.captura(`${DIR}/${NOM}_hoy_transporte.jpg`)
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
if (QUE === 'todo' || QUE === 'motor') await parteMotor()
if (QUE === 'todo' || QUE === 'roma') {
  await parteNavegador(false, false)
  await parteNavegador(false, true)
}
if (QUE === 'todo' || QUE === 'lanza') {
  await parteNavegador(true, false)
  await parteNavegador(true, true)
}
console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
if (fallos.length) {
  for (const f of fallos) console.log('  FALLA', f.regla, String(f.texto).slice(0, 300))
  process.exit(1)
}
