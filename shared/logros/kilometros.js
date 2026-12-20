/**
 * (V83) «LA VUELTA AL MUNDO»: UNA SOLA CUENTA DE KILÓMETROS para todo (el logro del servidor, la tarjeta del Perfil y la pantalla grande). Funciones puras: sin base de datos, sin reloj.
 *
 *   - (V86b) Cada viaje ACABADO suma, no al empezarlo: el viaje ha acabado cuando su último día ya pasó, o la persona lo ha cerrado ([Cerrar mi viaje] o el resumen que sale solo a las 2 h de la vuelta: `cerrado`).
 *     Suma: origen del viaje → destino (o destinos, en orden). (V110d, Eric) SOLO LAS IDAS: la vuelta a casa no suma; una excursión suma solo destino → lugar.
 *   - EN LÍNEA RECTA sobre la Tierra (el círculo máximo, como vuela un avión). Lo que se anda o se conduce dentro del destino no cuenta.
 *   - El origen es el del viaje (`route.answers.originPlace`); los destinos son los tramos de la ruta (`days[].city`), cada uno en el centro de sus paradas con coordenadas reales.
 *   - Un recorrido repetido (Barcelona → Roma dos veces) suma las dos veces. No cuentan los viajes sin acabar ni los borrados (quien llama solo pasa los viajes que existen).
 *   - Sin origen conocido (un viaje muy antiguo) o sin destino con coordenadas, ese viaje no suma nada (no se inventa).
 */

import { visitasDeExcursion } from './excursiones.js'

/** El radio medio de la Tierra, en km. */
export const RADIO_TIERRA_KM = 6371.0088
/** La vuelta entera a la Tierra por el ecuador, en km: la meta final. */
export const VUELTA_COMPLETA_KM = 40075

/** Las 9 metas del logro «La vuelta al mundo» (los mismos números y nombres que `data/logros/viajero.json › vuelta_al_mundo`): las 5 de la primera vuelta y, V90, cuatro más. */
export const METAS_VUELTA = [
  { km: 1000, nombre: 'Los primeros mil' },
  { km: 5000, nombre: 'Gran recorrido' },
  { km: 10000, nombre: 'Un cuarto de vuelta al mundo' },
  { km: 20000, nombre: 'Media vuelta al mundo' },
  { km: 40075, nombre: 'La vuelta al mundo' },
  { km: 60113, nombre: 'Vuelta y media' },
  { km: 80150, nombre: 'Dos vueltas al mundo' },
  { km: 120225, nombre: 'Tres vueltas al mundo' },
  { km: 384400, nombre: 'De la Tierra a la Luna' },
]

const RAD = Math.PI / 180
const esNumero = (n) => typeof n === 'number' && Number.isFinite(n)
const esReal = (c) => Boolean(c) && esNumero(c.lat) && esNumero(c.lng) && (c.lat !== 0 || c.lng !== 0)

/** La distancia en línea recta sobre la Tierra (haversine) entre dos puntos { lat, lng }, en km. */
export function distanciaKm(a, b) {
  const dLat = (b.lat - a.lat) * RAD
  const dLng = (b.lng - a.lng) * RAD
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLng / 2) ** 2
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Los km de un recorrido de solo ida (V110d): origen → destinos en orden, SIN la vuelta al origen. Sin origen o sin destinos, 0. */
export function kmDeRecorrido(origen, destinos) {
  if (!esReal(origen)) return 0
  const paradas = (destinos ?? []).filter(esReal)
  if (paradas.length === 0) return 0
  let km = 0
  let anterior = origen
  for (const d of paradas) {
    km += distanciaKm(anterior, d)
    anterior = d
  }
  return km
}

/**
 * Los destinos de una ruta, en orden: un destino por tramo (días CONSECUTIVOS con la misma ciudad; sin el día suelto de la vuelta), en el centro de las paradas con coordenadas reales.
 * Es la misma cuenta que `destinosDeRuta` de `src/lib/viajesPerfil.ts` (que ahora usa esta). Un tramo sin ninguna parada con coordenadas reales no sale.
 */
