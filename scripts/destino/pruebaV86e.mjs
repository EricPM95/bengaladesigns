// V86e · La palabra «gema»: en ningún texto que ve el viajero sale «pedazo» ni «trozo» (Eric, 30-nov).
//   node scripts/destino/pruebaV86e.mjs        (SIN navegador, sin servidor, sin Supabase)
// 1. Recorre src/, server/ y shared/ con el compilador de TypeScript y mira TODAS las cadenas, plantillas y textos de JSX: ninguna con «pedazo» o «trozo» que sea un TEXTO
//    (con espacios o en mayúscula inicial); las etiquetas internas ('pedazo', 'pedazos:…', './usePedazosDeParada') se dejan: no se renombran (nada de migración).
// 2. Los datos que ve el viajero (data/logros/*.json, data/sonidos/estudio.json, las demos de desarrollo): sin «pedazo» en un texto.
// 3. Las funciones que escriben las frases, con su femenino y su singular/plural: «una gema», «gemas nuevas», «Aquí ganas una gema», «Tu gema te espera allí», la campana (con 1 sola: «tu 1 sorpresa»).
// 4. El estudio de sonidos: los nombres de las tarjetas dicen «gema(s)».
// 5. CLAUDE.md lleva la regla; los nombres internos y la lógica siguen como estaban (tipo 'pedazo' en el servidor).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import ts from 'typescript'

const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 220))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const RE = /pedazo|trozo/i

