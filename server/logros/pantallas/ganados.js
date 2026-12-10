/**
 * LO QUE PIDEN «MI VITRINA» Y «TODOS MIS LOGROS» (Tanda 8C2). Rutas de solo lectura salvo la de la vitrina.
 *
 *   GET /api/logros/ganados                     todo lo ganado (y lo que falta de los logros de viajero), listo para pintar
 *   PUT /api/logros/ganados/vitrina { balda, huecos:[claves] }   guarda una balda entera (hasta 4); `huecos: []` la deja vacía de verdad
 *
 * Todo sale de las funciones puras que ya había (`estadoDestino`, `pasaporte`, `logrosVisibles`, `armarMomentos`, `hechosQueCuentan`): ningún número está escrito aquí.
 * Solo existe lo que está encendido en la Versión 1 (`aItems` ya quita lo apagado y `logrosVisibles` solo da lo encendido). Los emblemas ocultos que NO se han
 * encontrado no aparecen en ningún sitio: aquí solo entran los encontrados.
 */

import { GLOBAL, clave, destinosDeSuPais, hechosQueCuentan, parteLocal, viajesQueCuentan } from '../motor.js'
import { armarMomentos, numeroDeExclusivo } from '../momentos.js'
import { datosDeSitio } from '../sitios.js'
import { nombreDeSitio } from '../datos.js'
import { estadoDestino, logrosVisibles, pasaporte } from '../vistas.js'
import { bloqueDeDorados, doradoDeClave, doradosDe, idDeColeccionDorada } from '../dorados.js'

/** Los grupos de logros de viajero, en el orden del diseño (`viajero.json › logros[].grupo`). */
export const GRUPOS_VIAJERO = [
  { id: 'mundo', nombre: 'El mundo' },
  { id: 'tiempo', nombre: 'El tiempo' },
  { id: 'como_viajas', nombre: 'Cómo viajas' },
  { id: 'coleccionista', nombre: 'Coleccionista' },
]
const EXCLUSIVOS = new Set(['fundador', 'pionero', 'edicion_anio', 'probador'])

/** El nombre de cada familia de logros (la fila del grupo) y la unidad de su cuenta, en singular y en plural. Son los del Dashboard de Design. */
export const FAMILIAS = {
  paises: ['Países', 'país visitado', 'países visitados'],
  destinos: ['Destinos', 'destino', 'destinos'],
  capitales: ['Capitales', 'capital', 'capitales'],
  patrimonios: ['Patrimonios', 'Patrimonio visitado', 'Patrimonios visitados'],
  viajes: ['Viajes', 'viaje', 'viajes'],
  con_quien_solo: ['A mi aire', 'viaje a tu aire', 'viajes a tu aire'],
  con_quien_pareja: ['En pareja', 'viaje en pareja', 'viajes en pareja'],
  con_quien_amigos: ['Con amigos', 'viaje con amigos', 'viajes con amigos'],
  con_quien_familia: ['En familia', 'viaje en familia', 'viajes en familia'],
  conocedor: ['Conocedor', 'sitio visto', 'sitios vistos'],
  cazador_emblemas: ['Cazador de emblemas', 'emblema encontrado', 'emblemas encontrados'],
  coleccionista: ['Coleccionista', 'colección completada', 'colecciones completadas'],
  viajero_nacional: ['Tu país', 'destino de tu país', 'destinos de tu país'],
  vuelta_al_mundo: ['La vuelta al mundo', 'km', 'km'],
}

const MAYUS = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1)

/** El código de país (ISO, en minúsculas) a partir de su nombre en español («Italia» → «it»), para la bandera. null si no se conoce. */
let codigos = null
export function codigoDePais(nombre) {
  if (!codigos) {
    codigos = new Map()
    try {
      const nombres = new Intl.DisplayNames(['es'], { type: 'region' })
      const A = 65
      for (let i = 0; i < 26; i++) for (let j = 0; j < 26; j++) {
        const cod = String.fromCharCode(A + i, A + j)
        const n = nombres.of(cod)
        if (n && n !== cod) codigos.set(n.toLowerCase(), cod.toLowerCase())
      }
    } catch {
      /* sin datos de idioma: sin bandera */
    }
  }
  return codigos.get(String(nombre ?? '').toLowerCase()) ?? null
}

/**
 * A qué balda de la vitrina va una cosa ganada (null: lo que no es un logro). (V86b) TODO se elige: las maravillas van a su pedestal (`maravillas`, hasta 7) y los exclusivos a su balda (`exclusivos`),
 * guardado en la MISMA estructura de siempre (`perfil.vitrina.baldas`, un JSON): sin migración.
 */
export function baldaDe(it) {
  if (it.logro === 'maravilla') return 'maravillas'
  if (it.logro === 'sello') return 'sellos'
  if (it.logro === 'coleccion' || it.logro === 'coleccion_dorados') return 'colecciones'
  if (it.logro === 'emblema' || it.logro === 'sitio_unico' || it.logro === 'dorado') return 'emblemas'
  if (it.logro.startsWith('viajero:')) {
    const id = it.logro.slice('viajero:'.length)
    if (id === 'maravillas') return null
    return EXCLUSIVOS.has(id) ? 'exclusivos' : 'viajero'
  }
  return null
}

