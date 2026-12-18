// (V104g) 1. El transporte entre paradas (regla final de Eric; corrige la V104a) · 2. los números de las paradas en el orden en que salen · 3. el hueco del vuelo y «Mañana» · 4. el orden de «Actividades» de Roma ·
// 5. «Lo que te puedes llevar» como bloque aparte. Roma y Lanzarote. Sin navegador, sin red, sin Supabase.
//   node scripts/destino/pruebaV104g.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { casos, generar } from './revisarRutas.mjs'
import { arrancarMotor } from './_v100_motor.mjs'
import { ANDAR_SOLO_MENOS_DE_MIN, TRANSPORTE_DELANTE_DESDE_MIN, estimarAndarMin, leerTramoEscrito, opcionesDelTrayecto, rectaEntre } from '../../shared/routeEngine/opcionesDeTrayecto.js'
import { paginaDelDestino } from '../../server/paginaDestino.js'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
let bien = 0
const mal = []
const debe = (ok, que) => { if (ok) bien++; else { mal.push(que); console.log(`  ✗ ${que}`) } }
const leer = (f) => fs.readFileSync(path.join(raiz, f), 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

// ── 1. La regla del transporte entre paradas ──
const a = (min) => ({ min, m: min * 80 })
const t = (min, clase = 'metro', nombre = 'Metro A', lineas = ['A']) => ({ min, clase, nombre, lineas })
const modos = (o) => o.map((x) => x.mode).join(',')
debe(modos(opcionesDelTrayecto({ andando: a(14), transito: t(5) })) === 'walking', 'menos de 15 min andando: solo andando, aunque haya metro')
debe(modos(opcionesDelTrayecto({ andando: a(2), transito: t(1) })) === 'walking', '2 min andando: solo andando')
debe(modos(opcionesDelTrayecto({ andando: a(15), transito: t(20, 'bus', 'Bus 64', ['64']) })) === 'walking,transit', '15 min andando y un bus que tarda MÁS: se enseña SIEMPRE, detrás')
debe(modos(opcionesDelTrayecto({ andando: a(17), transito: t(20, 'bus', 'Bus 64', ['64']) })) === 'walking,transit', '«🚶 17 min · o 🚌 64 · 20 min»: andando delante, el bus detrás')
debe(modos(opcionesDelTrayecto({ andando: a(20), transito: t(10) })) === 'walking,transit', '20 min andando (menos de 21) y metro de 10: se enseña, pero andando delante')
debe(TRANSPORTE_DELANTE_DESDE_MIN === 21 && modos(opcionesDelTrayecto({ andando: a(21), transito: t(10) })) === 'transit,walking', '21 min andando y un metro que tarda menos: el transporte va DELANTE')
debe(modos(opcionesDelTrayecto({ andando: a(21), transito: t(21) })) === 'walking,transit', '21 contra 21: el transporte no tarda MENOS, va detrás')
debe(modos(opcionesDelTrayecto({ andando: a(50), transito: t(18) })) === 'transit,walking', 'Free Tour → Museos Vaticanos (50 a pie, Metro A 18): «🚇 A · 18 min · o 🚶 50 min»')
debe(modos(opcionesDelTrayecto({ andando: a(30), transito: t(64, 'bus', 'Bus 23', ['23']) })) === 'walking,transit', 'un bus que tarda más que andar se enseña igual, detrás')
debe(!opcionesDelTrayecto({ andando: a(60), transito: { min: 12, clase: 'taxi', nombre: 'Un taxi', lineas: [] } }).some((o) => o.mode === 'driving') && !opcionesDelTrayecto({ andando: a(60), transito: null }).some((o) => o.mode === 'driving'), 'FUERA el taxi entre paradas')
debe(opcionesDelTrayecto({ andando: null, transito: t(5) }).length === 0 && modos(opcionesDelTrayecto({ andando: a(40), transito: null })) === 'walking', 'sin tiempo andando, nada; sin transporte, solo andando')

// ── 1b. El código: el taxi fuera de la línea y de la hoja; lo que elige el viajero se queda ──
const conector = leer('src/components/route/dayDetail/StopConnector.tsx')
const mock = leer('src/lib/mockDayDetail.ts')
const panel = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
const reglaJs = leer('shared/routeEngine/opcionesDeTrayecto.js')
const refine = mock.slice(mock.indexOf('export async function refineConnectorWithRealDistance'), mock.indexOf('export function conTramoEscrito'))
debe(!/getRoutedDistance\('driving'|driving:|taxi:/.test(sinComentarios(refine)) && !/taxiEscrito/.test(sinComentarios(mock + reglaJs.slice(reglaJs.indexOf('export function opcionesDelTrayecto')))), 'ni se pide el coche a Mapbox ni se ofrece un taxi (línea y hoja, en DÍAS)')
debe(/modeOverrides\[connectorKey\] \?\? null/.test(panel) && /opciones\.find\(\(option\) => option\.mode === mode\) \?\? opciones\[0\]/.test(conector), 'sin elección del viajero manda la primera de la lista; si elige otra en la hoja, se queda lo que elija')
debe(/const alternativa = /.test(conector) && /· o/.test(conector) && /flex-nowrap/.test(conector) && /max-\[379px\]:hidden/.test(conector), 'una sola línea con la otra opción («· o …»), sin saltos a 360 px')
debe(!/MODE_LABEL\.driving|en taxi/.test(sinComentarios(leer('src/components/route/dayDetail/TransportModeSheet.tsx'))), 'la hoja «Modo de transporte» no enseña taxi')
debe(/\(V36; V104g: ya solo una\)/.test(mock), 'la consulta a Mapbox lleva su comentario V36 (una sola petición, andando)')
// El taxi del aeropuerto de «Llegada a…» se queda.
debe(/taxi/i.test(leer('src/lib/fichaLlegada.ts')) && /taxi/i.test(leer('src/lib/arrivalReturn.ts')), 'el taxi del aeropuerto en «Llegada a…» se queda')

// ── 1c. Las rutas de verdad (Roma y Lanzarote), con la función real de la app ──
const motor = await arrancarMotor('scripts/destino/_v104g_entrada.ts', { VITE_CUENTAS_ACTIVAS: 'true', VITE_LOGROS_ACTIVOS: 'true' })
const C = motor.cliente
let rutas = 0
const cuenta = { tramos: 0, taxiEscrito: 0, taxiAHoraConTransporte: 0, taxiAHoraSoloAndando: 0, taxiOfrecido: 0, mal15: 0, sinTransporteSiDebe: 0, delanteMal: 0 }
const difs = []
let cocheLanza = 0
let lanzaConTramoEscrito = 0
for (const caso of casos(200)) {
  let hecha
  try { hecha = await generar(motor, caso) } catch { continue }
  rutas++
  for (const dia of hecha.ruta.days ?? []) {
    const paradas = dia.stops ?? []
    paradas.forEach((p, i) => {
      if (caso.destino === 'Lanzarote') {
        if (p.trayectoCoche) cocheLanza++
        if (p.transitLabel) lanzaConTramoEscrito++
      }
      if (!p.transitLabel) return
      const de = paradas[i - 1]
      const co = C.conTramoEscrito(p.transitLabel, null, de?.coordinates, p.coordinates, caso.destino.toLowerCase())
      cuenta.tramos++
      const escrito = leerTramoEscrito(p.transitLabel)
      if (escrito.clase === 'taxi') cuenta.taxiEscrito++
      if (!co) return
      const ops = co.modeOptions ?? []
      if (ops.some((o) => o.mode === 'driving')) cuenta.taxiOfrecido++
      const andando = co.walkMinutes
      if (ops.length > 1 && andando < ANDAR_SOLO_MENOS_DE_MIN) cuenta.mal15++
      if (escrito.clase === 'taxi' && andando >= ANDAR_SOLO_MENOS_DE_MIN && escrito.minutos != null) difs.push({ andando, taxi: escrito.minutos, trans: ops.find((o) => o.mode === 'transit')?.minutes ?? null })
      if (escrito.clase === 'taxi') { if (ops.some((o) => o.mode === 'transit')) cuenta.taxiAHoraConTransporte++; else cuenta.taxiAHoraSoloAndando++ }
      const tr = ops.find((o) => o.mode === 'transit')
      if (tr && andando >= 21 && tr.minutes < andando && ops[0].mode !== 'transit') cuenta.delanteMal++
      if (tr && andando < 21 && ops[0].mode !== 'walking') cuenta.delanteMal++
    })
  }
}
console.log(`  ${rutas} rutas (Roma y Lanzarote): ${cuenta.tramos} tramos con tramo escrito (${cuenta.taxiEscrito} escritos como taxi → ${cuenta.taxiAHoraConTransporte} pasan a transporte público, ${cuenta.taxiAHoraSoloAndando} a solo andando); Lanzarote: ${cocheLanza} tramos en coche y ${lanzaConTramoEscrito} con tramo escrito`)
const mediana = (v) => (v.length ? v.slice().sort((x, y) => x - y)[Math.floor((v.length - 1) / 2)] : 0)
console.log(`  Pregunta abierta de la V104a: ${difs.length} taxis escritos con 15 min o más andando; el motor cuenta ${mediana(difs.map((d) => d.taxi))} min (mediana) en el horario y la línea enseña ${mediana(difs.map((d) => d.trans ?? d.andando))} min (mediana): ${difs.filter((d) => (d.trans ?? d.andando) > d.taxi + 5).length} con más de 5 min de diferencia`)
debe(rutas === 200 && cuenta.tramos > 100, `se generaron las 200 rutas y hay tramos escritos que comprobar (${rutas}, ${cuenta.tramos})`)
debe(cuenta.taxiOfrecido === 0, `ningún tramo ofrece un taxi (${cuenta.taxiOfrecido})`)
debe(cuenta.mal15 === 0, `con menos de 15 min andando, nunca se ofrece otra cosa (${cuenta.mal15})`)
debe(cuenta.delanteMal === 0, `el transporte va delante solo con 21 min o más andando y menos tiempo (${cuenta.delanteMal})`)
debe(cuenta.taxiEscrito === 0 || cuenta.taxiAHoraConTransporte + cuenta.taxiAHoraSoloAndando > 0, 'los tramos escritos como taxi (si los hay: en V108b ya no queda ninguno en las 200 rutas) pasan a transporte público (si hay línea) o a andar')
debe(cocheLanza > 100 && lanzaConTramoEscrito === 0, `Lanzarote va en coche y no cambia: ${cocheLanza} tramos de coche y ningún tramo escrito de bus/taxi`)

// ── 2. Los números de las paradas, en el orden en que salen ──
const kind = leer('src/lib/stopKind.ts')
const cuerpo = kind.slice(kind.indexOf('export function numberedStopsOf'), kind.indexOf('export function paradasYDescansos'))
debe(!/sort\(|parseTimeToMinutes/.test(cuerpo), 'el número de una parada ya NO se ordena por la hora: sigue el orden de la lista (el de las tarjetas y el mapa)')
const hechaRoma = await generar(motor, { id: 'g-Roma', destino: 'Roma', dias: 4, inicio: '2027-05-03', llegada: null, vuelta: null, quien: { companion: 'couple' }, gustos: [], ft: null, excursion: null, cronotipo: 'normal' })
const base = hechaRoma.ruta
globalThis.location = new URL('http://localhost/?version=gratis&cuentas=off&logros=on')
await C.fetchDestinationPlaces('Roma')
const dia = base.days.find((d) => !d.isReturnLeg && d.dayType !== 'excursion' && d.stops.length >= 4)
const enMin = (h) => (h ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3)) : NaN)
const ft = C.catalogoEnMemoria('Roma').freeTourEntry?.name ?? 'Free Tour'
const reservar = (r) => { C.useRouteStore.getState().addReservation({ id: r.id, kind: 'entrada', refId: r.nombre, name: r.nombre === 'Free Tour' ? ft : r.nombre, placeNames: [r.nombre === 'Free Tour' ? ft : r.nombre], dateIso: C.dateOfDay(base, dia), dayNumber: dia.dayNumber, time: r.hora }) }
const numerosEnOrden = (d) => { const num = C.stopNumbersOf(d); const vis = d.stops.filter(C.isNumberedStop).map((s) => num.get(s.id)); return vis.every((n, i) => n === i + 1) }
let casosNum = 0, conHorasCruzadas = 0, numerosMal = 0
for (const x of ['Coliseo', 'Museos Vaticanos', 'Free Tour']) for (const y of ['Coliseo', 'Museos Vaticanos', 'Free Tour']) for (const hx of ['09:00', '11:00', '13:00']) for (const hy of ['10:00', '12:00', '15:00']) {
  if (x === y) continue
  C.useRouteStore.setState({ destination: 'Roma', route: structuredClone(base), reservations: [], rentalVehicleBooking: null })
  reservar({ id: 'a', nombre: x, hora: hx })
  reservar({ id: 'b', nombre: y, hora: hy })
  await new Promise((r) => setTimeout(r, 20))
  const d = C.useRouteStore.getState().route.days.find((q) => q.id === dia.id)
  casosNum++
  const horas = d.stops.filter(C.isNumberedStop).map((s) => enMin(s.time))
  if (horas.some((h, i) => i > 0 && h < horas[i - 1])) conHorasCruzadas++
  if (!numerosEnOrden(d)) numerosMal++
}
console.log(`  ${casosNum} combinaciones de reservas sin pase (Coliseo, Museos Vaticanos y Free Tour, dos a dos): ${conHorasCruzadas} dejan horas cruzadas en la lista (antes, números 1-3-2); números fuera de orden: ${numerosMal}`)
debe(casosNum >= 50 && numerosMal === 0, `Roma: tras reservar sin pase, los números siguen el orden en que salen (${numerosMal} de ${casosNum} mal)`)
debe(conHorasCruzadas > 0, 'el caso que fallaba se reproduce de verdad (hay listas con horas cruzadas) y ya no importa')
// El caso literal de Eric: 1 Free Tour, 3 Museos Vaticanos, 2 Coliseo.
{
  const d = structuredClone(dia)
  const mk = (id, name, time, extra = {}) => ({ ...d.stops[1], id, name, time, isArrival: false, isNightExperience: false, passThrough: false, isBreak: false, isFreeTime: false, isZoneWalk: false, ...extra })
  d.stops = [mk('ft', 'Free Tour por Roma', '10:00', { isFreeTour: true }), mk('vat', 'Museos Vaticanos', '12:35'), mk('col', 'Coliseo', '11:00', { reservedId: 'x' })]
  const num = C.stopNumbersOf(d)
  debe(num.get('ft') === 1 && num.get('vat') === 2 && num.get('col') === 3, `caso de Eric: Free Tour 1, Museos Vaticanos 2, Coliseo 3 (${[...num.entries()].map(([k, v]) => `${k}:${v}`)})`)
}
// Mover, arrastrar y el descanso cambian la lista y recalculan las horas en el mismo orden: el número sale siempre de la lista, sea cual sea la hora.
debe(/numberedStopsOf\(day\)/.test(leer('src/lib/routeMapMarkers.ts')) && /stopNumbersOf\(day\)/.test(panel) && /stopNumbersOf\(day\)/.test(leer('src/components/route/hoy/HoyDurante.tsx')), 'DÍAS, el mapa y HOY sacan el número de la MISMA función')
motor.limpiar()

// ── 3. El hueco entre el bloque del vuelo y «Mañana» ──
const trazo = leer('src/components/route/dayDetail/TrazoCards.tsx')
debe(/primero\?: boolean/.test(trazo) && /primero \? 'mt-6' : 'mt-\[52px\]'/.test(trazo) && /primero=\{groupIndex === 0\}/.test(panel), '(V105d) aire encima de cada franja: 24 en la primera y 52 en las demás')

// ── 4. El orden de «Actividades» de Roma ──
const datos = (c) => JSON.parse(leer(`data/pipeline_v2/${c}.json`))
const roma = paginaDelDestino({ raiz, destination: 'roma', datosDestino: datos('roma') })
const ids = roma.actividades.map((x) => x.id)
const orden = ['entrada_coliseo', 'entrada_museos_vaticanos_y_capilla_sixtina', 'free_tour_roma', 'entrada_panteon', 'entrada_galeria_borghese', 'entrada_castillo_de_sant_angelo']
const presentes = orden.filter((x) => ids.includes(x))
debe(ids.slice(0, presentes.length).join() === presentes.join() && presentes.length >= 4, `Roma: Coliseo → Museos Vaticanos → Free Tour → Panteón (→ Borghese → Sant'Angelo si tienen entrada) (${ids.slice(0, 4)})`)
debe(new Set(ids).size === ids.length && ids.filter((x) => /coliseo|foro/.test(x)).length === 1, 'sin repetir: el Foro va con el Coliseo (una sola entrada)')
debe(roma.actividades.length >= 5 && ids.slice(presentes.length).every((x) => !orden.includes(x)), 'detrás va lo demás, como estaba')
const lanza = paginaDelDestino({ raiz, destination: 'lanzarote', datosDestino: datos('lanzarote') })
debe(lanza.actividades.map((x) => x.id).join() === 'free_tour_arrecife,graciosa_velero,free_tour_teguise,entrada_montanas_del_fuego_timanfaya,entrada_jameos_del_agua,entrada_cueva_de_los_verdes,entrada_mirador_del_rio', 'Lanzarote: el orden de siempre, sin cambios')
debe(/regla\?\.orden_actividades/.test(leer('server/paginaDestino.js')), 'el orden sale de `_actividades.json` › orden_actividades (el mismo mecanismo que ya admitía `ordenarActividades`)')

// ── 5. «Lo que te puedes llevar» como bloque aparte ──
const llevar = leer('src/components/primeraVez/LoQueTePuedesLlevar.tsx')
const modal = leer('src/components/route/DestinationDetailModal.tsx')
debe(/export function BloqueConsiguelo/.test(llevar) && /<BloqueConsiguelo>/.test(llevar) && /✦ CONSÍGUELO VIAJANDO ✦/.test(llevar) && /#F6E6BE 0%,#F3E3C0 40%,#F5EFE4 100%/.test(llevar) && /36px 36px 0 0/.test(llevar), 'el bloque: crema dorado con su borde de luz, brillos y estrellitas, esquinas de arriba de 36')
debe(/<BloqueConsiguelo datos="llevar-bloque-hueco">/.test(modal) && /<LoQueTePuedesLlevar datos=\{llevar\}>/.test(modal), 'el hueco de mientras llegan los datos usa el mismo bloque (nada salta)')
// Lo de DENTRO no se toca: los mismos tamaños y piezas de antes (los cuatro tamaños que mandaban).
debe(/tam=\{92\}/.test(llevar) && /tam=\{84\}/.test(llevar) && /size=\{120\}/.test(llevar) && /width: 66, height: 66/.test(llevar) && /<TarjetaMaravilla maravilla=\{datos\.maravilla\}/.test(llevar) && /\{datos\.maravilla && /.test(llevar), 'lo de dentro, igual: medallas de 92, maravilla de 120, colecciones de 84 y emblemas de 66; la maravilla solo si el destino la tiene (Lanzarote, no)')
debe(!/data-bloque-consiguelo/.test(sinComentarios(leer('src/components/logros/momentos/hoja/AntesDelViaje.tsx'))), 'la hoja de logros «Antes del viaje» no se toca')

console.log(`\n${bien + mal.length} comprobaciones · ${mal.length} fallos`)
process.exit(mal.length ? 1 : 0)
