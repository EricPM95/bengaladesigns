// (V103k) Horarios de verano e invierno, avisos de cierre, documentos con el cobro apagado, la zona antes del viaje, La Graciosa con billete, «Vuelves a casa», los nombres a 360 px y los títulos de DÍAS.
//   Parte 1 (sin navegador): datos, app de verdad en Node y servidor. Parte 2 (un Chrome, con el Vite y la API ya encendidos); se salta con `solo=puras`.
//   node scripts/destino/pruebaV103k.mjs
import fs from 'node:fs'
import { arrancarMotor } from './_v100_motor.mjs'
import { generar } from './revisarRutas.mjs'
import { esHorarioDeVerano, textoDeLaOtraTemporada } from '../../shared/routeEngine/horarioDeLaFecha.js'
import { planDelViaje, salidaConElBillete, salidaDeCasaDelDia } from '../../shared/avisos/avisosDelViaje.js'

let comprobaciones = 0
const fallos = []
const debe = (ok, que) => {
  comprobaciones++
  if (!ok) {
    fallos.push(que)
    console.log('FALLA:', que)
  }
}

// ── 1. Horarios de la temporada de SU fecha ──
debe(!esHorarioDeVerano('2027-03-27') && esHorarioDeVerano('2027-03-28') && esHorarioDeVerano('2027-10-30') && !esHorarioDeVerano('2027-11-01') && esHorarioDeVerano('2026-10-24') && !esHorarioDeVerano('2026-10-26'), 'verano = horario de verano europeo, calculado cada año')
const roma = JSON.parse(fs.readFileSync('data/pipeline_v2/roma.json', 'utf8'))
const lugares = []
const recorrer = (x) => {
  if (Array.isArray(x)) x.forEach(recorrer)
  else if (x && typeof x === 'object') {
    if (x.name && (x.schedule || x.by_period)) lugares.push(x)
    Object.values(x).forEach(recorrer)
  }
}
recorrer(roma)
const cupula = lugares.find((p) => /^C[úu]pula/.test(p.name))
const basilica = lugares.find((p) => /^Bas[íi]lica de San Pedro/.test(p.name))
const panteon = lugares.find((p) => /^Pante[óo]n/.test(p.name))
debe(Boolean(cupula && basilica && panteon), 'en los datos de Roma están la Cúpula, la Basílica de San Pedro y el Panteón')
debe(textoDeLaOtraTemporada(cupula, '2026-12-20') === 'En verano, de 7:00 a 18:00', `Cúpula en diciembre: la otra temporada (${textoDeLaOtraTemporada(cupula, '2026-12-20')})`)
debe(textoDeLaOtraTemporada(cupula, '2027-07-10') === 'En invierno, de 7:30 a 17:00', `Cúpula en julio: la otra temporada (${textoDeLaOtraTemporada(cupula, '2027-07-10')})`)
debe(textoDeLaOtraTemporada(basilica, '2026-12-20') === 'En verano, de 7:00 a 20:00', `Basílica en diciembre (${textoDeLaOtraTemporada(basilica, '2026-12-20')})`)
debe(textoDeLaOtraTemporada(panteon, '2026-12-20') === null, 'un sitio igual todo el año no dice nada de la otra temporada')

const motor = await arrancarMotor('scripts/destino/_v103k_entrada.ts', { VITE_CUENTAS_ACTIVAS: 'true', VITE_LOGROS_ACTIVOS: 'true' })
const C = motor.cliente
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
const version = (v) => {
  globalThis.location = new URL(`http://localhost/?version=${v}&cuentas=off&logros=on`)
  sessionStorage.clear()
}
const horarioDe = (p, fecha) => C.horarioDeParada({ hoursData: p }, fecha)

// Un viaje que cruza el cambio de hora (26 de marzo a 2 de abril de 2027): cada día, con el horario de SU fecha.
debe(horarioDe(cupula, '2027-03-26')?.cierra === '17:00' && horarioDe(cupula, '2027-03-29')?.cierra === '18:00', `cruzando el cambio: el 26 de marzo cierra a las 17:00 y el 29 a las 18:00 (${horarioDe(cupula, '2027-03-26')?.cierra} / ${horarioDe(cupula, '2027-03-29')?.cierra})`)
debe(horarioDe(basilica, '2026-12-20')?.cierra === '19:00' && horarioDe(basilica, '2027-07-10')?.cierra === '20:00', 'la Basílica: 19:00 en invierno y 20:00 en verano')

