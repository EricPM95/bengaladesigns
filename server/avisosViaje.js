/**
 * LOS AVISOS DEL VIAJE CON EL MÓVIL BLOQUEADO (tanda HOY3, 5-nov). Los avisos que dependen de la HORA (no de dónde estás) llegan al móvil como notificación (web push), a su hora en la hora del destino:
 * la mañana, «Sal ahora para tu turno», el tiempo de la noche antes, el atardecer, la llegada y la vuelta. Las cuentas están en `shared/avisos/avisosDelViaje.js` (módulo puro, probado con reloj de mentira); aquí solo
 * está lo que toca la base de datos, la previsión del tiempo y el envío.
 *
 *   GET|POST /api/cron/avisos-viaje     la tarea de CADA 5 MINUTOS (con CRON_SECRET en `Authorization: Bearer …`); la dispara `pg_cron` + `pg_net` de Supabase (migraciones 0075 y 0077), porque el plan gratis de Vercel solo deja un cron al día.
 *                                       (V1, 15-nov) Lee lo MÍNIMO: el plan de cada viaje vive en `avisos_programados` (0077) y solo se rehace cuando el viaje cambia o cada 6 h; cada vuelta lee solo los avisos que tocan (nunca la ruta entera).
 *   POST     /api/admin/avisos-viaje/prueba   [Enviarme un aviso de prueba] (Ajustes, solo el administrador): manda un aviso al móvil de quien lo pide.
 *   POST     /api/avisos-viaje/visto    (V94b) la app dice que ya se ha visto un resumen (del día o del viaje): su notificación ya no sale.
 *
 * (V94b) LO QUE TE ESPERA (guía §1.16b; `shared/avisos/avisosDeEspera.js`): resumen del día o del viaje sin ver, sorpresas por reclamar, la víspera, lo que falta en RESERVAS y el año del viaje. En `avisos_programados` solo va el disparo:
 * el texto se compone al mandarlo, con los datos de ese momento. Sin tablas ni columnas nuevas: «ya mandada o ya vista» y «una al día» son marcas en `avisos_viaje_enviados`. Los viajes que empiezan dentro de 8 días los planifica
 * la tarea diaria de Vercel (`planificarProximos`), para que lo de RESERVAS salga 7 días antes.
 *
 * Cómo no se repite nada: cada aviso se «reserva» ANTES de mandarse en `avisos_viaje_enviados` (clave única por persona, viaje y aviso; migración 0074): si ya estaba, no se manda. Si no se pudo entregar a ningún móvil, se libera y se
 * reintenta al minuto siguiente (hasta 30 min tarde: pasado eso el aviso ya no vale). Si el viajero cambia la ruta, la huella del viaje cambia y la vuelta siguiente rehace su plan (V1: antes se recalculaba entero en cada minuto).
 * (V1b) Con el cobro apagado (PASES_COBRO_ACTIVO=false) reciben todos los que tengan «Avisos en el móvil» activado. Con el cobro encendido: el dueño del viaje, con el pase de ese destino (o el administrador, o el día de prueba, y solo ese día), con el interruptor «Avisos en el móvil» encendido (= tiene una suscripción) y con PUSH_ACTIVO=true.
 */
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tokenDe, quienEs } from './cuentas.js'
import { cobroActivo, cobroSoloAdmins } from './logros/pase.js'
import { pushEncendido } from './avisos.js'
import { tiempoPorHoras, coordenadasValidas } from './tiempo.js'
import { addDias, avisosDebidos, localDe, MAX_RETRASO_MIN, planDelViaje, TIEMPO_NOCHE_MIN, ZONA_POR_DEFECTO } from '../shared/avisos/avisosDelViaje.js'
import { claveDeEspera, claveDelDiaDeEspera, esDeEspera, loGanadoDicho, loQueFaltaEnReservas, planDeEspera, quedaAlMovil, REGALO_DIAS_ANTES, RESERVAS_DIAS_ANTES, SORPRESAS_ANTES_DIAS } from '../shared/avisos/avisosDeEspera.js'
import { avisoDeMeGusta, codificarAviso, descodificarAviso, BILLETE, ESPERA, EXCLUSIVO, llevaNombre, PLAZO, REGALO } from '../shared/avisos/textosDeNotificaciones.js'

