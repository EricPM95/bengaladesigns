// (V111e) Capturas a 390 px de DÍAS, RUTA, EXPLORAR, Perfil, RESERVAS y HOY con el menú flotante. Roma y Lanzarote, con y sin pase, nuestra ruta y «la hago yo».
//   APP_URL=http://localhost:5173 node scripts/destino/_capturasV111e.mjs [roma|lanza] [pago|gratis] [mano] [prefijo]
// Sin Supabase real. Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const DIR = process.env.DIR ?? 'docs/dias/V111e_capturas'
fs.mkdirSync(DIR, { recursive: true })
const destino = process.argv[2] ?? 'roma'
const version = process.argv[3] ?? 'pago'
const mano = process.argv[4] === 'mano'
const pre = process.argv[5] ?? ''
const lanza = destino === 'lanza'
const ruta = `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version === 'gratis' ? 'gratis' : 'pago'}`
const { a, montar, dia } = await abrirViaje(lanza, { rutaApp: ruta })
const evr = (e) => a.evaluar('(async () => (' + e + '))()')
const NOM = `${pre}${destino}_${version}${mano ? '_mano' : ''}`
const foto = async (n) => { await a.esp(1500); await a.captura(`${DIR}/${NOM}_${n}.jpg`); console.log('ok', n) }
const abajo = async () => { await a.evaluar("(() => { const m = [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > 200 }); m.forEach((e) => { e.scrollTop = e.scrollHeight }); return m.length })()"); await a.esp(700) }
try {
  await montar({ iso: dia(1), min: 10 * 60 })
  await a.esp(1500)
  if (mano) await evr(`${R}.setState((s) => ({ route: { ...s.route, planMode: 'manual' } }))`)
  await evr("(async () => { const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().cerrar(); return true })()")
  await foto('1_hoy')
  await abajo(); await foto('1b_hoy_abajo')
  await evr(`${R}.getState().setMode('days')`); await evr(`${R}.getState().setActiveDayId(null)`)
  await foto('2_dias_lista'); await abajo(); await foto('2b_dias_lista_abajo')
  const d1 = await evr(`${R}.getState().route.days[1].id`)
  await evr(`${R}.getState().setActiveDayId(${JSON.stringify(d1)})`)
  await foto('3_dias_un_dia'); await abajo(); await foto('3b_dias_un_dia_abajo')
  await evr(`${R}.getState().setActiveDayId(null)`)
  await evr(`${R}.getState().setMode('explore')`)
  await foto('4_explorar'); await abajo(); await foto('4b_explorar_abajo')
  await evr(`${R}.getState().setMode('bookings')`)
  await foto('5_reservas'); await abajo(); await foto('5b_reservas_abajo')
  await evr(`${R}.getState().setMode('route')`)
  await foto('6_ruta'); await abajo(); await foto('6b_ruta_abajo')
  await evr("(async () => { const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().abrir(); return true })()")
  await foto('7_perfil'); await abajo(); await foto('7b_perfil_abajo')
} finally { a.cerrar() }
