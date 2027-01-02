// (V88, punto 3) COMPLETA las coordenadas de los restaurantes de Lanzarote que no las tienen (y las de Tacande, que eran aproximadas), con la búsqueda de Mapbox.
//
// NO regenera nada (a diferencia de lanzaroteRestaurantes.mjs, que borraría lo añadido a mano): solo toca `lat`, `lng` y `coord_fuente` de los restaurantes de
// data/dias/lanzarote/_restaurantes.json que se le piden, y NO escribe nada si el resultado no pasa la comprobación.
//
// LA CLAVE: el script la lee solo, con `process.loadEnvFile('.env.local')` (el mismo archivo que usa el servidor); nunca la imprime ni la escribe en ningún archivo. Si falta, se para.
//
// Uso:
//   node scripts/destino/lanzaroteCoordenadasRestaurantes.mjs buscar            → pregunta a Mapbox y enseña, para cada restaurante, los candidatos y si pasan la comprobación. No escribe nada del proyecto.
//   node scripts/destino/lanzaroteCoordenadasRestaurantes.mjs aplicar           → escribe en _restaurantes.json SOLO los que pasan la comprobación (con su fuente).
//
// La comprobación («que caiga en su calle»), hecha a mano mirando lo que devuelve Mapbox: cada restaurante lleva en ACEPTADOS el nombre y la dirección que tiene que traer el candidato de Mapbox (su calle) y la distancia
// máxima al centro de su pueblo. Si Mapbox ya no lo devuelve así, NO se escribe nada. Los que no están en ACEPTADOS se APUNTAN como «sin coordenada» (nada inventado).
import { mapboxBloqueado } from '../../shared/dev/sinMapboxReal.js' // (V136a) Mapbox solo con PERMITIR_MAPBOX_REAL=1, a mano
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const RUTA = join(ROOT, 'data/dias/lanzarote/_restaurantes.json')
const MODO = process.argv[2] === 'aplicar' ? 'aplicar' : 'buscar'

if (existsSync(join(ROOT, '.env.local'))) process.loadEnvFile(join(ROOT, '.env.local'))
const TOKEN = process.env.VITE_MAPBOX_TOKEN
if (!TOKEN) {
  console.error('Falta la clave de Mapbox (VITE_MAPBOX_TOKEN en .env.local). Me paro.')
  process.exit(2)
}

const ISLA = [-13.9, 28.8, -13.35, 29.27] // oeste, sur, este, norte
const PUEBLOS = {
  playa_blanca: { lat: 28.8606, lng: -13.8305, nombre: 'Playa Blanca' },
  rubicon: { lat: 28.8578, lng: -13.8140, nombre: 'Marina Rubicón, Playa Blanca' },
  haria: { lat: 29.1396, lng: -13.5025, nombre: 'Haría' },
  graciosa: { lat: 29.2308, lng: -13.5033, nombre: 'Caleta de Sebo, La Graciosa' },
  orzola: { lat: 29.2201, lng: -13.4425, nombre: 'Orzola' },
  charco: { lat: 28.9622, lng: -13.5463, nombre: 'Arrecife' },
  arrecife: { lat: 28.9560, lng: -13.5440, nombre: 'Arrecife' },
  costa_teguise: { lat: 28.9990, lng: -13.4900, nombre: 'Costa Teguise' },
  yaiza: { lat: 28.9537, lng: -13.7678, nombre: 'Yaiza' },
  teguise: { lat: 29.0605, lng: -13.5640, nombre: 'Teguise' },
}
// A qué pueblo toca cada restaurante (lo dice su dirección en el documento).
const DONDE = {
  Bogavante: 'playa_blanca',
  'Mar Azul (Casa Luis)': 'playa_blanca',
  'La Puerta Verde': 'haria',
  'La Casa Roja': 'rubicon',
  'Casa Carlos': 'playa_blanca',
  'Girasol (Casa Margucha)': 'graciosa',
  'La Maresía': 'orzola',
  'Malecón Restaurante & Copas': 'charco',
  Lilium: 'arrecife',
  
  'La Bohemia': 'costa_teguise',
  'Lago Verde': 'costa_teguise',
  'Centro Sociocultural La Tegala': 'haria',
  'La Era': 'yaiza',
  'Palacio Ico': 'teguise',
  Tacande: 'haria',
}
// Lo que se busca (nombre tal cual lo da Mapbox, o la calle) por si el nombre del documento lleva paréntesis o «Restaurante».
const BUSCAR = {
  'Mar Azul (Casa Luis)': ['Mar Azul Playa Blanca', 'Casa Luis Playa Blanca'],
  'Girasol (Casa Margucha)': ['Girasol La Graciosa', 'Casa Margucha La Graciosa'],
  'Malecón Restaurante & Copas': ['Malecón Restaurante Arrecife'],
  'La Casa Roja': ['La Casa Roja Marina Rubicón'],
}

