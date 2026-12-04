/**
 * LO QUE HAY CERCA DE DONDE ESTÁ EL VIAJERO (Tanda HOY1, agente B). Funciones puras: las usa el servicio de logros y la prueba.
 *
 * Tres usos, todos con la ubicación del momento (que solo se usa para decidir; nunca se guarda):
 *   1. La cámara de viaje (K2/K3): una foto sin parada. El servidor mira si el viajero está dentro del radio de algún sitio con logro (esté o no en su ruta,
 *      incluidos los `sitios_extra` como La Graciosa) y la foto cuenta para ese sitio; si no hay ninguno, la foto solo es un recuerdo.
 *   2. «Cerca de ti» fuera de ruta (H8, H8b): sitios con algo por ganar que no están en la ruta de hoy.
 *   3. El juego (C16, C17): «Algo brilla cerca de aquí…» a ~500 m del borde del sitio, «Más cerca…» a ~150 m, y la pantalla de siempre al llegar.
 * El radio de cada sitio es el de los logros (`radio_m` de data/logros/<destino>.json); las distancias de aviso se cuentan desde el BORDE del radio
 * (Timanfaya tiene 2,5 km de radio: sin eso «a 150 m» nunca llegaría a decirse antes de estar dentro).
 */

import { conArticulo } from './articulos.js'
import { coordenadasDeSitio, nombreDeSitio } from './datos.js'
import { metros } from './fotos.js'
import { clave, parteLocal } from './motor.js'
import { sitiosDeLaParada } from './sitios.js'

/** Distancias del juego, contadas desde el borde del radio del sitio. */
export const METROS_BRILLA = 500
export const METROS_MAS_CERCA = 150
/**
 * Los sitios «isla entera» o «parque nacional» tienen radios de 2,5 km para que la foto valga en cualquier punto (La Graciosa, Timanfaya). Para ADIVINAR dónde estás (los avisos de aquí y la foto sin parada) eso no sirve:
 * desde el Mirador del Río, mirando a La Graciosa a 2,4 km, no estás «en La Graciosa». Aquí el radio se recorta a esto.
 */
export const RADIO_MAXIMO_AVISO_M = 800
/** (LG1) Un sitio SIN radio en los datos: «Ya estás aquí» y el Visto cuentan 150 m; la foto, 800 m. Con radio, vale el suyo (La Graciosa y Timanfaya, 2.500 m), sin recortes. */
export const RADIO_SIN_DATOS_AQUI_M = 150
export const RADIO_SIN_DATOS_FOTO_M = 800

/** Un sitio fuera de ruta con algo por ganar «se pasa al lado» (H8b) a menos de esto del borde de su radio. */
export const METROS_JUNTO_A = 150

/** Los ids de sitio que tienen algo que ver con los logros de un destino (datos propios, colección o emblema de sitio). */
export function sitiosConLogro(d) {
  const ids = new Set(Object.keys(d.sitios ?? {}))
  for (const c of d.colecciones ?? []) for (const s of c.sitios ?? []) ids.add(s)
  for (const e of d.emblemas ?? []) if (e.sitio) ids.add(e.sitio)
  return [...ids]
}

/**
 * Lo que tiene un sitio por ganar, dado lo ya ganado (`items`: Map clave → item, como `aItems`).
 * @returns {{ emblemas: {id, nombre}[], pedazos: {coleccion, nombre}[] }}
 */
export function porGanarEn(d, destino, items, sitio) {
  const emblemas = (d.emblemas ?? []).filter((e) => e.sitio === sitio && !items.has(clave(destino, 'emblema', e.id))).map((e) => ({ id: e.id, nombre: e.nombre }))
  const pedazos = (d.colecciones ?? []).filter((c) => c.sitios.includes(sitio) && !items.has(clave(destino, 'pedazo', c.id + ':' + sitio))).map((c) => ({ coleccion: c.id, nombre: c.nombre }))
  return { emblemas, pedazos }
}

