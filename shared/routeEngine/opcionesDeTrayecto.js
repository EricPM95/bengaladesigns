/**
 * (V104a, Eric 15-dic) QUÉ TRANSPORTES SE OFRECEN en el trayecto entre dos paradas. UNA sola regla para todos los destinos y para lo que sale de Mapbox, de las líneas de
 * `transitLines.js` o de un tramo escrito a mano (`transitLabel`, «Bus 23, unos 20 min»); la usan DÍAS (`StopConnector`), HOY y las pruebas.
 *
 *  1. Menos de 15 min andando: solo andando. Ni hoja para elegir.
 *  2. 15 min o más andando: por defecto, andando; la hoja ofrece SOLO lo que tarda IGUAL O MENOS que andar. Nunca una opción que tarde más.
 *  3. El taxi solo se ofrece si su tiempo es FIABLE (`taxiEsFiable`): mejor sin opción que con un número falso (caso real: Coliseo → Museos Vaticanos «48 min en taxi»).
 *  4. Sin tiempo andando no se puede comparar: no se ofrece nada más (nunca un número inventado).
 */
export const ANDAR_SOLO_MENOS_DE_MIN = 15
/** Un taxi por una ciudad: por debajo de esto el tiempo de Mapbox no es de un coche circulando (calles cerradas, parques, un rodeo sin salida); por encima, no es de una ciudad. */
export const TAXI_VELOCIDAD_MIN_KMH = 12
export const TAXI_VELOCIDAD_MAX_KMH = 80
/** La carretera puede ser más larga que la línea recta, pero no más de esto (más un margen fijo para las distancias cortas): un rodeo de 4,6 veces la recta no es un trayecto, es un error de calle. */
export const TAXI_RODEO_MAX = 1.9
export const TAXI_RODEO_MARGEN_M = 300
/** Los números del motor de las rutas para un taxi escrito (`listasTrip.js › transitMin`), por si hace falta una cifra sin Mapbox: metros / 350 + 6, y 8 como mínimo. */
export const estimarTaxiMin = (rectaM) => Math.max(8, Math.round(rectaM / 350) + 6)
/** Andando por la ciudad: 1,3 de rodeo a 80 m por minuto (la misma cuenta del motor cuando Mapbox no contesta). */
export const estimarAndarMin = (rectaM) => Math.max(1, Math.round((rectaM * 1.3) / 80))

