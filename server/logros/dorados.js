/**
 * (V95a) LOS DORADOS en el servidor: funciones puras (datos en `data/logros/<destino>.json › dorados`). Encontrar uno es un hecho más (`tipo: 'visto'`) con `destino: DESTINO_DORADOS` y
 * `sitio: '<destino>:<id>'`: así ningún destino lo cuenta como parada, pedazo ni secreto suyo, y no hace falta tocar la base de datos. Cada uno se gana una vez; los cinco, la colección OCULTA
 * del destino (secreta hasta conseguirla: no cuenta en ningún total antes).
 */
// (Sin importar nada de `fs`: lo carga `motor.js`, que también corre en el navegador en el modo demo.)
export const DESTINO_DORADOS = '_dorados'
export const LOGRO_DORADO = 'dorado'
export const LOGRO_COLECCION_DORADOS = 'coleccion_dorados'

/** El id de la colección oculta de un destino cuando ya se ha conseguido (la pantalla la pinta con su símbolo, no con una insignia). */
export const idDeColeccionDorada = (destino) => `dorados_${destino}`

export const doradosDe = (datos, destino) => datos?.destinos?.[destino]?.dorados ?? null

/** «roma:pasquino» → { destino, id, dorado, conjunto, indice }. null si ese Dorado no existe (o su destino no se puede ver). */
export function doradoDeClave(datos, valor) {
  const [destino, id] = String(valor ?? '').split(':')
  const conjunto = doradosDe(datos, destino)
  const indice = conjunto?.sitios.findIndex((s) => s.id === id) ?? -1
  return indice < 0 ? null : { destino, id, dorado: conjunto.sitios[indice], conjunto, indice }
}

/** Lo que dan los hechos: un Dorado por cada uno encontrado (con el primer hecho) y la colección cuando están los cinco (los pendientes de comprobar también hacen falta). */
export function calcularDorados({ datos, hechos, dar }) {
  const primero = new Map()
  for (const h of hechos ?? []) {
    if (h.destino !== DESTINO_DORADOS || h.deshecho_en || h.ubic !== 'cerca' || !doradoDeClave(datos, h.sitio)) continue
    const previo = primero.get(h.sitio)
    if (!previo || new Date(h.instante) < new Date(previo.instante)) primero.set(h.sitio, h)
  }
  for (const [valor, h] of primero) dar('*', LOGRO_DORADO, valor, h.trip_id, h.instante)
  for (const [destino, d] of Object.entries(datos?.destinos ?? {})) {
    const sitios = d.dorados?.sitios ?? []
    if (!sitios.length) continue
    const mios = sitios.map((s) => primero.get(`${destino}:${s.id}`))
    if (mios.some((h) => !h)) continue
    const ultimo = mios.reduce((a, b) => (new Date(b.instante) > new Date(a.instante) ? b : a))
    dar('*', LOGRO_COLECCION_DORADOS, destino, ultimo.trip_id, ultimo.instante)
  }
}

const claveDe = (logro, escalon) => ['*', logro, escalon].join('|')

/**
 * LO QUE PINTA EL BLOQUE DORADO (DR10) de un destino: los encontrados con su nombre y su texto; los demás, sin nada que los descubra. `items`: lo ganado (Map de motor.calcular).
 */
export function bloqueDeDorados(datos, destino, items) {
  const conjunto = doradosDe(datos, destino)
  if (!conjunto) return null
  const d = datos.destinos[destino]
  const todos = [...(items?.values?.() ?? [])]
  const dePersona = (logro, escalon) => todos.find((it) => it.logro === logro && it.escalon === escalon) ?? null
  const lista = conjunto.sitios.map((s) => {
    const it = dePersona(LOGRO_DORADO, `${destino}:${s.id}`)
    if (!it) return { id: s.id, hallado: false, dibujo: null, nombre: null }
    return { id: s.id, hallado: true, clave: it.clave ?? claveDe(LOGRO_DORADO, it.escalon), dibujo: s.dibujo, nombre: s.nombre, linea: s.linea, texto: s.texto, fecha: it.en, trip_id: it.trip_id ?? null }
  })
  const col = dePersona(LOGRO_COLECCION_DORADOS, destino)
  return {
    destino,
    ciudad: d.ciudad,
    nombre: conjunto.nombre,
    subtitulo: conjunto.subtitulo,
    linea_coleccion: conjunto.linea_coleccion,
    simbolo: conjunto.simbolo,
    total: lista.length,
    encontrados: lista.filter((x) => x.hallado).length,
    completa: Boolean(col),
    clave_coleccion: col ? (col.clave ?? claveDe(LOGRO_COLECCION_DORADOS, destino)) : null,
    fecha_coleccion: col?.en ?? null,
    // El dibujo de cada uno solo viaja si la colección está completa o ese Dorado está encontrado (los demás son «?»).
    lista,
  }
}

/** La colección oculta como una colección más, SOLO si ya se ha conseguido (antes no existe en ninguna lista ni en ningún total). */
export function coleccionDoradaGanada(datos, destino, items) {
  const b = bloqueDeDorados(datos, destino, items)
  if (!b?.completa) return null
  return {
    id: idDeColeccionDorada(destino),
    grupo: 'dorados',
    orden: 999,
    nombre: b.nombre,
    al_completar: b.linea_coleccion,
    sitios: b.lista.map((x) => ({ sitio: x.id, visto: true, nombre: x.nombre })),
    n: b.total,
    total: b.total,
    completa: true,
    en_tu_ruta: false,
    nuevo_hoy: 0,
    dorados: true,
    simbolo: b.simbolo,
  }
}

/** Lo que `/api/logros/cerca` manda al móvil: los Dorados del destino del viaje (sin los pendientes de comprobar), con su punto y si ya están encontrados. null si el destino no tiene. */
export function doradosParaElMovil(datos, destino, items) {
  const conjunto = doradosDe(datos, destino)
  if (!conjunto) return null
  const hallados = new Set([...(items?.values?.() ?? [])].filter((it) => it.logro === LOGRO_DORADO).map((it) => it.escalon))
  return {
    destino,
    nombre: conjunto.nombre,
    en_coche: Boolean(conjunto.en_coche),
    total: conjunto.sitios.length,
    lista: conjunto.sitios.filter((s) => !s.pendiente).map((s) => ({ id: s.id, nombre: s.nombre, lat: s.lat, lng: s.lng, hallado: hallados.has(`${destino}:${s.id}`) })),
  }
}
