// (P2c) Las fechas del viaje EN LA BASE DE DATOS (migración 0096), en un Postgres de verdad (PGlite) con TODAS las migraciones. No toca producción.
//   node scripts/destino/pruebaP2c_fechas_sql.mjs
import fs from 'node:fs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let comprobaciones = 0
const fallos = []
const debe = (cond, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log('  ✗', texto)
  }
}

const noAplicadas = []
const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_.*\.sql$/, alFallar: (m) => noAplicadas.push(m) })
const { db, q, como, servidor, nuevoUsuario } = bd
debe(!noAplicadas.some((x) => x.startsWith('0096')), `la 0096 se aplica (${noAplicadas.filter((x) => x.startsWith('0096')).join(' | ')})`)
debe(!noAplicadas.some((x) => /^00(01|20|21|31|32|72|91|95)_/.test(x)), `las migraciones de las que depende se aplican (${noAplicadas.join(' | ').slice(0, 300)})`)
const sql0096 = fs.readFileSync('supabase/migrations/0096_fechas_del_viaje.sql', 'utf8')
await db.exec(sql0096) // idempotente: pegada dos veces
const comprobar = (await q(fs.readFileSync('docs/dias/COMPROBAR_0096.sql', 'utf8')))
debe(comprobar.length === 1 && comprobar[0].todo === true, 'COMPROBAR_0096.sql da UNA fila con todo = true')
await db.exec('drop trigger trips_comprobar_fechas on public.trips')
debe((await q(fs.readFileSync('docs/dias/COMPROBAR_0096.sql', 'utf8')))[0].todo === false, 'sin el disparador, COMPROBAR_0096.sql da todo = false')
await db.exec(sql0096)
await db.exec('revoke execute on function public.empezar_de_cero(uuid) from authenticated')

const dia = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
let n = 0
const ruta = (start, end, extra = {}) => ({ id: `r${++n}`, destination: 'Roma', days: [{ id: 'd1', stops: [{ id: 's1' }] }], answers: start === null && end === null ? {} : { dateRange: { start, end } }, ...extra })
const conFechas = (r, start, end) => ({ ...r, answers: { ...r.answers, dateRange: end === undefined ? undefined : { start, end } } })

const uid = await nuevoUsuario('viajero@x.es')
/** Un viaje ya existente (lo siembra el servidor, que puede todo). */
const sembrar = async (start, end, dueno = uid) => {
  const r = ruta(start, end)
  const id = (await servidor(() => q('insert into public.trips (traveler_id, route) values ($1, $2) returning id', [dueno, JSON.stringify(r)])))[0].id
  return { id, r }
}
const intenta = async (fn) => {
  try {
    await fn()
    return null
  } catch (error) {
    return String(error.message)
  }
}
const crear = (r, quien = uid) => intenta(() => como(quien, () => q('insert into public.trips (traveler_id, route) values ($1, $2) returning id', [quien, JSON.stringify(r)])))
const guardar = async (id, r, quien = uid) => {
  let filas = 0
  const error = await intenta(() => como(quien, async () => (filas = (await q('update public.trips set route = $2, updated_at = now() where id = $1 returning id', [id, JSON.stringify(r)])).length)))
  return error ?? (filas === 1 ? null : `no se actualizó (${filas})`)
}
const bloquea = (error, motivo, texto) => debe(error != null && error.includes(motivo), `BLOQUEA ${texto} (${error ?? 'pasó'})`)
const pasa = (error, texto) => debe(error == null, `PASA ${texto} (${error})`)

/* (a) Crear */
bloquea(await crear(ruta(dia(-9), dia(-5))), 'viaje_pasado', '(a) crear un viaje que acabó hace días')
bloquea(await crear(ruta(dia(-9), dia(-2))), 'viaje_pasado', '(a) crear un viaje que acabó anteayer')
pasa(await crear(ruta(dia(-4), dia(-1))), 'margen: crear un viaje que acaba ayer en UTC (hoy en otro país)')
pasa(await crear(ruta(dia(-2), dia(3))), 'crear un viaje que ya ha empezado pero acaba después')
pasa(await crear(ruta(dia(10), dia(14))), 'crear un viaje futuro')
pasa(await crear(ruta(null, null)), 'crear un viaje sin fechas')
pasa(await crear(ruta('mañana', '2026-13-40')), 'una fecha mal escrita no rompe el guardado')

