// (V104g) Lista las actividades de la página de un destino, en el orden en que salen.   node scripts/destino/_v104g_actividades.mjs roma
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { paginaDelDestino } from '../../server/paginaDestino.js'
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const destino = process.argv[2] ?? 'roma'
const datos = JSON.parse(fs.readFileSync(path.join(raiz, 'data/pipeline_v2', `${destino}.json`), 'utf8'))
const p = paginaDelDestino({ raiz, destination: destino, datosDestino: datos })
console.log(p.actividades.map((a, i) => `${i + 1}. [${a.id}] ${a.nombre} · ${a.opiniones ?? '-'} op.`).join('\n'))
