// V86 §4: capturas (modo iPhone 390x844) de la excursión cancelada GUARDADA EN LA CUENTA (EX8 compacta, y «otro móvil»: se vacía lo del móvil y se vuelve a cargar el viaje) y de [He terminado] de Pompeya organizada.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86_excursion.mjs
// Guarda docs/dias/V86_capturas/*.jpg y escribe las comprobaciones en la salida. Un Chrome por parte, cerrado al acabar.
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { abrirV80, montar } from './_v80_a_comun.mjs'

const CAP = path.resolve('docs/dias/V86_capturas')
fs.mkdirSync(CAP, { recursive: true })
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const ANTES = fs.readFileSync('scripts/destino/pruebaV43.mjs', 'utf8').match(/const ANTES = `([\s\S]*?)`/)[1]
let fallos = 0
const debe = (c, t) => {
  console.log(c ? '  ok' : '  MAL', t)
  if (!c) fallos++
}

async function parteLanzarote() {
  console.log('1. Lanzarote: La Graciosa cancelada, guardada en la cuenta')
  const a = await abrirApp(process.env.APP_URL ?? 'http://localhost:5173', { ruta: '/?cuentas=off&logros=off&apertura=0&hoy2=on&version=pago', antes: ANTES, ancho: 390, alto: 844 })
  const ev = (e) => a.evaluar(`(async () => (${e}))()`)
  const clic = (sel) => a.evaluar(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b) return false; b.click(); return true })()`)
  const hay = (sel) => a.evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  try {
    for (let i = 0; i < 80 && !(await a.evaluar("typeof window.__rutaLanzarote === 'function'").catch(() => false)); i++) await a.esp(500)
    await a.evaluar("window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-11-08' }).then(() => true)")
    for (let i = 0; i < 300 && !(await ev(`${R}.getState().route ? true : false`).catch(() => false)); i++) await a.esp(1000)
    await a.esp(2500)
    for (let i = 0; i < 4; i++) {
      const h = await a.evaluar("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Cerrar)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!h) break
      await a.esp(600)
    }
    await a.evaluar(`(async () => { window.__base = JSON.stringify(${R}.getState().route); return true })()`)
    const montarHoy = async (rutaJson) => {
      await a.evaluar(`(async () => {
        const st = ${R}
        const r = JSON.parse(${JSON.stringify(rutaJson)} ?? window.__base)
        const ayer = r.days.find((x) => x.dayNumber === 3)
        const ps = ayer.stops.filter((x) => !x.isArrival); ps[0].checkedInAt = '2026-01-01T09:00:00.000Z'; ps[1].saltada = true
        const seg = (await import('/src/lib/tuAlojamiento.ts')).estanciasDelViaje(r)[0]
        st.setState({ route: r, reservations: [], screen: 'route', accommodationSelections: seg ? { [seg.segmentDayId]: { name: 'The Colors House', precio: null } } : {} })
        st.getState().setDevSimulatedTodayIso('2026-11-11')
        window.__horaFalsa = 15 * 60; window.__pos = null; window.__perm = 'denied'
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(700)
      await ev(`${R}.getState().setMode('today')`)
      await a.esp(3500)
    }
    await montarHoy(null)
    await a.evaluar("(() => { try { Object.keys(localStorage).filter((k) => k.startsWith('jutrip:excursion-cancelada')).forEach((k) => localStorage.removeItem(k)) } catch {} return true })()")
    await a.captura(path.join(CAP, 'L_EX_antes_app.jpg'))
    debe(await clic('[data-hoy-excursion-cancelar]'), '«¿Se ha cancelado la excursión?» se pulsa')
    await a.esp(2500)
    await a.captura(path.join(CAP, 'L_EX8_app.jpg'))
    debe(await hay('[data-hoy-excursion-cancelada="compacta"]'), 'por tu cuenta sale la forma compacta de EX8 (círculo con la X)')
    const guardada = await ev(`${R}.getState().route.excursionesCanceladas`)
    console.log('   route.excursionesCanceladas =', JSON.stringify(guardada))
    debe(guardada && Object.values(guardada)[0] === '2026-11-11', 'la cancelación queda en el viaje (la cuenta), con su fecha')
    const ruta = await ev(`JSON.stringify(${R}.getState().route)`)
    const local = await a.evaluar("Object.keys(localStorage).filter((k) => k.startsWith('jutrip:excursion-cancelada')).length")
    debe(local === 0, 'nada se guardó solo en el móvil')
    // «Otro móvil»: se vacía lo del móvil, se vuelve a cargar el viaje tal como lo guardó la cuenta y HOY sigue con la excursión cancelada.
    await a.evaluar("(() => { try { localStorage.clear(); sessionStorage.clear() } catch {} return true })()")
    await montarHoy(ruta)
    await a.captura(path.join(CAP, 'L_EX8_otro_movil_app.jpg'))
    debe(await hay('[data-hoy-excursion-cancelada="compacta"]'), 'en otro móvil (sin nada guardado en él) la excursión sigue cancelada')
  } finally {
    a.cerrar()
  }
}

async function parteRoma() {
  console.log('2. Roma: Pompeya organizada, [He terminado]')
  const POMPEYA = new Function(`${fs.readFileSync('scripts/destino/pruebaV80_a.mjs', 'utf8').split('\n').find((l) => l.startsWith('const POMPEYA ='))}; return POMPEYA`)()
  const v = await abrirV80('roma')
  const { a, ev, clic, hay } = v
  try {
    const reserva = { id: 'r-pompeya', kind: 'excursion', refId: 'pompeya_sorrento', name: 'Pompeya y Sorrento', time: '07:30', excursionId: 'pompeya_sorrento', locator: 'CIV123', meetingPoint: 'Piazza della Repubblica' }
    await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-26', excursion: POMPEYA, reservas: [reserva] })
    await a.captura(path.join(CAP, 'EX4_pompeya_antes_app.jpg'))
    debe(await hay('[data-hoy-he-terminado]'), '[He terminado] está en la tarjeta de Pompeya')
    await clic('[data-hoy-he-terminado]')
    await a.esp(2500)
    await a.captura(path.join(CAP, 'EX4_pompeya_terminada_app.jpg'))
    const hechas = await ev(`${R}.getState().route.excursionesHechas`)
    console.log('   route.excursionesHechas =', JSON.stringify(hechas))
    debe(Array.isArray(hechas) && hechas.length === 1 && hechas[0].sitios.join() === 'Pompeya,Sorrento' && hechas[0].fecha === '2026-11-26', 'la visita queda apuntada con su fecha y sus sitios (Pompeya, Sorrento)')
    debe(await hay('[data-hoy-excursion-hecha]'), 'la tarjeta dice «Excursión hecha»')
    await clic('[data-hoy-he-terminado]')
    debe(((await ev(`${R}.getState().route.excursionesHechas`)) ?? []).length === 1, 'repetir no la duplica')
  } finally {
    v.cerrar()
  }
}

await parteLanzarote()
await parteRoma()
console.log(`\nCapturas V86 §4: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
