/**
 * (V90) LUGARES VISITADOS EN UNA EXCURSIÓN DE UN DÍA. Funciones puras (sin base de datos ni reloj). `tabla` = `data/destinos/lugares_de_excursion.json`: { <destino>: { <lugar>: { nombre, tipo, pais, iso, lat, lng, excursiones[], aliases[] } } }.
 *   · Una excursión hecha ([He terminado] de una organizada o la visita por libre que ve el GPS; `route.excursionesHechas`) lleva el id de la excursión y los nombres de sus sitios: de ahí sale el LUGAR.
 *   · Cuenta como DESTINO VISITADO (pasaporte, destinos, km de «La vuelta al mundo») solo si es un `lugar` (Florencia, Venecia, Nápoles…); un `sitio` (Pompeya) da su emblema, no es un destino.
 *   · Un lugar sale una sola vez por viaje (el primer día que se hizo).
 */
const sin = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()

/** El lugar de una excursión hecha `{ id, sitios[] }`: por el id de la excursión y, si no, por el nombre de sus sitios. null si no es de ningún lugar conocido. */
export function lugarDeExcursion(tabla, hecha) {
  const sitios = (hecha?.sitios ?? []).map(sin)
  for (const [destino, lugares] of Object.entries(tabla ?? {})) {
    if (destino.startsWith('_')) continue
    for (const [id, l] of Object.entries(lugares)) {
      if (hecha?.id && (l.excursiones ?? []).includes(hecha.id)) return { id, destino, ...l }
    }
    for (const [id, l] of Object.entries(lugares)) {
      const nombres = [l.nombre, ...(l.aliases ?? [])].map(sin)
      if (sitios.some((s) => nombres.includes(s))) return { id, destino, ...l }
    }
  }
  return null
}

/** Los lugares VISITADOS en las excursiones de una ruta (con su fecha), uno por lugar. `soloDestinos`: solo los de `tipo: 'lugar'` (los que cuentan como destino). */
export function visitasDeExcursion(route, tabla, { soloDestinos = true } = {}) {
  const salida = new Map()
  for (const h of [...(route?.excursionesHechas ?? [])].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))) {
    const l = lugarDeExcursion(tabla, h)
    if (!l || (soloDestinos && (l.tipo !== 'lugar' || l.parte_del_destino === true))) continue
    if (!salida.has(l.id)) salida.set(l.id, { lugar: l.id, nombre: l.nombre, tipo: l.tipo, pais: l.pais, iso: l.iso, lat: l.lat, lng: l.lng, fecha: String(h.fecha), destino: l.destino })
  }
  return [...salida.values()]
}

/** El punto { lat, lng } de un destino o lugar por su nombre o id (para el mapa del pasaporte). null si no se conoce. */
export function puntoDeLugar(tabla, nombre) {
  const buscado = sin(nombre)
  for (const lugares of Object.values(tabla ?? {})) {
    if (!lugares || typeof lugares !== 'object') continue
    for (const [id, l] of Object.entries(lugares)) {
      if (typeof l !== 'object') continue
      if (id === buscado || [l.nombre, ...(l.aliases ?? [])].map(sin).includes(buscado)) return { lat: l.lat, lng: l.lng, nombre: l.nombre, iso: l.iso }
    }
  }
  return null
}
