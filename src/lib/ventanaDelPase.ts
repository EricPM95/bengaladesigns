import type { DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { colocarConPase } from './bookings'
import { trasladoEntre } from './colocarEnSuHora'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { accesoLibreSabido } from './paseEstado'
import { isManualRoute } from './manualPlan'
import { elSitio } from './articulos'
import { catalogoEnMemoria } from './destinationPlacesApi'

/**
 * (V103j, Eric) LA VENTANA QUE ENSEÑA EL PASE: lo que se calcula. (V105d: ya no sale sola; sale la franja del día y la ventana solo al tocar «Ver cómo».) Se compara el día tal como ha quedado sin pase con ese MISMO día ordenado como lo haría el pase, sin cambiar nada del viaje.
 * Todos los números salen de la ruta (nunca se inventan); si las dos versiones no llevan los mismos sitios, o la mejora es de menos de 10 minutos, no hay ventana. Sin peticiones.
 */

/** Menos de esto no merece la ventana (minutos de trayecto que se ahorran). */
export const MEJORA_MINIMA_MIN = 10

export interface PuntoDeLaVentana {
  /** El número de la parada con el pase (1…n). */
  numero: number
  lat: number
  lng: number
  /** La hora de la entrada (solo en la parada reservada). */
  hora: string | null
  /** (V114c) El barrio o zona de la parada (de los datos del destino; sin dato, «Centro»). Lo usa el dibujo de «Ver cómo» para enseñar todas las zonas del día. */
  zona?: string
}

export interface DatosDeLaVentana {
  ciudad: string
  destino: string
  enCoche: boolean
  /** El día como ha quedado: en el orden en que se visita (cada punto lleva el número que tendría con el pase). */
  sin: PuntoDeLaVentana[]
  /** El mismo día ordenado con el pase. */
  con: PuntoDeLaVentana[]
  /** Las paradas de `sin` (por su posición) a las que se llega volviendo atrás. */
  vueltas: number[]
  km: number
  /** De la primera parada al final de la última, en minutos. */
  duracionMin: number
  gananciaMin: number
  gananciaKm: number
  /** (V111d) El alojamiento, para el mapa sencillo de «Ver cómo» (sin él, el mapa no lo pinta). Lo guardado antes de la V111d no lo trae. */
  hotel?: { lat: number; lng: number } | null
  /** (V111d) El sitio de la entrada con su artículo («los Museos»): lo que pone el mapa y el subtítulo. */
  sitio?: string | null
  /** (V114c) Lo que no se toca de noche: «Cena en Monti, 21:00» o «Trastevere de noche, 21:30». null = el día no tiene nada de noche. */
  noche?: string | null
}

/** (V105d) Lo que se guarda de la franja «Puedes ahorrarte … este día», una por viaje. `quitado` = el viajero la cerró con la cruz. */
export interface AvisoDelPase {
  reservaId: string
  dayId: string
  /** El orden del día para el que valen los números (ver `ordenDelDia`): si el día cambia, la franja se esconde. */
  orden: string
  datos: DatosDeLaVentana
  quitado?: boolean
}

/** La reserva, su hora y los sitios del día en su orden: de eso salen los números. */
export const ordenDelDia = (day: DayPlan, reservation: Pick<Reservation, 'id' | 'time'>): string => `${reservation.id}@${reservation.time}:${deDia(day).map((s) => s.name).join('|')}`

/** «40 min» o «1 h 05». */
export const minutosDeGanancia = (min: number): string => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`)

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const deDia = (day: DayPlan): Stop[] => day.stops.filter((s) => !s.isNightExperience && !s.isNightView && !s.isArrival && !s.descanso && hasRealCoordinates(s.coordinates))

/** Los kilómetros y los minutos de trayecto de un día: en coche, las mismas cuentas que la cabecera de DÍAS; a pie, en línea recta con un rodeo. */
function trayectos(route: Route, day: DayPlan, stops: Stop[]): { km: number; min: number } {
  if (day.coche?.activo) {
    const tramos = stops.map((s) => (s.trayectoCoche?.modo === 'car' ? s.trayectoCoche : null))
    return {
      km: (day.coche.ida?.km ?? 0) + tramos.reduce((n, t) => n + (t?.km ?? 0), 0) + (day.coche.vuelta?.km ?? 0),
      min: (day.coche.ida?.minutos ?? 0) + tramos.reduce((n, t) => n + (t?.minutos ?? 0), 0) + (day.coche.vuelta?.minutos ?? 0),
    }
  }
  const traslado = trasladoEntre(route, day)
  let km = 0
  let min = 0
  for (let i = 1; i < stops.length; i++) {
    km += (haversineMeters(stops[i - 1].coordinates, stops[i].coordinates) * 1.3) / 1000
    min += traslado(stops[i - 1], stops[i])
  }
  return { km, min }
}

/** A qué paradas se llega volviendo a una zona por la que ya se había pasado (lejos de la anterior y a menos de la mitad de una de antes). */
function vueltasAtras(route: Route, day: DayPlan, stops: Stop[]): number[] {
  const traslado = trasladoEntre(route, day)
  const lejos = day.coche?.activo ? 20 : 10
  return stops.map((_, i) => i).filter((i) => {
    if (i < 2) return false
    const tramo = traslado(stops[i - 1], stops[i])
    return tramo >= lejos && stops.slice(0, i - 1).some((antes) => traslado(antes, stops[i]) < tramo / 2)
  })
}

/**
 * Los datos de la ventana: `antes` es el viaje sin la reserva y `despues`, con ella puesta como sin pase. null = no hay ventana que enseñar.
 */
export function compararConElPase(antes: Route, despues: Route, reservation: Reservation): DatosDeLaVentana | null {
  const dia = despues.days.find((d) => d.stops.some((s) => s.reservedId === reservation.id))
  if (!dia) return null
  const conPase = colocarConPase(antes, reservation).days.find((d) => d.id === dia.id)
  if (!conPase) return null
  return compararDias(despues, dia, conPase, reservation)
}

/**
 * (V114c) LA CUENTA: el día como está (`dia`) frente al mismo día como lo dejaría Reorganizar (`conPase`). Quien da `conPase` es `ventanaConReorganizar` (src/lib/ventanaConReorganizar.ts), con EL MISMO cálculo del botón [Reorganizar] (`diasQueCambian`); aquí solo se miden los dos.
 * Las paradas de noche no cuentan para el ahorro (`deDia` las deja fuera). Menos de `MEJORA_MINIMA_MIN` de mejora = sin ventana.
 */
export function compararDias(despues: Route, dia: DayPlan, conPase: DayPlan, reservation: Reservation): DatosDeLaVentana | null {
  const sin = deDia(dia)
  const con = deDia(conPase)
  // Solo se comparan los mismos sitios: si el pase además quitara alguno (lo que ya cubre el Free Tour), los números no serían comparables.
  const clave = (s: Stop) => s.name
  if (sin.length < 3 || [...sin.map(clave)].sort().join('|') !== [...con.map(clave)].sort().join('|')) return null
  const a = trayectos(despues, dia, sin)
  const b = trayectos(despues, conPase, con)
  const gananciaMin = Math.round(a.min - b.min)
  if (gananciaMin < MEJORA_MINIMA_MIN) return null

  const libres = con.map((s, i) => ({ nombre: clave(s), numero: i + 1, usada: false }))
  const numeroDe = (s: Stop) => {
    const hueco = libres.find((x) => !x.usada && x.nombre === clave(s))!
    hueco.usada = true
    return hueco.numero
  }
  const zonas = zonasDeLasParadas(despues.destination, sin)
  const punto = (s: Stop, numero: number): PuntoDeLaVentana => ({ numero, lat: s.coordinates.lat, lng: s.coordinates.lng, hora: s.reservedId === reservation.id ? reservation.time : null, zona: zonas.get(s.name) ?? 'Centro' })
  const horas = sin.map((s) => ({ t: enMin(s.time), d: s.durationMinutes || 0 })).filter((x): x is { t: number; d: number } => x.t != null)
  return {
    ciudad: (dia.city || despues.destination).split(',')[0],
    destino: despues.destination,
    enCoche: Boolean(dia.coche?.activo),
    sin: sin.map((s) => punto(s, numeroDe(s))),
    con: con.map((s, i) => punto(s, i + 1)),
    vueltas: vueltasAtras(despues, dia, sin),
    km: a.km,
    duracionMin: horas.length > 0 ? Math.max(...horas.map((x) => x.t + x.d)) - Math.min(...horas.map((x) => x.t)) : 0,
    gananciaMin,
    gananciaKm: Math.max(0, a.km - b.km),
    hotel: despues.accommodationPoint && hasRealCoordinates({ lat: despues.accommodationPoint.lat, lng: despues.accommodationPoint.lng }) ? { lat: despues.accommodationPoint.lat, lng: despues.accommodationPoint.lng } : null,
    sitio: reservation.shortName?.trim() || elSitio(reservation.placeNames[0] ?? reservation.name),
    noche: laNocheDelDia(dia),
  }
}

/** (V114c) Lo que se queda de noche: la última parada de noche (con su hora) o, si no hay, la cena con su restaurante. Nunca cuenta para el ahorro ni se mueve. */
export function laNocheDelDia(dia: DayPlan): string | null {
  const noche = [...dia.stops].reverse().find((s) => s.isNightExperience || s.isNightView)
  if (noche) return `${noche.name}${noche.time ? `, ${noche.time}` : ''}`
  const cena = dia.meals.find((m) => m.mealTime === 'dinner')
  const sitio = cena?.chosenRestaurant ?? cena?.recommendedRestaurant ?? null
  return cena && sitio ? `Cena en ${sitio.name}${cena.time ? `, ${cena.time}` : ''}` : null
}

/**
 * (V114c) El barrio de cada parada: el `zone_label` de los datos del destino (por el nombre de la parada o los que la ruta le da); sin dato, el de la parada con dato más cercana; si ninguna lo tiene, «Centro». Sirve para dibujar las zonas del día.
 */
export function zonasDeLasParadas(destino: string, paradas: Stop[]): Map<string, string> {
  const catalogo = catalogoEnMemoria(destino)
  const etiqueta = (s: Stop): string | null => {
    const sitio = catalogo?.places.find((p) => p.kind === 'place' && (p.name === s.name || (p.nombres_en_ruta ?? []).includes(s.name)))
    return sitio?.zone_label?.trim() || null
  }
  const con = new Map<string, string>()
  const sin: Stop[] = []
  for (const s of paradas) {
    const z = etiqueta(s)
    if (z) con.set(s.name, z)
    else sin.push(s)
  }
  for (const s of sin) {
    let mejor: { z: string; d: number } | null = null
    for (const o of paradas) {
      const z = con.get(o.name)
      if (!z) continue
      const d = haversineMeters(s.coordinates, o.coordinates)
      if (!mejor || d < mejor.d) mejor = { z, d }
    }
    con.set(s.name, mejor && mejor.d < 1500 ? mejor.z : 'Centro')
  }
  return con
}

/** ¿Toca la franja? Sin pase ya lo sabe quien llama; aquí: con el cobro encendido, ruta nuestra y una entrada que mueve algo. (Lo de «una vez por viaje» lo mira el almacén.) */
export function ventanaParaLaReserva(antes: Route, despues: Route, reservation: Reservation): DatosDeLaVentana | null {
  if (reservation.kind !== 'entrada' || reservation.noMueve || isManualRoute(despues) || accesoLibreSabido()) return null
  if (huellaDeLaRuta(antes) === huellaDeLaRuta(despues)) return null
  return compararConElPase(antes, despues, reservation)
}

/** Qué sitio va qué día, en qué puesto y a qué hora. */
export const huellaDeLaRuta = (route: Route): string => route.days.map((d) => `${d.dayNumber}:${d.stops.map((s) => `${s.name}@${s.time}`).join(',')}`).join('|')

/**
 * (V111d, Design «Ver cómo» V1 y V2) EL MAPA SENCILLO del día: en vez de todas las paradas, tres cosas: el alojamiento (si se sabe), el CENTRO (todas las demás paradas juntas en una bola con su número) y el sitio de la entrada con hora.
 * `sin` = el recorrido de ahora (ir al sitio, volver al centro, y otra vez…); `con` = el del pase (una sola vez). Los nodos van en coordenadas del recuadro (`ANCHO` × `ALTO`). Pura: solo coge los puntos de `DatosDeLaVentana`.
 */
export const ESQ_ANCHO = 340
export const ESQ_ALTO = 300
/** 'H' = el alojamiento, 'E' = el sitio de la entrada y 'Z1', 'Z2'… = cada zona del día (V114c: todas las zonas, ya no una sola bola «Centro»). */
export type NodoDelEsquema = string
export interface AristaDelEsquema {
  de: NodoDelEsquema
  a: NodoDelEsquema
  /** «vas», «vuelves», «otra vez» (solo en el recorrido de ahora) o «una sola vez» (con el pase). */
  etiqueta: 'vas' | 'vuelves' | 'y otra vez' | 'una sola vez' | null
  /** Si el mismo par de nodos se recorre más de una vez, cuál es (0, 1, 2…): se curvan distinto para no taparse. */
  veces: number
  /** (V114c) El número de la etiqueta en el orden real del recorrido («1 · vas», «2 · vuelves», «3 · otra vez»); 0 si no lleva etiqueta. */
  n: number
}
export interface ZonaDelEsquema {
  id: NodoDelEsquema
  nombre: string
  paradas: number
  /** El orden en que se visita con el pase (1, 2, 3…). */
  orden: number
}
export interface EsquemaDelDia {
  nodos: Record<NodoDelEsquema, { x: number; y: number } | null>
  /** Todas las zonas del día (sin la de la entrada con hora), con su nombre y su número. */
  zonas: ZonaDelEsquema[]
  paradas: number
  hora: string | null
  sitio: string
  sin: AristaDelEsquema[]
  con: AristaDelEsquema[]
  /** El orden con el pase de la entrada (el último número). */
  ordenEntrada: number
}

const zonaDe = (p: PuntoDeLaVentana) => p.zona ?? 'Centro'
/** Los id de nodo de cada zona, en el orden en que aparecen en el recorrido de ahora. */
function idsDeZonas(datos: DatosDeLaVentana): Map<string, NodoDelEsquema> {
  const ids = new Map<string, NodoDelEsquema>()
  for (const p of datos.sin) if (!p.hora && !ids.has(zonaDe(p))) ids.set(zonaDe(p), `Z${ids.size + 1}`)
  return ids
}
function recorridoEnNodos(puntos: PuntoDeLaVentana[], hotel: boolean, ids: Map<string, NodoDelEsquema>): NodoDelEsquema[] {
  const seq: NodoDelEsquema[] = hotel ? ['H'] : []
  for (const p of puntos) {
    const n: NodoDelEsquema = p.hora ? 'E' : (ids.get(zonaDe(p)) ?? 'Z1')
    if (seq[seq.length - 1] !== n) seq.push(n)
  }
  return seq
}
function aristasDe(seq: NodoDelEsquema[], conEtiquetas: boolean, unaSolaVez: boolean): AristaDelEsquema[] {
  const cuenta = new Map<string, number>()
  let yaFue = 0
  let n = 0
  const res: AristaDelEsquema[] = []
  for (let i = 1; i < seq.length; i++) {
    const [de, a] = [seq[i - 1], seq[i]]
    const par = [de, a].sort().join('')
    const veces = cuenta.get(par) ?? 0
    cuenta.set(par, veces + 1)
    let etiqueta: AristaDelEsquema['etiqueta'] = null
    if (conEtiquetas && a === 'E' && de !== 'E') etiqueta = yaFue++ === 0 ? 'vas' : 'y otra vez'
    else if (conEtiquetas && de === 'E' && a !== 'H') etiqueta = 'vuelves'
    if (unaSolaVez && a === 'E') etiqueta = 'una sola vez'
    res.push({ de, a, etiqueta, veces, n: etiqueta && !unaSolaVez ? ++n : 0 })
  }
  return res
}

export function esquemaDelDia(datos: DatosDeLaVentana): EsquemaDelDia {
  const otras = datos.sin.filter((p) => !p.hora)
  const entrada = datos.sin.find((p) => p.hora) ?? datos.sin[0]
  const ids = idsDeZonas(datos)
  const crudos: Record<NodoDelEsquema, { lat: number; lng: number } | null> = { H: datos.hotel ?? null, E: { lat: entrada.lat, lng: entrada.lng } }
  const zonas: ZonaDelEsquema[] = []
  for (const [nombre, id] of ids) {
    const suyas = otras.filter((p) => zonaDe(p) === nombre)
    crudos[id] = { lat: suyas.reduce((n, p) => n + p.lat, 0) / suyas.length, lng: suyas.reduce((n, p) => n + p.lng, 0) / suyas.length }
    zonas.push({ id, nombre, paradas: suyas.length, orden: 0 })
  }
  if (zonas.length === 0) {
    // Solo la entrada con hora: una zona «Centro» con ella misma, para que el dibujo no quede vacío.
    crudos.Z1 = { lat: entrada.lat, lng: entrada.lng }
    ids.set('Centro', 'Z1')
    zonas.push({ id: 'Z1', nombre: 'Centro', paradas: 0, orden: 0 })
  }
  const usados = Object.keys(crudos).filter((k) => crudos[k])
  const latMedia = usados.reduce((n, k) => n + crudos[k]!.lat, 0) / usados.length
  const k = Math.cos((latMedia * Math.PI) / 180)
  const xs = usados.map((n) => crudos[n]!.lng * k)
  const ys = usados.map((n) => -crudos[n]!.lat)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const margen = { x: 62, y: 70 }
  const escala = Math.min((ESQ_ANCHO - 2 * margen.x) / Math.max(x1 - x0, 1e-6), (ESQ_ALTO - 2 * margen.y) / Math.max(y1 - y0, 1e-6))
  const [dx, dy] = [(ESQ_ANCHO - (x1 - x0) * escala) / 2, (ESQ_ALTO - (y1 - y0) * escala) / 2]
  const nodos: EsquemaDelDia['nodos'] = { H: null, E: null }
  for (const z of zonas) nodos[z.id] = null
  for (const n of usados) nodos[n] = { x: Math.round(dx + (crudos[n]!.lng * k - x0) * escala), y: Math.round(dy + (-crudos[n]!.lat - y0) * escala) }
  // Si dos nodos caen casi juntos, se separan para que se vea el camino: es un dibujo, no un plano.
  const separar = (a: NodoDelEsquema, b: NodoDelEsquema, minimo: number) => {
    const A = nodos[a]
    const B = nodos[b]
    if (!A || !B) return
    const d = Math.hypot(B.x - A.x, B.y - A.y)
    if (d >= minimo) return
    const [ux, uy] = d < 1 ? [-0.8, -0.6] : [(B.x - A.x) / d, (B.y - A.y) / d]
    nodos[b] = { x: Math.round(Math.max(46, Math.min(ESQ_ANCHO - 46, A.x + ux * minimo))), y: Math.round(Math.max(52, Math.min(ESQ_ALTO - 52, A.y + uy * minimo))) }
  }
  for (const z of zonas) {
    separar(z.id, 'E', 110)
    separar(z.id, 'H', 100)
  }
  for (let i = 0; i < zonas.length; i++) for (let j = i + 1; j < zonas.length; j++) separar(zonas[i].id, zonas[j].id, 100)
  const conHotel = Boolean(nodos.H)
  const con = recorridoEnNodos(datos.con, conHotel, ids)
  // El orden con el pase: 1, 2, 3… por zona y por último la entrada.
  let orden = 0
  for (const nodo of con) {
    const z = zonas.find((o) => o.id === nodo)
    if (z && z.orden === 0) z.orden = ++orden
  }
  for (const z of zonas) if (z.orden === 0) z.orden = ++orden
  return {
    nodos,
    zonas,
    paradas: otras.length,
    hora: entrada.hora,
    sitio: datos.sitio ?? 'la entrada',
    sin: aristasDe(recorridoEnNodos(datos.sin, conHotel, ids), true, false),
    con: aristasDe(con, false, true),
    ordenEntrada: orden + 1,
  }
}

/** (V114c) Las frases de debajo del dibujo, con los nombres reales de las zonas y el orden real. */
export function frasesDelEsquema(esquema: EsquemaDelDia): { ahora: string; con: string } {
  const nombre = (id: NodoDelEsquema) => (id === 'E' ? esquema.sitio.replace(/^(el|la|los|las) /i, '') : id === 'H' ? 'el alojamiento' : (esquema.zonas.find((z) => z.id === id)?.nombre ?? 'el centro'))
  const secuencia = [esquema.sin[0]?.de, ...esquema.sin.map((a) => a.a)].filter((x): x is string => Boolean(x) && x !== 'H')
  const veces = secuencia.filter((x) => x === 'E').length
  const ahora = secuencia.length === 0 ? '' : `${secuencia.map((id, i) => (i === 0 ? nombre(id) : id === 'E' && veces > 1 && i > 0 && secuencia.slice(0, i).includes('E') ? `vuelves a ${nombre(id)}` : nombre(id))).join(' → ')}.`
  const ordenadas = [...esquema.zonas].sort((a, b) => a.orden - b.orden).map((z) => z.nombre)
  const con = `${ordenadas.join(', luego ')}, y ${esquema.sitio.replace(/^(el|la|los|las) /i, '')} una sola vez.`
  return { ahora, con }
}

/** Un camino entre dos nodos; si el mismo par se recorre otra vez, se curva para no taparse (la curva de segundo grado de `MapaSencillo`). */
export function trazoDelMapa(a: { x: number; y: number }, b: { x: number; y: number }, veces: number, curva?: number): { d: string; medio: { x: number; y: number }; puntos: { x: number; y: number }[] } {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  if (veces === 0) return { d: `M${a.x} ${a.y} L${b.x} ${b.y}`, medio: { x: mx, y: my }, puntos: Array.from({ length: 21 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 20, y: a.y + ((b.y - a.y) * i) / 20 })) }
  const dx = b.x - a.x
  const dy = b.y - a.y
  const largo = Math.max(1, Math.hypot(dx, dy))
  const lado = veces % 2 === 1 ? 1 : -1
  const desvio = curva ?? 56 * Math.ceil(veces / 2) * lado
  const cx = mx + (-dy / largo) * desvio
  const cy = my + (dx / largo) * desvio
  const puntos = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30
    return { x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x, y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y }
  })
  return { d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`, medio: { x: (a.x + 2 * cx + b.x) / 4, y: (a.y + 2 * cy + b.y) / 4 }, puntos }
}

