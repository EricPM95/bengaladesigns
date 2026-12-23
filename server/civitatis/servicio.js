/**
 * LO QUE LA APP PIDE A LA API DE CONSULTA (parte 1): el cliente (login, ritmo, 429) + la caché + el mapeo a lo que enseña la app. Todo desde nuestro servidor.
 *
 * Si la API está apagada (interruptor), caída, fuera de horario (el sandbox solo funciona de 7:00 a 2:00, hora de España) o no tiene lo que se pide, cada función devuelve
 * `{ ok: false, motivo }` y quien la usa hace lo de hoy (nuestros datos y nuestros enlaces). Nunca lanza.
 */

import fs from 'node:fs'
import { crearClienteCivitatis } from './cliente.js'
import { crearCache, ttlConTope } from './cache.js'
import { fichaDeActividad, fichaCorta, horasParaLaApp, precioMinimoDelCalendario, diasConHoras, horasLibresDelDia, enlaceDeActividad, tieneHorasFijas } from './mapeo.js'

const leerJson = (ruta) => JSON.parse(fs.readFileSync(new URL(ruta, import.meta.url), 'utf8'))

export const AJUSTES = leerJson('../../data/civitatis/ajustes.json')
// (LZ1) Cada destino con su archivo `data/civitatis/<clave>.json` (Roma hoy; Lanzarote cuando exista el suyo): se leen todos menos `ajustes.json`, sin lista escrita en el código.
const DESTINOS = Object.fromEntries(
  fs
    .readdirSync(new URL('../../data/civitatis/', import.meta.url))
    .filter((f) => f.endsWith('.json') && f !== 'ajustes.json')
    .map((f) => [f.replace(/\.json$/, ''), leerJson(`../../data/civitatis/${f}`)]),
)

/** (V107d) Máximo de actividades por sitio en la pestaña «Entradas» (la entrada oficial, si la hay, cuenta dentro). */
export const MAX_ENTRADAS_POR_SITIO = 4

const esDeCivitatis = (url) => /(^|\.)civitatis\.com$/i.test((() => { try { return new URL(String(url)).hostname } catch { return '' } })())

/**
 * (V107d) LA ENTRADA OFICIAL. Una entrada de nuestros datos cuyo enlace NO es de Civitatis (la web oficial del sitio: la de Timanfaya, la Cueva de los Verdes…) o que trae `oficial` pasa a ser «Web oficial»:
 * `esOficial: true`, el enlace en `oficial` (sin nuestro código de afiliado: no es Civitatis) y `sin_civitatis`. Las que apuntan a Civitatis o sin enlace no cambian. Pura; sirve con la API apagada.
 */
export function entradasConOficial(entradasPorSitio) {
  const salida = {}
  for (const [sitio, lista] of Object.entries(entradasPorSitio ?? {})) {
    salida[sitio] = (Array.isArray(lista) ? lista : []).map((e) => {
      if (e?.civitatis) return e
      const oficial = typeof e?.oficial === 'string' && e.oficial ? e.oficial : e?.url && !esDeCivitatis(e.url) ? e.url : null
      return oficial ? { ...e, url: null, oficial, sin_civitatis: true, esOficial: true } : e
    })
  }
  return salida
}

/** Los números de actividad de un destino (null si el destino no está curado). */
export function datosDelDestino(nombre) {
  return DESTINOS[String(nombre ?? '').trim().toLowerCase()] ?? null
}

