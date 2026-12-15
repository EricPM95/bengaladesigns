// (V104a) Los trayectos entre paradas: una línea, solo transportes con sentido, la hoja sin «Ocultar rutas» y el taxi solo si su tiempo es de fiar. Roma y Lanzarote.
//   node scripts/destino/pruebaV104a.mjs
import fs from 'node:fs'
import { ANDAR_SOLO_MENOS_DE_MIN, claseDe, estimarAndarMin, estimarTaxiMin, leerTramoEscrito, lineasDe, opcionesDelTrayecto, taxiEsFiable } from '../../shared/routeEngine/opcionesDeTrayecto.js'
import { findTransitLine } from '../../shared/routeEngine/transitLines.js'
import { contarTramos } from './_v104a_cuenta.mjs'

let bien = 0
const mal = []
const debe = (ok, que) => { if (ok) bien++; else { mal.push(que); console.log(`  ✗ ${que}`) } }
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

// ── 1. La regla de los 15 minutos (V104g: la de «solo lo que tarda igual o menos» y el taxi de fiar quedaron sustituidos; el detalle, en pruebaV104g) ──
const andando = (min) => ({ min, m: min * 80 })
const modos = (o) => o.map((x) => x.mode).join(',')
debe(modos(opcionesDelTrayecto({ andando: andando(2), transito: { min: 1, clase: 'metro', nombre: 'Metro A', lineas: ['A'] } })) === 'walking', 'Plaza de España → Escalinata (2 min): solo andando, ni metro')
debe(modos(opcionesDelTrayecto({ andando: andando(14), transito: { min: 10, clase: 'bus', nombre: 'Bus 23', lineas: ['23'] } })) === 'walking', '14 min andando: solo andando')
debe(modos(opcionesDelTrayecto({ andando: andando(ANDAR_SOLO_MENOS_DE_MIN), transito: { min: 15, clase: 'bus', nombre: 'Bus 23', lineas: ['23'] } })) === 'walking,transit', '15 min andando y el bus también 15: andando (por defecto, la primera) y bus')
debe(modos(opcionesDelTrayecto({ andando: andando(33), transito: { min: 33, clase: 'bus', nombre: 'Bus 40 y 64', lineas: ['40', '64'] } })) === 'transit,walking' || modos(opcionesDelTrayecto({ andando: andando(33), transito: { min: 33, clase: 'bus', nombre: 'Bus 40 y 64', lineas: ['40', '64'] } })) === 'walking,transit', 'Basílica → Fontana de Trevi: 33 a pie y bus de 33 → las dos')
debe(modos(opcionesDelTrayecto({ andando: andando(33), transito: { min: 34, clase: 'bus', nombre: 'Bus 40 y 64', lineas: ['40', '64'] } })) === 'walking,transit', '(V104g) un bus de 34 min contra 33 andando SÍ sale, detrás')
debe(opcionesDelTrayecto({ andando: null }).length === 0, 'sin minutos andando no se ofrece nada (no hay con qué comparar)')
debe(!opcionesDelTrayecto({ andando: andando(40), transito: { min: 12, clase: 'taxi', nombre: 'Un taxi', lineas: [] } }).some((o) => o.mode === 'driving'), '(V104g) nunca un taxi entre paradas')

// ── 2. El taxi de fiar (V104g: ya no se ofrece; los ayudantes siguen escritos y se comprueban igual) ──
const coliseoVaticanos = taxiEsFiable({ rectaM: 3673, taxiM: 6528, taxiMin: 48 })
debe(!coliseoVaticanos.fiable && coliseoVaticanos.motivo === 'muy_lento', `Coliseo → Museos Vaticanos 48 min en 6,5 km (8 km/h): no es de fiar (${coliseoVaticanos.motivo})`)
debe(taxiEsFiable({ rectaM: 3673, taxiM: 6528, taxiMin: 16 }).fiable, 'el mismo trayecto en 16 min sí es de fiar')
debe(estimarTaxiMin(3673) === 16 && estimarAndarMin(3673) === 60, `las cuentas de la línea recta (taxi ${estimarTaxiMin(3673)} min, andando ${estimarAndarMin(3673)} min) cuadran con Google (16 min) y con Mapbox (64 min)`)

// ── 3. Los nombres de las líneas ──
debe(JSON.stringify(lineasDe('Bus 40 y 64')) === '["40","64"]' && JSON.stringify(lineasDe('Metro A')) === '["A"]' && JSON.stringify(lineasDe('Tranvía 8')) === '["8"]' && JSON.stringify(lineasDe('el bus 23')) === '["23"]', 'las líneas salen sin la palabra «Bus» / «Metro» / «Tranvía»')
debe(claseDe('Metro A') === 'metro' && claseDe('Tranvía 8') === 'tram' && claseDe('Bus 40 y 64') === 'bus' && claseDe('Un taxi') === 'taxi', 'el metro, el tranvía, el bus y el taxi cada uno su clase (el metro lleva el icono de metro)')
const t1 = leerTramoEscrito('🚌 El bus 40 o el 64, unos 25 min')
debe(t1.clase === 'bus' && t1.minutos === 25 && t1.lineas[0] === '40', 'un tramo escrito se lee: clase, línea y minutos')
const metroReal = findTransitLine('roma', [41.9065, 12.4825], [41.9015, 12.5006])
debe(!metroReal || (claseDe(metroReal.line) === (metroReal.kind === 'metro' ? 'metro' : metroReal.kind === 'tranvia' ? 'tram' : 'bus')), 'la clase que sale del nombre coincide con la de las líneas reales de Roma')