/**
 * Los sitios con logro a menos de `margenM` del borde de su radio, del más cercano al más lejano.
 * @param {object} p
 * @param {object} p.datos        los datos de logros (datos.destinos[destino] con sitios, colecciones, emblemas)
 * @param {object} p.catalogos    los catálogos de sitios (con `sitios_extra` ya dentro)
 * @param {string} p.destino      clave del destino ('roma', 'lanzarote')
 * @param {{lat,lng}} p.ubicacion
 * @param {Map} p.items           lo ya ganado
 * @param {Set<string>} [p.sitiosHoy]  ids de los sitios de la ruta de hoy
 * @param {number} [p.margenM]
 */
export function sitiosCerca({ datos, catalogos, destino, ubicacion, items, sitiosHoy = new Set(), margenM = METROS_BRILLA, sinTope = false, radioSinDatos = RADIO_SIN_DATOS_AQUI_M }) {
  if (!ubicacion || !Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return []
  const d = datos.destinos[destino]
  if (!d) return []
  const salida = []
  for (const id of sitiosConLogro(d)) {
    const coords = coordenadasDeSitio(catalogos, destino, id)
    if (!coords) continue
    const propio = d.sitios?.[id]?.radio_m
    const radioDatos = Number.isFinite(propio) && propio > 0 ? propio : radioSinDatos
    // Los avisos de «cerca» recortan los radios enormes (si no, desde el Mirador del Río «estarías en La Graciosa»); la foto (`sinTope`) usa el radio entero de cada sitio.
    const radio = sinTope ? radioDatos : Math.min(radioDatos, RADIO_MAXIMO_AVISO_M)
    const m = metros(ubicacion, coords)
    const alBorde = Math.max(0, m - radio)
    if (alBorde > margenM) continue
    const { emblemas, pedazos } = porGanarEn(d, destino, items, id)
    salida.push({
      sitio: id,
      nombre: nombreDeSitio(catalogos, destino, id),
      // «en el Coliseo» · «en La Graciosa» y «al Coliseo» · «a la Boca de la Verdad»: con el artículo de cada sitio (data/logros/articulos.json), para decir «Estás en…» y «Estás junto a…».
      en_sitio: conArticulo(destino, nombreDeSitio(catalogos, destino, id), 'en'),
      a_sitio: conArticulo(destino, nombreDeSitio(catalogos, destino, id), 'a'),
      metros: Math.round(m),
      radio_m: radioDatos,
      al_borde_m: Math.round(alBorde),
      dentro: m <= radio,
      en_ruta_hoy: sitiosHoy.has(id),
      hay_emblema: emblemas.length > 0,
      emblema_nombre: emblemas[0]?.nombre ?? null,
      hay_pedazo: pedazos.length > 0,
      coleccion_nombre: pedazos[0]?.nombre ?? null,
      // (Tanda V2) los nombres de TODAS las colecciones donde este sitio da un pedazo por ganar, en su orden. Sin emblemas: los ocultos nunca se anuncian.
      pedazos_nombres: pedazos.map((p) => p.nombre),
      // (V47) Los ids de esas mismas colecciones (en el mismo orden): con `sitio`, el cliente dibuja el trozo de ESE sitio en la franja «Aquí ganas 1 pedazo».
      pedazos_colecciones: pedazos.map((p) => p.coleccion),
    })
  }
  return salida.sort((a, b) => a.al_borde_m - b.al_borde_m || a.metros - b.metros)
}

/**
 * El sitio al que cuenta una foto hecha SIN parada: el más cercano en cuyo radio está el viajero y que aún tiene algo por ganar.
 * Si está dentro de varios, el que tiene un emblema por ganar antes que el que solo tiene pedazo, y luego el más cercano.
 * null si no está en ninguno (la foto solo es un recuerdo).
 */
/**
 * (V5) TODOS los sitios con logro en cuyo radio cae una foto de la galería (esté o no en la ruta, tenga o no algo por ganar): si cae en dos, cuenta para los dos. Con las mismas reglas que
 * `sitioDeFotoLibre` para los sitios que se apartan (`aparta_de`). Vacía si no cae en ninguno.
 */
export function sitiosDeFotoLibre({ datos, catalogos, destino, ubicacion, items = new Map() }) {
  const todos = sitiosCerca({ datos, catalogos, destino, ubicacion, items, margenM: 0, sinTope: true, radioSinDatos: RADIO_SIN_DATOS_FOTO_M }).filter((s) => s.dentro)
  const apartados = new Set(todos.flatMap((s) => datos.destinos[destino]?.sitios?.[s.sitio]?.aparta_de ?? []))
  return todos.filter((s) => !apartados.has(s.sitio)).sort((a, b) => a.metros - b.metros).map((s) => s.sitio)
}

export function sitioDeFotoLibre({ datos, catalogos, destino, ubicacion, items }) {
  const todos = sitiosCerca({ datos, catalogos, destino, ubicacion, items, margenM: 0, sinTope: true, radioSinDatos: RADIO_SIN_DATOS_FOTO_M }).filter((s) => s.dentro)
  // (V4) `aparta_de`: dentro de este sitio (una bodega), los sitios que se listan (La Geria, de 3.000 m) no cuentan para una foto libre: una foto en una bodega no da La Geria sin querer.
  // Se mira con TODOS los sitios en cuyo radio estás, tengan o no algo por ganar (si ya ganaste la bodega, la foto en ella tampoco da La Geria).
  const apartados = new Set(todos.flatMap((s) => datos.destinos[destino]?.sitios?.[s.sitio]?.aparta_de ?? []))
  const dentro = todos.filter((s) => !apartados.has(s.sitio) && (s.hay_emblema || s.hay_pedazo))
  if (dentro.length === 0) return null
  dentro.sort((a, b) => Number(b.hay_emblema) - Number(a.hay_emblema) || a.metros - b.metros)
  return dentro[0].sitio
}

/** (V78) Radio de un punto de foto que no dice el suyo (los datos piden entre 50 y 150 m). */
export const RADIO_PUNTO_DE_FOTO_M = 100

/** (V78) Los puntos de foto válidos de un sitio (`puntos_de_foto` de data/logros/<destino>.json): con lat/lng numéricos; el radio por defecto es de 100 m. */
export function puntosDeFotoDe(d, id) {
  const lista = d?.sitios?.[id]?.puntos_de_foto
  if (!Array.isArray(lista)) return []
  return lista
    .filter((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng))
    .map((p) => ({ nombre: p.nombre ?? '', lat: p.lat, lng: p.lng, radio_m: Number.isFinite(p.radio_m) && p.radio_m > 0 ? p.radio_m : RADIO_PUNTO_DE_FOTO_M, fuente: p.fuente ?? '' }))
}

/**
 * (V78, Eric 27-nov) UNA SOLA REGLA PARA LA CÁMARA Y LA GALERÍA: qué sitios cuenta una foto, mirando dónde se hizo (la ubicación del momento de la foto) y la parada que le toca ahora al viajero en HOY.
 *   1. Si entre los sitios posibles está la parada de ahora (y tiene algo por ganar), cuenta SOLO esa (al final de Via dei Fori, con el Coliseo de parada: solo el Coliseo, ni el Foro ni el Vittoriano).
 *      «Posibles» = los que tienen el punto dentro de su radio normal + los que tienen un punto de foto (`puntos_de_foto`) donde estás.
 *   2. Si no está su parada (va por libre, o su parada ya está ganada): en un punto de foto, solo el sitio (o sitios) de ESE punto; dentro del radio normal, TODOS los que tengan algo por ganar.
 *   3. Lo ya ganado nunca cuenta (un sitio sin emblema ni pedazo por ganar no cuenta). Sin nada por ganar, la foto solo va al álbum.
 * Los puntos de foto NO dicen «has llegado»: `sitiosCerca` / `queEnsenar` (la hoja del emblema, el Visto, «Algo brilla») solo miran el radio del sitio y no cambian.
 * @param {string[]} [p.paradaHoy] los sitios de logro de la parada de ahora (`sitiosDeLaParada`), ya resueltos por el servidor; vacío si no hay parada (otro día, sin ruta…)
 * @returns {{ sitios: string[], por: 'parada'|'punto'|'radio'|null, posibles: string[] }} `posibles`: lo que había a la vista antes de quitar lo ya ganado (para saber si «ya lo tenías»)
 */
export function sitiosQueCuentaUnaFoto({ datos, catalogos, destino, ubicacion, items = new Map(), paradaHoy = [] }) {
  const vacio = { sitios: [], por: null, posibles: [] }
  if (!ubicacion || !Number.isFinite(ubicacion.lat) || !Number.isFinite(ubicacion.lng)) return vacio
  const d = datos.destinos[destino]
  if (!d) return vacio
  const dentro = sitiosCerca({ datos, catalogos, destino, ubicacion, items, margenM: 0, sinTope: true, radioSinDatos: RADIO_SIN_DATOS_FOTO_M }).filter((s) => s.dentro)
  // (V4) `aparta_de`: dentro de una bodega, La Geria (3.000 m) no cuenta para una foto sin parada.
  const apartados = new Set(dentro.flatMap((s) => d.sitios?.[s.sitio]?.aparta_de ?? []))
  const porRadio = dentro.filter((s) => !apartados.has(s.sitio))
  const porPunto = []
  for (const id of sitiosConLogro(d)) {
    for (const p of puntosDeFotoDe(d, id)) {
      const m = metros(ubicacion, { lat: p.lat, lng: p.lng })
      if (m <= p.radio_m) {
        porPunto.push({ sitio: id, metros: Math.round(m) })
        break
      }
    }
  }
  porPunto.sort((a, b) => a.metros - b.metros)
  const tiene = (id) => {
    const g = porGanarEn(d, destino, items, id)
    return g.emblemas.length > 0 || g.pedazos.length > 0
  }
  const posibles = [...new Set([...porPunto.map((s) => s.sitio), ...porRadio.map((s) => s.sitio)])]
  // 1. La parada de ahora, si está entre los posibles y tiene algo por ganar.
  const deLaParada = (paradaHoy ?? []).filter((s) => posibles.includes(s) && tiene(s))
  if (deLaParada.length > 0) return { sitios: deLaParada, por: 'parada', posibles }
  // 2. Un punto de foto: solo el sitio de ese punto.
  if (porPunto.length > 0) return { sitios: porPunto.map((s) => s.sitio).filter(tiene), por: 'punto', posibles }
  // 2. Dentro del radio normal: todos los que tengan algo por ganar, el más cercano primero.
  return { sitios: [...porRadio].sort((a, b) => a.metros - b.metros).map((s) => s.sitio).filter(tiene), por: 'radio', posibles }
}

/**
 * Qué enseñar a partir de lo que hay cerca (lo decide el servidor para que móvil y prueba digan lo mismo):
 *   - `juego`: 'llegada' (dentro del radio de un sitio con emblema por ganar), 'mas_cerca' (a ≤150 m del borde), 'brilla' (a ≤500 m) o null.
 *   - `fuera_de_ruta`: el sitio con algo por ganar en cuyo radio estás y que no está en la ruta de hoy (H8).
 *   - `junto_a`: un sitio fuera de ruta con pedazo o emblema por ganar a ≤150 m del borde y aún no dentro (H8b; V94b).
 */
export function queEnsenar(cerca) {
  const conEmblema = cerca.filter((s) => s.hay_emblema)
  const mejorEmblema = conEmblema[0] ?? null
  let juego = null
  if (mejorEmblema) juego = mejorEmblema.dentro ? 'llegada' : mejorEmblema.al_borde_m <= METROS_MAS_CERCA ? 'mas_cerca' : mejorEmblema.al_borde_m <= METROS_BRILLA ? 'brilla' : null
  const fuera = cerca.find((s) => s.dentro && !s.en_ruta_hoy && (s.hay_emblema || s.hay_pedazo)) ?? null
  // (V94b §4b) También los sitios con emblema oculto: «Cerca de aquí» los propone sin decir que lo hay (la app no lo nombra en `junto`).
  const junto = cerca.find((s) => !s.dentro && !s.en_ruta_hoy && (s.hay_pedazo || s.hay_emblema) && s.al_borde_m <= METROS_JUNTO_A) ?? null
  return { juego, juego_sitio: mejorEmblema?.sitio ?? null, fuera_de_ruta: fuera?.sitio ?? null, junto_a: junto?.sitio ?? null }
}

/**
 * EL RETO DEL DÍA (C18): «Hoy puedes completar … te faltan 2». Una colección con 1 a 3 pedazos por ganar y TODOS esos sitios en la ruta de hoy (así se completa hoy sin cambiar nada).
 * Si hay varias, la que menos le falta y, a igual, la más avanzada. null si ninguna.
 * @returns {{ coleccion: string, nombre: string, faltan: number, total: number, sitios: {sitio, nombre, ganado, hoy}[] } | null}
 */
export function retoDelDia({ datos, catalogos, destino, items, sitiosHoy = new Set() }) {
  const d = datos.destinos[destino]
  if (!d) return null
  let mejor = null
  for (const c of d.colecciones ?? []) {
    const sinGanar = c.sitios.filter((s) => !items.has(clave(destino, 'pedazo', c.id + ':' + s)))
    if (sinGanar.length === 0 || sinGanar.length > 3) continue
    if (!sinGanar.every((s) => sitiosHoy.has(s))) continue
    const reto = { coleccion: c.id, nombre: c.nombre, faltan: sinGanar.length, total: c.sitios.length, sitios: c.sitios.map((s) => ({ sitio: s, nombre: nombreDeSitio(catalogos, destino, s), ganado: !sinGanar.includes(s), hoy: sitiosHoy.has(s) })) }
    if (!mejor || reto.faltan < mejor.faltan || (reto.faltan === mejor.faltan && reto.total - reto.faltan > mejor.total - mejor.faltan)) mejor = reto
  }
  return mejor
}

/**
 * (HOY2b, apartado 4; Eric, 5-nov) LOS RETOS DEL DÍA, todos. Salen:
 *   · TODAS las colecciones que puedes completar hoy con las paradas del día (cada pedazo que falta está en la ruta de hoy), sea cual sea el número que falte;
 *   · y las que tienen un pedazo FUERA de tu ruta (en ningún día del viaje) pero cerca de la zona de hoy: hasta 20 min en coche o 15 a pie de alguna parada de hoy («Te falta Los Hervideros y no está en tu ruta»).
 * Cada sitio lleva su estado: `visto` (con su fecha), `hoy` (en la ruta de hoy), `otro_dia` (en la ruta de otro día, con su fecha) o `fuera` (no está en la ruta; `cerca_de_hoy` dice si está cerca de la zona de hoy).
 * Las que se pueden completar hoy, primero; luego las que menos faltan; a igual, la más avanzada.
 * `diasRuta`: los días de la ruta guardada del viaje (para «En tu ruta el jueves»); `hoyFecha`: la fecha de hoy en el destino (AAAA-MM-DD); `enCoche`: 20 min en coche o 15 a pie.
 */
/**
 * (Tanda V2, H3) EL RETO DEL DÍA: UNO SOLO. Función pura sobre la lista de `retosDelDia`:
 *   · fuera las colecciones de menos de 3 sitios (adiós al «0 de 1»);
 *   · primero la que puedes completar hoy; si no, la que tiene MÁS pedazos de hoy (sitios `hoy` por ganar); desempate estable por nombre.
 * Devuelve la lista ordenada: el primero es EL reto; el resto, «las demás».
 */
export const MIN_SITIOS_RETO = 3
export function elegirRetos(retos) {
  const pedazosHoy = (r) => (r.sitios ?? []).filter((s) => s.estado === 'hoy' && !s.ganado).length
  return (retos ?? [])
    // (V2b) «Avanzan hoy»: solo las colecciones con algún sitio en la ruta de hoy sin ganar (o que se completan hoy); una que solo tiene un sitio cerca de la zona no avanza hoy.
    .filter((r) => (r.total ?? 0) >= MIN_SITIOS_RETO && (Boolean(r.completable_hoy) || pedazosHoy(r) >= 1))
    .sort((a, b) => Number(Boolean(b.completable_hoy)) - Number(Boolean(a.completable_hoy)) || pedazosHoy(b) - pedazosHoy(a) || String(a.nombre).localeCompare(String(b.nombre), 'es'))
}

export const MIN_CERCA_DE_HOY_EN_COCHE = 20
export const MIN_CERCA_DE_HOY_A_PIE = 15
const minutosDeViaje = (m, enCoche) => (enCoche ? Math.max(5, Math.round((m * 1.35) / ((40 * 1000) / 60)) + 5) : Math.max(5, Math.round(m / 80)))

export function retosDelDia({ datos, catalogos, destino, items, sitiosHoy = new Set(), diasRuta = [], hoyFecha = null, enCoche = false }) {
  const d = datos.destinos[destino]
  if (!d) return []
  const tz = d.timezone
  const fechaDe = (en) => (en ? (tz ? (parteLocal(en, tz)?.fecha ?? String(en).slice(0, 10)) : String(en).slice(0, 10)) : null)
  const otroDia = new Map()
  for (const dia of diasRuta) {
    if (!dia || dia.fecha === hoyFecha) continue
    for (const p of dia.paradas ?? []) for (const s of sitiosDeLaParada(p)) if (!otroDia.has(s)) otroDia.set(s, dia.fecha ?? null)
  }
  const coordsHoy = [...sitiosHoy].map((s) => coordenadasDeSitio(catalogos, destino, s)).filter(Boolean)
  const tope = enCoche ? MIN_CERCA_DE_HOY_EN_COCHE : MIN_CERCA_DE_HOY_A_PIE
  const retos = []
  for (const c of d.colecciones ?? []) {
    const sinGanar = c.sitios.filter((s) => !items.has(clave(destino, 'pedazo', c.id + ':' + s)))
    if (sinGanar.length === 0) continue
    const sitios = c.sitios.map((s) => {
      const it = items.get(clave(destino, 'pedazo', c.id + ':' + s))
      const co = coordenadasDeSitio(catalogos, destino, s)
      const estado = it ? 'visto' : sitiosHoy.has(s) ? 'hoy' : otroDia.has(s) ? 'otro_dia' : 'fuera'
      let cercaDeHoy = false
      if (estado === 'fuera' && co) cercaDeHoy = coordsHoy.some((h) => minutosDeViaje(metros(co, h), enCoche) <= tope)
      return { sitio: s, nombre: nombreDeSitio(catalogos, destino, s), ganado: Boolean(it), hoy: sitiosHoy.has(s), estado, fecha: it ? fechaDe(it.en) : null, dia_fecha: estado === 'otro_dia' ? (otroDia.get(s) ?? null) : null, cerca_de_hoy: cercaDeHoy }
    })
    const completableHoy = sinGanar.every((s) => sitiosHoy.has(s))
    const fueraCerca = sitios.filter((x) => x.estado === 'fuera' && x.cerca_de_hoy)
    if (!completableHoy && fueraCerca.length === 0) continue
    retos.push({ coleccion: c.id, nombre: c.nombre, faltan: sinGanar.length, total: c.sitios.length, completable_hoy: completableHoy, faltan_fuera: fueraCerca.map((x) => x.nombre), sitios })
  }
  return retos.sort((a, b) => Number(b.completable_hoy) - Number(a.completable_hoy) || a.faltan - b.faltan || b.total - b.faltan - (a.total - a.faltan))
}
