// V111i: saca de la pieza de Design «Pase como libro.dc.html» (design_pase.zip, descomprimido FUERA del repo) los DIBUJOS y los TEXTOS del libro del pase y los deja en
// src/components/pase/libro/paginasDelLibro.ts. Los dibujos (html con estilos en línea y svg) y los textos salen tal cual; la forma del libro (portada con precios, barra de abajo, puntos, flechas) está en
// src/components/pase/libro/LibroDelPase.tsx. Donde Design dice «Roma», fechas o ejemplos del destino, `ejemplosDelDestino.ts` los cambia al pintar.
//   node scripts/destino/generarPaseLibro.mjs "<carpeta con 'Pase como libro.dc.html' y img/>"
import fs from 'node:fs'
import path from 'node:path'

const carpeta = process.argv[2]
if (!carpeta) throw new Error('Falta la carpeta de design_pase descomprimida')
const html = fs.readFileSync(path.join(carpeta, 'Pase como libro.dc.html'), 'utf8')

// Un lector mínimo de html (los dibujos de Design están bien formados).
const VOID = new Set(['img', 'br', 'input', 'meta', 'link', 'path', 'circle', 'rect', 'line', 'ellipse', 'polygon', 'polyline', 'stop', 'use'])
function parse(src) {
  const root = { tag: 'root', attrs: '', children: [], parent: null }
  let cur = root
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>|([^<]+)/g
  let m
  while ((m = re.exec(src))) {
    if (m[1]) {
      let n = cur
      while (n && n.tag !== m[1]) n = n.parent
      if (n && n.parent) cur = n.parent
    } else if (m[2]) {
      const node = { tag: m[2], attrs: m[3], children: [], parent: cur, raw: m[0] }
      cur.children.push(node)
      if (!m[4] && !VOID.has(m[2])) cur = node
    } else if (m[5] !== undefined) cur.children.push({ tag: '#t', text: m[5], parent: cur })
  }
  return root
}
const ser = (n) => (n.tag === '#t' ? n.text : n.tag === 'root' ? n.children.map(ser).join('') : VOID.has(n.tag) || (n.children.length === 0 && /\/>$/.test(n.raw)) ? n.raw : `${n.raw}${n.children.map(ser).join('')}</${n.tag}>`)
const texto = (n) => (n.tag === '#t' ? n.text : n.children.map(texto).join(''))
const hijos = (n) => n.children.filter((c) => c.tag !== '#t')
const find = (n, pred, out = []) => {
  if (pred(n)) out.push(n)
  for (const c of n.children || []) find(c, pred, out)
  return out
}
const limpia = (t) => t.replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()
const IMG = (s) => s.replace(/url\('img\/([a-z0-9-]+\.jpg)'\)/g, "url('/pase/libro/$1')")

const root = parse(html.slice(html.indexOf('<x-dc>')))
const moviles = find(root, (n) => n.tag === 'div' && /width:375px;height:812px/.test(n.attrs))
if (moviles.length !== 13) throw new Error(`Esperaba 13 móviles (2 portadas y 11 páginas) y hay ${moviles.length}: Design ha cambiado, revisa el generador`)
const cuerpo = (m) => hijos(hijos(m)[1]) // [0] la barra de arriba (puntos y X), el resto, lo de la página

