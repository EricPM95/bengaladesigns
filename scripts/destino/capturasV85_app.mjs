// V85: capturas de la app, a su tamaño de móvil (iPhone: 844×390 en horizontal, 390×844 en vertical, a 2×), con los datos de EJEMPLO de la demo de logros (no se pueden leer los viajes reales de Eric).
//   APP_URL=http://localhost:5199 node scripts/destino/capturasV85_app.mjs [PM1 PM2 PM2b PM3 PM4 PM6 PM9 vertical]       (PM7 y el vertical los saca también pruebaV85)
import fs from 'node:fs'
import path from 'node:path'
import { abrir, esperar, EXTRA_COMO_DESIGN } from './_v85_montaje.mjs'

const CAP = path.resolve('docs/dias/V85_capturas')
fs.mkdirSync(CAP, { recursive: true })
const quiero = process.argv.slice(2).length ? process.argv.slice(2) : ['PM1', 'PM2', 'PM2b', 'PM3', 'PM4', 'PM6', 'PM9', 'vertical']
const pais = (nombre, ...destinos) => ({ pais: nombre, entrada: '2026-01-01', sellos: destinos.map((d, i) => [d, d, `2026-0${(i % 8) + 1}-10`]) })
// «Con 30 países» (PM6 y PM9): 30 países, varios con más de un destino.
const TREINTA = [
  ...EXTRA_COMO_DESIGN,
  pais('Francia', 'paris'), pais('Alemania', 'madrid', 'sevilla'), pais('Portugal', 'madrid', 'roma'), pais('Países Bajos', 'paris'), pais('Bélgica', 'paris'), pais('Suiza', 'paris'), pais('Austria', 'roma'), pais('Grecia', 'roma', 'pisa'),
  pais('Turquía', 'roma', 'pisa'), pais('Marruecos', 'madrid', 'sevilla'), pais('Egipto', 'roma'), pais('Sudáfrica', 'madrid', 'roma'), pais('Canadá', 'paris'), pais('México', 'madrid', 'roma', 'pisa'), pais('Brasil', 'roma', 'pisa', 'venecia'),
  pais('Argentina', 'paris'), pais('Chile', 'paris'), pais('Perú', 'paris'), pais('Colombia', 'paris'), pais('China', 'roma', 'pisa'), pais('Tailandia', 'roma', 'pisa'), pais('India', 'roma', 'pisa', 'venecia'), pais('Australia', 'roma', 'pisa', 'venecia', 'napoles'),
  pais('Corea del Sur', 'paris'), pais('Luxemburgo', 'paris'),
]
const lista = (js) => `[...document.querySelectorAll('[data-grupo-de-banderas]')].find((e) => e.dataset.paisesDelGrupo.split(',').includes(${JSON.stringify(js)}))`

async function mapa(extra, ancho = 844, alto = 390) {
  const m = await abrir({ ancho, alto, extra })
  await esperar(m.app, m.ev, "Boolean(document.querySelector('[data-mapa-mundo][data-pintado]')) && Boolean(document.querySelector('[data-contador-del-mapa]'))", 120, 250)
  await m.app.esp(2200)
  return m
}
const quieto = (m) => esperar(m.app, m.ev, 'true', 1, 1).then(() => m.app.esp(2600))

for (const id of quiero) {
  if (id === 'PM1') {
    const { app, ev } = await abrir({ ancho: 390, alto: 844, extra: EXTRA_COMO_DESIGN, pantalla: 'pasaporte' })
    await esperar(app, ev, "Boolean(document.querySelector('[data-ampliar-mapa]'))", 80, 300)
    await app.esp(4200) // la tapa del pasaporte se abre sola
    await app.captura(path.join(CAP, 'PM1_app.jpg'))
    app.cerrar()
  } else if (id === 'PM2' || id === 'PM2b' || id === 'PM3' || id === 'PM4') {
    const m = await mapa(EXTRA_COMO_DESIGN)
    if (id === 'PM2') await m.app.captura(path.join(CAP, 'PM2_app.jpg'))
    if (id === 'PM2b') {
      await m.ev(`${lista('fr')}.click(); true`)
      await esperar(m.app, m.ev, 'window.__mapaPlano.vista().k > 6', 60, 300)
      await m.app.esp(2600)
      await m.app.captura(path.join(CAP, 'PM2b_app.jpg'))
    }
    if (id === 'PM3') {
      await m.ev('window.__mapaPlano.poner(8, 44, 12); true')
      await m.app.esp(900)
      await m.ev("document.querySelector('[data-bandera-de-pais=es]').click(); true")
      await esperar(m.app, m.ev, 'window.__mapaPlano.vista().k >= 30', 80, 300)
      await m.app.esp(2800)
      await m.app.captura(path.join(CAP, 'PM3_app.jpg'))
    }
    if (id === 'PM4') {
      await m.ev(`${lista('it')}.click(); true`)
      await esperar(m.app, m.ev, "Boolean(document.querySelector('[data-bandera-de-pais=it]'))", 80, 300)
      await m.app.esp(2600)
      await m.ev("document.querySelector('[data-bandera-de-pais=it]').click(); true")
      await esperar(m.app, m.ev, "document.querySelectorAll('[data-destino-del-mapa]').length >= 2", 80, 300)
      await esperar(m.app, m.ev, 'window.__mapaPlano.vista().k >= 15', 80, 300)
      await m.app.esp(2800)
      await m.app.captura(path.join(CAP, 'PM4_app.jpg'))
    }
    m.app.cerrar()
  } else if (id === 'PM6' || id === 'PM9') {
    const m = await mapa(TREINTA)
    await m.app.captura(path.join(CAP, `${id}_app.jpg`))
    if (id === 'PM9') await m.app.captura(path.join(CAP, 'PM6_app.jpg'))
    m.app.cerrar()
  } else if (id === 'vertical') {
    const m = await mapa(EXTRA_COMO_DESIGN, 390, 844)
    await m.app.captura(path.join(CAP, 'vertical_girado_app.jpg'))
    m.app.cerrar()
  }
  console.log('app', id)
}
process.exit(0)
