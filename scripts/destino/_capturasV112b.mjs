// V112b §4: capturas «tal como están HOY» (mármol) de las hojas de fotos del Visto, «Lo de ayer también cuenta», «Guarda un recuerdo», la hoja del Emblema Oculto y la pantalla del Patrimonio.
//   APP_URL=http://localhost:5173 node scripts/destino/_capturasV112b.mjs [roma|lanza]
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const DIR = 'docs/dias/V112b_capturas'
fs.mkdirSync(DIR, { recursive: true })
const lanza = (process.argv[2] ?? 'roma') === 'lanza'
const N = lanza ? 'lanza' : 'roma'
const v = await abrirViaje(lanza, { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', sorpresas: true })
const { a, ev } = v
const V = `(await import('/src/components/logros/visto/vistoStore.ts')).useVistoStore`
const mensajes = JSON.parse(fs.readFileSync('data/logros/ajustes.json', 'utf8')).mensajes
try {
  const dia1 = lanza ? '2026-11-08' : '2026-10-17'
  await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${dia1}'); window.__horaFalsa = 450; ${R}.getState().setMode('today'); return true })()`)
  await a.esp(3500)
  for (let i = 0; i < 5; i++) {
    await ev(`(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale|Dejarlo como está)$/.test((x.textContent || '').trim())); b?.click(); return true })()`)
    await a.esp(400)
  }
  // Una parada real del primer día.
  await ev(`(async () => { window.__r = ${R}.getState().route; return true })()`)
  const info = JSON.parse(await ev(`(async () => JSON.stringify((() => { const r = window.__r; const d = r.days.find((x) => x.stops?.some((s) => !s.isArrival && !s.isBreak)); const s = d.stops.find((x) => !x.isArrival && !x.isBreak && !x.isFreeTime); return { tripId: r.id, dayId: d.id, dayNumber: d.dayNumber, stopId: s.id, nombre: s.name } })()))()`))
  const parada = JSON.stringify(info)
  const poner = async (obj) => {
    await ev(`(async () => { const S = ${V}; S.getState().poner({ hoja: null, galeria: null, ayer: false, camara: null, avisoDentro: null }); S.getState().poner(${obj}); return true })()`)
    await a.esp(900)
  }
  const limpiar = async () => {
    await ev(`(async () => { ${V}.getState().poner({ hoja: null, galeria: null, ayer: false, camara: null, avisoDentro: null }); return true })()`)
    await a.esp(400)
  }
  const cap = async (n) => a.captura(`${DIR}/${N}_${n}.jpg`)
  const hoja = (tipo, extra = '') => `{ hoja: { tipo: '${tipo}', parada: ${parada}, nombreSitio: ${JSON.stringify(info.nombre)}, pedazo: null, mensaje: null, fotoDentro: null${extra} } }`

  await poner(hoja('sin_ubicacion'))
  await cap('01_activa_tu_ubicacion_o_haz_una_foto')
  await poner(hoja('lejos'))
  await cap('02_ya_has_estado_hoy')
  await poner(hoja('recuerdo'))
  await cap('03_guarda_un_recuerdo')
  await poner(hoja('oculto', `, sitioId: ${JSON.stringify(info.stopId)}`))
  await a.esp(1500)
  await cap('04_emblema_oculto')
  await limpiar()
  const dest = `{ parada: ${parada}, nombreSitio: ${JSON.stringify(info.nombre)}, oculto: false, fotoDentro: null`
  await poner(`{ galeria: ${dest}, error: ${JSON.stringify(mensajes.foto_otra_fecha.replace('{fecha}', 'lunes 3 de mayo').replace('{desde}', 'sábado 17 de octubre').replace('{hasta}', 'martes 20 de octubre'))}, subiendo: false } }`)
  await cap('05_foto_que_no_vale_fecha_mala')
  await poner(`{ galeria: ${dest}, error: ${JSON.stringify(mensajes.foto_sin_datos)}, subiendo: false } }`)
  await cap('06_foto_que_no_vale_sin_datos')
  await poner(`{ galeria: ${dest}, error: ${JSON.stringify('Esta foto no es ' + (lanza ? 'de la Cueva de los Verdes' : 'del Coliseo') + '.')}, subiendo: false } }`)
  await cap('07_foto_que_no_vale_no_es_del_sitio')
  await limpiar()
  // «Lo de ayer también cuenta».
  await ev(`(async () => { ${V}.getState().poner({ paradasAyer: [{ stopId: ${JSON.stringify(info.stopId)}, nombre: ${JSON.stringify(info.nombre)}, falta: 'pedazo' }], ayer: true }); return true })()`)
  await a.esp(1000)
  await cap('08_lo_de_ayer_tambien_cuenta')
  await limpiar()
  // La pantalla del Patrimonio de la Humanidad (momento de logros).
  const ok = await ev(`typeof window.__momentos?.lanzar === 'function'`)
  if (ok) {
    await ev(`(async () => { window.__momentos.lanzar('patrimonio'); return true })()`)
    await a.esp(5500)
    await cap('09_patrimonio_de_la_humanidad')
  } else console.log('Sin window.__momentos: no se pudo lanzar el Patrimonio')
} finally {
  a.cerrar()
}
process.exit(0)