// ── 4. El código: una línea, sin «Ocultar rutas» ──
const conector = leer('src/components/route/dayDetail/StopConnector.tsx')
const hoja = leer('src/components/route/dayDetail/TransportModeSheet.tsx')
const panel = leer('src/components/route/dayDetail/DayDetailPanel.tsx')
const mock = leer('src/lib/mockDayDetail.ts')
debe(!/Ocultar rutas|Cambiar predeterminado/.test(sinComentarios(hoja + conector + panel)), 'fuera «Ocultar rutas» y «Cambiar predeterminado en todos los lugares»')
debe(!/hiddenConnectors|setHiddenConnectors|dayDefaultMode|onHide|onSetDefaultForDay/.test(sinComentarios(conector + hoja + panel)), 'ya no hay forma de ocultar un trayecto: los que estuvieran ocultos vuelven a verse (solo vivían en memoria, ninguno guardado)')
debe(/flex-nowrap/.test(conector) && /whitespace-nowrap/.test(conector) && /data-trayecto-linea/.test(conector), 'la fila del trayecto es UNA línea (flex-nowrap, sin saltos)')
debe(/max-\[379px\]:hidden/.test(conector), 'a 360 px se recorta (un solo número de línea), nunca dos líneas')
debe(!/\(o \{alternativa/.test(conector) && /· o/.test(conector), 'el tiempo andando va en la misma línea («· o 🚶 33 min»), no debajo entre paréntesis')
debe(/TransitKindIcon kind=\{option\.kind/.test(conector), 'el metro lleva su icono (el de metro) y el bus el suyo')
debe(!/MODE_LABEL\.transit|Bus \$\{/.test(conector) && /lineas\?\.\[0\]/.test(conector), 'la fila no escribe «Bus»: solo los números')
debe(/opcionesDelTrayecto/.test(mock) && /conTramoEscrito/.test(panel) && !/transitSavesTime/.test(sinComentarios(mock + panel)), 'DÍAS y los tramos escritos pasan por la misma regla')
debe(!/driveMinutes|driving.*seededRandom/.test(sinComentarios(mock)) && !/mode: 'driving', durationLabel: `\$\{driveMinutes/.test(mock), 'el mock instantáneo no inventa un taxi')
debe(!/LONG_WALK_MINUTES/.test(panel), '(V104g) ya no se salta a taxi a partir de 25 min; el por defecto lo da la primera opción de la lista')
debe(!/transitLabel|modeOptions|getRoutedDistance\('driving'/.test(sinComentarios(leer('src/lib/hoyParada.ts'))), 'HOY solo da andando o coche: nunca ofrece taxi ni transporte')
debe(!/to\.transitLabel/.test(sinComentarios(leer('src/lib/legLabel.ts'))), '«legLabel»: el trayecto escrito ya no sustituye al andando')
const refine = mock.slice(mock.indexOf('export async function refineConnectorWithRealDistance'))
debe(!/getRoutedDistance\('driving'/.test(sinComentarios(refine)) && /\(V36/.test(mock), '(V104g) ya no se pide el coche a Mapbox: una sola petición (andando); la consulta lleva su comentario V36')

// ── 5. Los tramos escritos de las rutas (Roma y Lanzarote), sin red ──
const r = await contarTramos(200)
const por = {}
for (const f of r.filas) por[f.que] = (por[f.que] ?? 0) + 1
console.log(`  200 rutas (Roma y Lanzarote): ${r.filas.length} tramos con transitLabel →`, por, `· Lanzarote en coche: ${r.coche.tramos} tramos`)
debe(r.rutas === 200, `se generaron las 200 rutas (${r.rutas})`)
debe(r.filas.length > 0, 'hay tramos escritos para comprobar')
let ofrecidoMal = 0
for (const f of r.filas) {
  const escrito = leerTramoEscrito(f.etiqueta)
  const o = f.andando == null ? [] : opcionesDelTrayecto({ andando: { min: f.andando, m: f.andando * 80 }, transito: escrito.clase !== 'taxi' && escrito.minutos ? { min: escrito.minutos, clase: escrito.clase, nombre: escrito.nombre, lineas: escrito.lineas } : null})
  if (o.length > 1 && f.andando < ANDAR_SOLO_MENOS_DE_MIN) ofrecidoMal++
}
debe(ofrecidoMal === 0, `ningún tramo escrito se ofrece si andando son menos de 15 min (${ofrecidoMal})`)
debe(r.coche.tramos > 100 && r.coche.kmh.every((v) => v >= 8 && v <= 100), `Lanzarote: ${r.coche.tramos} tramos en coche con velocidades de carretera (de ${Math.min(...r.coche.kmh).toFixed(0)} a ${Math.max(...r.coche.kmh).toFixed(0)} km/h) y sin taxi`)

console.log(`\n${bien + mal.length} comprobaciones · ${mal.length} fallos`)
process.exit(mal.length ? 1 : 0)
