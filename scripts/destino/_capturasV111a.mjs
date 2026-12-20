// (V111a) Capturas a 390 px de HOY, DÍAS, EXPLORAR, RESERVAS y Perfil con el estilo «Mármol y oro». Roma y Lanzarote.
//   APP_URL=http://localhost:5173 node scripts/destino/_capturasV111a.mjs [roma|lanza] [pago|gratis]
// Sin Supabase real ni Mapbox de verdad (el viaje lo monta la app con sus datos). Un Chrome, cerrado al acabar.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

const DIR = 'docs/dias/V111a_capturas'
fs.mkdirSync(DIR, { recursive: true })
const destino = process.argv[2] ?? 'roma'
const version = process.argv[3] ?? 'pago'
const lanza = destino === 'lanza'
const ruta = `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version === 'gratis' ? 'gratis' : 'pago'}`
const { a, montar, dia } = await abrirViaje(lanza, { rutaApp: ruta })
const evr = (e) => a.evaluar('(async () => (' + e + '))()')
const foto = async (n) => { await a.esp(1500); await a.captura(`${DIR}/${destino}_${version}_${n}.jpg`); console.log('ok', n) }
try {
  await montar({ iso: dia(1), min: 10 * 60 })
  await a.esp(1500)
  await evr("(async () => { const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().cerrar(); return true })()")
  await foto('1_hoy')
  await evr(`${R}.getState().setMode('days')`); await evr(`${R}.getState().setActiveDayId(null)`)
  await foto('2_dias_lista')
  const d1 = await evr(`${R}.getState().route.days[1].id`)
  await evr(`${R}.getState().setActiveDayId(${JSON.stringify(d1)})`)
  await foto('3_dias_un_dia')
  await evr(`${R}.getState().setActiveDayId(null)`)
  await evr(`${R}.getState().setMode('explore')`)
  await foto('4_explorar')
  await evr(`${R}.getState().setMode('bookings')`)
  await foto('5_reservas')
  await evr(`${R}.getState().setMode('route')`)
  await foto('6_ruta')
  await evr("(async () => { const m = await import('/src/store/usePerfilUi.ts'); m.usePerfilUi.getState().abrir(); return true })()")
  await foto('7_perfil')
} finally { a.cerrar() }
