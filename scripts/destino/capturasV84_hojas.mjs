// V84: capturas de la app (iPhone 390 x 844) de la hoja H2 («Por hoy ya está») y de la hoja de la mañana H6 / H6b («Ayer tenías N sitios sin marcar») y su lista «No me dio tiempo». Un Chrome, cerrado al acabar.
//   node scripts/destino/capturasV84_hojas.mjs [roma|lanza]
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'
const CAP = path.resolve('docs/dias/V84_capturas')
fs.mkdirSync(CAP, { recursive: true })
const lanza = process.argv[2] === 'lanza'
const pre = lanza ? 'L' : ''
const { a, montar, dia, texto, clic } = await abrirViaje(lanza)
try {
  const foto = async (id) => { await a.esp(1200); await a.captura(path.join(CAP, `${id}_app.jpg`)); console.log('captura', id, '|', (await texto('[data-hoja-cierre]')).slice(0, 220)) }
  // H6: por la mañana del día 3, con el día 2 con 5 sitios sin marcar (y uno ya hecho).
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1 })
  console.log('sin ver:', await a.evaluar('JSON.stringify(window.__sinVer)'))
  await foto(`${pre}H6`)
  // «No me dio tiempo»: la lista sitio a sitio.
  await clic('No me dio tiempo')
  await foto(`${pre}H6_lista`)
  // H6b: dos de los cinco ya tienen foto del viajero hecha ayer en ese sitio.
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, fotos: [0, 1] })
  await a.esp(2500)
  await foto(`${pre}H6b`)
  // H2: «Por hoy ya está» (22:00, con sitios sin ver).
  await montar({ iso: dia(2), min: 22 * 60 + 5, marcar: 2, paradas: 6, hechas: 3 })
  await foto(`${pre}H2`)
} catch (e) {
  console.log('ERROR', e?.message ?? e)
} finally {
  a.cerrar()
}
process.exit(0)
