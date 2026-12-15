// La prueba de la TANDA V87 (el motor y los días): el Free Tour de primera hora, la cena tras una reserva, la excursión de día entero y la actividad, la comida o la cena incluida, el barco con cena a las 19:00,
// los fallos del probador (vuelta en Lanzarote y Roma) y que `lanzaroteDatos.mjs` no pierda lo hecho a mano.
//   node scripts/destino/pruebaV87.mjs        (sin navegador; las partes «vuelta» piden la API en 8787 y no tocan Supabase)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { planListasTrip } from '../../shared/routeEngine/listasTrip.js'
import { FREE_TOUR_HORAS } from '../../shared/routeEngine/freeTourHoras.js'
import { buildCocheDay } from '../../server/engine/cocheDay.js'
import { findPipelineV2Data } from '../../server/routeAlgorithm.js'
import { writtenDaysFor } from '../../server/engine/writtenDays.js'
import { travelTimesFor } from '../../server/engine/buildDayV3.js'
import { comidaIncluida, tipoDeSalida } from '../../shared/comidaIncluida.js'

const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) fallos.push({ regla, texto })
  console.log(cond ? '  ok ' : '  MAL', regla, String(texto).slice(0, 230))
}
const leer = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
const toMin = (h) => Number(String(h).split(':')[0]) * 60 + Number(String(h).split(':')[1])

/* ───────────── 1. El Free Tour de primera hora (Roma) ───────────── */
console.log('1. Free Tour a las 10:00: Trevi → desayuno → Panteón → tour; nada se pierde')
const D = findPipelineV2Data('Roma')
const written = writtenDaysFor('roma')
const travel = travelTimesFor('roma')
const nombreTour = D.default_free_tour.name
const base = { destData: D, written, poolNames: [], experiencesPositive: [], travel }
const lugaresDe = (p) => new Set((p.days ?? []).flatMap((x) => [...(x.escritoRows ?? []).map((r) => r.lugar), ...((x.spare ?? x.spareStops ?? []).map((s) => s.lugar ?? s.name))]).filter(Boolean))
for (const inicio of ['2027-03-02', '2027-06-05', '2027-10-12']) {
  for (const [dias, cuatro] of [[3, null], [5, 'roma'], [7, 'roma']]) {
    const plan = planListasTrip({ ...base, hasFreeTour: true, totalDays: dias, dateRangeStartIso: inicio, diaCuatro: cuatro, entradas: { [nombreTour]: '10:00' } })
    const d = plan.days.find((x) => (x.escritoRows ?? []).some((r) => r.tipo === 'tour' && !r.llegada))
    const filas = d?.escritoRows ?? []
    const iT = filas.findIndex((r) => r.tipo === 'tour' && !r.llegada)
    const antes = filas.slice(0, iT).filter((r) => r.tipo !== 'traslado' && !(r.tipo === 'tour' && r.llegada))
    const et = `${inicio} · ${dias} d`
    debe(Boolean(d) && filas[iT].hora === '10:00', 'freetour', `${et}: el tour sale a las 10:00`)
    // (V103l, Eric) Lo que el tour enseña no se repite ese día: Trevi sale (también «sin gente»); delante del tour queda el desayuno.
    debe(antes.map((r) => r.lugar).join('|') === 'Desayuno romano', 'freetour', `${et}: antes del tour, solo el desayuno: Trevi y el Panteón los enseña el guía o tienen su parada otro día (${antes.map((r) => r.lugar).join(' | ')})`)
    debe(toMin(antes[0]?.hora) >= toMin('09:00') && toMin(antes[0]?.hora) <= toMin('09:15'), 'freetour', `${et}: el desayuno a las 9:00 (${antes[0]?.hora}), con margen para el tour`)
    const sin = planListasTrip({ ...base, hasFreeTour: true, totalDays: dias, dateRangeStartIso: inicio, diaCuatro: cuatro })
    debe([...lugaresDe(sin)].every((l) => lugaresDe(plan).has(l)), 'freetour', `${et}: no se pierde ningún sitio del viaje`)
    debe(!(d.spare ?? d.spareStops ?? []).length, 'freetour', `${et}: no manda nada a pendientes`)
  }
}
// Lo que no cabe antes del tour (un tour a las 09:00: Trevi, el desayuno y el Panteón no caben delante) no se quita: pasa detrás o a otro día.
{
  const plan = planListasTrip({ ...base, hasFreeTour: true, totalDays: 5, dateRangeStartIso: '2027-03-02', diaCuatro: 'roma', entradas: { [nombreTour]: '09:00' } })
  const sin = planListasTrip({ ...base, hasFreeTour: true, totalDays: 5, dateRangeStartIso: '2027-03-02', diaCuatro: 'roma' })
  debe([...lugaresDe(sin)].every((l) => lugaresDe(plan).has(l)), 'freetour-no-cabe', 'con un tour a las 09:00 lo que no cabe delante no se quita del viaje')
  const d = plan.days.find((x) => (x.escritoRows ?? []).some((r) => r.tipo === 'tour' && !r.llegada))
  debe(Boolean(d) && d.escritoRows.some((r) => r.tipo === 'desayuno'), 'freetour-no-cabe', 'el desayuno no se quita')
}

