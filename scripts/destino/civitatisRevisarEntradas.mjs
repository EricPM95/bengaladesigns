// (V124c §2) Qué entradas de cada destino salen sin datos de la web de reservas, y por qué. Solo consulta la API de reservas (nunca Supabase); no escribe nada.
//   node scripts/destino/civitatisRevisarEntradas.mjs
// Las claves las carga dotenv en memoria, como en civitatisEntradasPorSitio.mjs: no se imprimen ni se guardan.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
config({ path: '.env.local' })
const { crearServicioCivitatis } = await import('../../server/civitatis/servicio.js')

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const leer = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), 'utf8'))
const api = crearServicioCivitatis({ activa: true })
for (const destino of fs.readdirSync(path.join(RAIZ, 'data/civitatis')).filter((f) => !['ajustes.json'].includes(f) && !f.includes('resolver')).map((f) => f.replace('.json', ''))) {
  const mapa = leer(`data/civitatis/${destino}.json`).entradas ?? {}
  const nuestras = leer(`data/dias/${destino}/_entradas.json`).lugares ?? {}
  const estado = new Map()
  for (const id of [...new Set(Object.entries(mapa).filter(([k]) => !k.startsWith('_')).flatMap(([, v]) => v))]) {
    const r = await api.actividad(id)
    estado.set(id, r.ok ? { foto: Boolean(r.datos.fotos.principal), nota: r.datos.valoracion != null } : { motivo: r.motivo })
  }
  console.log(`\n== ${destino} ==`)
  for (const sitio of [...new Set([...Object.keys(nuestras), ...Object.keys(mapa).filter((k) => !k.startsWith('_'))])]) {
    const ids = mapa[sitio] ?? []
    const malos = ids.filter((id) => estado.get(id)?.motivo).map((id) => `${id}:${estado.get(id).motivo}`)
    const buenos = ids.length - malos.length
    if (ids.length === 0) console.log(`SIN ACTIVIDAD  | ${sitio}`)
    else if (buenos === 0) console.log(`FALLAN TODAS   | ${sitio} | ${malos.join(', ')}`)
    else if (malos.length) console.log(`fallan algunas | ${sitio} | ${malos.join(', ')}`)
  }
}