// La portada B1 (con día de prueba) tiene la tarjeta, la caja del día de prueba, los precios y «Lo que incluye»; la A, sin la caja.
const b1 = cuerpo(moviles[1])
const tarjeta = b1[1]
const monumento = hijos(tarjeta).find((c) => /right:-30px;bottom:-34px/.test(c.attrs))
if (!monumento) throw new Error('No encuentro el dibujo del Coliseo de la portada')
const tarjetaHtml = ser(tarjeta).replace(ser(monumento), '{{MONUMENTO}}')
const incluye = b1[4]
const rejilla = find(incluye, (n) => n.tag === 'div' && /grid-template-columns:repeat\(4/.test(n.attrs))[0]
const iconos = hijos(rejilla).map((c) => ({ icono: ser(find(c, (n) => n.tag === 'svg')[0]), texto: limpia(texto(hijos(c)[1])) }))
if (iconos.length !== 8) throw new Error(`Esperaba 8 iconos en «Lo que incluye» y hay ${iconos.length}`)

const paginas = []
for (let i = 2; i < 13; i++) {
  const c = cuerpo(moviles[i])
  const dibujo = c[1]
  const cab = hijos(c[2])
  const kicker = cab.length === 2 ? limpia(texto(cab[0])) : null
  const titulo = limpia(texto(cab[cab.length - 1]))
  const resto = c[3]
  const filas = hijos(resto)
  let puntos = []
  let nota = null
  if (filas.length > 0 && filas.every((f) => f.tag === 'div' && hijos(f).length === 2 && find(f, (n) => n.tag === 'svg').length === 1)) {
    puntos = filas.map((f) => {
      const t = hijos(hijos(f)[1])
      return { icono: ser(find(f, (n) => n.tag === 'svg')[0]), titulo: limpia(texto(t[0])), linea: limpia(texto(t[1])) }
    })
  } else nota = limpia(texto(resto))
  paginas.push({ n: i - 1, kicker, titulo, dibujo: IMG(ser(dibujo)), puntos, nota })
}

const salida = `// GENERADO por scripts/destino/generarPaseLibro.mjs desde «Pase como libro.dc.html» (Design, aprobado por Eric el 21-dic) — no editar a mano.
// Los dibujos y los textos son los de Design, tal cual (donde dice «Roma», las fechas y los ejemplos del destino, \`ejemplosDelDestino.ts\` los cambia al pintar).
export interface PuntoDelLibro { icono: string; titulo: string; linea: string }
export interface PaginaDelLibro { n: number; kicker: string | null; titulo: string; dibujo: string; puntos: PuntoDelLibro[]; nota: string | null }
/** La tarjeta azul noche de la portada; \`{{MONUMENTO}}\` es donde va el dibujo del destino. */
export const TARJETA_DE_LA_PORTADA = ${JSON.stringify(tarjetaHtml)}
/** El dibujo de Roma de la tarjeta (el Coliseo). */
export const MONUMENTO_DE_ROMA = ${JSON.stringify(ser(monumento))}
/** «Lo que incluye»: los 8 iconos de la portada (cada uno lleva a su página). */
export const ICONOS_QUE_INCLUYE: { icono: string; texto: string }[] = ${JSON.stringify(iconos, null, 1)}
/** Las 11 páginas del libro (la portada es la 0). */
export const PAGINAS_DEL_LIBRO: PaginaDelLibro[] = ${JSON.stringify(paginas, null, 1)}
`
// (V112b, Eric) Dos textos que tienen que ser verdad en la app (el dibujo de Design dice otra cosa): la lluvia de HOY (página 4) y «Atracciones» de «Cerca de ti» (no existe en HOY). Se aplican siempre que se regenera.
const retocada = salida
  .replace('"linea": "Sitios cerca que sí van bien con ese tiempo."', '"linea": "Si llueve, te propone un plan para el día."')
  // (V113c §4, Eric) La misma frase también en el dibujo de esa página (antes: «TE PROPONEMOS · BAJO TECHO»).
  .replace("font:700 10px 'Geist Mono',monospace;letter-spacing:.16em;color:#8E6820\\\">TE PROPONEMOS · BAJO TECHO</span>", "font:700 11px 'Geist',system-ui,sans-serif;color:#8E6820\\\">Si llueve, te propone un plan para el día.</span>")
  .replace(/,\r?\n   \{\r?\n    "icono": "[^\r\n]*",\r?\n    "titulo": "Atracciones",\r?\n    "linea": "Lo que tienes al lado para ver\."\r?\n   \}/, '')
// (V114a, Eric) Fuera los dos sitios de ejemplo del dibujo de la lluvia (Museos Vaticanos y Altar de la Patria): todo genérico, ninguno de un destino.
function quitarEjemplosDeLluvia(t) {
  const ini = t.indexOf('\\n      <div style=\\"position:absolute;left:14px;right:14px;top:126px')
  const marca = 'Cambiar</span></div>'
  const a = ini < 0 ? -1 : t.indexOf(marca, ini)
  const b = a < 0 ? -1 : t.indexOf(marca, a + marca.length)
  return b < 0 ? t : t.slice(0, ini) + t.slice(b + marca.length)
}
fs.writeFileSync('src/components/pase/libro/paginasDelLibro.ts', quitarEjemplosDeLluvia(retocada))
fs.mkdirSync('public/pase/libro', { recursive: true })
for (const f of fs.readdirSync(path.join(carpeta, 'img'))) if (f !== 'marmol-fondo.jpg') fs.copyFileSync(path.join(carpeta, 'img', f), path.join('public/pase/libro', f))
console.log('Hecho:', paginas.length, 'páginas,', iconos.length, 'iconos,', salida.length, 'caracteres')