/* ───────────── La parte de la app (TypeScript empaquetado) ───────────── */
const salida = path.join(os.tmpdir(), 'v87_app.mjs')
await build({
  stdin: {
    contents: `export { cambioMinimo } from './src/lib/reorganizarMinimo.ts'
export { horaDeLaCenaTrasLasReservas, diaConLasReservas, paradasQueNoCaben, reservasDelDia, comidaIncluidaDeLaReserva, comidaCubiertaPorUnaReserva } from './src/lib/actividadDelDia.ts'`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'esm', outfile: salida, logLevel: 'error',
  plugins: [{ name: 'sin-glob', setup(b) { b.onLoad({ filter: /\.(ts|tsx)$/ }, async (a) => { const f = await import('node:fs/promises'); let t = await f.readFile(a.path, 'utf8'); if (!t.includes('import.meta.glob')) return null; t = t.replace(/import\.meta\.glob(<[^>]*>)?\([^)]*\)/g, '({})'); return { contents: t, loader: a.path.endsWith('x') ? 'tsx' : 'ts' } }) } }],
  define: { 'import.meta.env': '{"DEV":false,"MODE":"production"}' },
  banner: { js: `import { createRequire } from 'module'; const require = createRequire(import.meta.url);` },
})
const almacen = new Map()
globalThis.localStorage = { getItem: (k) => almacen.get(k) ?? null, setItem: (k, v) => almacen.set(k, String(v)), removeItem: (k) => almacen.delete(k), clear: () => almacen.clear() }
globalThis.sessionStorage = globalThis.localStorage
globalThis.window = globalThis
globalThis.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} }
globalThis.addEventListener = () => {}
globalThis.removeEventListener = () => {}
globalThis.fetch = async () => ({ ok: false })
const L = await import(pathToFileURL(salida).href)

const parada = (id, name, time, durationMinutes = 45, extra = {}) => ({ id, name, time, durationMinutes, description: '', photoUrl: '', coordinates: { lat: 29.0 + (id.charCodeAt(0) % 7) * 0.002, lng: -13.6 }, ...extra })
const comida = (mealTime, time) => ({ id: `m-${mealTime}`, time, label: mealTime, nearbyNote: '', restaurants: [], mealTime })
const dia = (n, stops, extra = {}) => ({ id: `d${n}`, dayNumber: n, city: 'Lanzarote', stops, meals: [], ...extra })
const ruta = (days) => ({ id: 'r', destination: 'Lanzarote', days, answers: { dateRange: { start: '2027-03-07', end: '2027-03-12' }, month: 3 } })
const reserva = (id, kind, time, extra = {}) => ({ id, kind, refId: `otra:${id}`, name: 'Reserva', placeNames: [], dateIso: '2027-03-08', dayNumber: null, time, ...extra })