/** (V113j) El regalo que va a la derecha de la notificación (el mismo icono del regalo dorado de la ventana). */
const REGALO_ICONO = '/icons/regalo-192.png'
import { arrivalModeOf } from '../shared/arrival/arrivalRules.js'
import { nombreVisible } from '../shared/nombres/nombreVisible.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
const leer = (ruta) => JSON.parse(readFileSync(join(AQUI, '..', ruta), 'utf8'))
const marcaDe = () => leer('data/marca.json')
/** Los datos que usa el módulo puro: los umbrales del tiempo y los sitios de atardecer (los mismos archivos que usa la app). */
// Los sitios de atardecer viven en src/ y Vercel solo sube lo que se le dice (vercel.json › includeFiles). Si faltara, NUNCA se cae toda la API (5-nov: se cayó): el aviso de atardecer se queda sin sitio y lo demás sigue.
const leerSiExiste = (ruta, porDefecto) => {
  try {
    return leer(ruta)
  } catch (e) {
    console.warn(`[avisos-viaje] no se pudo leer ${ruta}: ${e?.code ?? e?.message}`)
    return porDefecto
  }
}
// (V94a) Los artículos y la puntualidad solo cambian cómo se dice: si faltaran, los avisos salen igual (sin afirmar que nadie es puntual).
const DESTINOS_CON_PUNTUALIDAD = ['roma', 'lanzarote']
export const cargarDatosDeAvisos = () => ({
  tiempo: leer('data/hoy/avisos_tiempo.json'),
  atardecer: leerSiExiste('src/data/sitiosDeAtardecer.json', {}),
  articulos: leerSiExiste('data/logros/articulos.json', {}),
  puntualidad: Object.fromEntries(DESTINOS_CON_PUNTUALIDAD.map((d) => [d, leerSiExiste(`data/dias/${d}/_puntualidad.json`, {})])),
})

/** Adónde mirar el tiempo de un día: la primera parada con coordenadas de verdad, adonde va el coche o el centro de la isla. */
const CENTRO_POR_DESTINO = { lanzarote: { lat: 29.0, lng: -13.6 } }
function coordenadasDelDia(day, destino) {
  const real = (c) => c && Number.isFinite(c.lat) && Number.isFinite(c.lng) && !(c.lat === 0 && c.lng === 0)
  const parada = (day?.stops ?? []).find((s) => real(s.coordinates))?.coordinates
  const ida = day?.coche?.ida?.destino
  return coordenadasValidas(...(parada ? [parada.lat, parada.lng] : real(ida) ? [ida.lat, ida.lng] : [CENTRO_POR_DESTINO[String(destino).toLowerCase()]?.lat, CENTRO_POR_DESTINO[String(destino).toLowerCase()]?.lng]))
}

