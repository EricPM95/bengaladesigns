/**
 * LAS RUTAS DE LOS LOGROS (Tanda 8A). Solo se montan con el interruptor encendido (`LOGROS_ACTIVOS=true` Y las cuentas encendidas): apagado, no existen y la app es la de hoy.
 * Todas piden la cabecera Authorization: Bearer <token de la cuenta>. Lo decide el servidor, nunca el móvil.
 *
 *   POST /api/logros/visto        { trip_id, sitio?, stop_id?, instante, ubicacion? }                       → { ok, cuenta, ubic, aviso, nuevos[] }
 *   POST /api/logros/foto         { trip_id, sitio, origen:'app'|'galeria', tomada_en, con_camara, ubicacion?, foto_id? } → { ok, valida, mensaje?, nuevos[] }
 *   POST /api/logros/viaje-acabado { trip_id, cerrado? }                                                      → { ok, nuevos[], exp } («La vuelta al mundo» se gana al acabar el viaje)
 *   POST /api/logros/dorado       { trip_id, id, ubicacion:{lat,lng,precision}, modo:'auto'|'boton', instante }  → { ok, cuenta, nuevos[], exp } (V95a: encontrar un Dorado)
 *   POST /api/logros/deshacer     { trip_id, sitio?, stop_id? }                                             → { ok, quitados[] } (no si ya hay foto)
 *   GET  /api/logros/estado?trip_id        sellos, colecciones (en orden), secretos («3 de 12»), lo pendiente y el puntito
 *   GET  /api/logros/ficha?trip_id&sitio   las colecciones de un sitio (la pestaña de la ficha)
 *   GET  /api/logros/lo-de-ayer?trip_id    las paradas de días anteriores que aún no tienen su pedazo o su emblema, y los días que quedan
 *   GET  /api/logros/resumen?trip_id[&dia] el resumen del día o del viaje
 *   GET  /api/logros/viajero               los logros de viajero que se ven hoy (solo los de la Versión 1)
 *   GET  /api/logros/exp                   la EXP de esta cuenta: total, nivel, rango, EXP dentro del nivel y la que falta (8C1; nunca baja)
 *   GET  /api/logros/pasaporte             «Tus países» y «Por descubrir», con los números
 *   GET  /api/logros/sorteo                el billete y la página del sorteo de esta cuenta: edición, estado (sin_nivel · falta_viaje · dentro), lo que le falta y sus dos condiciones (10P)
 *   GET  /api/logros/vitrina · PUT /api/logros/vitrina { balda, clave, quitar? } o { titulo }
 *   PUT  /api/logros/previos      { paises:[], dias }   los países de antes: solo pintan el globo y los números, no dan logros
 *   POST /api/logros/animacion-vista { claves:[{destino,logro,escalon}] }  (el puntito del botón)
 *   POST /api/logros/recalcular   vuelve a calcular todo desde los hechos y pone lo que falte
 *   POST /api/logros/avisos/preparar · POST /api/logros/push/suscribir { endpoint, keys }
 *   GET  /api/pase/estado?trip_id           si HOY se puede usar, el pase y la prueba (una por cuenta, para siempre); si no, la tarjeta del pase
 *   POST /api/pase/prueba/usar   { trip_id }          usar HOY de verdad sin [Visto] («Cómo llegar»): gasta la prueba o hace la pregunta de las 12:00
 *   POST /api/pase/prueba/responder { trip_id, respuesta: 'hoy'|'manana' }   la respuesta a «Te queda medio día…»
 *   GET  /api/pase/precios · POST /api/pase/precio { plan, personas }   los precios (data/pase/precios.json); paga todo el que compra
 *   GET  /api/pase/sin-pase           si «Verme como viajero sin pase» está encendido (solo el administrador lo ve encendido) y, (V92b) en `modo_pruebas`, si lo está el «Modo viajes de prueba»
 *   POST /api/admin/modo-pruebas  { activo }   (V92b) enciende o apaga el «Modo viajes de prueba» de la cuenta de administrador (en `app_metadata`, sin migración)
 *   GET  /api/admin/empezar-de-cero/puede   si esta cuenta ve el botón [Empezar de cero] (solo el administrador; lo decide el servidor)
 *   POST /api/admin/empezar-de-cero  { confirmar:true }   deja la cuenta de administrador como recién creada (Tanda 10J; solo su cuenta)
 *   /api/admin/logros/*           solo para la cuenta de administrador (LOGROS_ADMIN_EMAILS en el servidor)
 */