/* ═══ 1. Ninguna cadena de texto con «pedazo» o «trozo» ═══ */
console.log('1. Cadenas de src/, server/ y shared/')
const hallados = []
const esEtiquetaInterna = (s) => !/\s/.test(s) && !/^['"`]?(Pedazo|Trozo)/.test(s)
function recorrer(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) { if (!['node_modules', 'dist', '.git', 'archivo'].includes(f.name)) recorrer(p) } else if (/\.(tsx?|jsx?|mjs)$/.test(f.name)) mirar(p)
  }
}
function mirar(p) {
  const t = leer(p)
  if (!RE.test(t)) return
  const sf = ts.createSourceFile(p, t, ts.ScriptTarget.Latest, true, /\.(tsx|jsx)$/.test(p) ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const K = ts.SyntaxKind
  ;(function v(n) {
    if ([K.StringLiteral, K.NoSubstitutionTemplateLiteral, K.TemplateHead, K.TemplateMiddle, K.TemplateTail, K.JsxText].includes(n.kind)) {
      const s = n.getText(sf)
      if (RE.test(s) && !esEtiquetaInterna(s)) hallados.push(`${p.split(path.sep).join('/')}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}: ${s.replace(/\s+/g, ' ').slice(0, 120)}`)
    }
    ts.forEachChild(n, v)
  })(sf)
}
for (const d of ['src', 'server', 'shared']) recorrer(d)
debe(hallados.length === 0, 'cadenas', hallados.length === 0 ? 'ninguna cadena de texto con «pedazo» ni «trozo»' : `quedan ${hallados.length}: ${hallados.slice(0, 5).join(' | ')}`)
// (La guarda del propio buscador: si dejara de ver cadenas, la comprobación de arriba no valdría nada.)
const prueba = ts.createSourceFile('x.ts', "const a = 'Aquí ganas un pedazo'", ts.ScriptTarget.Latest, true)
let vio = false
;(function v(n) { if (n.kind === ts.SyntaxKind.StringLiteral && RE.test(n.getText(prueba)) && !esEtiquetaInterna(n.getText(prueba))) vio = true; ts.forEachChild(n, v) })(prueba)
debe(vio, 'buscador-vivo', 'el buscador SÍ ve «Aquí ganas un pedazo» (no está ciego)')

/* ═══ 2. Datos con textos ═══ */
console.log('2. Datos que ve el viajero')
const textosJson = (obj, salida = [], ruta = '') => {
  if (typeof obj === 'string') { if (RE.test(obj) && !esEtiquetaInterna(obj) && !/\.wav$/.test(obj)) salida.push(`${ruta}: ${obj.slice(0, 100)}`) } else if (obj && typeof obj === 'object') for (const [k, v] of Object.entries(obj)) textosJson(v, salida, `${ruta}/${k}`)
  return salida
}
const archivos = [...fs.readdirSync('data/logros').filter((f) => f.endsWith('.json')).map((f) => `data/logros/${f}`), 'data/sonidos/estudio.json', ...fs.readdirSync('src/dev/escaparates/datos').filter((f) => f.endsWith('.json')).map((f) => `src/dev/escaparates/datos/${f}`)]
const jsonMalos = archivos.flatMap((f) => textosJson(JSON.parse(leer(f))).map((x) => `${f}${x}`))
debe(jsonMalos.length === 0, 'datos', jsonMalos.length === 0 ? `${archivos.length} archivos de datos sin «pedazo» en un texto` : jsonMalos.slice(0, 4).join(' | '))
const ajustes = JSON.parse(leer('data/logros/ajustes.json'))
debe(ajustes.avisos != null && JSON.stringify(ajustes).includes('Tu gema te espera allí') && JSON.stringify(ajustes).includes('ganar tu gema.'), 'ajustes', 'los mensajes del servidor de «Visto» dicen «gema»')
debe(ajustes.orden_momentos.includes('pedazo'), 'interno-intacto', 'el orden interno de los momentos sigue llamándose «pedazo» (no se renombra nada)')

/* ═══ 3. Las frases ═══ */
console.log('3. Las frases, con su femenino')
const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v86e-')), 'frases.mjs')
const r = await build({
  stdin: {
    contents: `export { fila } from './src/components/logros/momentos/textosResumen.ts'
export { fraseDelResumen } from './src/lib/reclamar.ts'
export { resumenDeDestino } from './src/components/logros/pantallas/todos/TodosLista.tsx'
export { etiquetaDePedazos } from './src/components/route/hoy/v2/usePedazosDeParada.ts'
export { textoQuedanDias, textoDeAviso } from './server/logros/avisos.js'`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', define: { 'import.meta.env': '{"DEV":false}' },
  loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.json': 'json' },
})
fs.writeFileSync(salida, r.outputFiles[0].text)
let m = null
try { m = await import(pathToFileURL(salida).href) } catch (e) { debe(false, 'cargar', 'no se pudo cargar: ' + String(e.message).slice(0, 160)) }
if (m) {
  debe(m.fila('pedazo', 1) === 'Gema nueva' && m.fila('pedazo', 3) === 'Gemas nuevas', 'resumen', `«${m.fila('pedazo', 1)}» / «${m.fila('pedazo', 3)}»`)
  debe(m.fraseDelResumen(1, 0) === 'Has ganado 1 gema' && m.fraseDelResumen(3, 1) === 'Has ganado 3 gemas y 1 emblema', 'frase-resumen', `«${m.fraseDelResumen(1, 0)}» / «${m.fraseDelResumen(3, 1)}»`)
  debe(m.etiquetaDePedazos(['A']) === 'Aquí ganas una gema' && m.etiquetaDePedazos(['A', 'B']) === 'Aquí ganas 2 gemas', 'aqui-ganas', `«${m.etiquetaDePedazos(['A'])}» / «${m.etiquetaDePedazos(['A', 'B'])}»`)
  const dest = (g) => ({ colecciones: { empezadas: 2, completas: 0 }, pedazos: { ganados: g }, secretos: { encontrados: 0 } })
  debe(m.resumenDeDestino(dest(1)) === '2 colecciones empezadas · 1 gema' && m.resumenDeDestino(dest(3)) === '2 colecciones empezadas · 3 gemas', 'destino', `«${m.resumenDeDestino(dest(1))}» / «${m.resumenDeDestino(dest(3))}»`)
  debe(m.resumenDeDestino({ colecciones: { empezadas: 0, completas: 0 }, pedazos: { ganados: 0 }, secretos: { encontrados: 0 } }) === 'Aún sin gemas', 'destino-vacio', '«Aún sin gemas»')
  // La campana (V86d dejó «tus 1 sorpresas»)
  debe(m.textoQuedanDias(3, { sorpresas: 1, pedazos: 0 }, 'Roma') === 'Te quedan 3 días para reclamar tu 1 sorpresa de Roma', 'campana-1', m.textoQuedanDias(3, { sorpresas: 1, pedazos: 0 }, 'Roma'))
  debe(m.textoQuedanDias(3, { sorpresas: 2, pedazos: 0 }, 'Roma') === 'Te quedan 3 días para reclamar tus 2 sorpresas de Roma', 'campana-2', m.textoQuedanDias(3, { sorpresas: 2, pedazos: 0 }, 'Roma'))
  debe(m.textoQuedanDias(3, { sorpresas: 0, pedazos: 1 }, 'Lanzarote') === 'Te quedan 3 días para reclamar tu 1 gema de Lanzarote' && m.textoQuedanDias(1, { sorpresas: 0, pedazos: 4 }, 'Lanzarote') === 'Te queda 1 día para reclamar tus 4 gemas de Lanzarote', 'campana-gemas', 'con gemas: «tu 1 gema» / «tus 4 gemas», y «Te queda 1 día»')
  debe(m.textoDeAviso({ tipo: 'quedan_dias', payload: { ciudad: 'Roma', texto: 'x' } }).cuerpo === 'x', 'campana-texto', 'el aviso usa el texto que se programó')
}
const srv = leer('server/logros/vistas.js')
debe(/'gema' : 'gemas'/.test(srv) && /'sorpresa' : 'sorpresas'/.test(srv), 'servidor-vistas', 'el texto del Resumen del viaje (servidor): «tu 1 gema» / «tus 3 gemas» y las sorpresas siguen en singular/plural')
const sv = leer('server/logros/servicio.js')
debe(/textoQuedanDias\(aviso\.quedan_dias_antes, pend, d\.ciudad\)/.test(sv) && !/tus \$\{pend\.sorpresas \|\| pend\.pedazos\} sorpresas/.test(sv), 'servicio-campana', 'el servicio usa la frase con singular/plural (ya no «tus 1 sorpresas»)')

/* ═══ 4. El estudio de sonidos ═══ */
console.log('4. Estudio de sonidos')
const est = leer('src/lib/sonidos/estudio.ts')
debe(/nombre: 'Gema que entra en su círculo'/.test(est) && /nombre: 'Gemas nuevas \(varias a la vez\)'/.test(est), 'estudio-nombres', 'las dos tarjetas del estudio dicen «gema(s)» (V91: la de dos y la de tres colecciones se unieron en una)')
const estJson = JSON.parse(leer('data/sonidos/estudio.json'))
const nombres = []
;(function v(o) { if (o && typeof o === 'object') { if (typeof o.nombre === 'string') nombres.push(o.nombre); Object.values(o).forEach(v) } })(estJson)
debe(nombres.some((n) => n === 'Gema que entra en su círculo') && !nombres.some((n) => /pedazo/i.test(n)), 'estudio-json', 'lo que Eric guardó en el estudio (nombres) también dice «gema»')
const ids = (est.match(/id: 'pedazo(_dos|_tres)?'/g) ?? []).length
debe(ids === 1 && /id: 'pedazo_varias'/.test(est), 'estudio-ids', 'las tarjetas siguen con sus mismos id internos (el sonido guardado de Eric no se pierde)')

/* ═══ 5. La regla ═══ */
const claude = leer('CLAUDE.md')
debe(/«Gema», nunca «pedazo» ni «trozo»/.test(claude), 'claude-md', 'CLAUDE.md lleva la regla, junto a la de «medalla»')
debe(claude.indexOf('«Gema», nunca') > claude.indexOf('«Sello» y «medalla»') || claude.indexOf('«Gema», nunca') > claude.indexOf('`sello` es la MEDALLA'), 'claude-md-sitio', 'va en la misma sección que «medalla»')
const motor = leer('server/logros/motor.js')
debe(/dar\(clavDestino, 'pedazo'/.test(motor), 'logica-intacta', 'el servidor sigue dando el logro de tipo «pedazo» (nada de migración)')

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const x of fallos) console.log(` - [${x.regla}] ${x.texto}`)
process.exit(fallos.length ? 1 : 0)
