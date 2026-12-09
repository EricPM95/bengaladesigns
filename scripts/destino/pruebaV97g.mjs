// La prueba de la V97g: desde desarrollo no sale ningún envío a producción, y los sonidos pesan menos y no se bajan al abrir la app.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV97g.mjs
// Parte 1 (sin navegador): el freno del servidor (server/sinEnvios.js) con las rutas de verdad y un servicio de mentira que cuenta cuántas veces lo tocan; correo y push; el código del cliente; el peso.
// Parte 2 (un Chrome de usar y tirar): abrir la app no baja ningún sonido del estudio (salvo el de la apertura), y un error de pantalla no sale a /api/error-pantalla.
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import express from 'express'
import { abrirApp } from './_enLaApp.mjs'
import { enDesarrollo, esEnvio, frenarEnviosEnDesarrollo, RUTAS_DE_ENVIO } from '../../server/sinEnvios.js'
import { registrarRutaErrores } from '../../server/errores.js'
import { registrarRutaPropuestasSitio } from '../../server/propuestasSitio.js'
import { registrarRutasUnete } from '../../server/unete.js'
import { registrarRutasUso } from '../../server/uso.js'
import { registrarRutasAvisosDestino } from '../../server/avisosDestino.js'
import { crearCorreo } from '../../server/correo.js'
import { crearServicioAvisos } from '../../server/avisos.js'

let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  if (!cond) {
    fallos.push({ regla, texto })
    console.log(`  FALLO [${regla}] ${texto}`)
  }
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const APP = process.env.APP_URL ?? 'http://localhost:5173'

// ───────── Parte 1a: cómo se sabe que es desarrollo ─────────
console.log('1. Desarrollo o producción')
debe(enDesarrollo({}) === true && enDesarrollo({ NODE_ENV: 'development' }) === true, 'desarrollo', 'sin NODE_ENV (o en development) es desarrollo')
debe(enDesarrollo({ NODE_ENV: 'production' }) === false && enDesarrollo({ VERCEL: '1' }) === false, 'produccion', 'con NODE_ENV=production o en Vercel NO es desarrollo (producción nunca queda frenada)')
debe(esEnvio('POST', '/api/error-pantalla') === 'envio' && esEnvio('GET', '/api/error-pantalla') === null && esEnvio('POST', '/api/cron/avisos-viaje') === 'cron' && esEnvio('GET', '/api/cron/avisos') === 'cron', 'rutas', 'esEnvio: POST a las rutas de envío y cualquier /api/cron/*; un GET normal no')
debe(esEnvio('POST', '/api/avisos-viajeros/') === 'envio' && esEnvio('POST', '/api/unete?x=1') === 'envio' && esEnvio('POST', '/api/otra-cosa') === null, 'rutas', 'esEnvio ignora la barra final y los parámetros')

