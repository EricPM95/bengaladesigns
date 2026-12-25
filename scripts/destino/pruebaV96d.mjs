// V96d · REVISIÓN DE TODOS LOS LOGROS: un caso por cada regla del punto 2 del prompt (docs/dias/PROMPT_TANDA_V96d.md).
//   node scripts/destino/pruebaV96d.mjs
// Sin Chrome ni Supabase: el cerebro (motor.js) y el servicio con un repo en memoria (el de la V91). Nada toca producción.
//   A. Lo que se gana «al acabar el viaje» no se gana antes.
//   B. En un viaje de prueba, o con el día de prueba de HOY sin usar, no se gana lo que no toca.
//   C. Lo que va por fecha (fundador, edición del año, Primeras huellas, madrugador…) mira la fecha buena.
//   D. El administrador y el «Modo viajes de prueba» no dan logros a un viajero normal.
//   E. Nada se gana dos veces.
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { calcular, hechosQueCuentan, momentoDeLaHora } from '../../server/logros/motor.js'
import { evaluarVisto, evaluarFoto } from '../../server/logros/fotos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { viajesAcabados } from '../../server/logros/exp.js'
import { puedeGanarLogros } from '../../server/logros/pase.js'
import { modoPruebasDe, esAdmin, registrarRutasLogros } from '../../server/logros/rutas.js'
import { sinExclusivosApagados, edicionesDelAnio } from '../../server/logros/exclusivos.js'
import { kmPorViaje } from '../../shared/logros/kilometros.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}

const datos = cargarDatos()
const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
const CUENTA = { alta_cuenta: '2026-10-01T00:00:00Z', salida: '2026-11-01' }
const claves = (items, logro) => [...items.values()].filter((x) => x.logro === logro).map((x) => `${x.destino}|${x.escalon}`).sort()
const tiene = (items, logro, destino = null, escalon = null) => [...items.values()].some((x) => x.logro === logro && (destino == null || x.destino === destino) && (escalon == null || String(x.escalon) === String(escalon)))

const SITIOS = ['coliseo', 'foro_romano_y_palatino', 'fontana_de_trevi', 'panteon']
const viaje = (id, destino, inicio, fin, extra = {}) => ({ id, destino, inicio, fin, con_quien: 'pareja', dias: [], ...extra })
const hecho = (id, trip, destino, sitio, instante, extra = {}) => ({ id, tipo: 'visto', trip_id: trip, destino, sitio, stop_id: id, instante, recibido_en: instante, ubic: 'cerca', valido: true, ...extra })
const foto = (id, trip, destino, sitio, instante, extra = {}) => hecho(id, trip, destino, sitio, instante, { tipo: 'foto', ...extra })

