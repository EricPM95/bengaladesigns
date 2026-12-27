// (V130a) Busca frases escritas directamente en el código (en vez de ir a shared/textos). Uso: node scripts/idiomas/frasesSueltas.mjs [zona]
// Una línea con «sin-traducir» (en ella o justo encima) queda fuera: nombres de marca y cosas que no se traducen.
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { ZONAS, ficherosDeZona } from './zonas.mjs'
const ts = createRequire(import.meta.url)('typescript')

const ATRIBUTOS_DE_TEXTO = new Set(['aria-label', 'title', 'alt', 'placeholder', 'label', 'titulo', 'subtitulo', 'etiqueta', 'linea', 'texto', 'kicker', 'aria-description', 'aria-roledescription'])
const ATRIBUTOS_QUE_NO = /^(className|class|style|key|d|viewBox|fill|stroke|id|type|role|href|src|rel|target|htmlFor|name|inputMode|autoComplete|enterKeyHint|accept|capture|loading|data-.*|stroke.*|preserveAspectRatio|transform|points|gradient.*|stop.*|xmlns.*|tono|datos|z|clave|method)$/
const PROPIEDADES_QUE_NO = /^(font.*|background.*|boxShadow|textShadow|border.*|padding.*|margin.*|transform.*|transition|animation.*|filter|color|width|height|maxWidth|maxHeight|minHeight|inset|top|left|right|bottom|grid.*|gap|mask.*|WebkitMask.*|clipPath|letterSpacing|lineHeight|translate|aspectRatio|objectPosition|d|timeZone|className)$/

const esCodigo = (s) =>
  /(rgba?\(|var\(--|linear-gradient|radial-gradient|calc\(|env\(|cubic-bezier|\d(px|rem|em|vh|vw|dvh|ms|deg)\b|#[0-9a-fA-F]{3,8}\b|^https?:|^\/|^\.{1,2}\/|^data:|^[\w-]+\/[\w.+-]+$|^M[\d\s.,-]|\[data-|^\w+:\/\/|solid |dashed )/.test(s)
// Lista de clases (Tailwind): todo en minúsculas sin tildes y con guiones, dos puntos o corchetes.
const esListaDeClases = (s) => /^[a-z0-9\s\-:[\]()/.%_#!,&>*+=']+$/.test(s) && /[-[\]:]/.test(s)

function pareceFrase(s, enSitioDeTexto) {
  const t = s.trim()
  // Una letra sola, un tiempo de animación («.18s») o el nombre de un componente no son frases.
  if (t.length < 2 || /^\.?\d+(\.\d+)?m?s$/.test(t) || /^([A-Z][a-z]+){2,}$/.test(t)) return false
  if (!/\p{L}{2,}/u.test(t) && !(enSitioDeTexto && /\p{L}/u.test(t))) return false
  if (esCodigo(t) || esListaDeClases(t)) return false
  if (enSitioDeTexto) return !/^[a-z]+([A-Z_-][a-z0-9]*)+$/.test(t) && !/^[a-z0-9_]+$/.test(t)
  if (/[áéíóúñ¿¡«»…]/i.test(t)) return true
  if (/^\p{Lu}\p{Ll}{2,}(\s|$)/u.test(t)) return !/^(Geist|Instrument|Georgia|Enter|Escape|Tab|Arrow\w+|Error|Abort\w*|Content-Type|Bearer)\b/.test(t)
  return /^\p{Ll}+ \p{Ll}+ \p{Ll}+/u.test(t)
}

export function frasesDe(fichero) {
  const fuente = fs.readFileSync(fichero, 'utf8')
  const sf = ts.createSourceFile(fichero, fuente, ts.ScriptTarget.Latest, true, fichero.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const lineas = fuente.split('\n')
  const hallado = []
  const anotar = (nodo, texto) => {
    const l = sf.getLineAndCharacterOfPosition(nodo.getStart()).line
    if (/sin-traducir/.test(lineas[l] ?? '') || /sin-traducir/.test(lineas[l - 1] ?? '')) return
    hallado.push({ linea: l + 1, inicio: nodo.getStart(), fin: nodo.getEnd(), texto, tipo: ts.SyntaxKind[nodo.kind] })
  }
  /** Dónde está la cadena: 'no' (no es texto de pantalla), 'texto' (seguro que se ve) o 'quizas'. */
  const sitio = (n) => {
    let hijo = n
    for (let p = n.parent; p; hijo = p, p = p.parent) {
      if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p) || ts.isExternalModuleReference(p)) return 'no'
      if (ts.isCallExpression(p)) {
        const f = p.expression.getText()
        if (/^(t|tx)$/.test(f) || p.expression.kind === ts.SyntaxKind.ImportKeyword) return 'no'
        if (/^console\.|querySelector|getAttribute|setAttribute|addEventListener|removeEventListener|matchMedia|localStorage|sessionStorage|\.(split|startsWith|endsWith|includes|indexOf|replace|match|test|rpc|from|select|eq|on|getItem|setItem)$|^(new )?Error$|Intl\./.test(f)) return 'no'
      }
      if (ts.isNewExpression(p) && /Error|RegExp|Event/.test(p.expression.getText())) return 'no'
      if (ts.isBinaryExpression(p) && /^(===|!==|==|!=)$/.test(p.operatorToken.getText())) return 'no'
      if (ts.isCaseClause(p) && p.expression === hijo) return 'no'
      if (ts.isPropertyAssignment(p)) {
        if (p.name === hijo) return 'no'
        if (PROPIEDADES_QUE_NO.test(p.name.getText().replace(/['"]/g, ''))) return 'no'
      }
      if (ts.isElementAccessExpression(p) && p.argumentExpression === hijo) return 'no'
      if (ts.isJsxAttribute(p)) {
        const a = p.name.getText()
        if (ATRIBUTOS_DE_TEXTO.has(a)) return 'texto'
        return ATRIBUTOS_QUE_NO.test(a) ? 'no' : 'quizas'
      }
      if (ts.isJsxExpression(p) && (ts.isJsxElement(p.parent) || ts.isJsxFragment(p.parent))) return p.parent.getText().startsWith('<style') ? 'no' : 'texto'
    }
    return 'quizas'
  }
  const visitar = (n) => {
    if (ts.isJsxText(n)) {
      const t = n.text.replace(/\s+/g, ' ').trim()
      if (/\p{L}/u.test(t) && !(ts.isJsxElement(n.parent) && n.parent.openingElement.tagName.getText() === 'style')) anotar(n, t)
    } else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      const d = sitio(n)
      if (d !== 'no' && pareceFrase(n.text, d === 'texto')) anotar(n, n.text)
    } else if (ts.isTemplateExpression(n)) {
      const d = sitio(n)
      const fijo = [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(' · ').trim()
      if (d !== 'no' && /\p{L}{1,}/u.test(fijo) && pareceFrase(fijo.replace(/^[·\s]+/, ''), d === 'texto')) anotar(n, n.getText())
    }
    ts.forEachChild(n, visitar)
  }
  visitar(sf)
  return hallado
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const zona = process.argv[2] ?? 'perfil'
  let total = 0
  for (const f of ficherosDeZona(ZONAS[zona])) {
    const h = frasesDe(f)
    if (!h.length) continue
    total += h.length
    console.log('## ' + f)
    for (const x of h) console.log(`${x.linea}\t${x.texto.replace(/\n/g, ' ')}`)
  }
  console.log('TOTAL', total)
}
