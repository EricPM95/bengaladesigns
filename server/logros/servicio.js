/**
 * EL SERVICIO DE LOGROS (Tanda 8A): une el cerebro (motor.js, puro) con la base de datos. Todo lo decide el servidor, nunca el móvil.
 *
 * El móvil manda HECHOS: el Visto con su hora y la ubicación de ese momento, y los datos de la foto leídos en el móvil. Aquí se decide qué valen, se guardan
 * (solo la decisión, nunca las coordenadas) y se concede lo que toque, comparando lo ganado ANTES y DESPUÉS del hecho. Como de los hechos se puede volver a
 * calcular todo (`recalcular`), si cambian los datos nada se descuadra; y como cada cosa ganada tiene una clave única, nunca se da dos veces lo mismo.
 *
 * Habla con la base de datos a través de un `repo` (server/logros/repo.js para Supabase; la prueba usa uno de PGlite), así la lógica se prueba entera.
 * No toca el motor de rutas.
 */

import { kmPorViaje } from '../../shared/logros/kilometros.js'
import { llegadaDeLaVuelta } from '../../shared/viaje/finDelViaje.js'
import { lugarDeExcursion, visitasDeExcursion } from '../../shared/logros/excursiones.js'
import { libreDeLlegada } from '../../shared/routeEngine/llegadaDia1.js'
import { datosDeVuelta } from '../../shared/routeEngine/vueltaDia.js'
import { GLOBAL, avanceViajero, calcular, clave, diferencia, diasEntre, hechosQueCuentan, logroActivo, nombreDePaisIso, parteLocal, sumarDias, viajeTerminadoEn } from './motor.js'
import { viajesAcabados, calcularExp, edicionDeAnio, entradaEnEdicion, estadoDelSorteo, expDeMomento, expFinal, invitacionDaExp, resumenDeExp, viajesConHoy } from './exp.js'
import { coordenadasDeSitio, datosVisiblesPara, nombreDeSitio } from './datos.js'
import { dondeEstoy, evaluarFoto, evaluarVisto, fechaLarga, metros } from './fotos.js'
import { sitiosDeId, sitiosDeLaParada } from './sitios.js'
import { sorteoVisible } from './sorteoVisible.js'
import { armarMomentos } from './momentos.js'
import { datosDelPrimerDia } from './primerDia.js'
import { DESTINO_UNICOS, LOGRO_UNICO, infoDeUbicacion, unicoCercaDe, unicoDeNombre } from './unicos.js'
import { DESTINO_DORADOS, LOGRO_DORADO, bloqueDeDorados, doradoDeClave, doradosParaElMovil, idDeColeccionDorada } from './dorados.js'
import { buenaPrecision, metrosEntre, reglasDe, PRECISION_BUENA_M } from '../../shared/logros/dorados.js'
import { textoQuedanDias } from './avisos.js'
import { elegirRetos, queEnsenar, retoDelDia, retosDelDia, sitiosCerca, sitiosConLogro, sitiosQueCuentaUnaFoto } from './cerca.js'
import { diaSiguienteDePrueba, estadoDePrueba, puedeGanarLogros, precioDelPase, tocaPreguntar } from './pase.js'
import { clavesSuperadas, vitrinaDeGanados } from './pantallas/ganados.js'
import { mapaDeLogros } from './mapa.js'
import { sinExclusivosApagados, edicionesDelAnio } from './exclusivos.js'
import { destinosSellados, esLogroDeViajero, esSinPase } from './sello.js'
import { coleccionesDeSitio, estadoDestino, logrosVisibles, pasaporte, pendientes, recompensasQueEsperan, resumen, sitiosDeLaRuta } from './vistas.js'

/** (V97a) Los hechos que prueban que se estuvo en el lugar de una excursión (Florencia). Ningún destino los cuenta como suyos. */
const DESTINO_EXCURSION = '_excursion'
/** (V97a) A cuántos metros del centro del lugar vale la ubicación de una excursión (una ciudad, no un sitio). */
const RADIO_DE_EXCURSION_M = 8000

const CON_QUIEN = { solo: 'solo', couple: 'pareja', group: 'amigos', family: 'familia' }

/** Una parada de la ruta cuenta para los logros si es una visita de verdad (no una pausa, un rato libre, un paseo ni una parada cerrada ese día). */
function cuentaComoParada(stop) {
  return !(stop.isBreak || stop.isFreeTime || stop.isFreeWalk || stop.isZoneWalk || stop.passThrough || stop.closedThisDay)
}

/** El sitio (id del catálogo) de una parada de la ruta, por su nombre. «Coliseo (noche)» es el Coliseo. */
export function sitioDeParada(stop, catalogo) {
  const nombre = String(stop.name ?? '').replace(/\s*\((noche|por fuera)\)\s*$/i, '').trim()
  return (catalogo.places ?? []).find((p) => p.name === nombre)?.id ?? null
}

const esHora = (h) => /^\d{1,2}:\d{2}$/.test(String(h ?? ''))

/**
 * La hora a la que queda libre el viajero el día de llegada y la hora a la que tiene que salir el último día, según el motor (solo se LEEN sus funciones, no se toca el motor):
 *   - llegada: `libreDeLlegada` = la HORA ÚTIL (tanda LL, Eric 4-nov): aterrizas + 45 min para salir del aeropuerto + trayecto a la zona del alojamiento + 60 de instalarse;
 *   - vuelta: `datosDeVuelta` = la HORA DE IRSE: billete − 2 h de aeropuerto − trayecto desde la zona − 30 de maleta. Las dos cuentas son las del motor y la tarjeta (shared/arrival/horaUtil.js).
 * Devuelve { llegada, vuelta, libre_llegada_min, libre_origen, salir_min, salir_origen }; el origen es 'motor' o 'respaldo' (el motor no da la hora: sin plan de llegada, en coche, sin datos…).
 */
export function horasDelViaje(route, destino, catalogo) {
  const a = route?.answers ?? {}
  const entradaDelPlan = a.planLlegada?.entrada
  const llegada = esHora(entradaDelPlan?.hora) ? entradaDelPlan.hora : esHora(a.arrivalFlightTime) ? a.arrivalFlightTime : null
  const vuelta = esHora(a.planVuelta?.hora) ? a.planVuelta.hora : esHora(a.departureFlightTime) ? a.departureFlightTime : null
  const info = { llegadaInfo: destino.llegadaInfo ?? null }
  const zona = entradaDelPlan?.zona ?? route?.accommodationZone ?? a.accommodationZone ?? a.zona ?? null
  let libre = null
  if (llegada) libre = libreDeLlegada(catalogo, info, { hora: llegada, medio: entradaDelPlan?.medio ?? 'avion', puntoId: entradaDelPlan?.punto_id ?? a.arrivalPointId ?? null, zona })
  let salir = null
  if (vuelta && destino.llegadaInfo) {
    const d = datosDeVuelta({ modo: a.planVuelta?.medio ?? a.returnTransportOptionId ?? 'avion', hora: vuelta, puntoId: a.departurePointId ?? null, zona }, destino.llegadaInfo)
    if (d && Number.isFinite(d.horaMin) && Number.isFinite(d.margen)) salir = d.horaMin - d.margen
  }
  return { llegada, vuelta, libre_llegada_min: libre, libre_origen: llegada ? (libre != null ? 'motor' : 'respaldo') : null, salir_min: salir, salir_origen: vuelta ? (salir != null ? 'motor' : 'respaldo') : null }
}

/**
 * El viaje tal como lo necesita el cerebro: destino, fechas, con quién, y las paradas de cada día (sin «Si te sobra tiempo» ni «Cerrado este día»).
 * Devuelve null si el viaje no tiene fechas o su destino no tiene logros: ahí no se gana nada («Solo en las fechas del viaje»).
 */
export function contextoDeViaje({ id, route }, datos, catalogos, { esDuo = false } = {}) {
  const rango = route?.answers?.dateRange
  const destino = Object.values(datos.destinos).find((d) => d.destino.toLowerCase() === String(route?.destination ?? '').trim().toLowerCase())
  if (!rango?.start || !rango?.end || !destino) return null
  const catalogo = catalogos[destino.clave]
  const dias = (route.days ?? []).map((dia) => ({
    numero: dia.dayNumber,
    fecha: sumarDias(rango.start, dia.dayNumber - 1),
    paradas: (dia.stops ?? []).filter(cuentaComoParada).map((s) => {
      const sitio = sitioDeParada(s, catalogo)
      // (V4) Una parada que lleva a varios sitios de logro (Caleta y Playa de Famara…) los lleva en `sitios`; `sitio` sigue siendo el id de la parada.
      const sitios = sitio ? sitiosDeId(destino, sitio) : []
      // (V113j) Para elegir el regalo: la hora de la parada y qué da (emblema oculto de un imprescindible, gema). Salen de los datos de logros del destino; 0 consultas.
      const lista = sitios.length > 0 ? sitios : sitio ? [sitio] : []
      const imprescindible = (x) => destino.colecciones.some((c) => /imprescindibles$/.test(c.id) && c.sitios.includes(x)) || (destino.regalo_imprescindibles?.sitios ?? []).includes(x)
      return {
        stop_id: s.id,
        sitio,
        ...(sitios.length > 1 ? { sitios } : {}),
        nombre: s.name,
        hora: esHora(s.time) ? s.time : null,
        emblema_imprescindible: lista.some((x) => imprescindible(x) && destino.emblemas.some((e) => e.sitio === x)),
        gema: lista.some((x) => destino.colecciones.some((c) => c.sitios.includes(x))),
      }
    }),
  }))
  return {
    id,
    destino: destino.clave,
    inicio: rango.start,
    fin: rango.end,
    // (V117b §2) La hora de llegada de la vuelta: a esa hora el viaje ya ha terminado, aunque sea su último día.
    llegada: llegadaDeLaVuelta(route),
    // Con el Pase Dúo, el viaje es «en pareja» para los dos.
    con_quien: esDuo ? 'pareja' : (CON_QUIEN[route?.answers?.companion] ?? null),
    // Las horas del billete (si las puso) y, de ellas, cuándo queda libre el día de llegada y cuándo hay que salir el último día: las MISMAS que calcula el motor para la ruta (según
    // el aeropuerto, la estación y el medio). De ahí sale el día de prueba de HOY. Si el motor no da la hora, se usan los respaldos de data/pase/ajustes.json (`libre_origen`).
    ...horasDelViaje(route, destino, catalogo),
    // (V39) El país de ORIGEN del viaje (el de la ciudad de la que sale, que ya se guarda con el viaje): sirve para «Tu país» de quien no contestó en qué país vive.
    origen_pais: nombreDePaisIso(route?.answers?.originPlace?.countryCode),
    origen_iso: /^[A-Za-z]{2}$/.test(String(route?.answers?.originPlace?.countryCode ?? '')) ? String(route.answers.originPlace.countryCode).toUpperCase() : null,
    dias,
  }
}

/** (V36) Lo que cambia datos: al llamarlo se olvida la lectura ligera guardada (ver `cargarLigero`). */
const MUTADORES_DEL_REPO = new Set(['insertarHecho', 'deshacerHecho', 'unirFoto', 'insertarLogros', 'borrarLogros', 'guardarPrueba', 'guardarPerfil', 'marcarAnimacion', 'apuntarInvitacion', 'marcarInvitacionCumplida', 'ponerSinPase', 'guardarSuscripcion'])
/** (V36) Cuánto vale la lectura ligera de «cerca de aquí» (HOY la pide cada 75 s: así casi nunca llega a la base). */
const VIDA_LECTURA_LIGERA_MS = 30000

