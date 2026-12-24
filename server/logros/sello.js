/**
 * (V117c) LO QUE ES GRATIS AL ACABAR UN VIAJE: el sello del pasaporte (uno por destino, para siempre), los km de la vuelta al mundo y su experiencia. Funciones puras (sin consultas), probadas en `pruebaV117c`.
 * Los números de la experiencia están en `data/logros/exp.json` (`km_del_viaje` y `sello_pasaporte`).
 */

/** Los hechos que se guardaron SIN pase (`motivo: 'sin_pase…'`): solo cuentan para lo gratis; lo demás no los mira. */
export const esSinPase = (h) => String(h?.motivo ?? '').startsWith('sin_pase')

/** El destino de cada sello estampado (`travelers.sellos_estampados`: { <viaje>: { fecha, en, destino? } }), sin repetir: uno por destino. */
export function destinosSellados(sellos, viajes, datos) {
  const salida = new Map()
  const filas = Object.entries(sellos ?? {}).sort((a, b) => String(a[1]?.en ?? '').localeCompare(String(b[1]?.en ?? '')))
  for (const [tripId, s] of filas) {
    const destino = s?.destino ?? viajes?.[tripId]?.destino
    if (!destino || !datos.destinos[destino] || salida.has(destino)) continue
    salida.set(destino, { trip_id: tripId, destino, fecha: s?.fecha ?? viajes?.[tripId]?.inicio ?? null, en: s?.en ?? null })
  }
  return salida
}

/** La EXP de los km de UN viaje: `exp` por cada `cada_km` km, redondeando hacia arriba, con `minimo` como poco. */
export function expDeKm(km, tabla) {
  const T = tabla?.km_del_viaje
  if (!T || !(km > 0)) return 0
  return Math.max(T.minimo ?? T.exp, Math.ceil(Math.round(km) / T.cada_km) * T.exp)
}

/** Las entradas de EXP gratis: los km de cada viaje acabado (sus excursiones suman al mismo viaje) y 75 por cada destino sellado. */
export function entradasGratis({ tabla, km = [], sellos = new Map() }) {
  const porViaje = new Map()
  for (const k of km) {
    const ya = porViaje.get(k.trip_id) ?? { km: 0, fin: k.fin }
    porViaje.set(k.trip_id, { km: ya.km + k.km, fin: ya.fin })
  }
  const salida = []
  for (const [trip, v] of porViaje) {
    // `km` de la vuelta al mundo cuenta solo las idas (V110d); la EXP es por los km del viaje, ida y vuelta.
    const exp = expDeKm(v.km * 2, tabla)
    if (exp > 0) salida.push({ fecha: String(v.fin).slice(0, 10), exp, tipo: 'km', clave: trip })
  }
  for (const s of sellos.values()) {
    if (tabla?.sello_pasaporte > 0) salida.push({ fecha: String(s.en ?? s.fecha ?? '').slice(0, 10), exp: tabla.sello_pasaporte, tipo: 'sello_pasaporte', clave: s.destino })
  }
  return salida
}

/** Los logros de VIAJERO (los que sin pase se guardan 30 días): país, destino, continente y los «de viajero», sin los exclusivos. */
const EXCLUSIVOS = ['viajero:fundador', 'viajero:probador', 'viajero:pionero', 'viajero:edicion_anio']
export const esLogroDeViajero = (logro) => logro === 'pais' || logro === 'destino_nuevo' || logro === 'continente' || (String(logro).startsWith('viajero:') && !EXCLUSIVOS.includes(logro))
