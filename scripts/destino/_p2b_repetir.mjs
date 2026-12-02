// Repite una lista de pruebas de una en una y apunta cada resultado en docs/dias/_p2b_repeticion.json
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
const lista = process.argv.slice(2)
const out = process.env.SALIDA_REP || 'docs/dias/_p2b_repeticion.json'
let r = {}
try { r = JSON.parse(fs.readFileSync(out, 'utf8')) } catch {}
for (const n of lista) {
  const t0 = Date.now()
  const p = spawnSync('node', ['scripts/destino/_conCola.mjs', 'node', `scripts/destino/${n}`], {
    env: { ...process.env, APP_URL: 'http://localhost:5173', API_URL: 'http://localhost:8787' },
    encoding: 'utf8', timeout: Number(process.env.TIEMPO_REP || 900000), maxBuffer: 64 * 1024 * 1024 })
  const s = (p.stdout || '') + (p.stderr || '')
  const fallos = [...s.matchAll(/(\d+) fallos?/g)].map(m => m[1])
  const mal = s.split('\n').filter(l => /✗/.test(l)).slice(0, 6)
  r[n] = { codigo: p.status, fallos: fallos.slice(-1)[0] ?? null, seg: Math.round((Date.now() - t0) / 1000), mal, cola: s.slice(-300) }
  fs.writeFileSync(out, JSON.stringify(r, null, 1))
  console.log(n, p.status, r[n].fallos, r[n].seg + 's')
}
