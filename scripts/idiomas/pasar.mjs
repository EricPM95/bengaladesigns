// (V130a) Pasa al archivo de textos las frases sueltas de una zona, copiando cada texto TAL CUAL. Uso: node scripts/idiomas/pasar.mjs <zona>
// Lo que va partido en trozos (texto + dato en la misma frase) no lo toca: lo deja en la lista para hacerlo a mano.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { frasesDe } from './frasesSueltas.mjs'
import { ZONAS, ficherosDeZona } from './zonas.mjs'
const ts = createRequire(import.meta.url)('typescript')

const zona = process.argv[2]
const ES = 'shared/textos/idiomas/es.js'
const textos = fs.existsSync(ES) ? { ...(await import('../../' + ES + '?' + Date.now())).default } : {}
const SALTAR = new Set(['.18s', '.36s', 'PasaporteScreen', 'ViajeGuardado', 'V', 'país', 'países', 'día viajando', 'días viajando', 'Te queda 1 día', 'Tienes ${n} días', '1 SELLO', '${reales.length} SELLOS', 'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'])

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\$\{[^}]*\}|\{\w+\}/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 5).join('_') || 'texto'
const areaDe = (f) => path.basename(f).replace(/\.tsx?$/, '').replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
const nombreDeHueco = (e) => (ts.isPropertyAccessExpression(e) ? e.name.text : ts.isIdentifier(e) ? e.text : ts.isCallExpression(e) && e.arguments.length ? nombreDeHueco(e.arguments[0]) : 'dato')

const clavePorTexto = new Map(Object.entries(textos).map(([k, v]) => [k.split('.').slice(0, 2).join('.') + '|' + JSON.stringify(v), k]))
function claveDe(area, valor) {
  const ya = clavePorTexto.get(`${zona}.${area}|${JSON.stringify(valor)}`)
  if (ya) return ya
  let k = `${zona}.${area}.${slug(valor)}`
  for (let i = 2; k in textos; i++) k = `${zona}.${area}.${slug(valor)}_${i}`
  textos[k] = valor
  clavePorTexto.set(`${zona}.${area}|${JSON.stringify(valor)}`, k)
  return k
}

/** El texto que React pinta de un trozo de JSX (quita los saltos de línea y sus sangrías). */
const textoDeJsx = (crudo) => {
  const lineas = crudo.split(/\r\n|\n|\r/)
  let sale = ''
  lineas.forEach((l, i) => {
    let s = l.replace(/\t/g, ' ')
    if (i > 0) s = s.replace(/^ +/, '')
    if (i < lineas.length - 1) s = s.replace(/ +$/, '')
    if (s) sale += (sale ? ' ' : '') + s
  })
  return sale
}
const ENTIDADES = { '&nbsp;': ' ', '&amp;': '&', '&quot;': '"', '&apos;': "'", '&lt;': '<', '&gt;': '>' }

