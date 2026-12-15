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

// ── 1. La regla de los 15 minutos ──
const andando = (min) => ({ min, m: min * 80 })
const modos = (o) => o.map((x) => x.mode).join(',')
debe(modos(opcionesDelTrayecto({ andando: andando(2), taxi: { min: 3, m: 400, rectaM: 150 }, transito: { min: 1, clase: 'metro', nombre: 'Metro A', lineas: ['A'] } })) === 'walking', 'Plaza de España → Escalinata (2 min): solo andando, ni metro ni taxi')
debe(modos(opcionesDelTrayecto({ andando: andando(14), taxi: { min: 5, m: 1500, rectaM: 1000 }, transito: { min: 10, clase: 'bus', nombre: 'Bus 23', lineas: ['23'] } })) === 'walking', '14 min andando: solo andando')
debe(modos(opcionesDelTrayecto({ andando: andando(13), taxi: { min: 24, m: 3600, rectaM: 774 } })) === 'walking', 'Galería Borghese → Parque (13 min): solo andando (el taxi de 24 min no sale)')
debe(modos(opcionesDelTrayecto({ andando: andando(ANDAR_SOLO_MENOS_DE_MIN), transito: { min: 15, clase: 'bus', nombre: 'Bus 23', lineas: ['23'] } })) === 'walking,transit', '15 min andando y el bus también 15: andando (por defecto, la primera) y bus (igual de rápido)')
debe(modos(opcionesDelTrayecto({ andando: andando(33), transito: { min: 33, clase: 'bus', nombre: 'Bus 40 y 64', lineas: ['40', '64'] } })) === 'walking,transit', 'Basílica → Fontana de Trevi: 33 a pie y bus de 33 → las dos, andando primero')
debe(modos(opcionesDelTrayecto({ andando: andando(33), transito: { min: 34, clase: 'bus', nombre: 'Bus 40 y 64', lineas: ['40', '64'] } })) === 'walking', 'un bus de 34 min contra 33 andando no sale')
debe(modos(opcionesDelTrayecto({ andando: andando(40), taxi: { min: 15, m: 5500, rectaM: 3700 }, transito: { min: 25, clase: 'metro', nombre: 'Metro A', lineas: ['A'] } })) === 'walking,transit,driving', '40 min andando: andando, metro y taxi (los tres, de menos a más rápido no importa)')
debe(opcionesDelTrayecto({ andando: null, taxi: { min: 5, m: 800, rectaM: 600 } }).length === 0, 'sin minutos andando no se ofrece nada (no hay con qué comparar)')
debe(modos(opcionesDelTrayecto({ andando: andando(40), taxiEscrito: { min: 12 } })) === 'walking,driving', 'un taxi escrito de 12 min contra 40 andando sale')
debe(modos(opcionesDelTrayecto({ andando: andando(20), taxiEscrito: { min: 22 } })) === 'walking', 'un taxi escrito de 22 min contra 20 andando no sale')

