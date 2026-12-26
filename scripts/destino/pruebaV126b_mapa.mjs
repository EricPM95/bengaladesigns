// (V126b §4) La dirección se pone sola en el mapa. Sin navegador y sin red: `fetch` está simulado.
import fs from 'node:fs'
import { build } from 'esbuild'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}

const r = await build({ entryPoints: ['src/lib/ponerEnElMapa.ts'], bundle: true, format: 'esm', write: false, platform: 'neutral', logLevel: 'silent' })
const { elegirPunto, consultasDe, puntoDeLaDireccion } = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`)

const ROMA = [{ lat: 41.9028, lng: 12.4964 }]
const LANZA = [{ lat: 29.0, lng: -13.62 }]
const f = (lat, lng, properties) => ({ geometry: { coordinates: [lng, lat] }, properties })
const nazionale22 = f(41.901, 12.494, { type: 'house', street: 'Via Nazionale', housenumber: '22', city: 'Roma' })
const nazionaleCalle = f(41.9, 12.49, { type: 'street', osm_key: 'highway', name: 'Via Nazionale', city: 'Roma' })
const otra = f(41.89, 12.48, { type: 'house', street: 'Via Cavour', housenumber: '22', city: 'Roma' })
const DIR = 'Via Nazionale 22, 00184 Roma, Italia'

console.log('A. Qué resultado vale')
debe(elegirPunto(DIR, 'Roma', [otra, nazionaleCalle, nazionale22], ROMA)?.lat === 41.901, 'gana el portal exacto')
debe(elegirPunto(DIR, 'Roma', [otra, nazionaleCalle], ROMA)?.lat === 41.9, 'sin el portal, la calle')
debe(elegirPunto(DIR, 'Roma', [otra], ROMA) === null, 'otra calle no vale')
debe(elegirPunto(DIR, 'Roma', [f(45.46, 9.19, { type: 'house', street: 'Via Nazionale', housenumber: '22' })], ROMA) === null, 'la misma calle en Milán queda lejos')
debe(elegirPunto(DIR, 'Roma', [f(41.9, 12.49, { type: 'city', name: 'Roma' })], ROMA) === null, 'la ciudad no es una dirección')
debe(elegirPunto('Calle Las Adelfas, 4, 35508 Costa Teguise', 'Lanzarote', [f(29.0, -13.5, { type: 'street', name: 'Calle las Adelfas', osm_key: 'highway' })], LANZA)?.lat === 29.0, 'Lanzarote: la calle')
debe(elegirPunto('Aeropuerto de Lanzarote', 'Lanzarote', [f(28.95, -13.6, { type: 'house', name: 'Aeropuerto César Manrique-Lanzarote' })], LANZA)?.lat === 28.95, 'coche: el aeropuerto por su nombre')
debe(elegirPunto(DIR, 'Roma', [nazionale22], []) === null, 'sin saber dónde es el destino, nada')

console.log('B. Qué se pregunta')
debe(JSON.stringify(consultasDe(DIR, 'Roma')) === JSON.stringify(['via nazionale 22, 00184 roma, italia', 'via nazionale 22 roma']), `entera y, de repuesto, calle y número (${consultasDe(DIR, 'Roma').join(' | ')})`)
debe(consultasDe('Via Nazionale, 22, Roma', 'Roma')[1] === 'via nazionale 22 roma', 'número separado por coma')

console.log('C. Cuántas peticiones')
let pedidas = []
let responder = () => [nazionale22]
globalThis.fetch = async (url) => {
  pedidas.push(String(url))
  const feats = responder(String(url))
  if (feats === null) throw new Error('sin conexión')
  return { ok: true, json: async () => ({ features: feats }) }
}
const p1 = await puntoDeLaDireccion(DIR, 'Roma', ROMA)
debe(p1?.lat === 41.901 && pedidas.length === 1, `una petición (${pedidas.length})`)
debe(pedidas[0].startsWith('https://photon.komoot.io/api/?') && pedidas[0].includes('bbox='), 'a Photon y solo cerca del destino')
await puntoDeLaDireccion(`  ${DIR} `, 'Roma', ROMA)
debe(pedidas.length === 1, 'la misma dirección no se vuelve a pedir')
pedidas = []
responder = () => []
debe((await puntoDeLaDireccion('Via Inventada 3, 00100 Roma', 'Roma', ROMA)) === null && pedidas.length === 2, `no encontrada: 2 peticiones y null (${pedidas.length})`)
pedidas = []
responder = () => null
debe((await puntoDeLaDireccion('Via Nazionale 40', 'Roma', ROMA)) === null, 'sin conexión, null')
responder = () => [nazionale22]
debe((await puntoDeLaDireccion('Via Nazionale 40', 'Roma', ROMA)) !== null, 'y con conexión se vuelve a intentar')

console.log('D. El código')
const lee = (p) => fs.readFileSync(p, 'utf8')
const hotel = lee('src/components/route/alojamiento/HojaTuAlojamiento.tsx')
const coche = lee('src/components/route/reservas/ReservaDelCoche.tsx')
debe(/useChinchetaSola/.test(hotel) && /<LineaDelMapa/.test(hotel) && /setAsentada\(d\.direccion\)/.test(hotel), 'hotel: lo escrito y lo leído se buscan')
debe(/useChinchetaSola/.test(coche) && /puntoRecogida/.test(coche) && /setAsentada\(d\.lugarRecogida\)/.test(coche), 'coche: la recogida también')
debe(!/pagoActivo|usePaseParaLaZona|abrirAvisoPase/.test(lee('src/components/route/reservas/ChinchetaSola.tsx')), 'gratis: no mira el pase')
const linea = lee('src/components/route/reservas/ChinchetaSola.tsx')
debe(/Puesto en el mapa ·/.test(linea) && /'Mover'/.test(linea) && /No la encontramos en el mapa ·/.test(linea) && /Ponla tú/.test(linea), 'los textos de la línea')
debe(/CADA CUÁNTO/.test(lee('src/lib/ponerEnElMapa.ts')) && /CUÁNTO BAJA/.test(lee('src/lib/ponerEnElMapa.ts')), 'la petición dice cada cuánto y cuánto baja')

console.log(`\n${n - fallos}/${n}`)
process.exit(fallos ? 1 : 0)