/* ───────────── A. «Al acabar el viaje» ───────────── */
console.log('A. Lo que se gana al acabar el viaje no se gana antes')
{
  const ruta = (inicio, fin) => ({ id: 'x', destination: 'Roma', answers: { dateRange: { start: inicio, end: fin }, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.39, lng: 2.17 }, countryCode: 'ES' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 's1', name: 'Coliseo', coordinates: { lat: 41.89, lng: 12.49 } }] }] })
  // A1. La vuelta al mundo: solo viajes acabados.
  debe(kmPorViaje([{ id: 'a', route: ruta('2026-12-05', '2026-12-12') }], '2026-12-08').length === 0, 'A1-vuelta-en-curso', 'un viaje en curso no suma kilómetros')
  debe(kmPorViaje([{ id: 'a', route: ruta('2026-12-01', '2026-12-05') }], '2026-12-08').length === 1, 'A1-vuelta-acabado', 'uno acabado sí')
  const km = calcular({ datos, hechos: [], viajes: {}, cuenta: CUENTA, ahora: '2026-12-08T10:00:00Z', km: [] })
  debe(!tiene(km, 'viajero:vuelta_al_mundo'), 'A1-vuelta-sin-km', 'sin kilómetros de viajes acabados, el motor no da «La vuelta al mundo»')

  // A2. El fotógrafo: no antes del último día; al acabar el viaje, UNA vez, con el aviso de viaje acabado (antes no salía nunca).
  const v = viaje('t1', 'roma', '2026-11-20', '2026-11-24')
  const hs = SITIOS.slice(0, 3).map((s, i) => foto(`f${i}`, 't1', 'roma', s, `2026-11-2${1 + i}T10:00:00Z`))
  const durante = calcular({ datos, hechos: hs, viajes: { t1: v }, cuenta: CUENTA, ahora: '2026-11-23T10:00:00Z' })
  const despuesDelFin = calcular({ datos, hechos: hs, viajes: { t1: v }, cuenta: CUENTA, ahora: '2026-11-25T10:00:00Z' })
  const ultimoDia = calcular({ datos, hechos: hs, viajes: { t1: v }, cuenta: CUENTA, ahora: '2026-11-24T22:00:00Z' })
  debe(!tiene(durante, 'viajero:el_fotografo'), 'A2-fotografo-durante', 'El fotógrafo no se gana durante el viaje')
  debe(!tiene(ultimoDia, 'viajero:el_fotografo'), 'A2-fotografo-ultimo-dia', 'ni el último día')
  debe(tiene(despuesDelFin, 'viajero:el_fotografo'), 'A2-fotografo-despues', 'sí con el último día ya pasado')

  const e = repoEnMemoria()
  const ruta2 = { ...ruta('2026-11-20', '2026-11-24'), answers: { ...ruta('2026-11-20', '2026-11-24').answers } }
  e.e.viajes.push({ id: 't1', route: ruta2, traveler_id: 'u1', es_duo: false })
  for (const h of hs) e.e.hechos.push({ user_id: 'u1', deshecho_en: null, ...h, inicio: v.inicio, fin: v.fin })
  const servicio = crearServicioLogros({ repo: e, datos, catalogos, ahora: () => new Date('2026-11-26T10:00:00Z'), azar: () => 0, cobro: false })
  const r = await servicio.viajeAcabado('u1', { trip_id: 't1', cerrado: false })
  debe(r.ok && r.nuevos.some((m) => m.tipo === 'viajero' && m.logro === 'el_fotografo'), 'A2-fotografo-al-acabar', `al avisar de que el viaje ha acabado sale «El fotógrafo» (${r.nuevos?.map((m) => m.tipo + ':' + (m.logro ?? ''))})`)
  const otra = await servicio.viajeAcabado('u1', { trip_id: 't1', cerrado: false })
  debe(otra.ok && !otra.nuevos.some((m) => m.logro === 'el_fotografo'), 'A2-fotografo-una-vez', 'y no vuelve a salir')
  debe(e.e.logros.filter((l) => l.logro === 'viajero:el_fotografo').length === 1, 'A2-fotografo-guardado', 'queda guardado una sola vez')

  // A3. La EXP de «viaje acabado» no cuenta un viaje en curso (ni uno con menos de 3 paradas vistas).
  const vs = { t1: v }
  debe(viajesAcabados({ datos, hechos: hs, viajes: vs, ahora: '2026-11-23T10:00:00Z' }).length === 0, 'A3-exp-en-curso', 'la EXP de viaje acabado no cuenta un viaje en curso')
  debe(viajesAcabados({ datos, hechos: hs, viajes: vs, ahora: '2026-11-26T10:00:00Z' }).length === 1, 'A3-exp-acabado', 'y sí uno acabado con 3 paradas vistas')
  debe(viajesAcabados({ datos, hechos: hs.slice(0, 2), viajes: vs, ahora: '2026-11-26T10:00:00Z' }).length === 0, 'A3-exp-dos-paradas', 'pero no con 2 paradas')

  // A4. Cerrar a mano antes del último día cuenta para los km (diseño V86b) pero un viaje que no ha empezado no.
  debe(kmPorViaje([{ id: 'a', route: ruta('2026-12-05', '2026-12-12'), cerrado: true }], '2026-12-08').length === 1, 'A4-cerrado', 'cerrado a mano, un viaje empezado cuenta')
  debe(kmPorViaje([{ id: 'a', route: ruta('2026-12-15', '2026-12-20'), cerrado: true }], '2026-12-08').length === 0, 'A4-sin-empezar', 'uno que no ha empezado no cuenta aunque se «cierre»')
}

