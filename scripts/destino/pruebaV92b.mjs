// V92b · «MODO VIAJES DE PRUEBA» PARA EL ADMINISTRADOR (docs/dias/REPASO_V92b.md).
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV92b.mjs [pura|servidor|codigo|navegador]   (sin argumento: todo; un solo Chrome)
// Parte 1 (pura, sin navegador): el almacén del modo, el calendario (día pasado bloqueado salvo con el modo), el plazo de reclamar (30 días; sin límite con el modo) y la fecha simulada solo con el modo en producción.
// Parte 2 (servidor, sin navegador y sin Supabase: repo y Auth de mentira en memoria): las RUTAS de verdad.
//   · un viajero normal: no ve el modo, no puede encenderlo (403) y, aunque mande `modo_pruebas: true` o `motivo: 'modo_pruebas'` en el cuerpo, el servidor no le deja fechas pasadas ni fotos sin fecha;
//   · administrador con el modo APAGADO: igual que un viajero normal;
//   · administrador con el modo ENCENDIDO: una foto de otra fecha CON ubicación da su gema; SIN ubicación no da nada; reclamar pasados los 30 días; un Visto sin las fechas; el plazo del resumen sin límite;
//   · apagar el modo deja todo como antes.
// Parte 3 (código): lo que decide el servidor y no el móvil, sin migración, sin claves, con su comentario de consultas.
// Parte 4 (navegador, un Chrome): el calendario con días pasados, la pastilla «Modo pruebas», el interruptor del panel y HOY con la fecha simulada (demo de logros: no toca Supabase).
// Ninguna parte toca el Supabase de producción.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { cargarDatos, cargarCatalogo, coordenadasDeSitio, nombreDeSitio } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { registrarRutasLogros, modoPruebasDe, esAdmin } from '../../server/logros/rutas.js'
import { hechosQueCuentan } from '../../server/logros/motor.js'
import { evaluarFoto, evaluarVisto } from '../../server/logros/fotos.js'
import { resumenDeExp } from '../../server/logros/exp.js'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let comprobaciones = 0
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 230))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const LF = String.fromCharCode(10)
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const quiero = (parte) => QUE === 'todo' || QUE === parte