/* ───────────── 1b. Lo que no cabe, a otro día y no a pendientes ───────────── */
console.log('1b. Lo que no cabe va al mejor día donde quepa, no a pendientes')
{
  const panteon = parada('p1', 'Panteón', '09:00', 30)
  const d1 = dia(1, [parada('a1', 'Fontana de Trevi', '07:30', 30), parada('a2', 'Museo A', '11:00', 60), panteon])
  const d2 = dia(2, [parada('b1', 'Museo B', '09:30', 90)])
  const d3 = dia(3, [parada('c1', 'Playa C', '10:00', 90)])
  const r = ruta([d1, d2, d3])
  const next = { ...d1, stops: d1.stops.filter((s) => s.id !== 'p1'), spareStops: [{ ...panteon, time: '', spareReason: 'No cabe hoy: el Free Tour de las 10:00. Lo tienes en Lugares pendientes para otro día.' }] }
  const res = await L.cambioMinimo(r, [{ dayId: 'd1', dayNumber: 1, next, movidas: [] }], { hayLlegada: false, hayVuelta: false, enCoche: true, hoy: '2020-01-01' })
  const nuevo1 = res.find((x) => x.dayId === 'd1')?.next
  const aOtro = res.filter((x) => x.dayId !== 'd1').map((x) => x.next).find((x) => x.stops.some((s) => s.name === 'Panteón'))
  debe(Boolean(aOtro), 'otro-dia', 'lo que no cabe pasa a otro día donde quepa')
  debe(!(nuevo1?.spareStops ?? []).some((s) => s.name === 'Panteón'), 'otro-dia', 'y no se queda en Lugares pendientes')
}

/* ───────────── 2. Una reserva que cae durante la cena ───────────── */
console.log('2. La cena pasa detrás de una reserva que cae durante ella')
{
  const R = (inicio, fin) => ({ inicio: toMin(inicio), fin: toMin(fin) })
  debe(L.horaDeLaCenaTrasLasReservas(toMin('20:00'), [R('19:20', '20:20')]) === toMin('20:20'), 'cena', '«Otra» a las 19:20 sin hora de fin y cena a las 20:00 → la cena pasa a las 20:20')
  debe(L.horaDeLaCenaTrasLasReservas(toMin('20:00'), [R('19:20', '19:50')]) === toMin('20:00'), 'cena', 'con «Hasta las 19:50», la cena se queda a las 20:00')
  debe(L.horaDeLaCenaTrasLasReservas(toMin('19:00'), [R('19:30', '20:30')]) === toMin('20:30'), 'cena', '«Otra» a las 19:30 con la cena a las 19:00 → la cena va detrás (20:30)')
  debe(L.horaDeLaCenaTrasLasReservas(toMin('20:00'), []) === toMin('20:00'), 'cena', 'sin reservas, la cena no se mueve')
  const stops = [parada('a1', 'Timanfaya', '09:30', 90), parada('a2', 'La Geria', '15:00', 60)]
  const d = dia(2, stops, { meals: [comida('lunch', '13:00'), comida('dinner', '20:00')] })
  const r = ruta([dia(1, []), d])
  const sin = L.diaConLasReservas(r, [reserva('x1', 'otra', '19:20', { name: 'Taller', lugar: 'Arrecife' })], d)
  debe(sin.meals.find((m) => m.mealTime === 'dinner')?.time === '20:20', 'cena', 'en el día que se enseña, la cena sale a las 20:20')
  debe(sin.meals.find((m) => m.mealTime === 'lunch')?.time === '13:00' && sin.stops === d.stops, 'cena', 'la comida y las paradas no se mueven solas')
  const con = L.diaConLasReservas(r, [reserva('x1', 'otra', '19:20', { name: 'Taller', lugar: 'Arrecife', returnTime: '19:50' })], d)
  debe(con === d, 'cena', 'con hora de fin que no pisa la cena, el día es el mismo (misma referencia)')
  const tren = L.diaConLasReservas(r, [reserva('x2', 'tren', '19:40', { returnTime: '20:30', origen: 'A', destinoDeViaje: 'B' })], d)
  debe(tren.meals.find((m) => m.mealTime === 'dinner')?.time === '20:30', 'cena', 'vale igual para un tren, un ferry o un autobús')
}

