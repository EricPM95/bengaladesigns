// V97a · LOS LOGROS, SOLO CUANDO TOCA: un caso por cada punto 1 a 8 del prompt (docs/dias/PROMPT_TANDA_V97a.md), con «se gana cuando toca» Y «NO se gana cuando no».
//   node scripts/destino/pruebaV97a.mjs
// Sin Chrome ni Supabase: el cerebro (motor.js), el servicio con un repo en memoria (el de la V91) y, para la función de Primeras huellas, PGlite. Nada toca producción.
//   1. Logros de viaje: solo viajes acabados y con 3 paradas vistas.
//   2. «Estar allí»: un Visto solo cuenta con la ubicación cerca o una foto válida.
//   3. Primeras huellas: los administradores y el modo de pruebas no cuentan ni ocupan número (código y migración en PGlite).
//   4. El modo de pruebas no da fundador, edición del año ni Primeras huellas.
//   5. «Como en casa en…»: el escalón en proporción a los sitios del destino.
//   6. Madrugador: de 5:00 a antes de las 8:00.
//   7. Excursiones a otro lugar: las reglas de siempre.
//   8. La vuelta al mundo: los km de un viaje cuentan con 3 paradas vistas.
//   9. Los documentos y la migración (en docs, sin aplicar).
import fs from 'node:fs'
import { cargarDatos, cargarCatalogo, coordenadasDeSitio } from '../../server/logros/datos.js'
import { calcular, momentoDeLaHora, umbralDeConocedor } from '../../server/logros/motor.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { kmPorViaje, paradasVistasDeLaRuta } from '../../shared/logros/kilometros.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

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
const logroDe = (items, logro, destino = null, escalon = null) => [...items.values()].filter((x) => x.logro === logro && (destino == null || x.destino === destino) && (escalon == null || String(x.escalon) === String(escalon)))
const tiene = (items, logro, destino = null, escalon = null) => logroDe(items, logro, destino, escalon).length > 0
const IDS_DE_VIAJE = ['viajes', 'con_quien_pareja', 'escapada', 'gran_viaje', 'nunca_ultima_vez', 'tres_viajes_ano'].map((x) => `viajero:${x}`)
const deViaje = (items) => IDS_DE_VIAJE.filter((l) => tiene(items, l))

const viaje = (id, destino, inicio, fin, extra = {}) => ({ id, destino, inicio, fin, con_quien: 'pareja', dias: [], ...extra })
const hecho = (id, trip, destino, sitio, instante, extra = {}) => ({ id, tipo: 'visto', trip_id: trip, destino, sitio, stop_id: id, instante, recibido_en: instante, ubic: 'cerca', valido: true, ...extra })
const foto = (id, trip, destino, sitio, instante, extra = {}) => hecho(id, trip, destino, sitio, instante, { tipo: 'foto', ...extra })
const tres = (trip, destino, dia, extra = {}) => ['coliseo', 'foro_romano_y_palatino', 'fontana_de_trevi'].map((s, i) => hecho(`${trip}-${i}`, trip, destino, s, `${dia}T${String(9 + i).padStart(2, '0')}:00:00Z`, extra))
const calc = (hechos, viajes, extra = {}) => calcular({ datos, hechos, viajes, cuenta: CUENTA, ahora: '2026-12-08T10:00:00Z', ...extra })

