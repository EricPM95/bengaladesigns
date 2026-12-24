// V117c · QUÉ ES GRATIS Y QUÉ ES DEL PASE al acabar un viaje: el servicio de logros con un repo en memoria (sin Chrome, sin Supabase, nada a producción).
//   node scripts/destino/pruebaV117c.mjs
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { expDeKm } from '../../server/logros/sello.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'

let comprobaciones = 0
let fallos = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (cond) return
  fallos++
  console.log(`  FALLO [${regla}] ${texto}`)
}

const datos = cargarDatos()
const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
const BCN = { name: 'Barcelona', coordinates: { lat: 41.3874, lng: 2.1686 } }
const SITIOS = [['coliseo', 'Coliseo', 41.8902, 12.4922], ['panteon', 'Panteón', 41.8986, 12.4769], ['fontana_de_trevi', 'Fontana de Trevi', 41.9009, 12.4833]]
const ruta = (id, inicio, fin) => ({ id, destination: 'Roma', answers: { originPlace: BCN, dateRange: { start: inicio, end: fin } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: SITIOS.map(([s, name, lat, lng]) => ({ id: s, name, coordinates: { lat, lng } })) }] })

function montar({ conPase = false } = {}) {
  const r = repoEnMemoria()
  const sellos = {}
  const pases = conPase ? [{ id: 'p', destino: 'roma', tipo: 'individual' }] : []
  r.cuentaDe = async () => ({ alta_cuenta: '2026-01-01T00:00:00Z', salida: '2026-01-01', sellos_estampados: sellos })
  r.guardarSello = async (_u, t, x) => { sellos[t] = x }
  r.pasesDe = async () => pases
  r.pruebaDe = async () => ({ trip_id: 'otro', fecha: '2025-01-01', gastada_en: '2025-01-01T00:00:00Z' })
  r.deshacerHecho = async (id) => { const h = r.e.hechos?.find((x) => x.id === id); if (h) h.deshecho_en = 'ya' }
  let hoy = '2026-11-10T12:00:00Z'
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date(hoy), azar: () => 0, cobro: true })
  return { r, s, sellos, pases, pon: (x) => { hoy = x } }
}
async function viajar(m, id, inicio, fin) {
  m.r.e.viajes.push({ id, traveler_id: 'u', es_duo: false, route: ruta(id, inicio, fin) })
  m.pon(`${inicio}T12:00:00Z`)
  for (const [sitio, , lat, lng] of SITIOS) await m.s.visto('u', { trip_id: id, sitio, stop_id: sitio, instante: `${inicio}T11:00:00Z`, ubicacion: { lat, lng, precision: 10 } })
  m.pon(`${fin.slice(0, 8)}${String(Number(fin.slice(8)) + 1).padStart(2, '0')}T12:00:00Z`)
  return m.s.viajeAcabado('u', { trip_id: id })
}
const guardados = (m, logro) => m.r.e.logros.filter((l) => l.logro === logro)

console.log('0. Los números de los km')
debe(expDeKm(1720, datos.exp) === 50 && expDeKm(20, datos.exp) === 25 && expDeKm(1000, datos.exp) === 25 && expDeKm(1001, datos.exp) === 50, 'km', '25 por cada 1.000 km hacia arriba, mínimo 25')

console.log('1. SIN pase: viaje, km y sello; nada más')
const sin = montar()
await viajar(sin, 't1', '2026-11-10', '2026-11-12')
debe(sin.r.e.logros.filter((l) => l.logro !== 'viajero:probador').length === 0, 'sin-logros', `sin pase no se guarda ningún logro (${sin.r.e.logros.map((l) => l.logro)})`)
const antes = await sin.s.expDe('u')
debe(antes.exp === 150, 'sin-exp-antes', `viaje acabado 100 + km 50 = 150 (${antes.exp})`)
const sello = await sin.s.selloDe('u', 't1')
debe(sello.toca === true && sello.ganada === 75 && sello.despues.exp === 225, 'sello-toca', `toca el sello y son 75 (${sello.toca} ${sello.despues?.exp})`)
await sin.s.estamparSello('u', 't1')
const despues = await sin.s.expDe('u')
debe(despues.exp === 225, 'sin-exp', `Roma sin pase: 100 + 50 + 75 = 225 (${despues.exp})`)
const otra = await sin.s.estamparSello('u', 't1')
debe(otra.toca === false && (await sin.s.expDe('u')).exp === 225, 'una-vez', 'no se estampa ni se cobra dos veces')
await viajar(sin, 't2', '2026-12-01', '2026-12-03')
const segundo = await sin.s.selloDe('u', 't2')
debe(segundo.toca === false, 'un-sello-por-destino', 'segundo viaje a Roma: sin sello')
debe((await sin.s.expDe('u')).exp === 375, 'segundo-viaje', `segundo viaje sin pase: +100 +50 (${(await sin.s.expDe('u')).exp})`)
const mapa = await sin.s.pasaporteDe('u')
debe((mapa.tus_paises ?? []).length === 1, 'pais-pintado', `Italia sale en el mapa sin pase (${(mapa.tus_paises ?? []).map((p) => p.pais)})`)

console.log('2. CON pase: lo de sin pase y además todo lo de siempre')
const con = montar({ conPase: true })
await viajar(con, 't1', '2026-11-10', '2026-11-12')
await con.s.estamparSello('u', 't1')
const expCon = (await con.s.expDe('u')).exp
debe(guardados(con, 'pais').length === 1 && guardados(con, 'destino_nuevo').length === 1, 'con-logros', 'con pase se dan país y destino')
debe(expCon > 225 + 50 + 75, 'con-exp', `con pase, más que 225 + país + destino (${expCon})`)

console.log('3. Guardados 30 días: comprar el pase los suelta')
const luego = montar()
await viajar(luego, 't1', '2026-11-10', '2026-11-12')
const est = await luego.s.estado('u', 't1')
debe(est.guardados >= 2, 'guardados', `hay logros guardados (${est.guardados})`)
luego.pon('2026-11-25T12:00:00Z')
luego.pases.push({ id: 'p', destino: 'roma', tipo: 'individual' })
const suelta = await luego.s.soltarGuardados('u')
debe(suelta.n >= 2 && guardados(luego, 'pais').length === 1, 'soltar', `en plazo salen todos (${suelta.n})`)
debe(guardados(luego, 'emblema').length === 0, 'solo-viajero', 'lo del destino no sale con esto')
debe((await luego.s.soltarGuardados('u')).n === 0, 'soltar-una-vez', 'la segunda vez, nada')
const tarde = montar()
await viajar(tarde, 't1', '2026-11-10', '2026-11-12')
tarde.pon('2026-12-13T12:00:00Z')
tarde.pases.push({ id: 'p', destino: 'roma', tipo: 'individual' })
debe((await tarde.s.soltarGuardados('u')).n === 0 && guardados(tarde, 'pais').length === 0, 'dia-31', 'el día 31 se pierden')

const despuesDelPlazo = montar()
await viajar(despuesDelPlazo, 't1', '2026-11-10', '2026-11-12')
despuesDelPlazo.pon('2027-02-01T12:00:00Z')
debe((await despuesDelPlazo.s.estamparSello('u', 't1')).toca === true, 'estampar-mas-tarde', 'quien cumplió puede estamparlo más tarde desde el pasaporte')

console.log(`\nEXP de un viaje a Roma: sin pase 225 · con pase ${expCon}`)
console.log(`pruebaV117c: ${comprobaciones} comprobaciones, fallos=${fallos}`)
process.exit(fallos ? 1 : 0)
