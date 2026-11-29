// V86 §3 y §5: capturas (iPhone 390x844) de «T1» igual en HOY y RESERVAS, de la escala en HOY (45 min y la que cruza la medianoche) y de HOY esperando a que salga el vuelo (con las 2 h pasadas).
//   node scripts/destino/_conCola.mjs node scripts/destino/capturasV86_vuelo.mjs     Un Chrome, cerrado al acabar.
import path from 'node:path'
import fs from 'node:fs'
import { ABRIR } from './_montajeV79_a.mjs'
const CAP = path.resolve('docs/dias/V86_capturas')
fs.mkdirSync(CAP, { recursive: true })
let fallos = 0
const debe = (c, t) => {
  console.log(c ? '  ok' : '  MAL', t)
  if (!c) fallos++
}
const v = await ABRIR(false)
const { a, ev, montar } = v
const cerrarResumen = async () => {
  await a.evaluar("(() => { const b = document.querySelector('[aria-label=Cerrar]'); b?.click(); return true })()")
  await a.esp(900)
}
const texto = () => a.evaluar("document.body.innerText.replace(/\\s+/g, ' ')")
try {
  // §3 «T1» en HOY (billete con terminal «1») y la escala de 45 min
  await montar({ hora: '19:30', min: 11 * 60, billete: { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true }, ruta: { departureOtraHora: '21:45', departureEscalas: [{ compania: 'Iberia', codigo: 'IB1234', salida: '22:30', llegada: '23:40', de: 'Madrid (MAD)', a: 'Barcelona (BCN)' }] } })
  await a.captura(path.join(CAP, 'S3_hoy_T1_escala_app.jpg'))
  let t = await texto()
  debe(/TERMINAL\s*T1\b/.test(t), 'HOY: la terminal «1» sale como «T1»')
  debe(/Escala de 45 min en Madrid/.test(t), 'HOY: «Escala de 45 min en Madrid»')
  // la escala que cruza la medianoche: 23:30 → 00:40
  await montar({ hora: '19:30', min: 11 * 60, billete: { terminal: 't2', asiento: '12A', localizador: 'K7M2QX', qr: true }, ruta: { departureOtraHora: '23:30', departureEscalas: [{ compania: 'Iberia', codigo: 'IB1234', salida: '00:40', llegada: '02:00', de: 'Madrid (MAD)', a: 'Barcelona (BCN)' }] } })
  await a.captura(path.join(CAP, 'S3_hoy_escala_medianoche_app.jpg'))
  t = await texto()
  debe(/Escala de 2 h 55 min en Madrid/.test(t), 'HOY: la escala que cruza la medianoche (llega 21:45, sale 00:40) dice «2 h 55 min»')
  debe(/TERMINAL\s*T2\b/.test(t), 'HOY: «t2» sale «T2»')
  // RESERVAS: la misma «T1»
  await ev(`${v.R}.getState().setMode('bookings')`)
  await a.esp(3500)
  await a.evaluar("(() => { const e = Array.from(document.querySelectorAll('button, [role=button]')).find((x) => /Llegada y vuelta/.test(x.textContent || '')); e?.click(); return true })()")
  await a.esp(1500)
  await a.evaluar("(() => { const e = Array.from(document.querySelectorAll('*')).filter((x) => (x.textContent || '').trim().startsWith('T2') && x.children.length === 0)[0]; e?.scrollIntoView({ block: 'center' }); return true })()")
  await a.esp(600)
  await a.captura(path.join(CAP, 'S3_reservas_T1_app.jpg'))
  const r = await a.evaluar("document.body.innerText.replace(/\\s+/g, ' ')")
  debe(/\bT2\b/.test(r) && !/Terminal 2/.test(r), 'RESERVAS: la terminal sale «T2» (misma función que HOY)')
  // §5: el vuelo de las 19:30, ya pasadas las 2 h de «Ya en el aeropuerto» (15:30): a las 18:00 HOY sigue con el vuelo y su QR; a las 19:45 ya «Buen viaje de vuelta»
  await montar({ hora: '19:30', min: 18 * 60, salio: 15 * 60 + 30, billete: { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true } })
  await a.esp(1500)
  const salioElResumen = await a.evaluar("Boolean(document.querySelector('[data-resumen-del-viaje]'))")
  await a.captura(path.join(CAP, 'S5_antes_de_salir_resumen_app.jpg'))
  debe(salioElResumen, '§5: a las 2 h el Resumen del viaje sale (una vez)')
  await cerrarResumen()
  await a.captura(path.join(CAP, 'S5_antes_de_salir_app.jpg'))
  t = await texto()
  debe(/Ya en el aeropuerto/i.test(t) && /Ver mi tarjeta de embarque|Vueling|VY6105/.test(t) && !/Ver el resumen de mi viaje/.test(t), '§5: a las 18:00 (2 h y media tras «Ya en el aeropuerto», vuelo a las 19:30) HOY sigue con la tarjeta del vuelo y su QR')
  await montar({ hora: '19:30', min: 19 * 60 + 45, salio: 15 * 60 + 30, billete: { terminal: '1', asiento: '12A', localizador: 'K7M2QX', qr: true } })
  await a.esp(1500)
  await cerrarResumen()
  await a.captura(path.join(CAP, 'S5_ya_salio_app.jpg'))
  debe(/Ver el resumen de mi viaje/.test(await texto()), '§5: a las 19:45, ya salió el vuelo (y pasaron las 2 h): HOY pasa a «después» con [Ver el resumen de mi viaje]')
} finally {
  a.cerrar()
}
console.log(`\nCapturas V86 §3/§5: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
