// V86: captura páginas de Design (alto grande) para mirarlas y ponerlas al lado de la app.
import { capturarDesign } from './capturaDesign.mjs'
const [, , pieza, salida, ancho = '1400', alto = '1800'] = process.argv
await capturarDesign(pieza, salida, { ancho: Number(ancho), alto: Number(alto) })
console.log('ok', salida)