/* (b) Empezado */
const enMarcha = await sembrar(dia(-3), dia(3))
bloquea(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(-2), dia(3))), 'viaje_empezado', '(b) cambiar el día de empezar')
bloquea(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(5), dia(11))), 'viaje_empezado', '(b) mover el viaje entero al futuro')
bloquea(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(-3), dia(-2))), 'viaje_empezado', '(b) dejar el último día antes de hoy')
bloquea(await guardar(enMarcha.id, conFechas(enMarcha.r, undefined, undefined)), 'viaje_empezado', '(b) quitar las fechas')
pasa(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(-3), dia(4))), 'añadir un día al final durante el viaje')
pasa(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(-3), dia(2))), 'quitar un día futuro durante el viaje')
pasa(await guardar(enMarcha.id, conFechas(enMarcha.r, dia(-3), dia(-1))), 'margen: acabar «ayer» en UTC')
const empiezaAyer = await sembrar(dia(-1), dia(5))
bloquea(await guardar(empiezaAyer.id, conFechas(empiezaAyer.r, dia(0), dia(5))), 'viaje_empezado', '(b) empezado ayer: el inicio no cambia')
const empiezaHoy = await sembrar(dia(0), dia(5))
pasa(await guardar(empiezaHoy.id, conFechas(empiezaHoy.r, dia(1), dia(6))), 'margen: el que empieza hoy en UTC aún se puede mover (en otro país es mañana)')

/* (c) Acabado */
const acabado = await sembrar(dia(-12), dia(-6))
bloquea(await guardar(acabado.id, conFechas(acabado.r, dia(-12), dia(3))), 'viaje_acabado', '(c) alargar un viaje acabado')
bloquea(await guardar(acabado.id, conFechas(acabado.r, dia(20), dia(26))), 'viaje_acabado', '(c) llevar al futuro un viaje acabado')
bloquea(await guardar(acabado.id, conFechas(acabado.r, dia(-12), dia(-8))), 'viaje_acabado', '(c) acortar un viaje acabado')
bloquea(await guardar(acabado.id, conFechas(acabado.r, undefined, undefined)), 'viaje_acabado', '(c) quitar las fechas a un viaje acabado')

/* Todo lo demás sigue funcionando */
for (const [nombre, viaje] of [['en marcha', await sembrar(dia(-3), dia(3))], ['acabado', await sembrar(dia(-12), dia(-6))]]) {
  const visto = { ...viaje.r, days: [{ id: 'd1', stops: [{ id: 's1', checkedInAt: new Date().toISOString() }] }] }
  pasa(await guardar(viaje.id, visto), `un Visto (ruta con las mismas fechas), viaje ${nombre}`)
  pasa(await intenta(() => como(uid, () => q("update public.trips set bookings = '{\"reservations\": []}'::jsonb, wishlist = '[\"x\"]'::jsonb where id = $1", [viaje.id]))), `reservas y lo demás, viaje ${nombre}`)
  pasa(await intenta(() => como(uid, () => q('insert into public.stop_visits (user_id, trip_id, day_id, stop_id) values ($1,$2,$3,$4)', [uid, viaje.id, 'd1', 's1']))), `una visita, viaje ${nombre}`)
  pasa(await intenta(() => como(uid, () => q('insert into public.trip_photos (user_id, trip_id, day_id, day_number, storage_path, width, height, bytes) values ($1,$2,$3,1,$4,10,10,10)', [uid, viaje.r.id, 'd1', `${uid}/${viaje.r.id}.jpg`]))), `una foto, viaje ${nombre}`)
  pasa(await intenta(() => como(uid, () => q("insert into public.trip_gastos (trip_id, autor_id, nombre, precio, ambito) values ($1, $2, 'Cena', '{\"amount\": 30, \"currency\": \"EUR\"}'::jsonb, 'mio')", [viaje.id, uid]))), `un gasto, viaje ${nombre}`)
  pasa(await intenta(() => servidor(() => q("insert into public.achievements (user_id, logro, escalon, destino, trip_id) values ($1,'sello',$3,'roma',$2)", [uid, viaje.id, nombre === 'acabado' ? 'plata' : 'bronce']))), `un logro, viaje ${nombre}`)
  pasa(await intenta(() => como(uid, async () => {
    const f = await q('delete from public.trips where id = $1 returning id', [viaje.id])
    if (f.length !== 1) throw new Error(`no se borró (${f.length})`)
  })), `borrar el viaje ${nombre}`)
}
const sinEmpezar = await sembrar(dia(10), dia(14))
pasa(await guardar(sinEmpezar.id, conFechas(sinEmpezar.r, dia(20), dia(22))), 'antes del viaje, las fechas se cambian')
const sinFechas = await sembrar(null, null)
pasa(await guardar(sinFechas.id, conFechas(sinFechas.r, dia(5), dia(8))), 'poner fechas a un viaje que no las tenía')