/* ───────────── 3. Excursión de día entero, media jornada y actividad ───────────── */
console.log('3. Excursión de día entero: ninguna parada; actividad: una parada más a su hora')
{
  const roma = leer('data/pipeline_v2/roma.json').excursions.options
  const tipoRoma = Object.fromEntries(roma.map((o) => [o.id, tipoDeSalida({ horas: o.duration_hours, saleDeLaCiudad: true })]))
  debe(['pompeya_sorrento', 'florencia_pisa', 'napoles_pompeya_tren', 'costa_amalfitana', 'florencia_tren', 'venecia_tren'].every((id) => tipoRoma[id] === 'dia_entero'), 'tipos', `Roma: Pompeya, Florencia, Nápoles, Amalfi y Venecia son de día entero (${JSON.stringify(tipoRoma)})`)
  debe(tipoRoma.ostia_antica === 'media_jornada' && tipoRoma.tivoli_villas === 'media_jornada', 'tipos', 'Roma: Ostia Antica y Tívoli (3 y 5 h) son de media jornada (lo de siempre: la mañana o la tarde es suya)')
  const lz = leer('data/pipeline_v2/lanzarote.json').excursions.options
  debe(lz.every((o) => tipoDeSalida({ horas: o.duration_hours ?? null, saleDeLaCiudad: true }) === 'dia_entero'), 'tipos', 'Lanzarote: La Graciosa, Fuerteventura e isla de Lobos (otra isla) son de día entero')
  debe(tipoDeSalida({ horas: 3, saleDeLaCiudad: false }) === 'actividad' && tipoDeSalida({ horas: 2.5, saleDeLaCiudad: false }) === 'actividad' && tipoDeSalida({ horas: 7, saleDeLaCiudad: false }) === 'dia_entero', 'tipos', 'un Free Tour, un paseo en barco o una cata en el destino son actividad; más de 6 h, día entero')
  // El día de la excursión de día entero no lleva ninguna parada (Roma, día 4 con el interruptor en «excursión»).
  const plan = planListasTrip({ ...base, hasFreeTour: false, totalDays: 5, dateRangeStartIso: '2027-03-02', diaCuatro: 'excursion' })
  const dExc = plan.days.find((x) => x.isExcursion)
  debe(Boolean(dExc) && (dExc.escritoRows ?? []).length === 0 && (dExc.units ?? []).length === 0, 'excursion', 'Roma: el día de la excursión no lleva ninguna parada')
  // Lanzarote: La Graciosa (DG) sin paradas.
  const DL = findPipelineV2Data('Lanzarote')
  let graciosa = null
  for (let n = 1; n <= 7; n++) {
    const x = buildCocheDay(DL, 'lanzarote', { experiencesPositive: [], totalDays: 7, dayNumber: n, dateRangeStartIso: '2027-03-09', options: { pase: true, zona: 'playa_blanca', coche: 'alquiler' }, buildManualDay: (m) => ({ day_number: m }) })
    if (x?.dia_id === 'DG') graciosa = x
  }
  debe(Boolean(graciosa) && graciosa.stops.length === 0 && graciosa.type === 'excursion', 'excursion', 'Lanzarote: el día de La Graciosa no lleva ninguna parada')
}

