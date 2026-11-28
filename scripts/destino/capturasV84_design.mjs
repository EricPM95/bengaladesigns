// V84: capturas de Design «Cierre del dia» a 390 px.
import fs from 'node:fs'
import path from 'node:path'
import { capturarDesign } from './capturaDesign.mjs'
const CAP = path.resolve('docs/dias/V84_capturas')
fs.mkdirSync(CAP, { recursive: true })
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['R1','R1b','R2','R3','H2','H6','H6b','L2']
const aislar = (id0) => { const id = id0; const abajo = false; return `(() => {
  const tabl = [...document.querySelectorAll('div')].filter((d) => d.style && d.style.width === '390px' && d.firstElementChild && /^${id} · /.test((d.firstElementChild.textContent || '').trim()))[0]
  if (!tabl) return 'sin tablero'
  const grid = tabl.parentElement
  ;[...grid.children].forEach((c) => { if (c !== tabl) c.style.display = 'none' })
  grid.style.gridTemplateColumns = '390px'
  let p = grid.parentElement; p.style.padding = '0'; p.style.minHeight = '0'
  ;[...p.children].forEach((c) => { if (c !== grid) c.style.display = 'none' })
  tabl.style.padding = '8px'
  document.documentElement.style.background = '#E7DCC6'
  window.scrollTo(0, 0)
  ${abajo ? "const sc = [...tabl.querySelectorAll('div')].filter((d) => getComputedStyle(d).overflowY === 'auto')[0]; if (sc) sc.scrollTop = 99999" : ''}
  return 'ok'
})()` }
for (const id of ids) {
  await capturarDesign('Cierre del dia.dc.html', path.join(CAP, `${id}_design.jpg`), { despues: aislar(id), ancho: 390, alto: 1000 })
  console.log('design', id)
}
process.exit(0)