/* ───────────── B. Viaje de prueba / día de prueba de HOY ───────────── */
console.log('B. El día de prueba de HOY y el viaje de prueba')
{
  const prueba = { estado: 'pendiente', trip_id: 't1', fecha: '2026-12-10' }
  const pase = (p) => puedeGanarLogros({ cobro: true, destino: 'roma', tripId: 't1', fecha: p.fecha ?? '2026-12-10', pases: p.pases ?? [], prueba: p.prueba ?? prueba })
  debe(pase({}).puede === true && pase({}).motivo === 'dia_de_prueba', 'B1-dia-de-prueba', 'sin pase, el día de prueba da logros')
  debe(pase({ fecha: '2026-12-11' }).puede === false && pase({ fecha: '2026-12-11' }).motivo === 'sin_pase', 'B1-otro-dia', 'sin pase, otro día NO')
  debe(pase({ prueba: { ...prueba, trip_id: 'otro' } }).puede === false, 'B1-otro-viaje', 'ni en otro viaje')
  debe(pase({ prueba: { estado: 'gastada', trip_id: 't1', fecha: '2026-12-10' }, fecha: '2026-12-12' }).motivo === 'prueba_ya_usada', 'B1-gastada', 'con la prueba ya gastada, otro día: prueba_ya_usada')
  debe(pase({ pases: [{ destino: 'Roma' }], fecha: '2026-12-20' }).puede === true, 'B1-con-pase', 'con el pase del destino, siempre')
  debe(pase({ pases: [{ destino: 'Lanzarote' }], fecha: '2026-12-20' }).puede === false, 'B1-pase-otro-destino', 'el pase de otro destino no vale')
  debe(puedeGanarLogros({ cobro: false, destino: 'roma', tripId: 't1', fecha: '2026-12-20', prueba: null }).puede === true, 'B1-cobro-apagado', 'con el cobro apagado todo está abierto (hoy)')

  // B2. Por el servicio, con el cobro encendido y sin pase: ni un Visto, ni un Dorado, ni un sitio único fuera del día de prueba; y sin usar HOY no se gasta nada raro.
  const e = repoEnMemoria()
  e.e.viajes.push({ id: 't1', traveler_id: 'u1', es_duo: false, route: { id: 't1', destination: 'Roma', answers: { dateRange: { start: '2026-12-08', end: '2026-12-12' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }] }, { id: 'd2', dayNumber: 2, city: 'Roma', stops: [{ id: 'b', name: 'Fontana de Trevi' }] }] } })
  const gastos = []
  e.pasesDe = async () => []
  e.pruebaDe = async () => gastos[0] ?? null
  e.guardarPrueba = async (_u, f) => { gastos.push({ ...f, gastada_en: f.gastada_en }) }
  const reloj = { ahora: new Date('2026-12-08T10:00:00Z') }
  const servicio = crearServicioLogros({ repo: e, datos, catalogos, ahora: () => reloj.ahora, azar: () => 0, cobro: true })
  // Mediodía de otro día (13 h) para no tocar la pregunta de las 12:00 el primer día: el primer Visto real gasta la prueba el día 1.
  const v1 = await servicio.visto('u1', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T09:00:00Z', ubicacion: { lat: 41.8902, lng: 12.4922, precision: 10 } })
  debe(v1.ok && v1.cuenta === true && gastos.length === 1 && gastos[0].fecha === '2026-12-08', 'B2-primer-visto-gasta', `el primer Visto en el día de prueba da logros y gasta la prueba (${JSON.stringify(v1.motivo ?? 'ok')})`)
  reloj.ahora = new Date('2026-12-09T10:00:00Z')
  const v2 = await servicio.visto('u1', { trip_id: 't1', sitio: 'fontana_de_trevi', stop_id: 'b', instante: '2026-12-09T09:00:00Z', ubicacion: { lat: 41.9009, lng: 12.4833, precision: 10 } })
  debe(v2.ok && v2.cuenta === false && v2.motivo === 'prueba_ya_usada', 'B2-otro-dia-no', `otro día, sin pase, la prueba ya gastada: no da nada (${v2.motivo})`)
  // (V117c §1) Sin pase el Visto se apunta, pero marcado `sin_pase`: cuenta para el sello y los km, nunca para los logros.
  debe(e.e.hechos.filter((h) => h.sitio === 'fontana_de_trevi').length === 1 && e.e.hechos.filter((h) => h.sitio === 'fontana_de_trevi').every((h) => String(h.motivo).startsWith('sin_pase')), 'B2-no-guarda', 'el Visto sin pase no se guarda como «sin_pase»')
  const d2 = await servicio.dorado('u1', { trip_id: 't1', id: 'pasquino', ubicacion: { lat: 41.897715, lng: 12.472308, precision: 10 }, modo: 'boton', instante: '2026-12-09T10:00:00Z' })
  debe(d2.cuenta === false && d2.motivo === 'prueba_ya_usada', 'B2-dorado', `un Dorado fuera del día de prueba tampoco (${d2.motivo})`)
  const u2 = await servicio.visto('u1', { trip_id: 't1', sitio: 'pompeya', nombre: 'Pompeya', instante: '2026-12-09T09:00:00Z', ubicacion: { lat: 40.7497, lng: 14.4869, precision: 10 } })
  debe(!(u2.nuevos ?? []).some((m) => m.tipo === 'sitio_unico'), 'B2-unico', 'ni un sitio único (Pompeya) fuera del día de prueba')

  // B3. Un Visto SIN ubicación no gana la gema (hace falta ubicación o foto); un Visto lejos del sitio, nada.
  const e3 = repoEnMemoria()
  e3.e.viajes.push({ id: 't1', traveler_id: 'u1', es_duo: false, route: { id: 't1', destination: 'Roma', answers: { dateRange: { start: '2026-12-08', end: '2026-12-12' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }] }] } })
  const s3 = crearServicioLogros({ repo: e3, datos, catalogos, ahora: () => new Date('2026-12-08T10:00:00Z'), azar: () => 0, cobro: false })
  const sinGps = await s3.visto('u1', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T09:00:00Z' })
  debe(sinGps.cuenta === true && !(sinGps.nuevos ?? []).some((m) => m.tipo === 'suma'), 'B3-sin-ubicacion', 'un Visto sin ubicación no da la gema')
  const lejos = await s3.visto('u1', { trip_id: 't1', sitio: 'fontana_de_trevi', stop_id: 'b', instante: '2026-12-08T09:00:00Z', ubicacion: { lat: 40.0, lng: 14.0, precision: 10 } })
  debe(lejos.cuenta === false && lejos.motivo === 'lejos', 'B3-lejos', 'un Visto lejos del sitio no cuenta')
}