export type LadoDelTexto = 'arriba' | 'abajo'
export interface DisposicionDelMapa {
  /** Dónde va el texto de cada nodo (el nombre y la hora): siempre del lado contrario a sus caminos. */
  lados: Record<NodoDelEsquema, LadoDelTexto>
  /** Dónde va cada etiqueta de camino («vas», «vuelves»…), en el mismo orden que `aristas`. */
  etiquetas: ({ x: number; y: number; ancho: number } | null)[]
  /** Los caminos ya dibujados (la curva se aparta de los textos de los nodos), en el mismo orden que `aristas` y que `fantasmas`. */
  trazos: (string | null)[]
  trazosFantasma: (string | null)[]
}
const RADIO_DE = (k: NodoDelEsquema): number => (k === 'H' ? 21 : k === 'E' ? 26 : 36)
/** Alto que ocupa el texto de cada nodo y cuánto se aparta del centro del nodo (arriba o abajo). */
const TEXTO_DE = (k: NodoDelEsquema): { alto: number; ancho: number; desde: number } => (k === 'H' ? { alto: 18, ancho: 44, desde: 25 } : k === 'E' ? { alto: 56, ancho: 150, desde: 30 } : { alto: 18, ancho: 90, desde: 40 })
const choca = (a: { l: number; r: number; t: number; b: number }, c: { l: number; r: number; t: number; b: number }) => !(a.r < c.l || a.l > c.r || a.b < c.t || a.t > c.b)

