// La prueba de la tanda UNETE1: la página jutrip.app/unete, la ruta POST /api/unete, la tabla `inscripciones` (docs/dias/MIGRACION_UNETE1.sql) y los dos apartados del Panel (Edición Cero y Lista de espera).
// Todo contra una base de pruebas (PGlite, un Postgres dentro de Node) y un servidor de pruebas en un puerto al azar: NADA toca Supabase de producción y NO se manda ningún correo.
//   node scripts/destino/pruebaUnete1.mjs            (todo)      ·      ... servidor     ·     ... pagina     ·     ... panel (las pantallas del Panel: necesita el Vite estable en 5173; CAPTURAS=1 guarda capturas)
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import express from 'express'
import { crearBaseDePrueba, crearAdminDePrueba } from './_baseDeDatosPrueba.mjs'
import { registrarRutasUnete, validarInscripcion, fechaValida, fueraDeFechas, crearLimitePorIp, LIMITE_POR_VENTANA, VENTANA_MS } from '../../server/unete.js'
import { registrarRutasPanel } from '../../server/panel/index.js'
import { celdaCsv, csvDe, filtrosDe, TOPE_CSV } from '../../server/panel/inscripciones.js'
import { abrirApp } from './_enLaApp.mjs'

const parte = process.argv[2] ?? 'todo'
let comprobaciones = 0
const fallos = []
const debe = (cond, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push(texto)
    console.log('  FALLO', texto)
  }
}

// ── La base de datos: las migraciones de siempre (las que necesita auth) y, encima, LA NUEVA (a mano, como la pega Eric) ──
const bd = await crearBaseDePrueba({ alFallar: () => {} })
const { q, db } = bd
const sql = fs.readFileSync('docs/dias/MIGRACION_UNETE1.sql', 'utf8')
const comprobar = fs.readFileSync('docs/dias/COMPROBAR_UNETE1.sql', 'utf8')