/** Las cosas ganadas que ya tienen otra más alta de lo mismo (el bronce de un sello que ya está en oro, el escalón 3 de uno que ya llegó al 5): están ganadas, pero no se enseñan ni se llevan a la vitrina. */
export function clavesSuperadas(datos, items) {
  const todos = [...items.values()]
  const altoSello = new Map()
  for (const it of todos.filter((x) => x.logro === 'sello')) {
    const [sid, grado] = it.escalon.split(':')
    const s = datos.destinos[it.destino]?.sellos.find((x) => x.id === sid)
    const ix = s ? s.grados.findIndex((g) => g.grado === grado) : -1
    const k = `${it.destino}|${sid}`
    if (!altoSello.has(k) || ix > altoSello.get(k).ix) altoSello.set(k, { ix, clave: it.clave })
  }
  const altoEscalon = new Map()
  for (const it of todos.filter((x) => x.logro.startsWith('viajero:') && x.escalon !== '')) {
    const k = `${it.destino}|${it.logro}`
    if (!altoEscalon.has(k) || Number(it.escalon) > altoEscalon.get(k).n) altoEscalon.set(k, { n: Number(it.escalon), clave: it.clave })
  }
  const salida = new Set()
  for (const it of todos) {
    if (it.logro === 'sello' && altoSello.get(`${it.destino}|${it.escalon.split(':')[0]}`)?.clave !== it.clave) salida.add(it.clave)
    if (it.logro.startsWith('viajero:') && it.escalon !== '' && altoEscalon.get(`${it.destino}|${it.logro}`)?.clave !== it.clave) salida.add(it.clave)
  }
  return salida
}

/** (V86b) Cuántos caben en cada balda: las cuatro de siempre, 4; el pedestal, las 7 maravillas; la balda de exclusivos corre de lado, hasta 12. */
export const CABEN_EN_BALDA = { viajero: 4, sellos: 4, colecciones: 4, emblemas: 4, maravillas: 7, exclusivos: 12 }

/** (V96e) Cuántos emblemas caben en la tarjeta de «Presumir de mi colección». */
export const CABEN_PARA_PRESUMIR = 4

/** La vitrina tal como la ve la persona. Es LA vitrina del servidor (la vieja `construirVitrina` de vistas.js se quitó: rellenaba sola una balda vaciada y metía el bronce de un sello ya en oro). Una balda que el viajero ha dejado vacía a propósito (lista vacía guardada) se queda vacía en vez de rellenarse sola, y lo superado (el bronce de un sello que ya es oro) no se pone solo. */
export function vitrinaDeGanados({ items, guardada = { baldas: {}, titulo: null }, superadas = new Set() }) {
  const lista = [...items.values()].filter((it) => !superadas.has(it.clave)).sort((a, b) => new Date(b.en) - new Date(a.en))
  const de = (f) => lista.filter(f)
  const baldas = { viajero: de((it) => baldaDe(it) === 'viajero'), sellos: de((it) => it.logro === 'sello'), colecciones: de((it) => baldaDe(it) === 'colecciones'), emblemas: de((it) => baldaDe(it) === 'emblemas'), maravillas: de((it) => it.logro === 'maravilla'), exclusivos: de((it) => baldaDe(it) === 'exclusivos') }
  const salida = {}
  for (const [nombre, todos] of Object.entries(baldas)) {
    const guardadas = guardada.baldas?.[nombre]
    const elegida = Array.isArray(guardadas)
    // Sin elegir nada: las cuatro últimas de siempre; el pedestal y la balda de exclusivos (que antes eran automáticos) siguen enseñando TODO lo ganado hasta que la persona elija.
    const tope = CABEN_EN_BALDA[nombre]
    const huecos = elegida ? guardadas.map((k) => items.get(k)).filter(Boolean).slice(0, tope) : todos.slice(0, nombre === 'maravillas' || nombre === 'exclusivos' ? tope : 4)
    salida[nombre] = { huecos: huecos.map((it) => it.clave), elegida, hay_mas: todos.length > huecos.length }
  }
  return {
    pedestal: salida.maravillas.huecos,
    exclusivos: salida.exclusivos.huecos,
    baldas: salida,
    titulo: guardada.titulo && items.get(guardada.titulo) ? guardada.titulo : null,
    // (V96e) Los 4 emblemas de «Presumir de mi colección» que eligió la persona (claves de lo ganado, en su orden); `null` = aún no ha elegido (la app propone los 4 primeros de la vitrina o los más especiales). Vive en el mismo JSON de la vitrina (sin migración) y NO cuenta como «en la vitrina».
    presumir: Array.isArray(guardada.presumir) ? guardada.presumir.filter((k) => items.has(k) && !superadas.has(k)).slice(0, CABEN_PARA_PRESUMIR) : null,
  }
}

/** Pura: pone una balda entera. Devuelve { ok, guardada } o { ok:false, motivo }. Solo vale lo ganado, de esa balda, sin repetir y con 4 como mucho. */
export function ponerBalda({ items, guardada, balda, huecos, superadas = new Set() }) {
  // (V96e) «Presumir de mi colección»: hasta 4 cosas ganadas CUALESQUIERA (de cualquier balda), sin repetir; se guardan aparte de las baldas.
  if (balda === 'presumir') {
    if (!Array.isArray(huecos) || huecos.length > CABEN_PARA_PRESUMIR) return { ok: false, motivo: 'demasiados' }
    const unicos = [...new Set(huecos.map(String))]
    if (unicos.length !== huecos.length) return { ok: false, motivo: 'repetidos' }
    for (const k of unicos) {
      if (!items.get(k)) return { ok: false, motivo: 'no_ganado' }
      if (superadas.has(k)) return { ok: false, motivo: 'otra_balda' }
    }
    return { ok: true, guardada: { ...guardada, presumir: unicos } }
  }
  if (!Object.keys(CABEN_EN_BALDA).includes(balda)) return { ok: false, motivo: 'balda_desconocida' }
  if (!Array.isArray(huecos) || huecos.length > CABEN_EN_BALDA[balda]) return { ok: false, motivo: 'demasiados' }
  const unicos = [...new Set(huecos.map(String))]
  if (unicos.length !== huecos.length) return { ok: false, motivo: 'repetidos' }
  for (const k of unicos) {
    const it = items.get(k)
    if (!it) return { ok: false, motivo: 'no_ganado' }
    if (baldaDe(it) !== balda || superadas.has(k)) return { ok: false, motivo: 'otra_balda' }
  }
  return { ok: true, guardada: { ...guardada, baldas: { ...(guardada.baldas ?? {}), [balda]: unicos } } }
}