// ── 2. La línea naranja de la tarjeta (solo con pase) ──
const h = { abre: '10:00', cierra: '17:00', ultimaEntrada: '16:15', cerrado: false, tramos: [{ abre: '10:00', cierra: '17:00' }], luz: false, texto: '' }
debe(C.lineaDeCierre(h, true, 600) === C.CERRADO_ESE_DIA && C.lineaDeCierre({ ...h, cerrado: true }, false, null) === C.CERRADO_ESE_DIA, 'cerrado todo el día: «Cerrado ese día»')
debe(C.lineaDeCierre(h, false, 16 * 60 + 40) === null && C.lineaDeCierre(h, false, 16 * 60 + 50) === C.LLEGAS_CERRADO, 'solo si aun con 30 min de margen se llega pasada la última entrada')
debe(C.lineaDeCierre(h, false, null) === null && C.lineaDeCierre({ ...h, luz: true }, false, 23 * 60) === null && C.lineaDeCierre(h, false, 8 * 60) === null, 'sin hora, con luz o llegando antes de abrir: no se avisa')
const partido = { ...h, ultimaEntrada: null, tramos: [{ abre: '9:00', cierra: '13:00' }, { abre: '15:30', cierra: '18:00' }] }
debe(C.lineaDeCierre(partido, false, 14 * 60) === C.LLEGAS_CERRADO && C.lineaDeCierre(partido, false, 13 * 60 + 10) === null && C.lineaDeCierre(partido, false, 15 * 60 + 15) === null, 'mediodía cerrado: solo en mitad del hueco')

// ── 3. «Algo no cuadra» con la Cúpula ──
const datos = new Map([['cupula de san pedro', cupula]])
const clave = cupula.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
datos.set(clave, cupula)
const entrada = (dateIso, time) => ({ id: 'c', kind: 'entrada', refId: cupula.name, name: cupula.name, placeNames: [cupula.name], dateIso, dayNumber: 1, time })
const mal = C.revisarCierre(entrada('2026-12-21', '18:00'), datos)
debe(mal?.texto === 'La Cúpula de San Pedro cierra a las 17:00 ese día y tu entrada es a las 18:00.', `«Algo no cuadra»: el texto de la Cúpula (${mal?.texto})`)
debe(C.revisarCierre(entrada('2027-07-12', '17:00'), datos) === null && C.revisarCierre(entrada('2026-12-21', '11:00'), datos) === null, 'una hora posible no avisa')

