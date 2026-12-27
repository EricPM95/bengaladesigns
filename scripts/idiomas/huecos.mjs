/** (V130a) Cada llamada t('clave', {datos}) del código: la clave existe y los huecos del texto son justo los datos que se le pasan. */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { apartadosDe, rutaDelApartado } from './repartir.mjs'
import es from '../../shared/textos/idiomas/es.js'

const huecos = (v) => new Set([...(typeof v === 'string' ? v : `${v.one} ${v.other}`).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))
const ficheros = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' ? [] : ficheros(path.join(d, e.name))) : /\.(tsx?|js)$/.test(e.name) && !/\.d\.ts$/.test(e.name) ? [path.join(d, e.name)] : []))

export function fallosDeHuecos() {
  const fallos = []
  for (const f of ['src', 'shared', 'server'].flatMap(ficheros)) {
    const texto = fs.readFileSync(f, 'utf8')
    if (!texto.includes('textos/index.js')) continue
    const sf = ts.createSourceFile(f, texto, ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const ver = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && /^(t|tx)$/.test(n.expression.text) && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0]) && n.arguments[0].text.includes('.')) {
        const clave = n.arguments[0].text
        const datos = n.arguments[1]
        const donde = `${f}:${sf.getLineAndCharacterOfPosition(n.pos).line + 1} ${clave}`
        if (!es[clave]) fallos.push(`${donde}: no existe en es.js`)
        else if (!datos || ts.isObjectLiteralExpression(datos)) {
          const dados = new Set((datos?.properties ?? []).map((p) => p.name?.getText(sf)))
          const faltan = [...huecos(es[clave])].filter((h) => !dados.has(h))
          const sobran = [...dados].filter((h) => !huecos(es[clave]).has(h) && !(typeof es[clave] !== 'string' && h === 'n'))
          if (faltan.length || sobran.length) fallos.push(`${donde}: faltan [${faltan}] sobran [${sobran}]`)
        }
      }
      ts.forEachChild(n, ver)
    }
    ver(sf)
    const clavesEn = f.replace(/\\/g, '/')
    if (!clavesEn.startsWith('shared/textos/')) for (const a of apartadosDe(texto, es)) if (!texto.includes(`import '${rutaDelApartado(clavesEn, a)}'`)) fallos.push(`${f}: falta cargar el apartado ${a} (node scripts/idiomas/repartir.mjs)`)
  }
  return fallos
}

if (process.argv[1]?.endsWith('huecos.mjs')) {
  const f = fallosDeHuecos()
  console.log(f.join('\n'))
  console.log('FALLOS', f.length)
}
