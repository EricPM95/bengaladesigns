import type { DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { colocarConPase } from './bookings'
import { trasladoEntre } from './colocarEnSuHora'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { accesoLibreSabido } from './paseEstado'
import { isManualRoute } from './manualPlan'
import { elSitio } from './articulos'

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
  const punto = (s: Stop, numero: number): PuntoDeLaVentana => ({ numero, lat: s.coordinates.lat, lng: s.coordinates.lng, hora: s.reservedId === reservation.id ? reservation.time : null })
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
  }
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
export type NodoDelEsquema = 'H' | 'C' | 'E'
export interface AristaDelEsquema {
  de: NodoDelEsquema
  a: NodoDelEsquema
  /** «vas», «vuelves», «y otra vez» (solo en el recorrido de ahora). */
  etiqueta: 'vas' | 'vuelves' | 'y otra vez' | 'una sola vez' | null
  /** Si el mismo par de nodos se recorre más de una vez, cuál es (0, 1, 2…): se curvan distinto para no taparse. */
  veces: number
}
export interface EsquemaDelDia {
  nodos: Record<NodoDelEsquema, { x: number; y: number } | null>
  paradas: number
  hora: string | null
  sitio: string
  sin: AristaDelEsquema[]
  con: AristaDelEsquema[]
}

function recorridoEnNodos(puntos: PuntoDeLaVentana[], hotel: boolean): NodoDelEsquema[] {
  const seq: NodoDelEsquema[] = hotel ? ['H'] : []
  for (const p of puntos) {
    const n: NodoDelEsquema = p.hora ? 'E' : 'C'
    if (seq[seq.length - 1] !== n) seq.push(n)
  }
  return seq
}
function aristasDe(seq: NodoDelEsquema[], conEtiquetas: boolean, unaSolaVez: boolean): AristaDelEsquema[] {
  const cuenta = new Map<string, number>()
  let yaFue = 0
  const res: AristaDelEsquema[] = []
  for (let i = 1; i < seq.length; i++) {
    const [de, a] = [seq[i - 1], seq[i]]
    const par = [de, a].sort().join('')
    const veces = cuenta.get(par) ?? 0
    cuenta.set(par, veces + 1)
    let etiqueta: AristaDelEsquema['etiqueta'] = null
    if (conEtiquetas && a === 'E' && de !== 'E') etiqueta = yaFue++ === 0 ? 'vas' : 'y otra vez'
    else if (conEtiquetas && de === 'E' && a === 'C') etiqueta = 'vuelves'
    if (unaSolaVez && a === 'E') etiqueta = 'una sola vez'
    res.push({ de, a, etiqueta, veces })
  }
  return res
}

export function esquemaDelDia(datos: DatosDeLaVentana): EsquemaDelDia {
  const otras = datos.sin.filter((p) => !p.hora)
  const entrada = datos.sin.find((p) => p.hora) ?? datos.sin[0]
  const centro = otras.length > 0 ? { lat: otras.reduce((n, p) => n + p.lat, 0) / otras.length, lng: otras.reduce((n, p) => n + p.lng, 0) / otras.length } : { lat: entrada.lat, lng: entrada.lng }
  const crudos: Record<NodoDelEsquema, { lat: number; lng: number } | null> = { H: datos.hotel ?? null, C: centro, E: { lat: entrada.lat, lng: entrada.lng } }
  const usados = (Object.keys(crudos) as NodoDelEsquema[]).filter((k) => crudos[k])
  const latMedia = usados.reduce((n, k) => n + crudos[k]!.lat, 0) / usados.length
  const k = Math.cos((latMedia * Math.PI) / 180)
  const xs = usados.map((n) => crudos[n]!.lng * k)
  const ys = usados.map((n) => -crudos[n]!.lat)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const margen = { x: 62, y: 92 }
  const escala = Math.min((ESQ_ANCHO - 2 * margen.x) / Math.max(x1 - x0, 1e-6), (ESQ_ALTO - 2 * margen.y) / Math.max(y1 - y0, 1e-6))
  const [dx, dy] = [(ESQ_ANCHO - (x1 - x0) * escala) / 2, (ESQ_ALTO - (y1 - y0) * escala) / 2]
  const nodos: EsquemaDelDia['nodos'] = { H: null, C: null, E: null }
  for (const n of usados) nodos[n] = { x: Math.round(dx + (crudos[n]!.lng * k - x0) * escala), y: Math.round(dy + (-crudos[n]!.lat - y0) * escala) }
  // Si dos nodos caen casi juntos (el sitio de la entrada en pleno centro), se separan para que se vea el camino: es un dibujo, no un plano.
  const separar = (a: NodoDelEsquema, b: NodoDelEsquema, minimo: number) => {
    const A = nodos[a]
    const B = nodos[b]
    if (!A || !B) return
    const d = Math.hypot(B.x - A.x, B.y - A.y)
    if (d >= minimo) return
    const [ux, uy] = d < 1 ? [-0.8, -0.6] : [(B.x - A.x) / d, (B.y - A.y) / d]
    nodos[b] = { x: Math.round(Math.max(46, Math.min(ESQ_ANCHO - 46, A.x + ux * minimo))), y: Math.round(Math.max(52, Math.min(ESQ_ALTO - 52, A.y + uy * minimo))) }
  }
  separar('C', 'E', 120)
  separar('C', 'H', 110)
  separar('E', 'H', 100)
  const conHotel = Boolean(nodos.H)
  return {
    nodos,
    paradas: otras.length,
    hora: entrada.hora,
    sitio: datos.sitio ?? 'la entrada',
    sin: aristasDe(recorridoEnNodos(datos.sin, conHotel), true, false),
    con: aristasDe(recorridoEnNodos(datos.con, conHotel), false, true),
  }
}