/** Los módulos de la app (TypeScript) como módulo de Node, sin Vite. */
async function modulos() {
  fs.mkdirSync('node_modules/.tmp', { recursive: true })
  const salida = path.resolve(fs.mkdtempSync(path.join('node_modules/.tmp', 'v92b-')), 'm.mjs') // dentro del proyecto: así `react` se resuelve una sola vez (también para react-dom/server)
  const r = await build({
    stdin: {
      contents: [
        "export { useModoPruebas, modoPruebasActivo } from './src/store/useModoPruebas.ts'",
        "export { useRouteStore } from './src/store/useRouteStore.ts'",
        "export { faseDeReclamo, ultimoDiaDeReclamo, fraseDelPlazo, hayBotonDeReclamar } from './src/lib/reclamar.ts'",
        "export { hoyLocal, diasParaReclamar } from './src/components/logros/visto/fechas.ts'",
        "export { diaPasadoSinElegir } from './src/components/trazo/TrazoCalendar.tsx'",
        "export { diasPasados } from './src/lib/diasPasados.ts'",
        "export { getTodayTripStatus } from './src/lib/todayMode.ts'",
        "export { PanelDePruebas } from './src/components/dev/PanelDePruebas.tsx'",
        "export { createElement } from 'react'",
        "export { renderToStaticMarkup } from 'react-dom/server'",
      ].join(LF),
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', jsx: 'automatic', external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server'], banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
    define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test","BASE_URL":"/","VITE_SUPABASE_URL":"","VITE_SUPABASE_ANON_KEY":""}' },
    loader: { '.css': 'empty', '.woff2': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.json': 'json' },
  })
  fs.writeFileSync(salida, r.outputFiles[0].text)
  const modulo = await import(pathToFileURL(salida).href)
  fs.rmSync(path.dirname(salida), { recursive: true, force: true })
  return modulo
}

/* ═══ 1. Lo puro ═══ */
async function partePura() {
  console.log('1. Lo puro (almacén, calendario, plazo, fecha simulada, niveles)')
  const M = await modulos()
  const ruta = (inicio, fin) => ({ id: 'r', destination: 'Lanzarote', answers: { dateRange: { start: inicio, end: fin } }, days: [1, 2, 3, 4, 5].map((n) => ({ id: `d${n}`, dayNumber: n, stops: [], meals: [] })) })
  const trip = ruta('2026-11-26', '2026-11-30')

  debe(M.useModoPruebas.getState().activo === false && M.modoPruebasActivo() === false, 'almacen', 'de entrada el modo está APAGADO')

  // El calendario: un día pasado se bloquea salvo con el modo.
  const hoy = new Date(2026, 11, 1).getTime()
  const ayer = new Date(2026, 10, 30).getTime()
  const manana = new Date(2026, 11, 2).getTime()
  debe(M.diaPasadoSinElegir(ayer, hoy, false) === true && M.diaPasadoSinElegir(hoy, hoy, false) === false && M.diaPasadoSinElegir(manana, hoy, false) === false, 'calendario', 'apagado: ayer se bloquea; hoy y mañana se pueden elegir')
  debe(M.diaPasadoSinElegir(ayer, hoy, true) === false && M.diaPasadoSinElegir(new Date(2025, 0, 1).getTime(), hoy, true) === false, 'calendario', 'encendido: un día pasado (ayer, o de hace un año) se puede elegir')

  // El plazo de reclamar: 30 días; sin límite con el modo.
  const despues = '2026-12-20' // 20 días después del último día
  const muyDespues = '2027-03-01' // más de 30 días
  debe(M.ultimoDiaDeReclamo(trip) === '2026-12-30' && M.faseDeReclamo(trip, despues) === 'despues' && M.faseDeReclamo(trip, muyDespues) === 'cerrado' && M.hayBotonDeReclamar(trip, muyDespues) === false, 'plazo', 'apagado: el último día es el 30 de diciembre; a los 20 días se puede reclamar y a los 3 meses, no')
  debe(M.fraseDelPlazo(trip) === 'Puedes reclamar hasta el 30 de diciembre', 'plazo', 'apagado: «Puedes reclamar hasta el 30 de diciembre»')
  M.useModoPruebas.getState().poner(true)
  debe(M.ultimoDiaDeReclamo(trip) === null && M.faseDeReclamo(trip, muyDespues) === 'despues' && M.hayBotonDeReclamar(trip, muyDespues) === true && M.fraseDelPlazo(trip) === null, 'plazo', 'encendido: sin último día; a los 3 meses se sigue pudiendo reclamar (y no se inventa una frase con una fecha)')
  debe(M.faseDeReclamo(trip, '2026-11-20') === 'antes' && M.faseDeReclamo(trip, '2026-11-28') === 'durante', 'plazo', 'encendido: antes y durante el viaje siguen siendo «antes» y «durante»')
  M.useModoPruebas.getState().poner(false)
  debe(M.faseDeReclamo(trip, muyDespues) === 'cerrado' && M.ultimoDiaDeReclamo(trip) === '2026-12-30', 'plazo', 'al apagar el modo, el plazo vuelve a los 30 días')

  // La fecha simulada en producción (DEV = false aquí): solo cuenta con el modo encendido.
  const st = M.useRouteStore
  st.setState({ dev_simulated_today_iso: '2026-11-27' })
  debe(M.hoyLocal(new Date(2027, 2, 1)) === '2027-03-01', 'fecha-simulada', 'en producción y con el modo apagado, la fecha simulada se IGNORA (vale la del aparato)')
  M.useModoPruebas.getState().poner(true)
  debe(M.hoyLocal(new Date(2027, 2, 1)) === '2026-11-27', 'fecha-simulada', 'en producción y con el modo encendido, vale la fecha simulada')
  debe(M.diasParaReclamar(trip) === null, 'fecha-simulada', 'con la fecha simulada dentro del viaje no hay cuenta atrás de reclamar')
  // Al elegir un día del viaje, los días siguientes NO cuentan como pasados (se pueden editar).
  const pasados = M.diasPasados(trip, '2026-11-28')
  debe([...pasados].sort().join() === 'd1,d2' && !pasados.has('d3') && !pasados.has('d4') && !pasados.has('d5'), 'fecha-simulada', `con HOY simulado el día 3, los días 1 y 2 son «Hecho» y los días 3, 4 y 5 se pueden editar (sale ${[...pasados].sort()})`)
  const estado = M.getTodayTripStatus(trip, '2026-11-28')
  debe(estado?.phase === 'during' && estado.context.day.dayNumber === 3, 'fecha-simulada', 'con la fecha simulada del día 28, HOY está «durante» el viaje, en el día 3')
  debe(M.getTodayTripStatus(trip, '2026-12-01')?.phase === 'after', 'fecha-simulada', 'sin simular (1 de diciembre), el viaje del 26 al 30 de noviembre es un viaje terminado')
  M.useModoPruebas.getState().poner(false)
  st.setState({ dev_simulated_today_iso: null })

  // El panel de pruebas EN PRODUCCIÓN (aquí `import.meta.env` simula jutrip.app y no hay `window`: `esEntornoDePrueba()` da falso). Con zustand en el servidor se lee el estado de ARRANQUE, por eso se toca ese.
  const pintar = () => M.renderToStaticMarkup(M.createElement(M.PanelDePruebas, { route: trip }))
  const arranque = M.useModoPruebas.getInitialState()
  debe(pintar() === '', 'panel-pruebas', 'en producción y con el modo apagado, el botón «Pruebas» NO existe para nadie')
  arranque.activo = true
  debe(/data-panel-pruebas/.test(pintar()) && />Pruebas</.test(pintar()), 'panel-pruebas', 'en producción y con el modo encendido, sale el botón «Pruebas» (la fecha simulada)')
  arranque.activo = false
  debe(pintar() === '', 'panel-pruebas', 'al apagar el modo, el botón desaparece otra vez')

  // La EXP de la parte 0: la tabla de niveles de la V90.
  const datos = cargarDatos()
  const n330 = resumenDeExp(330, datos.exp)
  debe(n330.nivel === 1 && n330.rango === 'Soñador' && n330.falta === 170, 'niveles', `330 EXP en TOTAL es el nivel 1 (Soñador), le faltan 170 para el 2 (sale nivel ${n330.nivel} ${n330.rango}, falta ${n330.falta})`)
  const n1730 = resumenDeExp(1730, datos.exp)
  debe(n1730.nivel === 3 && n1730.rango === 'Soñador' && n1730.exp_en_nivel === 330 && n1730.exp_para_siguiente === 1300, 'niveles', `el nivel 3 (Soñador) empieza en 1.400 EXP y cuesta 1.300: con 330 DENTRO del nivel el total es 1.730 (sale nivel ${n1730.nivel}, ${n1730.exp_en_nivel} dentro de ${n1730.exp_para_siguiente})`)
  debe(resumenDeExp(1400, datos.exp).nivel === 3 && resumenDeExp(1399, datos.exp).nivel === 2 && resumenDeExp(2700, datos.exp).nivel === 4, 'niveles', 'tabla de la V90: nivel 2 desde 500, nivel 3 desde 1.400, nivel 4 desde 2.700')
}

/* ═══ 2. El servidor ═══ */
async function parteServidor() {
  console.log('2. El servidor (las rutas de verdad, con repo y Auth en memoria)')
  const datos = cargarDatos()
  const catalogos = { roma: cargarCatalogo('roma'), lanzarote: cargarCatalogo('lanzarote') }
  const PANTEON = 'panteon'
  const lugar = coordenadasDeSitio(catalogos, 'roma', PANTEON)
  const parada = (id, sitio) => ({ id, name: nombreDeSitio(catalogos, 'roma', sitio) })
  const viajeRoma = { id: 'v1', route: { destination: 'Roma', answers: { dateRange: { start: '2026-11-08', end: '2026-11-13' }, companion: 'solo' }, days: [{ dayNumber: 1, stops: [parada('p1', PANTEON)] }] } }
  let ahoraReloj = '2026-11-20T10:00:00Z'
  const guardados = []
  const logros = []
  const repo = { hechosDe: async () => guardados, viajesDe: async () => [viajeRoma], logrosDe: async () => logros, cuentaDe: async () => ({}), ordenPionero: async () => null, probadorDe: async () => null, perfilDe: async () => ({}), guardarPerfil: async () => {}, referidosDe: async () => [], ultimaFrase: async () => null, insertarHecho: async (h) => { const fila = { id: 'h' + guardados.length, ...h }; guardados.push(fila); return fila }, insertarLogros: async (_u, filas) => { logros.push(...filas); return filas }, pruebaDe: async () => null, pasesDe: async () => [], guardarPrueba: async () => {}, sinPaseDe: async () => false }
  const servicio = crearServicioLogros({ repo, datos, catalogos, ahora: () => new Date(ahoraReloj), cobro: false })

  // El Auth de mentira: cada ficha es un usuario con su token. `updateUserById` cambia SOLO lo que se le pide, como el de verdad (app_metadata).
  const usuarios = {
    normal: { id: 'u-normal', email: 'viajera@ejemplo.es', is_anonymous: false, app_metadata: {}, user_metadata: {} },
    normalConChivato: { id: 'u-chivato', email: 'chivato@ejemplo.es', is_anonymous: false, app_metadata: { modo_pruebas: true }, user_metadata: { modo_pruebas: true } },
    anonima: { id: 'u-anon', email: null, is_anonymous: true, app_metadata: {}, user_metadata: {} },
    admin: { id: 'u-admin', email: 'eric@ejemplo.es', is_anonymous: false, app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: {} },
    adminSoloUserMeta: { id: 'u-admin2', email: 'eric2@ejemplo.es', is_anonymous: false, app_metadata: {}, user_metadata: { modo_pruebas: true } },
  }
  const env = { LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true', LOGROS_ADMIN_EMAILS: 'eric@ejemplo.es,eric2@ejemplo.es' }
  const escrituras = []
  const adminFalso = {
    auth: {
      getUser: async (t) => (usuarios[t] ? { data: { user: JSON.parse(JSON.stringify(usuarios[t])) } } : { error: { message: 'no' } }),
      admin: {
        updateUserById: async (uid, cambios) => {
          escrituras.push({ uid, cambios })
          const ficha = Object.values(usuarios).find((x) => x.id === uid)
          if (!ficha) return { error: { message: 'no existe' } }
          if (cambios.app_metadata) ficha.app_metadata = cambios.app_metadata
          return { data: { user: ficha } }
        },
      },
    },
  }
  const montadas = {}
  registrarRutasLogros({ get: (r, h) => (montadas[`GET ${r}`] = h), post: (r, h) => (montadas[`POST ${r}`] = h), put: (r, h) => (montadas[`PUT ${r}`] = h) }, { admin: adminFalso, servicio, repo, env, ahora: () => new Date(ahoraReloj) })
  const llamar = async (ruta, token, { query = {}, body = {} } = {}) => {
    let estado = 200
    let cuerpo = null
    const res = { status: (e) => ((estado = e), res), json: (c) => ((cuerpo = c), res) }
    await montadas[ruta]({ headers: { authorization: `Bearer ${token}` }, get: () => `Bearer ${token}`, body, query }, res)
    return { estado, cuerpo }
  }
  const silencio = async (f) => {
    const log = console.log
    console.log = () => {}
    try {
      return await f()
    } finally {
      console.log = log
    }
  }
  const limpiar = () => {
    guardados.length = 0
    logros.length = 0
  }

  // — Quién ve el modo y quién lo puede encender —
  const ve = async (token) => (await llamar('GET /api/pase/sin-pase', token)).cuerpo
  debe((await ve('normal')).modo_pruebas === false && (await ve('normal')).es_admin === false, 'quien-ve', 'un viajero normal: «modo_pruebas: false» y «es_admin: false»')
  debe((await ve('normalConChivato')).modo_pruebas === false, 'quien-ve', 'una cuenta que NO es de administrador nunca lo tiene encendido, aunque en su cuenta haya un `modo_pruebas: true`')
  debe((await ve('adminSoloUserMeta')).modo_pruebas === false, 'quien-ve', 'un administrador con `modo_pruebas` solo en `user_metadata` (lo que un móvil sí puede escribir) NO lo tiene encendido: solo vale `app_metadata`, que escribe el servidor')
  debe((await ve('admin')).modo_pruebas === false && (await ve('admin')).es_admin === true, 'quien-ve', 'el administrador, de entrada, con el modo APAGADO')
  debe(modoPruebasDe(usuarios.admin, env) === false && modoPruebasDe(usuarios.normalConChivato, env) === false && esAdmin(usuarios.anonima, env) === false, 'quien-ve', 'modoPruebasDe: apagado para el administrador sin encender, y para quien no es administrador')

  const encender = (token, activo = true, extra = {}) => llamar('POST /api/admin/modo-pruebas', token, { body: { activo, ...extra } })
  const r403 = await encender('normal')
  const r403b = await encender('normalConChivato')
  const r401 = await llamar('POST /api/admin/modo-pruebas', 'no-existe', { body: { activo: true } })
  const r403c = await encender('anonima')
  debe(r403.estado === 403 && r403b.estado === 403 && r403c.estado === 403 && r401.estado === 401, 'interruptor', `un viajero normal (y la cuenta anónima) no puede encenderlo: 403 (y sin sesión, 401) (salen ${r403.estado}, ${r403b.estado}, ${r403c.estado}, ${r401.estado})`)
  debe(escrituras.length === 0 && JSON.stringify(usuarios.normal.app_metadata) === '{}', 'interruptor', 'esos intentos no escriben nada en ninguna cuenta')
  debe((await encender('admin', 'si')).estado === 400 && escrituras.length === 0, 'interruptor', 'sin un sí o un no claros (un texto en vez de verdadero o falso), 400 y no se escribe nada')

  // — Viaje de Roma, 8 al 13 de noviembre; «hoy» el 20 de noviembre (7 días después: dentro de los 30) —
  const enElPanteon = { lat: lugar.lat, lng: lugar.lng }
  const otraFecha = '2026-09-01T10:00:00Z' // meses antes del viaje
  const galeria = (token, extra = {}) => silencio(() => llamar('POST /api/logros/foto', token, { body: { trip_id: 'v1', libre: true, origen: 'galeria', tomada_en: otraFecha, con_camara: true, ubicacion: enElPanteon, ...extra } }))

  limpiar()
  const normal1 = (await galeria('normal')).cuerpo
  debe(normal1.valida === false && normal1.motivo === 'otra_fecha' && guardados.length === 0, 'normal', `viajero normal: una foto de otra fecha, con ubicación, NO vale («${normal1.motivo}») y no se guarda nada`)
  const forzada = (await galeria('normal', { modo_pruebas: true, motivo: 'modo_pruebas', exento: true })).cuerpo
  debe(forzada.valida === false && forzada.motivo === 'otra_fecha' && guardados.length === 0, 'normal', "viajero normal que FUERZA la petición (`modo_pruebas: true` y `motivo: 'modo_pruebas'` en el cuerpo): el servidor lo ignora, no vale y no se guarda nada")
  const chivato = (await galeria('normalConChivato')).cuerpo
  debe(chivato.valida === false && guardados.length === 0, 'normal', 'quien no es administrador y tiene el chivato en su cuenta: tampoco vale')
  const visto0 = (await silencio(() => llamar('POST /api/logros/visto', 'normal', { body: { trip_id: 'v1', nombre: nombreDeSitio(catalogos, 'roma', PANTEON), instante: '2026-11-20T09:00:00Z', ubicacion: enElPanteon, modo_pruebas: true } }))).cuerpo
  debe(visto0.cuenta === false && visto0.motivo === 'fuera_de_fechas' && guardados.length === 0, 'normal', `viajero normal: un Visto fuera de las fechas del viaje no cuenta, aunque mande modo_pruebas (sale «${visto0.motivo}»)`)

  // El administrador con el modo APAGADO: igual que un viajero normal.
  limpiar()
  const adminApagado = (await galeria('admin')).cuerpo
  debe(adminApagado.valida === false && adminApagado.motivo === 'otra_fecha' && guardados.length === 0, 'admin-apagado', 'administrador con el modo apagado: como un viajero normal (la foto de otra fecha no vale)')
  const adminApagadoForzado = (await galeria('admin', { modo_pruebas: true })).cuerpo
  debe(adminApagadoForzado.valida === false && guardados.length === 0, 'admin-apagado', 'administrador con el modo apagado que manda `modo_pruebas: true` a mano: el servidor lo ignora')
  ahoraReloj = '2027-03-01T10:00:00Z' // pasados los 30 días
  const adminTarde = (await galeria('admin', { tomada_en: '2026-11-09T10:00:00Z' })).cuerpo
  debe(adminTarde.valida === false && adminTarde.motivo === 'fuera_de_plazo' && guardados.length === 0, 'admin-apagado', 'administrador con el modo apagado: pasados los 30 días, ni una foto DEL viaje se puede reclamar')
  ahoraReloj = '2026-11-20T10:00:00Z'

  // El administrador ENCIENDE el modo (por la ruta de verdad) y se guarda en su cuenta (app_metadata), sin tocar lo demás.
  const on = await encender('admin', true, { uid: 'u-normal', email: 'otra@ejemplo.es' })
  debe(on.estado === 200 && on.cuerpo.ok === true && on.cuerpo.activo === true, 'interruptor', 'el administrador lo enciende: 200')
  const w = escrituras[escrituras.length - 1]
  debe(w.uid === 'u-admin' && w.cambios.app_metadata.modo_pruebas === true && w.cambios.app_metadata.provider === 'google' && !('user_metadata' in w.cambios) && JSON.stringify(usuarios.normal.app_metadata) === '{}', 'interruptor', 'se escribe en SU cuenta (el uid sale de la sesión, no del cuerpo), en `app_metadata` (conservando lo que ya había) y nunca en `user_metadata`')
  debe((await ve('admin')).modo_pruebas === true, 'interruptor', 'al volver a preguntar, el modo sale ENCENDIDO (el mismo dato que ve el panel y la pastilla)')

  // Encendido: una foto de otra fecha CON ubicación da su gema.
  limpiar()
  const f1 = (await galeria('admin')).cuerpo
  debe(f1.valida === true && f1.cuenta === true && (f1.nuevos ?? []).length > 0 && guardados.length > 0, 'admin-encendido', `una foto de otra fecha (1 sep, fuera del viaje) CON ubicación da su gema (sale: ${f1.sitios?.map((s) => s.nombre)}; ${f1.nuevos?.length} logros nuevos, ${guardados.length} hechos)`)
  debe(guardados.every((h) => h.motivo === 'modo_pruebas' && h.ubic === 'cerca' && h.tipo === 'foto'), 'admin-encendido', 'el hecho queda marcado `modo_pruebas` y con la ubicación «cerca» (la ubicación sí se mira)')
  const gemas = (f1.nuevos ?? []).filter((m) => m.tipo === 'suma').length
  debe(gemas > 0, 'admin-encendido', `…y ese logro es una gema (salen ${gemas})`)
  debe(!JSON.stringify(guardados).includes(String(enElPanteon.lat).slice(0, 7)), 'admin-encendido', 'las coordenadas de la foto no se guardan')

  // Sin ubicación, no da nada (como siempre).
  limpiar()
  const f2 = (await galeria('admin', { ubicacion: null })).cuerpo
  debe(f2.valida === true && f2.cuenta === false && f2.motivo === 'sin_ubicacion' && (f2.nuevos ?? []).length === 0 && guardados.length === 0, 'admin-encendido', `una foto de otra fecha SIN ubicación no da nada (sale «${f2.motivo}», 0 logros, 0 hechos)`)
  // Lejos del sitio: tampoco (la ubicación manda siempre).
  const f3 = (await galeria('admin', { ubicacion: { lat: 40.4, lng: -3.7 } })).cuerpo
  debe(f3.cuenta === false && guardados.length === 0, 'admin-encendido', 'una foto de otra fecha en otro sitio (Madrid) no da nada de Roma')
  // Una foto SIN fecha (sin datos de cuándo se hizo) pero con ubicación: con el modo vale (no se mira la fecha).
  const f4 = (await galeria('admin', { tomada_en: null })).cuerpo
  debe(f4.valida === true && f4.cuenta === true && guardados.length > 0 && guardados[0].motivo === 'modo_pruebas', 'admin-encendido', 'una foto sin fecha, con ubicación: con el modo encendido vale (a la ubicación sí se la mira siempre)')
  // Pero una captura de pantalla (no es de una cámara) sigue sin valer: eso no es la fecha.
  limpiar()
  const f5 = (await galeria('admin', { con_camara: false })).cuerpo
  debe(f5.valida === false && f5.motivo === 'no_camara' && guardados.length === 0, 'admin-encendido', 'una captura de pantalla (no es de una cámara) sigue sin valer: el modo solo quita la fecha')

  // Reclamar pasados los 30 días.
  limpiar()
  ahoraReloj = '2027-03-01T10:00:00Z'
  const tarde = (await galeria('admin', { tomada_en: '2026-11-09T10:00:00Z' })).cuerpo
  debe(tarde.valida === true && tarde.cuenta === true && guardados.length > 0 && guardados[0].motivo === 'modo_pruebas', 'reclamar', 'reclamar con tus fotos DESPUÉS de los 30 días: con el modo encendido vale')
  const tardeNormal = (await galeria('normal', { tomada_en: '2026-11-09T10:00:00Z' })).cuerpo
  debe(tardeNormal.valida === false && tardeNormal.motivo === 'fuera_de_plazo', 'reclamar', 'el viajero normal, en el mismo caso: «fuera_de_plazo»')
  // La foto de la cámara de la app hecha «desde casa» (después del viaje).
  limpiar()
  const desdeCasa = (await silencio(() => llamar('POST /api/logros/foto', 'admin', { body: { trip_id: 'v1', libre: true, origen: 'app', tomada_en: ahoraReloj, ubicacion: enElPanteon } }))).cuerpo
  debe(desdeCasa.valida === true && desdeCasa.cuenta === true && guardados.length > 0, 'reclamar', 'la cámara de la app después del viaje (sin las fechas del viaje) con ubicación: con el modo encendido vale')
  ahoraReloj = '2026-11-20T10:00:00Z'

  // Un Visto fuera de las fechas del viaje (HOY con la fecha simulada): vale con el modo; la ubicación se mira.
  limpiar()
  const nombrePanteon = nombreDeSitio(catalogos, 'roma', PANTEON)
  const v1 = (await silencio(() => llamar('POST /api/logros/visto', 'admin', { body: { trip_id: 'v1', nombre: nombrePanteon, instante: '2026-11-20T09:00:00Z', ubicacion: enElPanteon } }))).cuerpo
  debe(v1.cuenta === true && guardados.length === 1 && guardados[0].motivo === 'modo_pruebas' && guardados[0].ubic === 'cerca', 'visto', 'un Visto fuera de las fechas (con la fecha simulada) vale con el modo, y queda marcado `modo_pruebas`')
  limpiar()
  const v2 = (await silencio(() => llamar('POST /api/logros/visto', 'admin', { body: { trip_id: 'v1', nombre: nombrePanteon, instante: '2026-11-20T09:00:00Z', ubicacion: { lat: 40.4, lng: -3.7 } } }))).cuerpo
  debe(v2.cuenta === false && v2.motivo === 'lejos' && guardados.length === 0, 'visto', 'un Visto lejos del sitio no cuenta, con el modo o sin él (la ubicación manda)')

  // El plazo del resumen del viaje.
  limpiar()
  await galeria('admin')
  ahoraReloj = '2027-03-01T10:00:00Z'
  const resAdmin = (await llamar('GET /api/logros/resumen', 'admin', { query: { trip_id: 'v1' } })).cuerpo
  const resNormal = (await llamar('GET /api/logros/resumen', 'normal', { query: { trip_id: 'v1' } })).cuerpo
  debe(resAdmin.ok && resNormal.ok && resNormal.pendiente.plazo_pasado === true && resAdmin.pendiente.plazo_pasado === false, 'plazo-resumen', `en el resumen del viaje, pasados los 30 días: el viajero normal tiene el plazo pasado y el administrador con el modo, no (normal ${resNormal.pendiente?.plazo_pasado}, admin ${resAdmin.pendiente?.plazo_pasado})`)
  ahoraReloj = '2026-11-20T10:00:00Z'

  // El motor: lo marcado `modo_pruebas` no se descarta por la fecha; lo demás sí.
  const hecho = { id: 'x', tipo: 'foto', trip_id: 'v1', destino: 'roma', sitio: PANTEON, instante: otraFecha, recibido_en: '2027-03-01T10:00:00Z', ubic: 'cerca', valido: true, inicio: '2026-11-08', fin: '2026-11-13' }
  const viajes = { v1: { destino: 'roma', inicio: '2026-11-08', fin: '2026-11-13' } }
  debe(hechosQueCuentan([hecho], viajes, datos).length === 0, 'motor', 'un hecho normal fuera de las fechas y del plazo NO cuenta')
  debe(hechosQueCuentan([{ ...hecho, motivo: 'modo_pruebas' }], viajes, datos).length === 1, 'motor', 'el mismo hecho marcado `modo_pruebas` SÍ cuenta')
  debe(hechosQueCuentan([{ ...hecho, motivo: 'modo_pruebas', ubic: 'lejos' }], viajes, datos).length === 0 && hechosQueCuentan([{ ...hecho, motivo: 'modo_pruebas', valido: false }], viajes, datos).length === 0 && hechosQueCuentan([{ ...hecho, motivo: 'modo_pruebas', deshecho_en: '2026-11-21T00:00:00Z' }], viajes, datos).length === 0, 'motor', 'marcado `modo_pruebas`, un hecho «lejos», no válido o deshecho sigue sin contar (solo se quita la fecha)')
  // Las funciones puras, sin la marca: iguales que siempre.
  const ajustes = datos.ajustes
  const destino = datos.destinos.roma
  const viaje = { inicio: '2026-11-08', fin: '2026-11-13' }
  const base = { origen: 'galeria', tomadaEn: otraFecha, conCamara: true, ubicacion: enElPanteon, sitio: { coords: lugar, radio_m: 800 }, viaje, destino, nombreSitio: 'Panteón', recibidoEn: '2026-11-20T10:00:00Z', ajustes }
  debe(evaluarFoto(base).valida === false && evaluarFoto({ ...base, modoPruebas: false }).valida === false && evaluarFoto({ ...base, modoPruebas: true }).valida === true && evaluarFoto({ ...base, modoPruebas: true }).exento === true, 'puras', 'evaluarFoto: sin el modo, igual que siempre; con él, vale y dice que fue por el modo')
  debe(evaluarFoto({ ...base, modoPruebas: true, ubicacion: { lat: 40.4, lng: -3.7 } }).valida === false, 'puras', 'evaluarFoto con el modo: lejos del sitio no vale')
  debe(evaluarVisto({ instante: '2026-11-20T09:00:00Z', recibidoEn: '2026-11-20T09:00:00Z', ubicacion: enElPanteon, sitio: { coords: lugar, radio_m: 150 }, viaje, destino, nombreSitio: 'Panteón', ajustes }).cuenta === false, 'puras', 'evaluarVisto sin el modo: fuera de fechas, no cuenta')

  // APAGAR el modo deja todo como antes.
  const off = await encender('admin', false)
  debe(off.estado === 200 && off.cuerpo.activo === false && (await ve('admin')).modo_pruebas === false, 'apagar', 'el administrador lo apaga: la ruta contesta y vuelve a salir APAGADO')
  limpiar()
  const f6 = (await galeria('admin')).cuerpo
  debe(f6.valida === false && f6.motivo === 'otra_fecha' && guardados.length === 0, 'apagar', 'apagado otra vez: la foto de otra fecha vuelve a no valer')
  ahoraReloj = '2027-03-01T10:00:00Z'
  const f7 = (await galeria('admin', { tomada_en: '2026-11-09T10:00:00Z' })).cuerpo
  const resApagado = (await llamar('GET /api/logros/resumen', 'admin', { query: { trip_id: 'v1' } })).cuerpo
  debe(f7.valida === false && f7.motivo === 'fuera_de_plazo' && resApagado.pendiente.plazo_pasado === true, 'apagar', 'apagado otra vez: pasados los 30 días, vuelve a no poder reclamar y el plazo del resumen vuelve a estar pasado')
  ahoraReloj = '2026-11-20T10:00:00Z'
}

/* ═══ 3. El código ═══ */
function parteCodigo() {
  console.log('3. El código')
  const rutas = sinComentarios(leer('server/logros/rutas.js'))
  const store = sinComentarios(leer('src/store/useModoPruebas.ts'))
  debe(/app_metadata/.test(rutas) && !/user_metadata[^\n]*modo_pruebas|modo_pruebas[^\n]*user_metadata/.test(rutas), 'codigo', 'el modo se guarda en `app_metadata` y no se lee de `user_metadata`')
  // (V101) Pasan por `loDelMovil`, que pisa lo que diga el cuerpo con lo que dice la cuenta.
  debe(/const modo_pruebas = modoPruebasDe\(usuario, env\)/.test(rutas) && /\.\.\.\(cuerpo \?\? \{\}\), modo_pruebas,/.test(rutas) && /loDelMovil\(req\.body, u, env\)/.test(rutas) && !/req\.body\??\.modo_pruebas|cuerpo\??\.modo_pruebas/.test(rutas), 'codigo', 'las rutas de visto y foto PISAN `modo_pruebas` con lo que dice la cuenta: nunca se lee del cuerpo de la petición')
  debe(/'\/api\/admin\/modo-pruebas', conAdmin\(/.test(rutas), 'codigo', 'encender el modo pasa por `conAdmin` (403 a quien no es administrador)')
  debe(!/dev_simulated|fetch\(|llamar\(/.test(store) && /useModoPruebas = create/.test(store), 'codigo', 'el almacén del móvil solo recuerda lo que dijo el servidor')
  debe(!fs.readdirSync('supabase/migrations').some((f) => /modo_pruebas|modo-pruebas/i.test(f)), 'sin-migracion', 'sin migración de Supabase')
  const todo = ['server/logros/rutas.js', 'server/logros/fotos.js', 'server/logros/servicio.js', 'server/logros/vistas.js', 'server/logros/motor.js', 'src/store/useModoPruebas.ts', 'src/components/pase/SinPasePrueba.tsx', 'src/components/panel/InterruptorModoPruebas.tsx'].map(leer).join(LF)
  const claves = new RegExp(['e' + 'yJ[A-Za-z0-9_-]{20,}', 's' + 'k-[A-Za-z0-9]{20,}', 'service' + '_role'].join('|'))
  debe(!claves.test(todo), 'sin-claves', 'ninguna clave escrita')
  const panel = leer('src/components/panel/PanelJutrip.tsx')
  debe(/<InterruptorModoPruebas \/>/.test(panel), 'panel', 'el interruptor está en el panel de administrador (la sección de arriba, visible en todas)')
  const pastilla = leer('src/components/pase/SinPasePrueba.tsx')
  debe(/Modo pruebas/.test(pastilla) && /data-modo-pruebas/.test(pastilla) && /\/api\/pase\/sin-pase/.test(pastilla), 'pastilla', 'la pastilla «Modo pruebas» sale de la misma petición de siempre (sin una nueva)')
  const calendario = sinComentarios(leer('src/components/trazo/TrazoCalendar.tsx'))
  debe(/useModoPruebas\(\(s\) => s\.activo\)/.test(calendario) && /diaPasadoSinElegir\(ts, today\.getTime\(\), pruebas\)/.test(calendario) && /const atMin = !pruebas/.test(calendario), 'calendario', 'el calendario (el mismo del formulario y de «cambiar fechas») mira el modo')
  const dev = sinComentarios(leer('src/components/dev/PanelDePruebas.tsx'))
  debe(/if \(!entorno && !modo\) return null/.test(dev) && /\{completo && \(/.test(dev), 'panel-pruebas', 'en producción, el panel de pruebas solo sale con el modo encendido, y solo con «Momento del viaje» (la versión y la lluvia siguen siendo solo de desarrollo)')
  debe(/leido/.test(pastilla) && /esEntornoDePrueba\(\)/.test(pastilla), 'fecha-simulada', 'con el modo apagado, la fecha simulada de otra sesión se quita (solo después de que el servidor conteste, para no quitarla al abrir la app)')
  debe(/Consultas a Supabase/.test(leer('src/components/panel/InterruptorModoPruebas.tsx')) && /Una sola petición al abrir la app/.test(pastilla), 'consultas', 'las dos piezas dicen cada cuánto preguntan y cuánto baja (V36)')
  const reclamar = leer('src/lib/reclamar.ts')
  debe(/modoPruebasActivo\(\)/.test(reclamar), 'reclamar', 'reclamar con las fotos mira el modo (sin último día)')
}

/* ═══ 4. El navegador ═══ */
async function parteNavegador() {
  console.log('4. El navegador (un Chrome, 390×844, demo de logros: no toca Supabase)')
  const { abrirApp } = await import('./_enLaApp.mjs')
  const app = await abrirApp(APP, { ancho: 390, alto: 844, ruta: '/admin?cuentas=on&logros=on&logrosDemo=1&version=pago&apertura=0', sinEsperarRuta: true })
  try {
    const { navegador } = await import('./_navegadorV92b.mjs')
    await navegador(app, debe, { capturas: process.env.CAPTURAS === '1', produccion: process.env.PRODUCCION === '1' })
  } finally {
    await app.cerrar()
  }
}

/* ═══ Final ═══ */
try {
  if (quiero('pura')) await partePura()
  if (quiero('servidor')) await parteServidor()
  if (quiero('codigo')) parteCodigo()
  if (quiero('navegador')) await parteNavegador()
} catch (e) {
  console.error('ERROR en la prueba:', e)
  fallos.push({ regla: 'error', texto: String(e?.stack ?? e).slice(0, 400) })
}
console.log(`\n${comprobaciones} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`  ✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