/* ───────────── 4. La comida o la cena incluida ───────────── */
console.log('4. La comida o la cena incluida quita la de la app')
{
  const ci = comidaIncluida
  debe(ci({ nombre: 'Paseo en barco con cena al atardecer' }).cena === true, 'incluida-nombre', '«… con cena al atardecer» incluye la cena')
  debe(ci({ nombre: 'Cena con espectáculo' }).cena === true && ci({ nombre: 'Almuerzo incluido' }).comida === true, 'incluida-nombre', '«Cena con espectáculo» y «Almuerzo incluido»')
  debe(ci({ nombre: 'Tour gastronómico', hora: '12:00' }).comida === true && ci({ nombre: 'Tour gastronómico', hora: '20:00' }).cena === true, 'incluida-nombre', '«Tour gastronómico»: antes de las 16:00 es la comida; después, la cena')
  debe(!ci({ nombre: 'Free Tour por Roma' }).comida && !ci({ nombre: 'Free Tour por Roma' }).cena && !ci({ nombre: 'Tour por el Vaticano' }).cena, 'incluida-nombre', 'un Free Tour o un tour por el Vaticano no llevan comida')
  debe(!ci({ nombre: 'Paseo en barco sin cena' }).cena && !ci({ nombre: 'Visita (comida no incluida)' }).comida, 'incluida-nombre', '«sin cena» y «comida no incluida» no cuentan')
  debe(ci({ incluye: 'Barco ida y vuelta a las playas de Papagayo, paella y barra libre' }).comida === true && ci({ incluye: 'Barco ida y vuelta a las playas de Papagayo, paella y barra libre' }).origen === 'ficha', 'incluida-ficha', 'por la ficha del operador (Civitatis): «paella y barra libre» = comida')
  debe(ci({ incluye: ['Barco a La Graciosa y paseo en velero con comida y barra libre'] }).comida === true, 'incluida-ficha', 'por la ficha: «con comida y barra libre»')
  debe(ci({ incluye: 'Entrada al Parque Nacional de Timanfaya y a los Jameos del Agua' }).comida === false, 'incluida-ficha', 'una ficha sin comida no la incluye')
  debe(ci({ texto: 'Su reserva incluye cena de 3 platos a bordo', nombre: 'Paseo en barco' }).cena === true && ci({ texto: 'Su reserva incluye cena de 3 platos a bordo' }).origen === 'archivo', 'incluida-archivo', 'por el archivo que sube el viajero')
  debe(ci({}).comida === false && ci({}).cena === false && ci({}).origen === null, 'incluida-nada', 'si no sabe nada, la comida o la cena sale como siempre')
  const lzCiv = leer('data/dias/lanzarote/_civitatis.json').excursiones
  const ids = lzCiv.filter((e) => ci({ incluye: e.incluye }).comida).map((e) => e.id).sort()
  debe(ids.includes('graciosa_velero') && ids.includes('velero_papagayo') && !ids.includes('lanzarote_completo'), 'incluida-datos', `en los datos de Lanzarote llevan comida: ${ids.join(', ')} (y «comida no incluida» de lanzarote_completo no cuenta)`)
  // En el día que se enseña.
  const d = dia(2, [parada('a1', 'Timanfaya', '09:30', 90)], { meals: [comida('lunch', '13:00'), comida('dinner', '20:00')] })
  const r = ruta([dia(1, []), d])
  const conComida = L.diaConLasReservas(r, [reserva('v1', 'otra', '10:00', { name: 'Velero a Papagayo', incluye: 'paella y barra libre' })], d)
  debe(!conComida.meals.some((m) => m.mealTime === 'lunch') && conComida.meals.some((m) => m.mealTime === 'dinner'), 'incluida-dia', 'excursión con almuerzo → no sale la comida de la app, la cena sale igual')
  const conCena = L.diaConLasReservas(r, [reserva('v2', 'otra', '19:00', { name: 'Paseo en barco con cena al atardecer' })], d)
  debe(conCena.meals.some((m) => m.mealTime === 'lunch') && !conCena.meals.some((m) => m.mealTime === 'dinner'), 'incluida-dia', 'paseo con cena → no sale la cena de la app, la comida sale igual')
  debe(conCena.comidasIncluidas?.cena === true && !conCena.comidasIncluidas?.comida && conComida.comidasIncluidas?.comida === true, 'incluida-dia', 'el día que se enseña dice qué comida está cubierta (DÍAS no pinta el bloque «Hora de cenar»)')
  debe(L.comidaCubiertaPorUnaReserva(r, [reserva('v2', 'otra', '19:00', { name: 'Paseo en barco con cena al atardecer' })], d, 'dinner') === true && L.comidaCubiertaPorUnaReserva(r, [reserva('v2', 'otra', '19:00', { name: 'Paseo en barco con cena al atardecer' })], d, 'lunch') === false, 'incluida-dia', '«Comer cerca de ti» sabe qué comida está cubierta')
  const libre = L.diaConLasReservas(r, [reserva('v3', 'otra', '19:00', { name: 'Taller de cerámica' })], d)
  debe(libre.meals.length === 2, 'incluida-dia', 'una reserva que no incluye comida no quita ninguna')
}

