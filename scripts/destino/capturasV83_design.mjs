// V83: capturas de Design «Perfil Vuelta Mundo» (PV1, PV2, PV3) a 390 px.
import fs from 'node:fs'
import path from 'node:path'
import { capturarDesign } from './capturaDesign.mjs'
const CAP = path.resolve('docs/dias/V83_capturas')
fs.mkdirSync(CAP, { recursive: true })
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['PV1', 'PV1b', 'PV2', 'PV2b', 'PV3', 'PV3b']
const aislar = (id0) => { const id = id0.replace(/b$/, ""); const abajo = /b$/.test(id0); return `(() => {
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
  await capturarDesign('Perfil Vuelta Mundo.dc.html', path.join(CAP, `${id}_design.jpg`), { despues: aislar(id), ancho: 390, alto: 1400 })
  console.log('design', id)
}
process.exit(0)