const aMano = []
for (const f of ficherosDeZona(ZONAS[zona])) {
  const hallado = frasesDe(f)
  if (!hallado.length) continue
  const fuente = fs.readFileSync(f, 'utf8')
  const sf = ts.createSourceFile(f, fuente, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  let usaT = false
  const declaraT = /(\bconst |\blet |\(|, )t\b(?=\s*(=|=>|\)|,|:))/.test(fuente)
  const fn = declaraT ? 'tx' : 't'
  const nodos = []
  const visitar = (n) => {
    nodos.push(n)
    ts.forEachChild(n, visitar)
  }
  visitar(sf)
  const cambios = []
  for (const h of hallado) {
    const n = nodos.find((x) => x.getStart() === h.inicio && x.getEnd() === h.fin && ts.SyntaxKind[x.kind] === h.tipo) ?? nodos.find((x) => ts.isJsxText(x) && x.getStart() === h.inicio)
    const dejar = () => aMano.push(`${f}:${h.linea}\t${h.texto.replace(/\n/g, ' ')}`)
    if (!n || SALTAR.has(h.texto)) {
      dejar()
      continue
    }
    const area = areaDe(f)
    if (ts.isJsxText(n)) {
      const hermanos = n.parent.children.filter((c) => c !== n && !(ts.isJsxText(c) && !textoDeJsx(c.text)) && !(ts.isJsxExpression(c) && !c.expression))
      // Un trozo de frase junto a un dato: a mano.
      if (hermanos.some((c) => ts.isJsxExpression(c) && !ts.isConditionalExpression(c.expression) && !(ts.isBinaryExpression(c.expression) && c.expression.operatorToken.getText() === '&&') && !ts.isStringLiteral(c.expression))) {
        dejar()
        continue
      }
      let v = textoDeJsx(fuente.slice(n.pos, n.end)).replace(/&[a-z]+;/g, (e) => ENTIDADES[e] ?? e)
      if (/&[a-z#0-9]+;/.test(v)) {
        dejar()
        continue
      }
      const antes = v.startsWith(' ') ? "{' '}" : ''
      const despues = v.endsWith(' ') ? "{' '}" : ''
      v = v.trim()
      const crudo = fuente.slice(n.pos, n.end)
      const sangria = /^\s*\n\s*/.exec(crudo)?.[0] ?? ''
      const cola = /\n\s*$/.exec(crudo)?.[0] ?? ''
      cambios.push([n.pos, n.end, `${sangria}${antes}{${fn}('${claveDe(area, v)}')}${despues}${cola}`])
    } else if (ts.isTemplateExpression(n)) {
      let valor = n.head.text
      const huecos = []
      let lio = false
      for (const s of n.templateSpans) {
        let nombre = nombreDeHueco(s.expression)
        const codigo = s.expression.getText()
        if (/[`'"?]/.test(codigo)) lio = true
        for (let i = 2; huecos.some((x) => x[0] === nombre && x[1] !== codigo); i++) nombre = nombreDeHueco(s.expression) + i
        huecos.push([nombre, codigo])
        valor += `{${nombre}}` + s.literal.text
      }
      if (lio) {
        dejar()
        continue
      }
      const datos = [...new Map(huecos)].map(([k, c]) => (k === c ? k : `${k}: ${c}`)).join(', ')
      const llamada = `${fn}('${claveDe(area, valor)}', { ${datos} })`
      cambios.push([n.getStart(), n.getEnd(), ts.isJsxAttribute(n.parent) ? `{${llamada}}` : llamada])
    } else {
      const llamada = `${fn}('${claveDe(area, n.text)}')`
      cambios.push([n.getStart(), n.getEnd(), ts.isJsxAttribute(n.parent) ? `{${llamada}}` : llamada])
    }
    usaT = true
  }
  if (!usaT) continue
  let sale = fuente
  for (const [a, b, nuevo] of cambios.sort((x, y) => y[0] - x[0])) sale = sale.slice(0, a) + nuevo + sale.slice(b)
  if (!/shared\/textos\/index\.js/.test(sale)) {
    let ruta = path.posix.relative(path.posix.dirname(f), 'shared/textos/index.js')
    const linea = `import { ${fn === 't' ? 't' : 't as tx'} } from '${ruta}'\n`
    const primero = sale.search(/^import /m)
    sale = primero < 0 ? linea + sale : sale.slice(0, primero) + linea + sale.slice(primero)
  }
  fs.writeFileSync(f, sale)
}

const orden = Object.keys(textos).sort()
fs.writeFileSync(
  ES,
  `// (V130a) EL ESPAÑOL: el original de todos los textos. Un texto por línea, con su nombre por zona. {huecos} para los datos; { one, other } para los plurales (con {n}).\nexport default {\n${orden.map((k) => `  '${k}': ${JSON.stringify(textos[k])},`).join('\n')}\n}\n`,
)
console.log(`${orden.length} textos en ${ES}. A mano (${aMano.length}):\n${aMano.join('\n')}`)

// Cada texto, a su apartado.
console.log((await import('./repartir.mjs')).repartir(textos))