// ── 2. El taxi solo con tiempo de fiar (Coliseo → Museos Vaticanos «48 min en taxi») ──
const coliseoVaticanos = taxiEsFiable({ rectaM: 3673, taxiM: 6528, taxiMin: 48 })
debe(!coliseoVaticanos.fiable && coliseoVaticanos.motivo === 'muy_lento', `Coliseo → Museos Vaticanos 48 min en 6,5 km (8 km/h): no es de fiar (${coliseoVaticanos.motivo})`)
debe(!taxiEsFiable({ rectaM: 3673, taxiM: 3673 * 3.3, taxiMin: 48 }).fiable, 'aunque la carretera fuera de 12 km, 3,3 veces la recta: tampoco')
debe(!taxiEsFiable({ rectaM: 774, taxiM: 3583, taxiMin: 24 }).fiable, 'Galería Borghese → Parque: 3,6 km para 0,8 km de recta (rodeo de 4,6): no es de fiar')
debe(taxiEsFiable({ rectaM: 3673, taxiM: 6528, taxiMin: 16 }).fiable, 'el mismo trayecto en 16 min (la cifra que da Google Maps) sí es de fiar')
debe(taxiEsFiable({ rectaM: 3673, taxiM: 6528, taxiMin: 13 }).fiable, 'y en 13 min (lo que da una ruta de calles abiertas) también')
debe(!taxiEsFiable({ rectaM: 0, taxiM: 100, taxiMin: 2 }).fiable && !taxiEsFiable({ rectaM: 1000, taxiM: NaN, taxiMin: 5 }).fiable, 'sin datos, no es de fiar')
debe(modos(opcionesDelTrayecto({ andando: andando(64), taxi: { min: 48, m: 6528, rectaM: 3673 } })) === 'walking', 'con 64 min andando, el taxi de 48 (que gana a andar pero no es de fiar) no sale')
debe(modos(opcionesDelTrayecto({ andando: andando(64), taxi: { min: 16, m: 6528, rectaM: 3673 } })) === 'walking,driving', 'con 64 min andando, un taxi de 16 min de fiar sí sale')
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
debe(!/\(o \{walkingAlternative/.test(conector) && /· o/.test(conector), 'el tiempo andando va en la misma línea («· o 🚶 33 min»), no debajo entre paréntesis')
debe(/TransitKindIcon kind=\{selectedOption\.kind/.test(conector), 'el metro lleva su icono (el de metro) y el bus el suyo')
debe(!/MODE_LABEL\.transit|Bus \$\{/.test(conector) && /lineas\?\.\[0\]/.test(conector), 'la fila no escribe «Bus»: solo los números')
debe(/opcionesDelTrayecto/.test(mock) && /conTramoEscrito/.test(panel) && !/transitSavesTime/.test(sinComentarios(mock + panel)), 'DÍAS y los tramos escritos pasan por la misma regla')
debe(!/driveMinutes|driving.*seededRandom/.test(sinComentarios(mock)) && !/mode: 'driving', durationLabel: `\$\{driveMinutes/.test(mock), 'el mock instantáneo no inventa un taxi')
debe(/DEFAULT_MODE/.test(panel) && !/LONG_WALK_MINUTES/.test(panel), 'por defecto siempre andando (ya no se salta a taxi o transporte a partir de 25 min)')
debe(!/transitLabel|modeOptions|getRoutedDistance\('driving'/.test(sinComentarios(leer('src/lib/hoyParada.ts'))), 'HOY solo da andando o coche: nunca ofrece taxi ni transporte')
debe(!/to\.transitLabel/.test(sinComentarios(leer('src/lib/legLabel.ts'))), '«legLabel»: el trayecto escrito ya no sustituye al andando')
const refine = mock.slice(mock.indexOf('export async function refineConnectorWithRealDistance'))
debe(/\/\/ Menos de 15 min andando no se ofrece nada más: ni se pregunta por el coche/.test(refine) && /\(V36\)/.test(mock), 'menos de 15 min andando no se pide ni el coche a Mapbox; la consulta lleva su comentario V36')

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
  const o = f.andando == null ? [] : opcionesDelTrayecto({ andando: { min: f.andando, m: f.andando * 80 }, transito: escrito.clase !== 'taxi' && escrito.minutos ? { min: escrito.minutos, clase: escrito.clase, nombre: escrito.nombre, lineas: escrito.lineas } : null, taxiEscrito: escrito.clase === 'taxi' && escrito.minutos ? { min: escrito.minutos } : null })
  const sale = o.length > 1
  if (sale && (f.andando < ANDAR_SOLO_MENOS_DE_MIN || escrito.minutos > f.andando)) ofrecidoMal++
}
debe(ofrecidoMal === 0, `ningún tramo escrito se ofrece si tarda más que andar o si andando son menos de 15 min (${ofrecidoMal})`)
debe(r.coche.tramos > 100 && r.coche.kmh.every((v) => v >= 8 && v <= 100), `Lanzarote: ${r.coche.tramos} tramos en coche con velocidades de carretera (de ${Math.min(...r.coche.kmh).toFixed(0)} a ${Math.max(...r.coche.kmh).toFixed(0)} km/h) y sin taxi`)

console.log(`\n${bien + mal.length} comprobaciones · ${mal.length} fallos`)
process.exit(mal.length ? 1 : 0)