import { quienEs, archivosDe } from '../cuentas.js'
import { cargarCatalogo, validarDatos } from './datos.js'
import { simular } from './servicio.js'
import { EXCLUSIVOS, IDS_DE_EXCLUSIVOS, MAXIMO_POR_EXCLUSIVO, armarPanelDeExclusivos, estaApagado, idsParaNombrar } from './exclusivos.js'
import { edicionVigente } from './exp.js'
import { logrosYVisibilidad, llevarAVitrina } from './vistas.js'
import { enviarAvisosPendientes, pushActivo } from './avisos.js'
import { registrarPantallas } from './pantallas/index.js'
import { reiniciarMisPruebas, empezarDeCero } from './reiniciar.js'
import { sorteoVisible } from './sorteoVisible.js'

export function logrosActivos(env = process.env) {
  const on = (v) => String(v ?? '').toLowerCase() === 'true'
  return on(env.LOGROS_ACTIVOS) && (on(env.CUENTAS_ACTIVAS) || on(env.VITE_CUENTAS_ACTIVAS))
}

const tokenDe = (req) => {
  const cabecera = String(req.get?.('authorization') ?? req.headers?.authorization ?? '')
  return cabecera.startsWith('Bearer ') ? cabecera.slice(7).trim() || null : null
}

