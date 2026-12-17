// (V106) Captura de un dibujo de Design de docs/diseno/v106 (como capturaDesign.mjs, otra carpeta).
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { abrirApp } from './_enLaApp.mjs'
const RAIZ = path.resolve('docs/diseno/v106')
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json' }
const [pieza, salida, ancho = '1400', alto = '2600'] = process.argv.slice(2)
const servidor = http.createServer((req, res) => {
  const ruta = path.join(RAIZ, decodeURIComponent((req.url ?? '/').split('?')[0]))
  if (!ruta.startsWith(RAIZ) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(ruta)] ?? 'application/octet-stream' })
  fs.createReadStream(ruta).pipe(res)
})
await new Promise((r) => servidor.listen(0, '127.0.0.1', r))
const puerto = servidor.address().port
try {
  const a = await abrirApp(`http://127.0.0.1:${puerto}`, { ancho: Number(ancho), alto: Number(alto), ruta: `/${encodeURIComponent(pieza)}`, sinEsperarRoot: true, baseFija: true, esperaFija: 6 })
  await a.esp(1500)
  await a.captura(salida)
  a.cerrar()
} finally { servidor.close() }
process.exit(0)
