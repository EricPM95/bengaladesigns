// (V113y §10) Genera src/data/entradasParaPreguntar.json: la lista de «¿Ya tienes alguna entrada?» de cada destino con sus datos, para que salga al instante al crear el viaje (sin pedirla ni calcularla al abrir).
// Usa la API de desarrollo (puerto 8787, la de la app: /api/destination-excursions, que solo lee los archivos de data/). Cada vez que cambien las entradas de un destino: `node scripts/destino/generarEntradasPreguntar.mjs`.
// Sin consultas a Supabase. `node scripts/destino/generarEntradasPreguntar.mjs comprobar` solo compara y falla si el archivo está viejo.
import fs from 'node:fs'
const ARCHIVO = 'src/data/entradasParaPreguntar.json'
const DESTINOS = ['Roma', 'Lanzarote']
const API = process.env.API_LOCAL ?? 'http://localhost:8787'

/** La misma cuenta que `entradasParaPreguntar` (src/components/trazo/StepEntradas.tsx), con los datos crudos de la API. */
export function lista(data) {
  const entradas = (data.entradas ?? []).map((e) => ({ name: e.name, places: e.places ?? [] }))
  const orden = data.entradas_orden ?? { arriba: [], mas: [] }
  const cubiertos = new Set(entradas.flatMap((g) => g.places))
  const nombres = [...(orden.arriba ?? []), ...(orden.mas ?? []), ...Object.keys(data.entradas_por_sitio ?? {}).filter((s) => !cubiertos.has(s))]
  const vistos = new Set()
  const salida = []
  for (const nombre of nombres) {
    if (/^free tour\b/i.test(nombre) || vistos.has(nombre)) continue
    vistos.add(nombre)
    const grupo = entradas.find((c) => c.name === nombre)
    salida.push({ name: nombre, lugar: grupo?.places[0] ?? nombre })
  }
  return salida
}
const resultado = {}
for (const destino of DESTINOS) {
  const r = await fetch(`${API}/api/destination-excursions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ destination: destino }) })
  const data = await r.json()
  if (!data.found) throw new Error(`sin datos de ${destino}`)
  resultado[destino] = lista(data)
}
const texto = `${JSON.stringify(resultado, null, 1)}\n`
if (process.argv[2] === 'comprobar') {
  const actual = fs.existsSync(ARCHIVO) ? fs.readFileSync(ARCHIVO, 'utf8') : ''
  if (actual.replace(/\r/g, '') !== texto) { console.log(`✗ ${ARCHIVO} está viejo: vuelve a generarlo`); process.exit(1) }
  console.log('entradasParaPreguntar.json al día')
} else {
  fs.writeFileSync(ARCHIVO, texto)
  console.log(`escrito ${ARCHIVO}`, Object.fromEntries(Object.entries(resultado).map(([k, v]) => [k, v.length])))
}
