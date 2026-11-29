// (V87) Corre el probador de Reorganizar en node (sin navegador) contra la API en 8787: node scripts/destino/_v87_probar.mjs Lanzarote 17:30 [llegada=14:00] [dias=6] [inicio=2027-03-07] [freeTour=no]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
const [destino = 'Lanzarote', salida = '17:30', llegada = '14:00', dias, inicio, freeTour = 'no'] = process.argv.slice(2)
const salidaJs = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v87probar-')), 'p.mjs')
await build({
  stdin: { contents: "export { probar } from './src/components/panel/reorganizar/motorDelProbador.ts'", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'esm', outfile: salidaJs, logLevel: 'error',
  plugins: [{ name: 'sin-glob', setup(b) { b.onLoad({ filter: /\.(ts|tsx)$/ }, async (a) => { const f = await import('node:fs/promises'); let t = await f.readFile(a.path, 'utf8'); if (!t.includes('import.meta.glob')) return null; t = t.replace(/import\.meta\.glob(<[^>]*>)?\([^)]*\)/g, '({})'); return { contents: t, loader: a.path.endsWith('x') ? 'tsx' : 'ts' } }) } }],
  define: { 'import.meta.env': '{"DEV":false,"MODE":"production"}' },
  banner: { js: `import { createRequire } from 'module'; const require = createRequire(import.meta.url);` },
})
const almacen = new Map()
globalThis.localStorage = { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k), clear: () => almacen.clear() }
globalThis.sessionStorage = globalThis.localStorage
globalThis.window = globalThis
globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {}, cookie: '' }
globalThis.addEventListener = () => {}
globalThis.removeEventListener = () => {}
const f0 = globalThis.fetch
globalThis.fetch = (u, o) => (process.env.DBG && String(u).includes('rebuild-day') && console.log('REBUILD', JSON.parse(o.body).day_number, 'vistos', JSON.parse(o.body).vistos?.length, 'zona', JSON.parse(o.body).zona), f0)(String(u?.url ?? u).startsWith('/') ? `http://localhost:8787${u}` : u, o)
const { probar } = await import(pathToFileURL(salidaJs).href)
const base = destino === 'Roma' ? { inicio: '2027-05-04', dias: 4 } : { inicio: '2027-03-07', dias: 6 }
const caso = { destino, dias: Number(dias ?? base.dias), inicio: inicio ?? base.inicio, llegada: llegada === '-' ? '' : llegada, salida, punto: '', freeTour }
const r = await probar(caso)
console.log('LINEA', r.linea)
const ultimo = r.despues.days[r.despues.days.length - 1]
console.log('ULTIMO', ultimo.id, ultimo.title, 'paradas:', ultimo.stops.map((s) => `${s.time} ${s.name}${s.passThrough ? '(camino)' : ''}`).join(' | '), 'comidas:', (ultimo.meals ?? []).map((m) => m.mealTime + '@' + m.time).join(','))
console.log('COCHE', JSON.stringify(ultimo.coche?.ida ? { ida: [ultimo.coche.ida.minutos, ultimo.coche.ida.km, ultimo.coche.ida.salir], vuelta: ultimo.coche.vuelta && [ultimo.coche.vuelta.minutos, ultimo.coche.vuelta.km, ultimo.coche.vuelta.sale] } : null), 'quitados', JSON.stringify((ultimo.opcionalesQuitados ?? []).map((q) => q.name)))
console.log('ESCRITO', JSON.stringify((ultimo.escritoRows ?? []).map((x) => `${x.hora ?? ''} ${x.tipo} ${x.lugar ?? x.titulo ?? ''}`)))
console.log('VUELTA', JSON.stringify(ultimo.coche?.vuelta), 'activo', ultimo.coche?.activo); console.log('CURATED', r.despues.days.map((d) => d.curatedId + '/' + d.dayType).join(' ')); console.log('ID'); for (const d of r.despues.days) console.log(' ', d.id, d.dayNumber, d.stops.map((s) => s.name).join(' | '), '| sp:', (d.spareStops ?? []).map((s) => s.name).join(','))
process.exit(0)
