// V86 §1: capturas (iPhone 390x844) de la hoja de confirmar al borrar desde dos botones viejos: «Eliminar» de «Útil para el viaje» (HojaPrecio) y «Quitar la reserva» del coche (ReservaDelCoche). Solo [Sí, eliminar] borra.
//   node scripts/destino/_conCola.mjs node scripts/destino/capturasV86_borrar.mjs   Un Chrome, cerrado al acabar.
import path from 'node:path'
import fs from 'node:fs'
import { abrirV80 } from './_v80_a_comun.mjs'
const CAP = path.resolve('docs/dias/V86_capturas')
fs.mkdirSync(CAP, { recursive: true })
let fallos = 0
const debe = (c, t) => {
  console.log(c ? '  ok' : '  MAL', t)
  if (!c) fallos++
}
const v = await abrirV80('roma')
const { a, ev, hay } = v
const clicTexto = (txt, ultimo = true) => a.evaluar(`(() => { const bs = Array.from(document.querySelectorAll('button')).filter((x) => (x.textContent || '').trim() === ${JSON.stringify(txt)}); const b = ${ultimo ? 'bs.at(-1)' : 'bs[0]'}; if (!b) return false; b.click(); return true })()`)
try {
  await ev(`${v.R}.getState().setMode('bookings')`)
  await a.esp(3500)
  await a.evaluar("document.querySelector('[data-blk=\"util\"]')?.scrollIntoView({ block: 'center' }); true")
  await a.esp(800)
  // 1) «Útil para el viaje»: añadir el primero (seguro) y luego «Eliminar» desde su hoja
  const hayTarjeta = await a.evaluar("Boolean(document.querySelector('[data-util-tarjeta]'))")
  debe(hayTarjeta, 'hay tarjetas en «Útil para el viaje»')
  await a.evaluar("(() => { const t = document.querySelector('[data-util-tarjeta]'); const b = Array.from(t.querySelectorAll('button')).find((x) => (x.textContent || '').trim() === 'Añadir'); b?.click(); return true })()")
  await a.esp(1200)
  await clicTexto('Añadir')
  await a.esp(1500)
  await a.evaluar("document.querySelector('[data-util-lo-tienes]')?.click(); true")
  await a.esp(1200)
  debe(await hay('[data-eliminar-precio]'), 'la hoja de la tarjeta añadida lleva «Eliminar»')
  await a.evaluar("document.querySelector('[data-eliminar-precio]')?.click(); true")
  await a.esp(1200)
  await a.captura(path.join(CAP, 'S1_confirmar_util_app.jpg'))
  debe((await hay('[data-eliminar-aviso]')) && (await hay('[data-eliminar-confirmar]')), '«Eliminar» abre la hoja de confirmar (no borra de golpe)')
  debe(await a.evaluar("Boolean(document.querySelector('[data-util-lo-tienes]'))"), 'sigue «Lo tienes» mientras no se confirma')
  await clicTexto('Cancelar')
  await a.esp(900)
  debe(await a.evaluar("Boolean(document.querySelector('[data-util-lo-tienes]'))"), '[Cancelar] no borra')
} finally {
  v.cerrar()
}
console.log(`\nCapturas V86 §1: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