/* ───────────── C. Lo que va por fecha ───────────── */
console.log('C. Lo que va por fecha mira la fecha buena')
{
  const calc = (hechos, viajes, extra = {}) => calcular({ datos, hechos, viajes, cuenta: CUENTA, ahora: '2030-01-01T00:00:00Z', ...extra })
  // C1. Un hecho fuera de las fechas del viaje, o recibido pasados 30 días, no cuenta.
  const v = viaje('t1', 'roma', '2026-11-20', '2026-11-24')
  const fuera = [hecho('a', 't1', 'roma', 'coliseo', '2026-11-19T10:00:00Z'), hecho('b', 't1', 'roma', 'coliseo', '2026-11-25T10:00:00Z'), hecho('c', 't1', 'roma', 'coliseo', '2026-11-22T10:00:00Z', { recibido_en: '2026-12-30T10:00:00Z' })]
  debe(hechosQueCuentan(fuera, { t1: v }, datos).length === 0, 'C1-fuera-de-fechas', 'antes del inicio, después del fin o recibido pasados 30 días: no cuenta')
  debe(hechosQueCuentan([hecho('d', 't1', 'roma', 'coliseo', '2026-11-22T10:00:00Z', { recibido_en: '2026-12-24T10:00:00Z' })], { t1: v }, datos).length === 1, 'C1-dentro-de-plazo', 'dentro de las fechas y del plazo: sí')
  // C2. Viajero fundador: el primer año desde la salida de la app, mirando la fecha del hecho y el alta de la cuenta.
  const f = (hechos, cuenta) => tiene(calc(hechos, { t1: v }, { cuenta }), 'viajero:fundador')
  const h22 = [hecho('a', 't1', 'roma', 'coliseo', '2026-11-22T10:00:00Z')]
  debe(f(h22, { alta_cuenta: '2026-10-01T00:00:00Z', salida: '2026-11-01' }) === true, 'C2-fundador-dentro', 'fundador: viaja dentro del primer año')
  debe(f(h22, { alta_cuenta: '2026-10-01T00:00:00Z', salida: '2026-11-23' }) === false, 'C2-fundador-antes-de-la-salida', 'no si el viaje es ANTES de la salida de la app')
  debe(f(h22, { alta_cuenta: '2027-12-30T00:00:00Z', salida: '2026-11-01' }) === false, 'C2-fundador-alta-tarde', 'no si la cuenta se creó pasado el primer año')
  debe(f(h22, { alta_cuenta: '2026-10-01T00:00:00Z', salida: '2025-01-01' }) === false, 'C2-fundador-pasado-el-ano', 'no si el viaje es pasado el primer año')
  debe(f(h22, { alta_cuenta: '2026-10-01T00:00:00Z', salida: null }) === false, 'C2-fundador-sin-salida', 'y sin fecha de salida de la app, nadie')
  // C3. Edición del año: UN destino por año (Roma 2027); la fecha es la del hecho (el viaje).
  const vr27 = viaje('r27', 'roma', '2027-03-10', '2027-03-14')
  const vl27 = viaje('l27', 'lanzarote', '2027-05-10', '2027-05-14')
  const hs = [hecho('h1', 'r27', 'roma', 'coliseo', '2027-03-10T10:00:00Z'), hecho('h2', 'l27', 'lanzarote', 'montanas_del_fuego', '2027-05-10T10:00:00Z'), hecho('h3', 't1', 'roma', 'coliseo', '2026-11-22T10:00:00Z')]
  const crudo = calc(hs, { r27: vr27, l27: vl27, t1: v })
  const ed = (x, ediciones = edicionesDelAnio(null)) => claves(sinExclusivosApagados(x, [], new Set(), ediciones), 'viajero:edicion_anio').join()
  debe(claves(crudo, 'viajero:edicion_anio').join() === 'lanzarote|2027,roma|2026,roma|2027', 'C3-crudo', 'el motor sin filtrar da una por destino y año (lo filtra el servicio)')
  debe(ed(crudo) === 'roma|2027', 'C3-solo-roma-2027', `con el defecto, solo «Roma 2027» (${ed(crudo)}): ni 2026 ni Lanzarote`)
  debe(ed(crudo, edicionesDelAnio({ 2026: 'roma' })) === 'roma|2026,roma|2027', 'C3-2026-si-se-elige', 'Roma 2026 solo existe si Eric elige 2026 en el Panel')
  debe(ed(crudo, edicionesDelAnio({ 2027: 'lanzarote' })) === 'lanzarote|2027', 'C3-eleccion', 'y si Eric elige Lanzarote para 2027, solo Lanzarote')
  debe(claves(sinExclusivosApagados(crudo, [], new Set(['lanzarote|viajero:edicion_anio|2026'.split('|').join('|')]), edicionesDelAnio(null)), 'viajero:edicion_anio').length >= 1, 'C3-ok', 'sanidad')
  const guardadoDeAntes = new Set([`roma|viajero:edicion_anio|2026`, `lanzarote|viajero:edicion_anio|2027`])
  debe(ed(crudo) !== '' && claves(sinExclusivosApagados(crudo, [], guardadoDeAntes, edicionesDelAnio(null)), 'viajero:edicion_anio').join() === 'lanzarote|2027,roma|2026,roma|2027', 'C3-lo-guardado-se-queda', 'lo que ya estaba guardado de antes se conserva')
  // C3b. Cómo se pudieron ganar «Roma 2026» y «Lanzarote 2026»: el año de la edición es el de la FECHA DEL HECHO (hoy, en el modo de pruebas), no el del viaje (2027).
  // Hasta la V96b el motor daba la edición a todos los destinos y años; el administrador, con el modo de pruebas, hacía Vistos «hoy» (2026) en un viaje de 2027 en Roma y en Lanzarote.
  const pruebasHoy = [hecho('p1', 'r27', 'roma', 'coliseo', '2026-12-08T10:00:00Z', { motivo: 'modo_pruebas' }), hecho('p2', 'l27', 'lanzarote', 'montanas_del_fuego', '2026-12-08T10:00:00Z', { motivo: 'modo_pruebas' })]
  const dePrueba = calc(pruebasHoy, { r27: vr27, l27: vl27 })
  // (V97a, cambiado a propósito) Así se ganaban «Roma 2026» y «Lanzarote 2026»; ahora el modo de pruebas NO da la edición del año (pruebaV97a, punto 4).
  debe(claves(dePrueba, 'viajero:edicion_anio').join() === '', 'C3b-como-se-ganaron', '(V97a) un Visto de hoy (2026) en el modo de pruebas, en un viaje de 2027, ya no da la edición del año (antes daba «Roma 2026» y «Lanzarote 2026»)')
  debe(ed(dePrueba) === '', 'C3b-ya-no', 'hoy esas dos no se ganan nuevas: la edición de 2026 no existe (solo Roma 2027)')
  // C4. Primeras huellas: solo Roma (Lanzarote no tiene), y solo los primeros 100.
  const p = (orden, destino = 'roma') => tiene(calc([hecho('a', 't1', 'roma', 'coliseo', '2026-11-22T10:00:00Z')], { t1: v }, { pionero: { [destino]: orden } }), 'viajero:pionero', 'roma')
  debe(p(100) === true && p(101) === false, 'C4-pionero-limite', 'Primeras huellas: el 100 sí, el 101 no')
  const vl = viaje('l1', 'lanzarote', '2026-11-20', '2026-11-24')
  debe(!tiene(calc([hecho('a', 'l1', 'lanzarote', 'montanas_del_fuego', '2026-11-22T10:00:00Z')], { l1: vl }, { pionero: { lanzarote: 1 } }), 'viajero:pionero'), 'C4-pionero-lanzarote', 'Lanzarote no tiene Primeras huellas (apagado en sus datos)')
  // C5. Fechas concretas (Navidad, Nochevieja): la fecha local del hecho.
  const vn = viaje('n1', 'roma', '2026-12-23', '2026-12-26')
  const nav = (dia) => tiene(calc([hecho('a', 'n1', 'roma', 'coliseo', `2026-12-${dia}T10:00:00Z`)], { n1: vn }), 'viajero:navidad_fuera')
  debe(nav('23') === false && nav('24') === true && nav('25') === true && nav('26') === false, 'C5-navidad', 'Navidad fuera: solo el 24 y el 25')
  const vnv = viaje('n2', 'roma', '2026-12-30', '2027-01-02')
  const nochev = (inst) => tiene(calc([hecho('a', 'n2', 'roma', 'coliseo', inst)], { n2: vnv }), 'viajero:nochevieja_fuera')
  debe(nochev('2026-12-31T10:00:00Z') === true && nochev('2026-12-30T10:00:00Z') === false, 'C5-nochevieja', 'Nochevieja: solo el 31')
  // C6. Madrugador y Nocturno: por la hora LOCAL del destino (Roma, invierno: UTC+1).
  const m = (utc) => { const l = new Date(utc); return momentoDeLaHora({ minutos: ((l.getUTCHours() + 1) % 24) * 60 + l.getUTCMinutes(), mes: 11 }, datos.ajustes) }
  debe(m('2026-11-22T06:59:00Z') === 'madrugador' && m('2026-11-22T07:00:00Z') === null, 'C6-madrugador', 'Madrugador: antes de las 8:00 locales (07:59 sí, 08:00 no)')
  debe(momentoDeLaHora({ minutos: 22 * 60, mes: 7 }, datos.ajustes) === 'nocturno' && momentoDeLaHora({ minutos: 21 * 60 + 59, mes: 7 }, datos.ajustes) === null, 'C6-nocturno-verano', 'Nocturno en verano: desde las 22:00')
  debe(momentoDeLaHora({ minutos: 19 * 60, mes: 12 }, datos.ajustes) === 'nocturno' && momentoDeLaHora({ minutos: 18 * 60 + 59, mes: 12 }, datos.ajustes) === null, 'C6-nocturno-invierno', 'y en diciembre, febrero y enero: desde las 19:00')
  // El hecho de madrugador necesita foto (no un Visto) y un imprescindible.
  const vm = viaje('m1', 'roma', '2026-11-20', '2026-11-24')
  const md = (h) => tiene(calc([h], { m1: vm }), 'emblema', 'roma', 'madrugador')
  debe(md(foto('a', 'm1', 'roma', 'coliseo', '2026-11-22T06:00:00Z')) === true, 'C6-madrugador-foto', 'una foto de madrugada en un imprescindible da Madrugador')
  debe(md(hecho('a', 'm1', 'roma', 'coliseo', '2026-11-22T06:00:00Z')) === false, 'C6-madrugador-visto', 'un Visto a esa hora no (hace falta foto)')
  debe(md(foto('a', 'm1', 'roma', 'trastevere', '2026-11-22T06:00:00Z', { sitio: 'isla_tiberina' })) === false, 'C6-madrugador-no-imprescindible', 'ni una foto en un sitio que no es de los imprescindibles')
  // C7. Estaciones y meses: salen del mes del hecho.
  const ve = viaje('e1', 'roma', '2026-06-01', '2026-06-05')
  const est = calc([hecho('a', 'e1', 'roma', 'coliseo', '2026-06-02T10:00:00Z')], { e1: ve })
  debe(!tiene(est, 'viajero:cuatro_estaciones') && !tiene(est, 'viajero:doce_meses'), 'C7-estaciones-una', 'un solo viaje no da las cuatro estaciones ni los 12 meses')
}