export function crearServicioLogros({ repo: repoBruto, datos, catalogos, ahora = () => new Date(), cobro = false, cobroSoloAdmins = false, azar = Math.random, ocultos = new Set(), esAdminDeCuenta = null, vidaLecturaLigeraMs = VIDA_LECTURA_LIGERA_MS }) {
  // (V36) La lectura ligera guardada en memoria (usuario → { en, c }). Cualquier escritura del repo la vacía.
  const lecturaLigera = new Map()
  const repo = new Proxy(repoBruto, {
    get(objetivo, nombre) {
      const valor = objetivo[nombre]
      if (typeof valor !== 'function') return valor
      // (V97a) Primeras huellas: una cuenta de administrador no cuenta ni ocupa número (en TODOS los sitios donde se pide su puesto). Solo se mira si hay algún puesto que quitar: sin él, ninguna consulta de más.
      if (nombre === 'ordenPionero' && esAdminDeCuenta) {
        return async (...args) => {
          const puestos = await valor.apply(objetivo, args)
          return Object.keys(puestos ?? {}).length > 0 && (await esAdminDeCuenta(args[0]).catch(() => false)) ? {} : puestos
        }
      }
      if (!MUTADORES_DEL_REPO.has(nombre)) return valor.bind(objetivo)
      return (...args) => {
        lecturaLigera.clear()
        const r = valor.apply(objetivo, args)
        return r && typeof r.then === 'function' ? r.finally(() => lecturaLigera.clear()) : r
      }
    },
  })
  const sitioInfo = (destino, sitio, radioSinDatos = 150) => {
    const d = datos.destinos[destino]
    const dato = d.sitios[sitio] ?? null
    const coords = coordenadasDeSitio(catalogos, destino, sitio)
    return { coords, radio_m: dato?.radio_m ?? radioSinDatos, dato, nombre: nombreDeSitio(catalogos, destino, sitio) }
  }
  /**
   * (V4) Como `sitioInfo`, pero para una parada que lleva a varios sitios (`sitios_de_parada`): con ubicación, el sitio de los que está más metido (o más cerca de su borde), y `sitioId` dice cuál;
   * sin ubicación, la parada entera (su nombre y su coordenada, con el radio mayor): vale para todos sus sitios.
   */
  const sitioInfoUbic = (destino, sitio, ubicacion, radioSinDatos = 150) => {
    const base = sitioInfo(destino, sitio, radioSinDatos)
    const todos = sitiosDeId(datos.destinos[destino], sitio)
    if (todos.length <= 1) return { ...base, sitioId: sitio }
    const infos = todos.map((s) => ({ ...sitioInfo(destino, s, radioSinDatos), sitioId: s }))
    if (!ubicacion || !Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return { ...base, radio_m: Math.max(...infos.map((i) => i.radio_m)), sitioId: null }
    // El más cercano de los que tienen su radio alrededor (como la foto sin parada); si no está en ninguno, el que tiene el borde más cerca.
    const conCoords = infos.filter((i) => i.coords).map((i) => ({ ...i, m: metros(ubicacion, i.coords) }))
    const dentro = conCoords.filter((i) => i.m <= i.radio_m)
    const mejor = (dentro.length > 0 ? dentro.sort((a, b) => a.m - b.m) : conCoords.sort((a, b) => a.m - a.radio_m - (b.m - b.radio_m)))[0]
    return mejor ? { ...base, coords: mejor.coords, radio_m: mejor.radio_m, sitioId: mejor.sitioId } : { ...base, sitioId: null }
  }
  const hoyEn = (destino) => parteLocal(ahora(), datos.destinos[destino].timezone).fecha

  /** Todo lo de una persona que hace falta para calcular. */
  /**
   * (V36) Lo MÍNIMO para «cerca de aquí» (HOY lo pide cada 75 s con la app a la vista): los viajes y lo ganado. Antes cada vuelta hacía las ~14 lecturas completas de `cargar` (hechos, EXP, pioneros, perfil,
   * referidos…) que esa respuesta ni usa; ahora son 2-5 consultas pequeñas y, mientras dura la lectura guardada, ninguna (cualquier escritura de esta instancia la vacía).
   */
  async function cargarLigero(userId) {
    const guardada = lecturaLigera.get(userId)
    if (guardada && Date.now() - guardada.en < vidaLecturaLigeraMs) return guardada.c
    const c = await cargar(userId, { ligero: true })
    lecturaLigera.set(userId, { en: Date.now(), c })
    if (lecturaLigera.size > 200) lecturaLigera.delete(lecturaLigera.keys().next().value)
    return c
  }
  /**
   * (V96) Los exclusivos apagados desde el Panel («Se puede ganar»): una lectura de app_config guardada 5 minutos en la memoria del servidor (≈ 1 lectura cada 5 min por instancia, ~60 bytes). Sin repo o sin la fila: ninguno apagado.
   */
  let apagadosEn = 0
  let apagadosLista = []
  let edicionesEn = 0
  let edicionesGuardadas = {}
  // (V96b) Si el repo sabe, las dos cosas se leen en UNA consulta y las dos memorias se llenan a la vez.
  async function leerAjustesJuntos() {
    try {
      const a = await repo.ajustesDeExclusivos()
      apagadosLista = a.apagados
      edicionesGuardadas = a.ediciones
    } catch {
      apagadosLista = []
      edicionesGuardadas = {}
    }
    apagadosEn = edicionesEn = Date.now()
  }
  async function exclusivosApagados() {
    if (typeof repo.exclusivosApagados !== 'function') return []
    if (Date.now() - apagadosEn < 5 * 60 * 1000) return apagadosLista
    if (typeof repo.ajustesDeExclusivos === 'function') {
      await leerAjustesJuntos()
      return apagadosLista
    }
    try {
      apagadosLista = await repo.exclusivosApagados()
    } catch {
      apagadosLista = []
    }
    apagadosEn = Date.now()
    return apagadosLista
  }
  /** (V96b) El destino de la edición de cada año, mezclado con el defecto (2027: Roma). Misma memoria de 5 minutos. */
  async function edicionesDelAnioGuardadas() {
    if (typeof repo.edicionesDelAnio !== 'function') return {}
    if (Date.now() - edicionesEn < 5 * 60 * 1000) return edicionesGuardadas
    if (typeof repo.ajustesDeExclusivos === 'function') {
      await leerAjustesJuntos()
      return edicionesGuardadas
    }
    try {
      edicionesGuardadas = await repo.edicionesDelAnio()
    } catch {
      edicionesGuardadas = {}
    }
    edicionesEn = Date.now()
    return edicionesGuardadas
  }
  async function edicionesDelAnioActuales() {
    return edicionesDelAnio(await edicionesDelAnioGuardadas())
  }
  /** (V96b) Cambia el destino de la edición de un año (`null` = ninguno) y refresca la memoria al momento (el Panel). */
  async function ponerEdicionDelAnio(anio, destino) {
    const nuevo = { ...(await edicionesDelAnioGuardadas()), [String(anio)]: destino ?? null }
    await repo.ponerEdicionesDelAnio(nuevo)
    edicionesGuardadas = nuevo
    edicionesEn = Date.now()
    return edicionesDelAnio(nuevo)
  }
  /** (V96) Guarda cuáles están apagados y refresca la memoria al momento (el Panel). */
  async function ponerExclusivosApagados(lista) {
    await repo.ponerExclusivosApagados(lista)
    apagadosLista = [...new Set(lista)]
    apagadosEn = Date.now()
    return apagadosLista
  }
  async function cargar(userId, { ligero = false } = {}) {
    // (V9) TODAS las lecturas a la vez, en una sola ronda (antes el perfil y los referidos esperaban a las otras seis y la invitación, a todas): cada ronda al servidor de datos son ~150-300 ms.
    // Los ajustes de los exclusivos (V96; en memoria 5 min) se piden YA, a la vez que lo demás: esperarlos al final añadía una ronda entera.
    const ajustes = (async () => [await exclusivosApagados(), await edicionesDelAnioActuales()])()
    // (V117c §1) ¿Qué viajes tienen pase? Los logros de viajero solo se dan con él. Cada vez que se carga la cuenta: la lista de pases activos (0-3 filas, ~200 bytes); con el cobro apagado, ninguna consulta.
    const paseDeLaCuenta = (async () => {
      if (ligero) return { cobro: false, pases: [] }
      const sinPase = await sinPaseDe(userId)
      const hayCobro = sinPase ? true : await cobroDe(userId)
      return { cobro: hayCobro, pases: !hayCobro || sinPase ? [] : await repo.pasesDe(userId) }
    })()
    const [hechos, filas, logros, cuenta, pionero, probador, perfil, referidos, invitador, paisVive] = await Promise.all(ligero ? [[], repo.viajesDe(userId), repo.logrosDe(userId, { ligero: true }), null, {}, null, null, [], undefined, null] : [
      repo.hechosDe(userId),
      repo.viajesDe(userId),
      repo.logrosDe(userId),
      repo.cuentaDe(userId),
      repo.ordenPionero(userId),
      repo.probadorDe(userId),
      repo.perfilDe(userId),
      repo.referidosDe ? repo.referidosDe(userId) : [],
      repo.invitadorDe ? repo.invitadorDe(userId).catch(() => undefined) : undefined,
      repo.paisViveDe ? repo.paisViveDe(userId).catch(() => null) : null, // (V39) el país que contestó (si lo contestó)
    ])
    const viajes = {}
    for (const fila of filas) {
      const ctx = contextoDeViaje(fila, datos, catalogos, { esDuo: fila.es_duo === true })
      if (ctx) viajes[fila.id] = ctx
    }
    // (V15) UN viaje compartido = UN viaje: si esta persona tiene su propia copia del viaje (mismo destino, fechas que se pisan) además del viaje compartido del que es miembro, las dos son el MISMO viaje.
    // Lo que ganó en la copia cuenta en el compartido (sus hechos y logros pasan a llevar su id) y las fechas son las del compartido (las del dueño). Antes cada una contaba por su lado: el sello de Alicia ponía
    // «09 NOV» y «5 días viajando» cuando el viaje de Eric era del 8 al 13, su pasaporte decía «aún no está» con el sello hecho y «llevas 0», y «Yo también estaba» no salía (los ids no coincidían).
    // La copia sigue pudiéndose pedir por su id (propiedad NO enumerable: no se cuenta dos veces en las listas).
    const alias = new Map()
    for (const fila of filas) {
      const ctx = viajes[fila.id]
      if (!ctx || !fila.traveler_id || fila.traveler_id !== userId) continue
      const compartido = filas.find((o) => o.id !== fila.id && o.traveler_id && o.traveler_id !== userId && viajes[o.id] && viajes[o.id].destino === ctx.destino && viajes[o.id].inicio <= ctx.fin && ctx.inicio <= viajes[o.id].fin)
      if (compartido) alias.set(fila.id, compartido.id)
    }
    for (const [copia, compartido] of alias) {
      delete viajes[copia]
      Object.defineProperty(viajes, copia, { value: viajes[compartido], enumerable: false, configurable: true })
    }
    const canon = (id) => alias.get(id) ?? id
    // (V117c §1) Lo marcado SIN pase va aparte (`sinPase`): solo cuenta para lo gratis (sello, km, países pintados) y para lo que se guarda 30 días; para todo lo demás es como si no estuviera.
    const todosCanon = alias.size ? hechos.map((h) => (alias.has(h.trip_id) ? { ...h, trip_id: canon(h.trip_id) } : h)) : hechos
    const hechosCanon = todosCanon.filter((h) => !esSinPase(h))
    const sinPase = todosCanon.filter(esSinPase)
    const logrosCanon = alias.size ? logros.map((l) => (alias.has(l.trip_id) ? { ...l, trip_id: canon(l.trip_id) } : l)) : logros
    // (V83) Los kilómetros de «La vuelta al mundo»: cada viaje EMPEZADO (aunque su destino no tenga logros) con sus km en línea recta (shared/logros/kilometros.js, la misma cuenta que el Perfil).
    // Sin leer nada nuevo: salen de las rutas que ya se han cargado arriba. La copia propia de un viaje compartido (`alias`) no cuenta dos veces.
    const hoyIso = ahora().toISOString().slice(0, 10)
    // (V86b) Cuentan los viajes ACABADOS (su último día ya pasó, o la persona lo cerró: `viajeAcabado`), no los empezados.
    // (V97a) Los km de un viaje solo cuentan con al menos 3 paradas vistas «de verdad» (ubicación cerca o foto válida): `paradasVistas` va en cada fila y `kmPorViaje` la mira. En la lectura ligera (sin hechos) no se mira.
    const vistasPorViaje = new Map()
    if (!ligero) for (const h of hechosQueCuentan(todosCanon, viajes, datos)) if (h.evPieza) { if (!vistasPorViaje.has(h.trip_id)) vistasPorViaje.set(h.trip_id, new Set()); vistasPorViaje.get(h.trip_id).add(h.stop_id ?? h.sitio) }
    // (V117b §2) Un viaje del que ya se ha llegado cuenta sus km aunque sea todavía su último día.
    const yaLlego = (id) => Boolean(viajes[id]?.llegada) && viajeTerminadoEn(viajes[id], parteLocal(ahora(), datos.destinos[viajes[id].destino]?.timezone ?? 'UTC'), '9999-12-31')
    const filasKm = filas.filter((f) => !alias.has(f.id)).map((f) => ({ id: f.id, route: f.route, ...(yaLlego(f.id) ? { cerrado: true } : {}), ...(ligero ? {} : { paradasVistas: vistasPorViaje.get(f.id)?.size ?? 0 }) }))
    const km = kmPorViaje(filasKm, hoyIso, datos.lugares ?? null)
    // (V90) Los destinos visitados en excursiones de un día (de las rutas ya cargadas: 0 consultas nuevas).
    // (V97a) Con las reglas de siempre: la fecha dentro del viaje y nunca futura, y la prueba de haber estado (ubicación cerca o foto, guardada como un hecho `_excursion` al terminar la excursión o al subir la foto).
    const pruebasDeExcursion = new Set(hechosCanon.filter((h) => h.destino === DESTINO_EXCURSION && !h.deshecho_en).map((h) => `${h.trip_id}|${h.sitio}|${String(h.stop_id).split(':')[2]}`))
    const excursiones = filasKm.flatMap((f) => visitasDeExcursion(f.route, datos.lugares ?? null).filter((x) => ligero || (viajes[f.id] && x.fecha >= viajes[f.id].inicio && x.fecha <= viajes[f.id].fin && x.fecha <= hoyIso && pruebasDeExcursion.has(`${f.id}|${x.lugar}|${x.fecha}`))).map((x) => ({ ...x, trip_id: f.id })))
    // (8C1) La EXP que ya tenía (nunca baja) y los amigos que ha invitado; (V9) y quién le invitó, ya leído.
    const [apagados, ediciones] = await ajustes
    const { cobro: hayCobro, pases } = await paseDeLaCuenta
    const conPase = (tripId) => !hayCobro || !viajes[tripId] || pases.some((x) => String(x.destino).toLowerCase() === String(viajes[tripId].destino).toLowerCase())
    const sellados = destinosSellados(cuenta?.sellos_estampados, viajes, datos)
    return { hechos: hechosCanon, sinPase, conPase, sellados, viajes, logros: logrosCanon, cuenta, pionero, probador, perfil, referidos, invitador, pais_vive: paisVive ?? null, km, excursiones, filasKm, hoyIso, exclusivos_apagados: apagados, ediciones_del_anio: ediciones }
  }
  // (V96) Un exclusivo apagado en el Panel no se gana nuevo (lo que la persona ya tenía guardado se queda).
  // (V96d) `reloj`: la hora con la que se calcula lo que depende de que un viaje haya acabado («El fotógrafo»); sin él, la de ahora.
  // (V117c §1) Sin pase en ese viaje no se conceden logros de viajero (se guardan 30 días: `guardadosDe`).
  const soloConPase = (items, c) => (c.conPase ? new Map([...items].filter(([, it]) => !esLogroDeViajero(it.logro) || it.trip_id == null || c.conPase(it.trip_id))) : items)
  const calcularCon = (c, hechos = c.hechos, pionero = c.pionero, reloj = ahora()) => soloConPase(calcularTodo(c, hechos, pionero, reloj), c)
  const calcularTodo = (c, hechos = c.hechos, pionero = c.pionero, reloj = ahora()) => sinExclusivosApagados(calcular({ datos, hechos, viajes: c.viajes, cuenta: c.cuenta, ahora: reloj, pionero, probador: aIso(c.probador), pais_vive: c.pais_vive ?? null, km: c.km ?? [], excursiones: c.excursiones ?? [] }), c.exclusivos_apagados, c.logros?.length ? new Set(aMapa(c.logros).keys()) : new Set(), c.ediciones_del_anio ?? edicionesDelAnio(null))
  const aMapa = (filas) => new Map(filas.map((f) => [clave(f.destino, f.logro, escalonDe(f)), f]))
  const aIso = (v) => (v instanceof Date ? v.toISOString() : v)
  /** Lo ganado (filas de la base) como el cerebro lo entiende: clave → { logro, escalon, destino, trip_id, en }. */
  // (V39) «Viajero nacional» era un logro sin escalones (escalón vacío) y ahora es el escalón 3 de «Tu país»: lo que alguien ya tuviera guardado se lee como el escalón 3 (no se quita ni se duplica).
  const escalonDe = (f) => (f.logro === 'viajero:viajero_nacional' && String(f.escalon) === '' ? '3' : String(f.escalon))
  const aItems = (logros) => new Map(logros.filter((f) => logroActivo(datos, f.logro)).map((f) => [clave(f.destino, f.logro, escalonDe(f)), { clave: clave(f.destino, f.logro, escalonDe(f)), logro: f.logro, escalon: escalonDe(f), destino: f.destino, trip_id: f.trip_id ?? null, en: aIso(f.ganado_en), animacion_vista: f.animacion_vista }]))

  /** Concede lo nuevo (ya calculado) guardándolo; devuelve solo lo que de verdad se ha insertado (nunca da dos veces lo mismo). */
  async function conceder(userId, nuevos, extra = {}, global = {}) {
    if (nuevos.length === 0) return []
    const filas = nuevos.map((it) => ({ logro: it.logro, escalon: it.escalon, destino: it.destino, trip_id: it.trip_id, ganado_en: it.en, ...(extra[it.clave] ?? {}), ...global }))
    const insertadas = await repo.insertarLogros(userId, filas)
    const claves = new Set(insertadas.map((f) => clave(f.destino, f.logro, f.escalon)))
    return nuevos.filter((it) => claves.has(it.clave))
  }

  /**
   * (V99b) Si entre `items` hay un exclusivo numerado SIN número y la cuenta es de administrador, `numeros.admin` = true (su chapa dice «PRUEBA»).
   * Cuándo: solo con un Primeras huellas o una Edición Cero sin número (en la práctica, administradores), al ganarlo y al abrir «Todos mis logros». Cuánto baja: 1 lectura de la cuenta en Auth (~1 KB); sin ese caso, ninguna.
   */
  async function marcarSiEsDePrueba(userId, items, numeros) {
    const sinNumero = items.some((it) => (it.logro === 'viajero:pionero' && numeros.pionero?.[it.destino] == null) || (it.logro === 'viajero:probador' && numeros.probador == null))
    if (sinNumero && esAdminDeCuenta && (await esAdminDeCuenta(userId).catch(() => false))) numeros.admin = true
    return numeros
  }

  /** Lo que hay que enseñar tras un hecho: lo nuevo, con su frase de suspense (solo la primera vez). */
  async function respuestaDeNuevos(userId, antes, despues, c, hechosDespues = c.hechos, global = {}) {
    const nuevos = diferencia(antes, despues, datos.ajustes)
    const ultima = await repo.ultimaFrase(userId)
    // (V96) El número de Primeras huellas y de Edición Cero, SOLO si lo nuevo los trae (casi nunca): el orden de llegada ya lo guarda `logro_orden_pionero`; el de Edición Cero sale del orden en que se dio (sin tabla nueva).
    // Cuándo: solo al ganar uno de los dos. Cuánto baja: 1 llamada por destino con pionero (un número) y, para Edición Cero, ≤ 50 filas de 2 columnas (~3 KB).
    const numeros = {}
    if (nuevos.some((it) => it.logro === 'viajero:pionero')) numeros.pionero = await repo.ordenPionero(userId)
    if (nuevos.some((it) => it.logro === 'viajero:probador') && typeof repo.ordenProbador === 'function') numeros.probador = await repo.ordenProbador(userId)
    await marcarSiEsDePrueba(userId, nuevos, numeros)
    const momentos = armarMomentos({ datos, nuevos, despues, antes, ultimaFrase: ultima, azar, viajes: c.viajes, catalogos, numeros })
    const frases = Object.fromEntries(momentos.filter((m) => m.tipo === 'emblema').map((m) => [m.clave, { frase: m.frase }]))
    const concedidos = await conceder(userId, nuevos, frases, global)
    const claves = new Set(concedidos.map((it) => it.clave))
    // Lo que ya estaba guardado (por ejemplo, ganado antes de que cambiaran los datos) no se enseña otra vez.
    const mostrados = momentos.filter((m) => !m.clave || claves.has(m.clave))
    // (8C1) La EXP de cada momento y si con ella se sube de nivel (la pantalla de subir de nivel llegará con Design). La EXP de las paradas vistas y de los viajes acabados,
    // que no son momentos, va delante. Nunca baja: se cuenta contra lo mayor entre lo calculado y lo que ya estaba guardado.
    const guardada = c.perfil?.exp_max ?? 0
    const total0 = expFinal(expCalculada(c, antes, c.hechos).total, guardada)
    const total1 = expFinal(expCalculada(c, despues, hechosDespues).total, guardada)
    if (total1 > guardada) await guardarMaximo(userId, total1)
    const salida = mostrados.map(({ cat: _cat, ...m }) => ({ ...m, exp: expDeMomento(datos, m) }))
    const deMomentos = salida.reduce((s, m) => s + m.exp, 0)
    let acumulado = total0 + Math.max(0, total1 - total0 - deMomentos)
    let nivelPrevio = resumenDeExp(total0, datos.exp).nivel
    let sube = resumenDeExp(acumulado, datos.exp).nivel > nivelPrevio
    nivelPrevio = resumenDeExp(acumulado, datos.exp).nivel
    for (const m of salida) {
      acumulado += m.exp
      const n = resumenDeExp(acumulado, datos.exp).nivel
      m.sube_de_nivel = n > nivelPrevio
      sube ||= m.sube_de_nivel
      nivelPrevio = n
    }
    const exp = { ganada: Math.max(0, total1 - total0), antes: resumenDeExp(total0, datos.exp), despues: resumenDeExp(total1, datos.exp), sube_de_nivel: resumenDeExp(total1, datos.exp).nivel > resumenDeExp(total0, datos.exp).nivel }
    return { nuevos: salida, exp }
  }

  /** Guarda la mayor EXP (0025). Sin la migración aplicada no se puede guardar: no es grave, la EXP se calcula igual desde los hechos. */
  async function guardarMaximo(userId, total) {
    try {
      await repo.guardarPerfil(userId, { exp_max: total })
    } catch (error) {
      console.warn('[logros] no se ha podido guardar la EXP máxima (¿falta la migración 0025?):', error.message)
    }
  }

  /** Apunta que `invitadorId` invitó a `invitadoId` (solo el primero, nunca uno mismo). Todavía no hay enlace de invitación que llame a esto: ver el informe de la 8C1. */
  async function registrarInvitacion(invitadorId, invitadoId) {
    if (!repo.apuntarInvitacion) return { ok: false, motivo: 'sin_migracion' }
    const hecho = await repo.apuntarInvitacion(invitadorId, invitadoId)
    return { ok: hecho }
  }

  /**
   * Si esta persona fue invitada y ya ha completado su primer viaje CON HOY (el viaje ha terminado y usó HOY la mitad de los días o más: `viajesConHoy`, la misma regla que el sorteo), lo apunta; en ese
   * momento el que la invitó gana sus 200 EXP (con el tope de `maximo_al_anio` amigos al año, `invitacionDaExp`) y le sale un aviso en la campana: «Ana ha hecho su primer viaje con HOY: +200 EXP».
   * Crear la cuenta NO cuenta. Idempotente: la fila se marca una sola vez y el aviso lleva una clave única por amigo.
   */
  async function resolverInvitacion(invitadoId, c) {
    if (!repo.invitadorDe) return { ok: true, cumplida: false }
    // (V9) Ya viene leído con el resto (`cargar`); solo se lee otra vez si quien llama no lo trae.
    const fila = c.invitador !== undefined ? c.invitador : await repo.invitadorDe(invitadoId)
    if (!fila || fila.viaje_acabado_en) return { ok: true, cumplida: Boolean(fila?.viaje_acabado_en) }
    const buenos = viajesConHoy({ datos, hechos: c.hechos, viajes: c.viajes, ahora: ahora() }).filter((v) => v.cumple)
    if (buenos.length === 0) return { ok: true, cumplida: false }
    await repo.marcarInvitacionCumplida(invitadoId, `${buenos[0].fin}T23:59:59Z`)
    await avisarInvitacion(fila.invitador_id, invitadoId)
    return { ok: true, cumplida: true }
  }

  /** El aviso de la campana de quien invita (una sola vez por amigo, y solo si ese amigo da EXP: del sexto del año en adelante no hay ni EXP ni aviso). */
  async function avisarInvitacion(invitadorId, invitadoId) {
    if (!repo.crearAvisoCampana || !repo.referidosDe) return false
    const referidos = await repo.referidosDe(invitadorId)
    if (!invitacionDaExp(referidos, invitadoId, datos.exp)) return false
    const nombre = repo.nombreDe ? await repo.nombreDe(invitadoId) : null
    return repo.crearAvisoCampana(invitadorId, 'amigo_viaje', `amigo:${invitadoId}`, { nombre, exp: datos.exp.invitacion.exp, invitado_id: invitadoId })
  }
  const resolverSinRomper = async (userId, c) => {
    try {
      await resolverInvitacion(userId, c)
    } catch (error) {
      console.warn('[logros] no se ha podido mirar la invitación:', error.message)
    }
  }

  /** Lo calculado ahora (de los hechos y lo ganado): total, por año y cada EXP con su fecha. */
  const expCalculada = (c, items, hechos) => calcularExp({ datos, items, hechos, viajes: c.viajes, ahora: ahora(), referidos: c.referidos ?? [], hechosDeViaje: [...hechos, ...(c.sinPase ?? [])], km: c.km ?? [], sellos: c.sellados ?? new Map() })

  /** Con lo marcado sin pase: solo para lo gratis y lo guardado. */
  const todosLosHechos = (c) => [...c.hechos, ...(c.sinPase ?? [])]

  /** (V117c §3) Los logros de viajero de un viaje que aún no se tienen (salen de lo marcado sin pase). Sin consultas. */
  const guardadosDe = (c, tripIds) => {
    const tiene = aMapa(c.logros)
    return [...calcularTodo(c, todosLosHechos(c)).values()].filter((it) => esLogroDeViajero(it.logro) && tripIds.has(it.trip_id) && !tiene.has(it.clave))
  }
  const dentroDelPlazo = (viaje) => Boolean(viaje) && hoyEn(viaje.destino) <= sumarDias(viaje.fin, datos.ajustes.plazo_reclamar_dias)

  /**
   * (V117c §3) Comprar el pase en los 30 días: lo guardado sale de golpe. Cuándo: justo tras comprar el pase y una vez al abrir la app con un viaje acabado. Consultas: una carga de la cuenta y, si hay algo, sus inserts (~1 KB).
   */
  async function soltarGuardados(userId) {
    const c = await cargar(userId)
    const viajes = new Set((c.sinPase ?? []).map((h) => h.trip_id).filter((id) => c.viajes[id] && c.conPase(id) && dentroDelPlazo(c.viajes[id])))
    const guardados = viajes.size ? guardadosDe(c, viajes) : []
    if (guardados.length === 0) return { ok: true, n: 0, nuevos: [] }
    const antes = calcularCon(c)
    for (const it of guardados) antes.delete(it.clave)
    const despues = new Map([...antes, ...guardados.map((it) => [it.clave, it])])
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c)
    return { ok: true, n: nuevos.length, nuevos, exp }
  }

  /* ── (V117c §2) El sello del pasaporte: uno por destino, para siempre ── */
  const estadoDeSello = (c, tripId) => {
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', toca: false }
    const hechos = todosLosHechos(c)
    const cumple = viajesAcabados({ datos, hechos, viajes: c.viajes, ahora: ahora() }).some((a) => a.trip_id === tripId)
    // El plazo de 30 días es para CUMPLIR (las fotos solo se pueden subir dentro de él); quien ya cumple puede estamparlo cuando quiera desde su pasaporte.
    const toca = cumple && !c.sellados.has(viaje.destino)
    const paises = new Set([...calcularTodo(c, hechos).values(), ...aItems(c.logros).values()].filter((it) => it.logro === 'pais').map((it) => it.escalon))
    const base = { ok: true, toca, destino: viaje.destino, ciudad: datos.destinos[viaje.destino].ciudad, fecha: viaje.inicio, numero_pais: Math.max(1, paises.size) }
    const ganada = datos.exp.sello_pasaporte ?? 0
    const total = expFinal(expCalculada(c, calcularCon(c), c.hechos).total, c.perfil?.exp_max ?? 0)
    return { ...base, ganada, antes: resumenDeExp(total, datos.exp), despues: resumenDeExp(total + (toca ? ganada : 0), datos.exp) }
  }
  /** Cuándo: al salir la pantalla del sello o al tocar «Estampar». Consultas: una carga de la cuenta; baja ~300 bytes. */
  async function selloDe(userId, tripId) {
    return estadoDeSello(await cargar(userId), tripId)
  }
  /** Cuándo: solo al estampar (una vez por destino en la vida). Consultas: la carga, 1 lectura y 1 escritura de `travelers` (~300 bytes). */
  async function estamparSello(userId, tripId) {
    const c = await cargar(userId)
    const r = estadoDeSello(c, tripId)
    if (!r.toca) return { ...r, ganada: 0 }
    if (typeof repo.guardarSello === 'function') await repo.guardarSello(userId, tripId, { fecha: r.fecha, en: ahora().toISOString(), destino: r.destino })
    await guardarMaximo(userId, r.despues.exp)
    return r
  }

  /** La EXP de una cuenta: lo calculado, sin bajar nunca de lo que ya tenía guardado. */
  async function expDe(userId) {
    const c = await cargar(userId)
    const calculado = expCalculada(c, calcularCon(c), c.hechos)
    const guardada = c.perfil?.exp_max ?? 0
    const total = expFinal(calculado.total, guardada)
    if (total > guardada) await guardarMaximo(userId, total)
    await resolverSinRomper(userId, c)
    // (10P) Quien ya cumple el sorteo recibe su aviso dorado ahora, aunque no abra la página del sorteo.
    await sorteoDeCuenta(userId, c).catch((error) => console.warn('[logros] sorteo:', error.message))
    return { ok: true, ...resumenDeExp(total, datos.exp), por_anio: calculado.por_anio, calculada: calculado.total, guardada_antes: guardada }
  }

  /** Lo que hace falta para decidir el sorteo de una cuenta ya cargada: cada EXP con su fecha, la EXP de ahora (nunca baja) y los viajes acabados con los días de HOY. */
  function datosDelSorteo(c) {
    const calculado = expCalculada(c, calcularCon(c), c.hechos)
    return { entradas: calculado.entradas, expActual: expFinal(calculado.total, c.perfil?.exp_max ?? 0), viajes: viajesConHoy({ datos, hechos: c.hechos, viajes: c.viajes, ahora: ahora() }) }
  }

  /**
   * El billete y la página del sorteo de una cuenta (1.6): la edición, el estado (sin_nivel · falta_viaje · dentro), lo que le falta y sus dos condiciones. El día que entra, su aviso dorado en la
   * campana («¡Ya estás en el sorteo de 2027!»): UNA sola vez (la clave del aviso es el año).
   */
  async function sorteoDeCuenta(userId, c = null) {
    // (V25) Escondido hasta que salga en las tiendas: ni billete, ni página, ni aviso dorado (el código y los datos siguen; ver sorteoVisible.js).
    if (!sorteoVisible()) return null
    const cuenta = c ?? (await cargar(userId))
    const estado = estadoDelSorteo({ tabla: datos.exp, ...datosDelSorteo(cuenta), ahora: ahora() })
    if (estado.estado === 'dentro' && repo.crearAvisoCampana) {
      try {
        // (Una sola vez: la base de datos no repite un aviso con la misma clave. Sin la 0034 aplicada no se puede crear: no rompe nada y se vuelve a intentar la próxima vez.)
        await repo.crearAvisoCampana(userId, 'sorteo', `sorteo:${estado.edicion.anio}`, { anio: estado.edicion.anio })
      } catch (error) {
        console.warn('[logros] no se ha podido crear el aviso del sorteo:', error.message)
      }
    }
    return estado
  }

  /** El sorteo de un año (el panel de Eric): quién entra, entre las cuentas dadas. Sin nombres ni correos: solo el id de cada cuenta. */
  async function sorteoDe(anio, userIds) {
    const hoy = ahora().toISOString().slice(0, 10)
    const edicion = edicionDeAnio(datos.exp, anio)
    const lista = []
    for (const id of userIds) {
      const r = entradaEnEdicion({ tabla: datos.exp, edicion, hoy, ...datosDelSorteo(await cargar(id)) })
      lista.push({ user_id: id, exp: r.exp, nivel: r.nivel, viajes_con_hoy: r.viajes_ok, entra: r.entra })
    }
    return { ok: true, anio: Number(anio), edicion: { anio: Number(edicion.anio), destino: edicion.destino ?? null, premio: edicion.premio, cierre: edicion.cierre }, cuentas: lista.length, entran: lista.filter((x) => x.entra).length, lista: lista.filter((x) => x.entra) }
  }

  /**
   * (HOY1) Lo que hay cerca de la ubicación del viajero (H8, H8b, C16, C17): sitios con algo por ganar, con la distancia al borde de su radio y qué enseñar.
   * `sitios_hoy` (nombres de las paradas de hoy, tal como las ve el móvil) manda sobre la ruta guardada, que puede ir por detrás. La ubicación no se guarda.
   */
  async function cerca(userId, { trip_id, ubicacion = null, sitios_hoy = null, en_coche = false, sitios_saltados = null }) {
    const c = await cargarLigero(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', cerca: [] }
    const hoy = hoyEn(viaje.destino)
    const deLaRuta = (viaje.dias ?? []).filter((d) => d.fecha === hoy).flatMap((d) => d.paradas.flatMap((p) => sitiosDeLaParada(p)))
    const delMovil = Array.isArray(sitios_hoy) ? sitios_hoy.map((n) => sitioDeParada({ name: String(n) }, catalogos[viaje.destino])).filter(Boolean).flatMap((s) => sitiosDeId(datos.destinos[viaje.destino], s)) : null
    const sitiosHoy = new Set(delMovil ?? deLaRuta)
    const items = aItems(c.logros)
    // (V70, V63-19) El emblema de una parada SALTADA hoy no se anuncia nunca (ni «brilla», ni «más cerca», ni «llegada»): el móvil manda los nombres de las saltadas (`sitios_saltados`) y aquí se les quita el emblema.
    // (Los pedazos de colección se quedan.) CADA CUÁNTO / CUÁNTO BAJA: igual que esta consulta (la pide el móvil con la pantalla visible); unos pocos nombres más en el cuerpo, nada más en la respuesta.
    const saltados = new Set(Array.isArray(sitios_saltados) ? sitios_saltados.map((n) => sitioDeParada({ name: String(n) }, catalogos[viaje.destino])).filter(Boolean).flatMap((s) => sitiosDeId(datos.destinos[viaje.destino], s)) : [])
    const lista = sitiosCerca({ datos, catalogos, destino: viaje.destino, ubicacion, items, sitiosHoy }).map((s) => (saltados.has(s.sitio) && s.hay_emblema ? { ...s, hay_emblema: false, emblema_nombre: null } : s))
    // (LG1) El radio de cada parada de hoy (por el nombre que mandó el móvil) para «Ya estás aquí»: el del sitio en los datos, o null (el móvil usa 150 m).
    const radios_hoy = {}
    if (Array.isArray(sitios_hoy)) {
      for (const n of sitios_hoy) {
        const s = sitioDeParada({ name: String(n) }, catalogos[viaje.destino])
        const radiosDe = s ? sitiosDeId(datos.destinos[viaje.destino], s).map((x) => datos.destinos[viaje.destino].sitios?.[x]?.radio_m).filter((x) => Number.isFinite(x) && x > 0) : []
        const r = radiosDe.length > 0 ? Math.max(...radiosDe) : null // (V4) una parada con varios sitios: el mayor de sus radios
        radios_hoy[String(n)] = Number.isFinite(r) && r > 0 ? r : null
      }
    }
    // (V95a) Los Dorados del destino (≈ 0,5 KB; salen de los datos y de lo ganado que ya se ha leído: 0 consultas más).
    return { ok: true, dorados: doradosParaElMovil(datos, viaje.destino, items), cerca: lista, radios_hoy, ...queEnsenar(lista), reto: retoDelDia({ datos, catalogos, destino: viaje.destino, items, sitiosHoy }), retos: elegirRetos(retosDelDia({ datos, catalogos, destino: viaje.destino, items, sitiosHoy, diasRuta: viaje.dias ?? [], hoyFecha: hoy, enCoche: Boolean(en_coche) })) }
  }

  /** Lo que tiene un sitio por ganar (sin decir qué emblema): para que la tarjeta del Visto sepa cuál enseñar. Solo se LEE; no cambia nada. */
  function queHayEn(c, viaje, sitio) {
    if (!sitio) return { sitio_nombre: null, hay_pedazo: false, hay_emblema: false, es_importante: false, foto_dentro: null }
    const d = datos.destinos[viaje.destino]
    const items = aItems(c.logros)
    const sitios = sitiosDeId(d, sitio) // (V4) una parada con varios sitios: lo que falte en cualquiera
    return {
      sitio_nombre: nombreDeSitio(catalogos, viaje.destino, sitio),
      hay_pedazo: sitios.some((s) => d.colecciones.some((x) => x.sitios.includes(s) && !items.get(clave(viaje.destino, 'pedazo', x.id + ':' + s)))),
      hay_emblema: sitios.some((s) => d.emblemas.some((e) => e.sitio === s && !items.get(clave(viaje.destino, 'emblema', e.id)))),
      // (V66, 2) «Guarda un recuerdo» solo sale en los sitios de «Los imprescindibles» del destino (la colección cuyo id acaba en «imprescindibles») y en las maravillas del mundo. Se lee de los datos de logros: 0 consultas a Supabase.
      es_importante: sitios.some((s) => Boolean(d.sitios?.[s]?.maravilla) || d.colecciones.some((x) => /imprescindibles$/.test(x.id) && x.sitios.includes(s))),
      foto_dentro: sitios.map((s) => d.sitios[s]?.foto_dentro).find(Boolean) ?? null,
    }
  }

  /** La hora local de un instante (o de ahora) en el destino. */
  const horaLocalDe = (destino, instante = ahora()) => parteLocal(instante, datos.destinos[destino].timezone)

  /** En qué punto está la prueba de HOY de esta cuenta: UNA por cuenta, para siempre. */
  async function pruebaDeLaCuenta(userId, c) {
    const fila = await repo.pruebaDe(userId)
    const viajes = Object.values(c.viajes)
    const hoy = viajes.length > 0 ? horaLocalDe(viajes[0].destino).fecha : ahora().toISOString().slice(0, 10)
    return { fila, prueba: estadoDePrueba({ fila, viajes, hoy, ajustes: datos.pase.ajustes }), hoy }
  }

  const gastarPrueba = (userId, viaje, fecha, prueba) =>
    repo.guardarPrueba(userId, { trip_id: viaje.id, fecha, gastada_en: ahora().toISOString(), pospuesta: false, pregunta_hecha: prueba.pregunta_hecha })

  /**
   * ¿Puede esta cuenta ganar logros ese día en ese viaje? Con `usar` (un Visto o «Cómo llegar»: usar HOY de verdad) la prueba se GASTA aquí, salvo que toque la pregunta de las 12:00.
   * `usar.minutosLocales`: la hora local del USO (la del Visto, no la de llegada); `usar.enLinea`: false si el Visto llega cuando ya ha pasado ese día: entonces no se pregunta, se gasta.
   */
  /** «Verme como viajero sin pase» (Tanda 10B, solo pruebas del administrador): la cuenta se trata como la de alguien que no ha comprado el pase. Sin la tabla o sin la función del repo, apagado. */
  const sinPaseDe = async (userId) => (typeof repo.sinPaseDe === 'function' ? Boolean(await repo.sinPaseDe(userId)) : false)

  /** (V19) ¿Se cobra a esta cuenta? Con el cobro solo para administradores (PASES_COBRO_SOLO_ADMINS), solo si es administradora; las demás, como con el cobro apagado. */
  const cobroDe = async (userId) => Boolean(cobro) && (!cobroSoloAdmins || (typeof esAdminDeCuenta === 'function' && Boolean(await esAdminDeCuenta(userId).catch(() => false))))

  async function puedeGanar(userId, c, viaje, fecha, usar = null) {
    // (V111g) «Sin pase (prueba)»: cobro puesto y sin pase, pero la prueba de HOY sigue su estado REAL (tabla `hoy_prueba`), como una cuenta nueva sin pase.
    const sinPase = await sinPaseDe(userId)
    const cobro = sinPase ? true : await cobroDe(userId)
    if (!cobro) return { puede: true, motivo: 'cobro_apagado' }
    const pases = sinPase ? [] : await repo.pasesDe(userId)
    const { prueba } = await pruebaDeLaCuenta(userId, c)
    const r = puedeGanarLogros({ cobro, destino: viaje.destino, tripId: viaje.id, fecha, pases, prueba })
    if (!r.puede || !usar || r.motivo !== 'dia_de_prueba' || r.gastada) return r
    const hayManana = diaSiguienteDePrueba(viaje, fecha) != null
    if (usar.enLinea !== false && hayManana && tocaPreguntar({ prueba, hoy: fecha, minutosLocales: usar.minutosLocales, ajustes: datos.pase.ajustes })) {
      return { puede: false, motivo: 'pregunta_medio_dia', pregunta: datos.pase.ajustes.pregunta }
    }
    await gastarPrueba(userId, viaje, fecha, prueba)
    return { puede: true, motivo: 'dia_de_prueba', gastada: true, recien_gastada: true }
  }

  /* ── Un Visto ── */
  // (V101) `ubicacion_simulada` solo llega en true si la ruta ya comprobó que es un administrador con el modo de pruebas: ese hecho se guarda con `motivo: 'modo_pruebas'` (sin exclusivos).
  async function vistoNormal(userId, { trip_id, sitio = null, nombre = null, stop_id = null, instante, ubicacion = null, recibido_en = null, modo_pruebas = false, ubicacion_simulada = false }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', mensaje: 'Este viaje no tiene fechas: los logros se ganan en las fechas del viaje.', nuevos: [] }
    // El móvil puede mandar el nombre de la parada en vez del id del catálogo: el servidor lo busca.
    if (!sitio && nombre) sitio = sitioDeParada({ name: nombre }, catalogos[viaje.destino])
    if (!sitio && !stop_id) return { ok: false, motivo: 'faltan_datos', nuevos: [] }
    const recibido = recibido_en ?? ahora().toISOString()
    const hay = queHayEn(c, viaje, sitio)
    const info = sitio ? sitioInfoUbic(viaje.destino, sitio, ubicacion) : { coords: null, radio_m: 150, nombre: stop_id }
    const e = evaluarVisto({ instante, recibidoEn: recibido, ubicacion, sitio: info, viaje, destino: datos.destinos[viaje.destino], nombreSitio: info.nombre, ajustes: datos.ajustes, modoPruebas: modo_pruebas === true })
    if (!e.cuenta) return { ok: true, cuenta: false, motivo: e.motivo, mensaje: e.mensaje, ubic: e.ubic, ...hay, nuevos: [] }
    const fecha = parteLocal(instante, datos.destinos[viaje.destino].timezone).fecha
    const elMismo = (h) => h.tipo === 'visto' && !h.deshecho_en && h.trip_id === trip_id && (stop_id ? h.stop_id === stop_id : h.sitio === sitio)
    const ya = c.hechos.find(elMismo)
    const yaSinPase = (c.sinPase ?? []).find(elMismo)
    if (ya) return { ok: true, cuenta: true, repetido: true, ubic: ya.ubic, ...hay, nuevos: [] }
    // Usar HOY de verdad (tocar [Visto]) es lo que gasta el día de prueba.
    // Cuenta la hora del Visto, no la de llegada (sin cobertura, llega más tarde). Si esa hora es de las 12:00 en adelante y es la primera vez, se hace la pregunta cuando llegue,
    // siempre que llegue el MISMO día (todavía puede contestar). Si ya ha pasado ese día, se gasta la prueba directamente.
    const loc = horaLocalDe(viaje.destino, instante)
    const enLinea = horaLocalDe(viaje.destino, recibido).fecha === fecha
    const pase = await puedeGanar(userId, c, viaje, fecha, { minutosLocales: loc.minutos, enLinea })
    if (pase.motivo === 'pregunta_medio_dia') return { ok: true, cuenta: false, motivo: 'pregunta_medio_dia', pregunta: pase.pregunta, ubic: e.ubic, ...hay, nuevos: [] }
    if (!pase.puede) {
      // (V117c §1) Sin pase se apunta igual: cuenta para el sello, los km y lo que se guarda 30 días. 1 escritura de ~200 bytes, una vez por parada.
      if (!yaSinPase) await repo.insertarHecho({ user_id: userId, trip_id, destino: viaje.destino, tipo: 'visto', sitio, stop_id, instante, recibido_en: recibido, ubic: e.ubic, valido: true, motivo: 'sin_pase', inicio: viaje.inicio, fin: viaje.fin }).catch((error) => console.warn('[logros] visto sin pase:', error.message))
      return { ok: true, cuenta: false, motivo: pase.motivo, mensaje: null, ubic: e.ubic, ...hay, nuevos: [] }
    }
    // (V117c) Con pase (o día de prueba), lo que se apuntó sin él se sustituye por el de verdad.
    if (yaSinPase) await repo.deshacerHecho(yaSinPase.id, ahora().toISOString())
    const antes = calcularCon(c)
    const fila = await repo.insertarHecho({ user_id: userId, trip_id, destino: viaje.destino, tipo: 'visto', sitio, stop_id, instante, recibido_en: recibido, ubic: e.ubic, valido: true, motivo: e.exento || ubicacion_simulada === true ? 'modo_pruebas' : e.motivo, inicio: viaje.inicio, fin: viaje.fin })
    const despues = calcularCon(c, [...c.hechos, fila], await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, [...c.hechos, fila])
    return { ok: true, cuenta: true, ubic: e.ubic, aviso: e.mensaje, sitio, ...queHayEn(c, viaje, sitio), hay_pedazo: hay.hay_pedazo && !nuevos.some((m) => m.tipo === 'suma'), nuevos, exp, id: fila.id }
  }


  /* ── (V90) Sitios únicos (Pompeya): el emblema del SITIO, llegues como llegues ── */

  /**
   * Un Visto o una foto en un sitio único. Se mira ANTES de buscar el viaje en los destinos con logros: el viaje puede ser de Roma, de Nápoles o de cualquier sitio (solo hace falta que tenga fechas
   * y que el hecho caiga en ellas). El hecho se guarda con `destino: '_unicos'` (ningún destino lo cuenta como suyo). Gana el emblema un Visto CERCA del sitio o una foto válida; una sola vez en la vida.
   * Devuelve null si el hecho no es de un sitio único (sigue el camino de siempre) o la respuesta con lo ganado.
   * Consultas a Supabase: solo cuando el hecho es de un sitio único (una excursión a Pompeya, una vez): una carga completa de la cuenta (las lecturas de siempre) y un hecho nuevo (un insert).
   */
  async function ganarUnico(userId, p) {
    let u = unicoDeNombre(datos, p.sitio) ?? unicoDeNombre(datos, p.nombre)
    if (!u && p.tipo === 'foto' && p.libre) u = unicoCercaDe(datos, p.ubicacion)
    if (!u) return null
    const c = await cargar(userId)
    const fila = (c.filasKm ?? []).find((x) => x.id === p.trip_id)
    const rango = fila?.route?.answers?.dateRange
    if (!rango?.start || !rango?.end) return null
    const viajeU = { id: p.trip_id, inicio: String(rango.start), fin: String(rango.end), destino: c.viajes[p.trip_id]?.destino ?? DESTINO_UNICOS }
    const destinoTz = { timezone: u.timezone ?? datos.unicos?.timezone_por_defecto ?? 'Europe/Rome', clave: 'roma' }
    const info = infoDeUbicacion(u)
    const recibido = p.recibido_en ?? ahora().toISOString()
    let instante
    let ubic
    let motivo = null
    if (p.tipo === 'visto') {
      const e = evaluarVisto({ instante: p.instante, recibidoEn: recibido, ubicacion: p.ubicacion, sitio: info, viaje: viajeU, destino: destinoTz, nombreSitio: u.nombre, ajustes: datos.ajustes, modoPruebas: p.modo_pruebas === true })
      if (!e.cuenta) return { ok: true, cuenta: false, motivo: e.motivo, mensaje: e.mensaje, ubic: e.ubic, unico: u.id, nuevos: [] }
      instante = p.instante
      ubic = e.ubic
      motivo = e.exento || p.ubicacion_simulada === true ? 'modo_pruebas' : e.motivo
    } else {
      const e = evaluarFoto({ origen: p.origen, tomadaEn: p.tomada_en, conCamara: p.origen === 'app' ? true : Boolean(p.con_camara), ubicacion: p.ubicacion, sitio: info, viaje: viajeU, destino: destinoTz, nombreSitio: u.nombre, recibidoEn: recibido, ajustes: datos.ajustes, modoPruebas: p.modo_pruebas === true })
      if (!e.valida) return { ok: true, valida: false, motivo: e.motivo, mensaje: e.mensaje, unico: u.id, nuevos: [] }
      instante = e.instante
      ubic = e.ubic
      motivo = e.exento || p.ubicacion_simulada === true ? 'modo_pruebas' : null
    }
    const yaLoTiene = aItems(c.logros).has(clave('*', LOGRO_UNICO, u.id))
    const repetido = c.hechos.some((h) => h.destino === DESTINO_UNICOS && h.sitio === u.id && !h.deshecho_en && h.trip_id === p.trip_id && (p.tipo === 'visto' ? h.tipo === 'visto' && h.stop_id === (p.stop_id ?? null) : false))
    if (yaLoTiene && p.tipo === 'visto') return { ok: true, cuenta: true, repetido: true, ubic, unico: u.id, nuevos: [] }
    if (repetido) return { ok: true, cuenta: true, repetido: true, ubic, unico: u.id, nuevos: [] }
    const fecha = parteLocal(instante, destinoTz.timezone).fecha
    const pase = await puedeGanar(userId, c, viajeU, fecha)
    if (!pase.puede) return { ok: true, cuenta: false, motivo: pase.motivo, unico: u.id, nuevos: [] }
    const antes = calcularCon(c)
    const filaHecho = await repo.insertarHecho({ user_id: userId, trip_id: p.trip_id, destino: DESTINO_UNICOS, tipo: p.tipo, sitio: u.id, stop_id: p.stop_id ?? null, instante, recibido_en: recibido, ubic, valido: true, motivo, origen: p.tipo === 'foto' ? p.origen : null, foto_id: p.foto_id ?? null, inicio: viajeU.inicio, fin: viajeU.fin })
    const hechos = [...c.hechos, filaHecho]
    const despues = calcularCon(c, hechos, await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, hechos)
    return { ok: true, cuenta: true, valida: true, ubic, unico: u.id, nuevos, exp, id: filaHecho.id }
  }

  /* ── (V95a) Los Dorados ── */

  /**
   * Encontrar un Dorado: solo (`modo: 'auto'`, a unos 25 m a pie o 30 en coche y con buena precisión) o con [¡Lo tengo delante!] / [¡Lo hemos visto al pasar!] (`modo: 'boton'`). Lo decide el servidor con la
   * ubicación que manda el móvil (no se guarda: solo la decisión). El hecho va con `destino: '_dorados'` y `sitio: '<destino>:<id>'`. Una vez en la vida cada uno; uno pendiente de comprobar no se gana.
   * CADA CUÁNTO: solo al encontrar un Dorado (como mucho 5 veces por destino en la vida de la cuenta). CUÁNTO: lo mismo que un Visto (una carga completa de la cuenta y un insert); la respuesta, ≈ 2 KB.
   */
  async function dorado(userId, { trip_id, id, ubicacion = null, modo = 'boton', instante = null, recibido_en = null, modo_pruebas = false }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', nuevos: [] }
    const x = doradoDeClave(datos, `${viaje.destino}:${id}`)
    if (!x || x.dorado.pendiente) return { ok: false, motivo: 'no_existe', nuevos: [] }
    const sitio = `${viaje.destino}:${x.id}`
    if (aItems(c.logros).has(clave('*', LOGRO_DORADO, sitio)) || c.hechos.some((h) => h.destino === DESTINO_DORADOS && h.sitio === sitio && !h.deshecho_en)) return { ok: true, cuenta: true, repetido: true, nuevos: [] }
    const recibido = recibido_en ?? ahora().toISOString()
    const cuando = instante ?? recibido
    const loc = horaLocalDe(viaje.destino, cuando)
    if (!loc) return { ok: false, motivo: 'faltan_datos', nuevos: [] }
    if (modo_pruebas !== true && (loc.fecha < viaje.inicio || loc.fecha > viaje.fin)) return { ok: true, cuenta: false, motivo: 'fuera_de_fechas', nuevos: [] }
    if (!ubicacion || !Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return { ok: true, cuenta: false, motivo: 'sin_ubicacion', nuevos: [] }
    const reglas = reglasDe(Boolean(x.conjunto.en_coche))
    const m = metrosEntre(ubicacion, x.dorado)
    // Solo: la distancia corta y buena precisión. Con el botón: la distancia del botón, con la holgura de lo que el móvil dice que se equivoca (como mucho la de una buena precisión).
    const cerca = modo === 'auto' ? m <= reglas.solo_m && buenaPrecision(ubicacion.precision) : m <= reglas.boton_m + Math.min(PRECISION_BUENA_M, Math.max(0, Number(ubicacion.precision) || 0))
    if (!cerca) return { ok: true, cuenta: false, motivo: 'lejos', nuevos: [] }
    const pase = await puedeGanar(userId, c, viaje, loc.fecha)
    if (!pase.puede) return { ok: true, cuenta: false, motivo: pase.motivo, nuevos: [] }
    const antes = calcularCon(c)
    const fila = await repo.insertarHecho({ user_id: userId, trip_id, destino: DESTINO_DORADOS, tipo: 'visto', sitio, stop_id: null, instante: cuando, recibido_en: recibido, ubic: 'cerca', valido: true, motivo: modo_pruebas === true ? 'modo_pruebas' : null, inicio: viaje.inicio, fin: viaje.fin })
    const hechos = [...c.hechos, fila]
    const despues = calcularCon(c, hechos, await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, hechos)
    return { ok: true, cuenta: true, nuevos, exp, id: fila.id }
  }

  /** Junta lo de un sitio único con lo del camino de siempre (un Visto a Pompeya desde un viaje de Roma puede dar las dos cosas): lo del sitio único va delante. */
  const juntarConUnico = (u, r) => {
    if (!u) return r
    if (!r || r.ok === false) return u
    return { ...r, ...(u.cuenta ? { cuenta: true, valida: true } : {}), nuevos: [...(u.nuevos ?? []), ...(r.nuevos ?? [])], exp: r.exp && u.exp ? { ...r.exp, ganada: (r.exp.ganada ?? 0) + (u.exp.ganada ?? 0), antes: u.exp.antes ?? r.exp.antes } : (r.exp ?? u.exp) }
  }
  /**
   * (V90) Terminar una excursión a un LUGAR (Florencia): ese destino cuenta como visitado al momento, sin esperar a que el viaje se sincronice (el visto trae `excursion:<id>:<fecha>:<n>` y el nombre del sitio).
   * Da el destino nuevo (y el país si es nuevo) y lo guarda. Un sitio (Pompeya) no entra aquí. Una sola vez por lugar (lo ya guardado no sale otra vez).
   * Consultas a Supabase: solo en el [He terminado] de una excursión a un lugar (una vez por excursión): una carga de la cuenta y, si hay algo nuevo, sus inserts.
   */
  /**
   * (V97a) ¿Se estuvo de verdad en el lugar de la excursión (Florencia)? Un Visto con la ubicación cerca del lugar o una foto hecha allí EL DÍA de la excursión. Fecha dentro del viaje y del plazo de 30 días, nunca futura
   * (el administrador con el «Modo viajes de prueba» queda fuera de esas fechas, como en todo lo demás), y con pase o día de prueba de HOY. Si vale, se guarda como un hecho `_excursion` (ningún destino lo cuenta como suyo;
   * es la prueba de que se estuvo) y `cargar` solo da el destino con esa prueba. Una sola prueba por viaje, lugar y día. Consultas: un insert, solo al terminar una excursión a un lugar o al subir una foto de allí.
   */
  async function pruebaDeExcursion(userId, c, { trip_id, lugar, fecha, tipo, ubicacion, instante, modo_pruebas = false }) {
    const viaje = c.viajes[trip_id]
    if (!viaje || !lugar) return false
    const stop = `excursion:${lugar.id}:${fecha}`
    if (c.hechos.some((h) => h.destino === DESTINO_EXCURSION && h.trip_id === trip_id && h.stop_id === stop && !h.deshecho_en)) return true
    if (modo_pruebas !== true) {
      if (fecha < viaje.inicio || fecha > viaje.fin || fecha > hoyEn(viaje.destino)) return false
      if (horaLocalDe(viaje.destino).fecha > sumarDias(viaje.fin, datos.ajustes.plazo_reclamar_dias)) return false
    }
    if (!ubicacion || !Number.isFinite(Number(ubicacion.lat)) || !Number.isFinite(Number(ubicacion.lng)) || !Number.isFinite(lugar.lat)) return false
    if (metros({ lat: Number(ubicacion.lat), lng: Number(ubicacion.lng) }, { lat: lugar.lat, lng: lugar.lng }) > RADIO_DE_EXCURSION_M) return false
    const pase = await puedeGanar(userId, c, viaje, fecha)
    if (!pase.puede) return false
    const fila = await repo.insertarHecho({ user_id: userId, trip_id, destino: DESTINO_EXCURSION, tipo, sitio: lugar.id, stop_id: stop, instante: instante ?? ahora().toISOString(), recibido_en: ahora().toISOString(), ubic: 'cerca', valido: true, ...(modo_pruebas === true ? { motivo: 'modo_pruebas' } : {}), origen: 'app', inicio: viaje.inicio, fin: viaje.fin })
    c.hechos = [...c.hechos, fila]
    return true
  }
  /** (V97a) Una foto hecha en el lugar de una excursión guardada del viaje, ese mismo día, prueba la excursión (igual que un Visto cerca). */
  async function excursionDeFoto(userId, p) {
    if (!datos.lugares || !p.ubicacion || !p.trip_id) return null
    const c = await cargar(userId)
    const viaje = c.viajes[p.trip_id]
    const fila = (c.filasKm ?? []).find((x) => x.id === p.trip_id)
    if (!viaje || !fila) return null
    const cuando = p.tomada_en ?? p.instante ?? ahora().toISOString()
    const fecha = parteLocal(cuando, datos.destinos[viaje.destino].timezone)?.fecha
    for (const x of visitasDeExcursion(fila.route, datos.lugares)) {
      if (x.fecha !== fecha) continue
      const lugar = lugarDeExcursion(datos.lugares, { id: x.lugar, sitios: [x.nombre] }) ?? { id: x.lugar, ...x }
      if (!(await pruebaDeExcursion(userId, c, { trip_id: p.trip_id, lugar: { ...lugar, id: x.lugar, lat: x.lat, lng: x.lng }, fecha, tipo: 'foto', ubicacion: p.ubicacion, instante: new Date(cuando).toISOString(), modo_pruebas: p.modo_pruebas === true }))) continue
      const sin = { ...c, excursiones: (c.excursiones ?? []).filter((e) => e.lugar !== x.lugar) }
      const con = { ...c, excursiones: [...sin.excursiones, { trip_id: p.trip_id, lugar: x.lugar, nombre: x.nombre, pais: x.pais, fecha: x.fecha }] }
      const { nuevos, exp } = await respuestaDeNuevos(userId, calcularCon(sin), calcularCon(con), con)
      if (nuevos.length > 0) return { ok: true, cuenta: true, nuevos, exp }
    }
    return null
  }
  async function excursionDeVisto(userId, p) {
    const m = /^excursion:([^:]+):(\d{4}-\d{2}-\d{2}):/.exec(p.stop_id ?? '')
    if (!m || !datos.lugares) return null
    const lugar = lugarDeExcursion(datos.lugares, { id: m[1], sitios: [p.nombre] })
    if (!lugar || lugar.tipo !== 'lugar') return null
    const c = await cargar(userId)
    if (!c.filasKm?.some((x) => x.id === p.trip_id)) return null
    // (V97a) Las reglas de siempre: durante la excursión, la ubicación cerca del lugar; la fecha dentro del viaje y nunca futura; con pase o día de prueba.
    if (!(await pruebaDeExcursion(userId, c, { trip_id: p.trip_id, lugar, fecha: m[2], tipo: 'visto', ubicacion: p.ubicacion, instante: p.instante, modo_pruebas: p.modo_pruebas === true }))) return null
    const sin = { ...c, excursiones: (c.excursiones ?? []).filter((x) => x.lugar !== lugar.id) }
    const con = { ...c, excursiones: [...sin.excursiones, { trip_id: p.trip_id, lugar: lugar.id, nombre: lugar.nombre, pais: lugar.pais, fecha: m[2] }] }
    const { nuevos, exp } = await respuestaDeNuevos(userId, calcularCon(sin), calcularCon(con), con)
    return nuevos.length > 0 ? { ok: true, cuenta: true, nuevos, exp } : null
  }
  /**
   * (V90 §4) LAS FOTOS DAN RECOMPENSAS CUANDO LLEGA EL DESTINO. Quien visitó Venecia en una excursión de un día (guardada en su viaje) y hizo fotos allí, cuando Venecia ya es un destino de la app recibe lo que esas fotos dan:
   * gemas, medalla y emblemas. Cada foto con ubicación se mira con la misma regla de la foto (`sitiosQueCuentaUnaFoto`) y solo vale la del DÍA de la excursión guardada (una foto sin ubicación prueba la excursión, pero no dice
   * qué sitio es: no da gemas). Avisa UNA vez («Venecia ya está en Jutrip: tus fotos del 12 de marzo te dan 3 gemas y su medalla de bronce»): el aviso va a la campana (tipo `sorpresas` con su texto: sin migración) y su clave es única por destino.
   * Queda apuntado (`excursion_fotos|<destino>`) y no se vuelve a pedir nada: 0 consultas en bucle. Los hechos nuevos llevan como «recibido» la hora de la foto (el plazo de 30 días es de quien hace el viaje, no de este reparto).
   * Se llama al abrir el pasaporte y «Todos mis logros» (cuando hay algo pendiente); sin destinos nuevos visitados en excursión, no hace nada ni lee nada.
   */
  async function fotosDeExcursionAlDestinoNuevo(userId, c = null, { forzar = false, lugares = null } = {}) {
    c ??= await cargar(userId)
    const hechas = new Set(c.logros.filter((l) => l.logro === 'excursion_fotos').map((l) => String(l.escalon)))
    // (V91 §7) `forzar` (solo desde «Subir mis fotos» de EX13c): se vuelve a mirar un destino ya apuntado, porque la persona acaba de subir las fotos de su cámara; lo ya dado no se repite.
    const pendientes = [...new Set((c.excursiones ?? []).map((x) => x.lugar))].filter((lugar) => datos.destinos[lugar] && (forzar || !hechas.has(lugar)) && (!lugares || lugares.includes(lugar)))
    const salida = []
    for (const lugar of pendientes) {
      const d = datos.destinos[lugar]
      const visitas = c.excursiones.filter((x) => x.lugar === lugar)
      const fotos = typeof repo.fotosDeViajes === 'function' ? await repo.fotosDeViajes(userId, [...new Set(visitas.map((v) => v.trip_id))]) : []
      const filas = []
      let items = aItems(c.logros)
      for (const v of visitas) {
        for (const f of fotos.filter((x) => x.trip_id === v.trip_id && x.taken_at && Number.isFinite(f_lat(x)) )) {
          if (parteLocal(f.taken_at, d.timezone)?.fecha !== v.fecha) continue
          if (c.hechos.some((h) => h.foto_id && h.foto_id === f.photo_id && h.destino === lugar)) continue
          const { sitios } = sitiosQueCuentaUnaFoto({ datos, catalogos, destino: lugar, ubicacion: { lat: Number(f.lat), lng: Number(f.lng) }, items, paradaHoy: [] })
          for (const s of sitios) {
            if (filas.some((x) => x.sitio === s && x.trip_id === v.trip_id)) continue
            filas.push(await repo.insertarHecho({ user_id: userId, trip_id: v.trip_id, destino: lugar, tipo: 'foto', sitio: s, stop_id: null, instante: new Date(f.taken_at).toISOString(), recibido_en: new Date(f.taken_at).toISOString(), ubic: 'cerca', valido: true, origen: 'app', foto_id: f.photo_id, inicio: v.fecha, fin: v.fecha }))
          }
        }
      }
      let texto = null
      let respuesta = null
      if (filas.length > 0) {
        const antes = calcularCon(c)
        const hechos = [...c.hechos, ...filas]
        const despues = calcularCon(c, hechos, await repo.ordenPionero(userId))
        const dif = diferencia(antes, despues, datos.ajustes)
        respuesta = await respuestaDeNuevos(userId, antes, despues, c, hechos)
        c.hechos = hechos
        const gemas = dif.filter((x) => x.logro === 'pedazo').length
        const sello = dif.filter((x) => x.logro === 'sello').map((x) => d.sellos.find((s) => s.id === x.escalon.split(':')[0])?.grados.find((g) => g.grado === x.escalon.split(':')[1])?.grado).filter(Boolean).pop()
        const partes = [...(gemas > 0 ? [`${gemas === 1 ? '1 gema' : `${gemas} gemas`}`] : []), ...(sello ? [`su medalla de ${sello}`] : [])]
        if (partes.length > 0) texto = `${d.ciudad} ya está en Jutrip: tus fotos del ${fechaLarga(visitas[0].fecha)} te dan ${partes.join(' y ')}`
      }
      // Apuntado: no se vuelve a mirar. El aviso lleva clave única por destino (una sola vez).
      if (!hechas.has(lugar)) {
        await repo.insertarLogros(userId, [{ logro: 'excursion_fotos', escalon: lugar, destino: GLOBAL, trip_id: visitas[0].trip_id, ganado_en: ahora().toISOString() }])
        c.logros = [...c.logros, { logro: 'excursion_fotos', escalon: lugar, destino: GLOBAL, trip_id: visitas[0].trip_id, ganado_en: ahora().toISOString() }]
        if (texto && repo.crearAvisoCampana) await repo.crearAvisoCampana(userId, 'sorpresas', `destino_fotos:${lugar}`, { texto, destino: d.ciudad, lugar })
      }
      salida.push({ lugar, texto, hechos: filas.length, nuevos: respuesta?.nuevos ?? [], exp: respuesta?.exp ?? null })
    }
    return salida
  }
  const f_lat = (x) => (x.lat == null ? NaN : Number(x.lat))
  /**
   * (V91 §7, Design «Nuevos Destinos» ND1/ND2 y «Día de excursión en HOY» EX13b/EX13c) LAS PANTALLAS DE UN DESTINO QUE LLEGA A LA APP, una vez por destino y persona. Un destino es «nuevo» con la misma regla del pasaporte
   * (añadido después de la salida de la app y hace menos de `dias_destino_nuevo` días). Si la persona ya estuvo allí:
   *   · en una excursión de un día (guardada en su viaje) con fotos con ubicación de ese día → EX13b («Tus fotos del 12 de marzo te dan 3 gemas y la medalla de bronce»);
   *   · en una excursión sin fotos con ubicación → EX13c («Ya estuviste en Venecia… Súbelas y gana sus gemas»);
   *   · en un viaje de los de siempre → ninguna pantalla;
   *   y NUNCA sale ND. Si no estuvo, ND (uno o varios a la vez: ND1 / ND2).
   * Consultas: la carga de la cuenta de siempre (y, solo si hay una excursión a un destino nuevo, las fotos de ese viaje: una consulta pequeña por viaje). El móvil lo pide como mucho UNA vez al día. Baja ~1-2 KB.
   * No guarda nada: cada pantalla se apunta al enseñarse (`destinoVisto`).
   */
  async function destinosNuevos(userId) {
    const dv = await datosParaCuenta(userId)
    const c = await cargar(userId)
    const salida = c.cuenta?.salida ?? null
    const items = aItems(c.logros)
    const vistas = new Set(c.logros.filter((l) => l.logro === 'destino_pantalla').map((l) => String(l.escalon)))
    const llegados = Object.values(dv.destinos).filter((d) => salida && String(d.anadido) > String(salida) && diasEntre(d.anadido, c.hoyIso) >= 0 && diasEntre(d.anadido, c.hoyIso) <= datos.ajustes.dias_destino_nuevo && !vistas.has(d.clave))
    const pantallas = []
    const extra = []
    for (const d of llegados) {
      const visitas = (c.excursiones ?? []).filter((x) => x.lugar === d.clave)
      if (visitas.length > 0) {
        // Ya estuvo (excursión): se reparten las recompensas de sus fotos (una sola vez) y se cuenta lo que dieron.
        const r = (await fotosDeExcursionAlDestinoNuevo(userId, c).catch(() => []))[0] ?? null
        void r
        const hechosDe = c.hechos.filter((h) => h.destino === d.clave && h.tipo === 'foto' && !h.deshecho_en)
        const misItems = calcularCon(c)
        const gemas = [...misItems.values()].filter((it) => it.logro === 'pedazo' && it.destino === d.clave).length
        const sello = d.sellos.find((s) => s.id === d.sello_principal)
        const grado = [...(sello?.grados ?? [])].reverse().find((g) => misItems.has(clave(d.clave, 'sello', `${sello.id}:${g.grado}`)))?.grado ?? null
        const idsFoto = [...new Set(hechosDe.map((h) => h.foto_id).filter(Boolean))]
        const fotos = []
        for (const id of idsFoto.slice(0, 3)) fotos.push(typeof repo.fotoUrl === 'function' ? await repo.fotoUrl(id).catch(() => null) : null)
        const v = visitas[0]
        const route = (c.filasKm ?? []).find((f) => f.id === v.trip_id)?.route
        const inicio = route?.answers?.dateRange?.start
        const numero = inicio ? diasEntre(inicio, v.fecha) + 1 : null
        const dia = numero ? (route.days ?? []).find((x) => x.dayNumber === numero) : null
        pantallas.push({ tipo: gemas > 0 ? 'ex_fotos' : 'ex_sin_fotos', destino: d.clave, ciudad: d.ciudad, pais: d.pais_defecto ?? null, fecha: v.fecha, gemas, medalla: grado, fotos: fotos.filter(Boolean), total_fotos: idsFoto.length, trip_id: v.trip_id, dia_id: dia?.id ?? null, dia_numero: numero })
      } else if (items.has(clave(GLOBAL, 'destino_nuevo', d.clave))) {
        // Ya estuvo en un viaje de los de siempre: ninguna pantalla (no es una novedad para él).
        extra.push(d.clave)
      } else {
        pantallas.push({ tipo: 'nd', destino: d.clave, ciudad: d.ciudad, pais: d.pais_defecto ?? null, colecciones: d.colecciones.length, secretos: d.emblemas.length })
      }
    }
    return { ok: true, pantallas, ya_estuvo: extra }
  }
  /** (V91 §7) Apunta que la pantalla de un destino nuevo ya se enseñó (una vez por destino y persona). Sin migración: es una fila más de logros, como `excursion_fotos`. */
  async function destinoVisto(userId, destino) {
    const d = datos.destinos[String(destino)]
    if (!d) return { ok: false, motivo: 'destino_desconocido' }
    const c = await cargar(userId)
    if (c.logros.some((l) => l.logro === 'destino_pantalla' && String(l.escalon) === d.clave)) return { ok: true, ya: true }
    await repo.insertarLogros(userId, [{ logro: 'destino_pantalla', escalon: d.clave, destino: GLOBAL, trip_id: null, ganado_en: ahora().toISOString() }])
    return { ok: true }
  }
  /** (V91 §7, EX13c) Tras [Subir mis fotos]: se vuelve a mirar ese destino con las fotos nuevas de la cámara de la persona. Devuelve lo ganado (gemas y medalla) para enseñarlo con las pantallas de siempre. */
  async function fotosDeExcursionSubidas(userId, destino) {
    const c = await cargar(userId)
    const r = await fotosDeExcursionAlDestinoNuevo(userId, c, { forzar: true, lugares: [String(destino)] })
    const x = r[0] ?? null
    return { ok: true, hechos: x?.hechos ?? 0, nuevos: x?.nuevos ?? [], exp: x?.exp ?? null }
  }
  async function visto(userId, p) {
    const u = await ganarUnico(userId, { ...p, tipo: 'visto' })
    const r = juntarConUnico(u, await vistoNormal(userId, p))
    const x = await excursionDeVisto(userId, p)
    return x ? (r && r.ok !== false ? { ...r, nuevos: [...(r.nuevos ?? []), ...x.nuevos] } : x) : r
  }
  async function foto(userId, p) {
    const u = await ganarUnico(userId, { ...p, tipo: 'foto' })
    const r = juntarConUnico(u, await fotoNormal(userId, p))
    const x = await excursionDeFoto(userId, p)
    return x ? (r && r.ok !== false ? { ...r, nuevos: [...(r.nuevos ?? []), ...x.nuevos] } : x) : r
  }

  /* ── Una foto ── */
  async function fotoNormal(userId, { trip_id, sitio = null, nombre = null, stop_id = null, libre = false, origen, tomada_en = null, con_camara = false, ubicacion = null, de_amigo = false, foto_id = null, recibido_en = null, parada_hoy = null, modo_pruebas = false, ubicacion_simulada = false }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', mensaje: 'Este viaje no tiene fechas: los logros se ganan en las fechas del viaje.', nuevos: [] }
    if (!sitio && nombre) sitio = sitioDeParada({ name: nombre }, catalogos[viaje.destino])
    // (V78) UNA SOLA REGLA para la foto SIN parada, la de la cámara de la app y la de la galería (`fotoLibre`): el servidor mira dónde se hizo la foto y qué parada le toca ahora al viajero en HOY
    // (`parada_hoy`, que manda la app) y decide qué sitios cuenta (ver `sitiosQueCuentaUnaFoto` en cerca.js). Sin ubicación devuelve `sin_ubicacion`; sin nada que ganar, `sin_logro_aqui`: la foto es válida,
    // va al álbum y no se guarda ningún hecho ni sale ningún aviso. Varias fotos de un sitio cuentan una vez (lo decide el motor).
    if (!sitio && !stop_id && libre) return fotoLibre(userId, c, viaje, { origen, tomada_en, con_camara, ubicacion, foto_id, recibido_en, parada_hoy, modo_pruebas, ubicacion_simulada })
    if (!sitio) return { ok: false, motivo: 'faltan_datos', nuevos: [] }
    const recibido = recibido_en ?? ahora().toISOString()
    // (LG1) La foto usa el radio de cada sitio; sin radio en los datos, 800 m (el Visto y «Ya estás aquí» siguen en 150).
    const info = sitioInfoUbic(viaje.destino, sitio, ubicacion, 800)
    const e = evaluarFoto({ origen, tomadaEn: tomada_en, conCamara: origen === 'app' ? true : Boolean(con_camara), ubicacion, sitio: info, viaje, destino: datos.destinos[viaje.destino], nombreSitio: info.nombre, recibidoEn: recibido, ajustes: datos.ajustes, modoPruebas: modo_pruebas === true })
    void de_amigo // (la foto de un amigo del grupo vale igual: no se mira quién la hizo)
    if (!e.valida) return { ok: true, valida: false, motivo: e.motivo, mensaje: e.mensaje, nuevos: [] }
    // Una foto de la galería se sube cuando se tiene acceso (el día de prueba o con el pase): la fecha que cuenta es la del día en que se sube («Lo de ayer también cuenta»).
    const fecha = origen === 'galeria' ? horaLocalDe(viaje.destino, recibido).fecha : parteLocal(e.instante, datos.destinos[viaje.destino].timezone).fecha
    const pase = await puedeGanar(userId, c, viaje, fecha)
    if (!pase.puede) {
      const sitioSin = info.sitioId ?? sitio
      if (!(c.sinPase ?? []).some((h) => h.tipo === 'foto' && h.trip_id === trip_id && h.sitio === sitioSin)) await repo.insertarHecho({ user_id: userId, trip_id, destino: viaje.destino, tipo: 'foto', sitio: sitioSin, stop_id, instante: e.instante, recibido_en: recibido, ubic: e.ubic, valido: true, motivo: 'sin_pase', origen, foto_id, inicio: viaje.inicio, fin: viaje.fin }).catch((error) => console.warn('[logros] foto sin pase:', error.message))
      return { ok: true, valida: true, cuenta: false, motivo: pase.motivo, nuevos: [] }
    }
    const antes = calcularCon(c)
    // (V4) Una foto con ubicación hecha en una parada que lleva a varios sitios vale para el sitio donde está (la Caleta o la Playa), no para los dos; sin ubicación, para la parada entera.
    const sitioDeLaFoto = info.sitioId ?? sitio
    const fila = await repo.insertarHecho({ user_id: userId, trip_id, destino: viaje.destino, tipo: 'foto', sitio: sitioDeLaFoto, stop_id, instante: e.instante, recibido_en: recibido, ubic: e.ubic, valido: true, ...(e.exento || ubicacion_simulada === true ? { motivo: 'modo_pruebas' } : {}), origen, foto_id, inicio: viaje.inicio, fin: viaje.fin })
    const despues = calcularCon(c, [...c.hechos, fila], await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, [...c.hechos, fila])
    return { ok: true, valida: true, cuenta: true, nuevos, exp, id: fila.id }
  }

  /**
   * (V78) Los sitios de logro de la parada que le toca AHORA al viajero en HOY, para una foto hecha ese día. `parada` = { stop_id, nombre } que manda la app; se busca en los días del viaje (con su fecha):
   * solo vale si la foto es de ESE día (una foto de la galería de otro día no tiene parada). Si el servidor no encuentra la parada por su id, se busca por su nombre y solo vale si la foto es de hoy.
   */
  function sitiosDeLaParadaDeAhora(viaje, parada, fechaDeLaFoto) {
    if (!parada || (!parada.stop_id && !parada.nombre)) return []
    const paradas = (viaje.dias ?? []).flatMap((dia) => (dia.paradas ?? []).map((p) => ({ ...p, fecha: dia.fecha })))
    const porId = parada.stop_id ? paradas.find((p) => p.stop_id === parada.stop_id) : null
    if (porId) return porId.fecha === fechaDeLaFoto ? sitiosDeLaParada(porId) : []
    if (!parada.nombre || fechaDeLaFoto !== hoyEn(viaje.destino)) return []
    const id = sitioDeParada({ name: parada.nombre }, catalogos[viaje.destino])
    return id ? sitiosDeId(datos.destinos[viaje.destino], id) : []
  }

  /**
   * (V78) Una foto SIN parada (cámara de la app o galería, `libre`): cuenta para los sitios que decide `sitiosQueCuentaUnaFoto`. Se guarda un hecho por sitio (ubic 'cerca'). Devuelve `sitios`: los sitios donde cuenta
   * y, si no gana nada, `sin_logro_aqui` (con `ya_ganado: true` si estaba en un sitio con logro pero ya lo tenía todo).
   */
  async function fotoLibre(userId, c, viaje, { origen, tomada_en, con_camara, ubicacion, foto_id, recibido_en, parada_hoy, modo_pruebas = false, ubicacion_simulada = false }) {
    const recibido = recibido_en ?? ahora().toISOString()
    const destinoDatos = datos.destinos[viaje.destino]
    const sinSitio = { coords: null, radio_m: 150 }
    const e = evaluarFoto({ origen, tomadaEn: tomada_en, conCamara: origen === 'app' ? true : Boolean(con_camara), ubicacion, sitio: sinSitio, viaje, destino: destinoDatos, nombreSitio: '', recibidoEn: recibido, ajustes: datos.ajustes, modoPruebas: modo_pruebas === true })
    if (!e.valida) return { ok: true, valida: false, motivo: e.motivo, mensaje: e.mensaje, nuevos: [] }
    const tiene = ubicacion && Number.isFinite(ubicacion.lat) && Number.isFinite(ubicacion.lng)
    if (!tiene) return { ok: true, valida: true, cuenta: false, motivo: 'sin_ubicacion', instante: e.instante, nuevos: [] }
    // La fecha de la foto: la de la cámara de la app es la de su hora; la de la galería, la del día en que se sube («Lo de ayer también cuenta»).
    const fechaDeLaFoto = parteLocal(e.instante, destinoDatos.timezone).fecha
    const fecha = origen === 'galeria' ? horaLocalDe(viaje.destino, recibido).fecha : fechaDeLaFoto
    const { sitios: ids, posibles } = sitiosQueCuentaUnaFoto({ datos, catalogos, destino: viaje.destino, ubicacion, items: aItems(c.logros), paradaHoy: sitiosDeLaParadaDeAhora(viaje, parada_hoy, fechaDeLaFoto) })
    if (ids.length === 0) return { ok: true, valida: true, cuenta: false, motivo: 'sin_logro_aqui', ...(posibles.length > 0 ? { ya_ganado: true } : {}), instante: e.instante, nuevos: [] }
    const pase = await puedeGanar(userId, c, viaje, fecha)
    if (!pase.puede) {
      // (V117c §1) La foto sin pase prueba que se estuvo: se apunta una vez por sitio y viaje.
      for (const s of ids) if (!(c.sinPase ?? []).some((h) => h.tipo === 'foto' && h.trip_id === viaje.id && h.sitio === s)) await repo.insertarHecho({ user_id: userId, trip_id: viaje.id, destino: viaje.destino, tipo: 'foto', sitio: s, stop_id: null, instante: e.instante, recibido_en: recibido, ubic: 'cerca', valido: true, motivo: 'sin_pase', origen, foto_id, inicio: viaje.inicio, fin: viaje.fin }).catch((error) => console.warn('[logros] foto sin pase:', error.message))
      return { ok: true, valida: true, cuenta: false, motivo: pase.motivo, instante: e.instante, nuevos: [] }
    }
    const antes = calcularCon(c)
    const filas = []
    for (const s of ids) filas.push(await repo.insertarHecho({ user_id: userId, trip_id: viaje.id, destino: viaje.destino, tipo: 'foto', sitio: s, stop_id: null, instante: e.instante, recibido_en: recibido, ubic: 'cerca', valido: true, ...(e.exento || ubicacion_simulada === true ? { motivo: 'modo_pruebas' } : {}), origen, foto_id: foto_id ?? null, inicio: viaje.inicio, fin: viaje.fin }))
    const despues = calcularCon(c, [...c.hechos, ...filas], await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, [...c.hechos, ...filas])
    return { ok: true, valida: true, cuenta: true, instante: e.instante, sitios: ids.map((s) => ({ sitio: s, nombre: nombreDeSitio(catalogos, viaje.destino, s) })), nuevos, exp, id: filas[0]?.id }
  }

  /* ── (V7) «Yo también estaba» ── */

  /**
   * Lo que un compañero del viaje ha ganado y esta persona aún no tiene (pedazos y emblemas ocultos de sitios), para «Yo también estaba». Reglas (Eric):
   *   · SOLO cuando el viaje ya ha terminado (y dentro del plazo de 30 días): durante el viaje, nada;
   *   · miembros del viaje compartido, entraran cuando entraran (V15, Eric 18-nov: antes se dejaba fuera a quien se unió tras el último día, y por eso no salía entre dos compañeros que se unieron al compartir el viaje ya acabado); sigue valiendo solo dentro del plazo;
   *   · solo lo ganado en ese viaje por una foto, un Visto o la galería (nunca lo que el compañero ganó a su vez con «Yo también estaba»);
   *   · solo si esta persona NO tiene ya ese sitio (ni el pedazo ni el emblema que falten).
   * Devuelve `{ ok, pendientes: [{ sitio, nombre, de, de_nombre, falta, colecciones, emblema, foto_url, instante }], sin_pase }`.
   */
  async function companeroPendientes(userId, tripId, c0 = null, traza = null) {
    // `traza`: (V15b) si es una lista, se van apuntando los pasos que da el servidor (para el panel de diagnóstico: en qué paso se queda vacío).
    const paso = (t) => { if (Array.isArray(traza)) traza.push(t) }
    const c = c0 ?? (await cargar(userId))
    const corto = (x) => String(x ?? '').slice(0, 8)
    paso(`1. viaje pedido: ${tripId || '(vacío)'}`)
    paso(`2. viajes que ve el servidor para esta cuenta: ${Object.entries(c.viajes).map(([k, v]) => `${corto(k)} ${v.destino} ${v.inicio}→${v.fin}`).join(' | ') || '(ninguno)'}${Object.getOwnPropertyNames(c.viajes).filter((k) => !(k in Object.fromEntries(Object.entries(c.viajes)))).length ? ` | copias unidas al compartido: ${Object.getOwnPropertyNames(c.viajes).filter((k) => !Object.keys(c.viajes).includes(k)).map(corto).join(',')}` : ''}`)
    const viaje = c.viajes[tripId]
    if (!viaje || typeof repo.miembrosDe !== 'function') {
      paso('3. SE QUEDA VACÍO AQUÍ: el servidor no encuentra ese viaje entre los de esta cuenta (viaje_sin_fechas): el id que manda la app no es el de ninguno de sus viajes con fechas y destino de logros')
      return { ok: false, motivo: 'viaje_sin_fechas', pendientes: [] }
    }
    paso(`3. viaje usado: ${corto(viaje.id)} (${viaje.destino}) ${viaje.inicio}→${viaje.fin}`)
    const hoy = hoyEn(viaje.destino)
    paso(`4. hoy en el destino: ${hoy}; plazo: del ${sumarDias(viaje.fin, 1)} al ${sumarDias(viaje.fin, datos.ajustes.plazo_reclamar_dias)}`)
    if (hoy <= viaje.fin || hoy > sumarDias(viaje.fin, datos.ajustes.plazo_reclamar_dias)) {
      paso('5. SE QUEDA VACÍO AQUÍ: hoy está FUERA del plazo (solo sale cuando el viaje ha terminado y dentro de los días de plazo)')
      return { ok: true, pendientes: [], fuera_de_fechas: true, sin_pase: false }
    }
    // (V15) Si piden la COPIA propia del viaje, se trabaja con el viaje compartido al que equivale (su id manda para los miembros y lo ganado).
    const tid = viaje.id ?? tripId
    const miembros = await repo.miembrosDe(tid)
    const yo = miembros.find((m) => m.user_id === userId)
    const alDia = () => true // (V15) ya no importa cuándo se unió: cuenta cualquier miembro dentro del plazo
    paso(`5. miembros de ${corto(tid)}: ${miembros.map((m) => `${corto(m.user_id)}${m.desde ? ` (desde ${String(m.desde).slice(0, 10)})` : ' (dueño)'}`).join(', ') || '(ninguno)'}; yo = ${corto(userId)}`)
    if (!yo) {
      paso('6. SE QUEDA VACÍO AQUÍ: esta cuenta no figura como miembro de ese viaje en el servidor')
      return { ok: true, pendientes: [], sin_pase: false }
    }
    const d = datos.destinos[viaje.destino]
    const mios = aItems(c.logros)
    const por = new Map()
    for (const m of miembros.filter((x) => x.user_id !== userId && alDia(x))) {
      // (V15) Lo del compañero cuenta si es de ESTE viaje o, si lo guardó con otro id del mismo viaje (su propia copia), si es del mismo destino y de los días del viaje (con un día de margen).
      const enElViaje = (cuando) => {
        const dia = String(cuando ?? '').slice(0, 10)
        return dia >= sumarDias(viaje.inicio, -1) && dia <= sumarDias(viaje.fin, 1)
      }
      const logros = (await repo.logrosDe(m.user_id)).filter((l) => (l.trip_id === tid || (l.destino === viaje.destino && enElViaje(l.ganado_en))) && l.destino === viaje.destino && l.detalle?.origen !== 'companero')
      const hechos = (await repo.hechosDe(m.user_id)).filter((h) => (h.trip_id === tid || (h.destino === viaje.destino && enElViaje(h.instante))) && !esSinPase(h) && h.motivo !== 'companero')
      paso(`6. compañero ${corto(m.user_id)}: ${logros.length} logros y ${hechos.length} hechos de este viaje (por id de viaje o por destino y días)`)
      const ganados = new Map()
      const de = (s) => {
        if (!ganados.has(s)) ganados.set(s, { colecciones: new Set(), emblema: false })
        return ganados.get(s)
      }
      for (const l of logros) {
        if (l.logro === 'pedazo') {
          const [col, sitio] = String(l.escalon).split(':')
          if (sitio) de(sitio).colecciones.add(col)
        } else if (l.logro === 'emblema') {
          const e = d.emblemas.find((x) => x.id === l.escalon)
          if (e?.sitio) de(e.sitio).emblema = true
        }
      }
      for (const [sitio, g] of ganados) {
        const faltan = []
        const colsFaltan = [...g.colecciones].filter((col) => !mios.has(clave(viaje.destino, 'pedazo', `${col}:${sitio}`)))
        if (colsFaltan.length > 0) faltan.push('pedazo')
        const em = d.emblemas.find((x) => x.sitio === sitio)
        if (g.emblema && em && !mios.has(clave(viaje.destino, 'emblema', em.id))) faltan.push('emblema')
        if (faltan.length === 0 || por.has(sitio)) continue
        const delSitio = hechos.filter((h) => sitiosDeId(d, h.sitio).includes(sitio))
        const hecho = delSitio.filter((h) => h.tipo === 'foto').sort((a, b) => new Date(a.instante) - new Date(b.instante))[0] ?? delSitio[0] ?? null
        // (V16, decisión de Eric) NUNCA la foto del compañero (no se guarda en tu cuenta): la app enseña la foto del sitio de nuestros datos. Ni `repo.fotoUrl` ni direcciones firmadas de fotos de otra cuenta.
        const foto_url = null
        por.set(sitio, { sitio, nombre: nombreDeSitio(catalogos, viaje.destino, sitio), de: m.user_id, de_nombre: null, falta: faltan, colecciones: colsFaltan.map((col) => d.colecciones.find((x) => x.id === col)?.nombre ?? col), emblema: faltan.includes('emblema'), foto_url, instante: hecho?.instante ?? null })
      }
    }
    const lista = [...por.values()]
    if (lista.length > 0 && typeof repo.nombresDe === 'function') {
      const nombres = await repo.nombresDe([...new Set(lista.map((p) => p.de))])
      for (const p of lista) p.de_nombre = nombres.get(p.de) ?? null
    }
    const pase = await puedeGanar(userId, c, viaje, hoy)
    paso(`7. ya tengo ${mios.size} cosas; pendientes que salen: ${lista.map((p) => p.sitio).join(', ') || 'NINGUNA'}${lista.length === 0 ? ' (SE QUEDA VACÍO AQUÍ: nada de lo del compañero me falta, o el compañero no tiene nada de este viaje)' : ''}; pase: ${pase.puede ? 'puede ganar' : `NO (${pase.motivo})`}`)
    return { ok: true, pendientes: lista, sin_pase: !pase.puede, ciudad: d.ciudad }
  }

  /** «Yo también estaba»: gana, con su propio momento, lo que el compañero consiguió (`sitios` = ids, o 'todos'). El origen queda apuntado como «compañero» (hecho con motivo 'companero' y `detalle.origen` del logro). */
  async function yoTambien(userId, { trip_id, sitios = 'todos' }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas', nuevos: [] }
    const pr = await companeroPendientes(userId, trip_id, c)
    const elegidos = sitios === 'todos' ? pr.pendientes : pr.pendientes.filter((p) => (Array.isArray(sitios) ? sitios : [sitios]).includes(p.sitio))
    if (elegidos.length === 0) return { ok: true, cuenta: false, motivo: 'nada_pendiente', nuevos: [] }
    const pase = await puedeGanar(userId, c, viaje, hoyEn(viaje.destino))
    if (!pase.puede) return { ok: true, cuenta: false, motivo: pase.motivo, nuevos: [] }
    const antes = calcularCon(c)
    const filas = []
    for (const p of elegidos) {
      filas.push(await repo.insertarHecho({ user_id: userId, trip_id, destino: viaje.destino, tipo: 'foto', sitio: p.sitio, stop_id: null, instante: p.instante ?? new Date(`${viaje.inicio}T12:00:00Z`).toISOString(), recibido_en: ahora().toISOString(), ubic: 'cerca', valido: true, motivo: 'companero', origen: 'galeria', foto_id: null, inicio: viaje.inicio, fin: viaje.fin }))
    }
    const despues = calcularCon(c, [...c.hechos, ...filas], await repo.ordenPionero(userId))
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c, [...c.hechos, ...filas], { detalle: { origen: 'companero' } })
    return { ok: true, cuenta: true, sitios: elegidos.map((p) => ({ sitio: p.sitio, nombre: p.nombre })), nuevos, exp }
  }

  /* ── El pase y la prueba de HOY ── */

  /** Lo que necesita HOY para saber qué enseñar: si puede usarse, y si no, la tarjeta del pase (la pantalla 12 de Design, sin alertas). */
  async function estadoDelPase(userId, tripId = null) {
    // (V111g) Con «Verme como viajero sin pase» encendido: cobro puesto y sin pase (lo de pago, cerrado; la tarjeta del pase, abierta), pero la prueba de HOY sigue su estado REAL
    // (`hoy_prueba`): pendiente si no se ha usado, gastada si sí (antes salía siempre gastada y Eric nunca veía el regalo). El día de prueba solo abre HOY (V110e). Consultas: las de siempre, 0 nuevas.
    const sinPase = await sinPaseDe(userId)
    const cobro = sinPase ? true : await cobroDe(userId)
    const c = await cargar(userId)
    const viaje = tripId ? c.viajes[tripId] : null
    const pases = sinPase ? [] : await repo.pasesDe(userId)
    const { prueba } = await pruebaDeLaCuenta(userId, c)
    const hoy = viaje ? horaLocalDe(viaje.destino).fecha : null
    const acceso = viaje ? puedeGanarLogros({ cobro, destino: viaje.destino, tripId: viaje.id, fecha: hoy, pases, prueba }) : { puede: !cobro, motivo: cobro ? 'sin_viaje' : 'cobro_apagado' }
    return {
      ok: true,
      cobro,
      ...(sinPase ? { sin_pase_prueba: true } : {}),
      pases: pases.map((p) => ({ id: p.id, destino: p.destino, tipo: p.tipo })),
      prueba: { estado: prueba.estado, trip_id: prueba.trip_id ?? null, fecha: prueba.fecha ?? null, motivo: prueba.motivo ?? null, ya_usada: prueba.estado === 'gastada' },
      hoy: { puede: acceso.puede, motivo: acceso.motivo, tarjeta: acceso.puede ? null : 'pase' },
      precios: datos.pase.precios,
    }
  }

  /**
   * (V130d §1) ¿ALGUIEN de este viaje tiene el pase de su destino? (La ruta es compartida: con uno basta para preparar el último día.) Solo lo puede preguntar quien está en el viaje.
   * CADA CUÁNTO: solo al poner la vuelta con el último día vacío y sin pase propio. CUÁNTO BAJA: el viaje y sus miembros (~0,5 KB) y los pases de cada uno (~0,2 KB por persona).
   */
  async function paseDelViaje(userId, tripId) {
    if (!(await cobroDe(userId))) return { ok: true, con_pase: true }
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: true, con_pase: false }
    const miembros = await repo.miembrosDe(tripId)
    for (const m of miembros) {
      const pases = await repo.pasesDe(m.user_id)
      if (pases.some((p) => String(p.destino).toLowerCase() === String(viaje.destino).toLowerCase())) return { ok: true, con_pase: true }
    }
    return { ok: true, con_pase: false }
  }

  /**
   * (V113j) El regalo del día de prueba de un viaje, para la notificación al móvil: { fecha, primer_dia } si a esta cuenta le toca (cobro puesto, sin pase de ese destino y prueba sin usar en ESTE viaje); si no, null.
   * CADA CUÁNTO: solo cuando toca mandar esa notificación (una vez por viaje, 3 días antes). CUÁNTO BAJA: la carga normal de logros de esa cuenta (30-60 KB, como un resumen).
   */
  async function regaloDe(userId, tripId) {
    const sinPase = await sinPaseDe(userId)
    if (!(sinPase ? true : await cobroDe(userId))) return null
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return null
    if (!sinPase && (await repo.pasesDe(userId)).some((p) => String(p.destino).toLowerCase() === String(viaje.destino).toLowerCase())) return null
    const { prueba } = await pruebaDeLaCuenta(userId, c)
    if (prueba.estado !== 'pendiente' || (prueba.trip_id && prueba.trip_id !== tripId) || !prueba.fecha) return null
    return { fecha: prueba.fecha, primer_dia: prueba.fecha === viaje.inicio }
  }

  /**
   * (V113k) Cuántos emblemas EXCLUSIVOS (Viajero fundador, Edición Cero, Primeras huellas, la edición del año) tiene esta cuenta ganados y SIN ver en la app, para la notificación «Has ganado un emblema exclusivo». Los de la persona valen
   * en cualquier viaje; los de un destino, solo en ese viaje. CADA CUÁNTO: solo cuando toca mandar esa notificación (una vez por viaje). CUÁNTO BAJA: la carga normal de logros de esa cuenta (30-60 KB).
   */
  async function exclusivosPorVer(userId, tripId) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return 0
    const suyos = new Set(['viajero:fundador', 'viajero:probador', 'viajero:pionero', 'viajero:edicion_anio'])
    return c.logros.filter((f) => suyos.has(f.logro) && f.animacion_vista === false && (f.destino === GLOBAL || f.destino === viaje.destino)).length
  }

  /** Usar HOY de verdad sin tocar [Visto]: «Cómo llegar». Gasta la prueba (o pregunta lo de las 12:00). */
  async function usarHoy(userId, { trip_id, motivo = 'como_llegar' }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const loc = horaLocalDe(viaje.destino)
    const r = await puedeGanar(userId, c, viaje, loc.fecha, { minutosLocales: loc.minutos })
    if (r.motivo === 'pregunta_medio_dia') return { ok: true, acceso: false, motivo: r.motivo, pregunta: r.pregunta }
    return { ok: true, acceso: r.puede, motivo: r.motivo, uso: motivo, tarjeta: r.puede ? null : 'pase' }
  }

  /** La respuesta a «Te queda medio día…»: [Hoy] gasta la prueba hoy; [Mañana] la pasa al día siguiente (si queda alguno). Se pregunta una sola vez. */
  async function responderPrueba(userId, { trip_id, respuesta }) {
    const c = await cargar(userId)
    const viaje = c.viajes[trip_id]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const { prueba } = await pruebaDeLaCuenta(userId, c)
    const hoy = horaLocalDe(viaje.destino).fecha
    if (prueba.estado !== 'pendiente' || prueba.trip_id !== trip_id || prueba.fecha !== hoy) return { ok: false, motivo: 'no_hay_pregunta' }
    if (prueba.pregunta_hecha) return { ok: false, motivo: 'ya_respondida' }
    if (respuesta === 'hoy') {
      await repo.guardarPrueba(userId, { trip_id, fecha: hoy, gastada_en: ahora().toISOString(), pospuesta: false, pregunta_hecha: true })
      return { ok: true, respuesta, prueba: { estado: 'gastada', fecha: hoy }, reenviar_vistos: true }
    }
    if (respuesta === 'manana') {
      const siguiente = diaSiguienteDePrueba(viaje, hoy)
      if (!siguiente) return { ok: false, motivo: 'no_hay_manana' }
      await repo.guardarPrueba(userId, { trip_id, fecha: siguiente, gastada_en: null, pospuesta: true, pregunta_hecha: true })
      return { ok: true, respuesta, prueba: { estado: 'pendiente', fecha: siguiente }, lo_de_hoy: 'Lo de hoy se gana mañana con «Lo de ayer también cuenta», con las fotos de la galería.' }
    }
    return { ok: false, motivo: 'respuesta_rara' }
  }

  /** El precio de un pase y quién lo paga (todo el que compra). */
  function precioDe(plan, personas) {
    const p = precioDelPase(datos.pase.precios, plan, personas)
    return p ? { ok: true, ...p, paga: 'el_que_compra' } : { ok: false, motivo: 'plan_raro' }
  }

  /* ── Deshacer ── */
  async function deshacer(userId, { trip_id, sitio = null, stop_id = null }) {
    const c = await cargar(userId)
    const elMismo = (x) => x.tipo === 'visto' && !x.deshecho_en && x.trip_id === trip_id && (stop_id ? x.stop_id === stop_id : x.sitio === sitio)
    const h = c.hechos.find(elMismo)
    if (!h) {
      const sinPase = (c.sinPase ?? []).find(elMismo)
      if (sinPase) await repo.deshacerHecho(sinPase.id, ahora().toISOString())
      return { ok: true, nada: true, quitados: [] }
    }
    // Con una foto ya no se quita nunca: lo ganado con una foto se queda.
    const hayFoto = c.hechos.some((x) => x.tipo === 'foto' && !x.deshecho_en && x.trip_id === trip_id && x.sitio && x.sitio === h.sitio)
    if (hayFoto) return { ok: false, motivo: 'con_foto', mensaje: 'Esta parada ya tiene una foto: lo ganado con ella se queda.', quitados: [] }
    const antes = calcularCon(c)
    await repo.deshacerHecho(h.id, ahora().toISOString())
    const despues = calcularCon(c, c.hechos.filter((x) => x.id !== h.id))
    const quitados = [...antes.values()].filter((it) => !despues.has(it.clave))
    await repo.borrarLogros(userId, quitados.map((it) => ({ destino: it.destino, logro: it.logro, escalon: it.escalon })))
    return { ok: true, quitados: quitados.map((it) => ({ clave: it.clave, logro: it.logro, escalon: it.escalon, destino: it.destino })) }
  }

  /* ── Volver a calcular todo desde los hechos ── */
  /**
   * (V86b) «LA VUELTA AL MUNDO» SE GANA AL ACABAR EL VIAJE: el móvil avisa de que este viaje ha acabado ([Cerrar mi viaje], el resumen que sale solo a las 2 h de la vuelta, o su último día ya pasado) y aquí se cuenta
   * ese viaje en los km. Si con él se llega a una meta, vuelven sus momentos (la pantalla de logro, que sale justo antes del Resumen del viaje). `antes` = los km SIN ese viaje; `despues` = CON él. Lo ya concedido no se repite.
   * `cerrado`: la persona lo cerró aunque su último día aún no haya pasado (cuenta igual).
   */
  async function viajeAcabado(userId, { trip_id, cerrado = false }) {
    const c = await cargar(userId)
    if (!c.viajes[trip_id]) return { ok: false, motivo: 'viaje_sin_fechas', nuevos: [] }
    const sinEste = kmPorViaje(c.filasKm.filter((f) => f.id !== trip_id), c.hoyIso)
    const conEste = kmPorViaje(c.filasKm.map((f) => (f.id === trip_id ? { ...f, cerrado: cerrado === true } : f)), c.hoyIso)
    // (V96d) «Antes» se calcula con el viaje TODAVÍA sin acabar (su último día a mediodía): lo que se gana al acabar el viaje («El fotógrafo», que mira que ya haya pasado su último día) sale ahora, en la diferencia.
    // Antes salía en los dos cálculos y no era «nuevo» nunca: no se daba. Si el viaje se cerró a mano antes de su último día, los dos relojes coinciden y no cambia nada.
    const viaje = c.viajes[trip_id]
    const finDelViaje = new Date(`${viaje.fin}T12:00:00Z`)
    // (V117b) Con la hora de llegada, el viaje puede haber terminado ya el último día por la mañana: «antes» se mira la víspera.
    const relojDeAntes = viaje.llegada ? new Date(finDelViaje.getTime() - 86400000) : finDelViaje < ahora() ? finDelViaje : ahora()
    const antes = calcularCon({ ...c, km: sinEste }, c.hechos, c.pionero, relojDeAntes)
    const despues = calcularCon({ ...c, km: conEste })
    const { nuevos, exp } = await respuestaDeNuevos(userId, antes, despues, c)
    return { ok: true, nuevos, exp, secuencia: tramosDeLaSecuencia(nuevos, exp) }
  }
  /**
   * (V117b §2e) Qué EXP da cada pantalla de la secuencia final (resumen → vuelta al mundo → «¡Tu colección crece!»), para que la subida de nivel salga JUSTO DESPUÉS de la suya. Sin consultas.
   */
  function tramosDeLaSecuencia(nuevos, exp) {
    if (!exp || !(exp.ganada > 0)) return null
    const suma = (es) => nuevos.filter(es).reduce((s, m) => s + (m.exp ?? 0), 0)
    const esVuelta = (m) => m.tipo === 'viajero' && m.logro === 'vuelta_al_mundo'
    const EXCLUSIVOS = ['fundador', 'probador', 'pionero', 'edicion_anio']
    const vuelta = suma(esVuelta)
    const coleccion = suma((m) => !esVuelta(m) && (m.tipo === 'pais' || m.tipo === 'destino_nuevo' || m.tipo === 'continente' || (m.tipo === 'viajero' && !EXCLUSIVOS.includes(m.logro))))
    const resumen = Math.max(0, exp.ganada - vuelta - coleccion)
    let total = exp.antes.exp
    const tramo = (n) => {
      const antes = resumenDeExp(total, datos.exp)
      total += n
      return { antes, despues: resumenDeExp(total, datos.exp) }
    }
    return { resumen: tramo(resumen), vuelta: tramo(vuelta), coleccion: tramo(coleccion) }
  }
  async function recalcular(userId, { aplicar = true } = {}) {
    const c = await cargar(userId)
    const calculado = calcularCon(c)
    const guardado = aMapa(c.logros)
    const faltan = [...calculado.values()].filter((it) => !guardado.has(it.clave))
    const sobran = [...guardado.values()].filter((f) => !calculado.has(clave(f.destino, f.logro, escalonDe(f))) && f.logro !== 'viajero:probador')
    // Solo se añade lo que falta; lo que sobra se enseña (por ejemplo, si cambian los datos) pero no se quita solo.
    const puestos = aplicar ? await conceder(userId, faltan) : []
    return { faltan: faltan.map((it) => it.clave), puestos: puestos.map((it) => it.clave), sobran: sobran.map((f) => clave(f.destino, f.logro, f.escalon)) }
  }

  /* ── Lo que enseñan las pantallas ── */
  /**
   * (V91 §6) «Tu primer día»: lo que se puede ganar en este viaje (ver `primerDia.js`). Consulta: UNA carga de la cuenta (la de siempre) y SOLO cuando la pantalla va a salir (una vez por viaje; el móvil la apunta). Baja ~1 KB.
   */
  async function primerDia(userId, tripId) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const fila = (c.filasKm ?? []).find((x) => x.id === tripId)
    const kmAntes = kmPorViaje((c.filasKm ?? []).filter((f) => f.id !== tripId), c.hoyIso, datos.lugares ?? null).reduce((s, v) => s + v.km, 0)
    // (V111j) Lo que ya tiene la cuenta SIN este viaje (países, destinos, capitales: la misma cuenta que «¡Tu colección crece!»), los exclusivos que se pueden ganar y las plazas que quedan de «Primeras huellas».
    // Consultas: las de siempre (una carga de la cuenta) + UNA lectura de `logro_contar` (solo números, ~100-300 filas de 4 columnas, ~15 KB), solo cuando sale la pantalla (una vez por viaje) y solo si el destino tiene Primeras huellas.
    const antes = calcular({ datos, hechos: c.hechos.filter((h) => h.trip_id !== tripId), viajes: c.viajes, cuenta: c.cuenta, ahora: ahora(), pionero: c.pionero, probador: aIso(c.probador), pais_vive: c.pais_vive ?? null, km: (c.km ?? []).filter((k) => k.trip_id !== tripId), excursiones: (c.excursiones ?? []).filter((x) => x.trip_id !== tripId) })
    const dd = datos.destinos[viaje.destino]
    let plazasHuellas = null
    if (dd?.pionero?.activo) {
      try {
        const filas = typeof repo.contarLogros === 'function' ? await repo.contarLogros() : []
        const ya = filas.filter((x) => x.destino === dd.clave && x.logro === 'viajero:pionero').reduce((s, x) => s + Number(x.personas ?? 0), 0)
        plazasHuellas = Math.max(0, dd.pionero.limite - ya)
      } catch {
        plazasHuellas = null // sin saberlo, no se promete
      }
    }
    const r = datosDelPrimerDia({ datos, viaje, items: aItems(c.logros), route: fila?.route ?? null, kmAntes, paisVive: c.pais_vive ?? null, hoyIso: c.hoyIso, cuentas: antes.cuentas ?? {}, edicion: c.ediciones_del_anio ?? edicionesDelAnio(null), apagados: c.exclusivos_apagados ?? [], plazasHuellas, primerViaje: Object.keys(c.viajes ?? {}).length <= 1 })
    return r ? { ok: true, ...r } : { ok: false, motivo: 'sin_logros' }
  }
  /** (V99b) Por qué no hay viaje con ese id: no es de esta cuenta (o no es el id de su fila guardada), no tiene fechas o su destino no tiene logros. */
  const motivoSinViaje = (c, tripId) => {
    const fila = (c.filasKm ?? []).find((f) => f.id === tripId)
    if (!fila) return 'viaje_no_encontrado'
    const rango = fila.route?.answers?.dateRange
    return rango?.start && rango?.end ? 'destino_sin_logros' : 'viaje_sin_fechas'
  }

  async function estado(userId, tripId, { modo_pruebas = false } = {}) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: motivoSinViaje(c, tripId) }
    await resolverSinRomper(userId, c)
    const itemsMapa = aItems(c.logros)
    const hoy = hoyEn(viaje.destino)
    const est = estadoDestino({ datos, destino: viaje.destino, items: itemsMapa, viaje, hoy })
    // (8C2) Cada sitio de cada colección, con su nombre y si está en la ruta del viaje y dónde (para «Cómo llegar» y «Añadir a mi ruta» de la hoja de logros).
    const enRuta = sitiosDeLaRuta(viaje)
    const colecciones = est.colecciones.map((c) => (c.dorados ? c : {
      ...c,
      sitios: c.sitios.map((s) => ({ ...s, nombre: nombreDeSitio(catalogos, viaje.destino, s.sitio), en_ruta: enRuta.has(s.sitio), ...(coordenadasDeSitio(catalogos, viaje.destino, s.sitio) ?? {}) })),
    }))
    const bloqueDorados = bloqueDeDorados(datos, viaje.destino, itemsMapa)
    return {
      ok: true,
      ...est,
      colecciones,
      // (V95a) El bloque dorado de «Tus logros en…» (DR10): sale siempre que el destino tenga Dorados.
      dorados: bloqueDorados,
      // (V113m) «Hasta N recompensas te esperan» (el final del viaje sin pase): sale de lo mismo que ya se carga aquí (ninguna consulta nueva; unos 100 bytes más en la respuesta).
      esperan: recompensasQueEsperan({ datos, destino: viaje.destino, viaje, items: itemsMapa, estado: { colecciones }, dorados: bloqueDorados }),
      // (V117c §3) Los logros de viajero guardados de este viaje (sin pase). Sin consultas; un número.
      guardados: c.conPase(viaje.id) || !dentroDelPlazo(viaje) ? 0 : guardadosDe(c, new Set([viaje.id])).length,
      exp: resumenDeExp(expFinal(expCalculada(c, calcularCon(c), c.hechos).total, c.perfil?.exp_max ?? 0), datos.exp),
      pendiente: pendientes({ datos, destino: viaje.destino, viaje, items: itemsMapa, hoy, nombreDe: (s) => nombreDeSitio(catalogos, viaje.destino, s), sinPlazo: modo_pruebas === true }),
      // El puntito del botón: algo ganado cuya animación no se vio (se saltó).
      puntito: c.logros.some((f) => f.animacion_vista === false && (f.destino === viaje.destino || f.destino === GLOBAL)),
      viaje: { id: viaje.id, inicio: viaje.inicio, fin: viaje.fin, hoy },
    }
  }

  /**
   * (V9) La foto con la que se ganó cada sitio (la de la foto o el Visto que lo dio; sin foto suya —un Visto, «Yo también estaba»— no hay: la pantalla usa la del sitio de nuestros datos).
   * `c`: lo ya cargado de la cuenta (`cargar`). Devuelve { sitio: url }.
   */
  async function fotosDeSitios(c, sitios, userId = null) {
    const fotos = {}
    if (typeof repo.fotoUrl !== 'function') return fotos
    // (V16) Antes de buscar la foto de cada sitio, une a sus hechos las fotos que ya estén subidas (la foto llega al álbum un poco DESPUÉS del hecho).
    if (userId && c.hechos.some((x) => x.tipo === 'foto' && !x.foto_id && !x.deshecho_en)) {
      const r = await unirFotos(userId).catch(() => null)
      if (r && r.unidos > 0) c = { ...c, hechos: (await repo.hechosDe(userId)).filter((h) => !esSinPase(h)) }
    }
    for (const s of sitios) {
      const h = c.hechos.find((x) => !x.deshecho_en && x.foto_id && (x.sitio === s || (Array.isArray(x.sitios) && x.sitios.includes(s))))
      if (h) fotos[s] = await repo.fotoUrl(h.foto_id).catch(() => null)
    }
    return fotos
  }

  /**
   * (V16) UNE CADA HECHO CON FOTO A SU FOTO. La app manda el hecho y sube la foto al álbum por separado (y la de la cámara, desde una cola del móvil), así que el hecho se guardaba con `foto_id` vacío y no había foto
   * que enseñar. Aquí se busca, para cada hecho con foto sin unir, la foto de la MISMA persona cuya fecha y hora de cámara (`trip_photo_meta.taken_at`) coincide con la del hecho (el instante del hecho ES la hora de
   * toma de esa foto). Solo se une si hay UNA sola foto que cuadre (si hay dudas, se queda sin unir). Varios hechos de una misma foto (una foto que da dos sitios) la comparten. Devuelve cuántos unió y cuántos no.
   */
  async function unirFotos(userId) {
    if (typeof repo.hechosConFotoSinUnir !== 'function' || typeof repo.fotosConFecha !== 'function') return { ok: true, unidos: 0, sin_unir: 0 }
    const hechos = await repo.hechosConFotoSinUnir(userId)
    if (hechos.length === 0) return { ok: true, unidos: 0, sin_unir: 0 }
    const fotos = await repo.fotosConFecha(userId)
    const porFoto = new Map()
    let sinUnir = 0
    for (const h of hechos) {
      const t = Date.parse(h.instante)
      const candidatas = [...new Set(fotos.filter((f) => Number.isFinite(t) && Math.abs(Date.parse(f.taken_at) - t) < 1000).map((f) => f.photo_id))]
      if (candidatas.length === 1) porFoto.set(candidatas[0], [...(porFoto.get(candidatas[0]) ?? []), h.id])
      else sinUnir++
    }
    let unidos = 0
    for (const [fotoId, ids] of porFoto) unidos += await repo.unirFoto(userId, ids, fotoId)
    return { ok: true, unidos, sin_unir: sinUnir }
  }

  /**
   * (V95b) EL MAPA DE LOGROS de un destino (ver `mapa.js`). Con el viaje (`trip_id`), además dónde está cada sitio en la ruta y el reto del día; sin él, el mapa del destino.
   * CADA CUÁNTO / CUÁNTO BAJA: una vez al abrir el mapa (y otra al añadir un sitio desde él no: la app lo cruza con su ruta). Lee lo mismo que «Tus logros en…» (una carga, ~10-20 filas por tabla) y devuelve ~8-12 KB.
   */
  async function mapa(userId, { destino = '', trip_id = '', en_coche = false } = {}) {
    const visibles = await datosParaCuenta(userId)
    const c = await cargar(userId)
    const delViaje = trip_id ? (c.viajes[trip_id] ?? null) : null
    const cual = destino || delViaje?.destino
    if (!cual || !visibles.destinos[cual]) return { ok: false, motivo: 'sin_logros' }
    const viaje = delViaje && delViaje.destino === cual ? delViaje : null
    const items = aItems(c.logros)
    const hoy = viaje ? hoyEn(cual) : null
    // El reto del día, con la misma cuenta que «cerca de aquí».
    const retoDe = ({ sitiosHoy, diasRuta }) => elegirRetos(retosDelDia({ datos: visibles, catalogos, destino: cual, items, sitiosHoy, diasRuta, hoyFecha: hoy, enCoche: en_coche }))[0] ?? null
    return mapaDeLogros({ datos: visibles, catalogos, destino: cual, items, hechos: c.hechos, viaje, hoy, retoDe })
  }

  async function ficha(userId, tripId, sitio) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const items = aItems(c.logros)
    return { ok: true, colecciones: coleccionesDeSitio({ datos, destino: viaje.destino, sitio, items, nombreDe: (s) => nombreDeSitio(catalogos, viaje.destino, s) }) }
  }

  async function loDeAyer(userId, tripId, { modo_pruebas = false } = {}) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const items = aItems(c.logros)
    return { ok: true, ...pendientes({ datos, destino: viaje.destino, viaje, items, hoy: hoyEn(viaje.destino), nombreDe: (s) => nombreDeSitio(catalogos, viaje.destino, s), sinPlazo: modo_pruebas === true }) }
  }

  /**
   * (V5) Los sitios con logro del destino de un viaje, para «¿De qué sitio es esta foto?» (una foto de la galería sin ubicación): cada uno con su nombre, los días de la ruta en que aparece
   * (`dias`: fechas) y si aún tiene algo por ganar (`pendiente`). Sin el viaje, `ok: false`.
   */
  async function sitiosParaReclamar(userId, tripId) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: 'viaje_sin_fechas' }
    const d = datos.destinos[viaje.destino]
    const items = aItems(c.logros)
    const dias = new Map()
    for (const dia of viaje.dias ?? []) for (const p of dia.paradas ?? []) for (const s of sitiosDeLaParada(p)) { if (!dias.has(s)) dias.set(s, []); if (!dias.get(s).includes(dia.fecha)) dias.get(s).push(dia.fecha) }
    const sitios = sitiosConLogro(d).map((s) => {
      const pendiente = d.colecciones.some((x) => x.sitios.includes(s) && !items.get(clave(viaje.destino, 'pedazo', x.id + ':' + s))) || d.emblemas.some((e) => e.sitio === s && !items.get(clave(viaje.destino, 'emblema', e.id)))
      return { sitio: s, nombre: nombreDeSitio(catalogos, viaje.destino, s), dias: dias.get(s) ?? [], pendiente }
    })
    return { ok: true, destino: viaje.destino, inicio: viaje.inicio, fin: viaje.fin, sitios }
  }

  async function resumenDe(userId, tripId, { dia = null, modo_pruebas = false } = {}) {
    const c = await cargar(userId)
    const viaje = c.viajes[tripId]
    if (!viaje) return { ok: false, motivo: motivoSinViaje(c, tripId) }
    const items = aItems(c.logros)
    return { ok: true, ...resumen({ datos, destino: viaje.destino, items, viaje, desde: dia ?? viaje.inicio, hasta: dia ?? viaje.fin, hoy: hoyEn(viaje.destino), nombreDe: (s) => nombreDeSitio(catalogos, viaje.destino, s), sinPlazo: modo_pruebas === true }) }
  }

  /** (LZ3) Los datos de logros que ve esta cuenta: sin los destinos ocultos (Lanzarote) si no es administrador. Sin `esAdminDeCuenta` o sin ocultos, todo igual que antes. */
  const datosParaCuenta = async (userId) => (ocultos.size === 0 ? datos : datosVisiblesPara(datos, ocultos, esAdminDeCuenta ? await esAdminDeCuenta(userId).catch(() => false) : false))

  // (V102b) `cargado`: lo que quien llama ya ha leído de la cuenta, para no leerlo dos veces (antes /pasaporte2 y /perfil hacían la carga entera dos veces: menos consultas = menos espera y menos sitios donde fallar).
  async function pasaporteDe(userId, cargado = null) {
    const datos = await datosParaCuenta(userId)
    const c = cargado ? { ...cargado } : await cargar(userId)
    const perfil = c.perfil ?? (await repo.perfilDe(userId))
    // (V90) Los destinos visitados en excursiones (de las rutas ya guardadas) que aún no están apuntados se apuntan aquí, para que el pasaporte los cuente.
    const deExcursiones = new Set((c.excursiones ?? []).flatMap((x) => [x.lugar, x.pais]))
    if (deExcursiones.size > 0) {
      const guardadoX = aMapa(c.logros)
      const faltanX = [...calcularCon(c).values()].filter((it) => (it.logro === 'destino_nuevo' || it.logro === 'pais') && deExcursiones.has(it.escalon) && !guardadoX.has(it.clave))
      if (faltanX.length > 0) c.logros = [...c.logros, ...(await conceder(userId, faltanX)).map((it) => ({ destino: it.destino, logro: it.logro, escalon: it.escalon, trip_id: it.trip_id, ganado_en: it.en }))]
    }
    await fotosDeExcursionAlDestinoNuevo(userId, c).catch((error) => console.warn('[logros] fotos de excursión:', error.message))
    const items = aItems(c.logros)
    // (V117c §1) Los países y destinos pisados se pintan en el mapa también sin pase (no se guardan ni dan EXP).
    for (const [k, it] of calcularTodo(c, todosLosHechos(c))) if ((it.logro === 'pais' || it.logro === 'destino_nuevo') && !items.has(k)) items.set(k, it)
    const dias = new Set(calcularConDias(c))
    return { ok: true, ...pasaporte({ datos, items, previos: perfil.previos, ahora: ahora(), salida: c.cuenta?.salida ?? null, diasConLaApp: dias.size }) }
  }
  /**
   * (V11) Los DÍAS VIAJANDO: los días de cada viaje en que se ha estado con la app (los viajes con algo que cuenta), del primero al último (o hasta hoy si aún no ha acabado). Antes contaba solo los días con algún hecho
   * («2 días viajando» en un viaje de 5). Sin repetir un día de un mismo destino.
   */
  const calcularConDias = (c) => {
    const dias = []
    const viajesConAlgo = new Set(hechosQueCuentan(c.hechos, c.viajes, datos).map((h) => h.trip_id))
    for (const id of viajesConAlgo) {
      const v = c.viajes[id]
      if (!v) continue
      const hoy = parteLocal(ahora(), datos.destinos[v.destino]?.timezone ?? 'UTC')?.fecha ?? v.fin
      const hasta = hoy < v.fin ? hoy : v.fin
      for (let d = v.inicio; d <= hasta; d = sumarDias(d, 1)) dias.push(`${v.destino}|${d}`)
    }
    return dias
  }

  async function vitrinaDe(userId) {
    const c = await cargar(userId)
    const perfil = await repo.perfilDe(userId)
    const items = aItems(c.logros)
    // La misma vitrina que ve la persona en «Todos mis logros»: una balda vaciada a propósito se queda vacía, y el bronce de un sello que ya es oro no entra.
    return { ok: true, ...vitrinaDeGanados({ items, guardada: perfil.vitrina, superadas: clavesSuperadas(datos, items) }) }
  }

  async function logrosDeViajero(userId) {
    const datos = await datosParaCuenta(userId)
    const c = await cargar(userId)
    const ganados = new Map(c.logros.map((f) => [clave(f.destino, f.logro, f.escalon), f]))
    const visibles = logrosVisibles(datos, ahora())
    const avance = avanceViajero({ datos, hechos: c.hechos, viajes: c.viajes })
    return {
      ok: true,
      logros: visibles.map((def) => ({
        id: def.id,
        // (8C1) Lo que se ve poco a poco: «Las cuatro estaciones» (1 de 4…) y «Los 12 meses» (cada mes, un pedazo).
        avance: avance[def.id] ?? undefined,
        como: def.como ?? null,
        grupo: def.grupo,
        nombre: def.nombre ?? null,
        linea: def.linea ?? null,
        escalones: (def.escalones ?? []).map((e) => ({ n: e.n, nombre: e.nombre, nuevo: e.nuevo, ganado: [...ganados.values()].some((g) => g.logro === `viajero:${def.id}` && String(g.escalon) === String(e.n)) })),
        nuevo: def.nuevo ?? false,
        ganado: def.escalones ? undefined : [...ganados.values()].some((g) => g.logro === `viajero:${def.id}`),
      })),
    }
  }


  /**
   * (V110d) «¡TU COLECCIÓN CRECE!»: qué logros de viajero «de contar» (países, destinos, capitales, Patrimonios, maravillas, viajes) avanzan con ESTE viaje. Se calcula dos veces con la misma cuenta del motor: sin los hechos
   * (y km y excursiones) de este viaje y con todo; lo que sube es una fila. Los escalones son los reales de `data/logros/viajero.json`. La vuelta al mundo NO va aquí: sus km los cuenta el móvil con `shared/logros/kilometros.js`.
   * Consulta: UNA carga de la cuenta (la de siempre, ~30-60 KB), solo cuando la pantalla va a salir (una vez por viaje). Baja ~1 KB.
   */
  async function coleccionCrece(userId, tripId) {
    const d = await datosParaCuenta(userId)
    const c = await cargar(userId)
    if (!c.viajes[tripId]) return { ok: false, motivo: motivoSinViaje(c, tripId) }
    const correr = (hechos, km, excursiones) => calcular({ datos: d, hechos, viajes: c.viajes, cuenta: c.cuenta, ahora: ahora(), pionero: c.pionero, probador: aIso(c.probador), pais_vive: c.pais_vive ?? null, km, excursiones })
    const despues = correr(c.hechos, c.km ?? [], c.excursiones ?? [])
    const antes = correr(c.hechos.filter((h) => h.trip_id !== tripId), (c.km ?? []).filter((k) => k.trip_id !== tripId), (c.excursiones ?? []).filter((x) => x.trip_id !== tripId))
    const visibles = logrosVisibles(d, ahora())
    const nuevosDe = (logro) => [...despues.values()].filter((it) => it.logro === logro && !antes.has(it.clave)).map((it) => it.escalon)
    const nombreDe = { paises: (x) => x, destinos: (x) => d.destinos?.[x]?.ciudad ?? x }
    const filas = []
    for (const id of ['paises', 'destinos', 'capitales', 'patrimonios', 'maravillas', 'viajes']) {
      // Los escalones son los REALES de `data/logros/viajero.json` (no los «visibles» según los destinos curados que haya hoy: países 1, 3, 5, 8…; destinos 1, 3, 5, 10…).
      const def = d.viajero.logros.find((v) => v.id === id)
      // (V111f) Países, destinos y capitales salen siempre, aunque el destino aún no los «enseñe» en la lista de logros.
      if (!def || (!visibles.some((v) => v.id === id) && !['paises', 'destinos', 'capitales'].includes(id))) continue
      const n0 = antes.cuentas?.[id] ?? 0
      const n1 = despues.cuentas?.[id] ?? 0
      // (V111f §5) «¡Tu colección crece!» nunca sale vacía: países, destinos y capitales salen SIEMPRE (aunque este viaje no los haga subir: con su marca de ahora y lo que falta); lo demás, solo si sube.
      if (n1 <= n0 && !['paises', 'destinos', 'capitales'].includes(id)) continue
      const esc = (def.escalones ?? []).filter((e) => e.activo !== false).sort((a, b) => a.n - b.n)
      const actual = [...esc].reverse().find((e) => e.n <= n1) ?? null
      const previa = [...esc].reverse().find((e) => e.n <= n0) ?? null
      const siguiente = esc.find((e) => e.n > n1) ?? null
      const logroDe = { paises: 'pais', destinos: 'destino_nuevo' }[id]
      const nombres = logroDe ? nuevosDe(logroDe).map((x) => nombreDe[id](x)) : []
      filas.push({ id, antes: n0, despues: n1, nombre_nuevo: n1 > n0 && n1 - n0 === 1 && nombres.length === 1 ? nombres[0] : null, medalla: actual ? { n: actual.n, nombre: actual.nombre } : null, primera: esc[0] ? { n: esc[0].n, nombre: esc[0].nombre } : null, nueva: n1 > n0 && Boolean(actual && (!previa || actual.n > previa.n)), siguiente: siguiente ? { n: siguiente.n, nombre: siguiente.nombre } : null })
    }
    return { ok: true, filas }
  }

  /* ── Los avisos (la lógica; el envío se enciende más adelante) ── */
  async function prepararAvisos(userId) {
    const c = await cargar(userId)
    const items = aItems(c.logros)
    const puestos = []
    for (const viaje of Object.values(c.viajes)) {
      if (!c.hechos.some((h) => h.trip_id === viaje.id && !h.deshecho_en)) continue
      const tz = datos.destinos[viaje.destino].timezone
      const aviso = datos.ajustes.avisos
      const d = datos.destinos[viaje.destino]
      const finDate = viaje.fin
      // El resumen del viaje, al día siguiente del último día (a las 10:00 de la hora del destino).
      puestos.push({ user_id: userId, trip_id: viaje.id, tipo: 'resumen_viaje', enviar_en: instanteLocal(sumarDias(finDate, aviso.resumen_viaje_dias_despues), '10:00', tz), payload: { destino: viaje.destino } })
      // «Te quedan 3 días…», 3 días antes de que acabe el plazo, solo si queda algo por reclamar.
      const pend = pendientes({ datos, destino: viaje.destino, viaje, items, hoy: sumarDias(finDate, datos.ajustes.plazo_reclamar_dias - aviso.quedan_dias_antes), nombreDe: (s) => nombreDeSitio(catalogos, viaje.destino, s) })
      if (pend.sorpresas + pend.pedazos > 0) {
        puestos.push({ user_id: userId, trip_id: viaje.id, tipo: 'quedan_dias', enviar_en: instanteLocal(sumarDias(finDate, datos.ajustes.plazo_reclamar_dias - aviso.quedan_dias_antes), '10:00', tz), payload: { destino: viaje.destino, dias: aviso.quedan_dias_antes, sorpresas: pend.sorpresas, ciudad: d.ciudad, texto: textoQuedanDias(aviso.quedan_dias_antes, pend, d.ciudad) } })
      }
    }
    return repo.encolarAvisos(puestos)
  }

  return { exclusivosApagados, ponerExclusivosApagados, edicionesDelAnioActuales, ponerEdicionDelAnio, unirFotos, primerDia, destinosNuevos, destinoVisto, fotosDeExcursionSubidas, fotosDeExcursionAlDestinoNuevo, marcarSiEsDePrueba, aItems, cargar, fotosDeSitios, expDe, sorteoDe, sorteoDeCuenta, registrarInvitacion, resolverInvitacion, visto, foto, cerca, deshacer, recalcular, viajeAcabado, selloDe, estamparSello, soltarGuardados, estado, dorado, ficha, loDeAyer, mapa, sitiosParaReclamar, companeroPendientes, yoTambien, resumenDe, pasaporteDe, vitrinaDe, logrosDeViajero, coleccionCrece, prepararAvisos, calcularCon, puedeGanar, estadoDelPase, paseDelViaje, regaloDe, exclusivosPorVer, usarHoy, responderPrueba, precioDe, datos, catalogos }
}