/** Distancia en línea recta (metros) entre dos puntos {lat, lng}. */
/** @param {{ lat: number, lng: number }} a @param {{ lat: number, lng: number }} b @returns {number} */
export function rectaEntre(a, b) {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

/**
 * ¿Es de fiar el tiempo del taxi que da Mapbox (perfil `driving`)? Se mira contra lo que no puede fallar: la línea recta entre los dos sitios.
 *  · la carretera no puede ser mucho más larga que la recta (rodeo) ni más corta que ella;
 *  · el coche no puede ir más despacio que un tráfico muy malo ni más deprisa que una carretera.
 * Devuelve { fiable, motivo }. Sin alguno de los tres datos, no es fiable.
 */
/** @param {{ rectaM: number, taxiM: number, taxiMin: number }} datos @returns {{ fiable: boolean, motivo: string | null }} */
export function taxiEsFiable({ rectaM, taxiM, taxiMin }) {
  if (![rectaM, taxiM, taxiMin].every((n) => Number.isFinite(n) && n > 0)) return { fiable: false, motivo: 'sin_datos' }
  if (taxiM < rectaM * 0.9) return { fiable: false, motivo: 'mas_corto_que_la_recta' }
  if (taxiM > rectaM * TAXI_RODEO_MAX + TAXI_RODEO_MARGEN_M) return { fiable: false, motivo: 'rodeo' }
  const kmh = taxiM / 1000 / (taxiMin / 60)
  if (kmh < TAXI_VELOCIDAD_MIN_KMH) return { fiable: false, motivo: 'muy_lento' }
  if (kmh > TAXI_VELOCIDAD_MAX_KMH) return { fiable: false, motivo: 'muy_rapido' }
  return { fiable: true, motivo: null }
}

/** «Bus 40 y 64» → ['40', '64'] · «Metro A» → ['A'] · «Tranvía 8» → ['8'] · «Bus 23» → ['23']. Sin la palabra «Bus/Metro/Tranvía»: el icono ya lo dice. */
/** @param {string | null | undefined} nombre @returns {string[]} */
export function lineasDe(nombre) {
  const sinPalabra = String(nombre ?? '').replace(/^\s*(el|la|un|una)\s+/i, '').replace(/^\s*(bus|autob[uú]s|metro|tranv[ií]a|tram)\s*/i, '').trim()
  return sinPalabra.split(/\s*(?:,|\by\b|\bo\b|\/)\s*/i).map((x) => x.trim()).filter(Boolean)
}

/** Qué clase de transporte es un nombre («Bus 40 y 64», «Metro A», «Tranvía 8», «Un taxi»). */
/** @param {string | null | undefined} nombre @returns {'bus' | 'metro' | 'tram' | 'taxi'} */
export function claseDe(nombre) {
  const t = String(nombre ?? '')
  if (/taxi/i.test(t) && !/bus|metro|tranv/i.test(t)) return 'taxi'
  if (/metro/i.test(t)) return 'metro'
  if (/tranv|tram/i.test(t)) return 'tram'
  return 'bus'
}

/** Un tramo escrito («Bus 23, unos 20 min», «Un taxi, unos 17 min», «🚌 El bus 40 o el 64, unos 25 min»): su primera opción, con su clase, sus números y sus minutos (null si no los dice). */
/** @param {string | null | undefined} texto @returns {{ clase: 'bus' | 'metro' | 'tram' | 'taxi', nombre: string, lineas: string[], minutos: number | null }} */
export function leerTramoEscrito(texto) {
  const label = String(texto ?? '')
  const m = /(\d+)\s*min/.exec(label)
  const limpio = label.replace(/^[^\p{L}\p{N}]+/u, '')
  const cabeza = limpio.split(',')[0].split(/\s+o\s+/i)[0].trim().replace(/^(un|una|el|la)\s+/i, '')
  const nombre = cabeza.charAt(0).toUpperCase() + cabeza.slice(1)
  const clase = claseDe(cabeza)
  return { clase, nombre, lineas: clase === 'taxi' ? [] : lineasDe(cabeza), minutos: m ? Number(m[1]) : null }
}

/**
 * Las opciones que SÍ tienen sentido en un trayecto, la primera es la de por defecto (andando).
 *   andando:  { min, m }                       — obligatorio (sin él, no hay nada que comparar: se devuelve [])
 *   taxi:     { min, m, rectaM } | null        — de Mapbox `driving`; pasa por `taxiEsFiable`
 *   transito: { min, clase, nombre, lineas, estimado? } | null — de `findTransitLine` o de un tramo escrito
 *   taxiEscrito: { min } | null                — un «Un taxi, unos 17 min» escrito (cifra del motor, a partir de la línea recta): vale sin Mapbox
 * Devuelve [{ mode: 'walking' | 'transit' | 'driving', min, m?, clase?, nombre?, lineas? }].
 */
/**
 * @typedef {{ mode: 'walking' | 'transit' | 'driving', min: number, m?: number | null, clase?: string, nombre?: string, lineas?: string[], estimado?: boolean }} OpcionDeTrayecto
 * @param {{ andando?: { min: number, m?: number | null } | null, taxi?: { min: number, m: number, rectaM: number } | null, transito?: { min: number, clase: string, nombre: string, lineas: string[], estimado?: boolean } | null, taxiEscrito?: { min: number } | null }} datos
 * @returns {OpcionDeTrayecto[]}
 */
export function opcionesDelTrayecto({ andando = null, taxi = null, transito = null, taxiEscrito = null }) {
  if (!andando || !Number.isFinite(andando.min) || andando.min <= 0) return []
  /** @type {OpcionDeTrayecto[]} */
  const opciones = [{ mode: 'walking', min: andando.min, m: andando.m ?? null }]
  if (andando.min < ANDAR_SOLO_MENOS_DE_MIN) return opciones
  if (transito && Number.isFinite(transito.min) && transito.min <= andando.min) {
    opciones.push({ mode: 'transit', min: transito.min, clase: transito.clase, nombre: transito.nombre, lineas: transito.lineas, ...(transito.estimado ? { estimado: true } : {}) })
  }
  if (taxiEscrito && Number.isFinite(taxiEscrito.min) && taxiEscrito.min <= andando.min) {
    opciones.push({ mode: 'driving', min: taxiEscrito.min, m: null, estimado: true })
  } else if (taxi && Number.isFinite(taxi.min) && taxi.min <= andando.min && taxiEsFiable({ rectaM: taxi.rectaM, taxiM: taxi.m, taxiMin: taxi.min }).fiable) {
    opciones.push({ mode: 'driving', min: taxi.min, m: taxi.m })
  }
  return opciones
}