/* ------------------------------------------------------------------ */
/* Lo ganado, listo para pintar                                        */
/* ------------------------------------------------------------------ */

/** Cuánto lleva la persona de cada familia con escalones (pura): de lo ganado y de los hechos que cuentan. */
export function cuentasDeFamilias({ datos, items, cuentan, viajes, paisVive = null, km = [], ahora = null }) {
  const n = (logro) => [...items.values()].filter((it) => it.logro === logro).length
  const viajesHechos = new Map()
  // (V97a) Los viajes de verdad (acabados y con 3 paradas vistas), los mismos que suma el motor; sin reloj no se mira si acabaron.
  const reales = viajesQueCuentan({ datos, cuentan, viajes, ahora })
  for (const h of cuentan) if (reales.has(h.trip_id) && !viajesHechos.has(h.trip_id)) viajesHechos.set(h.trip_id, viajes[h.trip_id]?.con_quien ?? null)
  const capitales = new Set()
  const sitiosPorCiudad = new Map()
  for (const h of cuentan) {
    const d = datos.destinos[h.destino]
    const s = datosDeSitio(d, h.sitio)
    if (s?.capital && h.evPieza) capitales.add(`${s.pais}|${d.ciudad}`)
    if (h.sitio && (d.sitios_catalogo ?? Object.keys(d.sitios)).includes(h.sitio)) {
      if (!sitiosPorCiudad.has(h.destino)) sitiosPorCiudad.set(h.destino, new Set())
      sitiosPorCiudad.get(h.destino).add(h.sitio)
    }
  }
  const conQuien = (valor) => [...viajesHechos.values()].filter((v) => v === valor).length
  return {
    paises: n('pais'),
    destinos: n('destino_nuevo'),
    capitales: capitales.size,
    patrimonios: n('patrimonio'),
    viajes: viajesHechos.size,
    con_quien_solo: conQuien('solo'),
    con_quien_pareja: conQuien('pareja'),
    con_quien_amigos: conQuien('amigos'),
    con_quien_familia: conQuien('familia'),
    // (V97a) Los escalones son los de Roma (93 sitios); en otro destino se cuentan en proporción a sus sitios (mismo reparto que el motor: `umbralDeConocedor`).
    conocedor: Math.max(0, ...[...sitiosPorCiudad.entries()].map(([dest, s]) => {
      const def = datos.viajero.logros.find((x) => x.id === 'conocedor')
      const cat = (datos.destinos[dest].sitios_catalogo ?? Object.keys(datos.destinos[dest].sitios)).length
      return def?.referencia_sitios && cat ? Math.floor((s.size * def.referencia_sitios) / cat) : s.size
    })),
    cazador_emblemas: n('emblema'),
    coleccionista: n('coleccion'),
    // (V39) «Tu país»: los destinos DISTINTOS de su país (los mismos que suma el motor).
    viajero_nacional: destinosDeSuPais({ datos, cuentan, viajes, paisVive }).length,
    // (V83) Los kilómetros de la vuelta al mundo: los mismos que suma el motor (`km` = kmPorViaje de shared/logros/kilometros.js).
    vuelta_al_mundo: Math.round(km.reduce((s, v) => s + v.km, 0)),
  }
}

/** (V99) La unidad corta de cada familia («Faltan 2 países para Alma viajera»). */
export const UNIDAD_CORTA = {
  paises: ['país', 'países'],
  destinos: ['destino', 'destinos'],
  capitales: ['capital', 'capitales'],
  patrimonios: ['Patrimonio', 'Patrimonios'],
  viajes: ['viaje', 'viajes'],
  con_quien_solo: ['viaje a tu aire', 'viajes a tu aire'],
  con_quien_pareja: ['viaje en pareja', 'viajes en pareja'],
  con_quien_amigos: ['viaje con amigos', 'viajes con amigos'],
  con_quien_familia: ['viaje en familia', 'viajes en familia'],
  conocedor: ['sitio', 'sitios'],
  cazador_emblemas: ['emblema', 'emblemas'],
  coleccionista: ['colección', 'colecciones'],
  viajero_nacional: ['destino de tu país', 'destinos de tu país'],
  vuelta_al_mundo: ['km', 'km'],
}

/**
 * (V99) «TU HISTORIA» de la ficha de un logro con niveles: UNA fila por cada cosa que cuenta (cada país, cada destino, cada viaje…), con su bandera, su línea y su fecha.
 * Pura: sale de lo ya cargado para «Todos mis logros» (lo ganado, los hechos que cuentan, los viajes y los km): ninguna consulta nueva.
 */
