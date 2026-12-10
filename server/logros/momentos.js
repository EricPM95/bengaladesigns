/**
 * LOS MOMENTOS (Tanda 8A): de lo nuevo que ha ganado alguien tras un Visto o una foto, la lista en el orden en que se enseña. Las pantallas llegan en la 8b.
 *
 * El orden sale de `data/logros/ajustes.json › orden_momentos` (lo que suma, colecciones completadas, emblema, sello, país y destino nuevos, maravilla y Patrimonio,
 * logros de viajero), el ÚNICO sitio donde se decide (Tanda 8B2). Si Design pone otro orden en «Logros · Momentos», se cambia ahí, sin tocar el código.
 * Cada momento lleva `primera_vez`. La frase de suspense de antes del emblema sale SOLO la primera vez, al azar y sin repetir la última que vio esa persona;
 * al volver a verlo guardado, sin frase.
 */

import { textoDeKm } from '../../shared/logros/kilometros.js'
import { GLOBAL, categoriaDe, clave, paisDeDestino } from './motor.js'
import { nombreDeSitio } from './datos.js'
import { doradoDeClave } from './dorados.js'

const rellenar = (texto, v) => String(texto ?? '').replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? `{${k}}`))
/** (V90) El nombre de un lugar de excursión («florencia» → «Florencia»). */
const nombreDeLugar = (datos, id) => Object.values(datos.lugares ?? {}).map((l) => l?.[id]?.nombre).find(Boolean) ?? id
const MAYUS = (s) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * (V59) LO QUE ACABAS DE CONSEGUIR, en una frase, para un logro de viajero de «contar» que no trae la suya (la línea del logro es la descripción general: «Patrimonios de la Humanidad que has visitado.»).
 * Con 1: «Tu primer Patrimonio de la Humanidad». Con más: «Ya son 5 Patrimonios de la Humanidad». Sin dato del logro, null (se queda la línea de siempre).
 */
const COSAS_QUE_CUENTAN = {
  paises: ['país', 'países', 'primer'],
  destinos: ['destino', 'destinos', 'primer'],
  capitales: ['capital', 'capitales', 'primera'],
  maravillas: ['maravilla del mundo', 'maravillas del mundo', 'primera'],
  patrimonios: ['Patrimonio de la Humanidad', 'Patrimonios de la Humanidad', 'primer'],
  viajes: ['viaje', 'viajes', 'primer'],
  emblemas: ['emblema oculto', 'emblemas ocultos', 'primer'],
  colecciones: ['colección completa', 'colecciones completas', 'primera'],
}
const loQueConsigues = (def, escalon) => {
  // (V83) «La vuelta al mundo»: los escalones son kilómetros («5.000 km en línea recta»).
  if (def?.tipo === 'contar' && def.que === 'km' && Number(escalon) > 0) return `${textoDeKm(escalon)} km en línea recta`
  const c = def?.tipo === 'contar' ? COSAS_QUE_CUENTAN[def.que] : null
  const n = Number(escalon)
  if (!c || !(n > 0)) return null
  return n === 1 ? `Tu ${c[2]} ${c[0]}` : `Ya son ${n} ${c[1]}`
}

/** La frase de suspense: al azar entre las de los ajustes, sin repetir la última que vio esa persona. */
export function elegirFrase(frases, ultima, azar = Math.random) {
  const posibles = frases.filter((f) => f !== ultima)
  const lista = posibles.length > 0 ? posibles : frases
  return lista[Math.min(lista.length - 1, Math.floor(azar() * lista.length))]
}

/**
 * @param {object} e
 * @param {object} e.datos
 * @param {Array}  e.nuevos      lo que hay en «después» y no en «antes» (motor.diferencia)
 * @param {Map}    e.despues     todo lo ganado después
 * @param {Map}    e.antes       todo lo ganado antes
 * @param {string|null} e.ultimaFrase  la última frase de suspense que vio esta persona
 * @param {object} [e.viajes]    (V39) los viajes conocidos { [trip_id]: { destino… } }: de ahí sale el país de «Tu país» cuando lo ganado viene de la base (sin la marca del cálculo)
 * @param {object} [e.numeros]   (V96) el número de orden de lo exclusivo: { pionero: { [destino]: n }, probador: n } (Primeras huellas «37 / 100», Edición Cero «Nº 07 / 50»); sin él, el momento no lleva número
 * @param {Function} [e.azar]
 * @returns {Array<object>} los momentos, en orden
 */
