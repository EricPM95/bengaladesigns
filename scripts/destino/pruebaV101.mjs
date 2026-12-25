// V101 · «UBICACIÓN SIMULADA» (panel «Pruebas», solo el administrador con el «Modo viajes de prueba»).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV101.mjs [servidor|roma|lanza]      (sin argumento: todas)
// No toca el Supabase de producción: las rutas y el servicio DE VERDAD (server/logros/) con el repo en memoria, la base de datos en PGlite y la app con cuentas=off.
// La parte de la app pide al «servidor» de esta prueba (un puerto propio) lo que la app mandaría a /api/logros. Un Chrome cada vez, cerrado al acabar.
import fs from 'node:fs'
import http from 'node:http'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { registrarRutasLogros, loDelMovil } from '../../server/logros/rutas.js'
import { TABLAS_DE_PRUEBAS } from '../../server/logros/reiniciar.js'
import { evaluarFoto } from '../../server/logros/fotos.js'
import { repoEnMemoria } from './_repoMemoriaV91.mjs'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'
import { abrirV80, montar, R } from './_v80_a_comun.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const datos = cargarDatos()
const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
const ENV = { LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true', LOGROS_ADMIN_EMAILS: 'admin@ejemplo.es' }

/** Las rutas de verdad con tres cuentas: administrador con el modo, administrador con el modo apagado y un viajero que hasta se ha puesto `modo_pruebas` a mano. */
function montarServidor({ repo = repoEnMemoria(), ids = { admin: 'admin', normal: 'normal' }, ahora = () => new Date(), db = null } = {}) {
  const usuarios = {
    'tk-admin': { id: ids.admin, email: 'admin@ejemplo.es', app_metadata: { modo_pruebas: true } },
    'tk-admin-sin': { id: ids.admin, email: 'admin@ejemplo.es', app_metadata: { modo_pruebas: false } },
    'tk-normal': { id: ids.normal, email: 'viajero@ejemplo.es', app_metadata: { modo_pruebas: true }, user_metadata: { modo_pruebas: true } },
  }
  const admin = {
    auth: { getUser: async (t) => (usuarios[t] ? { data: { user: usuarios[t] }, error: null } : { data: { user: null }, error: { message: 'no' } }) },
    from: (tabla) => ({ delete: () => ({ eq: async (col, v) => ({ error: null, count: (await db.servidor(() => db.q(`delete from public.${tabla} where ${col} = $1 returning 1`, [v]))).length }) }) }),
  }
  const servicio = crearServicioLogros({ repo, datos, catalogos, ahora, azar: () => 0, cobro: false, esAdminDeCuenta: async (u) => u === ids.admin })
  const rutas = {}
  const app = Object.fromEntries(['get', 'post', 'put', 'delete'].map((m) => [m, (r, h) => (rutas[`${m.toUpperCase()} ${r}`] = h)]))
  registrarRutasLogros(app, { admin, servicio, repo, env: ENV, ahora })
  const llamar = async (ruta, token, { query = {}, body = {} } = {}) => {
    let estado = 200
    let cuerpo = null
    const res = { status: (e) => ((estado = e), res), json: (c) => ((cuerpo = c), res) }
    await rutas[ruta]({ headers: { authorization: `Bearer ${token}` }, get: () => `Bearer ${token}`, body, query }, res)
    return { estado, cuerpo }
  }
  return { repo, servicio, llamar, rutas }
}

const COLISEO = { lat: 41.8902, lng: 12.4922 }
const rutaDe = (id, inicio, fin) => ({ id, destination: 'Roma', answers: { dateRange: { start: inicio, end: fin } }, days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [{ id: 'a', name: 'Coliseo' }] }] })