/* El servidor y el SQL Editor pueden todo */
const delServidor = await sembrar(dia(-12), dia(-6))
pasa(await intenta(() => servidor(() => q('update public.trips set route = $2 where id = $1', [delServidor.id, JSON.stringify(conFechas(delServidor.r, dia(1), dia(2)))]))), 'el servidor cambia las fechas de un viaje acabado')
pasa(await intenta(() => db.query('update public.trips set route = route where id = $1', [delServidor.id])), 'el SQL Editor (sin cuenta) guarda sin problema')

/* El administrador con el «Modo viajes de prueba». Primero, sin la columna de la cuenta en la base de prueba: manda lo que dice el pase de sesión. */
const conPase = async (jefe, metadata, fn) => {
  await db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: jefe, role: 'authenticated', app_metadata: metadata })])
  await db.exec('set role authenticated')
  try {
    await fn()
  } finally {
    await db.exec('reset role')
    await db.query("select set_config('request.jwt.claims', '', false)")
  }
}
const jefe = await nuevoUsuario('jefe@x.es')
const delJefe = await sembrar(dia(-12), dia(-6), jefe)
pasa(await intenta(() => conPase(jefe, { modo_pruebas: true }, () => q('update public.trips set route = $2 where id = $1', [delJefe.id, JSON.stringify(conFechas(delJefe.r, dia(-20), dia(-15)))]))), 'modo de pruebas (por el pase): cambiar un viaje acabado')
/* Con la columna de verdad de Supabase (`raw_app_meta_data`): manda la cuenta. */
await db.exec("alter table auth.users add column raw_app_meta_data jsonb default '{}'::jsonb")
await q("update auth.users set raw_app_meta_data = '{\"modo_pruebas\": true}'::jsonb where id = $1", [jefe])
pasa(await crear(ruta(dia(-30), dia(-25)), jefe), 'modo de pruebas: crear un viaje pasado')
pasa(await guardar(delJefe.id, conFechas(delJefe.r, dia(-12), dia(-6)), jefe), 'modo de pruebas: cambiar las fechas de un viaje acabado')
const marchaJefe = await sembrar(dia(-3), dia(3), jefe)
pasa(await guardar(marchaJefe.id, conFechas(marchaJefe.r, dia(-5), dia(-4)), jefe), 'modo de pruebas: cambiar el inicio y acabar antes de hoy')
await q("update auth.users set raw_app_meta_data = '{\"modo_pruebas\": false}'::jsonb where id = $1", [jefe])
bloquea(await intenta(() => conPase(jefe, { modo_pruebas: true }, () => q('update public.trips set route = $2 where id = $1', [delJefe.id, JSON.stringify(conFechas(delJefe.r, dia(-20), dia(-15)))]))), 'viaje_acabado', 'con el modo apagado en la cuenta, un pase de antes ya no vale')
bloquea(await crear(ruta(dia(-30), dia(-25)), jefe), 'viaje_pasado', 'sin el modo, el administrador tampoco crea viajes pasados')
/* Un viajero no se lo puede poner a sí mismo desde los datos que él escribe. */
await q("update auth.users set raw_user_meta_data = '{\"modo_pruebas\": true}'::jsonb where id = $1", [uid])
bloquea(await crear(ruta(dia(-30), dia(-25))), 'viaje_pasado', 'lo que el viajero escribe en su perfil no cuenta')

/* «Empezar de cero» y «Borrar mi cuenta» con viajes de todo tipo */
const otro = await nuevoUsuario('otro@x.es')
await sembrar(dia(-12), dia(-6), otro)
await sembrar(dia(-3), dia(3), otro)
pasa(await intenta(() => servidor(() => q('select public.empezar_de_cero($1)', [otro]))), '«Empezar de cero» con un viaje acabado y otro en marcha')
debe((await q('select count(*)::int as n from public.trips where traveler_id = $1', [otro]))[0].n === 0, 'y sus viajes se han borrado')
await sembrar(dia(-12), dia(-6), otro)
pasa(await intenta(async () => {
  await servidor(() => q('select public.empezar_de_cero($1)', [otro]))
  await db.query('delete from public.travelers where id = $1', [otro])
  await db.query('delete from auth.users where id = $1', [otro])
}), '«Borrar mi cuenta» (empezar de cero y fuera la cuenta)')

/* Un invitado que guarda el viaje de otro no se salta la regla: la ve el disparador, sea quien sea. */
debe(/before insert or update of route on public\.trips/.test(sql0096), 'el disparador mira toda escritura de la ruta')

console.log(`\n${comprobaciones} comprobaciones, ${fallos.length} fallos`)
await db.close()
process.exit(fallos.length ? 1 : 0)
