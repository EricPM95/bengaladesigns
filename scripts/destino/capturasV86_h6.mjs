// V86: H6 («Ayer tenías N sitios sin marcar») con su ✓: dos de los cinco sitios ya tienen la foto de ayer (se dan por vistos, «Visto: lo has ganado»). Capturas iPhone 390x844 junto a H6b de Design.
//   node scripts/destino/_conCola.mjs node scripts/destino/capturasV86_h6.mjs
import fs from 'node:fs'
import path from 'node:path'
import { abrirViaje } from './_montajeV84.mjs'
const CAP = path.resolve('docs/dias/V86_capturas')
fs.mkdirSync(CAP, { recursive: true })
const { a, montar, dia, texto } = await abrirViaje(false)
let fallos = 0
const debe = (c, t) => { console.log(c ? '  ok' : '  MAL', t); if (!c) fallos++ }
try {
  await montar({ iso: dia(3), min: 9 * 60, marcar: 2, paradas: 6, hechas: 1, fotos: [0, 1] })
  await a.esp(3500)
  await a.captura(path.join(CAP, 'H6b_con_check_app.jpg'))
  const t = await texto('[data-hoja-cierre]')
  console.log('H6 |', t.slice(0, 260))
  debe(/Ayer tenías \d sitios? sin marcar/.test(t), 'H6: «Ayer tenías N sitios sin marcar» (solo los que faltan)')
  const vistos = await a.evaluar("(document.querySelector('[data-tira-de-sitios]')?.innerText.match(/Visto/g) ?? []).length")
  debe(vistos >= 2, `H6: los sitios con foto de ayer salen con su ✓ «Visto» (${vistos})`)
  debe(await a.evaluar("Boolean(document.querySelector('[data-cierre-subir]'))"), 'H6: [Los vi: subir mis fotos]')
} finally { a.cerrar() }
console.log(`\nCapturas V86 H6: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
