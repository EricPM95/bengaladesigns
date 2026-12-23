// (V116a §5) Dibuja UNA VEZ las letras de la tarjeta de invitación (con las fuentes de la app) y las guarda en `server/invitacion/letras.js`: el servidor no tiene fuentes.
// Uso: node scripts/destino/generarLetrasDeInvitacion.mjs   (abre un Chrome sin ventana y lo cierra).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '../..').replace(/%20/g, ' ')
const fuente = (f) => `data:font/woff2;base64,${fs.readFileSync(path.join(raiz, 'src/assets/fonts', f)).toString('base64')}`
const BASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789ÁÉÍÓÚÜÑÀÈÌÒÙÇÂÊÎÔáéíóúüñàèìòùçâêîô .,:;·-–—\'’()&/'
const ESTILOS = {
  nombre: { familia: 'NS', tam: 160, peso: 400, color: '#FFFFFF', archivo: 'instrument-serif-latin-400-normal.woff2', letras: BASE },
  fechas: { familia: 'GE', tam: 27, peso: 700, color: '#3D2A0C', archivo: 'geist-latin-wght-normal.woff2', letras: BASE },
  marca: { familia: 'IT', tam: 34, peso: 400, color: '#9A7228', archivo: 'italiana-latin-400-normal.woff2', letras: 'JUTRIP' },
}
const pagina = `<!doctype html><meta charset=utf-8><style>${Object.values(ESTILOS).map((e) => `@font-face{font-family:${e.familia};src:url(${fuente(e.archivo)});font-weight:100 900}`).join('')}</style><script>
window.dibujar = async (estilos) => {
  const salida = {}
  for (const [clave, e] of Object.entries(estilos)) {
    const font = e.peso + ' ' + e.tam + 'px ' + e.familia
    await document.fonts.load(font, e.letras)
    const medir = document.createElement('canvas').getContext('2d'); medir.font = font
    const M = medir.measureText('ÁJgqy|')
    const arriba = Math.ceil(e.tam * 1.05), alto = arriba + Math.ceil(e.tam * 0.35)
    const letras = {}
    for (const ch of e.letras) {
      const a = medir.measureText(ch).width
      const c = document.createElement('canvas'); const margen = Math.ceil(e.tam * 0.15)
      c.width = Math.ceil(a) + margen * 2; c.height = alto
      const x = c.getContext('2d'); x.font = font; x.fillStyle = e.color; x.fillText(ch, margen, arriba)
      letras[ch] = { a: Math.round(a * 100) / 100, png: ch === ' ' ? '' : c.toDataURL('image/png').split(',')[1] }
    }
    salida[clave] = { tam: e.tam, alto, base: arriba, margen: Math.ceil(e.tam * 0.15), letras }
  }
  return salida
}
</script>`
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'letras-'))
fs.writeFileSync(path.join(temp, 'p.html'), pagina)
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((f) => fs.existsSync(f))
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${temp}`, '--no-first-run', '--allow-file-access-from-files', `file:///${temp.replace(/\\/g, '/')}/p.html`], { stdio: 'ignore' })
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let puerto
  for (let i = 0; i < 100 && !puerto; i += 1) {
    await esperar(200)
    try { puerto = fs.readFileSync(path.join(temp, 'DevToolsActivePort'), 'utf8').split('\n')[0] } catch { /* aún no */ }
  }
  let pag
  for (let i = 0; i < 50 && !pag; i += 1) {
    await esperar(200)
    pag = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((t) => t.type === 'page' && t.url.startsWith('file'))
  }
  const ws = new WebSocket(pag.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  const pedir = (expr) => new Promise((ok, mal) => {
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) d.result?.exceptionDetails ? mal(new Error(JSON.stringify(d.result.exceptionDetails))) : ok(d.result.result.value) }
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }))
  })
  await esperar(500)
  const datos = await pedir(`window.dibujar(${JSON.stringify(ESTILOS)})`)
  fs.writeFileSync(path.join(raiz, 'server/invitacion/letras.js'), `// GENERADO por scripts/destino/generarLetrasDeInvitacion.mjs: no se edita a mano.\nexport const LETRAS = ${JSON.stringify(datos)}\n`)
  ws.close()
  console.log('letras.js', Math.round(fs.statSync(path.join(raiz, 'server/invitacion/letras.js')).size / 1024), 'KB')
} finally {
  chrome.kill()
  await esperar(1000)
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