export function historiasDeFamilias({ datos, catalogos, items, cuentan = [], viajes = {}, paisVive = null, km = [], excursiones = [], ahora = null }) {
  const diaDe = (en, destino) => parteLocal(en, datos.destinos[destino]?.timezone ?? 'UTC')?.fecha ?? String(en).slice(0, 10)
  const destinoDelViaje = (trip) => viajes[trip]?.destino ?? cuentan.find((h) => h.trip_id === trip)?.destino ?? null
  const ciudadDe = (k) => datos.destinos[k]?.ciudad ?? excursiones.find((x) => x.lugar === k)?.nombre ?? MAYUS(String(k ?? '').replace(/_/g, ' '))
  const paisDe = (k) => datos.destinos[k]?.pais_defecto ?? excursiones.find((x) => x.lugar === k)?.pais ?? null
  const fila = (titulo, linea, pais, fecha) => ({ titulo, linea: linea || null, codigo_pais: codigoDePais(pais), fecha: fecha ?? null })
  const deItems = (logro) => [...items.values()].filter((it) => it.logro === logro).sort((a, b) => new Date(a.en) - new Date(b.en))
  const reales = viajesQueCuentan({ datos, cuentan, viajes, ahora })
  const listaViajes = [...reales]
    .map((trip) => {
      const destino = destinoDelViaje(trip)
      return { trip, destino, con_quien: viajes[trip]?.con_quien ?? null, fecha: viajes[trip]?.inicio ?? cuentan.find((h) => h.trip_id === trip)?.inicio ?? null }
    })
    .sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))
  const deViajes = (f) => listaViajes.filter(f).map((v) => fila(ciudadDe(v.destino), paisDe(v.destino), paisDe(v.destino), v.fecha))

  const capitales = new Map()
  const sitios = new Map() // destino → Map(sitio → hecho)
  for (const h of cuentan) {
    const d = datos.destinos[h.destino]
    const s = datosDeSitio(d, h.sitio)
    const k = `${s?.pais}|${d?.ciudad}`
    if (s?.capital && h.evPieza && !capitales.has(k)) capitales.set(k, fila(d.ciudad, s.pais, s.pais, h.loc.fecha))
    if (h.sitio && (d.sitios_catalogo ?? Object.keys(d.sitios)).includes(h.sitio)) {
      if (!sitios.has(h.destino)) sitios.set(h.destino, new Map())
      if (!sitios.get(h.destino).has(h.sitio)) sitios.get(h.destino).set(h.sitio, h)
    }
  }
  const mejor = [...sitios.entries()].sort((a, b) => b[1].size / (datos.destinos[b[0]].sitios_catalogo?.length || 1) - a[1].size / (datos.destinos[a[0]].sitios_catalogo?.length || 1))[0] ?? null

  return {
    paises: deItems('pais').map((it) => {
      const destino = destinoDelViaje(it.trip_id)
      return fila(it.escalon, destino ? ciudadDe(destino) : null, it.escalon, diaDe(it.en, destino))
    }),
    destinos: deItems('destino_nuevo').map((it) => fila(ciudadDe(it.escalon), paisDe(it.escalon), paisDe(it.escalon), diaDe(it.en, it.escalon))),
    capitales: [...capitales.values()],
    patrimonios: deItems('patrimonio').map((it) => {
      const [destino, d] = Object.entries(datos.destinos).find(([, x]) => x.patrimonios?.[it.escalon]) ?? [destinoDelViaje(it.trip_id), null]
      const p = d?.patrimonios?.[it.escalon]
      return fila(p?.nombre ?? MAYUS(it.escalon.replace(/_/g, ' ')), destino ? ciudadDe(destino) : null, paisDe(destino), diaDe(it.en, destino))
    }),
    viajes: deViajes(() => true),
    con_quien_solo: deViajes((v) => v.con_quien === 'solo'),
    con_quien_pareja: deViajes((v) => v.con_quien === 'pareja'),
    con_quien_amigos: deViajes((v) => v.con_quien === 'amigos'),
    con_quien_familia: deViajes((v) => v.con_quien === 'familia'),
    conocedor: mejor ? [...mejor[1].values()].sort((a, b) => new Date(a.instante) - new Date(b.instante)).map((h) => fila(nombreDeSitio(catalogos ?? {}, mejor[0], h.sitio), ciudadDe(mejor[0]), paisDe(mejor[0]), h.loc.fecha)) : [],
    cazador_emblemas: deItems('emblema').map((it) => fila(datos.destinos[it.destino]?.emblemas.find((x) => x.id === it.escalon)?.nombre ?? it.escalon, ciudadDe(it.destino), paisDe(it.destino), diaDe(it.en, it.destino))),
    coleccionista: deItems('coleccion').map((it) => fila(datos.destinos[it.destino]?.colecciones.find((x) => x.id === it.escalon)?.nombre ?? it.escalon, ciudadDe(it.destino), paisDe(it.destino), diaDe(it.en, it.destino))),
    viajero_nacional: destinosDeSuPais({ datos, cuentan, viajes, paisVive }).map((x) => fila(ciudadDe(x.destino), paisDe(x.destino), paisDe(x.destino), diaDe(x.en, x.destino))),
    vuelta_al_mundo: [...km].sort((a, b) => String(a.inicio).localeCompare(String(b.inicio))).map((v) => {
      const destino = destinoDelViaje(v.trip_id)
      return fila(destino ? ciudadDe(destino) : 'Viaje', `${Math.round(v.km).toLocaleString('es-ES')} km`, paisDe(destino), v.fin ?? v.inicio)
    }),
  }
}

