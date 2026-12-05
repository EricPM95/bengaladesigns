/**
 * (V95b) EL MAPA DE LOGROS: lo que el mapa de un destino puede pintar. Función pura (no lee ni escribe en la base: recibe lo ya cargado).
 *  · gemas: TODOS los sitios que dan gema en alguna colección del destino, con en cuáles ya se ha ganado (y cuándo);
 *  · trofeos: SOLO los emblemas ocultos y los Dorados YA ENCONTRADOS. Lo no encontrado no viaja nunca (ni su nombre ni su punto);
 *  · la colección oculta de los Dorados, solo si ya se ha conseguido.
 * No importa nada que lea archivos: la usan igual el servidor y el modo demo del navegador.
 */
import { clave, parteLocal } from './motor.js'
import { sitiosDeId, sitiosDeLaParada } from './sitios.js'
import { LOGRO_COLECCION_DORADOS, LOGRO_DORADO, doradosDe, idDeColeccionDorada } from './dorados.js'

export function mapaDeLogros({ datos, catalogos, destino, items, hechos = [], viaje = null, hoy = null, retoDe = null }) {
  const d = datos.destinos[destino]
  if (!d) return { ok: false, motivo: 'sin_logros' }
  const catalogo = catalogos[destino] ?? {}
  const tz = d.timezone
  const cuando = (en) => {
    if (!en) return { fecha: null, hora: null }
    const p = tz ? parteLocal(en, tz) : null
    if (!p) return { fecha: new Date(en).toISOString().slice(0, 10), hora: null }
    return { fecha: p.fecha, hora: `${String(p.hora).padStart(2, '0')}:${String(p.minuto).padStart(2, '0')}` }
  }
  // El punto, la zona y lo que dura la visita de un sitio: del catálogo; los que no son parada (las bodegas), de «solo lista».
  const fichaDe = (id) => (catalogo.places ?? []).find((p) => p.id === id) ?? (catalogo.lugares_solo_lista ?? []).find((p) => p.id === id) ?? null
  const puntoDe = (id) => {
    const x = fichaDe(id)?.coordinates
    return Array.isArray(x) && x.length === 2 ? { lat: x[0], lng: x[1] } : null
  }
  const nombre = (id) => fichaDe(id)?.name ?? id
  // En qué paradas de la ruta guardada está cada sitio (el móvil lo cruza con su ruta, que puede ir por delante).
  const paradas = new Map()
  for (const dia of viaje?.dias ?? []) {
    for (const p of dia.paradas ?? []) {
      for (const s of sitiosDeLaParada(p)) {
        const lista = paradas.get(s) ?? []
        lista.push({ fecha: dia.fecha ?? null, nombre: p.nombre ?? p.name ?? null })
        paradas.set(s, lista)
      }
    }
  }

  const colecciones = []
  const gemas = new Map()
  for (const c of d.colecciones ?? []) {
    let n = 0
    for (const s of c.sitios) {
      const it = items.get(clave(destino, 'pedazo', `${c.id}:${s}`)) ?? null
      if (it) n++
      let g = gemas.get(s)
      if (!g) {
        const punto = puntoDe(s)
        if (!punto) continue
        const f = fichaDe(s)
        g = { sitio: s, nombre: nombre(s), ...punto, zona: catalogo.zones?.[f?.zone]?.name ?? null, minutos: f?.duration_minutes ?? null, colecciones: [], paradas: paradas.get(s) ?? [] }
        gemas.set(s, g)
      }
      g.colecciones.push({ id: c.id, ganada: Boolean(it), ...cuando(it?.en), trip_id: it?.trip_id ?? null })
    }
    colecciones.push({ id: c.id, nombre: c.nombre, corto: c.corto ?? c.nombre, n, total: c.sitios.length })
  }

  const trofeos = []
  for (const em of d.emblemas ?? []) {
    const it = items.get(clave(destino, 'emblema', em.id)) ?? null
    if (!it) continue
    // Dónde se encontró: el de sitio, en su sitio; los de momento (Madrugador…), donde se hizo la foto que lo dio.
    let sitio = em.sitio ?? null
    if (!sitio) {
      const t = new Date(it.en).getTime()
      const h = hechos.find((x) => !x.deshecho_en && x.sitio && new Date(x.instante).getTime() === t)
      sitio = h ? (sitiosDeId(d, h.sitio).find((s) => puntoDe(s)) ?? h.sitio) : null
    }
    const punto = sitio ? puntoDe(sitio) : null
    if (!punto) continue
    trofeos.push({ tipo: 'emblema', id: em.id, titulo: em.sitio ? nombre(em.sitio) : em.nombre, linea: em.sitio ? em.nombre : em.linea, ...punto, ...cuando(it.en), trip_id: it.trip_id ?? null })
  }
  const conjunto = doradosDe(datos, destino)
  const doradosHallados = []
  for (const s of conjunto?.sitios ?? []) {
    const it = [...items.values()].find((x) => x.logro === LOGRO_DORADO && x.escalon === `${destino}:${s.id}`) ?? null
    if (!it) continue
    doradosHallados.push(s.id)
    trofeos.push({ tipo: 'dorado', id: s.id, titulo: s.nombre, linea: s.linea, dibujo: s.dibujo, foto: s.foto ?? null, lat: s.lat, lng: s.lng, ...cuando(it.en), trip_id: it.trip_id ?? null })
  }
  const completa = [...items.values()].some((x) => x.logro === LOGRO_COLECCION_DORADOS && x.escalon === destino)

  // El reto del día, con la misma cuenta que «cerca de aquí» y con las paradas de hoy de la ruta guardada.
  let reto = null
  if (viaje && hoy && hoy >= viaje.inicio && hoy <= viaje.fin) {
    const sitiosHoy = new Set((viaje.dias ?? []).filter((x) => x.fecha === hoy).flatMap((x) => (x.paradas ?? []).flatMap((p) => sitiosDeLaParada(p))))
    reto = retoDe?.({ sitiosHoy, diasRuta: viaje.dias ?? [] }) ?? null
  }

  return {
    ok: true,
    destino,
    ciudad: d.ciudad,
    colecciones,
    gemas: [...gemas.values()],
    trofeos,
    dorados_nombre: conjunto?.nombre ?? null,
    dorados_hallados: doradosHallados,
    coleccion_dorada: completa && conjunto ? { id: idDeColeccionDorada(destino), nombre: conjunto.nombre, total: conjunto.sitios.length, ids: doradosHallados } : null,
    reto,
    viaje: viaje ? { id: viaje.id, inicio: viaje.inicio, fin: viaje.fin, hoy } : null,
  }
}