// ───────── Parte 1b: el freno con las rutas de verdad ─────────
console.log('2. El freno del servidor, con las rutas de verdad y un servicio que cuenta')
async function montar(env) {
  const toques = []
  const fino = () => new Proxy(() => undefined, { get: (_t, p) => (p === 'then' ? undefined : fino()), apply: () => { toques.push('toque'); return Promise.resolve({ data: null, error: null }) } })
  const servicio = fino()
  const app = express()
  app.use(express.json())
  const lineas = []
  const montado = frenarEnviosEnDesarrollo(app, { env, consola: { log: (l) => lineas.push(l) } })
  registrarRutaErrores(app, { servicio, consola: { error: () => undefined } })
  registrarRutaPropuestasSitio(app, { servicio, consola: { error: () => undefined, log: () => undefined } })
  registrarRutasUnete(app, { admin: servicio, consola: { error: () => undefined, log: () => undefined } })
  registrarRutasUso(app, { admin: servicio })
  registrarRutasAvisosDestino(app, { admin: servicio })
  const cron = []
  app.get('/api/cron/avisos', (_req, res) => { cron.push(1); res.json({ ok: true }) })
  app.post('/api/cron/avisos-viaje', (_req, res) => { cron.push(1); res.json({ ok: true }) })
  const srv = http.createServer(app)
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${srv.address().port}`
  const post = async (ruta, cuerpo) => {
    const r = await fetch(base + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
    return { c: r.status, j: await r.json().catch(() => ({})) }
  }
  return { montado, toques, cron, lineas, base, post, cerrar: () => new Promise((r) => srv.close(r)) }
}
{
  const d = await montar({})
  debe(d.montado === true, 'freno', 'en desarrollo el freno se monta')
  const cuerpos = {
    '/api/error-pantalla': { pantalla: 'p', mensaje: 'm' },
    '/api/proponer-sitio': { nombre: 'Un sitio', destino: 'Roma' },
    '/api/unete': { tipo: 'lista', correo: 'a@b.es', privacidad: true },
    '/api/uso': { aparato: 'movil', instalada: true },
    '/api/avisos-destino': { destino: 'Lima', email: 'ana@correo.es' },
  }
  for (const [ruta, cuerpo] of Object.entries(cuerpos)) {
    const r = await d.post(ruta, cuerpo)
    debe(r.c === 202 && r.j.desarrollo === true && r.j.guardado === false, 'freno', `POST ${ruta}: se queda en desarrollo (202, desarrollo:true, no guardado)`)
  }
  debe(d.toques.length === 0, 'freno', `ninguna de las 5 rutas toca el servicio de Supabase en desarrollo (toques: ${d.toques.length})`)
  const c1 = await fetch(d.base + '/api/cron/avisos')
  const c2 = await d.post('/api/cron/avisos-viaje', {})
  debe(c1.status === 403 && c2.c === 403 && d.cron.length === 0, 'cron', 'las tareas programadas (/api/cron/*) no se ejecutan en desarrollo (403, el manejador no corre)')
  debe(d.lineas.length >= 7, 'freno', 'cada envío frenado deja una línea [sin-envios] en el registro')
  await d.cerrar()
}
{
  const p = await montar({ NODE_ENV: 'production' })
  debe(p.montado === false, 'produccion', 'en producción el freno NO se monta')
  const r = await p.post('/api/error-pantalla', { pantalla: 'p', mensaje: 'm' })
  debe(r.c === 202 && r.j.desarrollo === undefined && p.toques.length >= 1, 'produccion', 'en producción el aviso de error llega al servicio como siempre')
  await p.cerrar()
  const v = await montar({ VERCEL: '1' })
  debe(v.montado === false, 'produccion', 'en Vercel el freno NO se monta')
  await v.cerrar()
}
debe(RUTAS_DE_ENVIO.length >= 8, 'rutas', `${RUTAS_DE_ENVIO.length} rutas de envío cubiertas`)
// Toda ruta POST que escribe en Supabase desde un servidor «de envío» tiene que estar en la lista: se comprueba con las que se montan en server/index.js.
const rutasDe = (f) => [...leer(f).matchAll(/app\.post\('([^']+)'/g)].map((m) => m[1])
for (const [f, rutas] of [['server/errores.js', ['/api/error-pantalla']], ['server/uso.js', ['/api/uso']], ['server/unete.js', ['/api/unete']], ['server/propuestasSitio.js', ['/api/proponer-sitio']], ['server/avisosDestino.js', ['/api/avisos-destino']], ['server/avisosViajeros.js', ['/api/avisos-viajeros', '/api/avisos/subida']]]) {
  const hay = rutasDe(f)
  for (const r of rutas) debe(hay.includes(r) && RUTAS_DE_ENVIO.includes(r), 'rutas', `${f}: ${r} existe y está en la lista del freno`)
}

// ───────── Parte 1c: correo, push y el código ─────────
console.log('3. Correo, push y el código')
{
  const llamadas = []
  const real = await crearCorreo({ apiKey: 'clave-de-mentira' }).enviar({ de: 'a@b.es', para: 'c@d.es', asunto: 'x', texto: 'y' })
  debe(real.enviado === false && real.motivo === 'desarrollo', 'correo', 'con el fetch de verdad, en desarrollo, no sale ningún correo')
  const falso = await crearCorreo({ apiKey: 'clave-de-mentira', fetchFn: async (u) => { llamadas.push(u); return { ok: true, json: async () => ({ id: 'x' }) } } }).enviar({ de: 'a@b.es', para: 'c@d.es', asunto: 'x', texto: 'y' })
  debe(falso.enviado === true && llamadas.length === 1, 'correo', 'con un fetch de mentira (las pruebas) el correo sigue funcionando')
  const servicio = crearServicioAvisos({ admin: { rpc: async () => ({ data: [], error: null }) }, env: { PUSH_ACTIVO: 'true', VAPID_PUBLIC_KEY: 'a', VAPID_PRIVATE_KEY: 'b', VAPID_CONTACTO: 'mailto:x@y.es' } })
  const r = await servicio.enviarPush()
  debe(r.enviados === 0 && r.motivo === 'falta_el_paquete_web_push', 'push', 'en desarrollo el paquete de push ni se carga: no sale ningún aviso al móvil')
}
const cliente = leer('src/lib/errorDePantalla.ts')
debe(/if \(import\.meta\.env\.DEV\) \{[^}]*return/.test(cliente) && cliente.indexOf('import.meta.env.DEV') < cliente.indexOf('sendBeacon('), 'cliente', 'el cliente de errores de pantalla no envía nada en desarrollo (import.meta.env.DEV, antes del sendBeacon)')
debe(/import\.meta\.env\.DEV\) return false/.test(leer('src/lib/permisoAvisos.ts')), 'cliente', 'en desarrollo un móvil no se apunta a los avisos de producción (push_suscripciones)')
const index = leer('server/index.js')
const iFreno = index.indexOf('frenarEnviosEnDesarrollo(app)')
debe(iFreno > 0 && iFreno < index.indexOf('registrarRutaErrores(app') && iFreno < index.indexOf('registrarRutasUnete(app') && iFreno < index.indexOf('registrarRutasUso(app') && iFreno < index.indexOf('registrarRutasAvisosViajeros(app'), 'servidor', 'server/index.js monta el freno ANTES de las rutas de envío')

// ───────── Parte 1d: los sonidos ─────────
console.log('4. Los sonidos')
const dir = 'public/sonidos/estudio'
let peso = 0
for (const n of fs.readdirSync(dir)) peso += fs.statSync(path.join(dir, n)).size
console.log(`  Peso del estudio: ${(peso / 1048576).toFixed(2)} MB (antes de la V97g: 7,68 MB)`)
debe(peso < 4.7 * 1048576, 'peso', `los sonidos del estudio pesan ${(peso / 1048576).toFixed(2)} MB (< 4,7 MB)`)
const json = JSON.parse(leer('data/sonidos/estudio.json'))
const faltan = []
for (const a of Object.values(json.animaciones)) for (const c of a.capas) if (c.origen === 'archivo' && !fs.existsSync(path.join(dir, c.archivo.replace(/\.wav$/i, '.m4a')))) faltan.push(c.archivo)
debe(faltan.length === 0, 'estudio', `todos los sonidos que Eric eligió siguen en su sitio con su mismo nombre (faltan ${faltan.length})`)
const html = leer('index.html')
debe(!/rel=["']?(preload|prefetch)["']?[^>]*sonidos|sonidos[^>]*rel=["']?(preload|prefetch)/i.test(html), 'carga', 'index.html no precarga ningún sonido')
const sw = leer('public/sw.js')
debe(!/addAll|precache/i.test(sw) && !/install[^]*?\/sonidos\//.test(sw.slice(sw.indexOf("'install'"), sw.indexOf("'activate'"))), 'carga', 'el service worker no guarda sonidos al instalarse (solo los guarda cuando se piden)')
debe(!/\.(mp3|m4a|wav)['"]/.test(leer('src/main.tsx')), 'carga', 'main.tsx no importa ningún archivo de sonido')
const aligerar = fs.existsSync('scripts/sonidos/aligerarEstudio.mjs')
debe(aligerar, 'peso', 'queda el script que los aligera (scripts/sonidos/aligerarEstudio.mjs)')

// ───────── Parte 2: el navegador ─────────
console.log('5. Abrir la app: ningún sonido del estudio (salvo el de la apertura) y ningún error de pantalla a producción')
const app = await abrirApp(APP, { ruta: '/?cuentas=off' })
try {
  await app.esp(3500)
  const alAbrir = app.peticiones.filter((u) => /\/sonidos\/.*\.(m4a|mp3|wav|ogg)/i.test(u))
  const raros = alAbrir.filter((u) => !/\/sonidos\/estudio\/apertura_\d+\.(m4a|mp3)/.test(u))
  console.log(`  Al abrir la app se piden ${alAbrir.length} sonido(s): ${alAbrir.map((u) => u.split('/').pop()).join(', ') || 'ninguno'}`)
  debe(raros.length === 0, 'carga', `al abrir la app solo se baja el sonido de la apertura (otros: ${raros.map((u) => u.split('/').pop()).join(', ') || 'ninguno'})`)
  const antes = app.peticiones.length
  await app.evaluar("(async () => { const m = await import('/src/lib/errorDePantalla.ts'); m.avisarDeError(new Error('prueba V97g, no es un error de verdad'), 'en Prueba', 'prueba'); return true })()")
  await app.esp(800)
  const nuevas = app.peticiones.slice(antes).filter((u) => /error-pantalla/.test(u))
  debe(nuevas.length === 0, 'cliente', 'un error de pantalla en desarrollo no sale a /api/error-pantalla (ni por sendBeacon ni por fetch)')
  debe(!app.peticiones.some((u) => /supabase\.co/.test(u) && /errores_pantalla|inscripciones|avisos_viajeros|propuestas_de_sitio/.test(u)), 'cliente', 'el navegador no escribe en ninguna tabla de envíos de Supabase')
} finally {
  app.cerrar()
}

console.log(`\nPrueba V97g: ${comprobaciones} comprobaciones · ${fallos.length} fallos`)
process.exit(fallos.length ? 1 : 0)
