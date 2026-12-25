// V97c (punto 4) · LAS HOJAS DE OPCIONES CON EL DISEÑO DE «Menu Parada»: foto pequeña del sitio, iconos en círculo dorado, fila con borde dorado fino, lo que no se puede en rayas y apagado, «Quitar» en rojo suave;
// y «Tomarse un descanso» de la hoja «Añadir» abre el descanso que ya existe.
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV97c_hojas.mjs
// No toca el Supabase de producción (cuentas=off). Un Chrome, cerrado al acabar (el candado .chrome_v97c.lock lo toma quien lanza la prueba).
import fs from 'node:fs'
import { abrirV80, R } from './_v80_a_comun.mjs'

const fallos = []
let n = 0
const debe = (cond, regla, texto) => {
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 240))
  if (!cond) fallos.push({ regla, texto })
}

// 1. Sin navegador: la pieza común lleva el diseño nuevo (y HojaV2 de HOY no se ha tocado).
const src = fs.readFileSync('src/components/ui/HojaOpciones.tsx', 'utf8')
// (V111a) El círculo de la fila pasa de dorado lleno a mármol (crema claro con el icono dorado apagado).
debe(/ESTILO_ICONO_MARMOL/.test(src) && /1px dashed rgba\(28,34,48,\.18\)/.test(src) && /FBE3DF/.test(src) && /foto/.test(src), 'pieza', 'HojaOpciones: círculo de mármol, rayas apagadas, rojo suave y foto')
debe(/<HojaOpciones etiqueta="Entre dos paradas"/.test(fs.readFileSync('src/components/descanso/HojasDeDescanso.tsx', 'utf8')) && !/foto=\{null\}/.test(fs.readFileSync('src/components/descanso/HojasDeDescanso.tsx', 'utf8')), 'anadir-foto', 'la hoja «Añadir» entre dos paradas usa la pieza común (V104d: sin cuadrito de foto)')
debe(/foto=\{stop\.photoUrl/.test(fs.readFileSync('src/components/route/dayDetail/StopMenu.tsx', 'utf8')), 'parada-foto', 'la hoja de una parada lleva la foto de la parada')

// 2. En la app (Roma, 390x844).
const v = await abrirV80('roma', { demo: true })
const { a, ev, clic, hay, texto } = v
try {
  await ev(`${R}.getState().setDevSimulatedTodayIso('2026-09-01')`)
  await ev(`${R}.setState({ accommodationSelections: {} })`)
  await ev(`${R}.getState().setActiveDayId(null)`)
  await ev(`${R}.getState().setMode('days')`)
  await a.esp(700)
  await ev(`${R}.getState().setActiveDayId(${R}.getState().route.days.find((d) => d.dayNumber === 3).id)`)
  await a.esp(3000)

  // La hoja de la PRIMERA parada: «Mover antes» no se puede.
  const abierta = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-menu-hoja="parada"]')].find((x) => x.getClientRects().length); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()`)
  debe(abierta, 'abre', 'se toca los «···» de la primera parada')
  await a.esp(900)
  const hoja = '[data-hoja-opciones="menu"]'
  debe(await hay(hoja), 'hoja', 'sale la hoja de la parada')
  debe((await ev(`document.querySelectorAll('${hoja} [data-opcion-icono]').length`)) >= 5, 'cinco', 'las cinco filas con su icono')
  debe(await hay(`${hoja} [data-hoja-opciones-foto]`), 'foto', 'foto pequeña (o degradado) junto al título')
  const fila = (t) => `[...document.querySelectorAll('${hoja} button')].find((b) => b.innerText.includes(${JSON.stringify(t)}))`
  const estilo = (t, prop) => ev(`getComputedStyle(${fila(t)})[${JSON.stringify(prop)}]`)
  const icono = (t) => ev(`getComputedStyle(${fila(t)}.querySelector('[data-opcion-icono]')).backgroundImage`)
  debe(/rgba?\(181, 138, 46, 0\.14\)/.test(await estilo('Mover después', 'borderColor')) && (await estilo('Mover después', 'borderStyle')) === 'solid', 'borde-dorado', 'fila posible: borde dorado fino')
  debe(/gradient/.test(await icono('Mover después')) && /rgb\(255, 253, 246\)/.test(await icono('Mover después')), 'circulo-dorado', 'su icono, en círculo de mármol (V111a)')
  debe(await ev(`${fila('Mover antes')}.disabled === true && getComputedStyle(${fila('Mover antes')}).borderStyle === 'dashed'`), 'apagada', 'la que no se puede («Mover antes», primera del día): borde a rayas y desactivada')
  debe((await estilo('Mover antes', 'opacity')) === '0.85' && !(await icono('Mover antes')).includes('gradient') || /none/.test(await icono('Mover antes')), 'apagada-icono', 'apagada, sin círculo dorado')
  debe(!(await ev(`!!${fila('Mover antes')}.querySelector('[data-opcion-flecha]')`)), 'apagada-sin-flecha', 'la apagada no lleva flecha')
  debe(!(await ev(`!!${fila('Mover después')}.querySelector('[data-opcion-flecha]')`)), 'flecha', 'el menú de una parada va sin flechas (V114b)')
  debe(/rgba?\(200, 70, 70, 0\.3\)/.test(await estilo('Quitar parada', 'borderColor')) && (await ev(`${fila('Quitar parada')}.dataset.peligro`)) === '1', 'rojo', '«Quitar parada» con borde rojo suave')
  debe(/Cambiar parada/.test(await texto(hoja)) && /Mover a otro día/.test(await texto(hoja)) && /Mover después/.test(await texto(hoja)) && !/Elige otro sitio/.test(await texto(hoja)), 'textos', 'los mismos títulos; (V114b) sin línea gris en lo que sí se puede usar')
  if (process.env.CAPTURAS === '1') await a.captura('docs/dias/V97c_capturas/hoja_parada.jpg', 82)
  await clic('[data-hoja-cerrar]')
  await a.esp(700)

  // «+ Añadir» entre dos paradas → «Tomarse un descanso» abre «Un descanso».
  const toco = await a.evaluar(`(() => { const b = [...document.querySelectorAll('[data-trayecto-linea] button')].find((x) => (x.textContent || '').trim() === '+ Añadir' && x.getClientRects().length); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()`)
  debe(toco, 'anadir-abre', 'se toca «+ Añadir»')
  await a.esp(900)
  const ah = '[data-hoja-opciones="anadir-en-hueco"]'
  const t = await texto(ah)
  debe(/Entre dos paradas/i.test(t) && /Añadir parada/.test(t) && /Tomarse un descanso/.test(t), 'anadir-filas', t)
  debe((await ev(`document.querySelectorAll('${ah} [data-opcion-icono]').length`)) === 2 && !(await hay(`${ah} [data-hoja-opciones-foto]`)), 'anadir-dos', 'dos filas con icono y la cabecera SIN cuadrito (V104d)')
  if (process.env.CAPTURAS === '1') await a.captura('docs/dias/V97c_capturas/hoja_anadir.jpg', 82)
  await clic('[data-opcion-hoja="tomarse-descanso"]')
  await a.esp(1500)
  debe(await hay('[data-hoja-opciones="un-descanso"]') && /Un café o una pausa/.test(await texto('[data-hoja-opciones="un-descanso"]')), 'descanso', '«Tomarse un descanso» abre «Un descanso»')
  debe((await ev(`getComputedStyle(document.querySelector('[data-opcion-hoja="cafe"]')).backgroundImage`)).includes('linear-gradient') && (await hay('[data-opcion-hoja="cafe"] [data-opcion-marca]')), 'elegida', 'la hoja de elegir conserva la elegida en azul noche con ✓')
} finally {
  await v.cerrar()
}
console.log(`\nV97c hojas: ${n} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' ·', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