/** El instante (ISO, UTC) en que son las `hhmm` de esa fecha en la hora del destino. */
export function instanteLocal(fecha, hhmm, tz) {
  const [h, m] = hhmm.split(':').map(Number)
  let t = Date.UTC(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, Number(fecha.slice(8, 10)), h, m)
  for (let i = 0; i < 3; i++) {
    const p = parteLocal(new Date(t), tz)
    const obtenido = Date.UTC(p.anio, p.mes - 1, p.dia, p.hora, p.minuto)
    const dif = Date.UTC(Number(fecha.slice(0, 4)), Number(fecha.slice(5, 7)) - 1, Number(fecha.slice(8, 10)), h, m) - obtenido
    if (dif === 0) break
    t += dif
  }
  return new Date(t).toISOString()
}

/** Un simulador para /admin/logros: de unos sitios, unas fechas y unas horas, qué se gana y en qué orden. No toca la base de datos. */
export function simular({ datos, catalogos, destino, inicio, fin, pasos, con_quien = null, salida = null, alta_cuenta = null }) {
  const d = datos.destinos[destino]
  const viajeId = 'simulado'
  const viaje = { id: viajeId, destino, inicio, fin, con_quien, dias: [] }
  const hechos = []
  const salidaPasos = []
  let antes = calcular({ datos, hechos: [], viajes: { [viajeId]: viaje }, cuenta: { alta_cuenta, salida }, ahora: new Date(`${fin}T23:00:00Z`) })
  let n = 0
  for (const paso of pasos) {
    n++
    const sitio = paso.sitio
    const info = { coords: coordenadasDeSitio(catalogos, destino, sitio), radio_m: d.sitios[sitio]?.radio_m ?? 150 }
    const instante = paso.instante ?? instanteLocal(paso.fecha, paso.hora ?? '12:00', d.timezone)
    let ubic = paso.ubic ?? 'cerca'
    if (paso.ubicacion) ubic = dondeEstoy(paso.ubicacion, info.coords, info.radio_m)
    const hecho = { id: `s${n}`, tipo: paso.tipo === 'foto' ? 'foto' : 'visto', trip_id: viajeId, destino, sitio, stop_id: paso.stop_id ?? null, instante, recibido_en: instante, ubic, valido: paso.valido !== false, inicio, fin }
    hechos.push(hecho)
    const despues = calcular({ datos, hechos, viajes: { [viajeId]: viaje }, cuenta: { alta_cuenta, salida }, ahora: new Date(`${fin}T23:00:00Z`) })
    const nuevos = diferencia(antes, despues, datos.ajustes)
    salidaPasos.push({ paso: n, sitio, tipo: hecho.tipo, nuevos: armarMomentos({ datos, nuevos, despues, antes, ultimaFrase: null, azar: () => 0 }).map(({ cat: _cat, ...m }) => m) })
    antes = despues
  }
  return salidaPasos
}

export { diasEntre }