/* ───────────── 1. Logros de viaje ───────────── */
console.log('1. Logros de viaje: solo viajes acabados y con 3 paradas vistas')
{
  const v = viaje('t1', 'roma', '2026-11-10', '2026-11-12')
  const acabado = calc(tres('t1', 'roma', '2026-11-10'), { t1: v })
  debe(['viajero:viajes', 'viajero:con_quien_pareja', 'viajero:escapada'].every((l) => tiene(acabado, l)), '1-se-gana', `acabado y con 3 paradas vistas: «Viajes», «con quién» (pareja) y «Escapada» (${deViaje(acabado)})`)
  const dos = calc(tres('t1', 'roma', '2026-11-10').slice(0, 2), { t1: v })
  debe(deViaje(dos).length === 0, '1-dos-paradas', `con solo 2 paradas vistas no se gana ninguno (${deViaje(dos)})`)
  const enCurso = calc(tres('t1', 'roma', '2026-11-10'), { t1: v }, { ahora: '2026-11-11T10:00:00Z' })
  debe(deViaje(enCurso).length === 0, '1-sin-acabar', `sin acabar (a mitad del viaje) no se gana ninguno (${deViaje(enCurso)})`)
  const ultimoDia = calc(tres('t1', 'roma', '2026-11-10'), { t1: v }, { ahora: '2026-11-12T22:00:00Z' })
  debe(deViaje(ultimoDia).length === 0, '1-ultimo-dia', 'el último día todavía no cuenta como acabado')
  // «Nunca es la última vez» y «Tres viajes en un año»: tres viajes de verdad en 2026; si uno solo tiene 2 paradas, no.
  const vs = { a: viaje('a', 'roma', '2026-03-10', '2026-03-12'), b: viaje('b', 'roma', '2026-06-10', '2026-06-12'), c: viaje('c', 'roma', '2026-09-10', '2026-09-12') }
  const hs = [...tres('a', 'roma', '2026-03-10'), ...tres('b', 'roma', '2026-06-10'), ...tres('c', 'roma', '2026-09-10')]
  const todos = calc(hs, vs)
  debe(tiene(todos, 'viajero:nunca_ultima_vez', 'roma') && tiene(todos, 'viajero:tres_viajes_ano'), '1-volver-y-tres', 'tres viajes de verdad el mismo año: «Nunca es la última vez» y «Tres viajes en un año»')
  const unoFlojo = calc([...tres('a', 'roma', '2026-03-10'), ...tres('b', 'roma', '2026-06-10'), ...tres('c', 'roma', '2026-09-10').slice(0, 2)], vs)
  debe(tiene(unoFlojo, 'viajero:nunca_ultima_vez', 'roma') && !tiene(unoFlojo, 'viajero:tres_viajes_ano'), '1-tercero-flojo', 'el tercer viaje con 2 paradas no cuenta: sí «Nunca es la última vez» (a y b), no «Tres viajes en un año»')
  const soloUnoReal = calc([...tres('a', 'roma', '2026-03-10'), ...tres('b', 'roma', '2026-06-10').slice(0, 1)], vs)
  debe(!tiene(soloUnoReal, 'viajero:nunca_ultima_vez'), '1-volver-sin-segundo', 'un segundo viaje sin 3 paradas vistas no da «Nunca es la última vez»')
}