export function destinosDeLaRuta(route) {
  const tramos = []
  for (const dia of route?.days ?? []) {
    if (dia.isReturnLeg) continue
    const ultimo = tramos[tramos.length - 1]
    if (ultimo && ultimo.ciudad === dia.city) ultimo.dias.push(dia)
    else tramos.push({ ciudad: dia.city, dias: [dia] })
  }
  const salida = []
  for (const t of tramos) {
    const coords = t.dias.flatMap((d) => (d.stops ?? []).map((s) => s.coordinates)).filter(esReal)
    if (coords.length === 0) continue
    salida.push({
      ciudad: t.ciudad,
      lat: coords.reduce((s, c) => s + c.lat, 0) / coords.length,
      lng: coords.reduce((s, c) => s + c.lng, 0) / coords.length,
    })
  }
  return salida
}

/** El origen del viaje: { nombre, lat, lng } o null si el viaje no lo tiene (o no tiene coordenadas reales). */
export function origenDeLaRuta(route) {
  const p = route?.answers?.originPlace
  if (!p || !esReal(p.coordinates)) return null
  const nombre = String(p.name ?? p.fullName ?? '').split(',')[0].trim()
  return { nombre, lat: p.coordinates.lat, lng: p.coordinates.lng }
}

/** ¿Ya ha empezado el viaje (ha llegado al destino)? Su primer día es `hoyIso` o antes. Un viaje sin fechas no ha empezado. */
export function viajeEmpezado(route, hoyIso) {
  const inicio = route?.answers?.dateRange?.start
  return Boolean(inicio) && String(inicio) <= String(hoyIso)
}

/** (V86b) ¿Ha acabado el viaje? Ha empezado Y (su último día es anterior a `hoyIso`, o la persona lo ha cerrado: `cerrado`). Un viaje sin fechas no ha acabado. */
export function viajeAcabado(route, hoyIso, cerrado = false) {
  if (!viajeEmpezado(route, hoyIso)) return false
  const fin = route?.answers?.dateRange?.end
  return cerrado === true || (Boolean(fin) && String(fin) < String(hoyIso))
}

/**
 * Lo que suma UN viaje: `null` si no cuenta (no ha empezado o no tiene origen ni destino); si cuenta, `{ origen, destinos, km, inicio }`.
 * `route` es la ruta guardada del viaje; `hoyIso`, el día de hoy (AAAA-MM-DD).
 */
export function viajeParaLaVuelta(route, hoyIso, cerrado = false) {
  if (!viajeAcabado(route, hoyIso, cerrado)) return null
  const origen = origenDeLaRuta(route)
  const destinos = destinosDeLaRuta(route)
  if (!origen || destinos.length === 0) return null
  const km = kmDeRecorrido(origen, destinos)
  if (!(km > 0)) return null
  return { origen, destinos, km, inicio: String(route.answers.dateRange.start), fin: String(route.answers.dateRange.end ?? hoyIso) }
}

/**
 * (V90) Los recorridos de las EXCURSIONES DE UN DÍA de un viaje acabado: cada destino visitado (un `lugar`: Florencia, Venecia…) suma destino del viaje → lugar, en línea recta (V110d: solo la ida),
 * y sale como un recorrido más en «Tus recorridos» («Roma → Florencia»). Un sitio (Pompeya) no es un destino y no suma. Sin `tabla` no hay ninguno.
 */
export function excursionesParaLaVuelta(route, hoyIso, cerrado, tabla) {
  if (!tabla || !viajeAcabado(route, hoyIso, cerrado)) return []
  const base = destinosDeLaRuta(route)[0]
  if (!base) return []
  const salida = []
  for (const x of visitasDeExcursion(route, tabla)) {
    const km = distanciaKm(base, x)
    if (!(km > 0)) continue
    salida.push({ origen: { nombre: base.ciudad, lat: base.lat, lng: base.lng }, destinos: [{ ciudad: x.nombre, lat: x.lat, lng: x.lng }], km, inicio: String(route.answers.dateRange.start), fin: String(route.answers.dateRange.end ?? hoyIso), excursion: x.lugar })
  }
  return salida
}

/** (V97a) Los km de un viaje solo cuentan si se usó la app en él: al menos 3 paradas vistas (que se vea que se usó HOY). */
export const PARADAS_MINIMAS_PARA_KM = 3

