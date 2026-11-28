// V83: capturas de la app (demo de logros, iPhone 390x844) del Perfil (PV1, PV3) y de «La vuelta al mundo» (PV2). Viajes de EJEMPLO (los reales están en el móvil de Eric). Un Chrome, cerrado al acabar.
//   node scripts/destino/capturasV83_app.mjs [pv1 pv2 pv3 luz]
import path from 'node:path'
import fs from 'node:fs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
const CAP = path.resolve('docs/dias/V83_capturas')
fs.mkdirSync(CAP, { recursive: true })
const que = process.argv.slice(2)
const quiero = (k) => que.length === 0 || que.includes(k)
const P = await preparar()
const { app, ev } = P
const scroll = (y) => ev(`(() => { const e = document.querySelector('[data-perfil-scroll]'); if (e) e.scrollTo(0, ${y === -1 ? 'e.scrollHeight' : y}); return true })()`)
try {
  if (quiero('pv1') || quiero('pv2')) {
    await ponerViajes(P)
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
  }
  if (quiero('pv1')) {
    await scroll(0)
    await app.esp(500)
    await app.captura(path.join(CAP, 'PV1_arriba_app.jpg'))
    await scroll(-1)
    await app.esp(1200)
    await app.captura(path.join(CAP, 'PV1b_app.jpg'))
    console.log('km de la tarjeta:', await ev("document.querySelector('[data-tarjeta-vuelta-mundo]')?.dataset.km"))
  }
  if (quiero('pv2')) {
    await ev("document.querySelector('[data-tarjeta-vuelta-mundo]')?.click(); true")
    await app.esp(3500)
    await app.captura(path.join(CAP, 'PV2_app.jpg'))
    if (quiero('luz')) {
      for (const i of [1, 2, 3]) {
        await app.esp(700)
        await app.captura(path.join(CAP, `PV2_luz${i}_app.jpg`))
      }
    }
    await ev("document.querySelector('[data-vuelta-pantalla]')?.scrollTo(0, 99999); true")
    await app.esp(900)
    await app.captura(path.join(CAP, 'PV2b_app.jpg'))
    await ev("document.querySelector('[data-cerrar-vuelta]')?.click(); true")
    await app.esp(500)
  }
  if (quiero('pv3')) {
    await ponerViajes(P, [])
    await ev("localStorage.setItem('trazo:demo:primera_vez_nueva', 'si'); true")
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })").catch(() => undefined)
    await app.esp(1500)
    await abrirPerfil(P)
    await app.esp(2500)
    await scroll(0)
    await app.captura(path.join(CAP, 'PV3_arriba_app.jpg'))
    await scroll(-1)
    await app.esp(900)
    await app.captura(path.join(CAP, 'PV3b_app.jpg'))
  }
} finally {
  app.cerrar()
}
process.exit(0)