const dosDigitos = (n) => String(n).padStart(2, '0')
/** «AAAA-MM-DD» de hoy más `dias` (hora de España; da igual la zona para pedir un rango de fechas). */
export function fechaMas(hoy, dias) {
  const d = new Date(`${hoy}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dias)
  return `${d.getUTCFullYear()}-${dosDigitos(d.getUTCMonth() + 1)}-${dosDigitos(d.getUTCDate())}`
}
const esFecha = (f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f ?? ''))

/**
 * @param {{ activa?: boolean, cliente?: ReturnType<typeof crearClienteCivitatis>, cache?: ReturnType<typeof crearCache>, ajustes?: typeof AJUSTES, ahora?: () => number }} [opciones]
 */
export function crearServicioCivitatis(opciones = {}) {
  const activa = opciones.activa ?? false
  const cliente = opciones.cliente ?? crearClienteCivitatis()
  const cache = opciones.cache ?? crearCache()
  const ajustes = opciones.ajustes ?? AJUSTES
  const ahora = opciones.ahora ?? (() => Date.now())
  // (10S9, decisión de Eric, 1-nov) Mientras la API sea el sandbox, MANDAN SIEMPRE los datos de nuestra tabla (roma.json › excursions.options), también para el administrador:
  // la API de pruebas nunca pisa precio, nota, opiniones, duración, cancelación ni punto de encuentro. Interruptor: opción `datosApiMandan` o variable `CIVITATIS_DATOS_API_MANDAN=1` (apagado por defecto; se enciende con la producción).
  const datosApiMandan = opciones.datosApiMandan ?? /^(1|true|si)$/i.test(String(process.env.CIVITATIS_DATOS_API_MANDAN ?? ''))
  const ttl = (que) => ttlConTope(ajustes.ttl_segundos?.[que] ?? 3600) // (tope duro de 4 h: lo pidió el proveedor el 19-oct)
  const lang = ajustes.idioma ?? 'es'
  const moneda = ajustes.moneda ?? 'EUR'
  // (V108a) La moneda del viajero se pide a Civitatis TAL CUAL (`currency`), si es una de las que admite (ajustes › monedas_admitidas; el resto da «Currency not found»). Si no, la de siempre (EUR) y la app convierte.
  const monedaDe = (pedida) => {
    const m = String(pedida ?? '').trim().toUpperCase()
    return /^[A-Z]{3}$/.test(m) && (ajustes.monedas_admitidas ?? [moneda]).includes(m) ? m : moneda
  }
  const apagada = { ok: false, motivo: 'apagada' }
  /** ¿Puede ESTA petición usar la API? Por defecto, lo que diga `activa`; con la API solo para admin, el servidor mira el email del usuario (ver permiso.js). Nunca lanza. */
  const permitida = async (req) => {
    if (!activa) return false
    if (!opciones.permitida) return true
    try {
      return (await opciones.permitida(req)) === true
    } catch {
      return false
    }
  }
  const opcionesDePrecio = { maximoCreible: ajustes.precio_maximo_creible_eur ?? 2000 }

  // (V109c) `renovar`: las fichas de actividad (4 h) se renuevan por detrás al pasar las 3 h; así en Vercel casi nunca caducan con alguien esperando.
  const pedirCacheado = (clave, que, ruta, peticion, fresco = false) => cache.obtener(clave, ttl(que), () => cliente.pedir(ruta, peticion), { fresco, renovar: que === 'actividad' })

  /** La actividad entera, ya mapeada. Si la actividad no da un precio creíble, se mira el calendario más corto para tener uno. */
  async function actividad(id, { fresco = false, moneda: monedaPedida = null } = {}) {
    if (!activa) return apagada
    const mon = monedaDe(monedaPedida)
    const r = await pedirCacheado(`act:${id}:${lang}:${mon}`, 'actividad', `/activities/${id}`, { consulta: { lang, currency: mon } }, fresco)
    if (!r.ok) return r
    let ficha = fichaDeActividad(r.datos, opcionesDePrecio)
    if (!ficha) return { ok: false, motivo: 'respuesta_rara' }
    if (ficha.desde == null && !ficha.gratis) {
      const hoy = new Date(ahora()).toISOString().slice(0, 10)
      const cal = await calendario(id, hoy, fechaMas(hoy, 30), { moneda: mon })
      if (cal.ok) ficha = fichaDeActividad(r.datos, { ...opcionesDePrecio, calendarioMinimo: precioMinimoDelCalendario(cal.datos) })
    }
    return { ok: true, datos: ficha, viejo: r.viejo === true }
  }

  /** El calendario en bruto de una actividad entre dos fechas. */
  async function calendario(id, desde, hasta, { fresco = false, moneda: monedaPedida = null } = {}) {
    if (!activa) return apagada
    if (!esFecha(desde) || !esFecha(hasta)) return { ok: false, motivo: 'fechas_malas' }
    const mon = monedaDe(monedaPedida)
    return pedirCacheado(`cal:${id}:${desde}:${hasta}:${mon}`, 'calendario', `/calendar/activities/${id}`, { consulta: { dateFrom: desde, dateTo: hasta, currency: mon } }, fresco)
  }

  /** Las horas libres de una actividad un día. `fresco`: sin la caché (al abrir el selector de hora). */
  async function horasLibres(id, fecha, { fresco = false, moneda: monedaPedida = null } = {}) {
    if (!activa) return apagada
    const r = await calendario(id, fecha, fecha, { fresco, moneda: monedaPedida })
    if (!r.ok) return r
    return { ok: true, datos: horasParaLaApp(r.datos, fecha, ajustes.plazas), viejo: r.viejo === true }
  }

  /** Las horas del Free Tour de un rango de días: { 'AAAA-MM-DD': [{ hora, plazas, aviso }] } (los días sin hora libre, con []). */
  async function freeTourHoras(id, desde, hasta, { fresco = false, moneda: monedaPedida = null } = {}) {
    if (!activa) return apagada
    const r = await calendario(id, desde, hasta, { fresco, moneda: monedaPedida })
    if (!r.ok) return r
    const dias = {}
    let dia = desde
    for (let i = 0; i < 400 && dia <= hasta; i++) {
      dias[dia] = horasParaLaApp(r.datos, dia, ajustes.plazas).horas
      dia = fechaMas(dia, 1)
    }
    return { ok: true, datos: { dias, conHoras: diasConHoras(r.datos) }, viejo: r.viejo === true }
  }

  /** Las horas libres de cada día de un rango (la hora recomendada de la ficha): { conHorasFijas, dias: { 'AAAA-MM-DD': { sinPlazas, horas } } }. Un rango de más de 60 días no se pide. */
  async function horasEnRango(id, desde, hasta, { fresco = false, moneda: monedaPedida = null } = {}) {
    if (!activa) return apagada
    if (!esFecha(desde) || !esFecha(hasta) || desde > hasta || fechaMas(desde, 60) < hasta) return { ok: false, motivo: 'fechas_malas' }
    const r = await calendario(id, desde, hasta, { fresco, moneda: monedaPedida })
    if (!r.ok) return r
    const dias = {}
    for (let dia = desde, i = 0; i < 70 && dia <= hasta; i++, dia = fechaMas(dia, 1)) {
      const { sinPlazas, horas } = horasParaLaApp(r.datos, dia, ajustes.plazas)
      dias[dia] = { sinPlazas, horas }
    }
    return { ok: true, datos: { actividadId: Number(id), conHorasFijas: tieneHorasFijas(r.datos), dias }, viejo: r.viejo === true }
  }

  /** Las actividades cerca de unas coordenadas (la pestaña «Entradas» de un sitio que no tiene número de lugar de Google). `distancia` en km. */
  async function cercaDe(lat, lng, distancia = 0.3, limite = 6) {
    if (!activa) return apagada
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return { ok: false, motivo: 'coordenadas_malas' }
    const clave = `cerca:${Number(lat).toFixed(4)}:${Number(lng).toFixed(4)}:${distancia}:${limite}:${lang}`
    const r = await cache.obtener(clave, ttl('cerca'), () => cliente.pedir('/findByCoord', { metodo: 'POST', consulta: { lang, currency: moneda, limit: limite }, cuerpo: { lat: Number(lat), long: Number(lng), distance: distancia } }))
    if (!r.ok) return r
    const cortas = (Array.isArray(r.datos) ? r.datos : []).map((a) => fichaCorta(a, opcionesDePrecio)).filter(Boolean)
    return { ok: true, datos: await conNotaDeLaFicha(cortas), viejo: r.viejo === true }
  }

  /**
   * (V70, V60-1d) La nota y el número de opiniones salen de la FICHA de la actividad (`GET /activities/{id}`, `actividad(id)`), NUNCA del listado (el listado no los da fiables).
   * Si la ficha falla o no trae nota, la actividad se queda SIN nota (null): nunca una nota del listado. CADA CUÁNTO: cada vez que se pide una lista (cercaDe/buscarConNota; cada ficha, 1 h en la caché,
   * ttl 'actividad'). CUÁNTO BAJA: hasta `max` fichas por lista (6 por defecto), ~3-10 KB cada una; nada en bucle.
   */
  async function conNotaDeLaFicha(lista, max = 6) {
    return Promise.all(
      lista.map(async (a, i) => {
        if (i >= max || a?.id == null) return { ...a, valoracion: null, opiniones: null }
        const f = await actividad(a.id)
        // (V103g) De la misma ficha (sin pedir nada más) salen lo que enseña la tarjeta de la pestaña «Entradas»: idiomas, duración, qué incluye y las condiciones. ~1 KB más por actividad.
        const d = f.ok ? f.datos : null
        return { ...a, valoracion: d ? d.valoracion : null, opiniones: d ? d.opiniones : null, idiomas: d?.idiomas ?? [], duracion: d?.duracion ?? null, incluye: d?.incluye ?? [], cancelacion: d?.cancelacion ?? null, reservarHasta: d?.reservarHasta ?? null, minPasajeros: d?.minPasajeros ?? a.minPasajeros ?? null }
      }),
    )
  }

  /** (V70) La búsqueda de siempre, con la nota y las opiniones de la FICHA de cada resultado (hasta `max`). */
  async function buscarConNota(texto, destinoId = null, max = 5) {
    const r = await buscar(texto, destinoId)
    if (!r.ok) return r
    return { ok: true, datos: await conNotaDeLaFicha(r.datos, max), viejo: r.viejo }
  }

  /**
   * (V60) El buscador de Civitatis: `POST /search` con el texto en `searchText` (3 letras como mínimo) y `lang`, `currency` y `destinationId` en el CUERPO (no en la dirección).
   * Palabras cortas («Pompeya», «Amalfi»), no frases. Un 400 con el mensaje «Not Found» es una búsqueda sin resultados: lista vacía (no error).
   * Solo da id, título y enlace: la nota y las opiniones se piden a la ficha de la actividad (`actividad(id)`), no al listado.
   * CADA CUÁNTO: solo cuando alguien lo pide (hoy solo el script de comprobación; nada en bucle); la misma búsqueda se guarda 1 h en la caché.
   * CUÁNTO BAJA: unos 5-20 resultados, ~2-8 KB por búsqueda.
   */
  async function buscar(texto, destinoId = null) {
    if (!activa) return apagada
    const t = String(texto ?? '').trim()
    if (t.length < 3) return { ok: false, motivo: 'texto_corto' }
    const cuerpo = { searchText: t, lang, currency: moneda, ...(destinoId != null && Number.isFinite(Number(destinoId)) ? { destinationId: Number(destinoId) } : {}) }
    const clave = `busca:${t.toLowerCase()}:${cuerpo.destinationId ?? ''}:${lang}:${moneda}`
    const r = await cache.obtener(clave, ttl('busqueda'), async () => {
      const x = await cliente.pedir('/search', { metodo: 'POST', cuerpo })
      if (!x.ok && x.estado === 400 && /not\s*found/i.test(String(x.mensaje ?? ''))) return { ok: true, datos: [] }
      return x
    })
    if (!r.ok) return r
    const lista = Array.isArray(r.datos) ? r.datos : Array.isArray(r.datos?.activities) ? r.datos.activities : Array.isArray(r.datos?.results) ? r.datos.results : Array.isArray(r.datos?.data) ? r.datos.data : []
    const datos = lista.map((a) => ({ id: a?.id != null ? Number(a.id) : null, titulo: String(a?.title ?? a?.name ?? ''), url: enlaceDeActividad(a?.url) ?? null, destino: a?.destinationName ?? a?.destination?.name ?? null })).filter((a) => a.id != null)
    return { ok: true, datos, viejo: r.viejo === true }
  }

  /** El enlace de traslados de un destino (por su número). */
  async function traslados(destinoId) {
    if (!activa) return apagada
    const r = await pedirCacheado(`traslados:${lang}`, 'traslados', '/destinations/transfers', { consulta: { lang } })
    if (!r.ok) return r
    const hallado = (Array.isArray(r.datos) ? r.datos : []).find((d) => Number(d.id) === Number(destinoId))
    const url = hallado ? enlaceDeActividad(hallado.url) : null
    return url ? { ok: true, datos: { url }, viejo: r.viejo === true } : { ok: false, motivo: 'sin_traslados' }
  }

  /** De un enlace a su número de actividad. */
  async function resolver(url) {
    if (!activa) return apagada
    const r = await pedirCacheado(`resolver:${url}`, 'resolver', '/activities/resolve', { consulta: { url } })
    return r.ok && r.datos?.activity_id != null ? { ok: true, datos: { id: Number(r.datos.activity_id), meta: r.datos.meta ?? null } } : r.ok ? { ok: false, motivo: 'respuesta_rara' } : r
  }

  /**
   * Las entradas de cada sitio del destino con datos reales: para los sitios con números en `data/civitatis/<destino>.json › entradas`, las entradas pasan a ser esas actividades
   * (hasta dos por sitio). Un sitio sin números, o cuya API falle, se queda como estaba (las nuestras). Devuelve las `entradas_por_sitio` nuevas y cuántos sitios se han enriquecido.
   */
  async function enriquecerEntradas(destino, entradasPorSitio, { sitiosValidos = null } = {}) {
    const datos = datosDelDestino(destino)
    if (!activa || !datos) return { entradasPorSitio, enriquecidos: 0 }
    const ids = [...new Set(Object.entries(datos.entradas ?? {}).filter(([k]) => !k.startsWith('_')).flatMap(([, v]) => v))]
    const fichas = new Map()
    await Promise.all(
      ids.map(async (id) => {
        const r = await actividad(id)
        if (r.ok) fichas.set(id, r.datos)
      }),
    )
    const salida = { ...entradasPorSitio }
    let enriquecidos = 0
    for (const [sitio, lista] of Object.entries(datos.entradas ?? {})) {
      // (V107d) Cualquier sitio con actividades que lo visitan gana su pestaña «Entradas» (no solo los que ya tenían entrada escrita), salvo los que la app no deja (Fontana de Trevi: tasa, sin entrada que comprar).
      if (sitio.startsWith('_') || (!salida[sitio] && !(sitiosValidos && sitiosValidos.has(sitio)))) continue
      const nuevas = lista.map((id) => fichas.get(id)).filter(Boolean)
      if (nuevas.length === 0) continue
      // La entrada OFICIAL (la web del sitio) va la primera y se queda; también se quedan las nuestras marcadas `conservar` en los datos (el acceso en coche a Papagayo, la entrada de la Fundación…: nunca se quita lo que ya funcionaba). Después, las de Civitatis, hasta 4 en total.
      const oficiales = (salida[sitio] ?? []).filter((e) => !e.civitatis && (e.esOficial || e.conservar === true)).sort((a, b) => Number(b.esOficial === true) - Number(a.esOficial === true))
      salida[sitio] = [...oficiales, ...nuevas.map((f) => ({ nombre: f.nombre, incluye: f.incluye[0] ?? null, desde: f.desde, url: f.url, civitatis: f }))].slice(0, MAX_ENTRADAS_POR_SITIO)
      enriquecidos++
    }
    return { entradasPorSitio: salida, enriquecidos }
  }

  /**
   * Las excursiones con precio y valoración reales: para las de `data/civitatis/<destino>.json › excursiones`, `price_from_eur`, `rating` (de 0 a 10, como en la web; `rating_max: 10`) y `review_count` salen de la API y
   * el precio deja de ser «orientativo» (lleva `civitatis`); el punto de encuentro, si la API lo da. Las demás se quedan como estaban.
   */
  async function enriquecerExcursiones(destino, opcionesDelDestino) {
    const datos = datosDelDestino(destino)
    if (!activa || !datos || !datosApiMandan) return { opciones: opcionesDelDestino, enriquecidas: 0 } // (10S9: sin el interruptor, se quedan nuestros datos tal cual)
    let enriquecidas = 0
    const opciones2 = await Promise.all(
      (opcionesDelDestino ?? []).map(async (opcion) => {
        const id = datos.excursiones?.[opcion.id]
        if (!id) return opcion
        const r = await actividad(id)
        if (!r.ok) return opcion
        const f = r.datos
        if (f.desde == null || f.valoracion == null || f.opiniones == null) return opcion // (sin los tres datos, se quedan nuestros datos: nunca media nota real)
        enriquecidas++
        return { ...opcion, price_from_eur: f.desde, rating: f.valoracion, rating_max: 10, review_count: f.opiniones, // (V50) SOLO el que publica la API: nunca el de nuestros datos escritos a mano.
        meeting_point: f.puntoDeEncuentro?.texto ?? null, civitatis: f }
      }),
    )
    return { opciones: opciones2, enriquecidas }
  }

  /**
   * (18-dic) PRECALENTAR: al arrancar el servidor con la API encendida, se piden de una vez las fichas de las actividades de cada destino (las mismas de `enriquecerEntradas`), para que la primera persona que
   * abra RESERVAS no espere ~11 s (con la caché fría: 26 fichas en Roma a 8 por segundo) viendo el Coliseo sin su píldora ni sus tarjetas. CADA CUÁNTO: UNA vez al arrancar (la caché dura 4 h); CUÁNTO BAJA: unas 26 fichas
   * en Roma y pocas en Lanzarote (~3-10 KB cada una), solo de la API de consulta (nunca Supabase). Nunca tira el servidor: si algo falla, se queda como estaba.
   */
  async function precalentar(destinos = Object.keys(DESTINOS)) {
    if (!activa) return 0
    let pedidas = 0
    for (const d of destinos) {
      try {
        const datos = datosDelDestino(d)
        const ids = [...new Set(Object.entries(datos?.entradas ?? {}).filter(([k]) => !k.startsWith('_')).flatMap(([, v]) => v))]
        await Promise.all(ids.map((id) => actividad(id).catch(() => null)))
        pedidas += ids.length
      } catch {
        /* se queda frío */
      }
    }
    return pedidas
  }

  /** (V109c) Los sitios del destino que GANARÁN actividades de la API (solo nombres, de nuestros datos; no pide nada): para decir «Buscando entradas…» mientras llegan, en vez de quedarse sin pestaña. */
  function sitiosConActividades(destino, { sitiosValidos = null } = {}) {
    const datos = datosDelDestino(destino)
    if (!activa || !datos) return []
    return Object.entries(datos.entradas ?? {}).filter(([k, v]) => !k.startsWith('_') && Array.isArray(v) && v.length > 0 && (!sitiosValidos || sitiosValidos.has(k))).map(([k]) => k)
  }

  /**
   * (V109c) RENOVAR: vuelve a pedir YA las fichas de todos los destinos (saltándose la caché y guardando lo nuevo) para que nunca estén cerca de las 4 h. Lo llama la tarea programada `/api/cron/civitatis-renovar`.
   * CADA CUÁNTO: lo decide la tarea (1 vez al día en el plan gratis de Vercel); CUÁNTO BAJA: unas 30 fichas (Roma y Lanzarote), ~3-10 KB cada una, de la API de consulta (Supabase solo para guardar la caché).
   */
  async function renovar(destinos = Object.keys(DESTINOS)) {
    if (!activa) return 0
    let pedidas = 0
    for (const d of destinos) {
      try {
        const datos = datosDelDestino(d)
        const ids = [...new Set(Object.entries(datos?.entradas ?? {}).filter(([k]) => !k.startsWith('_')).flatMap(([, v]) => v))]
        await Promise.all(ids.map((id) => actividad(id, { fresco: true }).catch(() => null)))
        pedidas += ids.length
      } catch {
        /* se queda como estaba */
      }
    }
    return pedidas
  }

  return { activa, precalentar, renovar, sitiosConActividades, permitida, actividad, calendario, horasLibres, horasEnRango, freeTourHoras, cercaDe, buscar, buscarConNota, traslados, resolver, enriquecerEntradas, enriquecerExcursiones, cliente, cache, ajustes, horasLibresDelDia }
}