/** (V99) «Lo que hace falta»: solo en los logros que piden VARIAS cosas a la vez, cada una con su marca. Pura. */
export function haceFaltaDe({ datos, id, items, cuentan, ganado }) {
  if (id === 'de_sol_a_sol') {
    const tiene = (momento) => ganado || [...items.values()].some((it) => it.logro === 'emblema' && (it.escalon === momento || datos.destinos[it.destino]?.emblemas.find((x) => x.id === it.escalon)?.momento === momento))
    return [{ texto: 'Madrugador', hecho: tiene('madrugador') }, { texto: 'Nocturno', hecho: tiene('nocturno') }, { texto: 'Los dos el mismo día', hecho: Boolean(ganado) }]
  }
  if (id === 'cuatro_estaciones') {
    const vistas = new Set(cuentan.map((h) => Object.entries(datos.ajustes.estaciones).find(([, ms]) => ms.includes(h.loc.mes))?.[0]))
    const nombres = { primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' }
    return Object.keys(datos.ajustes.estaciones).map((e) => ({ texto: nombres[e] ?? MAYUS(e), hecho: Boolean(ganado) || vistas.has(e) }))
  }
  if (id === 'doce_meses') {
    const meses = new Set(cuentan.map((h) => h.loc.mes))
    return ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((texto, i) => ({ texto, hecho: Boolean(ganado) || meses.has(i + 1) }))
  }
  return null
}

/** Pura: todo lo que enseñan «Mi vitrina» y «Todos mis logros». `items` ya sin lo apagado; `cuentan` = hechosQueCuentan(...); `viajes` = los viajes conocidos. */
export function construirGanados({ datos, catalogos, items, cuentan = [], viajes = {}, perfil = {}, ahora = new Date(), paisVive = null, km = [], excursiones = [], numeros = {}, altaCuenta = null }) {
  // (V95a) Un Dorado y su colección llevan el destino en el escalón («roma:pasquino», «roma»).
  const doradoEn = (it) => (it.logro === 'dorado' ? String(it.escalon).split(':')[0] : it.logro === 'coleccion_dorados' ? it.escalon : null)
  const destinoDe = (it) => (datos.destinos[doradoEn(it)] ? doradoEn(it) : datos.destinos[it.destino] ? it.destino : (viajes[it.trip_id]?.destino ?? Object.keys(datos.destinos)[0]))
  const fechaDe = (it) => parteLocal(it.en, datos.destinos[destinoDe(it)].timezone)?.fecha ?? String(it.en).slice(0, 10)
  const lugarDe = (it) => {
    const u = it.logro === 'sitio_unico' ? datos.unicos?.sitios?.[it.escalon] : null
    if (u) return u.emblema.lugar
    const d = datos.destinos[destinoDe(it)]
    return d.pais_defecto ? `${d.ciudad}, ${d.pais_defecto}` : d.ciudad
  }
  const todos = [...items.values()]
  const visibles = logrosVisibles(datos, ahora)
  const momentoDe = (it) => {
    const m = armarMomentos({ datos, nuevos: [it], despues: items, antes: new Map(), ultimaFrase: null, azar: () => 0, viajes, numeros }).find((x) => x.clave === it.clave) ?? null
    return m ? { ...m, primera_vez: false, frase: null } : null
  }

  const superadas = clavesSuperadas(datos, items)

  const salida = []
  for (const it of todos) {
    const d = datos.destinos[it.destino] ?? null
    let tipo = null
    let nombre = ''
    let linea = null
    let extra = {}
    if (it.logro === 'dorado') {
      // (V95a) Un Dorado encontrado (ficha propia, sin «Volver a ver»).
      const x = doradoDeClave(datos, it.escalon)
      if (!x) continue
      tipo = 'dorado'
      nombre = x.dorado.nombre
      linea = x.dorado.linea
      extra = { dorado: x.id, dibujo: x.dorado.dibujo, texto: x.dorado.texto, foto_dorado: x.dorado.foto ?? null }
    } else if (it.logro === 'coleccion_dorados') {
      // (V95a) La colección oculta, ya conseguida: una colección más, con su símbolo.
      const conjunto = doradosDe(datos, it.escalon)
      if (!conjunto) continue
      tipo = 'coleccion'
      nombre = conjunto.nombre
      linea = conjunto.linea_coleccion
      extra = { coleccion: idDeColeccionDorada(it.escalon), destino_grupo: 'dorados', dorados: true, simbolo: conjunto.simbolo }
    } else if (it.logro === 'sello' && d) {
      const [sid, grado] = it.escalon.split(':')
      const s = d.sellos.find((x) => x.id === sid)
      const g = s?.grados.find((x) => x.grado === grado)
      if (!s || !g) continue
      tipo = 'sello'
      nombre = `Medalla ${/^El /.test(s.nombre) ? `del ${s.nombre.slice(3)}` : `de ${s.nombre}`}`
      extra = { sello: sid, grado, nombre_grado: g.nombre, superado: superadas.has(it.clave) }
    } else if (it.logro === 'coleccion' && d) {
      const c = d.colecciones.find((x) => x.id === it.escalon)
      if (!c) continue
      tipo = 'coleccion'
      nombre = c.nombre
      linea = c.al_completar
      extra = { coleccion: c.id, destino_grupo: c.grupo }
    } else if (it.logro === 'emblema' && d) {
      const e = d.emblemas.find((x) => x.id === it.escalon)
      if (!e) continue
      tipo = 'emblema'
      nombre = e.nombre
      linea = e.linea
      extra = { emblema: e.id }
    } else if (it.logro === 'sitio_unico') {
      // (V90) Un sitio único (Pompeya): su ficha es la azul (`FichaAzul`) con «SITIO ÚNICO».
      const u = datos.unicos?.sitios?.[it.escalon]
      if (!u) continue
      tipo = 'sitio_unico'
      nombre = u.nombre
      linea = u.emblema.linea
      extra = { sitio_unico: it.escalon, emblema: u.emblema.id, pais_unico: u.pais, historia: u.historia }
    } else if (it.logro === 'maravilla') {
      tipo = 'maravilla'
      nombre = datos.viajero.maravillas[it.escalon]?.nombre ?? it.escalon
      linea = datos.viajero.maravillas[it.escalon]?.linea ?? null
      extra = { maravilla: it.escalon }
    } else if (it.logro.startsWith('viajero:')) {
      const id = it.logro.slice('viajero:'.length)
      if (id === 'maravillas') continue
      const def = datos.viajero.logros.find((x) => x.id === id)
      if (!def) continue
      tipo = EXCLUSIVOS.has(id) ? 'exclusivo' : 'viajero'
      extra = { def: id, grupo: def.grupo, superado: superadas.has(it.clave) }
      // (V96) El número de orden: Primeras huellas «37 / 100» y Edición Cero «Nº 07 / 50». Solo ellos dos; sin saberlo, sin número.
      const numero = numeroDeExclusivo(id, it.destino, numeros)
      if (numero != null) extra = { ...extra, numero, de: id === 'pionero' ? (datos.destinos[it.destino]?.pionero?.limite ?? null) : (datos.ajustes.probador?.limite ?? null) }
    } else continue
    const m = momentoDe(it)
    if (tipo === 'viajero' || tipo === 'exclusivo' || tipo === 'sello') {
      nombre = tipo === 'sello' ? nombre : (m?.nombre ?? nombre)
      linea = m?.linea ?? linea
    }
    const balda = baldaDe(it)
    salida.push({
      clave: it.clave,
      tipo,
      destino: doradoEn(it) ?? (it.destino === GLOBAL ? null : it.destino),
      logro: it.logro,
      escalon: it.escalon,
      nombre,
      linea: linea || null,
      en: it.en,
      fecha: fechaDe(it),
      lugar: lugarDe(it),
      balda,
      titulable: it.logro.startsWith('viajero:'),
      momento: m,
      ...extra,
    })
  }
  const porClave = new Map(salida.map((x) => [x.clave, x]))
  const vitrina = vitrinaDeGanados({ items, guardada: perfil.vitrina ?? { baldas: {}, titulo: null }, superadas })

  /* ── Los logros de viajero, por grupos (también los que aún no se tienen, con cómo conseguirlos) ── */
  const cuentas = cuentasDeFamilias({ datos, items, cuentan, viajes, paisVive, km, ahora })
  const avance = avanceDeTiempo({ datos, cuentan })
  const historias = historiasDeFamilias({ datos, catalogos, items, cuentan, viajes, paisVive, km, excursiones, ahora })
  const expDe = datos.exp?.viajero ?? {}
  const filas = []
  for (const def of visibles) {
    if (def.id === 'maravillas' || EXCLUSIVOS.has(def.id) || !GRUPOS_VIAJERO.some((g) => g.id === def.grupo)) continue
    const ganados = salida.filter((x) => x.def === def.id && (x.tipo === 'viajero'))
    const alto = def.escalones ? ganados.filter((x) => !x.superado).sort((a, b) => Number(b.escalon) - Number(a.escalon))[0] : ganados[0]
    const fam = FAMILIAS[def.id]
    // (V38C) Lo que cuenta la ficha y la regla que dio el logro salen de la MISMA cuenta: el logro se da y se queda, pero la cuenta se vuelve a hacer con los viajes de ahora (el «con quién» de un viaje puede cambiar, un viaje compartido puede no estar, un [Visto] se deshace…) y podía dar menos que lo ganado («Conseguido» con «0 viajes en familia» y «Te falta 1 para Todos a bordo»). Quien tiene un escalón lleva, como mínimo, los de ese escalón.
    const cur = def.escalones ? Math.max(cuentas[def.id] ?? 0, alto ? Number(alto.escalon) || 0 : 0) : null
    const sig = def.escalones ? (def.escalones.find((e) => e.n > (cur ?? 0)) ?? null) : null
    const objetivo = def.escalones ? (sig?.n ?? def.escalones[def.escalones.length - 1].n) : (avance[def.id]?.total ?? 1)
    // (V38C) Un logro ya conseguido nunca enseña un avance por debajo de su objetivo.
    const actualBase = def.escalones ? cur : (avance[def.id]?.n ?? (alto ? 1 : 0))
    const actual = alto && !def.escalones ? Math.max(actualBase ?? 0, objetivo) : actualBase
    const ultimo = def.escalones ? def.escalones[def.escalones.length - 1] : null
    filas.push({
      id: def.id,
      grupo: def.grupo,
      familia: fam ? fam[0] : (def.nombre ? MAYUS(def.nombre.replace(/\{[^}]+\}/g, '').trim() || def.id) : def.id),
      con_escalones: Boolean(def.escalones),
      ganado: Boolean(alto),
      clave: alto?.clave ?? null,
      escalon: alto ? (alto.escalon === '' ? null : Number(alto.escalon)) : (def.escalones ? def.escalones[0].n : null),
      nombre: alto?.nombre ?? (def.escalones ? (fam?.[0] ?? def.id) : (def.nombre ? MAYUS(def.nombre.replace(/\{[^}]+\}/g, '').trim()) : def.id)),
      linea: alto?.linea ?? def.linea ?? null,
      como: def.como ?? null,
      fecha: alto?.fecha ?? null,
      lugar: alto?.lugar ?? null,
      cuenta: def.escalones ? { n: cur, unidad_uno: fam?.[1] ?? '', unidad_varios: fam?.[2] ?? '' } : null,
      actual,
      objetivo,
      completo: def.escalones ? (ultimo != null && (cur ?? 0) >= ultimo.n) : Boolean(alto),
      siguiente: sig ? { n: sig.n, nombre: sig.nombre, faltan: sig.n - (cur ?? 0) } : null,
      progreso: avance[def.id]?.valor ?? null,
      nuevo: def.nuevo ?? false,
      // (V99) La ficha (`FichaHoja`): TODOS los niveles de `viajero.json` (también los que hoy no se pueden alcanzar), cada uno con su EXP de `exp.json`; la historia, lo que hace falta y el consejo aprobado.
      niveles: def.escalones ? nivelesDe(datos, def.id, historias.conocedor?.[0]?.linea ?? null, expDe[def.id]) : null,
      unidad: def.escalones ? (UNIDAD_CORTA[def.id] ?? null) : null,
      exp: def.escalones ? null : (Number(expDe[def.id]) || null),
      historia: def.escalones ? (historias[def.id] ?? []) : [],
      codigo_pais: alto && !def.escalones ? codigoDePais(String(alto.lugar ?? '').split(', ').pop()) : null,
      hace_falta: haceFaltaDe({ datos, id: def.id, items, cuentan, ganado: Boolean(alto) }),
      consejo: def.consejo ?? null,
    })
  }
  const viajero = GRUPOS_VIAJERO.map((g) => ({ ...g, filas: filas.filter((f) => f.grupo === g.id) })).filter((g) => g.filas.length > 0)

  /* ── Las 7 maravillas y los exclusivos ── */
  const maravillas = Object.entries(datos.viajero.maravillas).map(([id, m]) => {
    const it = items.get(clave(GLOBAL, 'maravilla', id))
    return { id, nombre: m.nombre, ganada: Boolean(it), clave: it?.clave ?? null, fecha: it ? porClave.get(it.clave)?.fecha : null }
  })
  // (V86b) TODOS los exclusivos ganados (el escaparate de «Todos mis logros»); los que lleva a la vitrina están en `vitrina.exclusivos`.
  const exclusivos = salida.filter((x) => x.tipo === 'exclusivo' && !x.superado).sort((a, b) => new Date(b.en) - new Date(a.en))
  // (V96, Eric) «La ficha solo la ve quien ya lo tiene»: ya no salen los exclusivos que aún se pueden ganar (la silueta con «Hasta el 31 dic»). El campo se queda (vacío) para no romper lo guardado en el móvil.
  const exclusivosAbiertos = []

  /* ── Por destino (y por países) ── */
  const vistos = datos.destinos
  const porDestino = Object.values(vistos)
    .filter((d) => items.has(clave(GLOBAL, 'destino_nuevo', d.clave)) || todos.some((it) => it.destino === d.clave || doradoEn(it) === d.clave))
    .map((d) => {
      const est = estadoDestino({ datos, destino: d.clave, items })
      const principal = est.sellos.find((s) => s.id === d.sello_principal) ?? est.sellos[0]
      // (V96e) La colección oculta de los Dorados no cuenta en los números del destino (ni en su porcentaje).
      const normales = est.colecciones.filter((c) => !c.dorados)
      const completas = normales.filter((c) => c.completa).length
      // (V10) Lo que lleva: colecciones empezadas, pedazos (ganados de los que hay) y emblemas; el % es del destino ENTERO (pedazos y emblemas ganados entre el total).
      const empezadas = normales.filter((c) => c.n > 0).length
      // (V95a) La colección de los Dorados no se hace con gemas.
      const pedazosGanados = est.colecciones.reduce((n, c) => n + (c.dorados ? 0 : c.n), 0)
      const pedazosTotal = est.colecciones.reduce((n, c) => n + (c.dorados ? 0 : c.total), 0)
      const hechos = pedazosGanados + est.secretos.encontrados
      const posibles = pedazosTotal + (est.secretos.total ?? 0)
      const primero = todos.filter((it) => it.destino === d.clave || doradoEn(it) === d.clave).map((it) => it.en).sort()[0] ?? null
      return {
        destino: d.clave,
        ciudad: d.ciudad,
        pais: d.pais_defecto ?? null,
        codigo_pais: codigoDePais(d.pais_defecto),
        sello: { id: principal.id, nombre: principal.nombre, grado: principal.grado, nombre_grado: principal.nombre_grado, linea: principal.linea },
        sellos: est.sellos.map((s) => ({ id: s.id, nombre: s.nombre, grado: s.grado })),
        colecciones: { completas, total: normales.length, empezadas },
        pedazos: { ganados: pedazosGanados, total: pedazosTotal },
        secretos: { encontrados: est.secretos.encontrados, total: est.secretos.total },
        avance: posibles > 0 ? hechos / posibles : 0,
        desde: primero,
      }
    })
    .sort((a, b) => String(a.desde).localeCompare(String(b.desde)))
  // (V90 N4) Los destinos VISITADOS EN UNA EXCURSIÓN DE UN DÍA salen en la misma fila: con medalla si el destino ya existe en la app («Visitada en una excursión de un día desde Roma · 12 mar 2026»); si no existe aún, medalla vacía
  // («Aún sin medalla · Llegará pronto a Jutrip») con su foto. Sin consultas nuevas: salen de las rutas ya cargadas.
  const delExcursion = new Map()
  for (const x of excursiones) if (!delExcursion.has(x.lugar)) delExcursion.set(x.lugar, x)
  for (const x of delExcursion.values()) {
    const desde = datos.destinos[x.destino]?.ciudad ?? x.destino
    const info = { desde, fecha: x.fecha }
    const existente = porDestino.find((p) => p.destino === x.lugar)
    if (existente) existente.excursion = info
    else if (datos.destinos[x.lugar]) {
      const dd = datos.destinos[x.lugar]
      porDestino.push({ destino: x.lugar, ciudad: dd.ciudad, pais: dd.pais_defecto ?? null, codigo_pais: codigoDePais(dd.pais_defecto), sello: null, sellos: [], colecciones: { completas: 0, total: dd.colecciones.length, empezadas: 0 }, pedazos: { ganados: 0, total: 0 }, secretos: { encontrados: 0, total: dd.emblemas.length }, avance: 0, desde: x.fecha, excursion: info })
    } else {
      const foto = Object.values(datos.lugares ?? {}).map((l) => l?.[x.lugar]?.foto).find(Boolean) ?? null
      porDestino.push({ destino: x.lugar, ciudad: x.nombre, pais: x.pais ?? null, codigo_pais: codigoDePais(x.pais), sello: null, sellos: [], colecciones: { completas: 0, total: 0, empezadas: 0 }, pedazos: { ganados: 0, total: 0 }, secretos: { encontrados: 0, total: 0 }, avance: 0, desde: x.fecha, excursion: { ...info, sin_destino_aun: true, foto } })
    }
  }
  porDestino.sort((a, b) => String(a.desde).localeCompare(String(b.desde)))
  const pas = pasaporte({ datos, items, ahora })
  const paises = pas.tus_paises.map((p) => ({
    pais: p.pais,
    codigo: codigoDePais(p.pais),
    destinos: p.destinos
      .filter((x) => x.sellos.length > 0)
      .map((x) => {
        const d = datos.destinos[x.destino]
        return { destino: x.destino, ciudad: x.ciudad, dentro_de_otro: p.pais !== d.pais_defecto, sellos: x.sellos }
      }),
  }))

  // (V90) SITIOS ÚNICOS: un bloque propio, agrupado por país («Italia · 1 de 1»), con los que aún no tienes en silueta. No son de ningún destino.
  const unicos = Object.entries(datos.unicos?.sitios ?? {}).map(([id, u]) => {
    const it = items.get(clave(GLOBAL, 'sitio_unico', id))
    const g = it ? porClave.get(it.clave) : null
    return { id, nombre: u.nombre, pais: u.pais, codigo_pais: codigoDePais(u.pais), ganado: Boolean(it), clave: it?.clave ?? null, fecha: g?.fecha ?? null, emblema: u.emblema.id, linea: u.emblema.linea }
  })
  const sitiosUnicos = { total: unicos.length, ganados: unicos.filter((x) => x.ganado).length, por_pais: [...new Set(unicos.map((x) => x.pais))].map((pais) => ({ pais, codigo: codigoDePais(pais), total: unicos.filter((x) => x.pais === pais).length, ganados: unicos.filter((x) => x.pais === pais && x.ganado).length, sitios: unicos.filter((x) => x.pais === pais) })) }
  const t = vitrina.titulo ? porClave.get(vitrina.titulo) : null
  const lista = salida.filter((x) => !x.superado)
  return {
    ok: true,
    // «N logros conseguidos»: cada sello (en su grado más alto), colección, emblema, maravilla y exclusivo, y cada logro de viajero con su escalón más alto.
    total: lista.length,
    titulo: t ? { clave: t.clave, nombre: t.nombre } : null,
    items: salida,
    viajero,
    maravillas,
    exclusivos,
    exclusivos_abiertos: exclusivosAbiertos,
    por_destino: porDestino,
    sitios_unicos: sitiosUnicos,
    // (V95a) El bloque dorado (DR10) de cada destino que tiene Dorados: sale siempre (lo secreto es la colección). Primero los destinos donde ya se ha estado.
    dorados: [...new Set([...porDestino.map((p) => p.destino), ...Object.keys(datos.destinos)])]
      .map((id) => bloqueDeDorados(datos, id, items))
      .filter(Boolean)
      .map((b) => ({ ...b, pais: datos.destinos[b.destino].pais_defecto ?? null })),
    paises,
    vitrina,
    // (V96e) El día en que se creó la cuenta (ya cargado con lo demás: sin consulta nueva): «7 meses en JUTRIP» de la tarjeta de presumir. Solo la fecha.
    alta: altaCuenta ? String(altaCuenta).slice(0, 10) : null,
  }
}

