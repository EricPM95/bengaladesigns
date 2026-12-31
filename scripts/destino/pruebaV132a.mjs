// (V132a) Una sola hoja por reserva, el «+» gris abre los archivos y cada papel a su sitio. Sin pantalla (código y los documentos de ejemplo).
import fs from 'node:fs'
let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const R = 'src/components/route/'
const leer = (f) => fs.readFileSync(R + f, 'utf8')
const todos = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? todos(`${dir}${d.name}/`) : d.name.endsWith('.tsx') ? [`${dir}${d.name}`] : []))

const viejas = todos(R).filter((f) => !f.endsWith('HojaEntradasDeCadaUno.tsx') && /<HojaEntradasDeCadaUno\b/.test(fs.readFileSync(f, 'utf8')) && /setCadaUno\((?!false|null)/.test(fs.readFileSync(f, 'utf8')))
debe(viejas.length === 0, `§1: ninguna puerta abre la hoja vieja «Las entradas de cada uno» ${viejas.join(' ')}`)
for (const f of ['hoy/v2/TarjetaDeTransporteHoy.tsx', 'hoy/v2/FilaDeUnion.tsx', 'hoy/v2/ExcursionHoy.tsx']) {
  const s = leer(f)
  debe(s.includes('useSubirPapelDeReserva') && !/onAnadir=\{(aReservas|irAReservas)\}/.test(s), `§2: ${f}: el «+» gris abre los archivos, no lleva a RESERVAS`)
}
debe(!leer('reservas/useVerEntrada.tsx').includes('HojaAnadirDocumento'), '§2: ficha: sin hoja intermedia al subir la entrada')
for (const [f, t] of [['reservas/PuertaSubirReserva.tsx', '[Subir reserva]'], ['reservas/BloqueSubirPapel.tsx', '«Sube tu reserva»'], ['reservas/FlujoDelBillete.tsx', 'llegada y vuelta'], ['reservas/OtrasReservas.tsx', 'tren, bus y ferry']])
  debe(leer(f).includes('desviarSiNoEsDeAqui'), `§3: ${t} comprueba qué es el papel antes de guardarlo`)

// §3: las palabras, con textos de ejemplo.
const fuente = fs.readFileSync('src/lib/queEsElPapel.ts', 'utf8').replace(/\r/g, '')
const i = fuente.indexOf('= [\n', fuente.indexOf('const PALABRAS')) + 2
const palabras = eval(fuente.slice(i, fuente.indexOf('\n]\n', i) + 3))
const clase = (texto) => {
  const t = texto.toLowerCase()
  const p = new Map()
  for (const [c, re, w] of palabras) {
    const k = new Set(t.match(re) ?? []).size
    if (k) p.set(c, (p.get(c) ?? 0) + k * w)
  }
  const o = [...p].sort((a, b) => b[1] - a[1])
  return !o.length || o[0][1] < 2 || (o[1] && o[0][1] - o[1][1] < 2) ? null : o[0][0]
}
for (const [texto, esperado] of [
  ['Musei Vaticani · Biglietto ingresso · Admission', 'entrada'],
  ['Hotel Artemide · Check-in 21 · Check-out 24 · 3 noches · Habitación doble', 'alojamiento'],
  ['Vueling · Tarjeta de embarque · Vuelo VY6100 · Aeropuerto', 'vuelo'],
  ['Trenitalia · Frecciarossa · Carrozza 7 · Fiumicino Aeropuerto', 'tren'],
  ['Fred. Olsen ferry · Playa Blanca', 'ferry'],
  ['Gracias por tu compra', null],
])
  debe(clase(texto) === esperado, `§3: «${texto.slice(0, 40)}» → ${esperado} (${clase(texto)})`)
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