/* ───────────── D. Administrador y «Modo viajes de prueba» ───────────── */
console.log('D. El administrador y el Modo viajes de prueba')
{
  const env = { LOGROS_ADMIN_EMAILS: 'eric@ejemplo.es' }
  const admin = { id: 'a', email: 'eric@ejemplo.es', app_metadata: { modo_pruebas: true } }
  const adminSin = { id: 'a', email: 'eric@ejemplo.es', app_metadata: {} }
  const normalConLaMarca = { id: 'n', email: 'normal@correo.es', app_metadata: { modo_pruebas: true } }
  debe(esAdmin(admin, env) && modoPruebasDe(admin, env) === true, 'D1-admin-con-modo', 'el administrador con el modo encendido: sí')
  debe(modoPruebasDe(adminSin, env) === false, 'D1-admin-sin-modo', 'el administrador sin encenderlo: no')
  debe(modoPruebasDe(normalConLaMarca, env) === false, 'D1-normal', 'una cuenta normal, aunque lleve la marca: no')
  debe(modoPruebasDe(null, env) === false && modoPruebasDe({ ...admin, email: 'otro@correo.es' }, env) === false, 'D1-otros', 'sin cuenta, o con otro correo: no')

  // D2. La ruta pisa lo que mande el móvil: una cuenta normal NUNCA llega al servicio con modo_pruebas.
  const llamadas = []
  const servicioFalso = new Proxy({}, { get: (_o, nombre) => async (_u, cuerpo) => { llamadas.push({ nombre, cuerpo }); return { ok: true, nuevos: [] } } })
  const usuarios = { admin, adminSin, normal: normalConLaMarca }
  const adminSupabase = { auth: { getUser: async (t) => (usuarios[t] ? { data: { user: usuarios[t] } } : { error: { message: 'no' } }) } }
  const manejadores = {}
  const app = { get: (r, h) => (manejadores['GET ' + r] = h), post: (r, h) => (manejadores['POST ' + r] = h), put: (r, h) => (manejadores['PUT ' + r] = h), delete: (r, h) => (manejadores['DELETE ' + r] = h) }
  registrarRutasLogros(app, { admin: adminSupabase, servicio: servicioFalso, repo: {}, env: { ...env, LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true' }, ahora: () => new Date('2026-12-08T10:00:00Z') })
  const llamar = async (ruta, token, body) => {
    const res = { status: () => res, json: () => res }
    await manejadores[ruta]({ headers: { authorization: 'Bearer ' + token }, get: () => 'Bearer ' + token, body, query: {} }, res)
  }
  for (const ruta of ['POST /api/logros/visto', 'POST /api/logros/foto', 'POST /api/logros/dorado']) {
    llamadas.length = 0
    await llamar(ruta, 'normal', { trip_id: 't', modo_pruebas: true })
    debe(llamadas.length === 1 && llamadas[0].cuerpo.modo_pruebas === false, 'D2-normal-' + ruta.split('/').pop(), `${ruta}: una cuenta normal que manda modo_pruebas: true llega al servicio con false`)
    llamadas.length = 0
    await llamar(ruta, 'adminSin', { trip_id: 't', modo_pruebas: true })
    debe(llamadas[0].cuerpo.modo_pruebas === false, 'D2-admin-sin-' + ruta.split('/').pop(), `${ruta}: el administrador SIN el modo encendido tampoco`)
    llamadas.length = 0
    await llamar(ruta, 'admin', { trip_id: 't' })
    debe(llamadas[0].cuerpo.modo_pruebas === true, 'D2-admin-con-' + ruta.split('/').pop(), `${ruta}: solo el administrador con el modo encendido llega con true`)
  }

  // D3. Lo que hace el modo: ni fecha ni plazo, pero la ubicación SIEMPRE; sin el modo, fuera de fechas no cuenta (también para el administrador).
  const dest = datos.destinos.roma
  const coliseo = { coords: { lat: 41.8902, lng: 12.4922 }, radio_m: 250, nombre: 'Coliseo' }
  const lejos = { lat: 40, lng: 14 }
  const viajeF = { inicio: '2027-03-10', fin: '2027-03-14' }
  const base = { instante: '2026-12-08T10:00:00Z', recibidoEn: '2026-12-08T10:00:00Z', ubicacion: { lat: 41.8902, lng: 12.4922 }, sitio: coliseo, viaje: viajeF, destino: dest, nombreSitio: 'Coliseo', ajustes: datos.ajustes }
  debe(evaluarVisto({ ...base }).cuenta === false, 'D3-sin-modo', 'el Visto de hoy en un viaje de 2027 NO cuenta sin el modo')
  debe(evaluarVisto({ ...base, modoPruebas: true }).cuenta === true && evaluarVisto({ ...base, modoPruebas: true }).exento === true, 'D3-con-modo', 'con el modo, sí (y queda marcado como «exento»)')
  debe(evaluarVisto({ ...base, modoPruebas: true, ubicacion: lejos }).cuenta === false, 'D3-ubicacion-siempre', 'pero la ubicación se mira SIEMPRE: lejos, no')
  const fb = { origen: 'app', tomadaEn: null, conCamara: true, ubicacion: base.ubicacion, sitio: coliseo, viaje: viajeF, destino: dest, nombreSitio: 'Coliseo', recibidoEn: '2026-12-08T10:00:00Z', ajustes: datos.ajustes }
  debe(evaluarFoto(fb).valida === false && evaluarFoto({ ...fb, modoPruebas: true }).valida === true && evaluarFoto({ ...fb, modoPruebas: true, ubicacion: lejos }).valida === false, 'D3-foto', 'igual con las fotos: sin el modo no; con el modo sí; lejos, nunca')
  // D4. El hecho del modo de pruebas es de SU cuenta: lo de otra cuenta no lo ve.
  const e = repoEnMemoria()
  e.e.viajes.push({ id: 't1', traveler_id: 'admin', es_duo: false, route: { id: 't1', destination: 'Roma', answers: { dateRange: { start: '2027-03-10', end: '2027-03-14' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }] }] } })
  const servicio = crearServicioLogros({ repo: e, datos, catalogos, ahora: () => new Date('2026-12-08T10:00:00Z'), azar: () => 0, cobro: false })
  const sin = await servicio.visto('admin', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T10:00:00Z', ubicacion: { lat: 41.8902, lng: 12.4922, precision: 10 }, modo_pruebas: false })
  debe(sin.cuenta === false && e.e.hechos.length === 0, 'D4-sin-modo-servicio', 'por el servicio: el administrador sin el modo no gana nada fuera de las fechas')
  const con = await servicio.visto('admin', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T10:00:00Z', ubicacion: { lat: 41.8902, lng: 12.4922, precision: 10 }, modo_pruebas: true })
  debe(con.cuenta === true && e.e.hechos.length === 1 && e.e.hechos[0].motivo === 'modo_pruebas' && e.e.hechos[0].user_id === 'admin', 'D4-con-modo-servicio', 'con el modo sí, y el hecho queda marcado «modo_pruebas» en SU cuenta')
  debe((await e.hechosDe('viajera')).length === 0 && (await e.logrosDe('viajera')).length === 0, 'D4-otra-cuenta', 'otra cuenta no ve ni un hecho ni un logro de esa prueba')
  // D5. Un Dorado de prueba (V95d) nunca cuenta: no pasa por el servicio de logros.
  const doradoDePrueba = fs.readFileSync('src/lib/doradoDePrueba.ts', 'utf8')
  debe(/NO se llama al servidor de logros/.test(doradoDePrueba) && !/fetch\(|\/api\/logros/.test(doradoDePrueba), 'D5-dorado-de-prueba', 'el Dorado de prueba vive solo en el móvil y no llama al servidor de logros')
}

/* ───────────── E. Nada se gana dos veces ───────────── */
console.log('E. Nada se gana dos veces')
{
  const e = repoEnMemoria()
  const rutaDe = (id, ini, fin) => ({ id, destination: 'Roma', answers: { dateRange: { start: ini, end: fin } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }, { id: 'b', name: 'Fontana de Trevi' }] }] })
  e.e.viajes.push({ id: 't1', traveler_id: 'u1', es_duo: false, route: rutaDe('t1', '2026-12-08', '2026-12-12') })
  e.e.viajes.push({ id: 't2', traveler_id: 'u1', es_duo: false, route: rutaDe('t2', '2027-03-01', '2027-03-05') })
  const reloj = { ahora: new Date('2026-12-08T10:00:00Z') }
  const servicio = crearServicioLogros({ repo: e, datos, catalogos, ahora: () => reloj.ahora, azar: () => 0, cobro: false })
  const gps = { lat: 41.8902, lng: 12.4922, precision: 10 }
  const a = await servicio.visto('u1', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T09:00:00Z', ubicacion: gps })
  debe(a.cuenta && a.nuevos.some((m) => m.tipo === 'suma'), 'E1-primer-visto', 'el primer Visto da su gema')
  const n0 = e.e.logros.length
  const b = await servicio.visto('u1', { trip_id: 't1', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T09:05:00Z', ubicacion: gps })
  debe(b.repetido === true && b.nuevos.length === 0 && e.e.logros.length === n0 && e.e.hechos.length === 1, 'E1-visto-repetido', 'el mismo Visto otra vez: «repetido», nada nuevo, ni un hecho más')
  // El mismo sitio en OTRO viaje (otro año): la gema, la maravilla, el país y el destino ya están; no se dan otra vez.
  reloj.ahora = new Date('2027-03-02T10:00:00Z')
  const c = await servicio.visto('u1', { trip_id: 't2', sitio: 'coliseo', stop_id: 'a2', instante: '2027-03-02T09:00:00Z', ubicacion: gps })
  const repetidos = (c.nuevos ?? []).filter((m) => ['suma', 'maravilla', 'pais', 'destino_nuevo', 'emblema', 'sello', 'coleccion'].includes(m.tipo))
  debe(c.cuenta === true && repetidos.length === 0, 'E2-otro-viaje', `el mismo sitio en otro viaje no repite gema, maravilla, país ni destino (${repetidos.map((m) => m.tipo)})`)
  const claves = e.e.logros.map((l) => `${l.destino}|${l.logro}|${l.escalon}`)
  debe(new Set(claves).size === claves.length, 'E3-claves-unicas', 'en lo guardado no hay dos filas con la misma clave')
  // (V97a, cambiado a propósito) Un viaje solo cuenta acabado y con 3 paradas vistas: aquí cada viaje tiene 1 parada vista, así que aún no hay «Viajes» (el caso de que sí se da una sola vez está en E6 y en pruebaV97a).
  debe(claves.filter((k) => k.includes('viajero:viajes|')).length === 0, 'E3-viajes', '(V97a) con una sola parada vista el viaje todavía no cuenta')
  // Volver a calcular todo no da nada nuevo.
  const r = await servicio.recalcular('u1', { aplicar: true })
  debe(r.faltan.length === 0, 'E4-recalcular', `volver a calcular todo desde los hechos no añade nada (${r.faltan})`)
  const x = await servicio.recalcular('u1', { aplicar: true })
  debe(x.puestos.length === 0, 'E4-recalcular-dos', 'ni la segunda vez')
  // Dos veces el mismo Dorado.
  const e2 = repoEnMemoria()
  e2.e.viajes.push({ id: 't1', traveler_id: 'u1', es_duo: false, route: rutaDe('t1', '2026-12-08', '2026-12-12') })
  const s2 = crearServicioLogros({ repo: e2, datos, catalogos, ahora: () => new Date('2026-12-08T12:00:00Z'), azar: () => 0, cobro: false })
  const pq = { trip_id: 't1', id: 'pasquino', ubicacion: { lat: 41.897715, lng: 12.472308, precision: 10 }, modo: 'boton', instante: '2026-12-08T11:00:00Z' }
  const d1 = await s2.dorado('u1', pq)
  const d2 = await s2.dorado('u1', pq)
  debe(d1.cuenta === true && d1.nuevos.some((m) => m.tipo === 'dorado') && d2.repetido === true && d2.nuevos.length === 0, 'E5-dorado', `un Dorado se gana una vez (la 2ª: repetido) (${d1.motivo ?? 'ok'})`)
  // Dos viajes a Roma en el mismo año: la edición del año, una sola; y los viajes que se pisan cuentan como uno.
  const crudo = calcular({ datos, hechos: [hecho('a', 'r1', 'roma', 'coliseo', '2027-03-10T10:00:00Z'), hecho('a2', 'r1', 'roma', 'foro_romano_y_palatino', '2027-03-10T11:00:00Z'), hecho('a3', 'r1', 'roma', 'fontana_de_trevi', '2027-03-10T12:00:00Z'), hecho('b', 'r2', 'roma', 'coliseo', '2027-09-10T10:00:00Z'), hecho('b2', 'r2', 'roma', 'foro_romano_y_palatino', '2027-09-10T11:00:00Z'), hecho('b3', 'r2', 'roma', 'fontana_de_trevi', '2027-09-10T12:00:00Z')], viajes: { r1: viaje('r1', 'roma', '2027-03-10', '2027-03-14'), r2: viaje('r2', 'roma', '2027-09-10', '2027-09-14') }, cuenta: CUENTA, ahora: '2028-01-01T00:00:00Z' })
  debe(claves_(crudo, 'viajero:edicion_anio') === 'roma|2027', 'E6-edicion-una', 'dos viajes a Roma en 2027: una sola edición del año')
  debe(tiene(crudo, 'viajero:nunca_ultima_vez', 'roma'), 'E6-volver', 'y el segundo viaje a Roma da «Nunca es la última vez» (una vez)')
  const pisan = calcular({ datos, hechos: [hecho('a', 'r1', 'roma', 'coliseo', '2027-03-10T10:00:00Z'), hecho('b', 'r2', 'roma', 'fontana_de_trevi', '2027-03-11T10:00:00Z')], viajes: { r1: viaje('r1', 'roma', '2027-03-10', '2027-03-14'), r2: viaje('r2', 'roma', '2027-03-11', '2027-03-15') }, cuenta: CUENTA, ahora: '2028-01-01T00:00:00Z' })
  debe(!tiene(pisan, 'viajero:nunca_ultima_vez') && !tiene(pisan, 'viajero:viajes', null, 2) , 'E6-viajes-que-se-pisan', 'dos viajes con fechas que se pisan son el mismo: no dan «Nunca es la última vez»')
}
function claves_(items, logro) { return [...items.values()].filter((x) => x.logro === logro).map((x) => `${x.destino}|${x.escalon}`).sort().join() }

/* ───────────── F. Los textos de la tabla ───────────── */
console.log('F. La tabla de «cómo se gana cada logro»')
{
  const t = fs.existsSync('docs/dias/LOGROS_COMO_SE_GANAN.md') ? fs.readFileSync('docs/dias/LOGROS_COMO_SE_GANAN.md', 'utf8') : ''
  debe(t.length > 4000, 'F1-existe', 'docs/dias/LOGROS_COMO_SE_GANAN.md existe y no está vacío')
  const viajero = JSON.parse(fs.readFileSync('data/logros/viajero.json', 'utf8')).logros
  const limpio = (x) => String(x ?? '').replace(/\{.*?\}/g, '').replace(/[:·]\s*$/, '').trim()
  const sin = viajero.filter((l) => !t.includes(limpio(l.nombre) || limpio(l.escalones?.[0]?.nombre) || (l.id === 'edicion_anio' ? 'edición del año' : l.id)))
  debe(sin.length === 0, 'F2-todos-los-de-viajero', `la tabla nombra todos los logros de viajero (faltan: ${sin.map((l) => l.id)})`)
  for (const palabra of ['Roma 2026', 'Lanzarote 2026', 'Modo viajes de prueba', 'Para Eric']) debe((fs.existsSync('docs/dias/DECISIONES_V96d.md') ? fs.readFileSync('docs/dias/DECISIONES_V96d.md', 'utf8') : '').includes(palabra) || t.includes(palabra), 'F3-' + palabra, `se explica «${palabra}»`)
}

console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
