/**
 * (V130a) Reparte el español en un archivo por apartado (`shared/textos/idiomas/es/<apartado>.js`) y pone en cada fichero de código los apartados que usa,
 * para que cada texto viaje con la pantalla que lo enseña y no engorde el arranque. Se puede repetir las veces que haga falta:
 *   node scripts/idiomas/repartir.mjs
 * `idiomas/es.js` junta los apartados: lo usan el comparador y las pruebas, la app no.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import ts from 'typescript'

const DIR = 'shared/textos/idiomas'
/** «perfil.mis_pases.cerrar» → «perfil.mis_pases» · «comun.noches» → «comun». */
export const apartadoDe = (clave) => clave.split('.').slice(0, clave.startsWith('perfil.') ? 2 : 1).join('.')

const ficheros = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' || d.endsWith('textos') ? [] : ficheros(path.posix.join(d, e.name))) : /\.(tsx?|js)$/.test(e.name) && !e.name.endsWith('.d.ts') ? [path.posix.join(d, e.name)] : []))
export const codigo = () => ['src', 'shared', 'server'].flatMap(ficheros)

/** Los apartados que pide un fichero: el de cada clave escrita entre comillas (t('a.b') o una tabla de claves). */
export function apartadosDe(fuente, textos) {
  const sf = ts.createSourceFile('x.tsx', fuente, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const usa = new Set()
  const ver = (n) => {
    if (ts.isStringLiteralLike(n) && !ts.isImportDeclaration(n.parent) && n.text in textos) usa.add(apartadoDe(n.text))
    ts.forEachChild(n, ver)
  }
  ver(sf)
  return [...usa].sort()
}

export const rutaDelApartado = (fichero, a) => {
  const r = path.posix.relative(path.posix.dirname(fichero), `${DIR}/es/${a}.js`)
  return r.startsWith('.') ? r : `./${r}`
}
const LINEA = /^import '[^'\n]*textos\/idiomas\/es\/[^'\n]+\.js'\r?\n/gm

export function repartir(textos) {
  const porApartado = new Map()
  for (const k of Object.keys(textos).sort()) porApartado.set(apartadoDe(k), [...(porApartado.get(apartadoDe(k)) ?? []), k])
  fs.rmSync(`${DIR}/es`, { recursive: true, force: true })
  fs.mkdirSync(`${DIR}/es`, { recursive: true })
  for (const [a, claves] of porApartado) fs.writeFileSync(`${DIR}/es/${a}.js`, `import { registrar } from '../../index.js'\n\nexport default registrar('es', {\n${claves.map((k) => `  '${k}': ${JSON.stringify(textos[k])},`).join('\n')}\n})\n`)
  const nombres = [...porApartado.keys()]
  fs.writeFileSync(`${DIR}/es.js`, `// (V130a) EL ESPAÑOL, entero: el original de todos los textos. Cada texto está en su apartado (\`es/<apartado>.js\`); esto los junta para el comparador y las pruebas.\n// Lo escribe \`scripts/idiomas/repartir.mjs\`: para añadir un texto, ponlo en su apartado y repite ese guion.\n${nombres.map((a, i) => `import a${i} from './es/${a}.js'`).join('\n')}\n\nexport default { ${nombres.map((_, i) => `...a${i}`).join(', ')} }\n`)
  let tocados = 0
  for (const f of codigo()) {
    const antes = fs.readFileSync(f, 'utf8')
    if (!antes.includes('textos/index.js')) continue
    const nl = antes.includes('\r\n') ? '\r\n' : '\n'
    const limpio = antes.replace(LINEA, '')
    const lineas = apartadosDe(limpio, textos).map((a) => `import '${rutaDelApartado(f, a)}'${nl}`).join('')
    // Delante del primer import: se registran antes de que nada de este fichero pida un texto.
    const i = limpio.search(/^import /m)
    const sale = limpio.slice(0, i) + lineas + limpio.slice(i)
    if (sale !== antes) { fs.writeFileSync(f, sale); tocados++ }
  }
  return { apartados: nombres.length, tocados }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const textos = (await import(pathToFileURL(path.resolve(`${DIR}/es.js`)).href)).default
  console.log(repartir({ ...textos }))
}