// ── 4. Con el cobro apagado se pueden subir documentos ──
version('x')
globalThis.location = new URL('http://localhost/?cuentas=off&logros=on')
// (V114a) Una sola fuente del pase: el candado de los documentos es el mismo estado que todo lo demás.
C.fijarServidorDiceSinPase(false)
const libre = C.estadoDelPaseParaDocumentos()
C.fijarServidorDiceSinPase(true)
const conServidorSin = C.estadoDelPaseParaDocumentos()
debe(libre !== 'sin' && conServidorSin === 'sin', `el candado de los documentos sigue lo que diga el servidor (${libre} / ${conServidorSin})`)
C.fijarServidorDiceSinPase(false)
const paseEstado = fs.readFileSync('src/lib/paseEstado.ts', 'utf8')
debe((paseEstado.match(/fijarPaseDeLaCache\(c\.cobro && !c\.conPase\)/g) ?? []).length === 2 && /fijarServidorDiceSinPase\(r\.cobro && r\.pases\.length === 0/.test(paseEstado), 'cobro apagado: los documentos no llevan candado')
debe(/if \(\(await cobroPara\(usuario\.id\)\) && !\(await tienePaseVigente/.test(fs.readFileSync('server/billete/lectura.js', 'utf8')) /* (V128a) la regla vive en `cobroParaLeer`, la comparten la lectura y el correo entrante */ && /const cobroParaLeer = async \(uid\) => cobroListo\(\) && \(!cobroSoloAdmins\(\) \|\|/.test(fs.readFileSync('server/index.js', 'utf8')) && /cobroPara: cobroParaLeer \}\)/.test(fs.readFileSync('server/index.js', 'utf8')), 'el servidor exige el pase para leer un billete solo con el cobro encendido')

// ── 5. La Graciosa: los avisos calculan con la hora del billete ──
const dg = { dayType: 'excursion', coche: { activo: true, ida: { salir: '8:45', minutos: 35, aparcar_min: 10 } }, stops: [] }
const billete = (time, extra = {}) => ({ id: 'f', kind: 'ferry', unidaA: 'exc', dateIso: '2027-05-05', time, ...extra })
const salida = (r) => salidaConElBillete(dg, salidaDeCasaDelDia(dg), r, '2027-05-05')?.min
debe(salida([]) === 525, `sin billete, la de siempre (${salida([])})`)
// (8:45 + 30 + 35 + 10 = 10:00, el barco de siempre)
debe(salida([billete('9:00')]) === 465 && salida([billete('11:00')]) === 585, `con billete, la salida se corre lo mismo (${salida([billete('9:00')])}, ${salida([billete('11:00')])})`)
debe(salida([billete('9:00', { dateIso: '2027-05-06' })]) === 525 && salida([billete('9:00', { unidaA: undefined })]) === 525, 'un billete de otro día o sin unir no cambia nada')
debe(salida([billete('17:30'), billete('9:00')]) === 465, 'manda el primero del día (la ida)')

// El aviso de «sal ya» del barco, a la hora de salir de casa (no 20 min antes del barco).
const planLz = planDelViaje({ route: { destination: 'Lanzarote', answers: { dateRange: { start: '2027-05-05', end: '2027-05-05' } }, days: [{ ...dg, id: 'd1', dayNumber: 1 }] }, reservations: [billete('9:00', { name: 'Ferry a La Graciosa', dayNumber: 1 })], zona: 'Atlantic/Canary' })
const turno = planLz.find((x) => x.tipo === 'turno')
// (V113k) Al móvil solo van 6 notificaciones y el «sal ya» es solo para una ENTRADA con hora: el barco ya no avisa fuera de la app.
debe(turno === undefined, `La Graciosa: el billete del barco no manda notificación al móvil (V113k) (${turno?.min})`)

// ── 6. Lanzarote: poner la zona antes del viaje no manda nada a «Lugares pendientes» ──
const caso = { id: 'k-lz', destino: 'Lanzarote', dias: 6, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal', zona: null, coche: 'alquiler' }
const base = (await generar(motor, caso)).ruta
const pendientes = (r) => r.days.flatMap((d) => (d.spareStops ?? []).map((s) => `${d.dayNumber}:${s.name}`)).sort()
let cambiados = 0
for (const zona of ['playa_blanca', 'costa_teguise', 'puerto_del_carmen']) {
  version('completa')
  const ruta = { ...structuredClone(base), accommodationZone: zona }
  C.useRouteStore.setState({ destination: 'Lanzarote', route: ruta, reservations: [], rentalVehicleBooking: null })
  cambiados += await C.adaptarDiasDeCoche()
  await espera(400)
  const despues = C.useRouteStore.getState().route
  debe(pendientes(despues).every((p) => pendientes(ruta).includes(p)), `Lanzarote, zona ${zona}: nada nuevo en «Lugares pendientes» (${pendientes(despues).filter((p) => !pendientes(ruta).includes(p))})`)
}
debe(cambiados > 0, `Lanzarote: al poner la zona se rehacen días (${cambiados})`)

// ── 7. El aviso de arriba al poner una parada en un día en que cierra (y una vez) ──
const borghese = lugares.find((p) => /^Galer[íi]a Borghese/.test(p.name))
const rutaRoma = { id: 'aviso', destination: 'Roma', answers: { dateRange: { start: '2026-12-21', end: '2026-12-31' } }, days: Array.from({ length: 8 }, (_, i) => ({ id: `d${i + 1}`, dayNumber: i + 1, stops: [] })) }
C.useRouteStore.setState({ route: rutaRoma })
const lunes = rutaRoma.days[0] // lunes 21 de diciembre de 2026
C.avisarSiCierra(lunes.id, { name: borghese.name, hoursData: borghese })
const aviso = C.useAvisoDeCierre.getState().texto
debe(/^Ojo: el lunes 21 cierra la Galería Borghese\. Lo has añadido igualmente\.$/.test(aviso ?? ''), `el aviso de arriba (${aviso})`)
C.useAvisoDeCierre.setState({ texto: null })
C.avisarSiCierra(lunes.id, { name: borghese.name, hoursData: borghese })
debe(C.useAvisoDeCierre.getState().texto === null, 'y sale una sola vez por parada y día')

// ── 8. En el código: fuera la caja de arrastrar, «Cerrado ese día», «Vuelves a casa» una vez, nombres y títulos ──
const lee = (f) => fs.readFileSync(f, 'utf8')
debe(!/todavía está cerrado/.test(lee('src/components/route/dayDetail/DayDetailPanel.tsx')), 'ya no sale la caja «en ese hueco todavía está cerrado»')
for (const f of ['src/components/route/MoverADia.tsx', 'src/components/explore/AddToDaySheet.tsx', 'src/components/route/hoy/v2/ListaDeDias.tsx']) if (fs.existsSync(f)) debe(/Cerrado ese día|CERRADO_ESE_DIA/.test(lee(f)), `${f}: los días cerrados lo dicen`)
debe(/sinTitulo=\{cabeceraDiceQueVuelves\}/.test(lee('src/components/route/dayDetail/DayDetailPanel.tsx')), 'la tarjeta de debajo no repite «Vuelves a casa»')
debe(/max-\[379px\]:text-\[21px\]/.test(lee('src/components/route/dayDetail/TrazoCards.tsx')) && /max-\[379px\]:w-\[112px\]/.test(lee('src/components/route/dayDetail/TrazoCards.tsx')), 'los nombres a 360 px: foto más estrecha y 1 px menos')
debe(/data-titulo-en-espera/.test(lee('src/components/route/TarjetaDeDia.tsx')), 'sin título aún, una línea gris (nunca la tarjeta vacía)')
motor.limpiar()

// ── PARTE 2: un Chrome (con el Vite y la API ya encendidos) ──
if (!process.argv.includes('solo=puras')) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAP = 'docs/dias/V103k_capturas'
  const RETENER = `(() => { const f = window.fetch.bind(window); const cola = []; window.__soltar = () => { window.__suelto = true; cola.splice(0).forEach((x) => x()) }
    window.fetch = (u, i) => (String(typeof u === 'string' ? u : u.url).includes('/api/destination-excursions') && !window.__suelto ? new Promise((ok, no) => cola.push(() => f(u, i).then(ok, no))) : f(u, i)) })()`
  for (const lanza of [false, true]) {
    const de = lanza ? 'Lanzarote' : 'Roma'
    const app = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=completa', antes: RETENER })
    const a = app.a
    const titulos = () => a.evaluar("JSON.stringify([...document.querySelectorAll('[data-cabecera-del-dia]')].map((c) => (c.querySelector('[data-titulo-del-dia]')?.textContent ?? '').trim() || (c.querySelector('[data-titulo-en-espera]') ? '(en espera)' : '')))")
    await a.evaluar(`(async () => { const S = ${R}; S.getState().setScreen('route'); S.getState().setActiveDayId(null); S.getState().setMode('days'); return true })()`)
    await a.esp(3000)
    const antes = JSON.parse(await titulos())
    debe(antes.length > 1 && antes.every(Boolean), `${de}: con los datos del destino sin llegar, ningún título en blanco (${antes})`)
    await a.evaluar('window.__soltar(), true')
    await a.esp(3000)
    const despues = JSON.parse(await titulos())
    debe(despues.every((t) => t && t !== '(en espera)'), `${de}: con los datos, todos con su nombre (${despues})`)
    // Los nombres de las paradas a 360 px: ninguno cortado.
    await a.cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 844, deviceScaleFactor: 1, mobile: true })
    const dias = await a.evaluar(`(async () => ${R}.getState().route.days.map((d) => d.id))()`)
    const cortados = []
    for (const id of dias) {
      await a.evaluar(`(async () => { ${R}.getState().setActiveDayId(${JSON.stringify(id)}); return true })()`)
      await a.esp(1500)
      cortados.push(...JSON.parse(await a.evaluar("JSON.stringify([...document.querySelectorAll('[data-nombre-de-parada]')].filter((e) => e.scrollHeight > e.clientHeight + parseFloat(getComputedStyle(e).lineHeight) / 2).map((e) => e.textContent))")))
    }
    debe(cortados.length === 0, `${de}, 360 px: ningún nombre de parada cortado (${cortados})`)
    a.cerrar()
  }
}

console.log(`\npruebaV103k: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