/* ───────────── 2. «Estar allí» ───────────── */
console.log('2. «Estar allí»: ubicación cerca o foto válida')
{
  const v = viaje('t1', 'roma', '2026-11-10', '2026-11-14')
  const cosas = (items) => ['pais', 'destino_nuevo', 'maravilla', 'patrimonio'].filter((l) => tiene(items, l))
  const sinUbic = calc([hecho('s', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin' })], { t1: v })
  debe(cosas(sinUbic).length === 0, '2-visto-sin-ubicacion', `un Visto SIN ubicación no da país, destino, maravilla ni Patrimonio (${cosas(sinUbic)})`)
  debe(!tiene(sinUbic, 'pedazo'), '2-igual-que-la-gema', 'igual que la gema: tampoco da gema')
  const cerca = calc([hecho('c', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z')], { t1: v })
  debe(cosas(cerca).join() === 'pais,destino_nuevo,maravilla,patrimonio', '2-visto-cerca', `un Visto CERCA da país, destino, maravilla y Patrimonio (${cosas(cerca)})`)
  const conFoto = calc([foto('f', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin' })], { t1: v })
  debe(cosas(conFoto).join() === 'pais,destino_nuevo,maravilla,patrimonio', '2-foto-valida', 'una foto válida también (aunque no traiga ubicación)')
  const fotoNoValida = calc([foto('f', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z', { ubic: 'sin', valido: false })], { t1: v })
  debe(cosas(fotoNoValida).length === 0, '2-foto-no-valida', 'una foto no válida no da nada')
  // Un viaje con 3 Vistos sin ubicación no es un viaje de verdad.
  const tresSin = calc(tres('t1', 'roma', '2026-11-10', { ubic: 'sin' }), { t1: v })
  debe(deViaje(tresSin).length === 0, '2-viaje-sin-ubicacion', 'tres Vistos sin ubicación no hacen un viaje (no se gana «Viajes» ni «Escapada»)')
  // Mezcla: 1 sin ubicación y luego uno cerca en otro sitio: el país sale con el segundo.
  const mezcla = calc([hecho('a', 't1', 'roma', 'coliseo', '2026-11-10T09:00:00Z', { ubic: 'sin' }), hecho('b', 't1', 'roma', 'panteon', '2026-11-10T11:00:00Z')], { t1: v })
  debe(logroDe(mezcla, 'pais')[0]?.en === '2026-11-10T11:00:00.000Z' || new Date(logroDe(mezcla, 'pais')[0]?.en).toISOString() === '2026-11-10T11:00:00.000Z', '2-mezcla', 'el país se gana con el primer hecho que cuenta (el segundo Visto, el de cerca)')
}

/* ───────────── 3. Primeras huellas: sin administradores ni modo de pruebas ───────────── */
console.log('3. Primeras huellas: los administradores y el modo de pruebas no cuentan ni ocupan número')
{
  const v = viaje('t1', 'roma', '2026-11-10', '2026-11-14')
  const normal = calc([hecho('a', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z')], { t1: v }, { pionero: { roma: 7 } })
  debe(tiene(normal, 'viajero:pionero', 'roma'), '3-normal', 'una persona normal entre los 100 primeros gana Primeras huellas')
  const pruebas = calc([hecho('a', 't1', 'roma', 'coliseo', '2026-11-10T10:00:00Z', { motivo: 'modo_pruebas' })], { t1: v }, { pionero: { roma: 1 } })
  debe(!tiene(pruebas, 'viajero:pionero'), '3-modo-pruebas', 'un hecho del modo de pruebas no da Primeras huellas, aunque la función le dé el puesto 1')
  // Por el servicio: la cuenta de administrador no lo gana; una normal con el mismo puesto, sí.
  const gps = { lat: 41.8902, lng: 12.4922, precision: 10 }
  const rutaDe = (id) => ({ id, destination: 'Roma', answers: { dateRange: { start: '2026-12-08', end: '2026-12-12' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }] }] })
  const r = repoEnMemoria()
  r.ordenPionero = async () => ({ roma: 3 })
  r.e.viajes.push({ id: 'ta', traveler_id: 'admin', es_duo: false, route: rutaDe('ta') }, { id: 'tn', traveler_id: 'normal', es_duo: false, route: rutaDe('tn') })
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => new Date('2026-12-08T12:00:00Z'), azar: () => 0, cobro: false, esAdminDeCuenta: async (u) => u === 'admin' })
  await s.visto('admin', { trip_id: 'ta', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T10:00:00Z', ubicacion: gps })
  await s.visto('normal', { trip_id: 'tn', sitio: 'coliseo', stop_id: 'a', instante: '2026-12-08T10:00:00Z', ubicacion: gps })
  const huellas = (u) => r.e.logros.filter((l) => l.user_id === u && l.logro === 'viajero:pionero').length
  debe(huellas('admin') === 0 && huellas('normal') === 1, '3-servicio', `por el servicio: la cuenta de administrador no gana Primeras huellas (${huellas('admin')}) y la normal, sí (${huellas('normal')})`)

  // La función de la base de datos: ANTES de la migración (la de siempre) y DESPUÉS (la del archivo de docs).
  const bd = await crearBaseDePrueba({ alFallar: (m) => debe(false, 'migracion', m) })
  const { q, servidor, nuevoUsuario, db } = bd
  const S = (sql, params = []) => servidor(() => q(sql, params))
  const admin = await nuevoUsuario('admin@ejemplo.es')
  const prueba = await nuevoUsuario('prueba@ejemplo.es')
  const p3 = await nuevoUsuario('tres@ejemplo.es')
  const p4 = await nuevoUsuario('cuatro@ejemplo.es')
  const poner = (u, hora, motivo = null) => S("insert into public.logro_hechos (user_id, destino, tipo, sitio, instante, ubic, valido, motivo) values ($1, 'roma', 'visto', 'coliseo', $2, 'cerca', true, $3)", [u, `2026-11-10T${hora}:00Z`, motivo])
  await poner(admin, '08:00')
  await poner(prueba, '09:00', 'modo_pruebas')
  await poner(p3, '10:00')
  await poner(p4, '11:00')
  const orden = async (u, excluir = null) => (await S(excluir ? "select public.logro_orden_pionero_sin_admins($1, 'roma', $2::uuid[]) as n" : "select public.logro_orden_pionero($1, 'roma') as n", excluir ? [u, excluir] : [u]))[0].n
  const antes = [await orden(p4), await orden(admin)]
  debe(antes[0] === 4, '3-sql-antes', `antes de la migración: la persona normal es la 4.ª (la cuentan el administrador y el modo de pruebas) (${antes[0]})`)
  const sql = fs.readFileSync('docs/dias/MIGRACION_V97a_pionero.sql', 'utf8')
  try {
    await db.exec(sql)
    await db.exec(sql) // idempotente
  } catch (e) {
    debe(false, '3-sql-aplica', `la migración no se aplica: ${e.message}`)
  }
  debe((await orden(p4)) === 3 && (await orden(p3)) === 2 && (await orden(prueba)) == null, '3-sql-modo-pruebas', 'después: el hecho del modo de pruebas ya no cuenta (la normal pasa a la 3.ª, la anterior a la 2.ª, y esa persona no tiene puesto)')
  debe((await orden(p4, [admin])) === 2 && (await orden(p3, [admin])) === 1 && (await orden(admin, [admin])) == null, '3-sql-admins', 'con la lista de administradores: la normal es la 2.ª, la otra la 1.ª y el administrador no ocupa puesto')
  const comprobar = fs.readFileSync('docs/dias/COMPROBAR_V97a.sql', 'utf8')
  const fila = (await db.query(comprobar)).rows[0]
  debe(fila.todo === true, '3-sql-comprobar', 'el archivo COMPROBAR_V97a.sql dice «todo: true» una vez aplicada')
  // El repo de Supabase funciona igual antes y después: si la función nueva no existe, usa la de siempre.
  const { repoSupabase } = await import('../../server/logros/repo.js')
  const llamadas = []
  process.env.LOGROS_ADMIN_IDS = admin
  const adminFalso = { rpc: async (f, args) => (llamadas.push(f), f === 'logro_orden_pionero_sin_admins' ? { data: null, error: { message: 'function does not exist' } } : { data: 5, error: null }) }
  const rs = repoSupabase(adminFalso, { destinosConPionero: ['roma'] })
  const o1 = await rs.ordenPionero('x')
  const o2 = await rs.ordenPionero('x')
  debe(o1.roma === 5 && o2.roma === 5 && llamadas.join() === 'logro_orden_pionero_sin_admins,logro_orden_pionero,logro_orden_pionero', '3-repo-antes', `sin la migración, el código usa la función de siempre y no vuelve a probar la nueva (${llamadas})`)
  const llamadas2 = []
  const rs2 = repoSupabase({ rpc: async (f) => (llamadas2.push(f), { data: 2, error: null }) }, { destinosConPionero: ['roma'] })
  debe((await rs2.ordenPionero('x')).roma === 2 && llamadas2.join() === 'logro_orden_pionero_sin_admins', '3-repo-despues', 'con la migración aplicada usa la función nueva (con la lista de administradores)')
  delete process.env.LOGROS_ADMIN_IDS
}

/* ───────────── 4. El modo de pruebas no da fundador, edición del año ni Primeras huellas ───────────── */
console.log('4. El modo de pruebas no da Viajero fundador, edición del año ni Primeras huellas')
{
  const v = viaje('t1', 'roma', '2027-03-10', '2027-03-14')
  const real = calc([hecho('a', 't1', 'roma', 'coliseo', '2027-03-10T10:00:00Z')], { t1: v }, { pionero: { roma: 1 }, ahora: '2027-03-11T10:00:00Z' })
  debe(tiene(real, 'viajero:fundador') && tiene(real, 'viajero:edicion_anio', 'roma', '2027') && tiene(real, 'viajero:pionero', 'roma'), '4-real', 'un hecho de verdad da Viajero fundador, «Roma 2027» y Primeras huellas')
  const pruebas = calc([hecho('a', 't1', 'roma', 'coliseo', '2027-03-10T10:00:00Z', { motivo: 'modo_pruebas' })], { t1: v }, { pionero: { roma: 1 }, ahora: '2027-03-11T10:00:00Z' })
  debe(!tiene(pruebas, 'viajero:fundador') && !tiene(pruebas, 'viajero:edicion_anio') && !tiene(pruebas, 'viajero:pionero'), '4-pruebas', 'el mismo hecho en el modo de pruebas no da ninguno de los tres')
  debe(tiene(pruebas, 'pedazo') || tiene(pruebas, 'pais'), '4-lo-demas-si', 'pero sí lo demás (la gema y el país), para poder probar la app')
  const mezcla = calc([hecho('a', 't1', 'roma', 'coliseo', '2027-03-10T10:00:00Z', { motivo: 'modo_pruebas' }), hecho('b', 't1', 'roma', 'panteon', '2027-03-11T10:00:00Z')], { t1: v }, { pionero: { roma: 1 }, ahora: '2027-03-12T10:00:00Z' })
  debe(tiene(mezcla, 'viajero:edicion_anio', 'roma', '2027') && new Date(logroDe(mezcla, 'viajero:edicion_anio')[0].en).toISOString() === '2027-03-11T10:00:00.000Z', '4-mezcla', 'con un hecho de prueba y otro de verdad, la edición del año sale con el de verdad')
}

/* ───────────── 5. «Como en casa en…» proporcional a los sitios ───────────── */
console.log('5. «Como en casa en…»: el escalón, en proporción a los sitios del destino')
{
  const def = datos.viajero.logros.find((l) => l.id === 'conocedor')
  const umbrales = (d) => def.escalones.map((e) => umbralDeConocedor(def, e, datos.destinos[d]))
  const nRoma = datos.destinos.roma.sitios_catalogo.length
  const nLanza = datos.destinos.lanzarote.sitios_catalogo.length
  debe(umbrales('roma').join() === '25,50' && nRoma === 93, '5-roma', `Roma (${nRoma} sitios): 25 y 50 (${umbrales('roma')})`)
  debe(umbrales('lanzarote').join() === '11,22' && nLanza === 40, '5-lanzarote', `Lanzarote (${nLanza} sitios): 11 y 22 (${umbrales('lanzarote')}), no 25 y 50`)
  const conN = (destino, n) => {
    const sitios = datos.destinos[destino].sitios_catalogo.slice(0, n)
    const dia = destino === 'roma' ? '2026-11-10' : '2026-11-10'
    const hs = sitios.map((s, i) => hecho(`h${i}`, 't1', destino, s, `${dia}T${String(Math.floor(i / 4) + 6).padStart(2, '0')}:${String((i % 4) * 10).padStart(2, '0')}:00Z`))
    return calc(hs, { t1: viaje('t1', destino, dia, '2026-11-14') })
  }
  const grado = (items, d) => logroDe(items, 'viajero:conocedor', d).map((x) => x.escalon).sort().join()
  debe(grado(conN('roma', 24), 'roma') === '' && grado(conN('roma', 25), 'roma') === '25' && grado(conN('roma', 49), 'roma') === '25' && grado(conN('roma', 50), 'roma') === '25,50', '5-roma-casos', 'Roma: 24 sitios nada, 25 «Conocedor», 49 aún no «Como en casa», 50 sí')
  debe(grado(conN('lanzarote', 10), 'lanzarote') === '' && grado(conN('lanzarote', 11), 'lanzarote') === '25' && grado(conN('lanzarote', 21), 'lanzarote') === '25' && grado(conN('lanzarote', 22), 'lanzarote') === '25,50', '5-lanzarote-casos', 'Lanzarote: 10 sitios nada, 11 «Conocedor», 21 aún no «Como en casa», 22 sí (con Lanzarote, 50 sitios era imposible: solo tiene 40)')
}

/* ───────────── 6. Madrugador desde las 5:00 ───────────── */
console.log('6. Madrugador: fotos desde las 5:00 hasta antes de las 8:00')
{
  const aj = datos.ajustes
  const m = (h, mm) => momentoDeLaHora({ minutos: h * 60 + mm, mes: 12 }, aj)
  debe(aj.madrugador_desde === '05:00' && aj.madrugador_antes_de === '08:00', '6-datos', 'los datos dicen 05:00 y 08:00')
  debe(m(4, 59) == null && m(2, 0) == null && m(0, 30) == null, '6-antes-de-las-5', 'a las 4:59, a las 2:00 y a las 0:30 no es madrugador')
  debe(m(5, 0) === 'madrugador' && m(6, 30) === 'madrugador' && m(7, 59) === 'madrugador', '6-franja', 'a las 5:00, 6:30 y 7:59 sí')
  debe(m(8, 0) == null && m(12, 0) == null, '6-despues', 'a las 8:00 y a mediodía no')
  // Con una foto de verdad (Roma en invierno: hora local = UTC + 1).
  const v = viaje('t1', 'roma', '2026-12-08', '2026-12-12')
  const emblema = (items) => tiene(items, 'emblema', 'roma', 'madrugador')
  debe(emblema(calc([foto('f', 't1', 'roma', 'coliseo', '2026-12-09T04:30:00Z')], { t1: v })), '6-foto-5-30', 'una foto a las 5:30 locales gana el emblema Madrugador')
  debe(!emblema(calc([foto('f', 't1', 'roma', 'coliseo', '2026-12-09T02:30:00Z')], { t1: v })), '6-foto-3-30', 'una foto a las 3:30 locales no')
  debe(!emblema(calc([foto('f', 't1', 'roma', 'coliseo', '2026-12-09T07:30:00Z')], { t1: v })), '6-foto-8-30', 'ni una a las 8:30')
  // Lanzarote usa la misma franja.
  const vl = viaje('l1', 'lanzarote', '2026-12-08', '2026-12-12')
  const lz = (instante) => tiene(calc([foto('f', 'l1', 'lanzarote', 'montanas_del_fuego', instante)], { l1: vl }), 'emblema', 'lanzarote', 'lz_madrugador')
  debe(lz('2026-12-09T06:30:00Z') && !lz('2026-12-09T03:30:00Z'), '6-lanzarote', 'Lanzarote, igual: a las 6:30 sí y a las 3:30 no')
}

/* ───────────── 7. Excursiones a otro lugar ───────────── */
console.log('7. Excursiones a otro lugar (Florencia): las reglas de siempre')
{
  const FLORENCIA = { lat: 43.7696, lng: 11.2558 }
  const parada = (nombre, lat, lng) => ({ id: `p-${nombre}`, name: nombre, coordinates: { lat, lng } })
  const ruta = (id, fechaExcursion = '2026-03-12') => ({
    id,
    destination: 'Roma',
    answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
    days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('Coliseo', 41.8902, 12.4922)] }],
    excursionesHechas: [{ id: 'florencia_tren', dayId: 'd4', fecha: fechaExcursion, nombre: 'Florencia', sitios: ['Florencia'] }],
  })
  const nuevo = (opciones = {}) => {
    const r = repoEnMemoria()
    if (opciones.sinPase) r.sinPaseDe = async () => true
    r.e.viajes.push({ id: 't', traveler_id: 'u', es_duo: false, route: ruta('t', opciones.fecha) })
    const reloj = { ahora: new Date(opciones.hoy ?? '2026-03-13T12:00:00Z') }
    const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => reloj.ahora, azar: () => 0, cobro: false })
    return { r, s, reloj }
  }
  const destinoFlorencia = (resp) => (resp?.nuevos ?? []).some((m) => m.tipo === 'destino_nuevo' && /Florencia/.test(m.nombre))
  const visto = (s, fecha = '2026-03-12', extra = {}) => s.visto('u', { trip_id: 't', nombre: 'Florencia', stop_id: `excursion:florencia_tren:${fecha}:0`, instante: `${fecha}T12:00:00Z`, recibido_en: `${fecha}T12:00:00Z`, ...extra })
  // a) con la ubicación en Florencia, ese día, dentro del viaje: sí.
  {
    const { r, s } = nuevo()
    const resp = await visto(s, '2026-03-12', { ubicacion: FLORENCIA })
    debe(destinoFlorencia(resp) && r.e.logros.some((l) => l.logro === 'destino_nuevo' && /florencia/i.test(l.escalon)), '7-visto-cerca', '[He terminado] en Florencia, con la ubicación allí: Florencia cuenta como destino')
    debe(r.e.hechos.some((h) => h.destino === '_excursion' && h.sitio === 'florencia'), '7-prueba-guardada', 'y queda guardada la prueba de haber estado (un hecho `_excursion`)')
    const c = await s.cargar('u')
    debe(c.excursiones.length === 1, '7-cargar-con-prueba', 'al cargar la cuenta, la excursión cuenta (tiene su prueba)')
  }
  // b) sin ubicación: no.
  {
    const { s, r } = nuevo()
    const resp = await visto(s, '2026-03-12')
    const c = await s.cargar('u')
    debe(!destinoFlorencia(resp) && c.excursiones.length === 0 && !r.e.logros.some((l) => l.logro === 'destino_nuevo'), '7-visto-sin-ubicacion', 'sin ubicación, el Visto no da Florencia; y aunque la excursión esté guardada en la ruta, sin prueba no cuenta')
  }
  // c) con la ubicación lejos (Roma): no.
  {
    const { s } = nuevo()
    const resp = await visto(s, '2026-03-12', { ubicacion: { lat: 41.9, lng: 12.5 } })
    debe(!destinoFlorencia(resp), '7-visto-lejos', 'estando en Roma (lejos de Florencia), no')
  }
  // d) fecha futura: nunca.
  {
    const { s, r } = nuevo({ hoy: '2026-03-11T12:00:00Z' })
    const resp = await visto(s, '2026-03-12', { ubicacion: FLORENCIA })
    debe(!destinoFlorencia(resp) && !r.e.hechos.some((h) => h.destino === '_excursion'), '7-futuro', 'una excursión con fecha de mañana no cuenta hoy')
  }
  // e) fecha fuera del viaje.
  {
    const { s } = nuevo({ fecha: '2026-04-20', hoy: '2026-04-21T12:00:00Z' })
    const resp = await visto(s, '2026-04-20', { ubicacion: FLORENCIA })
    debe(!destinoFlorencia(resp), '7-fuera-del-viaje', 'una excursión fuera de las fechas del viaje no cuenta')
  }
  // f) fuera del plazo de 30 días.
  {
    const { s } = nuevo({ hoy: '2026-05-20T12:00:00Z' })
    const resp = await visto(s, '2026-03-12', { ubicacion: FLORENCIA })
    debe(!destinoFlorencia(resp), '7-fuera-de-plazo', 'pasados los 30 días después del viaje ya no se puede reclamar')
  }
  // g) sin pase ni día de prueba.
  {
    const { s } = nuevo({ sinPase: true })
    const resp = await visto(s, '2026-03-12', { ubicacion: FLORENCIA })
    debe(!destinoFlorencia(resp), '7-sin-pase', 'sin pase ni día de prueba de HOY (administrador sin pase), no')
  }
  // h) después, con una foto de ese día hecha en Florencia: sí. Con la fecha de otro día: no.
  {
    const { s, r } = nuevo()
    const fotoOtroDia = await s.foto('u', { trip_id: 't', libre: true, origen: 'app', tomada_en: '2026-03-13T09:00:00Z', ubicacion: FLORENCIA, recibido_en: '2026-03-13T09:00:05Z' })
    debe(!destinoFlorencia(fotoOtroDia) && !r.e.hechos.some((h) => h.destino === '_excursion'), '7-foto-otro-dia', 'una foto de Florencia hecha otro día (no el de la excursión) no vale')
    const fotoLejos = await s.foto('u', { trip_id: 't', libre: true, origen: 'app', tomada_en: '2026-03-12T09:00:00Z', ubicacion: { lat: 41.9, lng: 12.5 }, recibido_en: '2026-03-12T09:00:05Z' })
    debe(!destinoFlorencia(fotoLejos), '7-foto-lejos', 'una foto del día de la excursión pero hecha en Roma no vale')
    const fotoBuena = await s.foto('u', { trip_id: 't', libre: true, origen: 'app', tomada_en: '2026-03-12T09:00:00Z', ubicacion: FLORENCIA, recibido_en: '2026-03-12T09:00:05Z' })
    debe(destinoFlorencia(fotoBuena), '7-foto-buena', 'una foto hecha en Florencia el día de la excursión da Florencia')
  }
  // i) una excursión guardada en la ruta SIN ninguna prueba (de antes) no da el destino al cargar.
  {
    const { s } = nuevo()
    const c = await s.cargar('u')
    debe(c.excursiones.length === 0, '7-sin-prueba', 'una excursión solo apuntada en la ruta, sin Visto ni foto de allí, no suma destinos')
  }
}

/* ───────────── 8. La vuelta al mundo: 3 paradas vistas ───────────── */
console.log('8. La vuelta al mundo: los km de un viaje cuentan con al menos 3 paradas vistas')
{
  const ruta = {
    id: 'x',
    destination: 'Roma',
    answers: { dateRange: { start: '2026-03-10', end: '2026-03-14' }, originPlace: { name: 'Madrid, España', countryCode: 'ES', coordinates: { lat: 40.4168, lng: -3.7038 } } },
    days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'p1', name: 'Coliseo', coordinates: { lat: 41.8902, lng: 12.4922 } }] }],
  }
  const hoy = '2026-03-20'
  debe(kmPorViaje([{ id: 'x', route: ruta, paradasVistas: 3 }], hoy).length === 1, '8-con-tres', 'con 3 paradas vistas, el viaje suma sus km')
  debe(kmPorViaje([{ id: 'x', route: ruta, paradasVistas: 2 }], hoy).length === 0, '8-con-dos', 'con 2, no suma')
  debe(kmPorViaje([{ id: 'x', route: ruta, paradasVistas: 0 }], hoy).length === 0, '8-con-cero', 'con ninguna, tampoco')
  debe(paradasVistasDeLaRuta({ days: [{ id: 'd', stops: [{ id: 'a', checkedInAt: 1 }, { id: 'b', checkedInAt: null }, { id: 'c', checkedInAt: 2 }] }] }) === 2, '8-movil', 'en el móvil se cuentan las paradas con [Visto]')
  // Por el servicio, con los Vistos de verdad (ubicación cerca).
  const parada = (n, id, lat, lng) => ({ id, name: n, coordinates: { lat, lng } })
  const rutaS = { ...ruta, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [parada('Coliseo', 's1', 41.8902, 12.4922), parada('Panteón', 's2', 41.8986, 12.4769), parada('Fontana de Trevi', 's3', 41.9009, 12.4833)] }] }
  const r = repoEnMemoria()
  r.e.viajes.push({ id: 'tv', traveler_id: 'u', es_duo: false, route: { ...rutaS, id: 'tv' } })
  const reloj = { ahora: new Date('2026-03-11T12:00:00Z') }
  const s = crearServicioLogros({ repo: r, datos, catalogos, ahora: () => reloj.ahora, azar: () => 0, cobro: false })
  const ver = (sitio, id, hora) => s.visto('u', { trip_id: 'tv', sitio, stop_id: id, instante: `2026-03-11T${hora}:00Z`, recibido_en: `2026-03-11T${hora}:00Z`, ubicacion: { ...coordenadasDeSitio(catalogos, 'roma', sitio), precision: 10 } })
  await ver('coliseo', 's1', '09:00')
  await ver('panteon', 's2', '10:00')
  reloj.ahora = new Date('2026-03-20T12:00:00Z')
  const con2 = await s.cargar('u')
  debe(con2.km.length === 0, '8-servicio-dos', `por el servicio, con 2 paradas vistas no hay km (${con2.km.length})`)
  const fin2 = await s.viajeAcabado('u', { trip_id: 'tv' })
  debe(!(fin2.nuevos ?? []).some((m) => m.logro === 'vuelta_al_mundo'), '8-servicio-dos-logro', 'ni logro de la vuelta al mundo')
  reloj.ahora = new Date('2026-03-11T14:00:00Z')
  await ver('fontana_de_trevi', 's3', '11:00')
  reloj.ahora = new Date('2026-03-20T12:00:00Z')
  const con3 = await s.cargar('u')
  debe(con3.km.length === 1 && con3.km[0].km > 2000, '8-servicio-tres', `con 3 paradas vistas el viaje suma sus km (${con3.km.map((x) => Math.round(x.km))})`)
  const fin3 = await s.viajeAcabado('u', { trip_id: 'tv' })
  debe((fin3.nuevos ?? []).some((m) => m.logro === 'vuelta_al_mundo'), '8-servicio-tres-logro', 'y, al acabar, gana la primera meta de «La vuelta al mundo»')
}

/* ───────────── 9. Los documentos y la migración ───────────── */
console.log('9. Documentos y migración')
{
  const existe = (f) => fs.existsSync(f)
  debe(existe('docs/dias/MIGRACION_V97a_pionero.sql') && existe('docs/dias/COMPROBAR_V97a.sql'), '9-migracion', 'la migración y su COMPROBAR están en docs/dias')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /V97a|pionero_sin_admins/i.test(f) || /logro_orden_pionero_sin_admins/.test(fs.readFileSync(`supabase/migrations/${f}`, 'utf8'))), '9-fuera-de-migrations', 'NO está en supabase/migrations (la aplica Eric)')
  const tabla = existe('docs/dias/LOGROS_COMO_SE_GANAN.md') ? fs.readFileSync('docs/dias/LOGROS_COMO_SE_GANAN.md', 'utf8') : ''
  debe(/V97a/.test(tabla), '9-tabla', 'la tabla de cómo se gana cada logro habla de la V97a')
  for (const f of ['docs/dias/REPASO_V97a.md', 'docs/dias/DECISIONES_V97a.md']) if (existe(f)) {
    const t = fs.readFileSync(f, 'utf8')
    debe([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((n) => new RegExp(`(^|\\n)\\s*(\\d+\\.|[-*|]|#+)?\\s*\\**\\s*(Punto )?${n}[.:) ]`).test(t) || t.includes(`${n}.`)), '9-' + f.split('/').pop(), `${f}: una línea por cada punto`)
    debe(/Perfil/.test(t) && /\[\+\]|\+/.test(t) || f.endsWith('REPASO_V97a.md'), '9-punto-10', 'el punto 10 (el [+] centrado) está apuntado')
  }
}

console.log(`\nV97a: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