async function parteServidor() {
  console.log('1. La migración y la seguridad de la tabla')
  debe((await q('select to_regclass($1) as t', ['public.inscripciones']))[0].t === null, 'antes de pegar la migración la tabla no existe')
  debe((await q(comprobar))[0].migracion_unete1 === 'Falta algo', 'COMPROBAR_UNETE1.sql dice «Falta algo» con la migración sin pegar')
  await db.exec(sql)
  await db.exec(sql) // repetible: pegada otra vez
  const c = await q(comprobar)
  debe(c.length === 1 && c[0].migracion_unete1 === 'Aplicada', `COMPROBAR_UNETE1.sql dice «Aplicada» con la migración pegada (y repetida) (${JSON.stringify(c[0])})`)
  debe(/SIN APLICAR/.test(sql.split('\n')[0]) && /COMPROBAR_UNETE1\.sql/.test(sql.split('\n')[0]), 'la cabecera dice «SIN APLICAR» y nombra su COMPROBAR')
  debe(/enable row level security/i.test(sql) && !/create policy/i.test(sql), 'la tabla tiene RLS activada y NINGUNA regla (create policy) en el SQL')
  debe(/revoke all on public\.inscripciones from public, anon, authenticated/i.test(sql), 'el SQL le quita todo a public, anon y authenticated')
  debe((await q("select relrowsecurity as r from pg_class where oid = to_regclass('public.inscripciones')"))[0].r === true, 'RLS activada en la base')
  debe((await q("select count(*)::int as n from pg_policies where tablename = 'inscripciones'"))[0].n === 0, 'ninguna política en la tabla')
  const uid = await bd.nuevoUsuario('persona@x.es', false, 'Persona')
  const uidAnon = await bd.nuevoUsuario('anon@x.es', true)
  for (const [quien, rol] of [[uid, 'authenticated'], [uidAnon, 'authenticated']]) {
    let leyo = true
    try {
      await bd.como(quien, () => q('select * from public.inscripciones'), { rol })
    } catch {
      leyo = false
    }
    debe(!leyo, `un usuario con sesión no puede leer la tabla (${rol})`)
    let escribio = true
    try {
      await bd.como(quien, () => q("insert into public.inscripciones (tipo, nombre, correo) values ('lista', 'x', 'x@x.es')"), { rol })
    } catch {
      escribio = false
    }
    debe(!escribio, 'un usuario con sesión no puede escribir en la tabla')
  }
  let anonLee = true
  try {
    await db.exec('reset role')
    await db.exec('set role anon')
    await q('select * from public.inscripciones')
  } catch {
    anonLee = false
  } finally {
    await db.exec('reset role')
  }
  debe(!anonLee, 'la clave pública (anon) no puede leer la tabla')
  const FUN = ['inscripcion_guardar(jsonb)', 'inscripciones_lista(jsonb)', 'inscripciones_resumen()', 'inscripcion_cambiar(jsonb)', 'inscripcion_a_lista(uuid)']
  let cerradas = 0
  for (const f of FUN) if (!(await q(`select has_function_privilege('authenticated', 'public.${f}', 'execute') or has_function_privilege('anon', 'public.${f}', 'execute') as ok`))[0].ok) cerradas++
  debe(cerradas === FUN.length, 'ninguna función inscripcion* está abierta a «authenticated» ni a «anon»')
  debe((await q("select has_function_privilege('service_role', 'public.inscripciones_lista(jsonb)', 'execute') as ok"))[0].ok, 'el servidor (service_role) sí puede llamarlas')
  debe(!/user_id|auth\.users|references auth/i.test(sql.replace(/--.*$/gm, '')), 'la tabla no apunta a ninguna cuenta (sin user_id): no aplica «Empezar de cero»')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /unete|inscripciones/i.test(f) || /inscripciones/.test(fs.readFileSync(`supabase/migrations/${f}`, 'utf8'))), 'la migración NO está en supabase/migrations (no se aplica sola)')

  // ── 2. Las piezas puras ──
  console.log('2. Validación (piezas puras)')
  const buenaCero = { tipo: 'cero', nombre: 'Ana', correo: ' ANA@Correo.ES ', destino: 'Roma', ida: '2027-01-20', vuelta: '2027-01-25', movil: 'iPhone', pais: 'España', privacidad: true, origen: 'TikTok!' }
  const v = validarInscripcion(buenaCero)
  debe(v.ok && v.dato.correo === 'ana@correo.es' && v.dato.origen === 'tiktok' && v.dato.fuera_de_fechas === false, 'cero válido: correo en minúsculas, origen limpio, dentro de fechas')
  debe(!validarInscripcion({ ...buenaCero, tipo: 'otra' }).ok && !validarInscripcion({ ...buenaCero, tipo: undefined }).ok && !validarInscripcion(null).ok && !validarInscripcion([]).ok, 'el tipo solo puede ser cero o lista')
  for (const malo of ['', 'sin-arroba', 'a@b', 'a b@c.es', 'a@@b.es', 'x'.repeat(250) + '@x.es']) debe(!validarInscripcion({ ...buenaCero, correo: malo }).ok, `correo malo rechazado: «${malo.slice(0, 20)}»`)
  for (const mala of [false, undefined, 'true', 1, 'on']) debe(!validarInscripcion({ ...buenaCero, privacidad: mala }).ok, `privacidad ${JSON.stringify(mala)} rechazada (solo vale true)`)
  debe(!validarInscripcion({ ...buenaCero, nombre: '   ' }).ok && !validarInscripcion({ ...buenaCero, destino: '' }).ok && !validarInscripcion({ ...buenaCero, movil: 'Nokia' }).ok && !validarInscripcion({ ...buenaCero, pais: '' }).ok, 'faltan nombre, destino, móvil o país: rechazado')
  debe(!validarInscripcion({ ...buenaCero, vuelta: '2027-01-10' }).ok && !validarInscripcion({ ...buenaCero, ida: '2027-02-30' }).ok && !validarInscripcion({ ...buenaCero, ida: 'mañana' }).ok && !validarInscripcion({ ...buenaCero, ida: '2099-01-01' }).ok, 'fechas: vuelta antes que ida, día que no existe, texto o año absurdo: rechazado')
  debe(fechaValida('2027-02-28') === '2027-02-28' && fechaValida('2027-02-29') === '', 'fechaValida mira el calendario')
  debe([['2027-01-14', true], ['2027-01-15', false], ['2027-02-20', false], ['2027-02-21', true], ['2027-03-01', true], ['2026-12-31', true]].every(([d, f]) => fueraDeFechas(d) === f), 'fuera_de_fechas: solo del 15 de enero al 20 de febrero de 2027 está dentro')
  const largo = validarInscripcion({ ...buenaCero, nombre: 'N'.repeat(500), comentario: 'c'.repeat(5000), pais: 'P'.repeat(500), destino: 'D'.repeat(500), con_quien: 'q'.repeat(500), como: 'k'.repeat(500) })
  debe(largo.ok && largo.dato.nombre.length === 120 && largo.dato.comentario.length === 1000 && largo.dato.pais.length === 80 && largo.dato.destino.length === 60 && largo.dato.con_quien.length === 40 && largo.dato.como.length === 40, 'longitudes máximas: lo que sobra se recorta')
  const lista = validarInscripcion({ tipo: 'lista', nombre: 'Leo', correo: 'leo@x.es', privacidad: true, destinos: [...Array.from({ length: 40 }, (_, i) => `Sitio ${i}`), 'Sitio 1', 'Roma'], otro_destino: 'O'.repeat(500), cuando: 'Abril-junio', movil: 'Android' })
  debe(lista.ok && lista.dato.destinos.length <= 15 && lista.dato.otro_destino.length === 120 && new Set(lista.dato.destinos).size === lista.dato.destinos.length, 'lista: como mucho 15 destinos sin repetir y «otro destino» de 120 letras')
  debe(validarInscripcion({ tipo: 'lista', nombre: 'Leo', correo: 'leo@x.es', privacidad: true }).ok, 'lista: sin destinos ni móvil también vale (solo hace falta nombre, correo y privacidad)')
  debe(validarInscripcion({ ...buenaCero, nombre: 'A\u0000B\u0007C' }).dato.nombre === 'A B C', 'se quitan los caracteres de control')

  // ── 3. La ruta POST /api/unete ──
  console.log('3. POST /api/unete')
  const consola = { log() {}, error: (...a) => consola.errores.push(a.join(' ')), errores: [] }
  let reloj = Date.parse('2026-12-07T10:00:00Z')
  const admin = crearAdminDePrueba(bd, new Map())
  const montar = async ({ adminX = admin, ahora = () => reloj, extra = () => {} } = {}) => {
    const app = express()
    app.use('/api/unete', express.json({ limit: '30kb' }))
    app.use(express.json())
    registrarRutasUnete(app, { admin: adminX, ahora, consola })
    app.use((err, _req, res, _next) => res.status(err.status || 500).json({ ok: false })) // (así la prueba no llena la pantalla con los errores esperados)
    extra(app)
    return new Promise((ok) => {
      const s = app.listen(0, '127.0.0.1', () => ok({ s, base: `http://127.0.0.1:${s.address().port}` }))
    })
  }
  const srv = await montar()
  let contadorIp = 0 // (cada envío, desde una IP distinta, para no chocar con el límite; el límite se prueba aparte)
  const enviar = async (cuerpo, { ip = `10.0.${++contadorIp}.1`, base = srv.base } = {}) => {
    const r = await fetch(`${base}/api/unete`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify(cuerpo) })
    return { estado: r.status, json: await r.json().catch(() => null) }
  }
  const filas = (t) => q('select * from public.inscripciones where tipo = $1 order by creado_en, id', [t])
  const n = async () => (await q('select count(*)::int as n from public.inscripciones'))[0].n

  let r = await enviar({ ...buenaCero, tipo: 'rara' })
  debe(r.estado === 400 && r.json.ok === false, 'tipo raro: 400 y no se guarda')
  r = await enviar({ ...buenaCero, correo: 'esto-no' })
  debe(r.estado === 400 && (await n()) === 0, 'correo malo: 400 y no se guarda')
  r = await enviar({ ...buenaCero, privacidad: false })
  debe(r.estado === 400 && /privacidad/.test(r.json.error) && (await n()) === 0, 'sin privacidad: error y no se guarda')
  r = await enviar({ ...buenaCero, web: 'http://spam.example' })
  debe(r.estado === 200 && r.json.ok === true && (await n()) === 0, 'la trampa «web»: responde ok pero NO guarda')
  r = await enviar({ ...buenaCero, correo: 'no-es-correo', web: 'x' })
  debe(r.estado === 200 && r.json.ok === true && (await n()) === 0, 'la trampa «web» responde igual aunque lo demás esté mal (no le dice nada al robot)')
  r = await enviar(buenaCero)
  debe(r.estado === 200 && r.json.ok === true && (await n()) === 1, 'cero válido: se guarda')
  let f = (await filas('cero'))[0]
  debe(f.correo === 'ana@correo.es' && f.nombre === 'Ana' && f.destino === 'Roma' && String(f.ida.toISOString?.() ?? f.ida).startsWith('2027-01-20') && f.movil === 'iPhone' && f.pais === 'España' && f.estado === 'pendiente' && f.fuera_de_fechas === false && f.origen === 'tiktok' && f.prioridad === false, `la fila de cero lleva todo lo suyo (${JSON.stringify({ c: f.correo, e: f.estado, o: f.origen })})`)
  await q("update public.inscripciones set estado = 'elegido', notas = 'buena gente' where id = $1", [f.id])
  r = await enviar({ ...buenaCero, correo: 'ANA@CORREO.ES', nombre: 'Ana María', destino: 'Lisboa', comentario: 'cambio de planes' })
  f = (await filas('cero'))
  debe(r.json.ok && f.length === 1 && f[0].nombre === 'Ana María' && f[0].destino === 'Lisboa' && f[0].comentario === 'cambio de planes', 'repetir (otro uso de mayúsculas): ACTUALIZA sus datos y no duplica')
  debe(f[0].estado === 'elegido' && f[0].notas === 'buena gente', 'repetir no toca el estado ni las notas')
  for (const [ida, fuera] of [['2027-01-14', true], ['2027-01-15', false], ['2027-02-20', false], ['2027-02-21', true], ['2027-03-01', true]]) {
    await enviar({ ...buenaCero, correo: `f${ida}@x.es`, ida, vuelta: '2027-03-10' })
    debe((await q('select fuera_de_fechas from public.inscripciones where correo = $1', [`f${ida}@x.es`]))[0].fuera_de_fechas === fuera, `fuera_de_fechas con la ida ${ida} = ${fuera}`)
  }
  r = await enviar({ tipo: 'lista', nombre: 'Leo', correo: 'LEO@x.es', privacidad: true, destinos: ['Roma', 'Lisboa'], otro_destino: 'Kioto', cuando: 'Abril-junio', movil: 'Android', como: 'TikTok', origen: 'instagram' })
  const l = await filas('lista')
  debe(r.json.ok && l.length === 1 && l[0].correo === 'leo@x.es' && l[0].destinos.join() === 'Roma,Lisboa' && l[0].otro_destino === 'Kioto' && l[0].cuando === 'Abril-junio' && l[0].movil === 'Android' && l[0].ida === null && l[0].prioridad === false, 'lista válida: se guarda con sus destinos')
  await enviar({ tipo: 'lista', nombre: 'Leo B', correo: 'leo@x.es', privacidad: true, destinos: ['París'] })
  debe((await filas('lista')).length === 1 && (await filas('lista'))[0].destinos.join() === 'París' && (await filas('lista'))[0].nombre === 'Leo B', 'lista repetida: actualiza, no duplica')
  await enviar({ ...buenaCero, correo: 'leo@x.es' })
  debe((await q("select count(*)::int as n from public.inscripciones where correo = 'leo@x.es'"))[0].n === 2, 'el mismo correo puede estar una vez en cero y una vez en lista')
  r = await enviar({ ...buenaCero, correo: 'largo@x.es', nombre: 'N'.repeat(500), comentario: 'c'.repeat(5000) })
  const g = (await q("select nombre, comentario from public.inscripciones where correo = 'largo@x.es'"))[0]
  debe(r.json.ok && g.nombre.length === 120 && g.comentario.length === 1000, 'longitudes: lo largo se recorta al guardar')
  r = await enviar({ tipo: 'cero', correo: 'x@x.es', privacidad: true, nombre: 'a'.repeat(40_000) })
  debe(r.estado !== 200 && r.estado !== 500, 'un cuerpo de más de 30 KB no se acepta')
  const antes = await n()
  const mal = await fetch(`${srv.base}/api/unete`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{esto no es json' })
  debe(mal.status === 400 && (await n()) === antes, 'un cuerpo que no es JSON: 400 y no se guarda')

  // El límite por IP (reloj de mentira)
  const srv2 = await montar({ ahora: () => reloj })
  let oks = 0
  for (let i = 0; i < LIMITE_POR_VENTANA; i++) if ((await enviar({ tipo: 'lista', nombre: 'R', correo: `lim${i}@x.es`, privacidad: true }, { ip: '8.8.8.8', base: srv2.base })).estado === 200) oks++
  const pasado = await enviar({ tipo: 'lista', nombre: 'R', correo: 'lim-extra@x.es', privacidad: true }, { ip: '8.8.8.8', base: srv2.base })
  debe(oks === LIMITE_POR_VENTANA && pasado.estado === 429 && pasado.json.ok === false, `límite por IP: ${LIMITE_POR_VENTANA} envíos y el siguiente da 429`)
  debe((await q("select count(*)::int as n from public.inscripciones where correo = 'lim-extra@x.es'"))[0].n === 0, 'el que pasa del límite no se guarda')
  debe((await enviar({ tipo: 'lista', nombre: 'R', correo: 'otra-ip@x.es', privacidad: true }, { ip: '9.9.9.9', base: srv2.base })).estado === 200, 'otra IP distinta no está limitada')
  reloj += VENTANA_MS + 1000
  debe((await enviar({ tipo: 'lista', nombre: 'R', correo: 'despues@x.es', privacidad: true }, { ip: '8.8.8.8', base: srv2.base })).estado === 200, 'pasada la ventana, la IP vuelve a poder enviar')
  const lim = crearLimitePorIp({ ahora: () => 0, ventana: 1000, limite: 2 })
  debe(lim.permite('a') && lim.permite('a') && !lim.permite('a') && lim.permite('b'), 'crearLimitePorIp cuenta por IP')

  // Sin la migración / sin clave de servicio: error LIMPIO
  const sinTabla = { rpc: async () => ({ data: null, error: { message: 'function public.inscripcion_guardar(p) does not exist: ana@correo.es' } }) }
  const srv3 = await montar({ adminX: sinTabla })
  const rs = await enviar(buenaCero, { base: srv3.base })
  debe(rs.estado === 503 && rs.json.ok === false && typeof rs.json.error === 'string' && !/inscripcion_guardar|does not exist|ana@/.test(JSON.stringify(rs.json)), 'sin la migración: 503 con un mensaje limpio (sin detalles técnicos ni el correo)')
  debe(consola.errores.length > 0, 'el error se apunta en el registro del servidor (solo ahí)')
  const srv4 = await montar({ adminX: null })
  debe((await enviar(buenaCero, { base: srv4.base })).estado === 503, 'sin clave de servicio: 503 limpio')
  const revienta = await montar({ adminX: { rpc: async () => { throw new Error('boom') } } })
  const rr = await enviar(buenaCero, { base: revienta.base })
  debe(rr.estado === 500 && rr.json.ok === false, 'si la base lanza un error: 500 limpio, no se cae el servidor')
  for (const s of [srv2, srv3, srv4, revienta]) s.s.close()

  // ── 4. Los apartados del Panel ──
  console.log('4. Panel: Edición Cero y Lista de espera')
  const ENV = { LOGROS_ADMIN_EMAILS: 'admin@x.es' }
  const idAdmin = await bd.nuevoUsuario('admin@x.es', false, 'Admin')
  const idAna = await bd.nuevoUsuario('ana@x.es', false, 'Ana')
  admin.fichas.set('T-admin', idAdmin)
  admin.fichas.set('T-ana', idAna)
  admin.fichas.set('T-anon', uidAnon)
  const app = express()
  app.use(express.json())
  registrarRutasPanel(app, { admin, env: ENV, consola: { log() {}, error() {} } })
  const sp = await new Promise((ok) => {
    const s = app.listen(0, '127.0.0.1', () => ok({ s, base: `http://127.0.0.1:${s.address().port}` }))
  })
  const pedir = async (ruta, { token = 'T-admin', metodo = 'GET', cuerpo } = {}) => {
    const rp = await fetch(`${sp.base}${ruta}`, { method: metodo, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), 'content-type': 'application/json' }, ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}) })
    const bytes = new Uint8Array(await rp.clone().arrayBuffer())
    const texto = await rp.text()
    let json = null
    try {
      json = JSON.parse(texto)
    } catch {
      /* csv */
    }
    return { estado: rp.status, json, texto, cab: rp.headers, bom: bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf }
  }
  const RUTAS = [['GET', '/api/admin/inscripciones/resumen'], ['GET', '/api/admin/inscripciones?tipo=cero'], ['GET', '/api/admin/inscripciones?tipo=lista'], ['GET', '/api/admin/inscripciones/csv?tipo=cero'], ['POST', '/api/admin/inscripciones/cambiar', { id: '00000000-0000-0000-0000-000000000000', estado: 'elegido' }], ['POST', '/api/admin/inscripciones/a-lista', { id: '00000000-0000-0000-0000-000000000000' }]]
  for (const [metodo, ruta, cuerpo] of RUTAS) {
    const sinSesion = await pedir(ruta, { token: null, metodo, cuerpo })
    const noAdmin = await pedir(ruta, { token: 'T-ana', metodo, cuerpo })
    const anonimo = await pedir(ruta, { token: 'T-anon', metodo, cuerpo })
    debe(sinSesion.estado === 401 && noAdmin.estado === 403 && anonimo.estado === 403, `${ruta}: 401 sin sesión, 403 a quien no es administrador (${sinSesion.estado}/${noAdmin.estado}/${anonimo.estado})`)
    debe(!/ana@correo|leo@x/.test(noAdmin.texto + sinSesion.texto), `${ruta}: al que no es administrador no le llega ningún dato`)
  }

  // Datos: los de arriba + más, directos por la función (sin pasar por el límite de IP)
  await q('delete from public.inscripciones')
  const sembrar = (p) => admin.rpc('inscripcion_guardar', { p })
  const C = (nombre, correo, destino, ida, movil, pais, como, origen, extra = {}) => sembrar({ tipo: 'cero', nombre, correo, destino, ida, vuelta: ida.slice(0, 8) + '28', movil, pais, como, origen, comentario: '', con_quien: 'En pareja', fuera_de_fechas: fueraDeFechas(ida), ...extra })
  await C('Bea Sur', 'bea@x.es', 'Roma', '2027-02-10', 'Android', 'México', 'TikTok', 'tiktok')
  await C('Carla Uno', 'carla@x.es', 'Roma', '2027-01-18', 'iPhone', 'España', 'Instagram', 'instagram')
  await C('=Dani', 'dani@x.es', 'Madrid', '2027-01-25', 'Android', 'españa', 'Me lo han contado', '')
  await C('Eva Tarde', 'eva@x.es', 'Lisboa', '2027-03-05', 'iPhone', 'Portugal', 'YouTube', 'youtube')
  await C('Fran "Pancho", jr', 'fran@x.es', 'Londres', '2027-02-01', 'iPhone', 'Reino Unido', 'TikTok', 'tiktok')
  await C('Gus Temprano', 'gus@x.es', 'Roma', '2027-01-15', 'Android', 'Argentina', 'Otro', 'tiktok')
  await C('+Hugo', 'hugo@x.es', 'Praga', '2027-02-20', 'Android', 'Chile', 'Facebook', 'facebook')
  const ids = Object.fromEntries((await q('select id, correo from public.inscripciones')).map((x) => [x.correo.split('@')[0], x.id]))
  const lis = (nombre, correo, destinos, otro, cuando, movil, como, origen) => sembrar({ tipo: 'lista', nombre, correo, destinos, otro_destino: otro, cuando, movil, como, origen })
  await lis('Iris', 'iris@x.es', ['Roma', 'París'], 'Kioto', 'Abril-junio', 'iPhone', 'TikTok', 'tiktok')
  await lis('Juan', 'juan@x.es', ['Lisboa'], '', 'Aún no lo sé', 'Android', 'YouTube', '')
  await lis('Kira', 'kira@x.es', [], 'kioto', 'Julio-septiembre', 'Android', 'Instagram', 'instagram')
  await lis('Lola', 'lola@x.es', ['Roma'], 'Seúl', 'Enero-marzo 2027', 'iPhone', 'TikTok', 'tiktok')

  let rs0 = await pedir('/api/admin/inscripciones?tipo=cero')
  debe(rs0.estado === 200 && rs0.json.total === 7 && rs0.json.filas.length === 7, 'Edición Cero: la lista trae las 7 personas')
  debe(rs0.json.filas.map((x) => x.correo.split('@')[0]).join() === 'gus,carla,dani,fran,bea,hugo,eva', `ordenada por fecha de ida: quien viaja antes, arriba (${rs0.json.filas.map((x) => x.correo.split('@')[0]).join()})`)
  const ver = async (consulta, tipo = 'cero') => (await pedir(`/api/admin/inscripciones?tipo=${tipo}&${consulta}`)).json.filas.map((x) => x.correo.split('@')[0]).sort().join()
  debe((await ver('destino=Roma')) === 'bea,carla,gus', 'filtro por destino')
  debe((await ver('mes=1')) === 'carla,dani,gus' && (await ver('mes=2')) === 'bea,fran,hugo', 'filtro por mes de ida (enero y febrero)')
  debe((await ver('semana=3')) === 'carla' && (await ver('semana=2')) === 'gus', 'filtro por semana de ida (semana ISO)')
  debe((await ver('movil=Android')) === 'bea,dani,gus,hugo' && (await ver('movil=iPhone')) === 'carla,eva,fran', 'filtro por móvil')
  debe((await ver('pais=ESPAÑA')) === 'carla,dani', 'filtro por país (sin mirar mayúsculas)')
  debe((await ver('como=TikTok')) === 'bea,fran' && (await ver('origen=TIKTOK')) === 'bea,fran,gus', 'filtros por cómo nos conoció y por origen')
  debe((await ver('fuera=si')) === 'eva' && (await ver('fuera=no')) === 'bea,carla,dani,fran,gus,hugo', 'filtro de fuera de fechas, sí y no')
  debe((await ver('q=pancho')) === 'fran' && (await ver('q=HUGO@')) === 'hugo' && (await ver('q=%')) === '' && (await ver('q=_')) === '', 'el buscador mira nombre y correo, y % y _ no son comodines')
  debe((await ver('destino=Roma&movil=Android&mes=2')) === 'bea', 'filtros combinados')
  debe((await ver('estado=elegido')) === '', 'filtro por estado (aún nadie elegido)')
  debe((await ver('mes=13&semana=99&movil=Nokia&estado=raro&fuera=quizas')) === 'bea,carla,dani,eva,fran,gus,hugo', 'un filtro con un valor raro se ignora (no rompe nada)')

  // Estado y notas
  let cam = await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea, estado: 'elegido' } })
  debe(cam.estado === 200 && cam.json.fila.estado === 'elegido' && cam.json.fila.notas === null, 'cambiar el estado a «elegido»')
  cam = await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea, notas: 'Escribirle el lunes' } })
  debe(cam.estado === 200 && cam.json.fila.notas === 'Escribirle el lunes' && cam.json.fila.estado === 'elegido', 'guardar notas sin tocar el estado')
  debe((await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea, estado: 'volando' } })).estado === 400, 'un estado que no existe: 400')
  debe((await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: 'no-es-un-id', estado: 'elegido' } })).estado === 400, 'un id raro: 400')
  debe((await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea } })).estado === 400, 'sin estado ni notas: 400')
  debe((await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: '11111111-1111-1111-1111-111111111111', estado: 'elegido' } })).estado === 404, 'una persona que no existe: 404')
  cam = await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea, notas: 'x'.repeat(5000) } })
  debe(cam.json.fila.notas.length === 2000, 'las notas se recortan a 2000 letras')
  await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids.bea, notas: 'Escribirle el lunes' } })
  for (const [k, e] of [['carla', 'elegido'], ['dani', 'elegido'], ['gus', 'elegido'], ['hugo', 'descartado'], ['eva', 'lista de espera']]) await pedir('/api/admin/inscripciones/cambiar', { metodo: 'POST', cuerpo: { id: ids[k], estado: e } })
  debe((await ver('estado=elegido')) === 'bea,carla,dani,gus' && (await ver('estado=descartado')) === 'hugo', 'el filtro por estado ve los cambios')

  // Contadores
  const res = (await pedir('/api/admin/inscripciones/resumen')).json
  debe(res.ok && res.cero.total === 7 && res.cero.elegidos === 4 && res.cero.elegidos_android === 3 && res.cero.elegidos_iphone === 1, `contadores de Edición Cero: total 7, elegidos 4, Android 3, iPhone 1 (${JSON.stringify([res.cero.total, res.cero.elegidos, res.cero.elegidos_android, res.cero.elegidos_iphone])})`)
  debe(res.cero.elegidos_por_destino.find((x) => x.destino === 'Roma')?.n === 3 && res.cero.elegidos_por_destino.find((x) => x.destino === 'Madrid')?.n === 1, 'elegidos por destino')
  debe(res.cero.por_estado.elegido === 4 && res.cero.por_estado.descartado === 1 && res.cero.por_estado['lista de espera'] === 1 && res.cero.fuera_de_fechas === 1, 'contadores por estado y fuera de fechas')
  debe(res.cero.como.includes('TikTok') && res.cero.origenes.includes('tiktok') && res.cero.paises.includes('España') && res.cero.paises.filter((p) => p === 'España').length === 1, 'los valores de los desplegables salen de la base (sin repetir «España» y «españa»)')
  debe(res.lista.total === 4 && res.lista.prioridad === 0, 'contadores de la lista de espera: 4 y ninguno con prioridad')
  debe(res.lista.por_destino.find((x) => x.destino === 'Roma')?.n === 2 && res.lista.por_destino.find((x) => x.destino === 'Lisboa')?.n === 1 && res.lista.otro_total === 3 && res.lista.otro.find((x) => x.texto === 'kioto')?.n === 2, 'lista de espera: por destino y «otro destino» juntando «Kioto» y «kioto»')

  // Pasar a lista de espera
  let pasa = await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: ids.hugo } })
  debe(pasa.estado === 200 && pasa.json.ok && pasa.json.nueva === true, 'pasar a lista de espera a quien no entró')
  const hugo = (await q("select * from public.inscripciones where correo = 'hugo@x.es' and tipo = 'lista'"))[0]
  debe(hugo && hugo.prioridad === true && hugo.destinos.join() === 'Praga' && hugo.movil === 'Android' && hugo.como === 'Facebook' && hugo.viene_de === ids.hugo && hugo.nombre === '+Hugo', 'su fila de lista lleva prioridad y sus datos (destino, móvil, cómo nos conoció)')
  debe((await q("select estado from public.inscripciones where id = $1", [ids.hugo]))[0].estado === 'lista de espera', 'en Edición Cero queda como «lista de espera»')
  pasa = await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: ids.hugo } })
  debe(pasa.estado === 200 && pasa.json.nueva === false && (await q("select count(*)::int as n from public.inscripciones where correo = 'hugo@x.es'"))[0].n === 2, 'pasarlo dos veces no duplica')
  await lis('Eva', 'eva@x.es', ['Roma'], 'Oslo', 'Aún no lo sé', 'iPhone', 'YouTube', '')
  pasa = await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: ids.eva } })
  const eva = (await q("select * from public.inscripciones where correo = 'eva@x.es' and tipo = 'lista'"))[0]
  debe(pasa.json.ok && pasa.json.nueva === false && eva.prioridad === true && eva.destinos.join() === 'Lisboa,Roma' && eva.otro_destino === 'Oslo', 'si ya estaba en la lista: se le pone prioridad y se juntan los destinos (sin perder lo que escribió)')
  pasa = await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: ids.bea } })
  debe(pasa.estado === 409 && (await q("select count(*)::int as n from public.inscripciones where correo = 'bea@x.es' and tipo = 'lista'"))[0].n === 0, 'a un elegido no se le pasa a la lista (409)')
  debe((await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: '11111111-1111-1111-1111-111111111111' } })).estado === 404 && (await pedir('/api/admin/inscripciones/a-lista', { metodo: 'POST', cuerpo: { id: ids.hugo.replace(/.$/, 'x') } })).estado === 400, 'una persona que no existe: 404; un id raro: 400')

  // La lista de espera
  const lv = async (consulta) => (await pedir(`/api/admin/inscripciones?tipo=lista&${consulta}`)).json.filas.map((x) => x.nombre).join()
  debe((await lv('')) === '+Hugo,Eva,Iris,Juan,Kira,Lola' || (await lv('')).startsWith('+Hugo,Eva,'), `la lista de espera enseña primero a los de prioridad (${await lv('')})`)
  debe((await lv('prioridad=si')) === '+Hugo,Eva' && (await lv('prioridad=no')) === 'Iris,Juan,Kira,Lola', 'filtro de prioridad')
  debe((await lv('destino=Roma')).split(',').sort().join() === 'Eva,Iris,Lola', 'filtro por destino que le gustaría')
  debe((await lv('destino=__otro')).split(',').sort().join() === 'Eva,Iris,Kira,Lola', 'filtro «otro destino»')
  debe((await lv('cuando=Abril-junio')) === 'Iris' && (await lv('movil=Android')).split(',').sort().join() === '+Hugo,Juan,Kira' && (await lv('como=YouTube')).split(',').sort().join() === 'Eva,Juan' && (await lv('origen=instagram')) === 'Kira', 'filtros por cuándo viaja, móvil, cómo nos conoció y origen')
  const res2 = (await pedir('/api/admin/inscripciones/resumen')).json
  debe(res2.lista.total === 6 && res2.lista.prioridad === 2 && res2.lista.por_cuando.length >= 3, 'contadores de la lista de espera tras pasar a dos personas')

  // Paginación y tope
  await q("insert into public.inscripciones (tipo, nombre, correo, destino, ida, vuelta, movil, pais, creado_en) select 'cero', 'Masa ' || g, 'masa' || g || '@x.es', 'Roma', date '2027-02-01' + (g % 10), date '2027-02-15', 'iPhone', 'España', now() from generate_series(1, 65) g")
  const p1 = (await pedir('/api/admin/inscripciones?tipo=cero&pagina=1')).json
  const p2 = (await pedir('/api/admin/inscripciones?tipo=cero&pagina=2')).json
  debe(p1.total === 72 && p1.filas.length === 50 && p1.hay_mas === true && p2.filas.length === 22 && p2.hay_mas === false && p1.por_pagina === 50, 'paginada de 50 en 50, con «hay más»')
  debe(new Set([...p1.filas, ...p2.filas].map((x) => x.id)).size === 72, 'las dos páginas no se repiten')
  debe(JSON.stringify(p1).length < 80_000, `una página baja poco (${Math.round(JSON.stringify(p1).length / 1024)} KB)`)
  await q("delete from public.inscripciones where correo like 'masa%'")

  // CSV
  const csv = await pedir('/api/admin/inscripciones/csv?tipo=cero&movil=Android')
  const lineas = csv.texto.replace(/^﻿/, '').trim().split('\r\n')
  debe(csv.estado === 200 && /text\/csv/.test(csv.cab.get('content-type')) && /attachment; filename="jutrip-edicion-cero-\d{4}-\d{2}-\d{2}\.csv"/.test(csv.cab.get('content-disposition')) && csv.bom, 'CSV: tipo, nombre de archivo y marca para Excel')
  debe(lineas.length === 1 + 4 && lineas[0].startsWith('Nombre,Correo,Destino,Ida,Vuelta,Móvil'), `CSV: la cabecera y SOLO las 4 filas filtradas (${lineas.length})`)
  debe(csv.cab.get('x-hay-mas') === '0' && csv.cab.get('x-total') === '4', 'CSV: dice que no hay más y cuántas son')
  const csvTodo = (await pedir('/api/admin/inscripciones/csv?tipo=cero')).texto
  debe(csvTodo.includes("'=Dani") && csvTodo.includes("'+Hugo") && !/(^|,)=Dani/m.test(csvTodo) && !/(^|,)\+Hugo/m.test(csvTodo), 'CSV: lo que empieza por = o + lleva un apóstrofo delante (sin inyección de fórmulas)')
  debe(csvTodo.includes('"Fran ""Pancho"", jr"'), 'CSV: las comillas y las comas van bien escapadas')
  const csvLista = (await pedir('/api/admin/inscripciones/csv?tipo=lista&prioridad=si')).texto.replace(/^﻿/, '').trim().split('\r\n')
  debe(csvLista.length === 3 && csvLista[0].includes('Prioridad') && /sí/.test(csvLista[1]), 'CSV de la lista de espera, filtrado por prioridad')
  debe([['=1+1', "'=1+1"], ['+34 600', "'+34 600"], ['-5', "'-5"], ['@suma', "'@suma"], ['\tx', "'\tx"], ['a,b', '"a,b"'], ['di "hola"', '"di ""hola"""'], ['línea\nnueva', '"línea\nnueva"'], [null, ''], [true, 'sí'], [['Roma', 'París'], 'Roma / París'], ['normal', 'normal'], ["=HYPERLINK(\"x\")", "\"'=HYPERLINK(\"\"x\"\")\""]].every(([e, s]) => celdaCsv(e) === s), 'celdaCsv: escapa y evita fórmulas en todos los casos')
  debe(csvDe('cero', []).replace('﻿', '').trim().split('\r\n').length === 1, 'csvDe sin filas: solo la cabecera')
  await q("insert into public.inscripciones (tipo, nombre, correo, destino, ida, vuelta, movil, pais) select 'cero', 'Tope ' || g, 'tope' || g || '@x.es', 'Roma', date '2027-02-01', date '2027-02-15', 'iPhone', 'España' from generate_series(1, 5100) g")
  const grande = await pedir('/api/admin/inscripciones/csv?tipo=cero')
  debe(grande.cab.get('x-hay-mas') === '1' && Number(grande.cab.get('x-total')) > TOPE_CSV && grande.texto.replace(/^﻿/, '').trim().split('\r\n').length === TOPE_CSV + 1, 'CSV: con más de 5.000 filas baja solo 5.000 y avisa (X-Hay-Mas)')
  await q("delete from public.inscripciones where correo like 'tope%'")
  const f1 = filtrosDe({ destino: 'Roma', mes: '1', semana: 'x', movil: 'iPhone', estado: 'elegido', fuera: 'si', q: ' ana ', raro: 'zz', pagina: '3' }, 'cero')
  debe(f1.destino === 'Roma' && f1.mes === '1' && f1.semana === '' && f1.q === 'ana' && !('raro' in f1) && !('pagina' in f1), 'filtrosDe: solo claves conocidas y valores sanos')
  sp.s.close()
  srv.s.close()

  // ── 5. Reglas del proyecto (V36) ──
  console.log('5. Reglas de la V36 y de los textos')
  const fuentes = ['server/unete.js', 'server/panel/inscripciones.js', 'docs/dias/MIGRACION_UNETE1.sql'].map((a) => fs.readFileSync(a, 'utf8'))
  debe(fuentes.every((t) => /cada cu[aá]nto|cu[aá]ndo:/i.test(t)) && fuentes.every((t) => /KB|bytes|filas|fila de/i.test(t)), 'cada archivo con consultas nuevas dice cada cuánto se hacen y cuánto bajan (V36)')
  debe(/least\(greatest\(/.test(sql) && /limit 200/.test(sql) && !/select \* from public\.inscripciones\s*;/i.test(sql), 'la base limita lo que baja (tope de página y de listas) y no hay select de la tabla entera')
  debe(!/<script[^>]*src=|fetch\(['"]https?:/.test(fs.readFileSync('public/unete/index.html', 'utf8')), 'la página no manda datos a ningún sitio de fuera (solo a /api/unete)')
}

async function partePagina() {
  console.log('6. La página /unete (Chrome, iPhone 390×844)')
  // Los textos: el archivo es el de Eric y solo cambia el cuerpo de enviarJutrip.
  const original = fs.readFileSync('docs/dias/UNETE_original2.html', 'utf8') // (V97b: la versión nueva de Eric, con «Privacidad» y el gracias que se queda; la de la UNETE1 sigue en UNETE_original.html)
  // (V102a, pedido por Eric: sin traductor) lo único añadido a las dos páginas es translate="no" en el logo y en la palabra JUTRIP; se quita antes de comparar.
  const sinNoTraducir = (t) => t.replace(/<jt-marca translate="no" class="notranslate">JUTRIP<\/jt-marca>/g, 'JUTRIP').replace(/<\/?jt-texto>/g, '').replace(/<div class="logo notranslate" translate="no">/g, '<div class="logo">')
  const conMarca = fs.readFileSync('public/unete/index.html', 'utf8')
  debe(/<div class="logo notranslate" translate="no">/.test(conMarca) && !/>[^<]*JUTRIP[^<]*<\/footer>/.test(conMarca), '/unete: el logo y la palabra JUTRIP no se traducen (V102a)')
  const nuestra = sinNoTraducir(conMarca)
  const ini = 'async function enviarJutrip(tipo, datos) {'
  const fin = '\n}\n\nconst $ = (id)'
  const [oa, ob] = [original.indexOf(ini), original.indexOf(fin)]
  const [na, nb] = [nuestra.indexOf(ini), nuestra.indexOf(fin)]
  debe(oa > 0 && na > 0 && original.slice(0, oa + ini.length) === nuestra.slice(0, na + ini.length), 'la página es idéntica a unete.html ANTES de enviarJutrip (ni un texto ni un estilo cambiado)')
  debe(ob > 0 && nb > 0 && original.slice(ob) === nuestra.slice(nb), 'la página es idéntica a unete.html DESPUÉS de enviarJutrip')
  debe(/fetch\('\/api\/unete'/.test(nuestra.slice(na, nb)) && /JSON\.stringify\(\{ tipo, \.\.\.datos \}\)/.test(nuestra.slice(na, nb)), 'enviarJutrip hace POST a /api/unete con { tipo, ...datos }')
  debe(nuestra.includes("localStorage.setItem('jutrip_unete'") && nuestra.includes("localStorage.getItem('jutrip_unete')"), 'la página guarda y lee jutrip_unete (el gracias se queda al volver)')
  const priv = sinNoTraducir(fs.readFileSync('public/privacidad/index.html', 'utf8'))
  const vercel = JSON.parse(fs.readFileSync('vercel.json', 'utf8'))
  debe(nuestra.split('href="/privacidad"').length === 4 && /Volver a JUTRIP/.test(priv) && priv.includes('href="/unete"'), '/unete lleva 3 enlaces a /privacidad (2 casillas y el pie) y /privacidad vuelve a /unete')
  const fechaDeSalida = /(sale|salimos|lanzamos|lanzamiento)[^<.]{0,40}(\d{1,2} de [a-z]+|\d{1,2}\/\d{1,2}\/20\d\d|(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) (de )?2027)/i
  debe(!fechaDeSalida.test(nuestra) && !fechaDeSalida.test(priv), 'ninguna fecha de lanzamiento en /unete ni /privacidad (la palabra «lanzamiento» sí sale, sin fecha)')
  debe(priv === fs.readFileSync('docs/dias/PRIVACIDAD_original.html', 'utf8'), '/privacidad es el archivo de Eric tal cual')
  debe(!/<script|gtag|analytics|document.cookie/i.test(priv), '/privacidad: sin scripts, analítica ni cookies')
  debe(JSON.parse(fs.readFileSync('vercel.json', 'utf8')).rewrites.some((x) => x.source === '/privacidad' && x.destination === '/privacidad/index.html'), 'vercel.json: /privacidad lleva a su página')
  const viejo = JSON.parse(execFileSync('git', ['show', 'HEAD:vercel.json'], { encoding: 'utf8' }))
  debe(vercel.rewrites.some((x) => x.source === '/unete' && x.destination === '/unete/index.html') && viejo.rewrites.every((x) => vercel.rewrites.some((y) => y.source === x.source && y.destination === x.destination)) && vercel.rewrites[0].source === '/api/:path*' && vercel.rewrites[0].destination === '/api', 'vercel.json: /unete va a su página, /api/* sigue a api/index.js y no se ha tocado ninguna otra regla')
  debe(JSON.stringify(vercel.headers) === JSON.stringify(viejo.headers) && JSON.stringify(vercel.functions) === JSON.stringify(viejo.functions) && JSON.stringify(vercel.crons) === JSON.stringify(viejo.crons), 'vercel.json: cabeceras, funciones y crons iguales')
  debe(!vercel.rewrites.some((x) => x.source === '/(.*)' || x.source === '/:path*'), 'no hay ninguna regla que mande todo a la app (así /unete no cae en React)')
  debe(fs.existsSync('public/unete/index.html') && /export \{ default \} from '..\/server\/index\.js'/.test(fs.readFileSync('api/index.js', 'utf8')) && /registrarRutasUnete\(app/.test(fs.readFileSync('server/index.js', 'utf8')), '/api/unete llega a api/index.js (el servidor de siempre, que la registra)')

  const consolaP = { log() {}, error() {} }
  let fallaBase = false
  const peticiones = []
  const admin = crearAdminDePrueba(bd, new Map())
  const adminP = { rpc: async (nombre, args) => (fallaBase ? { data: null, error: { message: 'no existe la función' } } : admin.rpc(nombre, args)) }
  const app = express()
  app.use('/api/unete', express.json({ limit: '30kb' }))
  app.use((req, _res, next) => (req.url.startsWith('/api/') && peticiones.push(req.url), next()))
  registrarRutasUnete(app, { admin: adminP, consola: consolaP })
  // (como Vercel: /unete lleva a su página, el resto de public/ tal cual)
  app.get('/unete', (_req, res) => res.sendFile(path.resolve('public/unete/index.html')))
  const s = await new Promise((ok) => {
    const x = app.listen(0, '127.0.0.1', () => ok(x))
  })
  const base = `http://127.0.0.1:${s.address().port}`
  const servida = await (await fetch(`${base}/unete?r=tiktok`)).text()
  debe(servida === conMarca, 'el servidor de pruebas sirve el archivo tal cual')
  await q("delete from public.inscripciones where correo like 'pagina%'")
  const a = await abrirApp(base, { baseFija: true, ruta: '/unete?r=TikTok', ancho: 390, alto: 844, sinEsperarRoot: true, sinEsperarRuta: true, esperaFija: 2 })
  try {
    const esperar = async (js, nIter = 60) => { for (let i = 0; i < nIter; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(250) } return false }
    debe(await esperar("document.title === 'Únete a JUTRIP' && !!document.getElementById('oPronto')"), 'la página abre en el móvil (título «Únete a JUTRIP»)')
    debe(await a.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'sin desplazamiento lateral a 390')
    const set = (nombre, valor, f = 'fCero') => a.evaluar(`(() => { const e = document.getElementById('${f}').elements['${nombre}']; e.value = ${JSON.stringify(valor)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
    const marcar = (nombre, valor, f = 'fCero') => a.evaluar(`(() => { const e = [...document.getElementById('${f}').elements['${nombre}']].find((x) => x.value === ${JSON.stringify(valor)}); e.click(); return true })()`)
    const enviarForm = (f) => a.evaluar(`document.getElementById('${f}').requestSubmit(); true`)
    // Edición Cero
    await a.evaluar("document.getElementById('oPronto').click(); document.getElementById('bCero').click(); true")
    debe(await a.evaluar("!document.getElementById('fCero').hidden && document.getElementById('iCero').hidden"), 'Edición Cero: «Quiero ser de Edición Cero» abre el formulario')
    await enviarForm('fCero')
    debe(await a.evaluar("document.querySelector('#fCero .err').textContent === 'Dinos tu nombre.' && !document.getElementById('fCero').hidden"), 'con el formulario vacío, la página avisa y no envía')
    const antes = peticiones.length
    await set('nombre', 'Pagina Cero'); await set('correo', 'PaginaCero@Correo.es'); await marcar('destino', 'Roma'); await set('ida', '2027-01-20'); await set('vuelta', '2027-01-27'); await marcar('movil', 'iPhone'); await set('pais', 'España'); await marcar('con_quien', 'En pareja'); await marcar('como', 'TikTok'); await set('comentario', 'Ilusión, ¡mucha!')
    await enviarForm('fCero')
    debe(await a.evaluar("document.getElementById('fCero').querySelector('.err').textContent === 'Falta aceptar la casilla de privacidad.'"), 'sin la casilla de privacidad, la página no envía')
    await a.evaluar("document.getElementById('fCero').elements.privacidad.click(); true")
    await enviarForm('fCero')
    debe(await esperar("!document.getElementById('gCero').hidden && document.getElementById('fCero').hidden"), 'Edición Cero: sale «¡Gracias!»')
    debe(await a.evaluar("document.getElementById('gCero').innerText.includes('Gracias')"), 'el texto de gracias es el de siempre')
    debe(await a.evaluar("document.querySelector('.preg').hidden && document.getElementById('fCero').hidden && localStorage.getItem('jutrip_unete') === 'cero'"), 'V97b: tras apuntarse se cierra todo (sin la pregunta ni el formulario) y se guarda jutrip_unete')
    await a.evaluar('setTimeout(() => location.reload(), 50); true')
    await a.esp(1500)
    debe(await esperar("document.title === 'Únete a JUTRIP' && !document.getElementById('gCero').hidden && document.getElementById('fCero').hidden && document.querySelector('.preg').hidden"), 'V97b: al volver a entrar sigue solo el «¡Gracias!»')
    await a.evaluar("localStorage.removeItem('jutrip_unete'); true")
    const c0 = (await q("select * from public.inscripciones where correo = 'paginacero@correo.es'"))[0]
    debe(c0 && c0.tipo === 'cero' && c0.nombre === 'Pagina Cero' && c0.destino === 'Roma' && c0.movil === 'iPhone' && c0.pais === 'España' && c0.con_quien === 'En pareja' && c0.como === 'TikTok' && c0.comentario === 'Ilusión, ¡mucha!' && c0.origen === 'tiktok' && c0.fuera_de_fechas === false && c0.estado === 'pendiente', `se guardó en la base con todos sus campos y el origen de ?r= (${JSON.stringify(c0 && { o: c0.origen, f: c0.fuera_de_fechas })})`)
    debe(peticiones.length === antes + 1 && peticiones[peticiones.length - 1] === '/api/unete', 'la página hizo UNA sola petición, a /api/unete')
    // Lista de espera
    await a.evaluar("document.getElementById('oLuego').click(); document.getElementById('bLista').click(); true")
    debe(await a.evaluar("!document.getElementById('fLista').hidden"), 'Lista de espera: [Apuntarme a la lista de espera] abre el formulario')
    await set('nombre', 'Pagina Lista', 'fLista'); await set('correo', 'paginalista@correo.es', 'fLista'); await marcar('destinos', 'Roma', 'fLista'); await marcar('destinos', 'Lisboa', 'fLista'); await set('otro_destino', 'Kioto', 'fLista'); await marcar('cuando', 'Abril-junio', 'fLista'); await marcar('movil', 'Android', 'fLista'); await marcar('como', 'YouTube', 'fLista')
    await a.evaluar("document.getElementById('fLista').elements.privacidad.click(); true")
    // 1) Si falla (la migración sin pegar): la página lo dice y no se rompe
    fallaBase = true
    await enviarForm('fLista')
    debe(await esperar("document.querySelector('#fLista .err').textContent === 'No se ha podido enviar. Prueba otra vez en un momento.'"), 'si el servidor falla (migración sin pegar): la página dice «No se ha podido enviar…»')
    debe(await a.evaluar("!document.getElementById('fLista').hidden && document.getElementById('gLista').hidden && !document.querySelector('#fLista [type=submit]').disabled"), 'y el formulario sigue ahí, con el botón activo, para volver a probar')
    debe((await q("select count(*)::int as n from public.inscripciones where correo = 'paginalista@correo.es'"))[0].n === 0, 'no se guardó nada')
    // 2) Y cuando funciona
    fallaBase = false
    await enviarForm('fLista')
    debe(await esperar("!document.getElementById('gLista').hidden && document.getElementById('fLista').hidden"), 'Lista de espera: sale «¡Listo!»')
    const l0 = (await q("select * from public.inscripciones where correo = 'paginalista@correo.es'"))[0]
    debe(l0 && l0.tipo === 'lista' && l0.destinos.join() === 'Roma,Lisboa' && l0.otro_destino === 'Kioto' && l0.cuando === 'Abril-junio' && l0.movil === 'Android' && l0.como === 'YouTube' && l0.origen === 'tiktok' && l0.ida === null, 'la lista se guardó con sus destinos, «otro destino», cuándo, móvil, cómo y origen')
    // La trampa de los robots: la página no envía
    await a.evaluar("document.getElementById('oLuego').click(); true")
    const antesTrampa = peticiones.length
    await a.evaluar("(() => { const f = document.getElementById('fCero'); f.hidden = false; document.getElementById('gCero').hidden = true; f.elements.web.value = 'robot'; f.requestSubmit(); return true })()")
    await a.esp(700)
    debe(peticiones.length === antesTrampa, 'si el campo-trampa «web» trae algo, la página no manda nada')
    debe(await a.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'sin desplazamiento lateral a 390 al acabar')
  } finally {
    a.cerrar()
    s.close()
  }
  debe(true, 'Chrome de la prueba cerrado')
}

async function partePanel() {
  console.log('7. Las dos pantallas del Panel (servidor de mentira de desarrollo; ordenador 1280 y iPhone 390)')
  const APP = process.env.APP_URL ?? 'http://localhost:5173'
  const CAPTURAS = process.env.CAPTURAS === '1'
  const DIR = 'docs/dias/UNETE1_capturas'
  const ruta = (s) => `/admin/${s}?cuentas=off&logros=on&logrosDemo=1&apertura=0`
  const panel = fs.readFileSync('src/components/panel/PanelJutrip.tsx', 'utf8')
  debe(/id: 'edicioncero', nombre: 'Edición Cero'/.test(panel) && /id: 'listaespera', nombre: 'Lista de espera'/.test(panel), 'el menú del Panel lleva «Edición Cero» y «Lista de espera»')
  const abrir = (s, ancho, alto) => abrirApp(APP, { ruta: ruta(s), ancho, alto, sinEsperarRoot: true, esperaFija: 5 })
  const esperar = async (a, js, n = 80) => { for (let i = 0; i < n; i++) { if (await a.evaluar(js).catch(() => false)) return true; await a.esp(250) } return false }
  const elegir = (a, dato, valor) => a.evaluar(`(() => { const s = document.querySelector('[data-filtro="${dato}"] select'); s.value = ${JSON.stringify(valor)}; s.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
  const total = (a) => a.evaluar("Number((document.querySelector('[data-total]')?.innerText ?? '').replace(/\\D.*/, '').replace(/\\./g, '')) || 0")
  if (CAPTURAS) fs.mkdirSync(DIR, { recursive: true })
  const a = await abrir('edicioncero', 1280, 900)
  try {
    debe(await esperar(a, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length > 5"), 'la lista de Edición Cero sale con su gente')
    debe(await a.evaluar("document.querySelector('[data-seccion-actual]').getAttribute('data-seccion-actual') === 'edicioncero' && /Edición Cero/.test(document.querySelector('h1').innerText)"), 'el título y el menú dicen «Edición Cero»')
    const cifras = await a.evaluar("[...document.querySelectorAll('[data-edicion-cero] [data-cifra]')].map((c) => c.getAttribute('data-cifra') + '=' + c.innerText.split('\\n')[1]).join('|')")
    debe(/Apuntados=13/.test(cifras) && /Elegidos=3\/50/.test(cifras) && /Elegidos Android=/.test(cifras) && /Elegidos iPhone=/.test(cifras), `los contadores de arriba: apuntados, elegidos X/50, Android e iPhone (${cifras})`)
    debe(await a.evaluar("/objetivo: 25 o más/.test(document.querySelector('[data-cifra=\"Elegidos Android\"]').innerText)") && await a.evaluar("Boolean(document.querySelector('[data-elegidos-por-destino]'))"), 'el objetivo de Android (25 o más) y los elegidos por destino')
    const idas = await a.evaluar("[...document.querySelectorAll('[data-edicion-cero] [data-inscripcion]')].map((f) => f.innerText.match(/(\\d\\d)\\/(\\d\\d) →/)).map((m) => m ? m[2] + m[1] : '').join(',')")
    const orden = idas.split(',').filter(Boolean)
    debe(orden.length > 5 && orden.every((x, i) => i === 0 || x >= orden[i - 1]), `ordenada por fecha de ida, los que viajan antes arriba (${idas})`)
    const opciones = await a.evaluar("['destino','mes','semana','movil','pais','como','origen','estado','fuera'].map((d) => document.querySelector('[data-filtro=\"' + d + '\"]') ? d : '').join()")
    debe(opciones === 'destino,mes,semana,movil,pais,como,origen,estado,fuera' && await a.evaluar("Boolean(document.querySelector('[data-buscar]')) && Boolean(document.querySelector('[data-exportar-csv]'))"), `los 9 filtros, el buscador y «Exportar CSV» están (${opciones})`)
    const antes = await total(a)
    await elegir(a, 'movil', 'iPhone')
    debe(await esperar(a, `Number((document.querySelector('[data-total]')?.innerText ?? '').replace(/\\D.*/, '')) < ${antes}`), 'filtrar por móvil reduce la lista')
    debe(await a.evaluar("[...document.querySelectorAll('[data-edicion-cero] [data-inscripcion]')].every((f) => !/Android/.test(f.innerText))"), 'solo salen los iPhone')
    await a.evaluar("document.querySelector('[data-quitar-filtros]').click(); true")
    debe(await esperar(a, `Number((document.querySelector('[data-total]')?.innerText ?? '').replace(/\\D.*/, '')) === ${antes}`), '«Quitar filtros» vuelve a la lista entera')
    await elegir(a, 'fuera', 'si')
    debe(await esperar(a, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length === 1 && Boolean(document.querySelector('[data-fuera]'))"), 'el filtro «fuera de fechas» deja solo a quien está fuera, con su marca')
    await a.evaluar("document.querySelector('[data-quitar-filtros]').click(); true")
    await esperar(a, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length > 5")
    await a.escribir('[data-buscar]', 'bruno')
    debe(await esperar(a, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length === 1 && /Bruno/.test(document.querySelector('[data-inscripcion]').innerText)"), 'el buscador encuentra por nombre')
    await a.evaluar("(() => { const e = document.querySelector('[data-buscar]'); e.focus(); e.select(); return true })()")
    await a.cdp('Input.insertText', { text: '' })
    await a.evaluar("(() => { const e = document.querySelector('[data-buscar]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(e, ''); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()")
    await esperar(a, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length > 5")
    // Cambiar el estado: el contador sube
    const fila = await a.evaluar("(() => { const s = [...document.querySelectorAll('[data-estado-de]')].find((x) => x.value === 'pendiente'); return s.getAttribute('data-estado-de') })()")
    await a.evaluar(`(() => { const s = document.querySelector('[data-estado-de="${fila}"]'); s.value = 'elegido'; s.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
    debe(await esperar(a, "/4\\/50/.test(document.querySelector('[data-cifra=\"Elegidos\"]').innerText)"), 'elegir a alguien sube el contador «Elegidos» a 4/50')
    debe(await a.evaluar(`!document.querySelector('[data-pasar-a-lista="${fila}"]')`), 'a un elegido ya no se le ofrece «Pasar a lista de espera»')
    // Pasar a lista de espera
    const otra = await a.evaluar("[...document.querySelectorAll('[data-pasar-a-lista]')].find((b) => !b.disabled).getAttribute('data-pasar-a-lista')")
    await a.evaluar(`document.querySelector('[data-pasar-a-lista="${otra}"]').click(); true`)
    debe(await esperar(a, "/pasa a la lista de espera, con prioridad/.test(document.querySelector('[data-aviso]')?.innerText ?? '')"), '«Pasar a lista de espera» lo dice con un aviso')
    await a.evaluar("document.querySelector('[data-exportar-csv]').click(); true")
    await a.esp(1200)
    debe(await a.evaluar("!document.querySelector('[data-csv-mal]')"), '«Exportar CSV» baja el archivo sin error')
    if (CAPTURAS) await a.captura(DIR + '/edicion_cero_escritorio.jpg', 80)
    // Lista de espera, en el mismo Chrome
    await a.evaluar("document.querySelector('[data-nav=\"listaespera\"]').click(); true")
    debe(await esperar(a, "document.querySelectorAll('[data-lista-de-espera] [data-inscripcion]').length >= 4"), 'la Lista de espera sale (con la persona que acabamos de pasar)')
    debe(await a.evaluar("document.querySelectorAll('[data-lista-de-espera] [data-prioridad]').length >= 2"), 'los que vienen de Edición Cero llevan la marca «Prioridad»')
    debe(await a.evaluar("Boolean(document.querySelector('[data-por-destino]')) && Boolean(document.querySelector('[data-lista-otros]')) && /Kioto|kioto/.test(document.querySelector('[data-lista-otros]').innerText)"), 'se ve el reparto por destino y la lista de lo que escriben en «otro destino»')
    const cifrasL = await a.evaluar("[...document.querySelectorAll('[data-lista-de-espera] [data-cifra]')].map((c) => c.getAttribute('data-cifra')).join('|')")
    debe(cifrasL === 'En la lista|Con prioridad|Otro destino', `contadores de la lista de espera (${cifrasL})`)
    const opL = await a.evaluar("['destino','cuando','movil','como','origen','prioridad'].map((d) => document.querySelector('[data-filtro=\"' + d + '\"]') ? d : '').join()")
    debe(opL === 'destino,cuando,movil,como,origen,prioridad' && await a.evaluar("Boolean(document.querySelector('[data-exportar-csv]'))"), `filtros de la lista de espera y «Exportar CSV» (${opL})`)
    await a.evaluar("document.querySelector('[data-destino-cuenta=\"__otro\"]').click(); true")
    debe(await esperar(a, "[...document.querySelectorAll('[data-lista-de-espera] [data-inscripcion]')].length >= 2 && /Otro:/.test(document.querySelector('[data-lista-de-espera] [data-tabla]').innerText)"), 'pulsar «Otro destino» filtra a los que escribieron uno')
    if (CAPTURAS) await a.captura(DIR + '/lista_de_espera_escritorio.jpg', 80)
    const textos = await a.evaluar("document.querySelector('[data-panel-jutrip]').innerText")
    debe(!/\\bsello\\b|pedazo|Pionero|Probador|Conquistador|KM 0/i.test(textos), 'sin palabras prohibidas en los textos')
  } finally { a.cerrar() }
  const m = await abrir('edicioncero', 390, 844)
  try {
    debe(await esperar(m, "document.querySelectorAll('[data-edicion-cero] [data-inscripcion]').length > 5"), 'en el iPhone, Edición Cero sale en tarjetas')
    debe(await m.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'Edición Cero cabe en el iPhone (sin desplazamiento lateral)')
    debe(await m.evaluar("[...document.querySelectorAll('[data-edicion-cero] button, [data-edicion-cero] select, [data-edicion-cero] input')].filter((e) => e.getBoundingClientRect().height > 0 && e.closest('[data-inscripcion]')).every((e) => e.getBoundingClientRect().height >= 43)"), 'los controles de cada tarjeta miden 44 de alto (tocar bien con el dedo)')
    if (CAPTURAS) await m.captura(DIR + '/edicion_cero_iphone.jpg', 80)
    await m.evaluar("document.querySelector('[data-nav=\"listaespera\"]').click(); true")
    debe(await esperar(m, "document.querySelectorAll('[data-lista-de-espera] [data-inscripcion]').length >= 3") && await m.evaluar('document.documentElement.scrollWidth <= window.innerWidth + 1'), 'la Lista de espera sale y cabe en el iPhone')
    if (CAPTURAS) await m.captura(DIR + '/lista_de_espera_iphone.jpg', 80)
  } finally { m.cerrar() }
}

try {
  if (parte === 'todo' || parte === 'servidor') await parteServidor()
  else {
    // La parte de la página necesita la base con la migración puesta.
    await db.exec(sql)
  }
  if (parte === 'todo' || parte === 'pagina') await partePagina()
  if (parte === 'todo' || parte === 'panel') await partePanel()
} finally {
  console.log(`\nLa prueba UNETE1: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
  if (fallos.length) for (const x of fallos) console.log('  -', x)
  process.exitCode = fallos.length ? 1 : 0
  setTimeout(() => process.exit(process.exitCode), 300)
}