/** (V99) Los niveles encendidos de un logro, tal como están en `viajero.json`, con su EXP. El «{ciudad}» del nombre, la de la historia (o fuera, si aún no hay). */
export function nivelesDe(datos, id, ciudad, exp) {
  const def = datos.viajero.logros.find((x) => x.id === id)
  return (def?.escalones ?? [])
    .filter((e) => e.activo !== false)
    .map((e) => ({ n: e.n, nombre: ciudad ? e.nombre.replace('{ciudad}', ciudad) : e.nombre.replace(/ (de|en) \{ciudad\}/, ''), exp: Number(exp?.[e.n]) || null }))
}

/** El avance de «Las cuatro estaciones» y «Los 12 meses» (para dibujar su chapa poco a poco). */
function avanceDeTiempo({ datos, cuentan }) {
  const estaciones = new Set()
  const meses = new Set()
  for (const h of cuentan) {
    const est = Object.entries(datos.ajustes.estaciones).find(([, ms]) => ms.includes(h.loc.mes))?.[0]
    if (est) estaciones.add(est)
    meses.add(h.loc.mes)
  }
  return {
    cuatro_estaciones: { n: estaciones.size, total: Object.keys(datos.ajustes.estaciones).length, valor: estaciones.size },
    doce_meses: { n: meses.size, total: 12, valor: [...meses].sort((x, y) => x - y).join(',') },
  }
}

