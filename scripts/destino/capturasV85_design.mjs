// V85: capturas de Design «Pasaporte Mapa Plano» (PM1, PM2, PM2b, PM3, PM4, PM6, PM7, PM9) de cada tablero, a su tamaño (los de móvil en horizontal miden 830 px de ancho).
import fs from 'node:fs'
import path from 'node:path'
import { capturarDesign } from './capturaDesign.mjs'
const CAP = path.resolve('docs/dias/V85_capturas')
fs.mkdirSync(CAP, { recursive: true })
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['PM1', 'PM2', 'PM2b', 'PM3', 'PM4', 'PM6', 'PM7', 'PM9']
const aislar = (id) => `(() => {
  const tabl = [...document.querySelectorAll('div')].filter((d) => d.style && (d.style.width === '830px' || d.style.width === '390px') && d.firstElementChild && /^${id} · /.test((d.firstElementChild.textContent || '').trim()))[0]
  if (!tabl) return 'sin tablero'
  const grid = tabl.parentElement
  ;[...grid.children].forEach((c) => { if (c !== tabl) c.style.display = 'none' })
  let p = grid.parentElement; p.style.padding = '0'; p.style.minHeight = '0'
  ;[...p.children].forEach((c) => { if (c !== grid) c.style.display = 'none' })
  tabl.style.padding = '14px'
  const cap = [...tabl.children].filter((c) => c.tagName === 'SPAN' && c.style.maxWidth); cap.forEach((c) => (c.style.display = 'none'))
  document.documentElement.style.background = '#E7DCC6'
  window.scrollTo(0, 0)
  return 'ok'
})()`
for (const id of ids) {
  const vertical = id === 'PM1'
  await capturarDesign('Pasaporte Mapa Plano.dc.html', path.join(CAP, `${id}_design.jpg`), { despues: aislar(id), ancho: vertical ? 420 : 860, alto: vertical ? 860 : 410, espera: 12 })
  console.log('design', id)
}
process.exit(0)
