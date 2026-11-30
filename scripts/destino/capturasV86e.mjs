// V86e: capturas en modo iPhone (390x844, demo de logros: no toca Supabase) con la palabra «gema»: «Aquí ganas una gema» en HOY (la excursión organizada), la hoja «Nueva gema»,
// el Resumen del día con «Gema nueva / Gemas nuevas» y el estudio de sonidos. Un Chrome a la vez (cada uno se cierra antes del siguiente).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/capturasV86e.mjs [hoy|hoja|resumen|estudio]
// Escribe docs/dias/V86e_capturas/*.jpg y _resultado.json (los textos que se vieron, para el REPASO).
import fs from 'node:fs'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
import { abrirV80, montar } from './_v80_a_comun.mjs'
import { ROMA, FOTOS, abrirResumen, conCuentas } from './_datosV84.mjs'

const APP = process.env.APP_URL ?? 'http://localhost:5173'
const CAP = path.resolve('docs/dias/V86e_capturas')
fs.mkdirSync(CAP, { recursive: true })
const QUE = process.argv[2] ?? 'todo'
const quiere = (x) => QUE === 'todo' || QUE === x
const visto = {}
// La ficha completa de Pompeya, la misma de pruebaV80_a (la leo de allí para no copiarla).
const POMPEYA = new Function('return ' + /^const POMPEYA = (.*)$/m.exec(fs.readFileSync('scripts/destino/pruebaV80_a.mjs', 'utf8'))[1])()

if (quiere('hoy')) {
  console.log('1. HOY: «Aquí ganas una gema»')
  const v = await abrirV80('roma')
  try {
    for (const [n, pedazos] of [['una', ['Casco de gladiador']], ['dos', ['Casco de gladiador', 'Moneda de oro']]]) {
      await v.a.evaluar(`window.__pedazosDemo = { 'Pompeya': ${JSON.stringify(pedazos)} }; true`)
      await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-26', excursion: POMPEYA, reservas: [{ id: 'r-pompeya', kind: 'excursion', refId: 'pompeya_sorrento', name: 'Pompeya y Sorrento', time: '07:30', excursionId: 'pompeya_sorrento', locator: 'CIV123' }] })
      await montar(v, { dia: 3, min: 9 * 60, fecha: '2026-11-26', excursion: POMPEYA, reservas: [{ id: 'r-pompeya', kind: 'excursion', refId: 'pompeya_sorrento', name: 'Pompeya y Sorrento', time: '07:30', excursionId: 'pompeya_sorrento', locator: 'CIV123' }] })
      for (let i = 0; i < 20 && !(await v.hay('[data-hoy-pedazos]')); i++) await v.a.esp(500)
      visto[`hoy_${n}`] = await v.texto('[data-hoy-pedazos]')
      await v.a.evaluar("document.querySelector('[data-hoy-pedazos]')?.scrollIntoView({ block: 'center' }); true")
      await v.a.esp(600)
      await v.a.captura(path.join(CAP, `hoy_aqui_ganas_${n}_gema.jpg`))
    }
  } finally {
    v.cerrar()
  }
}

if (quiere('hoja')) {
  console.log('2. Hojas del Visto con «gema»')
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', ancho: 390, alto: 844 })
  const ev = (js) => a.evaluar(js)
  try {
    for (let i = 0; i < 120 && !(await ev("typeof window.__demo === 'object'").catch(() => false)); i++) await a.esp(500)
    await ev('window.__rutaPrueba().then(() => true)')
    await a.esp(4000)
    for (const tipo of ['ganado', 'sin_ubicacion', 'lejos']) {
      const ok = await ev(`Boolean(window.__demo.abrirHojaDeVisto?.(${JSON.stringify(tipo)}, 0))`)
      await a.esp(2500)
      visto[`hoja_${tipo}`] = ok ? (await ev("(document.querySelector('[role=dialog]')?.innerText ?? document.body.innerText).replace(/\\s+/g, ' ').slice(0, 220)")) : 'no se pudo abrir'
      await a.captura(path.join(CAP, `hoja_visto_${tipo}.jpg`))
      await ev("document.querySelector('[role=dialog] button[aria-label*=errar]')?.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); true")
      await a.esp(900)
    }
  } finally {
    a.cerrar()
  }
}

if (quiere('resumen')) {
  console.log('3. Resumen del día con gemas')
  const a = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=pago', ancho: 390, alto: 844 })
  const ev = (js) => a.evaluar(js)
  try {
    for (let i = 0; i < 120 && !(await ev("typeof window.__momentos === 'object'").catch(() => false)); i++) await a.esp(500)
    await ev("window.__imp = (p) => { const e = performance.getEntriesByType('resource').map((r) => r.name).find((n) => n.includes(p)); return import(e ?? p) }; true")
    await ev('window.__rutaPrueba().then(() => true)')
    for (let i = 0; i < 90 && !(await ev("window.__imp('/src/store/useRouteStore.ts').then((m) => Boolean(m.useRouteStore.getState().route))").catch(() => false)); i++) await a.esp(1000)
    await abrirResumen(a, conCuentas(ROMA), { fotosTotal: 9 })
    await a.esp(3800)
    await ev("document.querySelector('[data-fila-resumen=\"pedazo\"]')?.scrollIntoView({ block: 'center' }); true")
    await a.esp(700)
    visto.resumen_fila = await ev("(document.querySelector('[data-fila-resumen=\"pedazo\"]')?.innerText ?? '').replace(/\\s+/g, ' ')")
    await a.captura(path.join(CAP, 'resumen_con_gemas.jpg'))
  } finally {
    a.cerrar()
  }
}

if (quiere('estudio')) {
  console.log('4. Estudio de sonidos')
  const adm = await abrirApp(APP, { ruta: '/?cuentas=off&logros=on&logrosDemo=1&visor-sonidos=1&apertura=0', ancho: 393, alto: 852, sinEsperarRoot: true, esperaFija: 8 })
  try {
    for (let i = 0; i < 60 && !(await adm.evaluar('Boolean(window.__estudioVisor)').catch(() => false)); i++) await adm.esp(500)
    await adm.evaluar("window.__estudioVisor.ver({ animacion: 'pedazo_dos' }); true")
    await adm.esp(3500)
    visto.estudio = (await adm.evaluar("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 200)")).trim()
    await adm.captura(path.join(CAP, 'estudio_gemas_dos_colecciones.jpg'))
    await adm.evaluar('window.__estudioVisor.parar(); true')
  } finally {
    adm.cerrar()
  }
}
fs.writeFileSync(path.join(CAP, '_resultado.json'), JSON.stringify(visto, null, 1))
console.log(JSON.stringify(visto, null, 1))
process.exit(0)