export function crearServicioAvisosViaje({ admin, destinos = {}, ahora = () => new Date(), env = process.env, cargarWebPush = () => import('web-push'), tiempo = tiempoPorHoras, datos = cargarDatosDeAvisos(), esAdminDeCuenta = async () => false, log = console, marca = marcaDe, entradasDelDestino = () => null, ganadoDe = null }) {
  /** (V94b) El resumen de los logros de una persona (`servicioLogros.resumenDe`). Lo pone el servidor cuando los logros están encendidos; sin él, no hay avisos de lo ganado. */
  let resumenDeLogros = ganadoDe
  /** (V113j) `servicioLogros.regaloDe(uid, tripId)`: { fecha, primer_dia } si a esa persona le toca el regalo del día de prueba en ese viaje. Sin él, no hay notificación del regalo. */
  let regaloDeLogros = null
  /** (V113k) `servicioLogros.exclusivosPorVer(uid, tripId)`: cuántos emblemas exclusivos de ese viaje ganó esa persona y aún no ha visto en la app. Sin él, no hay notificación de exclusivos. */
  let exclusivosPorVerDe = null
  const rpc = async (nombre, args = {}) => {
    const { data, error } = await admin.rpc(nombre, args)
    if (error) throw new Error(`${nombre}: ${error.message}`)
    return data
  }
  const zonaDelDestino = (nombre) => Object.values(destinos).find((d) => String(d.destino ?? '').toLowerCase() === String(nombre ?? '').toLowerCase())?.timezone ?? null

  /** web-push listo, o el motivo de que no. */
  async function prepararEnvio() {
    if (!pushEncendido(env)) return { motivo: 'apagado' }
    const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_CONTACTO } = env
    if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_CONTACTO) return { motivo: 'faltan_claves_vapid' }
    try {
      const modulo = await cargarWebPush()
      const webpush = modulo.default ?? modulo
      webpush.setVapidDetails(VAPID_CONTACTO, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
      return { webpush }
    } catch {
      return { motivo: 'falta_el_paquete_web_push' }
    }
  }

  /** Manda un texto a todos los móviles de una persona. Devuelve a cuántos llegó. Una suscripción caducada se borra. */
  async function mandar(webpush, subs, cuerpo, { tag, url = '/?hoy=1', titulo = null, extra = null } = {}) {
    const encabezado = titulo || marca().nombre
    let llegados = 0
    for (const sub of subs) {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.claves }, JSON.stringify({ titulo: encabezado, cuerpo, url, tag, ...(extra ?? {}) }))
        llegados++
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) await rpc('borrar_suscripcion', { p_endpoint: sub.endpoint }).catch(() => undefined)
      }
    }
    return llegados
  }

  const suscripcionesDe = async (uid) => {
    const { data, error } = await admin.from('push_suscripciones').select('endpoint, claves').eq('user_id', uid)
    if (error) throw new Error(`push_suscripciones: ${error.message}`)
    return data ?? []
  }

  /**
   * (V94a) El nombre de pila para «¡Buenos días, Eric!» (`travelers.nombre`). CADA CUÁNTO: solo al ir a mandar de verdad un aviso que lleva nombre (el buenos días: una vez por persona y día de viaje), una vez por persona y vuelta.
   * CUÁNTO BAJA: 1 fila, 1 columna (menos de 0,1 KB). Sin nombre o con un fallo, el aviso sale igual sin él.
   */
  const nombreDePila = async (uid, caches) => {
    if (!caches.nombres.has(uid)) {
      let nombre = null
      try {
        const { data, error } = await admin.from('travelers').select('nombre').eq('id', uid).maybeSingle()
        if (error) throw new Error(error.message)
        nombre = nombreVisible(String(data?.nombre ?? '').trim().split(/\s+/)[0]) || null
      } catch (error) {
        log.warn?.('[avisos-viaje] no se pudo leer el nombre:', error.message)
      }
      caches.nombres.set(uid, nombre)
    }
    return caches.nombres.get(uid)
  }

  /** Los compañeros de cada viaje compartido (trip_id → [user_id]). Sin la tabla o con un fallo, nadie más: el dueño sigue recibiendo los suyos. */
  const miembrosDeLosViajes = async (ids) => {
    const porViaje = new Map()
    if (ids.length === 0) return porViaje
    try {
      const { data, error } = await admin.from('trip_members').select('trip_id, user_id').in('trip_id', ids)
      if (error) throw new Error(error.message)
      for (const m of data ?? []) porViaje.set(m.trip_id, [...(porViaje.get(m.trip_id) ?? []), m.user_id])
    } catch (error) {
      log.warn?.('[avisos-viaje] no se pudieron leer los compañeros de los viajes:', error.message)
    }
    return porViaje
  }

  /** ¿Con qué días se avisa a esta persona en este viaje? null = a ninguno; [] = todos; [fecha] = solo el día de prueba. */
  async function diasConAviso(uid, viaje, caches) {
    // (V1b, 15-nov; la regla del 7-nov) Con PASES_COBRO_ACTIVO=false todo está abierto menos leer documentos: los avisos también. Con el cobro encendido, como siempre: pase del destino, administrador o día de prueba.
    if (!cobroActivo(env)) return []
    // (V19) Con el cobro solo para administradores, las demás cuentas están como con el cobro apagado: todos los avisos.
    if (cobroSoloAdmins(env)) {
      if (!caches.admins.has(uid)) caches.admins.set(uid, Boolean(await esAdminDeCuenta(uid).catch(() => false)))
      if (!caches.admins.get(uid)) return []
    }
    const destino = String(viaje.route?.destination ?? '').toLowerCase()
    if (!caches.pases.has(uid)) caches.pases.set(uid, (await rpc('pases_de', { p_uid: uid }).catch(() => [])) ?? [])
    if (caches.pases.get(uid).some((p) => p.estado === 'activo' && String(p.destino).toLowerCase() === destino)) return []
    if (!caches.admins.has(uid)) caches.admins.set(uid, Boolean(await esAdminDeCuenta(uid).catch(() => false)))
    if (caches.admins.get(uid)) return []
    // Sin pase: solo el día de prueba de HOY (una por cuenta), si es de este viaje.
    const { data } = await admin.from('hoy_prueba').select('fecha, trip_id').eq('user_id', uid).maybeSingle()
    if (data?.fecha && (!data.trip_id || data.trip_id === viaje.trip_id)) return [String(data.fecha).slice(0, 10)]
    return null
  }

  /**
   * (V1, 15-nov) Rehace el plan de los viajes que lo necesitan: los que han cambiado (huella distinta), los que no tienen plan y los que lo tienen de hace más de 6 h (el tiempo). Es lo ÚNICO que baja la ruta entera,
   * y solo la de ese viaje. El plan se guarda en `avisos_programados` (migración 0077): una fila pequeña por aviso, con su texto ya hecho (incluida la frase del tiempo de hoy y de mañana).
   */
  /**
   * (V117b §2) La zona del MÓVIL de quien hizo el viaje (`travelers.zona`, la guarda la app): para las horas del resumen y del libro. Sin ella, la del destino.
   * CADA CUÁNTO: solo al rehacer el plan de un viaje (cuando cambia). CUÁNTO BAJA: 2 filas de 1 columna (menos de 0,2 KB).
   */
  async function zonaDelMovil(tripId) {
    try {
      const { data: viaje } = await admin.from('trips').select('traveler_id').eq('id', tripId).maybeSingle()
      if (!viaje) return null
      const { data } = await admin.from('travelers').select('zona').eq('id', viaje.traveler_id).maybeSingle()
      return data?.zona || null
    } catch {
      return null
    }
  }

  async function planificar(instante, desdeDias = -1, hastaDias = 1) {
    const hoyUtc = instante.toISOString().slice(0, 10)
    const lista = (await rpc('avisos_viajes_por_planificar', { p_desde: addDias(hoyUtc, desdeDias), p_hasta: addDias(hoyUtc, hastaDias) })) ?? []
    let replanificados = 0
    for (const item of lista) {
      try {
        const viaje = await rpc('avisos_viaje_para_plan', { p_trip: item.trip_id })
        const route = viaje?.route
        let filas = []
        if (route?.answers?.dateRange?.start) {
          const zona = route.days?.find((d) => d.zonaHorariaDia)?.zonaHorariaDia ?? zonaDelDestino(route.destination) ?? ZONA_POR_DEFECTO
          const entrada = { route, reservations: viaje.bookings?.reservations ?? [], zona, datos }
          const zonaPersona = await zonaDelMovil(item.trip_id)
          // La previsión del tiempo de hoy y de mañana (hora del destino), una sola vez por plan.
          const local = localDe(instante, zona)
          const previsiones = new Map()
          for (const fecha of [local.fecha, addDias(local.fecha, 1)]) {
            const dia = route.days?.find((d) => addDias(route.answers.dateRange.start, d.dayNumber - 1) === fecha)
            const coords = dia ? coordenadasDelDia(dia, route.destination) : null
            if (coords) previsiones.set(fecha, (await tiempo(coords, fecha).catch(() => null))?.value ?? null)
          }
          filas = [...planDelViaje({ ...entrada, meteo: (f) => previsiones.get(f) ?? null }), ...planDeEspera({ route, zona, ahora: instante, zonaPersona })].filter((a) => quedaAlMovil(a.tipo)).map((a) => ({ clave: a.clave, tipo: a.tipo, para: a.instante.toISOString(), dia_fecha: a.diaFecha, texto: a.texto }))
        }
        await rpc('avisos_programados_guardar', { p_trip: item.trip_id, p_huella: viaje?.huella ?? item.huella, p_filas: filas })
        replanificados++
      } catch (error) {
        log.warn?.('[avisos-viaje] no se pudo hacer el plan de un viaje:', error.message)
      }
    }
    return replanificados
  }

  /**
   * (V94b) Una vez al día (la tarea diaria de Vercel): planifica los viajes que empiezan dentro de ${RESERVAS_DIAS_ANTES + 1} días y tienen a alguien con los avisos encendidos. CADA CUÁNTO: 1 vez al día.
   * CUÁNTO BAJA: por cada uno de esos viajes, su ruta y sus reservas (100-300 KB); sin viajes cerca, menos de 0,1 KB.
   */
  const planificarProximos = (instante = ahora()) => planificar(instante, 2, RESERVAS_DIAS_ANTES + 1)

  /**
   * (V94b) El texto de un aviso de lo que te espera, con los datos de AHORA; null = no hay nada que decir (ya está guardado, no se ganó nada…).
   * CADA CUÁNTO: solo cuando un disparo toca. CUÁNTO BAJA: la ruta del viaje una vez por vuelta (100-300 KB); para los resúmenes, además una carga de logros (30-60 KB); para RESERVAS, 1 fila de 1 columna.
   */
  async function textoDeEspera(aviso, uid, grupo, instante, zona, caches) {
    if (!caches.viajes.has(aviso.trip_id)) caches.viajes.set(aviso.trip_id, await rpc('avisos_viaje_para_plan', { p_trip: aviso.trip_id }))
    const viaje = caches.viajes.get(aviso.trip_id)
    const route = viaje?.route
    const inicio = route?.answers?.dateRange?.start
    if (!route || !inicio) return null
    const destino = route.destination ?? aviso.destino ?? ''
    const diaFecha = String(aviso.dia_fecha).slice(0, 10)
    const hoy = localDe(instante, zona).fecha
    const faltan = Math.round((Date.parse(`${inicio}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000)
    if (aviso.tipo === 'espera_viaje') return ESPERA.resumenViaje(grupo, { dias: route.days?.length ?? 0, destino })
    if (aviso.tipo === 'espera_libro') return ESPERA.libro(destino)
    // (V113k) «🏅 Has ganado un emblema exclusivo»: un poco antes de la hora del resumen del día, SOLO con pase (sin pase no hay exclusivos, tampoco el día de prueba) y solo si hay alguno ganado que aún no se ha visto en la app.
    // CADA CUÁNTO: solo cuando toca mandarlo (una vez por viaje y persona). CUÁNTO BAJA: la carga de logros de esa persona (30-60 KB), solo al ir a mandarlo.
    if (aviso.tipo === 'espera_exclusivo') {
      if (!exclusivosPorVerDe) return null
      const acceso = await diasConAviso(uid, { route: { destination: destino }, trip_id: aviso.trip_id }, caches)
      if (acceso === null || acceso.length > 0) return null
      const n = await exclusivosPorVerDe(uid, aviso.trip_id).catch(() => 0)
      return n > 0 ? { titulo: EXCLUSIVO.titulo(n), cuerpo: EXCLUSIVO.cuerpo(grupo) } : null
    }
    // (V113k) «⏳ Te quedan 15 días para reclamar tus recompensas de Roma» / «Últimos 5 días…»: con y sin pase, solo si aún le quedan cosas de su ruta sin ganar. CADA CUÁNTO: una vez por viaje y plazo. CUÁNTO BAJA: la carga de logros (30-60 KB), solo al ir a mandarlo.
    if (aviso.tipo === 'espera_plazo15' || aviso.tipo === 'espera_plazo5') {
      if (!resumenDeLogros) return null
      const r = await resumenDeLogros(uid, aviso.trip_id, {})
      if (!r?.ok || (r.pendiente?.pendientes?.length ?? 0) === 0) return null
      const quedan = aviso.tipo === 'espera_plazo15' ? 15 : 5
      return { titulo: PLAZO.titulo({ destino, quedan, ultimos: quedan === 5 }), cuerpo: PLAZO.cuerpo }
    }
    // (V113t) «Mañana vuelas · Falta el billete de Marta»: el día antes de la ida y el de la vuelta, a quien hizo el viaje y a los demás con la app, solo si a alguien del viaje le falta su billete.
    // CADA CUÁNTO: solo cuando el disparo toca (como mucho 2 veces por viaje y persona). CUÁNTO BAJA: la gente del viaje (≤ 10 filas) + sus billetes de ese tramo (≤ 10 filas de 2 columnas, ~1 KB); si la migración V113t aún no está puesta, la consulta falla y no se manda nada.
    if (aviso.tipo === 'espera_billete') {
      const ida = diaFecha === String(inicio).slice(0, 10)
      const contenido = (route.days ?? []).filter((d) => !d.isReturnLeg).length
      const medio = arrivalModeOf(ida ? route.transportContext?.transport_option?.id : route.returnTransportOptionId ?? route.transportContext?.transport_option?.id, contenido)
      if (medio === 'coche') return null
      const { data: gente, error: e1 } = await admin.rpc('avisos_gente_del_viaje', { p_trip: aviso.trip_id })
      if (e1 || !Array.isArray(gente) || gente.length < 1) return null
      const { data: docs, error: e2 } = await admin.from('documentos_de_entrada').select('clave').eq('trip_id', aviso.trip_id).eq('tipo', medio === 'avion' ? 'vuelo' : medio).eq('ref_id', ida ? 'arrival' : 'departure')
      if (e2) return null
      const tienen = new Set((docs ?? []).map((d) => d.clave))
      // (V130j) El bebé va en brazos: no le falta billete.
      const bebes = new Set((route.personasSinJutrip ?? []).filter((x) => x.edad != null && x.edad < 2).map((x) => x.id))
      const sinBillete = gente.filter((g) => !tienen.has(g.id) && !bebes.has(g.id)).map((g) => g.nombre).filter(Boolean)
      if (sinBillete.length === 0) return null
      return { titulo: BILLETE.titulo(medio === 'avion' ? 'avion' : medio), cuerpo: BILLETE.cuerpo(sinBillete) }
    }
    if (aviso.tipo === 'espera_aniversario') return ESPERA.aniversario(grupo, destino)
    if (aviso.tipo === 'espera_vispera') return faltan === 1 ? ESPERA.vispera(grupo, destino) : null
    // (V113j) «🎁 Te regalamos tu primer día con HOY»: SOLO el título, con el regalo a la derecha. Desde 3 días antes y hasta la víspera; solo a quien le toca el regalo (sin pase, prueba sin usar en este viaje).
    // CADA CUÁNTO: una vez por viaje y persona. CUÁNTO BAJA: la carga de logros de esa persona (30-60 KB), solo al ir a mandarlo.
    if (aviso.tipo === 'espera_regalo') {
      if (!regaloDeLogros || faltan < 1 || faltan > REGALO_DIAS_ANTES) return null
      const regalo = await regaloDeLogros(uid, aviso.trip_id).catch(() => null)
      return regalo ? { titulo: REGALO.titulo(regalo.primer_dia), cuerpo: '', icono: REGALO_ICONO } : null
    }
    if (aviso.tipo === 'espera_dia' || aviso.tipo === 'espera_sorpresas') {
      if (!resumenDeLogros) return null
      const r = await resumenDeLogros(uid, aviso.trip_id, aviso.tipo === 'espera_dia' ? { dia: diaFecha } : {})
      if (!r?.ok) return null
      if (aviso.tipo === 'espera_dia') return r.ganado?.length ? ESPERA.resumenDia(loGanadoDicho(r.ganado, destino)) : null
      const n = r.pendiente?.sorpresas ?? 0
      return n > 0 ? ESPERA.sorpresas({ n, destino, quedan: SORPRESAS_ANTES_DIAS }) : null
    }
    // Lo que falta en RESERVAS: solo a quien hizo el viaje (lo de un invitado va aparte), nunca el día en que lo creó ni el día del viaje.
    if (uid !== aviso.user_id || faltan < 1 || faltan > RESERVAS_DIAS_ANTES) return null
    const { data: fila } = await admin.from('trips').select('created_at').eq('id', aviso.trip_id).maybeSingle()
    if (fila?.created_at && localDe(new Date(fila.created_at), zona).fecha >= hoy) return null
    const falta = loQueFaltaEnReservas({ route, bookings: viaje.bookings, entradas: entradasDelDestino(destino), datos })
    if (aviso.tipo === 'espera_entradas') return ESPERA.entradas({ faltan: falta.entradas, destino, dias: faltan })
    // El vuelo, solo si se puede poner (con el pase, o con todo abierto).
    const acceso = await diasConAviso(uid, { route: { destination: destino }, trip_id: aviso.trip_id }, caches)
    return ESPERA.vueloYAlojamiento({ vuelo: falta.vuelo && acceso !== null && acceso.length === 0, alojamiento: falta.alojamiento, destino, dias: faltan })
  }

  /**
   * (V94b) Manda un aviso de lo que te espera a una persona. Devuelve 'enviado', 'nada' (no toca: ya visto, ya mandado, nada que decir o ya salió otro hoy) o 'reintentar' (no llegó a ningún móvil).
   * Primero se compone, luego se marca (si la app ya lo vio, la marca existe y no sale) y después la marca del día: nunca más de una de estas al día.
   */
  async function mandarEspera(webpush, aviso, uid, subs, grupo, instante, caches) {
    // La víspera habla del compañero: sigue la misma regla que los demás avisos del viaje (con el cobro encendido, con el pase).
    if (aviso.tipo === 'espera_vispera' && (await diasConAviso(uid, { route: { destination: aviso.destino }, trip_id: aviso.trip_id }, caches)) === null) return 'nada'
    const zona = zonaDelDestino(aviso.destino) ?? ZONA_POR_DEFECTO
    const texto = await textoDeEspera(aviso, uid, grupo, instante, zona, caches)
    if (!texto) return 'nada'
    const para = new Date(aviso.para).toISOString()
    const clave = claveDeEspera(aviso.trip_id, aviso.tipo, String(aviso.dia_fecha).slice(0, 10))
    if (!(await rpc('avisos_viaje_reservar', { p_uid: uid, p_trip: aviso.trip_id, p_clave: clave, p_tipo: aviso.tipo, p_para: para }))) return 'nada'
    const delDia = claveDelDiaDeEspera(localDe(instante, zona).fecha)
    if (!(await rpc('avisos_viaje_reservar', { p_uid: uid, p_trip: aviso.trip_id, p_clave: delDia, p_tipo: 'espera_hoy', p_para: para }))) {
      await rpc('avisos_viaje_liberar', { p_uid: uid, p_clave: clave })
      return 'nada'
    }
    if ((await mandar(webpush, subs, texto.cuerpo, { tag: clave, titulo: texto.titulo, ...(texto.icono ? { extra: { icono: texto.icono } } : {}) })) > 0) return 'enviado'
    await rpc('avisos_viaje_liberar', { p_uid: uid, p_clave: clave })
    await rpc('avisos_viaje_liberar', { p_uid: uid, p_clave: delDia })
    return 'reintentar'
  }

  /** (V94b) La app ha enseñado un resumen: su notificación ya no sale. Solo del viaje propio o de uno compartido. CADA CUÁNTO: una vez por resumen visto. CUÁNTO BAJA: 2 filas de 1 columna como mucho (menos de 0,1 KB). */
  async function visto(uid, tripId, que, fecha = null) {
    const tipo = que === 'viaje' ? 'espera_viaje' : que === 'libro' ? 'espera_libro' : que === 'dia' && /^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) ? 'espera_dia' : null
    if (!tipo || !tripId) return { ok: false }
    const { data: viaje } = await admin.from('trips').select('traveler_id').eq('id', tripId).maybeSingle()
    if (!viaje) return { ok: false }
    if (viaje.traveler_id !== uid) {
      const { data: miembro } = await admin.from('trip_members').select('user_id').eq('trip_id', tripId).eq('user_id', uid).maybeSingle()
      if (!miembro) return { ok: false }
    }
    await rpc('avisos_viaje_reservar', { p_uid: uid, p_trip: tripId, p_clave: claveDeEspera(tripId, tipo, fecha), p_tipo: 'visto', p_para: ahora().toISOString() })
    return { ok: true }
  }

  /** La tarea de cada 5 minutos: rehace los planes que toquen y manda los avisos que tocan ahora (leyendo solo esos avisos, nunca los viajes enteros). */
  async function tick(instante = ahora()) {
    const envio = await prepararEnvio()
    if (!envio.webpush) return { ok: true, enviados: 0, motivo: envio.motivo }
    const replanificados = await planificar(instante)
    const debidos = (await rpc('avisos_programados_debidos', { p_ahora: instante.toISOString(), p_retraso_min: MAX_RETRASO_MIN })) ?? []
    const caches = { pases: new Map(), admins: new Map(), subs: new Map(), nombres: new Map(), viajes: new Map() }
    let enviados = 0
    let revisados = 0
    // (Arreglo, 6-nov; decisión de Eric) Los compañeros de un viaje compartido reciben los avisos igual que el dueño, cada uno en su móvil, con su pase y con SU interruptor «Avisos en el móvil» (su suscripción): cada uno puede apagarlos en Ajustes.
    const miembros = await miembrosDeLosViajes([...new Set(debidos.map((a) => a.trip_id))])
    const subsDe = async (uid) => {
      if (!caches.subs.has(uid)) caches.subs.set(uid, await suscripcionesDe(uid))
      return caches.subs.get(uid)
    }
    for (const aviso of debidos) {
      // (V113k) Solo salen las 6 notificaciones de la lista (`TIPOS_AL_MOVIL`): lo que quedó guardado de antes con otro tipo se da por hecho sin mandarlo.
      if (!quedaAlMovil(aviso.tipo)) {
        await rpc('avisos_programados_listo', { p_trip: aviso.trip_id, p_clave: aviso.clave }).catch(() => undefined)
        continue
      }
      let terminado = true
      for (const uid of [...new Set([aviso.user_id, ...(miembros.get(aviso.trip_id) ?? [])])]) {
        try {
          const subs = await subsDe(uid)
          if (subs.length === 0) continue // el interruptor «Avisos en el móvil» está apagado (o nunca se encendió)
          if (esDeEspera(aviso.tipo)) {
            revisados++
            const grupo = (miembros.get(aviso.trip_id) ?? []).some((m) => m !== aviso.user_id)
            const resultado = await mandarEspera(envio.webpush, aviso, uid, subs, grupo, instante, caches)
            if (resultado === 'enviado') enviados++
            else if (resultado === 'reintentar') terminado = false
            continue
          }
          const soloDias = await diasConAviso(uid, { route: { destination: aviso.destino }, trip_id: aviso.trip_id }, caches)
          if (soloDias === null) continue // sin pase
          revisados++
          if (soloDias.length && !soloDias.includes(String(aviso.dia_fecha).slice(0, 10))) continue // el día de prueba: solo los avisos de ese día
          const clave = `${aviso.trip_id}|${aviso.clave}`
          const nuevo = await rpc('avisos_viaje_reservar', { p_uid: uid, p_trip: aviso.trip_id, p_clave: clave, p_tipo: aviso.tipo, p_para: new Date(aviso.para).toISOString() })
          if (!nuevo) continue // ya se mandó (o lo está mandando otra vuelta de la tarea)
          // (V94a) El texto guardado trae el título y la frase, para una persona y en grupo (hay más personas unidas al viaje).
          const grupo = (miembros.get(aviso.trip_id) ?? []).some((m) => m !== aviso.user_id)
          const nombre = llevaNombre(aviso.texto) ? await nombreDePila(uid, caches) : null
          const { titulo, cuerpo } = descodificarAviso(aviso.texto, { grupo, nombre })
          // (V106e §9) «¿Qué te ha parecido…?»: lleva su botón «❤ Me ha gustado» y a qué sitio va el «me gusta» (el sitio va en la clave: `megusta:<fecha>:<sitio>`).
          const extra = aviso.tipo === 'megusta' ? extraDeMeGusta(aviso) : null
          const llegados = await mandar(envio.webpush, subs, cuerpo, { tag: extra?.tag ?? clave, titulo, ...(extra ? { extra: extra.datos } : {}) })
          if (llegados > 0) enviados++
          else {
            await rpc('avisos_viaje_liberar', { p_uid: uid, p_clave: clave }) // no llegó a ningún móvil: se reintenta en la vuelta siguiente
            terminado = false
          }
        } catch (error) {
          terminado = false
          log.warn?.('[avisos-viaje] no se pudo mandar un aviso:', error.message)
        }
      }
      if (terminado) await rpc('avisos_programados_listo', { p_trip: aviso.trip_id, p_clave: aviso.clave }).catch(() => undefined)
    }
    return { ok: true, viajes: replanificados, avisos: debidos.length, revisados, enviados }
  }

  /** [Enviarme un aviso de prueba] (Ajustes, administrador): un aviso de verdad al móvil de quien lo pide. */
  async function prueba(uid) {
    const envio = await prepararEnvio()
    if (!envio.webpush) return { ok: false, motivo: envio.motivo }
    const subs = await suscripcionesDe(uid)
    if (subs.length === 0) return { ok: false, motivo: 'sin_suscripcion' }
    const llegados = await mandar(envio.webpush, subs, 'Esto es un aviso de prueba. Si lo ves con el móvil bloqueado, los avisos del viaje te van a llegar.', { tag: `prueba:${Date.now()}` })
    return { ok: llegados > 0, enviados: llegados, ...(llegados > 0 ? {} : { motivo: 'no_ha_llegado' }) }
  }

  /** (V106e §9) El sitio y el destino de un aviso de «me gusta» ya programado. */
  const extraDeMeGusta = (aviso) => {
    const sitio = String(aviso.clave ?? '').split(':').slice(2).join(':')
    if (!sitio) return null
    const datos = avisoDeMeGusta(false, { sitio: '', destino: String(aviso.destino ?? ''), nombre: sitio })
    return { tag: datos.tag, datos: { acciones: datos.acciones, megusta: datos.megusta } }
  }

  /**
   * (V106e §9; migración 0097, SIN APLICAR) Programa el aviso «¿Qué te ha parecido…?» para 10 minutos después de [He terminado] (la app solo lo enseña si está cerrada; el service worker lo decide).
   * CADA CUÁNTO: una vez por [He terminado] (como mucho 3 al día; el servidor deja 1 al día y viaje). CUÁNTO BAJA: menos de 0,1 KB (1 fila y 2 columnas del viaje —el dueño y el destino, nunca la ruta—, `{ok}`).
   * Sin la migración (la función `avisos_programados_anadir` no existe) NO falla: contesta `{ ok: true, programado: false, motivo: 'sin_migracion' }` y no pasa nada.
   */
  async function programarMeGusta(uid, { tripId, tipo, nombre, fecha, en, dicho = '', plural = false }) {
    // (V113k, Eric) «¿Qué te ha parecido…?» ya no va al móvil (solo dentro de la app): no se programa nada.
    if (!quedaAlMovil('megusta')) return { ok: true, programado: false, motivo: 'ya_no_va_al_movil' }
    const sitio = String(nombre ?? '').trim().slice(0, 120)
    if (!tripId || !sitio || !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha)) || !['sitio', 'restaurante'].includes(tipo)) return { ok: false }
    try {
      const { data: viaje } = await admin.from('trips').select('traveler_id, destino:route->>destination').eq('id', tripId).maybeSingle()
      if (!viaje) return { ok: false }
      if (viaje.traveler_id !== uid) {
        const { data: miembro } = await admin.from('trip_members').select('user_id').eq('trip_id', tripId).eq('user_id', uid).maybeSingle()
        if (!miembro) return { ok: false }
      }
      const terminado = Number.isFinite(Number(en)) && Number(en) > 0 ? Number(en) : ahora().getTime()
      const para = new Date(Math.min(terminado, ahora().getTime()) + 10 * 60000)
      const destino = String(viaje.destino ?? '')
      const sitioDicho = String(dicho || sitio).slice(0, 120)
      const solo = avisoDeMeGusta(false, { sitio: sitioDicho, destino, nombre: sitio, restaurante: tipo === 'restaurante', plural })
      const grupo = avisoDeMeGusta(true, { sitio: sitioDicho, destino, nombre: sitio, restaurante: tipo === 'restaurante', plural })
      const texto = codificarAviso({ titulo: solo.titulo, frase: solo.cuerpo }, { titulo: grupo.titulo, frase: grupo.cuerpo })
      const puesto = await rpc('avisos_programados_anadir', { p_trip: tripId, p_clave: `megusta:${fecha}:${sitio}`, p_tipo: 'megusta', p_para: para.toISOString(), p_dia_fecha: fecha, p_texto: texto })
      return { ok: true, programado: puesto === true }
    } catch (error) {
      // La función aún no está en la base de datos (0097 sin aplicar) o falló la consulta: no pasa nada, el aviso no se programa.
      return { ok: true, programado: false, motivo: 'sin_migracion' }
    }
  }

  return { tick, prueba, visto, programarMeGusta, planificarProximos, conLogros: (fn) => { resumenDeLogros = fn }, conRegalo: (fn) => { regaloDeLogros = fn }, conExclusivos: (fn) => { exclusivosPorVerDe = fn } }
}

export function registrarRutasAvisosViaje(app, { admin, servicio, esAdmin, env = process.env }) {
  const cron = async (req, res) => {
    if (!env.CRON_SECRET || tokenDe(req) !== env.CRON_SECRET) return res.status(404).json({ ok: false })
    try {
      res.json(await servicio.tick())
    } catch (error) {
      console.error('[avisos-viaje/cron]', error)
      res.status(500).json({ ok: false })
    }
  }
  app.post('/api/avisos-viaje/visto', async (req, res) => {
    if (!admin) return res.status(503).json({ ok: false })
    try {
      const usuario = await quienEs(admin, tokenDe(req))
      if (!usuario) return res.status(401).json({ ok: false })
      res.json(await servicio.visto(usuario.id, String(req.body?.tripId ?? ''), String(req.body?.que ?? ''), req.body?.fecha ? String(req.body.fecha) : null))
    } catch (error) {
      console.error('[avisos-viaje/visto]', error)
      res.status(500).json({ ok: false })
    }
  })
  // (V106e §9) La app dice que se ha terminado un sitio: el servidor programa el aviso de «me gusta» a los 10 min (RUTAS_DE_ENVIO: en desarrollo no hace nada).
  app.post('/api/avisos-viaje/me-gusta', async (req, res) => {
    if (!admin) return res.status(503).json({ ok: false })
    try {
      const usuario = await quienEs(admin, tokenDe(req))
      if (!usuario) return res.status(401).json({ ok: false })
      const b = req.body ?? {}
      res.json(await servicio.programarMeGusta(usuario.id, { tripId: String(b.trip_id ?? ''), tipo: String(b.tipo ?? ''), nombre: String(b.nombre ?? ''), fecha: String(b.fecha ?? ''), en: b.en, dicho: String(b.dicho ?? ''), plural: b.plural === true }))
    } catch (error) {
      console.error('[avisos-viaje/me-gusta]', error)
      res.status(500).json({ ok: false })
    }
  })
  app.get('/api/cron/avisos-viaje', cron)
  app.post('/api/cron/avisos-viaje', cron)
  app.post('/api/admin/avisos-viaje/prueba', async (req, res) => {
    if (!admin) return res.status(503).json({ ok: false, error: 'Los avisos todavía no están preparados en el servidor.' })
    try {
      const usuario = await quienEs(admin, tokenDe(req))
      if (!usuario) return res.status(401).json({ ok: false, error: 'Tu sesión no es válida. Entra otra vez.' })
      if (!esAdmin(usuario, env)) return res.status(403).json({ ok: false })
      res.json(await servicio.prueba(usuario.id))
    } catch (error) {
      console.error('[avisos-viaje/prueba]', error)
      res.status(500).json({ ok: false })
    }
  })
}