/** Un camino entre dos nodos; si el mismo par se recorre otra vez, se curva para no taparse (la curva de segundo grado de `MapaSencillo`). */
export function trazoDelMapa(a: { x: number; y: number }, b: { x: number; y: number }, veces: number): { d: string; medio: { x: number; y: number }; puntos: { x: number; y: number }[] } {
  const mx = (a.x + b.x) / 2
  const my = (a.y + b.y) / 2
  if (veces === 0) return { d: `M${a.x} ${a.y} L${b.x} ${b.y}`, medio: { x: mx, y: my }, puntos: Array.from({ length: 21 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / 20, y: a.y + ((b.y - a.y) * i) / 20 })) }
  const dx = b.x - a.x
  const dy = b.y - a.y
  const largo = Math.max(1, Math.hypot(dx, dy))
  const lado = veces % 2 === 1 ? 1 : -1
  const desvio = 56 * Math.ceil(veces / 2) * lado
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
}
const RADIO: Record<NodoDelEsquema, number> = { C: 36, H: 21, E: 26 }
/** Alto que ocupa el texto de cada nodo y cuánto se aparta del centro del nodo (arriba o abajo). */
const TEXTO: Record<NodoDelEsquema, { alto: number; ancho: number; desde: number }> = { C: { alto: 18, ancho: 56, desde: RADIO.C + 4 }, H: { alto: 18, ancho: 44, desde: RADIO.H + 4 }, E: { alto: 56, ancho: 150, desde: RADIO.E + 4 } }
const choca = (a: { l: number; r: number; t: number; b: number }, c: { l: number; r: number; t: number; b: number }) => !(a.r < c.l || a.l > c.r || a.b < c.t || a.t > c.b)

/**
 * (V113o, Eric: «las etiquetas pisan las líneas»; Design las pone separadas de la línea) COLOCA los textos del mapa sin que nada se pise: el texto de cada nodo del lado contrario a sus caminos, y cada etiqueta de camino
 * en el primer sitio libre (a un lado o al otro del camino, cada vez más lejos) que no toque ninguna línea, ningún nodo, ningún texto ni otra etiqueta. Pura (solo cuentas); la usa `MapaSencillo`.
 */
export function disponerMapa(nodos: EsquemaDelDia['nodos'], aristas: AristaDelEsquema[], fantasmas: AristaDelEsquema[], textoEtiqueta: (a: AristaDelEsquema) => string): DisposicionDelMapa {
  const todas = [...aristas, ...fantasmas]
  const trazos = todas.map((a) => (nodos[a.de] && nodos[a.a] ? trazoDelMapa(nodos[a.de]!, nodos[a.a]!, a.veces) : null))
  const lados = { C: 'abajo', H: 'abajo', E: 'abajo' } as Record<NodoDelEsquema, LadoDelTexto>
  for (const k of ['C', 'H', 'E'] as NodoDelEsquema[]) {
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
    const abajoLibre = p.y + TEXTO[k].desde + TEXTO[k].alto <= ESQ_ALTO - 4
    const arribaLibre = p.y - TEXTO[k].desde - TEXTO[k].alto >= 4
    lados[k] = vertical > 0 ? (arribaLibre ? 'arriba' : 'abajo') : abajoLibre ? 'abajo' : arribaLibre ? 'arriba' : 'abajo'
  }
  const rectDeTexto = (k: NodoDelEsquema) => {
    const p = nodos[k]!
    const t = TEXTO[k]
    const y0 = lados[k] === 'abajo' ? p.y + t.desde : p.y - t.desde - t.alto
    return { l: p.x - t.ancho / 2, r: p.x + t.ancho / 2, t: y0, b: y0 + t.alto }
  }
  const fijos: { l: number; r: number; t: number; b: number }[] = []
  for (const k of ['C', 'H', 'E'] as NodoDelEsquema[]) {
    const p = nodos[k]
    if (!p) continue
    fijos.push({ l: p.x - RADIO[k] - 2, r: p.x + RADIO[k] + 2, t: p.y - RADIO[k] - 2, b: p.y + RADIO[k] + 2 }, rectDeTexto(k))
  }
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
    for (const along of [0, -0.12, 0.12, -0.24, 0.24]) {
      const sobre = t.puntos[Math.max(0, Math.min(t.puntos.length - 1, Math.round((0.5 + along) * (t.puntos.length - 1))))]
      for (const extra of [0, 12, 26, 42]) {
        for (const lado of [lado0, -lado0]) {
          const x = Math.max(ancho / 2 + 2, Math.min(ESQ_ANCHO - ancho / 2 - 2, sobre.x + nx * lado * (base + extra)))
          const y = Math.max(14, Math.min(ESQ_ALTO - 14, sobre.y + ny * lado * (base + extra)))
          const r = { l: x - ancho / 2 - 3, r: x + ancho / 2 + 3, t: y - 14, b: y + 14 }
          const choques = (puntosDeLinea.some((q) => q.x > r.l && q.x < r.r && q.y > r.t && q.y < r.b) ? 1 : 0) + fijos.filter((f) => choca(r, f)).length + puestas.filter((f) => choca(r, f)).length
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
  return { lados, etiquetas }
}