/* ═══ 1. El servidor ═══ */
async function parteServidor() {
  console.log('1. El servidor: quién puede usar una ubicación simulada')
  const u = (email, modo) => ({ id: email, email, app_metadata: { modo_pruebas: modo } })
  const cuerpo = { trip_id: 't', ubicacion: COLISEO, ubicacion_simulada: true, modo_pruebas: true }
  debe(loDelMovil(cuerpo, u('viajero@ejemplo.es', true), ENV) === null, 'normal-rechazado', 'un viajero (aunque lleve modo_pruebas en su cuenta y en lo que manda): rechazado')
  debe(loDelMovil(cuerpo, u('admin@ejemplo.es', false), ENV) === null, 'admin-sin-modo-rechazado', 'un administrador con el modo apagado: rechazado')
  debe(loDelMovil({ trip_id: 't', ubicacion: { ...COLISEO, simulada: true } }, u('viajero@ejemplo.es', true), ENV) === null, 'marca-en-la-ubicacion', 'la marca dentro de la ubicación tampoco pasa')
  const ok = loDelMovil(cuerpo, u('admin@ejemplo.es', true), ENV)
  debe(ok?.modo_pruebas === true && ok.ubicacion_simulada === true, 'admin-con-modo', 'un administrador con el modo: admitida')
  debe(loDelMovil({ trip_id: 't', modo_pruebas: true }, u('viajero@ejemplo.es', true), ENV)?.modo_pruebas === false, 'modo-no-lo-pone-el-movil', 'el modo lo pone el servidor, nunca el móvil')

  // Por las rutas de verdad (en 2027: sin la marca darían Viajero fundador y la edición del año).
  const reloj = () => new Date('2027-03-11T12:00:00Z')
  const db = await crearBaseDePrueba({ alFallar: (m) => debe(false, 'migracion', m) })
  const ids = { admin: await db.nuevoUsuario('admin@ejemplo.es'), normal: await db.nuevoUsuario('viajero@ejemplo.es') }
  const s = montarServidor({ ids, ahora: reloj, db })
  s.repo.e.viajes.push({ id: 'ta', traveler_id: ids.admin, es_duo: false, route: rutaDe('ta', '2027-03-10', '2027-03-14') }, { id: 'tn', traveler_id: ids.normal, es_duo: false, route: rutaDe('tn', '2027-03-10', '2027-03-14') })
  const visto = (token, trip) => s.llamar('POST /api/logros/visto', token, { body: { trip_id: trip, stop_id: 'a', nombre: 'Coliseo', instante: '2027-03-11T10:00:00Z', ubicacion: COLISEO, ubicacion_simulada: true } })
  const foto = (token, trip) => s.llamar('POST /api/logros/foto', token, { body: { trip_id: trip, stop_id: 'a', nombre: 'Coliseo', origen: 'app', tomada_en: '2027-03-11T10:00:00Z', con_camara: true, ubicacion: COLISEO, ubicacion_simulada: true } })
  for (const [token, trip, quien] of [['tk-normal', 'tn', 'viajero'], ['tk-admin-sin', 'ta', 'admin sin modo']]) {
    const rv = await visto(token, trip)
    const rf = await foto(token, trip)
    const rd = await s.llamar('POST /api/logros/dorado', token, { body: { trip_id: trip, id: Object.keys(datos.destinos.roma.dorados?.lista ?? {})[0] ?? 'pasquino', modo: 'boton', ubicacion: COLISEO, ubicacion_simulada: true } })
    const rc = await s.llamar('POST /api/logros/cerca', token, { body: { trip_id: trip, ubicacion: COLISEO, ubicacion_simulada: true } })
    debe([rv, rf, rd, rc].every((r) => r.estado === 200 && r.cuerpo.ok === false && r.cuerpo.motivo === 'ubicacion_simulada'), 'rutas-rechazan', `${quien}: visto, foto, Dorado y «cerca» rechazados`)
  }
  debe(s.repo.e.hechos.length === 0 && s.repo.e.logros.length === 0, 'nada-guardado', 'de lo rechazado no se guarda nada')
  const rv = await visto('tk-admin', 'ta')
  debe(rv.cuerpo.cuenta === true && rv.cuerpo.nuevos.some((m) => m.tipo === 'suma'), 'admin-gana-la-gema', `el administrador con el modo gana la gema (${rv.cuerpo.nuevos.map((m) => m.tipo)})`)
  await foto('tk-admin', 'ta')
  debe(s.repo.e.hechos.length === 2 && s.repo.e.hechos.every((h) => h.motivo === 'modo_pruebas'), 'motivo-modo-pruebas', `los hechos van con motivo 'modo_pruebas' (${s.repo.e.hechos.map((h) => h.motivo)})`)
  const exclusivos = s.repo.e.logros.filter((l) => /^viajero:(fundador|edicion_anio|pionero|probador)$/.test(l.logro))
  debe(exclusivos.length === 0, 'sin-exclusivos', `ningún exclusivo (${exclusivos.map((l) => l.logro)})`)

  // «Reiniciar mis pruebas»: lo ganado, a las tablas de verdad (PGlite) y por la ruta de verdad.
  console.log('2. «Reiniciar mis pruebas» lo borra (base de datos de verdad en PGlite)')
  const S = (sql, p = []) => db.servidor(() => db.q(sql, p))
  for (const h of s.repo.e.hechos) await S('insert into public.logro_hechos (user_id, destino, tipo, sitio, stop_id, instante, recibido_en, ubic, valido, motivo, origen) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [h.user_id, h.destino, h.tipo, h.sitio, h.stop_id, h.instante, h.recibido_en, h.ubic, h.valido, h.motivo, h.origen ?? null])
  for (const l of s.repo.e.logros) await S('insert into public.achievements (user_id, destino, logro, escalon, ganado_en) values ($1,$2,$3,$4,$5)', [l.user_id, l.destino, l.logro, l.escalon, l.ganado_en])
  await S('insert into public.logro_perfil (user_id) values ($1)', [ids.admin])
  await S("insert into public.avisos (user_id, tipo, clave) values ($1, 'sorpresas', 'x')", [ids.admin])
  await S("insert into public.logro_hechos (user_id, destino, tipo, sitio, instante, ubic, valido) values ($1, 'roma', 'visto', 'coliseo', now(), 'cerca', true)", [ids.normal])
  const cuantas = async (tabla, col, uid) => (await S(`select count(*)::int as n from public.${tabla} where ${col} = $1`, [uid]))[0].n
  const antes = { hechos: await cuantas('logro_hechos', 'user_id', ids.admin), logros: await cuantas('achievements', 'user_id', ids.admin) }
  debe(antes.hechos === 2 && antes.logros > 0, 'sembrado', `antes: ${antes.hechos} hechos y ${antes.logros} logros del administrador`)
  const r = await s.llamar('POST /api/admin/logros/reiniciar-mis-pruebas', 'tk-admin', { body: { confirmar: true } })
  let quedan = 0
  for (const t of TABLAS_DE_PRUEBAS) quedan += await cuantas(t.tabla, t.columna, ids.admin)
  debe(r.cuerpo.ok === true && quedan === 0, 'reiniciar-borra', `borrado: ${JSON.stringify(r.cuerpo.borrados)}; quedan ${quedan}`)
  debe((await cuantas('logro_hechos', 'user_id', ids.normal)) === 1, 'solo-lo-suyo', 'lo de otra cuenta no se toca')
  const escribe = [...leer('server/logros/repo.js').matchAll(/from\('([a-z_]+)'\)\s*\.(?:insert|upsert)/g)].map((m) => m[1])
  const fuera = [...new Set(escribe)].filter((t) => !TABLAS_DE_PRUEBAS.some((x) => x.tabla === t) && !['app_config', 'admin_sin_pase', 'push_suscripciones', 'logro_referidos'].includes(t))
  debe(fuera.length === 0, 'ninguna-tabla-fuera', `lo que un Visto o una foto escriben está en la lista de «Reiniciar» (${fuera.join() || 'nada fuera'})`)

  console.log('3. Las fotos de la galería de los viajes de verdad (1-4 dic y 8-13 nov), subidas hoy 10-dic')
  const sitio = { coords: COLISEO, radio_m: 250 }
  const roma = datos.destinos.roma
  const evaluar = (extra, viaje) => evaluarFoto({ origen: 'galeria', conCamara: true, ubicacion: COLISEO, sitio, viaje, destino: roma, nombreSitio: 'Coliseo', recibidoEn: '2026-12-10T12:00:00Z', ajustes: datos.ajustes, ...extra })
  const dic = { inicio: '2026-12-01', fin: '2026-12-04' }
  const nov = { inicio: '2026-11-08', fin: '2026-11-13' }
  const a = evaluar({ tomadaEn: '2026-12-02T11:00:00' }, dic)
  const b = evaluar({ tomadaEn: '2026-11-10T11:00:00' }, nov)
  debe(a.valida && b.valida && a.ubic === 'cerca' && !a.exento && !b.exento, 'foto-vale', 'con cámara, fecha del viaje y en el sitio: vale en los dos (sin necesitar el modo de pruebas)')
  const c = evaluar({ tomadaEn: '2026-12-02T11:00:00', ubicacion: null }, dic)
  debe(c.valida && c.ubic === 'sin', 'foto-sin-ubicacion', 'sin ubicación en la foto, también vale (para esa parada)')
  debe(evaluar({ tomadaEn: '2026-12-02T11:00:00', conCamara: false }, dic).motivo === 'no_camara', 'foto-sin-camara', 'sin marca de cámara (captura, reenviada): no vale')
  debe(evaluar({ tomadaEn: '2026-12-02T11:00:00', ubicacion: { lat: 41.38, lng: 2.17 } }, dic).motivo === 'otro_sitio', 'foto-de-otro-sitio', 'hecha en otro sitio: no vale')
  debe(evaluar({ tomadaEn: '2026-11-10T11:00:00', recibidoEn: '2026-12-14T12:00:00Z' }, nov).motivo === 'fuera_de_plazo', 'plazo-30-dias', 'el viaje de noviembre: desde el 14-dic, fuera de plazo sin el modo')
  const d = evaluar({ tomadaEn: '2026-11-10T11:00:00', recibidoEn: '2026-12-14T12:00:00Z', modoPruebas: true }, nov)
  debe(d.valida && d.exento, 'plazo-con-modo', 'con el modo de pruebas vale también pasado el plazo')
  // De punta a punta: una foto de la galería en una parada de un viaje pasado da la gema.
  const g = montarServidor({ ahora: () => new Date('2026-12-10T12:00:00Z') })
  g.repo.e.viajes.push({ id: 'tg', traveler_id: 'admin', es_duo: false, route: rutaDe('tg', '2026-12-01', '2026-12-04') })
  const rg = await g.llamar('POST /api/logros/foto', 'tk-admin', { body: { trip_id: 'tg', stop_id: 'a', nombre: 'Coliseo', origen: 'galeria', tomada_en: '2026-12-02T11:00:00', con_camara: true, ubicacion: COLISEO } })
  debe(rg.cuerpo.valida === true && rg.cuerpo.nuevos.some((m) => m.tipo === 'suma'), 'foto-da-la-gema', `por la ruta de verdad: gema (${rg.cuerpo.nuevos?.map((m) => m.tipo)})`)

  console.log('4. Una sola puerta')
  const fuentes = fs.readdirSync('src', { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).map((f) => f.replace(/\\/g, '/'))
  const directos = fuentes.filter((f) => /navigator\.geolocation|name: 'geolocation'/.test(leer(`src/${f}`).replace(/\/\*[\s\S]*?\*\//g, '')))
  debe(directos.sort().join() === 'components/cuentanos/Cuentanos.tsx,lib/ubicacionDelMovil.ts', 'una-sola-puerta', `solo la puerta y «Cuéntanos» hablan con el GPS (${directos.join()})`)
  const nuevos = ['src/lib/ubicacionSimulada.ts', 'src/lib/ubicacionDelMovil.ts', 'src/components/dev/SeccionUbicacionSimulada.tsx'].map(leer).join('\n')
  debe(!/supabase\.|\bfetch\(|llamar\(|\/api\//.test(nuevos.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'sin-peticiones-nuevas', 'la ubicación simulada no pide nada a nadie')
}

/* ═══ La app ═══ */
async function abrirServidorHttp(s) {
  const servidor = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', '*')
    if (req.method === 'OPTIONS') return res.end()
    let b = ''
    req.on('data', (x) => (b += x))
    req.on('end', async () => {
      const ruta = `${req.method} ${req.url.split('?')[0]}`
      const r = await s.llamar(ruta, String(req.headers.authorization ?? '').replace('Bearer ', ''), { body: b ? JSON.parse(b) : {} }).catch((e) => ({ estado: 500, cuerpo: { ok: false, error: String(e) } }))
      res.statusCode = r.estado
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(r.cuerpo))
    })
  })
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok))
  return { base: `http://127.0.0.1:${servidor.address().port}`, cerrar: () => new Promise((ok) => { servidor.closeAllConnections(); servidor.close(ok) }) }
}
const conectar = (v, base, token = 'tk-admin') => v.a.evaluar(`(() => { window.__servidorDemo = (ruta, o) => /^\\/api\\/logros\\/(visto|foto|dorado|cerca|deshacer)$/.test(ruta) ? fetch(${JSON.stringify(base)} + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ${token}' }, body: JSON.stringify(o.cuerpo ?? {}) }).then((r) => r.json()) : undefined; return true })()`)
const modo = (v, activo) => v.a.evaluar(`(async () => { (await import('/src/store/useModoPruebas.ts')).useModoPruebas.getState().poner(${activo}); return true })()`)
const esperar = async (v, js, n = 50) => {
  for (let i = 0; i < n; i++) {
    if (await v.a.evaluar(js).catch(() => false)) return true
    await v.a.esp(300)
  }
  return false
}
const hay = (sel) => `Boolean(document.querySelector(${JSON.stringify(sel)}))`
const botonPorTexto = (v, texto) => v.a.evaluar(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && x.textContent.trim() === ${JSON.stringify(texto)}); if (!b) return false; b.click(); return true })()`)
const abrirPanel = async (v) => {
  await v.clic('[data-panel-pruebas]')
  await v.a.esp(900)
}
// La hoja del emblema oculto puede salir en el mismo momento, encima del panel: se cierra EL PANEL, no «la última hoja».
const cerrarPanel = async (v) => {
  await v.a.evaluar("(() => { const d = [...document.querySelectorAll('[role=dialog]')].find((x) => x.querySelector('[data-ubicacion-simulada-panel]')) ?? [...document.querySelectorAll('[role=dialog]')].at(-1); const b = d?.querySelector('button[aria-label=Cerrar]'); if (b) b.click(); return true })()")
  await v.a.esp(900)
}
const cerrarPantallas = async (v) => {
  for (let i = 0; i < 8; i++) {
    const hubo = await v.a.evaluar("(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^(Seguir|Saltar|Dejarlo como está|Ahora no|Entendido)$/.test(x.textContent.trim())).at(-1); if (b) { b.click(); return true } const c = [...document.querySelectorAll('[role=dialog] button[aria-label=Cerrar]')].at(-1); if (!c) return false; c.click(); return true })()")
    if (!hubo) break
    await v.a.esp(900)
  }
}
const tarjeta = (v) => v.a.evaluar("(() => { const t = document.querySelector('[data-dorado-tarjeta]'); return JSON.stringify({ tipo: t?.getAttribute('data-dorado-tarjeta') ?? null, texto: t?.getAttribute('data-dorado-texto') ?? null, boton: t?.querySelector('[data-dorado-delante]')?.textContent.trim() ?? null }) })()").then(JSON.parse)
const rutaDeLaApp = (v) => v.a.evaluar(`(async () => JSON.stringify(${R}.getState().route))()`).then(JSON.parse)
const limpiarMarcas = (v) => v.a.evaluar("(() => { Object.keys(localStorage).filter((k) => k.startsWith('trazo:dorado') || k.startsWith('trazo:logros:cola')).forEach((k) => localStorage.removeItem(k)); sessionStorage.removeItem('trazo:ubicacion-simulada'); return true })()")

/** Todas las paradas con logro del viaje: con la ubicación en SUS coordenadas, el servidor las da por «cerca». */
async function paradasCercaDeSuSitio(route, destino) {
  const s = montarServidor({ ahora: () => new Date('2026-12-10T12:00:00Z') })
  s.repo.e.viajes.push({ id: route.id, traveler_id: 'admin', es_duo: false, route })
  const lejos = []
  const yaEstuvo = new Set()
  let miradas = 0
  for (const dia of route.days) {
    for (const p of dia.stops) {
      if (p.isBreak || !p.coordinates || (!p.coordinates.lat && !p.coordinates.lng)) continue
      const r = await s.llamar('POST /api/logros/visto', 'tk-admin', { body: { trip_id: route.id, stop_id: p.id, nombre: p.name, instante: '2026-12-10T10:00:00Z', ubicacion: p.coordinates, ubicacion_simulada: true } })
      miradas++
      // Un segundo paso por el mismo sitio con otro alfiler (el paseo por Villa Borghese hacia el Pincio, a 380 m del punto del parque) no cuenta: ese sitio ya contó en la primera parada.
      if (r.cuerpo.motivo === 'lejos' && !yaEstuvo.has(p.name)) lejos.push(p.name)
      yaEstuvo.add(p.name)
    }
  }
  debe(miradas > 5 && lejos.length === 0, `${destino}-paradas-cerca`, `${miradas} paradas: en ninguna dice «lejos» (${lejos.join(', ') || 'ninguna'})`)
}

async function parteRoma() {
  console.log('5. HOY en Roma (iPhone 390x844): parada de ahora, emblema, gema y un Dorado')
  const s = montarServidor()
  const h = await abrirServidorHttp(s)
  const v = await abrirV80('roma', { logros: 'on', demo: true })
  const { a } = v
  try {
    await limpiarMarcas(v)
    const route = await rutaDeLaApp(v)
    // La primera parada del viaje que esconde un emblema oculto y da gema: lo anterior de su día, ya visto.
    const d = datos.destinos.roma
    const { sitioDeParada } = await import('../../server/logros/servicio.js')
    let elegida = null
    for (const dia of route.days) {
      const lista = dia.stops.filter((p) => !p.isBreak && !p.isFreeTime && !p.isFreeWalk && !p.isZoneWalk && !p.passThrough)
      for (const p of lista) {
        const sitio = sitioDeParada({ name: p.name }, catalogos.roma)
        if (sitio && d.emblemas.some((e) => e.sitio === sitio) && d.colecciones.some((c) => c.sitios.includes(sitio))) {
          elegida = { dia: dia.dayNumber, dayId: dia.id, stop: p, sitio }
          break
        }
      }
      if (elegida) break
    }
    debe(Boolean(elegida), 'parada-con-emblema', elegida ? `${elegida.stop.name} (día ${elegida.dia})` : 'ninguna parada del viaje tiene emblema y gema')
    s.repo.e.viajes.push({ id: route.id, traveler_id: 'admin', es_duo: false, route })
    await conectar(v, h.base)
    await montar(v, { dia: elegida.dia, min: 10 * 60 })
    await a.evaluar(`(() => { Object.keys(localStorage).filter((k) => /^trazo:(juego|cerca|oculto)/.test(k)).forEach((k) => localStorage.removeItem(k)); return true })()`)
    await a.evaluar(`(async () => { const st = ${R}; const r = JSON.parse(JSON.stringify(st.getState().route)); const d = r.days.find((x) => x.id === ${JSON.stringify(elegida.dayId)}); for (const p of d.stops) { if (p.id === ${JSON.stringify(elegida.stop.id)}) break; p.checkedInAt = '2026-01-01T08:00:00Z' } st.setState({ route: r }); return true })()`)
    await a.esp(1500)
    await cerrarPantallas(v)

    // Sin el modo de pruebas: ni la opción ni la etiqueta, aunque quedara algo guardado.
    await modo(v, false)
    await abrirPanel(v)
    debe(!(await v.hay('[data-ubicacion-simulada-panel]')), 'sin-modo-sin-opcion', 'sin el modo de pruebas, el panel no trae «Ubicación simulada»')
    await cerrarPanel(v)
    debe(!(await v.hay('[data-ubicacion-simulada]')), 'sin-modo-sin-etiqueta', 'ni la etiqueta')

    await modo(v, true)
    await a.esp(900)
    debe(!(await v.hay('[data-hoy-estado="aqui"]')), 'real-no-esta', 'con «Real» (sin GPS en la prueba) no se está en la parada')
    await abrirPanel(v)
    debe(await botonPorTexto(v, 'Estoy en la parada de ahora'), 'pulsar-parada', 'se elige «Estoy en la parada de ahora»')
    await cerrarPanel(v)
    debe(await v.hay('[data-ubicacion-simulada]'), 'etiqueta', await v.texto('[data-ubicacion-simulada]'))
    const emblema = await esperar(v, "/Emblema Oculto/i.test(document.body.innerText)", 60)
    debe(emblema, 'emblema-al-llegar', 'al llegar (sola, sin tocar nada) sale la hoja del emblema oculto')
    await cerrarPantallas(v)
    debe(await esperar(v, hay('[data-hoy-estado="aqui"]')), 'ya-estas-aqui', 'la tarjeta es «Ya estás aquí»')
    debe(await v.clic('[data-hoy-he-terminado]'), 'he-terminado', 'se toca [He terminado]')
    const llego = await (async () => {
      for (let i = 0; i < 60; i++) {
        if (s.repo.e.hechos.some((x) => x.stop_id === elegida.stop.id && x.tipo === 'visto')) return true
        await a.esp(300)
      }
      return false
    })()
    const hecho = s.repo.e.hechos.find((x) => x.stop_id === elegida.stop.id && x.tipo === 'visto')
    debe(llego && hecho.ubic === 'cerca' && hecho.motivo === 'modo_pruebas', 'visto-cerca', `el Visto llega «cerca» de SU parada (aunque la de ahora ya sea la siguiente) y marcado: ${hecho?.ubic} · ${hecho?.motivo}`)
    debe(s.repo.e.logros.some((l) => l.logro === 'pedazo'), 'gema', `gema ganada (${s.repo.e.logros.filter((l) => l.logro === 'pedazo').map((l) => l.escalon).join()})`)
    await a.esp(7000)
    await cerrarPantallas(v)
    // La siguiente parada: la ubicación pasa a ella sola.
    const sig = await a.evaluar(`(async () => { const U = await import('/src/lib/ubicacionDelMovil.ts'); const st = ${R}.getState(); const d = st.route.days.find((x) => x.id === ${JSON.stringify(elegida.dayId)}); const S = await import('/src/lib/stopKind.ts'); const n = S.numberedStopsOf(d).find((p) => !p.checkedInAt && !p.saltada); const u = U.posicionSimulada(); return JSON.stringify({ nombre: n?.name ?? null, igual: !n || (u && u.lat === n.coordinates.lat && u.lng === n.coordinates.lng) }) })()`).then(JSON.parse)
    debe(sig.igual, 'pasa-a-la-siguiente', `ahora está en la siguiente: ${sig.nombre}`)

    // Un Dorado, paso a paso.
    await cerrarPantallas(v)
    await abrirPanel(v)
    await botonPorTexto(v, 'Llevarme a…')
    await a.esp(900)
    const nombres = await a.evaluar("JSON.stringify([...document.querySelectorAll('[data-ubicacion-simulada-lista] button')].map((b) => b.textContent.trim()))").then(JSON.parse)
    const dorado = nombres[0]
    debe(nombres.length > 5, 'lista-de-llevarme', `Dorados y paradas: ${nombres.slice(0, 4).join(' · ')}…`)
    await botonPorTexto(v, dorado)
    await a.esp(900)
    await cerrarPanel(v)
    await cerrarPantallas(v)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.tipo === 'cerca' && t.texto === 'A unos 300 m' && t.boton === null, 'tarjeta-a-300', `${dorado}: ${t.texto}`)
    const vistos = []
    for (let i = 0; i < 6; i++) {
      await abrirPanel(v)
      await botonPorTexto(v, 'Acercarme 50 m')
      await a.esp(500)
      await cerrarPanel(v)
      await a.esp(500)
      t = await tarjeta(v)
      vistos.push(t.texto)
    }
    debe(t.tipo === 'al-lado' && t.boton === '¡Lo tengo delante!', 'boton-a-40', `${vistos.join(' → ')} · ${t.boton}`)
    debe(!s.repo.e.logros.some((l) => l.logro === 'dorado'), 'a-40-no-se-gana-solo', 'a 40 m todavía no se gana solo')
    await abrirPanel(v)
    await botonPorTexto(v, 'Acercarme 50 m')
    await a.esp(500)
    await cerrarPanel(v)
    debe(await esperar(v, hay('[data-dorado-pantalla]'), 60), 'a-25-se-gana', 'a 25 m se gana: «¡Has encontrado un Dorado!»')
    const hd = s.repo.e.hechos.find((x) => x.destino === '_dorados')
    debe(hd?.motivo === 'modo_pruebas', 'dorado-guardado', `en el servidor con motivo ${hd?.motivo}`)
    await a.esp(3200)
    await cerrarPantallas(v)

    // Volver a «Real» y apagar el modo.
    await abrirPanel(v)
    await botonPorTexto(v, 'Real')
    await cerrarPanel(v)
    debe(!(await v.hay('[data-ubicacion-simulada]')), 'real-quita-etiqueta', 'con «Real» se va la etiqueta')
    await abrirPanel(v)
    await botonPorTexto(v, 'Estoy en la parada de ahora')
    await cerrarPanel(v)
    await modo(v, false)
    await a.esp(1200)
    const limpio = await a.evaluar("(async () => JSON.stringify({ g: sessionStorage.getItem('trazo:ubicacion-simulada'), p: (await import('/src/lib/ubicacionDelMovil.ts')).posicionSimulada() }))()").then(JSON.parse)
    debe(!(await v.hay('[data-ubicacion-simulada]')) && limpio.g === null && limpio.p === null, 'apagar-el-modo-la-quita', 'al apagar el modo de pruebas se quita del todo')
    await paradasCercaDeSuSitio(route, 'roma')
  } finally {
    await v.cerrar()
    await h.cerrar()
  }
}

async function parteLanzarote() {
  console.log('6. HOY en Lanzarote (en coche): un Dorado desde 2 km')
  const s = montarServidor()
  const h = await abrirServidorHttp(s)
  const v = await abrirV80('lanza', { logros: 'on', demo: true })
  const { a } = v
  try {
    await limpiarMarcas(v)
    const route = await rutaDeLaApp(v)
    s.repo.e.viajes.push({ id: route.id, traveler_id: 'admin', es_duo: false, route })
    await conectar(v, h.base)
    await montar(v, { dia: 2, min: 10 * 60 })
    await cerrarPantallas(v)
    await modo(v, true)
    await abrirPanel(v)
    await botonPorTexto(v, 'Llevarme a…')
    await a.esp(900)
    const hayDorados = await esperar(v, "Boolean(document.querySelector('[data-ubicacion-simulada-lista] button'))")
    const dorado = await a.evaluar("document.querySelector('[data-ubicacion-simulada-lista] button')?.textContent.trim() ?? ''")
    debe(hayDorados && Boolean(dorado), 'lz-lista', dorado)
    await botonPorTexto(v, dorado)
    await a.esp(900)
    await cerrarPanel(v)
    await cerrarPantallas(v)
    await esperar(v, hay('[data-dorado-tarjeta]'))
    let t = await tarjeta(v)
    debe(t.texto === 'A unos 2 km', 'lz-a-2-km', `${dorado}: ${t.texto}`)
    const pasos = []
    for (let i = 0; i < 5; i++) {
      await abrirPanel(v)
      const boton = await a.evaluar("[...document.querySelectorAll('[data-ubicacion-simulada-panel] button')].map((b) => b.textContent.trim()).find((x) => x.startsWith('Acercarme')) ?? ''")
      pasos.push(boton)
      await botonPorTexto(v, boton)
      await a.esp(500)
      await cerrarPanel(v)
      await a.esp(500)
    }
    t = await tarjeta(v)
    debe(t.tipo === 'al-lado' && t.boton === '¡Lo hemos visto al pasar!', 'lz-boton', `${pasos.join(' · ')} → ${t.boton}`)
    await abrirPanel(v)
    await botonPorTexto(v, 'Acercarme 70 m')
    await a.esp(500)
    await cerrarPanel(v)
    debe(await esperar(v, hay('[data-dorado-pantalla]'), 60), 'lz-se-gana', 'a 30 m se gana al pasar')
    debe(s.repo.e.hechos.some((x) => x.destino === '_dorados' && x.motivo === 'modo_pruebas'), 'lz-guardado', 'en el servidor, marcado como de pruebas')
    await paradasCercaDeSuSitio(route, 'lanzarote')
  } finally {
    await v.cerrar()
    await h.cerrar()
  }
}

if (va('servidor')) await parteServidor()
if (va('roma')) await parteRoma()
if (va('lanza')) await parteLanzarote()
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ${f.regla}: ${String(f.texto).slice(0, 300)}`)
process.exit(fallos.length ? 1 : 0)