/** La cuenta de administrador: por una variable del servidor, nunca un email escrito en el código. */
export function esAdmin(usuario, env = process.env) {
  const lista = String(env.LOGROS_ADMIN_EMAILS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)
  const ids = String(env.LOGROS_ADMIN_IDS ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  return Boolean(usuario) && usuario.is_anonymous !== true && (lista.includes(String(usuario.email ?? '').toLowerCase()) || ids.includes(usuario.id))
}

/**
 * (V92b) EL «MODO VIAJES DE PRUEBA» del administrador: solo es verdad si la cuenta es de administrador (variables del servidor) Y lo encendió ella misma en el panel. Se guarda en `app_metadata.modo_pruebas` de
 * Supabase Auth (sin migración): `app_metadata` solo lo escribe el servidor con su clave de servicio; el móvil no puede tocarlo (`user_metadata` sí, y por eso ese no se lee). Una cuenta que no es de administrador
 * nunca lo tiene encendido, aunque ese campo exista; y el cuerpo de una petición nunca lo decide: la ruta lo pone ella.
 */
export const modoPruebasDe = (usuario, env = process.env) => esAdmin(usuario, env) && usuario?.app_metadata?.modo_pruebas === true

/**
 * (V101) UNA UBICACIÓN SIMULADA (el móvil la declara con `ubicacion_simulada`) SOLO se admite de un administrador con el «Modo viajes de prueba» encendido: lo decide aquí el servidor, con la cuenta de la
 * sesión. Devuelve lo que se le pasa al servicio (con `modo_pruebas` y `ubicacion_simulada` puestos por el servidor, nunca por el móvil) o null si se rechaza.
 * (Lo que el servidor no puede saber es si un móvil miente con unas coordenadas que no declara como simuladas: eso es así con cualquier GPS, desde antes.)
 */
export function loDelMovil(cuerpo, usuario, env = process.env) {
  const simulada = Boolean(cuerpo?.ubicacion_simulada) || Boolean(cuerpo?.ubicacion?.simulada)
  const modo_pruebas = modoPruebasDe(usuario, env)
  if (simulada && !modo_pruebas) return null
  return { ...(cuerpo ?? {}), modo_pruebas, ubicacion_simulada: simulada }
}
// 200 a propósito: así el móvil no lo guarda en la cola para volver a mandarlo.
const SIMULADA_NO_ADMITIDA = { ok: false, cuenta: false, valida: false, motivo: 'ubicacion_simulada', mensaje: null, nuevos: [], cerca: [] }

export function registrarRutasLogros(app, { admin, servicio, repo, env = process.env, ahora = () => new Date() }) {
  if (!logrosActivos(env)) return false
  const { datos, catalogos } = servicio

  const conUsuario = (manejador) => async (req, res) => {
    if (!admin) return res.status(503).json({ ok: false, error: 'Los logros todavía no están preparados en el servidor (falta la clave de servicio de Supabase).' })
    try {
      const usuario = await quienEs(admin, tokenDe(req))
      if (!usuario) return res.status(401).json({ ok: false, error: 'Tu sesión no es válida. Entra otra vez.' })
      if (usuario.is_anonymous === true) return res.status(403).json({ ok: false, error: 'Los logros se guardan en tu cuenta: primero crea tu cuenta.' })
      return await manejador(req, res, usuario)
    } catch (error) {
      console.error('[logros]', error)
      return res.status(500).json({ ok: false, error: 'No se ha podido hacer. Vuelve a probar.' })
    }
  }
  const conAdmin = (manejador) =>
    conUsuario(async (req, res, usuario) => {
      if (!esAdmin(usuario, env)) return res.status(403).json({ ok: false, error: 'Solo para el administrador.' })
      return manejador(req, res, usuario)
    })

  // (8C2) Lo que piden las pantallas de la 8C2 (server/logros/pantallas/): cada archivo suyo registra sus rutas.
  registrarPantallas(app, { conUsuario, servicio, repo, datos, catalogos, ahora })

  app.get('/api/logros/interruptor', (_req, res) => res.json({ activos: true }))
  // La clave PÚBLICA de los avisos al móvil (la pública es pública por diseño: la necesita el móvil para suscribirse). La privada no sale nunca del servidor.
  app.get('/api/logros/push/clave', (_req, res) => res.json({ ok: pushActivo(env) && Boolean(env.VAPID_PUBLIC_KEY), clave: pushActivo(env) ? (env.VAPID_PUBLIC_KEY ?? null) : null }))

  // (V92b) `modo_pruebas` NUNCA viene del móvil: se pisa con lo que dice la cuenta (administrador con el modo encendido); para cualquier otra, siempre false.
  const conUbicacion = (manejar) => conUsuario(async (req, res, u) => {
    const p = loDelMovil(req.body, u, env)
    return res.json(p ? await manejar(u, p) : SIMULADA_NO_ADMITIDA)
  })
  app.post('/api/logros/visto', conUbicacion((u, p) => servicio.visto(u.id, p)))
  app.post('/api/logros/foto', conUbicacion((u, p) => servicio.foto(u.id, p)))
  // (HOY1) Lo que hay cerca del viajero: el juego (C16/C17), «Estás en…» (H8) y «Estás junto a…» (H8b). Solo se LEE; la ubicación no se guarda.
  // (V95a) Encontrar un Dorado (la ubicación no se guarda: solo la decisión).
  app.post('/api/logros/dorado', conUbicacion((u, p) => servicio.dorado(u.id, p)))
  app.post('/api/logros/cerca', conUbicacion((u, p) => servicio.cerca(u.id, p)))
  // (V86b) El viaje ha acabado: se cuentan sus km para «La vuelta al mundo». Se pide UNA vez por viaje (el móvil lo apunta); lee lo mismo que un Visto (una carga de logros).
  app.post('/api/logros/viaje-acabado', conUsuario(async (req, res, u) => res.json(await servicio.viajeAcabado(u.id, { trip_id: String(req.body?.trip_id ?? ''), cerrado: req.body?.cerrado === true }))))
  // (V117c) El sello del pasaporte (una vez por destino) y lo guardado sin pase (al comprarlo en 30 días).
  app.get('/api/logros/sello', conUsuario(async (req, res, u) => res.json(await servicio.selloDe(u.id, String(req.query.trip_id ?? '')))))
  app.post('/api/logros/sello', conUsuario(async (req, res, u) => res.json(await servicio.estamparSello(u.id, String(req.body?.trip_id ?? '')))))
  app.post('/api/logros/soltar-guardados', conUsuario(async (_req, res, u) => res.json(await servicio.soltarGuardados(u.id))))
  app.post('/api/logros/deshacer', conUsuario(async (req, res, u) => res.json(await servicio.deshacer(u.id, req.body ?? {}))))
  // (V91 §6) «Tu primer día»: lo que se puede ganar en el viaje. Se pide UNA vez por viaje, justo antes de enseñar la pantalla (una carga de logros, ~1 KB).
  app.get('/api/logros/primer-dia', conUsuario(async (req, res, u) => res.json(await servicio.primerDia(u.id, String(req.query.trip_id ?? '')))))
  // (V91 §7) Pantallas de un destino que llega (ND1/ND2, EX13b/EX13c): el móvil lo pide como mucho UNA vez al día (una carga de logros, ~1-2 KB), las apunta al enseñarlas y, en EX13c, avisa de las fotos subidas.
  app.get('/api/logros/destinos-nuevos', conUsuario(async (_req, res, u) => res.json(await servicio.destinosNuevos(u.id))))
  app.post('/api/logros/destinos-nuevos/visto', conUsuario(async (req, res, u) => res.json(await servicio.destinoVisto(u.id, String(req.body?.destino ?? '')))))
  app.post('/api/logros/destinos-nuevos/fotos', conUsuario(async (req, res, u) => res.json(await servicio.fotosDeExcursionSubidas(u.id, String(req.body?.destino ?? '')))))
  app.get('/api/logros/estado', conUsuario(async (req, res, u) => res.json(await servicio.estado(u.id, String(req.query.trip_id ?? ''), { modo_pruebas: modoPruebasDe(u, env) }))))
  // (V95b) El mapa de logros. CADA CUÁNTO: una vez cada vez que se abre el mapa (lo abre la persona; nunca solo). CUÁNTO BAJA: ~8-12 KB; en la base, la misma carga que «Tus logros en…».
  app.get('/api/logros/mapa', conUsuario(async (req, res, u) => res.json(await servicio.mapa(u.id, { destino: String(req.query.destino ?? ''), trip_id: String(req.query.trip_id ?? ''), en_coche: req.query.en_coche === '1' }))))
  app.get('/api/logros/ficha', conUsuario(async (req, res, u) => res.json(await servicio.ficha(u.id, String(req.query.trip_id ?? ''), String(req.query.sitio ?? '')))))
  // (V5) Los sitios con logro del destino del viaje, para elegir de qué sitio es una foto de la galería sin ubicación.
  app.get('/api/logros/sitios', conUsuario(async (req, res, u) => res.json(await servicio.sitiosParaReclamar(u.id, String(req.query.trip_id ?? '')))))
  // (V7) «Yo también estaba»: lo que un compañero del viaje ganó y yo no (solo con el viaje acabado), y ganarlo.
  // (V16) Une los hechos con foto a sus fotos (la app lo pide al abrir y al subir una foto; también se hace solo al pedir las fotos de una colección).
  app.post('/api/logros/unir-fotos', conUsuario(async (_req, res, u) => res.json(await servicio.unirFotos(u.id))))
  // (V15b) `?pasos=1` añade los pasos que da el servidor (para el panel de diagnóstico). (V16) SOLO para administradores: para cualquier otra cuenta, el parámetro no existe.
  app.get('/api/logros/companero', conUsuario(async (req, res, u) => {
    const traza = req.query.pasos && esAdmin(u, env) ? [] : null
    try {
      const r = await servicio.companeroPendientes(u.id, String(req.query.trip_id ?? ''), null, traza)
      res.json(traza ? { ...r, pasos: traza, servidor: { commit: env.VERCEL_GIT_COMMIT_SHA ?? null, ahora: new Date().toISOString() } } : r)
    } catch (e) {
      // Con `pasos=1` (el diagnóstico) se enseña el error de verdad; sin él, el mensaje de siempre.
      if (!traza) throw e
      traza.push(`ERROR: ${String(e?.message ?? e)}`)
      res.json({ ok: false, error_interno: String(e?.message ?? e), pasos: traza, servidor: { commit: env.VERCEL_GIT_COMMIT_SHA ?? null, ahora: new Date().toISOString() } })
    }
  }))
  // (V15b) Qué versión del servidor está contestando (el commit que Vercel ha desplegado). Pública: no dice nada de nadie.
  // (V16) Solo administradores (para cualquier otra cuenta, como si no existiera).
  app.get('/api/logros/version', conAdmin(async (_req, res) => res.json({ ok: true, commit: env.VERCEL_GIT_COMMIT_SHA ?? null, entorno: env.VERCEL ? 'vercel' : 'local', ahora: new Date().toISOString() })))
  app.post('/api/logros/yo-tambien', conUsuario(async (req, res, u) => res.json(await servicio.yoTambien(u.id, req.body ?? {}))))
  app.get('/api/logros/lo-de-ayer', conUsuario(async (req, res, u) => res.json(await servicio.loDeAyer(u.id, String(req.query.trip_id ?? ''), { modo_pruebas: modoPruebasDe(u, env) }))))
  app.get('/api/logros/resumen', conUsuario(async (req, res, u) => res.json(await servicio.resumenDe(u.id, String(req.query.trip_id ?? ''), { dia: req.query.dia ? String(req.query.dia) : null, modo_pruebas: modoPruebasDe(u, env) }))))
  app.get('/api/logros/coleccion-crece', conUsuario(async (req, res, u) => res.json(await servicio.coleccionCrece(u.id, String(req.query.trip_id ?? '')))))
  app.get('/api/logros/viajero', conUsuario(async (_req, res, u) => res.json(await servicio.logrosDeViajero(u.id))))
  app.get('/api/logros/exp', conUsuario(async (_req, res, u) => res.json(await servicio.expDe(u.id))))
  app.get('/api/logros/sorteo', conUsuario(async (_req, res, u) => (sorteoVisible() ? res.json(await servicio.sorteoDeCuenta(u.id)) : res.status(404).json({ ok: false, oculto: true }))))
  app.get('/api/logros/pasaporte', conUsuario(async (_req, res, u) => res.json(await servicio.pasaporteDe(u.id))))
  app.get('/api/logros/vitrina', conUsuario(async (_req, res, u) => res.json(await servicio.vitrinaDe(u.id))))

  app.put('/api/logros/vitrina', conUsuario(async (req, res, u) => {
    const perfil = await repo.perfilDe(u.id)
    let guardada = perfil.vitrina
    const { balda, clave: claveNueva, quitar, titulo } = req.body ?? {}
    if (titulo !== undefined) guardada = { ...guardada, titulo: titulo || null }
    if (balda && claveNueva) {
      const r = llevarAVitrina(guardada, String(balda), String(claveNueva), quitar ?? null)
      if (!r.ok) return res.json({ ok: false, motivo: r.motivo, elegir_entre: r.elegir_entre })
      guardada = r.guardada
    }
    await repo.guardarPerfil(u.id, { vitrina: guardada })
    return res.json({ ok: true, ...(await servicio.vitrinaDe(u.id)) })
  }))

  app.put('/api/logros/previos', conUsuario(async (req, res, u) => {
    const paises = Array.isArray(req.body?.paises) ? req.body.paises.map(String).slice(0, 300) : []
    const dias = Number.isFinite(Number(req.body?.dias)) ? Math.max(0, Math.min(36500, Math.round(Number(req.body.dias)))) : 0
    // Se guardan aparte de lo ganado con la app: no dan ningún logro, ni sello, ni colección.
    await repo.guardarPerfil(u.id, { previos: { paises, dias } })
    return res.json({ ok: true })
  }))

  app.post('/api/logros/animacion-vista', conUsuario(async (req, res, u) => {
    const claves = Array.isArray(req.body?.claves) ? req.body.claves.filter((c) => c?.logro) : []
    await repo.marcarAnimacion(u.id, claves, req.body?.vista !== false)
    return res.json({ ok: true })
  }))

  app.post('/api/logros/recalcular', conUsuario(async (_req, res, u) => res.json({ ok: true, ...(await servicio.recalcular(u.id)) })))
  app.post('/api/logros/avisos/preparar', conUsuario(async (_req, res, u) => res.json({ ok: true, puestos: (await servicio.prepararAvisos(u.id)).length })))
  app.post('/api/logros/push/suscribir', conUsuario(async (req, res, u) => {
    if (!pushActivo(env)) return res.json({ ok: false, motivo: 'apagado' })
    const { endpoint, keys } = req.body ?? {}
    if (!endpoint || !keys) return res.status(400).json({ ok: false, error: 'Faltan datos.' })
    await repo.guardarSuscripcion(u.id, String(endpoint), keys)
    return res.json({ ok: true })
  }))

  /* ── El pase y la prueba de HOY ── */
  app.get('/api/pase/estado', conUsuario(async (req, res, u) => res.json(await servicio.estadoDelPase(u.id, req.query.trip_id ? String(req.query.trip_id) : null))))
  // (V130d) ¿Alguien del viaje tiene el pase? (server/logros/servicio.js › paseDelViaje)
  app.get('/api/pase/del-viaje', conUsuario(async (req, res, u) => res.json(await servicio.paseDelViaje(u.id, String(req.query.trip_id ?? '')))))
  // «Verme como viajero sin pase» (Tanda 10B): el móvil solo LEE si está encendido (y solo para el administrador); quien lo enciende es la ruta de administrador, y solo su propia cuenta.
  app.get('/api/pase/sin-pase', conUsuario(async (_req, res, u) => {
    const eraAdmin = esAdmin(u, env)
    // (V92b) La misma respuesta dice si el «Modo viajes de prueba» está encendido (solo el administrador lo ve encendido): así el móvil no hace otra petición. ~100 bytes, una vez al abrir la app con cuenta.
    res.json({ ok: true, es_admin: eraAdmin, activo: eraAdmin && repo.sinPaseDe ? await repo.sinPaseDe(u.id) : false, modo_pruebas: modoPruebasDe(u, env) })
  }))
  // (V92b) Encender o apagar el «Modo viajes de prueba»: el `uid` sale de la sesión y solo con la cuenta de administrador (conAdmin: cualquier otra, 403). Se guarda en `app_metadata` (sin migración).
  app.post('/api/admin/modo-pruebas', conAdmin(async (req, res, usuario) => {
    if (typeof req.body?.activo !== 'boolean') return res.status(400).json({ ok: false, error: 'Falta decir si se enciende o se apaga.' })
    const { error } = await admin.auth.admin.updateUserById(usuario.id, { app_metadata: { ...(usuario.app_metadata ?? {}), modo_pruebas: req.body.activo } })
    if (error) return res.status(500).json({ ok: false, error: 'No se ha podido guardar. Todo queda como estaba.' })
    return res.json({ ok: true, activo: req.body.activo })
  }))
  app.post('/api/pase/prueba/usar', conUsuario(async (req, res, u) => res.json(await servicio.usarHoy(u.id, req.body ?? {}))))
  app.post('/api/pase/prueba/responder', conUsuario(async (req, res, u) => res.json(await servicio.responderPrueba(u.id, req.body ?? {}))))
  app.get('/api/pase/precios', (_req, res) => res.json({ ok: true, ...datos.pase.precios }))
  app.post('/api/pase/precio', (req, res) => res.json(servicio.precioDe(String(req.body?.plan ?? ''), req.body?.personas ?? null)))

  /* ── El panel de Eric ── */
  app.get('/api/admin/logros/datos', conAdmin(async (_req, res) => {
    const catalogosTodos = Object.fromEntries(Object.keys(datos.destinos).map((k) => [k, cargarCatalogo(k)]))
    const personas = await repo.contarLogros()
    res.json({
      ok: true,
      destinos: datos.destinos,
      avisos: validarDatos(datos, catalogosTodos),
      viajero: logrosYVisibilidad(datos, ahora()),
      viajero_apagados: datos.viajero.logros_apagados ?? [],
      ajustes: datos.ajustes,
      personas,
      interruptores: { logros: true, push: pushActivo(env), cobro: String(env.PASES_COBRO_ACTIVO ?? '') === 'true' },
    })
  }))
  app.post('/api/admin/logros/simular', conAdmin(async (req, res) => {
    const b = req.body ?? {}
    const destino = String(b.destino ?? 'roma')
    if (!datos.destinos[destino]) return res.status(400).json({ ok: false, error: 'Ese destino no tiene logros.' })
    res.json({ ok: true, pasos: simular({ datos, catalogos, destino, inicio: b.inicio, fin: b.fin, pasos: Array.isArray(b.pasos) ? b.pasos.slice(0, 200) : [], con_quien: b.con_quien ?? null, salida: b.salida ?? null, alta_cuenta: b.alta_cuenta ?? null }) })
  }))
  // (V96) Edición Cero por correo (el botón vive en Panel › Logros y sonidos › Exclusivos). Con «Se puede ganar» apagado no se da; el número es el siguiente (se cuenta por el orden en que se dio). Máximo: el límite de Edición Cero (50).
  app.post('/api/admin/logros/probador', conAdmin(async (req, res) => {
    const objetivo = req.body?.user_id ? { id: String(req.body.user_id) } : await repo.usuarioPorEmail(String(req.body?.email ?? ''))
    if (!objetivo) return res.status(404).json({ ok: false, error: 'No hay ninguna cuenta con ese email.' })
    if (estaApagado(await servicio.exclusivosApagados(), 'cero')) return res.status(409).json({ ok: false, apagado: true, error: 'Edición Cero está apagada: enciende «Se puede ganar» para darla.' })
    const de = datos.ajustes?.probador?.limite ?? null
    const antes = await repo.probadorDe(objetivo.id)
    if (antes) return res.json({ ok: true, ya_lo_tenia: true, numero: await repo.ordenProbador(objetivo.id), de })
    if (de != null && typeof repo.contarProbadores === 'function' && (await repo.contarProbadores()) >= de) return res.status(409).json({ ok: false, lleno: true, error: `Ya están los ${de} de Edición Cero.` })
    await repo.darProbador(objetivo.id, ahora().toISOString())
    res.json({ ok: true, ya_lo_tenia: false, numero: await repo.ordenProbador(objetivo.id), de })
  }))
  // (V96) La pestaña «Exclusivos» del Panel: las cuatro tarjetas (quién lo tiene, por orden; interruptor) y la clasificación. UNA lectura al abrir la pestaña (ver `exclusivosGanados` y `personasDe` en repo.js: ≤ ~60 KB).
  app.get('/api/admin/exclusivos', conAdmin(async (_req, res) => {
    const ganados = await repo.exclusivosGanados(EXCLUSIVOS, MAXIMO_POR_EXCLUSIVO)
    const personas = await repo.personasDe(idsParaNombrar(ganados))
    const ediciones = await servicio.edicionesDelAnioActuales()
    const año = ahora().getUTCFullYear()
    res.json(armarPanelDeExclusivos({ ganados, personas, apagados: await servicio.exclusivosApagados(), datos, ediciones, anios: [Math.max(año, 2027), Math.max(año, 2027) + 1, Math.max(año, 2027) + 2] }))
  }))
  // (V96b) La edición del año es UN destino por año: Eric elige el de cada año (se guarda en app_config, sin migración). `destino: null` = ese año no hay edición.
  app.post('/api/admin/exclusivos/edicion', conAdmin(async (req, res) => {
    const anio = String(req.body?.anio ?? '')
    const destino = req.body?.destino === null || req.body?.destino === '' ? null : String(req.body?.destino ?? '')
    if (!/^20\d{2}$/.test(anio) || (destino !== null && !datos.destinos[destino])) return res.status(400).json({ ok: false, error: 'Falta el año y un destino que tenga logros.' })
    try {
      const ediciones = await servicio.ponerEdicionDelAnio(anio, destino)
      return res.json({ ok: true, anio, destino, ediciones })
    } catch {
      return res.status(500).json({ ok: false, error: 'No se ha podido guardar. Todo queda como estaba.' })
    }
  }))
  // (V96) El interruptor «Se puede ganar»: se guarda en `app_config` (sin migración) y vale ya para todos los destinos a la vez en Primeras huellas y la edición del año.
  app.post('/api/admin/exclusivos/interruptor', conAdmin(async (req, res) => {
    const id = String(req.body?.id ?? '')
    if (!IDS_DE_EXCLUSIVOS.includes(id) || typeof req.body?.activo !== 'boolean') return res.status(400).json({ ok: false, error: 'Falta decir cuál y si se enciende o se apaga.' })
    const ahoraApagados = await servicio.exclusivosApagados()
    const nuevos = req.body.activo ? ahoraApagados.filter((x) => x !== id) : [...new Set([...ahoraApagados, id])]
    try {
      await servicio.ponerExclusivosApagados(nuevos)
    } catch {
      return res.status(500).json({ ok: false, error: 'No se ha podido guardar. Todo queda como estaba.' })
    }
    return res.json({ ok: true, id, se_puede_ganar: req.body.activo })
  }))
  // Reiniciar MIS pruebas (tanda 9): solo el administrador y solo su propia cuenta (el `uid` sale de la sesión; si el cuerpo trae otro, se ignora). Pide confirmar.
  app.post('/api/admin/logros/reiniciar-mis-pruebas', conAdmin(async (req, res, usuario) => {
    if (req.body?.confirmar !== true) return res.status(400).json({ ok: false, error: 'Falta confirmar.' })
    const r = await reiniciarMisPruebas(admin, usuario.id)
    res.status(r.ok ? 200 : 500).json(r)
  }))
  // EMPEZAR DE CERO (Tanda 10J): solo el administrador y solo su propia cuenta (el `uid` sale de la sesión; un `user_id` en el cuerpo se ignora). Pide confirmar. No borra la cuenta ni toca Stripe.
  app.get('/api/admin/empezar-de-cero/puede', conUsuario(async (_req, res, usuario) => res.json({ ok: true, puede: esAdmin(usuario, env) })))
  app.post('/api/admin/empezar-de-cero', conAdmin(async (req, res, usuario) => {
    if (req.body?.confirmar !== true) return res.status(400).json({ ok: false, error: 'Falta confirmar.' })
    const r = await empezarDeCero(admin, usuario, { archivosDe })
    res.status(r.ok ? 200 : 500).json(r)
  }))
  // «Verme como viajero sin pase»: el `uid` sale de la sesión (si el cuerpo trae otro, se ignora) y solo con la cuenta de administrador.
  app.post('/api/admin/logros/sin-pase', conAdmin(async (req, res, usuario) => {
    if (typeof req.body?.activo !== 'boolean') return res.status(400).json({ ok: false, error: 'Falta decir si se enciende o se apaga.' })
    const r = repo.ponerSinPase ? await repo.ponerSinPase(usuario.id, req.body.activo) : { ok: false, error: 'sin repo' }
    if (!r.ok) return res.status(500).json({ ok: false, error: 'No se ha podido guardar. ¿Está aplicada la migración 0030?' })
    return res.json({ ok: true, activo: req.body.activo })
  }))
  // El sorteo del año (10P): nivel mínimo y al menos un viaje acabado usando HOY la mitad de los días o más, con el cierre del 31 de agosto. Sin nombres ni correos: solo el id de cada cuenta.
  app.get('/api/admin/logros/sorteo', conAdmin(async (req, res) => {
    const anio = Number(req.query.anio) || edicionVigente(datos.exp, ahora().toISOString().slice(0, 10)).anio
    const cuentas = repo.cuentasConHechos ? await repo.cuentasConHechos() : []
    res.json({ ...(await servicio.sorteoDe(anio, cuentas)), regla: datos.exp.sorteo })
  }))
  app.post('/api/admin/logros/enviar-avisos', conAdmin(async (_req, res) => res.json({ ok: true, ...(await enviarAvisosPendientes({ repo, ahora: ahora(), env })) })))
  return true
}