/**
 * (V113o, Eric: «las etiquetas pisan las líneas»; Design las pone separadas de la línea) COLOCA los textos del mapa sin que nada se pise: el texto de cada nodo del lado contrario a sus caminos, y cada etiqueta de camino
 * en el primer sitio libre (a un lado o al otro del camino, cada vez más lejos) que no toque ninguna línea, ningún nodo, ningún texto ni otra etiqueta. Pura (solo cuentas); la usa `MapaSencillo`.
 */
export function disponerMapa(nodos: EsquemaDelDia['nodos'], aristas: AristaDelEsquema[], fantasmas: AristaDelEsquema[], textoEtiqueta: (a: AristaDelEsquema) => string, textos: { nombre: (k: NodoDelEsquema) => string; insignias: NodoDelEsquema[] } = { nombre: () => '', insignias: [] }): DisposicionDelMapa {
  const todas = [...aristas, ...fantasmas]
  let trazos = todas.map((a) => (nodos[a.de] && nodos[a.a] ? trazoDelMapa(nodos[a.de]!, nodos[a.a]!, a.veces) : null))
  const claves = Object.keys(nodos)
  const lados: Record<NodoDelEsquema, LadoDelTexto> = {}
  for (const k of claves) lados[k] = 'abajo'
  for (const k of claves) {
    const p = nodos[k]
    if (!p) continue
    // Hacia dónde salen sus caminos (media de las direcciones verticales).
    let vertical = 0
    todas.forEach((a, i) => {
      const t = trazos[i]
      if (!t || (a.de !== k && a.a !== k)) return
      const otro = a.de === k ? t.puntos[Math.min(8, t.puntos.length - 1)] : t.puntos[Math.max(0, t.puntos.length - 9)]
      vertical += Math.sign(otro.y - p.y) * Math.abs(otro.y - p.y)
    })
    const abajoLibre = p.y + TEXTO_DE(k).desde + TEXTO_DE(k).alto <= ESQ_ALTO - 4
    const arribaLibre = p.y - TEXTO_DE(k).desde - TEXTO_DE(k).alto >= 4
    lados[k] = vertical > 0 ? (arribaLibre ? 'arriba' : 'abajo') : abajoLibre ? 'abajo' : arribaLibre ? 'arriba' : 'abajo'
  }
  const rectDeTexto = (k: NodoDelEsquema) => {
    const p = nodos[k]!
    const t = TEXTO_DE(k)
    const y0 = lados[k] === 'abajo' ? p.y + t.desde : p.y - t.desde - t.alto
    return { l: p.x - t.ancho / 2, r: p.x + t.ancho / 2, t: y0, b: y0 + t.alto }
  }
  const fijos: { l: number; r: number; t: number; b: number }[] = []
  for (const k of claves) {
    const p = nodos[k]
    if (!p) continue
    const R = RADIO_DE(k)
    fijos.push({ l: p.x - R - 2, r: p.x + R + 2, t: p.y - R - 2, b: p.y + R + 2 }, rectDeTexto(k))
    // El número del orden (arriba a la derecha del nodo) también ocupa sitio.
    if (textos.insignias.includes(k)) fijos.push({ l: p.x + 14, r: p.x + 38, t: p.y - 38, b: p.y - 14 })
  }
  // Las curvas (ida y vuelta por el mismo par) no pasan por encima de la hora ni de un nombre: si la de siempre los pisa, se curva hacia el otro lado o menos.
  const letras = claves.flatMap((k) => {
    const p = nodos[k]
    if (!p) return []
    const abajo = lados[k] === 'abajo'
    const caja = (dy: number, alto: number, ancho: number) => ({ l: p.x - ancho / 2, r: p.x + ancho / 2, t: p.y + dy - alto / 2, b: p.y + dy + alto / 2 })
    const nombre = (dy: number) => caja(dy, 15, textos.nombre(k).length * 7)
    if (k === 'E') return [caja(abajo ? 44 : -44, 24, 62), nombre(abajo ? 69 : -68)]
    if (k === 'H') return [caja(abajo ? 34 : -34, 15, 34)]
    return [nombre(abajo ? 52 : -49)]
  })
  trazos = trazos.map((t, i) => {
    const a = todas[i]
    if (!t || a.veces === 0) return t
    const pisa = (x: typeof t) => x.puntos.filter((q) => letras.some((r) => q.x > r.l - 3 && q.x < r.r + 3 && q.y > r.t - 3 && q.y < r.b + 3)).length
    const base = 56 * Math.ceil(a.veces / 2) * (a.veces % 2 === 1 ? 1 : -1)
    let mejor = t
    for (const curva of [base, -base, base * 0.6, -base * 0.6]) {
      const x = trazoDelMapa(nodos[a.de]!, nodos[a.a]!, a.veces, curva)
      if (pisa(x) < pisa(mejor)) mejor = x
    }
    return mejor
  })
  const puntosDeLinea = trazos.flatMap((t) => t?.puntos ?? [])
  const puestas: { l: number; r: number; t: number; b: number }[] = []
  const etiquetas = aristas.map((a, i) => {
    const t = trazos[i]
    if (!t || !a.etiqueta) return null
    const ancho = textoEtiqueta(a).length * 6.6 + 18
    const dx = nodos[a.a]!.x - nodos[a.de]!.x
    const dy = nodos[a.a]!.y - nodos[a.de]!.y
    const largo = Math.max(1, Math.hypot(dx, dy))
    const nx = -dy / largo
    const ny = dx / largo
    const lado0 = a.veces === 0 ? -1 : a.veces % 2 === 1 ? 1 : -1
    const base = Math.abs(nx) * (ancho / 2) + Math.abs(ny) * 11 + 10
    let mejor: { x: number; y: number; choques: number } | null = null
    for (const along of [0, -0.12, 0.12, -0.24, 0.24, -0.36, 0.36]) {
      const sobre = t.puntos[Math.max(0, Math.min(t.puntos.length - 1, Math.round((0.5 + along) * (t.puntos.length - 1))))]
      for (const extra of [0, 12, 26, 42, 62, 86]) {
        for (const lado of [lado0, -lado0]) {
          const x = Math.max(ancho / 2 + 2, Math.min(ESQ_ANCHO - ancho / 2 - 2, sobre.x + nx * lado * (base + extra)))
          const y = Math.max(14, Math.min(ESQ_ALTO - 14, sobre.y + ny * lado * (base + extra)))
          const r = { l: x - ancho / 2 - 3, r: x + ancho / 2 + 3, t: y - 14, b: y + 14 }
          const choques = (puntosDeLinea.some((q) => q.x > r.l && q.x < r.r && q.y > r.t && q.y < r.b) ? 1 : 0) + 3 * fijos.filter((f) => choca(r, f)).length + 10 * puestas.filter((f) => choca(r, f)).length
          if (!mejor || choques < mejor.choques) mejor = { x, y, choques }
          if (choques === 0) {
            puestas.push(r)
            return { x, y, ancho }
          }
        }
      }
    }
    if (mejor) puestas.push({ l: mejor.x - ancho / 2, r: mejor.x + ancho / 2, t: mejor.y - 11, b: mejor.y + 11 })
    return mejor ? { x: mejor.x, y: mejor.y, ancho } : null
  })
  return { lados, etiquetas, trazos: trazos.slice(0, aristas.length).map((t) => t?.d ?? null), trazosFantasma: trazos.slice(aristas.length).map((t) => t?.d ?? null) }
}
