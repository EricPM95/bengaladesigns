// V113h HOY antes del viaje: A (sin pase: fondo azul noche, «Adelanto · Tu día 1», botón fijo, ninguna tarjeta cortada) y B (con pase: cuenta atrás, «Tu día 1 está preparado», «Lo que te queda por preparar», [Ver tu día 1]).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113h.mjs [codigo|roma|lanza]     CAPTURAS=1 deja capturas en docs/dias/V113h_capturas/
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo», a 12 días, 3 días y 1 día, sin pase, con el día de prueba y con pase; el día 1 sin pase; 390 y 360 px. Un solo Chrome a la vez; se cierra al acabar cada viaje.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113h_capturas'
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
  const ant = sinComentarios(leer('src/components/route/hoy/v2/AntesDelViaje.tsx'))
  const sp = sinComentarios(leer('src/components/route/hoy/HoySinPase.tsx'))
  debe(/BOTON_ORO/.test(ant) && /BOTON_ORO/.test(sp), 'boton-oro', 'los botones de abajo usan BOTON_ORO')
  debe(!/linear-gradient\(135deg,#(F3E2B0|F6E7BD)/.test(ant + sp), 'sin-dorado-a-mano', 'ningún degradado dorado de botón escrito a mano')
  debe(/CuadradoFecha/.test(ant), 'cuadrado-fecha', 'el día 1 usa la pieza CuadradoFecha')
  debe(/ESTILO_TARJETA/.test(ant), 'estilo-tarjeta', 'las tarjetas de B usan ESTILO_TARJETA del mármol')
  debe(!/\bsello\b/i.test(ant + sp.replace(/La próxima vez[^`]*/, '')), 'sin-sello', 'sin «sello» en los textos nuevos')
  debe(!/\b(Roma|Lanzarote|Coliseo|Vaticano|Timanfaya)\b/.test(ant), 'sin-destino-escrito', 'AntesDelViaje.tsx no escribe ningún destino ni sitio a mano')
  debe(/useQueNoSeCorte/.test(sp) && /position: suelto \? 'relative' : 'sticky'/.test(ant), 'barra-fija', 'el botón de abajo va fijo (sticky) y no deja tarjetas cortadas')
  const hook = sinComentarios(leer('src/hooks/useLoQueQuedaPorPreparar.ts'))
  debe(/marca !== 'tengo'/.test(hook) && /buildEntradasBloque/.test(hook), 'entradas-por-dentro', 'las entradas cuentan solo las de por dentro (ni «por fuera» ni «ya la tengo»)')
  debe(!/supabase|supabase\.from\(|\.rpc\(/.test(ant + hook), 'sin-consultas', 'ninguna consulta nueva a Supabase')
}

const RUTA = '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago'
const dias = (iso, k) => new Date(Date.parse(iso + 'T12:00:00Z') + k * 86400000).toISOString().slice(0, 10)

async function parteNavegador(lanza, aMano) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}`
  const DEST = lanza ? 'Lanzarote' : 'Roma'
  console.log(`2. Navegador · ${NOM}`)
  const v = await abrirViaje(lanza, { rutaApp: RUTA })
  const { a, ev } = v
  const IDA = lanza ? '2026-11-08' : '2026-10-17'
  try {
    if (aMano) await ev(`(async () => { const b = JSON.parse(window.__base); b.planMode = 'manual'; b.days = b.days.map((z) => ({ ...z, dayType: 'manual' })); window.__base = JSON.stringify(b); ${R}.setState({ route: b }); return true })()`)
    const pase = (estado) => {
      const t = estado === 'gastada' ? "{ cobro: true, conPase: false, puede: false, pruebaGastada: true, sabido: true, prueba: { estado: 'gastada', tripId: null, fecha: '2020-01-01' } }"
        : estado === 'dia' ? `{ cobro: true, conPase: false, puede: true, pruebaGastada: false, sabido: true, prueba: { estado: 'pendiente', tripId: null, fecha: '${IDA}' } }`
        : "{ cobro: true, conPase: true, puede: true, pruebaGastada: false, sabido: true }"
      return ev(`(async () => { window.__pruebaDelPase = ${t}; (await import('/src/lib/pago.ts')).fijarServidorDiceSinPase(${estado !== 'con'}, null); return true })()`)
    }
    /** Pone el pase y el día simulado y abre HOY. */
    const montar = async (estado, hoy) => {
      await pase(estado)
      await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${hoy}'); window.__horaFalsa = 600; window.__pos = null; window.__perm = 'denied'; ${R}.getState().setMode('route'); return true })()`)
      await a.esp(600)
      await ev(`(async () => { ${R}.getState().setMode('today'); return true })()`)
      await a.esp(2800)
      for (let i = 0; i < 3; i++) {
        const h = await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Empezar mi día|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
        if (!h) break
        await a.esp(600)
      }
    }
    const cortadas = () => ev(`(() => { const bar = document.querySelector('[data-hoy-barra-abajo]'); const sc = document.querySelector('[data-hoy="sin-pase"]'); if (!bar || !sc) return JSON.stringify({ sin: true }); const t = bar.getBoundingClientRect().top; const pegada = Math.abs(bar.getBoundingClientRect().bottom - sc.getBoundingClientRect().bottom) < 3; const cs = [...document.querySelectorAll('[data-hoy-sin-pase-punto],[data-corte-tarjeta],[data-hoy-adelanto-parada]')]; return JSON.stringify({ t, pegada, scrollTop: sc.scrollTop, n: cs.length, cortadas: cs.filter((c) => { const r = c.getBoundingClientRect(); return r.top < t + 47 && r.bottom > t + 1 }).map((c) => c.getAttribute('data-hoy-sin-pase-punto') ?? (c.hasAttribute('data-hoy-adelanto-parada') ? 'adelanto' : 'prueba')), pos: getComputedStyle(bar).position }) })()`).then((x) => JSON.parse(x))
    const texto = (sel) => ev(`document.querySelector('${sel}')?.textContent ?? ''`)
    const hay = (sel) => ev(`Boolean(document.querySelector('${sel}'))`)

    // ── A · sin pase, a 12 días, con la prueba ya gastada ──
    await montar('gastada', dias(IDA, -12))
    let t = await texto('[data-hoy-cuenta-atras]')
    debe(/Tu modo HOY se activa dentro de 12 días con el Pase /.test(t) && t.includes(DEST), `${NOM}-A12-pastilla`, `arriba: «${t}»`)
    debe(await hay('[data-hoy-sin-pase]'), `${NOM}-A12-fondo-noche`, 'la pantalla azul noche está')
    debe((await ev(`document.querySelectorAll('[data-hoy-sin-pase-punto]').length`)) === 10, `${NOM}-A12-tarjetas`, 'las 10 tarjetas de «Todo lo que hace HOY»')
    const adelanto = await ev(`document.querySelectorAll('[data-hoy-adelanto-parada]').length`)
    debe(adelanto >= 1 && adelanto <= 3, `${NOM}-A12-adelanto`, `«Adelanto · Tu día 1» con ${adelanto} paradas reales`)
    const nombresAdelanto = await ev(`Array.from(document.querySelectorAll('[data-hoy-adelanto-parada]')).map((e) => e.textContent).join(' | ')`)
    const primeras = await ev(`(async () => { const d = ${R}.getState().route.days[0]; return d.stops.filter((s) => !(s.isArrival || s.isBreak || s.isZoneWalk || s.isFreeWalk || s.isFreeTime || s.passThrough || s.isNightExperience || s.isNightView || s.saltada)).slice(0, 1).map((s) => s.name)[0] ?? '' })()`)
    debe(await hay('[data-hoy-adelanto]') ? Boolean(primeras) : true, `${NOM}-A12-adelanto-real`, `adelanto: ${nombresAdelanto.slice(0, 120)}`)
    debe(!(await hay('[data-hoy-aviso-prueba]')), `${NOM}-A12-sin-prueba-lejos`, 'a 12 días no sale la tarjeta dorada de la prueba')
    debe(await hay('[data-hoy-caja-prueba="usada"]'), `${NOM}-A12-prueba-usada`, 'con la prueba usada sigue «Ya has usado tu día de prueba»')
    let c = await cortadas()
    debe(c.pos === 'sticky' && c.pegada && c.scrollTop === 0, `${NOM}-A12-boton-fijo`, `el botón va fijo abajo: ${JSON.stringify(c)}`)
    debe((await ev(`[...document.querySelectorAll('[data-corte-tarjeta],[data-corte-titulo],[data-hoy-adelanto]')].every((e) => !e.style.marginTop)`)), `${NOM}-A12-sin-hueco`, '(V114a) sin hueco vacío: nada se baja para no cortarlo')
    debe((await texto('[data-hoy-ver-pase]')) === `Ver el Pase ${DEST}`, `${NOM}-A12-boton-texto`, 'el botón dice «Ver el Pase …»')
    debe((await ev(`document.querySelectorAll('[data-hoy-sin-pase] button').length > 0 && [...document.querySelectorAll('[data-hoy-sin-pase] button')].filter((b) => /Ver el Pase/.test(b.textContent)).length`)) === 1, `${NOM}-A12-un-dorado`, 'un solo botón dorado')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_12dias_390.jpg`)
    // Desplazada hasta abajo se ven todas las tarjetas.
    await ev(`(() => { const sc = document.querySelector('[data-hoy="sin-pase"]'); sc.scrollTop = sc.scrollHeight; return true })()`)
    await a.esp(500)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_12dias_390_abajo.jpg`)
    const visibles = await ev(`(() => { const t = document.querySelector('[data-hoy-barra-abajo]').getBoundingClientRect().top; return [...document.querySelectorAll('[data-hoy-sin-pase-punto]')].filter((c) => c.getBoundingClientRect().bottom <= t + 1 || c.getBoundingClientRect().top >= t - 1).length })()`)
    debe(visibles === 10, `${NOM}-A12-todas-al-bajar`, `al bajar del todo se ven las 10 tarjetas (${visibles})`)
    debe(!(await hay('[data-hoy-ahora-no]')), `${NOM}-A-sin-ahora-no`, '(V114a) ya no hay «Ahora no»')
    await a.esp(400)

    // ── A · 390 y 360 con el día de prueba, a 3 días ──
    await montar('dia', dias(IDA, -3))
    t = await texto('[data-hoy-cuenta-atras]')
    debe(/Dentro de 3 días · no tienes que hacer nada/.test(t) && !/con el Pase /.test(t) && (await hay("[data-hoy-regalo-arriba]")), `${NOM}-A3-pastilla`, `a 3 días el regalo va ARRIBA (sin «se activa… con el Pase»): «${t}»`)
    const oro = await texto('[data-hoy-aviso-prueba]')
    const diaEsperado = await ev(`(() => { const f = new Date('${IDA}T12:00:00Z'); const sem = new Intl.DateTimeFormat('es', { weekday: 'long', timeZone: 'UTC' }).format(f); return sem + ' ' + f.getUTCDate() })()`)
    debe(oro.includes(`El ${diaEsperado}, HOY completo y gratis`) && oro.includes('TU DÍA DE PRUEBA'), `${NOM}-A3-tarjeta-dorada`, `tarjeta dorada: «${oro}» (esperado «${diaEsperado}»)`)
    debe(!(await hay('[data-hoy-caja-prueba="usada"]')), `${NOM}-A3-sin-caja-usada`, 'sin la caja de «ya usado»')
    c = await cortadas()
    debe((await ev(`[...document.querySelectorAll('[data-corte-tarjeta],[data-corte-titulo],[data-hoy-adelanto]')].every((e) => !e.style.marginTop)`)) && c.pos === 'sticky', `${NOM}-A3-sin-hueco`, '(V114a) sin hueco vacío: nada se baja para no cortarlo')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_3dias_dia_de_prueba_390.jpg`)
    await ev(`(() => { const sc = document.querySelector('[data-hoy="sin-pase"]'); sc.scrollTop = sc.scrollHeight; return true })()`)
    await a.esp(400)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_3dias_dia_de_prueba_390_abajo.jpg`)
    // 360 x 640
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true })
    await a.esp(900)
    await ev(`(() => { const sc = document.querySelector('[data-hoy="sin-pase"]'); sc.scrollTop = 0; return true })()`)
    await a.esp(500)
    c = await cortadas()
    debe((await ev(`[...document.querySelectorAll('[data-corte-tarjeta],[data-corte-titulo],[data-hoy-adelanto]')].every((e) => !e.style.marginTop)`)), `${NOM}-A3-360-sin-hueco`, '(V114a) sin hueco vacío: nada se baja para no cortarlo')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_3dias_dia_de_prueba_360.jpg`)
    // El mismo a 12 días y prueba pendiente: sin la tarjeta dorada.
    await montar('dia', dias(IDA, -12))
    debe(!(await hay('[data-hoy-aviso-prueba]')), `${NOM}-A12-pendiente-sin-tarjeta`, 'con la prueba pendiente pero a 12 días, no sale la tarjeta dorada')
    c = await cortadas()
    debe((await ev(`[...document.querySelectorAll('[data-corte-tarjeta],[data-corte-titulo],[data-hoy-adelanto]')].every((e) => !e.style.marginTop)`)), `${NOM}-A12-360-sin-hueco`, '(V114a) sin hueco vacío: nada se baja para no cortarlo')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_12dias_360.jpg`)
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await a.esp(700)

    // ── A · el día 1 sin pase (y sin día de prueba) ──
    await montar('gastada', IDA)
    t = await texto('[data-hoy-empieza-viaje]')
    debe(/Hoy empieza tu viaje a/.test(t) && t.includes(DEST), `${NOM}-A-dia1-empieza`, `día 1: «${t}»`)
    debe(!(await ev(`/se activa dentro de/i.test(document.body.innerText)`)), `${NOM}-A-dia1-sin-se-activa`, 'sin «se activa dentro de»')
    debe(await hay('[data-hoy-adelanto]'), `${NOM}-A-dia1-adelanto`, 'el día 1 también lleva «Adelanto · Tu día 1»')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_dia1_sin_pase_390.jpg`)
    // El día 2 (durante el viaje, sin prueba): sin «Adelanto».
    await montar('gastada', dias(IDA, 1))
    debe(!(await hay('[data-hoy-adelanto]')) && (await hay('[data-hoy-sin-pase]')), `${NOM}-A-dia2-sin-adelanto`, 'el día 2 sin pase no lleva «Adelanto»')

    // ── B · con pase ──
    await montar('con', dias(IDA, -12))
    debe(await hay('[data-hoy-antes-con-pase]'), `${NOM}-B12-pantalla`, 'HOY con pase antes del viaje: la pantalla de «Tu día 1»')
    debe((await ev(`document.querySelector('[data-hoy-faltan]')?.getAttribute('data-hoy-faltan')`)) === '12', `${NOM}-B12-faltan`, 'faltan 12 días')
    t = await texto('[data-hoy-cuenta-atras]')
    debe(/FALTAN/.test(t) && /12\s*días/.test(t) && t.toUpperCase().includes(DEST.toUpperCase()), `${NOM}-B12-cuenta-atras`, `«${t}»`)
    t = await texto('[data-hoy-dia1]')
    debe(/TU DÍA 1 ESTÁ PREPARADO/.test(t) || aMano, `${NOM}-B12-dia1-preparado`, `«${t.slice(0, 120)}»`)
    const cifras = await ev(`Array.from(document.querySelectorAll('[data-hoy-dia1-cifras] > span')).map((s) => s.textContent)`)
    debe(cifras.length >= 2 && cifras.every((x) => /\d/.test(x)), `${NOM}-B12-cifras`, `cifras: ${JSON.stringify(cifras)}`)
    const real = await ev(`(async () => { const d = ${R}.getState().route.days[0]; return (await import('/src/lib/stopKind.ts')).numberedStopsOf(d).filter((x) => !x.saltada).length })()`)
    debe(String(cifras[0]).startsWith(String(real)), `${NOM}-B12-paradas-reales`, `paradas ${cifras[0]} / ruta ${real}`)
    debe(lanza ? /KM EN COCHE|KM A PIE|ACTIVIDAD/.test(cifras.join(' ')) : /KM A PIE/.test(cifras.join(' ')) || cifras.length === 2, `${NOM}-B12-km`, `etiqueta de km: ${JSON.stringify(cifras)}`)
    debe(await hay('[data-hoy-primera-parada]'), `${NOM}-B12-primera-parada`, 'la primera parada con su hora')
    debe(await hay('[data-hoy-por-preparar]') && (await hay('[data-hoy-preparar="alojamiento"]')), `${NOM}-B12-por-preparar`, '«Lo que te queda por preparar» con alojamiento')
    const filas = await ev(`Array.from(document.querySelectorAll('[data-hoy-preparar]')).map((f) => f.getAttribute('data-hoy-preparar') + ':' + f.getAttribute('data-hecha') + ':' + f.textContent)`)
    console.log('   filas:', JSON.stringify(filas))
    debe(!(await ev(`Boolean(document.querySelector('[data-hoy-antes-con-pase] path[d^="M6 11h12"]'))`)), `${NOM}-B12-sin-candados`, 'sin candados')
    debe(await hay('[data-hoy-ver-dia1]'), `${NOM}-B12-boton`, '[Ver tu día 1]')
    const bb = await ev(`(() => { const b = document.querySelector('[data-hoy-barra-abajo]').getBoundingClientRect(); return Math.abs(b.bottom - innerHeight) < 90 || b.bottom <= innerHeight })()`)
    debe(bb, `${NOM}-B12-boton-fijo-abajo`, 'el botón queda abajo, sobre el menú')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_B_12dias_390.jpg`)
    // Entradas: «Ya la tengo» no cuenta.
    const nombresEntradas = await ev(`(async () => { const m = await import('/src/lib/bookings.ts'); const d = (await import('/src/lib/destinationExcursions.ts')).destinoYaCargado(${R}.getState().route.destination); if (!d) return []; return m.buildEntradasBloque(${R}.getState().route, d.entradasOrden, d.entradas, [], Object.keys(d.entradasPorSitio ?? {})).enRuta.filter((i) => !i.reservation).map((i) => i.name) })()`)
    const lineaEntradas = async () => ev(`document.querySelector('[data-hoy-preparar="entradas"]')?.textContent ?? ''`)
    const antesE = await lineaEntradas()
    if (nombresEntradas.length >= 2) {
      await ev(`(async () => { const r = ${R}.getState().route; ${R}.setState({ route: { ...r, entradasYaTengo: [${JSON.stringify(nombresEntradas[0])}] } }); return true })()`)
      await a.esp(800)
      const despuesE = await lineaEntradas()
      const m1 = antesE.match(/(\d+) de (\d+)/)
      const m2 = despuesE.match(/(\d+) de (\d+)/)
      debe(Boolean(m1 && m2) && Number(m2[2]) === Number(m1[2]) - 1 && !despuesE.includes(nombresEntradas[0]), `${NOM}-B-entradas-ya-la-tengo`, `con «ya la tengo» una menos: «${antesE}» → «${despuesE}»`)
      await ev(`(async () => { const r = ${R}.getState().route; ${R}.setState({ route: { ...r, entradasYaTengo: [] } }); return true })()`)
    } else {
      console.log('   (menos de 2 entradas sin reservar en la ruta: no se prueba «ya la tengo»)', JSON.stringify(nombresEntradas))
    }
    // 360 x 640 y el botón [Ver tu día 1]
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true })
    await a.esp(900)
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_B_12dias_360.jpg`)
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await a.esp(600)
    await montar('con', dias(IDA, -3))
    debe((await ev(`document.querySelector('[data-hoy-faltan]')?.getAttribute('data-hoy-faltan')`)) === '3', `${NOM}-B3-faltan`, 'a 3 días: faltan 3')
    if (CAPTURAS) await a.captura(`${DIR}/${NOM}_B_3dias_390.jpg`)
    await montar('con', dias(IDA, -1))
    debe((await texto('[data-hoy-cuenta-atras]')).includes('Mañana'), `${NOM}-B1-manana`, 'a 1 día: «Mañana»')
    // [Ver tu día 1] abre DÍAS en el día 1.
    await ev(`(() => { document.querySelector('[data-hoy-ver-dia1]')?.click(); return true })()`)
    await a.esp(900)
    const modo = await ev(`${R}.getState().mode`)
    debe(modo === 'days', `${NOM}-B-ver-dia1`, `[Ver tu día 1] lleva a DÍAS (${modo})`)

    // ── Un día 1 en blanco («la hago yo» sin paradas) ──
    if (aMano) {
      await ev(`(async () => { const r = JSON.parse(JSON.stringify(${R}.getState().route)); r.days[0].stops = []; ${R}.setState({ route: r }); return true })()`)
      await montar('con', dias(IDA, -12))
      debe(await hay('[data-hoy-dia1-vacio]') && !(await hay('[data-hoy-primera-parada]')), `${NOM}-B-dia1-en-blanco`, 'día 1 en blanco: sin cifras ni primera parada, con su línea')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_B_dia1_en_blanco_390.jpg`)
      await montar('gastada', dias(IDA, -12))
      debe(!(await hay('[data-hoy-adelanto]')) && (await hay('[data-hoy-ver-pase]')), `${NOM}-A-dia1-en-blanco`, 'sin paradas, no sale «Adelanto» y el botón sigue')
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_A_dia1_en_blanco_390.jpg`)
    }
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'codigo') parteCodigo()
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
