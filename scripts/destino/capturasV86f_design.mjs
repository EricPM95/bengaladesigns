// V86f: capturas de los dibujos de Design (un Chrome, cerrado al acabar). node scripts/destino/capturasV86f_design.mjs "Pieza.dc.html:nombre" ...
import { capturarDesign } from './capturaDesign.mjs'
const OUT = process.env.OUT ?? 'docs/dias/V86f_capturas'
for (const a of process.argv.slice(2)) {
  const [p, n, w = '1400', h = '2400'] = a.split(':')
  await capturarDesign(p, `${OUT}/design_${n}.jpg`, { ancho: Number(w), alto: Number(h) })
}
process.exit(0)
