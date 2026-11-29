// V86 §6 y §7: capturas (demo de logros, iPhone 390x844) de «Los recuerdos de un viaje» (P2 con logros, P2b sin ellos), de [Ver el resumen del viaje], de la tarjeta de la medalla (abre la página del destino) y de la página de Lanzarote (D1) y de Roma (D2).
// Viajes de EJEMPLO (los reales están en el móvil de Eric). Un Chrome, cerrado al acabar.   node scripts/destino/_conCola.mjs node scripts/destino/capturasV86_recuerdos.mjs
import path from 'node:path'
import fs from 'node:fs'
import { preparar, ponerViajes } from './_v83_preparar.mjs'
const CAP = path.resolve('docs/dias/V86_capturas')
fs.mkdirSync(CAP, { recursive: true })
let fallos = 0
const debe = (c, t) => {
  console.log(c ? '  ok' : '  MAL', t)
  if (!c) fallos++
}
const P = await preparar()
const { app, ev } = P
const P_ = "__imp('/src/components/logros/pantallas/useLogrosPantallas.ts')"
const abrir = async (obj) => {
  await ev(`${P_}.then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(obj)}); return true })`)
  await app.esp(3500)
}
const cerrarTodo = () => ev(`${P_}.then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })`)
const scrollMain = (sel, y) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollTo(0, ${y}); return Boolean(e) })()`)
try {
  await ponerViajes(P)
  await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
  // P2: un viaje que ganó algo (el primero del demo que traiga lo ganado) → tarjeta de la medalla
  // [Ver el resumen del viaje] (viaje sin nada ganado: el botón sale SIEMPRE) → el Resumen del viaje de ESE viaje
  await abrir({ t: 'viaje', tripId: 'v-sevilla' })
  await app.captura(path.join(CAP, 'P2b_app.jpg'))
  debe(await ev("Boolean(document.querySelector('[data-ver-resumen-del-viaje]'))"), 'P2b: sin logros, [Ver el resumen del viaje] sigue saliendo')
  debe(!(await ev("Boolean(document.querySelector('[data-tarjeta-de-la-medalla]'))")), 'P2b: sin logros, no sale la tarjeta de la medalla')
  await ev("document.querySelector('[data-ver-resumen-del-viaje]')?.click(); true")
  await app.esp(4000)
  await app.captura(path.join(CAP, 'P2_resumen_app.jpg'))
  debe(await ev("Boolean(document.querySelector('[data-resumen-del-viaje]'))"), '[Ver el resumen del viaje] abre el Resumen del viaje')
  debe(!(await ev("/Ver mi viaje/.test(document.querySelector('[data-resumen-del-viaje]')?.innerText ?? '')")), 'el Resumen ya no lleva «Ver mi viaje»')
  await ev("document.querySelector('[aria-label=Cerrar]')?.click(); true")
  await app.esp(1200)
  await cerrarTodo()
  // Lo ganado de EJEMPLO: el demo de logros da cosas con un [Visto] y el resumen de cualquier viaje las cuenta; se da uno para que el viaje de Roma tenga algo ganado.
  await ev(`__imp('/src/lib/logros.ts').then((m) => m.enviarVisto({ tripId: 'v-roma-1', stopId: 'demo-1', nombre: 'Coliseo' })).then(() => true)`)
  await app.esp(1500)
  // el demo deja sorpresas esperando su turno: se quitan para que el Resumen del viaje salga
  await ev("Promise.all([__imp('/src/store/useLogrosStore.ts'), __imp('/src/components/logros/momentos/useMomentosUI.ts')]).then(([l, u]) => { l.useLogrosStore.setState({ momentos: [], exp: null }); u.useMomentosUI.getState().terminarRonda(); return true })")
  let conMedalla = false
  for (const id of ['v-roma-1', 'v-lanzarote', 'v-roma-2', 'v-nueva-york', 'v-estambul']) {
    await abrir({ t: 'viaje', tripId: id })
    conMedalla = await ev("Boolean(document.querySelector('[data-tarjeta-de-la-medalla]'))")
    console.log('   viaje', id, conMedalla ? 'con medalla' : 'sin logros')
    if (conMedalla) break
    await cerrarTodo()
  }
  if (!conMedalla) await abrir({ t: 'viaje', tripId: 'v-roma-1' })
  await app.captura(path.join(CAP, 'P2_app.jpg'))
  debe(await ev("Boolean(document.querySelector('[data-ver-resumen-del-viaje]'))"), 'P2: [Ver el resumen del viaje] debajo de [Abrir el viaje]')
  debe(conMedalla, 'P2: la tarjeta de la medalla sale cuando ganó algo')
  if (conMedalla) {
    await ev("document.querySelector('[data-tarjeta-de-la-medalla]')?.click(); true")
    await app.esp(3500)
    debe(await ev("/Medallas de ciudad/.test(document.body.innerText)"), 'la tarjeta de la medalla abre la página del destino')
  }
  await cerrarTodo()
  // D1: la página de Lanzarote
  await abrir({ t: 'destino', destino: 'lanzarote' })
  await app.captura(path.join(CAP, 'D1_lanzarote_app.jpg'))
  const medalla = await ev("(() => { const b = document.querySelector('[data-medalla-de-ciudad]'); const s = b?.querySelector('svg'); return s ? Math.round(s.getBoundingClientRect().width) : 0 })()")
  console.log('   ancho de la medalla de ciudad:', medalla)
  debe(medalla >= 100, 'D1: la medalla de ciudad es grande (>=100 px)')
  await ev("document.querySelector('[role=list]')?.scrollIntoView({ block: 'center' }); true")
  await app.esp(900)
  await app.captura(path.join(CAP, 'D1_lanzarote_emblemas_app.jpg'))
  const cols = await ev("(() => { const l = document.querySelector('[role=list]'); return l ? getComputedStyle(l).gridTemplateColumns.split(' ').length : 0 })()")
  debe(cols === 3, `D1: los emblemas en filas de 3 (${cols} columnas)`)
  console.log('   círculos de vitrina en emblemas:', await ev("document.querySelectorAll('[role=list] [data-pin-de-vitrina]').length"))
  await cerrarTodo()
  // D2: Roma
  await abrir({ t: 'destino', destino: 'roma' })
  await app.captura(path.join(CAP, 'D2_roma_app.jpg'))
  await ev("document.querySelector('[role=list]')?.scrollIntoView({ block: 'center' }); true")
  await app.esp(900)
  await app.captura(path.join(CAP, 'D2_roma_emblemas_app.jpg'))
  await cerrarTodo()
} finally {
  app.cerrar()
}
console.log(`\nCapturas V86 §6/§7: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