export function registrar(app, { conUsuario, servicio, repo, datos, catalogos, ahora }) {
  const cargarTodo = async (userId) => {
    const c = await servicio.cargar(userId)
    const perfil = await repo.perfilDe(userId)
    const items = servicio.aItems(c.logros)
    return { c, perfil, items }
  }
  app.get('/api/logros/ganados', conUsuario(async (_req, res, u) => {
    let { c, perfil, items } = await cargarTodo(u.id)
    // (V90 §4) Si ha llegado un destino que la persona visitó en una excursión, sus fotos de ese día dan lo que toque (una sola vez; ver `fotosDeExcursionAlDestinoNuevo`).
    if (typeof servicio.fotosDeExcursionAlDestinoNuevo === 'function') {
      const hecho = await servicio.fotosDeExcursionAlDestinoNuevo(u.id, c).catch(() => [])
      if (hecho.length > 0) items = servicio.aItems(c.logros)
    }
    const cuentan = hechosQueCuentan(c.hechos, c.viajes, datos)
    // (V96) El número de Primeras huellas ya viene en `c.pionero` (lo cargó `cargar`); el de Edición Cero se pide SOLO a quien lo tiene (≤ 50 filas de 2 columnas, ~3 KB, una vez al abrir «Todos mis logros»).
    const numeros = { pionero: c.pionero ?? {} }
    if (c.probador && typeof repo.ordenProbador === 'function') numeros.probador = await repo.ordenProbador(u.id).catch(() => null)
    await servicio.marcarSiEsDePrueba(u.id, [...items.values()], numeros)
    res.json(construirGanados({ datos, catalogos, items, cuentan, viajes: c.viajes, perfil, ahora: ahora(), paisVive: c.pais_vive ?? null, km: c.km ?? [], excursiones: c.excursiones ?? [], numeros, altaCuenta: c.cuenta?.alta_cuenta ?? null }))
  }))
  app.put('/api/logros/ganados/vitrina', conUsuario(async (req, res, u) => {
    const { perfil, items } = await cargarTodo(u.id)
    const superadas = clavesSuperadas(datos, items)
    const r = ponerBalda({ items, guardada: perfil.vitrina ?? { baldas: {}, titulo: null }, balda: String(req.body?.balda ?? ''), huecos: req.body?.huecos, superadas })
    if (!r.ok) return res.status(400).json({ ok: false, motivo: r.motivo })
    await repo.guardarPerfil(u.id, { vitrina: r.guardada })
    return res.json({ ok: true, vitrina: vitrinaDeGanados({ items, guardada: r.guardada, superadas }) })
  }))
}
