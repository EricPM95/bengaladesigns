// V86i: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) de «La vuelta al mundo» al cerrar el viaje (al lado de su dibujo de Design, LV1 y LV2) y del estudio de sonidos con las tarjetas nuevas.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86i.mjs [solo=vuelta,estudio,design]
// Un Chrome cada vez (nunca dos a la vez). Escribe docs/dias/V86i_capturas/*.jpg
import path from 'node:path'
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'
import { capturarDesign } from './capturaDesign.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAP = path.resolve('docs/dias/V86i_capturas')
fs.mkdirSync(CAP, { recursive: true })
const solo = process.argv.find((a) => a.startsWith('solo='))?.slice(5) ?? 'vuelta,estudio,design'
const quiere = (n) => solo.split(',').includes(n)

if (quiere('vuelta')) {
  console.log('1. La vuelta al mundo (app)')
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&logrosDemo=1&apertura=0&version=completa&hoy2=on', ancho: 390, alto: 844 })
  try {
    await a.hasta(`typeof window.__rutaPrueba === 'function'`, { segundos: 240, lanzar: 'no hay ruta de prueba' })
    await a.evaluar('Promise.resolve(window.__rutaPrueba()).then(() => true)')
    await a.esp(2000)
    const abrir = (antes, suma) => a.evaluar(`(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; u.getState().cerrarVueltaViaje(); u.getState().soltar('vueltaViaje'); await new Promise((r) => setTimeout(r, 300)); u.getState().abrirVueltaViaje({ antes: ${antes}, suma: ${suma} }); return true })()`)
    for (const [nombre, antes, suma, tiempos] of [['LV1_meta_nueva', 9850, 2450, [2500, 8500]], ['LV2_vuelta_y_media', 58100, 3200, [8500]], ['500km_sin_meta', 0, 500, [2500, 8500]]]) {
      await abrir(antes, suma)
      let t = 0
      let i = 0
      for (const ms of tiempos) {
        await a.esp(ms - t)
        t = ms
        i++
        await a.captura(path.join(CAP, `app_${nombre}_${i}.jpg`))
      }
    }
  } finally {
    a.cerrar()
  }
}

if (quiere('estudio')) {
  console.log('2. Estudio de sonidos')
  const adm = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await adm.evaluar('Boolean(window.__estudioVisor)').catch(() => false)); i++) await adm.esp(500)
    const casos = [['nivel', [3000, 5200]], ['rango', [3500, 6500]], ['oculto_brilla', [1500]], ['oculto_mas_cerca', [1500]], ['vuelta_viaje', [3000, 7600]]]
    for (const [id, tiempos] of casos) {
      await adm.evaluar(`window.__estudioVisor.ver({ animacion: ${JSON.stringify(id)} }); true`)
      let t = 0
      let n = 0
      for (const ms of tiempos) {
        await adm.esp(Math.max(50, ms - t))
        t = ms
        n++
        await adm.captura(path.join(CAP, `estudio_${id}_${n}.jpg`))
      }
      await adm.evaluar('window.__estudioVisor.parar(); true')
      await adm.esp(500)
    }
  } finally {
    adm.cerrar()
  }
  // La página del estudio con la lista de tarjetas (las nuevas, en Logros).
  const pag = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&admin=sonidos&apertura=0', ancho: 1200, alto: 1000, sinEsperarRoot: true, esperaFija: 10 })
  try {
    await pag.esp(4000)
    await pag.captura(path.join(CAP, 'estudio_pagina_lista.jpg'))
  } finally {
    pag.cerrar()
  }
}

if (quiere('design')) {
  console.log('3. Dibujo de Design (LV1 y LV2) y Emblema Oculto al acercarse (A1, A2)')
  await capturarDesign('Logro Vuelta Mundo.dc.html', path.join(CAP, 'design_LV1_LV2.jpg'), { ancho: 900, alto: 1000, espera: 10 })
  await capturarDesign('Emblema Oculto Acercarse.dc.html', path.join(CAP, 'design_A1_A2.jpg'), { ancho: 900, alto: 1000, espera: 6 })
}
console.log('Hecho. Capturas en', CAP)