/* ───────────── 5. El caso de Eric: paseo en barco con cena a las 19:00 ───────────── */
console.log('5. Paseo en barco con cena al atardecer a las 19:00')
{
  const barco = reserva('b1', 'otra', '19:00', { name: 'Paseo en barco con cena al atardecer', lugar: 'Puerto' })
  const stops = [parada('a1', 'Mañana A', '09:30', 90), parada('a2', 'Mañana B', '11:15', 60), parada('a3', 'Tarde C', '15:00', 60), parada('a4', 'Tarde D', '17:00', 60), parada('a5', 'Tarde E', '17:45', 45), parada('a6', 'Noche F', '19:45', 45)]
  const d2 = dia(2, stops, { meals: [comida('lunch', '13:00'), comida('dinner', '20:00')] })
  const r = ruta([dia(1, [parada('z1', 'Otro 1', '10:00', 60)]), d2, dia(3, [parada('y1', 'Otro 2', '10:00', 60)])])
  const act = L.reservasDelDia(r, [barco], d2)[0]
  debe(act?.incluida.cena === true && act.conFin === false, 'barco', 'la actividad lleva la cena incluida y no tiene hora de fin')
  const sobran = L.paradasQueNoCaben(d2, act).map((s) => s.name)
  // 19:00 − 15 min − 20 min de trayecto = 18:25: la última tiene que acabar antes. D acaba a las 18:00 (cabe); E acaba a las 18:30 (no); F es después (con la cena incluida, nada más).
  debe(sobran.join('|') === 'Tarde E|Noche F', 'barco', `la última parada acaba con tiempo para llegar al puerto: sobran ${sobran.join(', ')} (E acabaría a las 18:30 y F va después)`)
  const dEnsenado = L.diaConLasReservas(r, [barco], d2)
  debe(!dEnsenado.meals.some((m) => m.mealTime === 'dinner') && dEnsenado.meals.some((m) => m.mealTime === 'lunch'), 'barco', 'a las 19:00 el paseo y desde ahí nada más: ni la cena de la app; por la mañana y a mediodía, las paradas y la comida normales')
  const conFin = reserva('b2', 'otra', '19:00', { name: 'Paseo en barco con cena al atardecer', returnTime: '21:30' })
  const actConFin = L.reservasDelDia(r, [conFin], d2)[0]
  debe(actConFin.conFin === true && actConFin.fin === toMin('21:30'), 'barco', 'con la hora de fin de la reserva, acaba a las 21:30 («Vuelta a tu alojamiento» detrás)')
  // Lo que no cabía, al mejor día donde quepa, no a pendientes.
  const ids = new Set(L.paradasQueNoCaben(d2, act).map((s) => s.id))
  const next = { ...d2, stops: d2.stops.filter((s) => !ids.has(s.id)), spareStops: d2.stops.filter((s) => ids.has(s.id)).map((s) => ({ ...s, time: '', spareReason: 'No cabe hoy: Paseo en barco con cena al atardecer a las 19:00. Lo tienes en Lugares pendientes para otro día.' })) }
  const res = await L.cambioMinimo(r, [{ dayId: 'd2', dayNumber: 2, next, movidas: [] }], { hayLlegada: false, hayVuelta: false, enCoche: true, hoy: '2020-01-01' })
  const nuevo2 = res.find((x) => x.dayId === 'd2')?.next
  const enOtro = res.filter((x) => x.dayId !== 'd2').flatMap((x) => x.next.stops.map((s) => s.name))
  debe((nuevo2?.spareStops ?? []).length === 0 && enOtro.includes('Tarde E') && enOtro.includes('Noche F'), 'barco', `lo que no cabía va a otro día (${enOtro.filter((n) => /Tarde E|Noche F/.test(n)).join(', ')}) y no a pendientes`)
  debe(nuevo2?.stops.map((s) => s.name).join('|') === 'Mañana A|Mañana B|Tarde C|Tarde D', 'barco', 'el resto del día se queda como estaba')
  const acomodar = fs.readFileSync('src/lib/acomodarActividad.ts', 'utf8')
  debe(/ponerDiasAdaptados\(/.test(acomodar) && /cambioMinimo\(/.test(acomodar), 'barco', 'acomodarElDiaALaActividad usa cambioMinimo y un solo aviso con [Deshacer] (ponerDiasAdaptados)')
  debe(/acomodarElDiaALaActividad\(reserva\.id\)/.test(fs.readFileSync('src/components/route/reservas/HojaReservaExtra.tsx', 'utf8')), 'barco', 'se llama al guardar la reserva')
  { const dp = fs.readFileSync('src/components/route/dayDetail/DayDetailPanel.tsx', 'utf8'); debe(dp.includes('day.comidasIncluidas?.cena') && dp.includes('day.comidasIncluidas?.comida'), 'barco', 'DÍAS no pinta «Hora de comer» ni «Hora de cenar» si la reserva ya lleva esa comida') }
  debe(/Vuelta a tu alojamiento/.test(fs.readFileSync('src/components/route/hoy/v2/TarjetaDeTransporteHoy.tsx', 'utf8')), 'barco', 'la tarjeta dice «Vuelta a tu alojamiento» cuando la reserva trae hora de fin')
}

/* ───────────── 6. Los fallos del probador ───────────── */
console.log('6. Lanzarote y Roma con vuelo a las 15:30 y a las 17:30')
{
  const cocheTs = fs.readFileSync('src/components/route/dayDetail/CocheDelDia.tsx', 'utf8')
  const cocheJs = fs.readFileSync('server/engine/cocheDay.js', 'utf8')
  debe(!/posiblemente ya esté cerrado/.test(cocheTs + cocheJs), 'teguise', 'la nota de lo quitado ya no dice «posiblemente ya esté cerrado» (un pueblo no cierra)')
  debe(/day\.stops\.length > 0 \|\| esDiaDeExcursion\(day\)/.test(cocheTs), 'cabecera', 'un día sin paradas (que no es de excursión) no lleva la cabecera de la ida')
  debe(/datosDeVueltaBase/.test(fs.readFileSync('src/components/route/dayDetail/DayDetailPanel.tsx', 'utf8')) && /sinTrayecto=/.test(fs.readFileSync('src/components/route/dayDetail/DayDetailPanel.tsx', 'utf8')), 'una-cuenta', 'DÍAS usa la hora de salir del motor de coche y un solo trayecto al aeropuerto')
  // El motor de coche: el día de vuelta no repite sitios de otros días y no se queda vacío.
  const DL = findPipelineV2Data('Lanzarote')
  const mk = (n, h, vistos) => buildCocheDay(DL, 'lanzarote', { experiencesPositive: ['imprescindibles'], totalDays: 6, dayNumber: n, dateRangeStartIso: '2027-03-07', options: { pase: true, zona: 'playa_blanca', coche: 'alquiler', vuelta: { hora: h, modo: 'flight' }, vistos }, buildManualDay: (m) => ({ day_number: m }) })
  for (const h of ['15:30', '17:30']) {
    const vistos = ['Fundación César Manrique', 'Jardín de Cactus', 'Teguise (villa)', 'Castillo de Santa Bárbara', 'Casa-Museo del Campesino', 'Las Grietas (Montaña Blanca)', 'LagOmar', 'Castillo de San José']
    const v = mk(6, h, vistos)
    debe(v.stops.length > 0 && !v.stops.some((s) => vistos.includes(s.place_name)), 'lz-vuelta', `Lanzarote ${h}: el día de vuelta se rellena con lo que no se ha visto (${v.stops.map((s) => s.place_name).join(', ')})`)
    debe(v.coche.ida.destino && v.coche.ida.minutos > 0, 'lz-vuelta', `Lanzarote ${h}: la cabecera de la ida es la de su primera parada (${v.coche.ida.minutos} min · ${v.coche.ida.km} km)`)
    const horasOk = v.stops.every((s, i) => i === 0 || toMin(s.suggested_time) >= toMin(v.stops[i - 1].suggested_time))
    debe(horasOk, 'lz-vuelta', `Lanzarote ${h}: las horas van en orden`)
  }
}
{
  // El probador en node contra la API (la misma generación y el mismo botón Reorganizar): último día de Lanzarote y de Roma.
  const prueba = (destino, salida) => spawnSync(process.execPath, ['scripts/destino/_v87_probar.mjs', destino, salida, '14:00'], { encoding: 'utf8', timeout: 280000 })
  let apiViva = true
  try { await fetch('http://localhost:8787/api/destinos-curados', { signal: AbortSignal.timeout(5000) }) } catch { apiViva = false }
  debe(apiViva, 'api', 'la API de la app está encendida en 8787 (hace falta para las partes del probador)')
  if (apiViva) {
    for (const destino of ['Lanzarote', 'Roma']) {
      for (const h of ['15:30', '17:30']) {
        const r = prueba(destino, h)
        const sal = (r.stdout ?? '').split(/\r?\n/)
        const ultimo = sal.find((l) => l.startsWith('ULTIMO')) ?? ''
        const reales = ultimo.replace(/^.*paradas:\s*/, '').replace(/\scomidas:.*$/, '').split('|').map((x) => x.trim()).filter(Boolean)
        const visitas = reales.filter((x) => !/Desayuno/.test(x) && !/\(camino\)/.test(x))
        debe(visitas.length > 0, 'probador', `${destino} ${h}: el último día lleva visitas de verdad (no «0 paradas» con un desayuno): ${reales.join(' | ')}`)
        debe(!reales.some((x) => /\(camino\)/.test(x)) || visitas.length > 0, 'probador', `${destino} ${h}: ningún «de camino» suelto`)
        if (destino === 'Lanzarote') {
          const coche = sal.find((l) => l.startsWith('COCHE')) ?? ''
          debe(visitas.length === 0 || !/"ida":\[0,/.test(coche), 'probador', `Lanzarote ${h}: la cabecera de la ida es de una parada que sí está (${coche.slice(0, 80)})`)
        }
      }
    }
  }
}

/* ───────────── 7. lanzaroteDatos.mjs no pierde lo hecho a mano ───────────── */
console.log('7. Regenerar los datos de Lanzarote en una copia: «Atardecer en El Golfo» y lo demás se quedan')
{
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'v87copia-'))
  const copiar = (de, a) => fs.cpSync(de, path.join(T, a), { recursive: true })
  fs.mkdirSync(path.join(T, 'scripts/destino'), { recursive: true })
  fs.mkdirSync(path.join(T, 'docs/destinos'), { recursive: true })
  copiar('data', 'data'); copiar('shared', 'shared'); copiar('docs/destinos/lanzarote', 'docs/destinos/lanzarote')
  fs.copyFileSync('scripts/destino/lanzaroteDatos.mjs', path.join(T, 'scripts/destino/lanzaroteDatos.mjs'))
  fs.copyFileSync('package.json', path.join(T, 'package.json'))
  const ARCHIVOS = ['data/pipeline_v2/lanzarote.json', 'data/dias/lanzarote/listas.json', 'data/dias/lanzarote/_destino.json', 'data/dias/lanzarote/_mapa.json', 'data/dias/lanzarote/_entradas.json']
  // Se borran los cinco archivos de la copia y se regeneran desde los documentos: lo hecho a mano tiene que volver SOLO, de _a_mano.json.
  for (const f of ARCHIVOS) if (!/_mapa/.test(f)) fs.rmSync(path.join(T, f)) // (_mapa.json guarda por sí solo la portada que ya tiene: el script la lee del archivo)
  const r = spawnSync(process.execPath, ['scripts/destino/lanzaroteDatos.mjs'], { cwd: T, encoding: 'utf8' })
  debe(r.status === 0, 'regenerar', `el script regenera sin error (código ${r.status})`)
  const canon = (x) => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v))
  for (const f of ARCHIVOS) debe(canon(leer(path.join(T, f))) === canon(leer(f)), 'regenerar', `${f}: regenerado desde cero queda IGUAL que el de hoy`)
  const listas = leer(path.join(T, 'data/dias/lanzarote/listas.json'))
  const golfo = listas.dias.D1.partes.unica.tarde.filter((x) => x.titulo === 'Atardecer en El Golfo')
  debe(golfo.length === 1 && golfo[0].hasta_atardecer === true, 'regenerar', 'la fila «Atardecer en El Golfo» sigue en el día 1')
  // Una fila nueva a mano, sin registrar: el script no la borra (se para y lo dice).
  const rutaListas = path.join(T, 'data/dias/lanzarote/listas.json')
  const antes = fs.readFileSync(rutaListas, 'utf8')
  const mod = JSON.parse(antes)
  mod.dias.D2.partes.unica.tarde.push({ tipo: 'parada', lugar: 'Fila a mano de prueba', modo: null, doc: 'Fila a mano de prueba', min: 20 })
  fs.writeFileSync(rutaListas, `${JSON.stringify(mod, null, 1)}\n`)
  const protegido = spawnSync(process.execPath, ['scripts/destino/lanzaroteDatos.mjs'], { cwd: T, encoding: 'utf8' })
  debe(protegido.status !== 0 && /no están en/.test(protegido.stderr), 'regenerar', 'una fila nueva hecha a mano y sin registrar NO se borra: el script se para y lo dice')
  debe(JSON.parse(fs.readFileSync(rutaListas, 'utf8')).dias.D2.partes.unica.tarde.some((x) => x.lugar === 'Fila a mano de prueba'), 'regenerar', 'y el archivo se queda como estaba')
  const registro = spawnSync(process.execPath, ['scripts/destino/lanzaroteDatos.mjs', '--registrar'], { cwd: T, encoding: 'utf8' })
  const otraVez = spawnSync(process.execPath, ['scripts/destino/lanzaroteDatos.mjs'], { cwd: T, encoding: 'utf8' })
  debe(registro.status === 0 && otraVez.status === 0 && JSON.parse(fs.readFileSync(rutaListas, 'utf8')).dias.D2.partes.unica.tarde.some((x) => x.lugar === 'Fila a mano de prueba'), 'regenerar', 'con --registrar, la fila nueva queda apuntada en _a_mano.json y sobrevive a regenerar')
  fs.rmSync(T, { recursive: true, force: true })
}

console.log(`\nV87: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
void execFileSync
void FREE_TOUR_HORAS