/** (V97a) Las paradas distintas vistas de una ruta guardada en el móvil (`checkedInAt`). El servidor cuenta las suyas con los hechos (ubicación cerca o foto válida) y pasa `paradasVistas` ya contadas. */
export function paradasVistasDeLaRuta(route) {
  const ids = new Set()
  for (const dia of route?.days ?? []) for (const s of dia.stops ?? []) if (s?.checkedInAt) ids.add(s.id ?? `${dia.id}:${s.name}`)
  return ids.size
}

/** Los recorridos (uno por viaje que cuenta, y uno más por cada destino visitado en una excursión de un día si se pasa `tabla`) de una lista de viajes `{ id, route }`, en el orden en que acabaron. */
export function viajesDeLaVuelta(viajes, hoyIso, tabla = null) {
  const salida = []
  for (const v of viajes ?? []) {
    // (V97a) Un viaje sin al menos 3 paradas vistas no suma km (ni él ni sus excursiones). Sin `paradasVistas` (quien no sabe contarlas) no se mira.
    if (v.paradasVistas != null && v.paradasVistas < PARADAS_MINIMAS_PARA_KM) continue
    const r = viajeParaLaVuelta(v.route, hoyIso, v.cerrado === true)
    if (r) salida.push({ id: v.id, ...r })
    for (const x of excursionesParaLaVuelta(v.route, hoyIso, v.cerrado === true, tabla)) salida.push({ id: v.id, ...x })
  }
  // (V86b) En el orden en que ACABARON (es cuando se ganan los km).
  return salida.sort((a, b) => a.fin.localeCompare(b.fin) || a.inicio.localeCompare(b.inicio) || String(a.id).localeCompare(String(b.id)))
}

/** La clave de un recorrido (para juntar los repetidos): «Barcelona → Roma» (o «Barcelona → Roma → Florencia»). */
export const nombreDeRecorrido = (origen, destinos) => [origen.nombre, ...destinos.map((d) => d.ciudad)].join(' → ')

/**
 * «Tus recorridos»: una fila por recorrido distinto, de más km a menos. Un recorrido repetido es una sola fila con «N viajes» y la suma de sus km.
 * Cada fila lleva el origen y los destinos (para dibujar su arco).
 */
export function recorridosDe(viajes) {
  const filas = new Map()
  for (const v of viajes) {
    const nombre = nombreDeRecorrido(v.origen, v.destinos)
    const f = filas.get(nombre)
    if (f) {
      f.viajes += 1
      f.km += v.km
    } else filas.set(nombre, { nombre, origen: v.origen, destinos: v.destinos, viajes: 1, km: v.km })
  }
  return [...filas.values()].sort((a, b) => b.km - a.km || a.nombre.localeCompare(b.nombre))
}

/** Los km de todos los viajes (suma de cada recorrido, repetidos incluidos). */
export const kmTotales = (viajes) => viajes.reduce((s, v) => s + v.km, 0)

/** Cuánto se ha dado de la vuelta al mundo, de 0 a 1 (sin pasarse de 1). */
export const fraccionDeVuelta = (km) => Math.max(0, Math.min(1, km / VUELTA_COMPLETA_KM))

/** Las metas ya conseguidas con esos km (999 → ninguna; 1.000 → la primera; 40.075 → las cinco). */
export const metasConseguidas = (km) => METAS_VUELTA.filter((m) => Math.round(km) >= m.km)

/** La siguiente meta (null si ya están todas) y cuántos km faltan para ella. */
export function siguienteMeta(km) {
  const m = METAS_VUELTA.find((x) => Math.round(km) < x.km)
  return m ? { ...m, faltan: Math.max(0, m.km - Math.round(km)) } : null
}

/** Los km hasta una meta: cuántos faltan para dar la vuelta entera. */
export const faltanParaLaVuelta = (km) => Math.max(0, VUELTA_COMPLETA_KM - Math.round(km))

/**
 * Para el servidor: cada viaje que cuenta con sus km y el día en que empezó y acabó, en orden (lo que necesita el cerebro de los logros).
 * `{ trip_id, inicio, fin, km }[]`
 */
export function kmPorViaje(viajes, hoyIso, tabla = null) {
  return viajesDeLaVuelta(viajes, hoyIso, tabla).map((v) => ({ trip_id: v.id, inicio: v.inicio, fin: v.fin, km: v.km }))
}

/** Un número de km con punto de miles («25.980»), también con 4 cifras (en español, «5000» sin punto, no vale: la app siempre lo pone). */
export function textoDeKm(km) {
  return String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}