/**
 * El número que lleva un exclusivo: el puesto de Primeras huellas en su destino y el de Edición Cero. (V99b) Una cuenta de administrador no ocupa número (V97a): con `numeros.admin` y sin número, la chapa dice «PRUEBA»
 * en vez de salir vacía. Sin saberlo (y sin ser administrador), null: no se pone.
 */
export const numeroDeExclusivo = (id, destino, numeros) => {
  if (id !== 'pionero' && id !== 'probador') return null
  const n = id === 'pionero' ? (numeros?.pionero?.[destino] ?? null) : (numeros?.probador ?? null)
  return n ?? (numeros?.admin ? 'PRUEBA' : null)
}

export function armarMomentos({ datos, nuevos, despues, antes, ultimaFrase = null, azar = Math.random, viajes = null, catalogos = null, numeros = null }) {
  const ajustes = datos.ajustes
  // (V91) El nombre del sitio («Panteón») para el resumen del sitio: del catálogo del destino; sin catálogo, no se pone (el resumen cae a «Este sitio»).
  const nombreDe = (destino, id) => (catalogos && id ? nombreDeSitio(catalogos, destino, id) : null)
  const salida = []
  const orden = (tipo) => {
    // (V95a) Los Dorados van los primeros (`orden_momentos_dorados`); lo demás, como siempre.
    const i = [...(ajustes.orden_momentos_dorados ?? []), ...ajustes.orden_momentos].indexOf(tipo)
    return i < 0 ? 99 : i
  }
  const cuenta = (logro, hasta) => [...despues.values()].filter((it) => it.logro === logro && new Date(it.en) <= new Date(hasta.en)).length
  const pedazosPorColeccion = new Map()
  const sellosPorId = new Map()
  let frase = ultimaFrase

  for (const it of nuevos) {
    const d = datos.destinos[it.destino] ?? null
    const cat = categoriaDe(it.logro)
    if (cat === 'emblema') {
      const em = d.emblemas.find((x) => x.id === it.escalon)
      const f = elegirFrase(ajustes.frases_suspense, frase, azar)
      frase = f
      salida.push({ tipo: 'emblema', cat: 'emblema', clave: it.clave, id: em.id, destino: it.destino, nombre: em.nombre, linea: em.linea, momento: em.tipo === 'momento', maravilla: d.sitios?.[em.sitio]?.maravilla ?? null, sitio: em.sitio ?? null, sitio_nombre: nombreDe(it.destino, em.sitio), primera_vez: true, frase: f, en: it.en })
    } else if (cat === 'sitio_unico') {
      // (V90) El emblema de un sitio único (Pompeya): sale como un emblema (misma escena de cine, mismos tiempos), sin destino ni maravilla.
      const u = datos.unicos?.sitios?.[it.escalon]
      if (!u) continue
      const f = elegirFrase(ajustes.frases_suspense, frase, azar)
      frase = f
      salida.push({ tipo: 'emblema', cat: 'sitio_unico', clave: it.clave, id: u.emblema.id, destino: '*', unico: true, sitio_unico: it.escalon, nombre: u.emblema.nombre, linea: u.emblema.linea, lugar: u.emblema.lugar, momento: false, maravilla: null, primera_vez: true, frase: f, en: it.en })
    } else if (cat === 'dorado') {
      // (V95a) Un Dorado: su pantalla (DR6) lleva todo lo que se lee, la foto y el punto exacto.
      const x = doradoDeClave(datos, it.escalon)
      if (!x) continue
      const hallados = [...despues.values()].filter((o) => o.logro === 'dorado' && o.escalon.startsWith(`${x.destino}:`) && new Date(o.en) <= new Date(it.en)).length
      const s = x.dorado
      salida.push({ tipo: 'dorado', cat: 'dorado', clave: it.clave, id: x.id, destino: x.destino, ciudad: datos.destinos[x.destino].ciudad, nombre: s.nombre, linea: s.linea, texto: s.texto, donde: s.donde, lat: s.lat, lng: s.lng, dibujo: s.dibujo, foto: s.foto ?? null, n: hallados, total: x.conjunto.sitios.length, conjunto: x.conjunto.nombre, en_coche: Boolean(x.conjunto.en_coche), primera_vez: true, en: it.en })
    } else if (cat === 'coleccion_dorados') {
      // (V95a) La colección oculta, al encontrar el quinto: su animación (CD-ANIM).
      const conjunto = datos.destinos[it.escalon]?.dorados
      if (!conjunto) continue
      salida.push({ tipo: 'coleccion_dorados', cat: 'coleccion_dorados', clave: it.clave, destino: it.escalon, nombre: conjunto.nombre, linea: conjunto.linea_coleccion, simbolo: conjunto.simbolo, dibujos: conjunto.sitios.map((s) => s.dibujo), total: conjunto.sitios.length, primera_vez: true, en: it.en })
    } else if (cat === 'pedazo') {
      const [col, sitio] = it.escalon.split(':')
      if (!pedazosPorColeccion.has(col)) pedazosPorColeccion.set(col, { destino: it.destino, sitios: [] })
      pedazosPorColeccion.get(col).sitios.push(sitio)
    } else if (cat === 'coleccion') {
      const c = d.colecciones.find((x) => x.id === it.escalon)
      salida.push({ tipo: 'coleccion', cat: 'coleccion', clave: it.clave, id: c.id, destino: it.destino, nombre: c.nombre, linea: c.al_completar, primera_vez: true, en: it.en })
    } else if (cat === 'sello') {
      const [sid, grado] = it.escalon.split(':')
      const anterior = sellosPorId.get(sid)
      const s = d.sellos.find((x) => x.id === sid)
      const g = s.grados.find((x) => x.grado === grado)
      // Solo sube un grado a la vez en pantalla: si se ganan varios de golpe, sale el más alto.
      if (!anterior || s.grados.indexOf(g) > s.grados.indexOf(anterior.g)) sellosPorId.set(sid, { s, g, it, d })
    } else if (cat === 'pais') {
      // (V39) Su propio país no saca «País nuevo»: cuenta (pasaporte, EXP) pero la pantalla es el primer escalón de «Tu país».
      if (it.propio) continue
      salida.push({ tipo: 'pais', cat: 'pais', clave: it.clave, pais: it.escalon, n: cuenta('pais', it), nombre: `Tu país número ${cuenta('pais', it)}: ${it.escalon}`, primera_vez: true, en: it.en })
    } else if (cat === 'destino_nuevo') {
      const dd = datos.destinos[it.escalon]
      salida.push({ tipo: 'destino_nuevo', cat: 'destino_nuevo', clave: it.clave, destino: it.escalon, n: cuenta('destino_nuevo', it), nombre: `Tu destino número ${cuenta('destino_nuevo', it)}: ${dd?.ciudad ?? nombreDeLugar(datos, it.escalon)}`, primera_vez: true, en: it.en })
    } else if (cat === 'continente') {
      salida.push({ tipo: 'continente', cat: 'continente', clave: it.clave, continente: it.escalon, nombre: `Nuevo continente: ${it.escalon}`, primera_vez: true, en: it.en })
    } else if (cat === 'maravilla') {
      const m = datos.viajero.maravillas[it.escalon]
      // (8B5) `maravillas`: TODAS las que lleva el viajero hasta esta (la medalla pinta en oro las que tiene de verdad, no las "n primeras").
      const tiene = [...despues.values()].filter((x) => x.logro === 'maravilla' && new Date(x.en) <= new Date(it.en)).sort((a, b) => new Date(a.en) - new Date(b.en)).map((x) => x.escalon)
      // (V91) El sitio de la maravilla (el que la lleva en sus datos), para el resumen del sitio.
      const dMar = Object.values(datos.destinos).find((x) => Object.values(x.sitios ?? {}).some((s) => s?.maravilla === it.escalon))
      const sitioMar = dMar ? Object.keys(dMar.sitios).find((k) => dMar.sitios[k]?.maravilla === it.escalon) : null
      salida.push({ tipo: 'maravilla', cat: 'maravilla', clave: it.clave, id: it.escalon, sitio: sitioMar ?? null, sitio_nombre: dMar ? nombreDe(dMar.clave, sitioMar) : null, n: cuenta('maravilla', it), maravillas: tiene, nombre: m?.nombre ?? it.escalon, linea: m?.linea ?? null, primera_vez: true, en: it.en })
    } else if (cat === 'patrimonio') {
      const p = Object.values(datos.destinos).map((x) => x.patrimonios?.[it.escalon]).find(Boolean)
      salida.push({ tipo: 'patrimonio', cat: 'patrimonio', clave: it.clave, id: it.escalon, n: cuenta('patrimonio', it), nombre: p?.nombre ?? it.escalon, primera_vez: true, en: it.en })
    } else if (cat === 'viajero') {
      const id = it.logro.slice('viajero:'.length)
      const def = datos.viajero.logros.find((x) => x.id === id)
      const esc = def?.escalones?.find((x) => String(x.n) === String(it.escalon))
      const dd = datos.destinos[it.destino]
      // (V39) {pais}: el país de «Tu país» (de la marca del cálculo o, si viene de la base, del destino de su viaje); sin saberlo, «tu país».
      const pais = it.pais ?? paisDeDestino(datos.destinos[viajes?.[it.trip_id]?.destino]) ?? 'tu país'
      const vals = { ciudad: dd?.ciudad ?? '', anio: it.escalon, total: dd?.emblemas?.length ?? '', limite: dd?.pionero?.limite ?? '', n: it.escalon, pais }
      const nombre = rellenar(esc?.nombre ?? def?.nombre ?? id, vals)
      const linea = esc?.linea ? rellenar(esc.linea, vals) : (loQueConsigues(def, it.escalon) ?? rellenar(def?.linea ?? '', vals))
      // (V96) El número de orden de Primeras huellas (el puesto entre los viajeros de ese destino) y de Edición Cero (el orden en que se dio); sin saberlo, no se pone.
      const numero = numeroDeExclusivo(id, it.destino, numeros)
      const de = id === 'pionero' ? (dd?.pionero?.limite ?? null) : id === 'probador' ? (ajustes.probador?.limite ?? null) : null
      salida.push({ tipo: 'viajero', cat: 'viajero', clave: it.clave, logro: id, escalon: it.escalon, destino: it.destino, nombre: MAYUS(nombre), linea, ...(numero != null ? { numero, de } : {}), primera_vez: true, en: it.en })
    }
  }

  // Lo que suma: una línea por colección y por sello, con «1 de 8».
  for (const [col, info] of pedazosPorColeccion) {
    const d = datos.destinos[info.destino]
    const c = d.colecciones.find((x) => x.id === col)
    const n = c.sitios.filter((s) => despues.get(clave(info.destino, 'pedazo', `${col}:${s}`))).length
    salida.push({ tipo: 'suma', cat: 'pedazo', coleccion: col, destino: info.destino, nombre: c.nombre, n, total: c.sitios.length, sitios: info.sitios, sitios_nombres: info.sitios.map((id) => ({ id, nombre: nombreDe(info.destino, id) })), linea: `${n} de ${c.sitios.length}`, primera_vez: true })
    for (const s of d.sellos.filter((x) => x.coleccion === col)) {
      salida.push({ tipo: 'suma_sello', cat: 'pedazo', sello: s.id, destino: info.destino, nombre: s.nombre, n, total: c.sitios.length, linea: `${n} de ${c.sitios.length}`, primera_vez: true })
    }
  }
  for (const { s, g, it, d } of sellosPorId.values()) {
    const col = d.colecciones.find((x) => x.id === s.coleccion)
    const n = col.sitios.filter((x) => despues.get(clave(it.destino, 'pedazo', `${col.id}:${x}`))).length
    salida.push({ tipo: 'sello', cat: 'sello', clave: it.clave, sello: s.id, destino: it.destino, grado: g.grado, nombre: g.nombre, linea: rellenar(g.linea, { n, total: col.sitios.length, ciudad: d.ciudad }), primera_vez: true, en: it.en })
  }
  void antes
  void GLOBAL
  // El orden de los momentos: primero por categoría (ajustes.orden_momentos; lo que suma va con los pedazos), después por la hora.
  const pos = (m) => orden(m.cat)
  const ordenados = salida
    .map((m, i) => ({ m, i }))
    .sort((a, b) => pos(a.m) - pos(b.m) || (a.m.en && b.m.en ? new Date(a.m.en) - new Date(b.m.en) : 0) || a.i - b.i)
    .map(({ m }) => m)
  // (8B4) Las maravillas ya no van pegadas a su emblema: el emblema sale con su película y la maravilla va en «Y además…», en su sitio de `orden_momentos`.
  return ordenados
}