const sinTildes = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const palabras = (s) => sinTildes(s).replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['restaurante', 'bar', 'cafe', 'cafeteria', 'los', 'las', 'del', 'the', 'copas'].includes(w))
const metros = (a, b) => {
  const R = 6371000
  const rad = (x) => (x * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
// La calle de la dirección del documento («Av. Marítima, 39», «C/ Fajardo, 24»): sin el prefijo ni el número.
const calleDe = (dir) => {
  const m = /(?:^|[\s(])(?:Av\.?|Avda\.?|Avenida|C\/|Calle|Plaza|Ctra\.?)\s+([^,.0-9]+?)(?:,|\.|\s\d|$)/i.exec(dir ?? '')
  return m ? sinTildes(m[1]).trim() : null
}

async function buscar(q, centro) {
  if (mapboxBloqueado({ ...process.env, NODE_ENV: undefined })) throw new Error('Mapbox bloqueado: pon PERMITIR_MAPBOX_REAL=1')
  const url = `https://api.mapbox.com/search/searchbox/v1/forward?q=${encodeURIComponent(q)}&limit=5&language=es&country=es&types=poi,address,street&bbox=${ISLA.join(',')}&proximity=${centro.lng},${centro.lat}&access_token=${TOKEN}`
  try {
    const r = await fetch(url)
    if (!r.ok) return { error: `HTTP ${r.status}`, items: [] }
    const j = await r.json()
    return {
      items: (j.features ?? []).map((f) => ({
        nombre: f.properties?.name ?? '',
        direccion: f.properties?.full_address ?? f.properties?.address ?? '',
        categoria: f.properties?.poi_category?.[0] ?? f.properties?.feature_type ?? '',
        lat: f.geometry?.coordinates?.[1],
        lng: f.geometry?.coordinates?.[0],
      })),
    }
  } catch (e) {
    return { error: String(e.message ?? e).replaceAll(TOKEN, '***'), items: [] }
  }
}


// Lo comprobado a mano (V88). `nombre`/`dir`: lo que tiene que traer el candidato de Mapbox (sin tildes ni mayúsculas); `max_m`: lo más lejos que puede estar del centro de su pueblo; `punto`: 'local' (el local en Mapbox) o 'direccion' (el punto de su dirección en la calle, no el local exacto).
const ACEPTADOS = {
  Tacande: { q: 'Tacande Haría', nombre: 'tacande restaurant', dir: 'plaza del castillo', max_m: 1200, punto: 'local' },
  'La Puerta Verde': { q: 'La Puerta Verde Haría', nombre: 'la puerta verde', dir: 'fajardo', max_m: 1500, punto: 'local' },
  'La Maresía': { q: 'La Maresía Orzola', nombre: 'la maresia', dir: 'quemadita', max_m: 1500, punto: 'local' },
  'Malecón Restaurante & Copas': { q: 'Malecón Restaurante Arrecife', nombre: 'malecon', dir: 'cesar manrique', max_m: 500, punto: 'local' },
  'La Casa Roja': { q: 'La Casa Roja Marina Rubicón', nombre: 'la casa roja', dir: 'marina rubicon', max_m: 1000, punto: 'local' },
  'Casa Carlos': { q: 'Casa Carlos Playa Blanca', nombre: 'casa carlos', dir: 'marina rubicon', max_m: 1600, punto: 'local' },
  Bogavante: { q: 'Avenida Marítima 39, Playa Blanca', nombre: 'avenida maritima 39', dir: 'yaiza', max_m: 600, punto: 'direccion', tipo: 'address' },
  'Mar Azul (Casa Luis)': { q: 'Avenida Marítima 42, Playa Blanca', nombre: 'avenida maritima 42', dir: 'yaiza', max_m: 600, punto: 'direccion', tipo: 'address' },
  'Centro Sociocultural La Tegala': { q: 'Centro Cultural La Tegala Haría', nombre: 'centro cultural la tegala', dir: 'leon y castillo', max_m: 1200, punto: 'local' },
  'Palacio Ico': { q: 'Restaurante Palacio Ico Teguise', nombre: 'palacio ico', dir: 'rayo', max_m: 600, punto: 'local' },
  'La Bohemia': { q: 'La Bohemia Costa Teguise', nombre: 'la bohemia', dir: '', max_m: 400, punto: 'local' },
}

const datos = JSON.parse(readFileSync(RUTA, 'utf8'))
const pendientes = []
const recorre = (o, ruta) => {
  if (Array.isArray(o)) return o.forEach((x) => recorre(x, ruta))
  if (!o || typeof o !== 'object') return
  if (typeof o.nombre === 'string' && (o.cocina || o.horario || o.rol || o.direccion) && DONDE[o.nombre]) {
    if (o.lat == null || o.nombre === 'Tacande') pendientes.push({ o, ruta })
  }
  for (const k of Object.keys(o)) recorre(o[k], `${ruta}/${k}`)
}
recorre(datos, '')

const resultados = new Map()
for (const { o } of pendientes) {
  if (resultados.has(o.nombre)) continue
  const centro = PUEBLOS[DONDE[o.nombre]]
  const regla = ACEPTADOS[o.nombre]
  const vistos = []
  let elegido = null
  const consultas = regla ? [regla.q] : (BUSCAR[o.nombre] ?? [`${o.nombre.replace(/s*([^)]*)/g, '')} ${centro.nombre}`])
  for (const q of consultas) {
    const { items, error } = await buscar(q, centro)
    if (error) vistos.push({ q, error })
    for (const c of items) {
      if (!Number.isFinite(c.lat)) continue
      const dist = Math.round(metros(centro, c))
      const enLaIsla = c.lng >= ISLA[0] && c.lng <= ISLA[2] && c.lat >= ISLA[1] && c.lat <= ISLA[3]
      const pasa = Boolean(regla) && enLaIsla && dist <= regla.max_m && sinTildes(c.nombre).includes(regla.nombre) && sinTildes(`${c.direccion} ${c.nombre}`).includes(regla.dir) && (!regla.tipo || c.categoria === regla.tipo)
      vistos.push({ q, nombre: c.nombre, direccion: c.direccion, categoria: c.categoria, lat: c.lat, lng: c.lng, dist_m: dist, pasa })
      if (pasa && !elegido) elegido = { ...c, dist, porDireccion: regla.punto === 'direccion' }
    }
  }
  resultados.set(o.nombre, { elegido, vistos, pueblo: centro.nombre, comprobado: Boolean(regla) })
}

let ok = 0
for (const [nombre, r] of resultados) {
  console.log(`
${r.elegido ? '✔' : '✗'} ${nombre}   (pueblo: ${r.pueblo}${r.comprobado ? '' : '; sin comprobar a mano: no se aplica'})`)
  for (const v of r.vistos.slice(0, 6)) console.log(`    ${v.pasa ? '→' : ' '} «${v.nombre ?? v.q}» ${v.direccion ?? v.error ?? ''} [${v.categoria ?? ''}] ${v.lat ?? ''},${v.lng ?? ''} a ${v.dist_m ?? '?'} m del centro`)
  if (r.elegido) ok++
}
console.log(`
${ok} de ${resultados.size} restaurantes con coordenada comprobada; sin ella (se apuntan, nada inventado): ${[...resultados].filter(([, r]) => !r.elegido).map(([n]) => n).join(', ') || 'ninguno'}`)

if (MODO === 'aplicar') {
  const hoy = new Date().toISOString().slice(0, 10)
  let escritos = 0
  for (const { o } of pendientes) {
    const r = resultados.get(o.nombre)
    if (!r?.elegido) continue
    const c = r.elegido
    o.lat = Number(c.lat.toFixed(6))
    o.lng = Number(c.lng.toFixed(6))
    o.coord_fuente = `Mapbox Search Box (${hoy}): «${c.nombre}», ${c.direccion || 'sin dirección'}; a ${c.dist} m del centro de ${r.pueblo}${c.porDireccion ? '; es el punto de su dirección en la calle (no el local exacto)' : '; cae en la calle de su dirección'}. Comprobada a mano.`
    escritos++
  }
  writeFileSync(RUTA, `${JSON.stringify(datos, null, 1)}
`)
  console.log(`Escritas ${escritos} entradas en ${RUTA}.`)
}
