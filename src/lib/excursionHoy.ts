import { horaAlCuarto } from '../../shared/viaje/horaDeSalir.js'
import type { CocheDelDia } from './types'
import type { Reservation } from './bookings'
import type { ReservaExtra } from './reservasExtra'
import { minutosDeLaHora, horaSinCero, indiceDeLaVuelta } from './reservasUnidas'
import { normalizar } from './avisosDelTiempo'
import { haversineMeters } from './distanceMock'

/**
 * (V80) EL DÍA DE EXCURSIÓN EN HOY, PASO A PASO (Design «Día de excursión en HOY», EX1-EX6). Funciones puras (sin React ni red), iguales para todos los destinos; los datos de cada excursión salen de
 * `data/dias/<destino>/_excursion_hoy.json` (modo habitual, ideas, sitio de destino) y de su día escrito (`listas.json`: `partes`, `vuelta`, `en_la_isla`). Nada se inventa: lo que un dato no trae, no sale.
 *
 * (V89) UNA SOLA REGLA, organizada o por libre: una reserva de excursión guardada → organizada (salvo que sea solo el transporte); un billete unido (V76) → por libre; NADA guardado → la tarjeta «¿Cómo vas a…?» con «Con una excursión» marcada de entrada
 * (`formaDeLaExcursion`: lo elegido manda, luego el GPS, luego «Con una excursión»). Ya no hay `modo_habitual`.
 * Consultas a Supabase: ninguna (los datos son archivos del destino y lo guardado vive en el móvil).
 */
export type ModoDeExcursion = 'organizada' | 'por_tu_cuenta'
export type MedioDeExcursion = 'barco' | 'tren' | 'autobus'
/** (V89) Cómo se va a un lugar: los cuatro medios y «Con una excursión». */
export type FormaDeIr = MedioDeExcursion | 'coche' | 'excursion'
export const ORDEN_DE_FORMAS: FormaDeIr[] = ['tren', 'autobus', 'coche', 'barco', 'excursion']
export const NOMBRE_DE_FORMA: Record<FormaDeIr, string> = { tren: 'Tren', autobus: 'Autobús', coche: 'En coche', barco: 'Ferry', excursion: 'Con una excursión' }
export interface PuntoDeLlegada { nombre: string; buscar?: string; lat?: number; lng?: number }
export interface DatosDeUnaForma { salida?: PuntoDeLlegada; llegada?: PuntoDeLlegada; tramos?: { titulo: string; desde: string; hasta: string }[]; fuente?: string }
/** El lugar de una excursión (Florencia es uno aunque haya dos tours): sus formas reales de llegar y sus imprescindibles. */
export interface LugarDeExcursion {
  nombre: string
  formas: FormaDeIr[]
  normal?: FormaDeIr
  tren?: DatosDeUnaForma
  autobus?: DatosDeUnaForma
  barco?: DatosDeUnaForma
  /** (V92) En coche: sin billete; solo el punto de llegada para [Cómo llegar]. */
  coche?: DatosDeUnaForma
  imprescindibles?: IdeaDeExcursion[]
  fuente?: string
}

export interface IdeaDeExcursion {
  nombre: string
  sub?: string
  /** Lo que se escribe en el buscador del mapa para [Cómo llegar] (nunca una coordenada inventada). */
  buscar: string
  fuente?: string
}
export interface DatosHoyDeExcursion {
  lugar?: string
  dia_escrito?: string
  nombre?: string
  destino?: { nombre: string; lat: number; lng: number; radio_m: number }
  puerto?: { nombre: string; lat: number; lng: number }
  puerto_de_vuelta?: { nombre: string; buscar: string }
  ideas?: IdeaDeExcursion[]
  comer?: string
}
interface PasoEscrito { tipo?: string; como?: string; texto?: string; hora?: string; consejo?: string }
export interface DiaEscritoDeExcursion {
  partes?: Record<string, { manana?: PasoEscrito[] }>
  vuelta?: Record<string, string> | null
  en_la_isla?: string | null
}

/** (V89) ¿La reserva guardada es solo el transporte (no una excursión con empresa)? Lo dice su propio nombre o sus notas: «solo transporte», «solo el traslado», «solo billete». */
export const esSoloTransporte = (r: { name?: string | null; notes?: string | null } | null | undefined): boolean => /\bsolo (el )?(transporte|traslado|billete)\b|\bonly (the )?transport\b/i.test(normalizar(`${r?.name ?? ''} ${r?.notes ?? ''}`))

/** Qué tipo de excursión es (V89): una reserva de excursión guardada → organizada (salvo que sea solo el transporte); billetes unidos o una forma por libre (elegida o puesta por el GPS) → por libre; nada guardado y «Con una excursión» → organizada. */
export function modoDeLaExcursion(a: { reserva: (Pick<Reservation, 'kind'> & { name?: string | null }) | null; unidas: readonly unknown[]; forma?: FormaDeIr | null }): ModoDeExcursion {
  if (a.reserva && !esSoloTransporte(a.reserva)) return 'organizada'
  if (a.unidas.length > 0 || a.reserva) return 'por_tu_cuenta'
  return a.forma && a.forma !== 'excursion' ? 'por_tu_cuenta' : 'organizada'
}

/** Las formas de ir que hay para ese lugar, en el orden de la tarjeta; «Con una excursión» siempre (las excursiones de la app son tours). */
export function formasDelLugar(lugar: LugarDeExcursion | null | undefined): FormaDeIr[] {
  const hay = (lugar?.formas ?? []).filter((f): f is FormaDeIr => ORDEN_DE_FORMAS.includes(f as FormaDeIr))
  const con = hay.includes('excursion') ? hay : [...hay, 'excursion' as FormaDeIr]
  return ORDEN_DE_FORMAS.filter((f) => con.includes(f))
}

/** La forma de ir de un billete unido (tren, bus o ferry). */
export const formaDeUnBillete = (kind: string | null | undefined): FormaDeIr | null => (kind === 'tren' ? 'tren' : kind === 'bus' ? 'autobus' : kind === 'ferry' ? 'barco' : null)

/**
 * (V89, §2 y §3) Qué forma de ir se ve. Con algo guardado (un billete unido) manda su medio. Sin nada guardado: 1) lo que el viajero ELIGIÓ en la tarjeta (se guarda en la cuenta, por lugar); 2) el GPS, SIN molestar: en el punto de salida
 * (el puerto, la estación) de una forma → esa forma; ya en el lugar → la más normal de ese lugar; si no se mueve de su zona, nada cambia; 3) «Con una excursión», marcada de entrada. `porGps`: la puso el GPS (los pasos se dan por hechos).
 */
export function formaDeLaExcursion(a: { unidas: readonly { kind: string }[]; elegida?: string | null; lugar: LugarDeExcursion | null | undefined; gps: 'destino' | 'otro' | 'sin'; gpsEnSalidaDe?: FormaDeIr | null }): { forma: FormaDeIr; porGps: boolean; elegidaPorElViajero: boolean } {
  const formas = formasDelLugar(a.lugar)
  const unida = formaDeUnBillete(a.unidas[0]?.kind)
  if (unida) return { forma: unida, porGps: false, elegidaPorElViajero: false }
  const elegida = formas.find((f) => f === a.elegida)
  if (elegida) return { forma: elegida, porGps: false, elegidaPorElViajero: true }
  if (a.gpsEnSalidaDe && formas.includes(a.gpsEnSalidaDe)) return { forma: a.gpsEnSalidaDe, porGps: true, elegidaPorElViajero: false }
  if (a.gps === 'destino') {
    const normal = a.lugar?.normal && a.lugar.normal !== 'excursion' && formas.includes(a.lugar.normal) ? a.lugar.normal : formas.find((f) => f !== 'excursion')
    if (normal) return { forma: normal, porGps: true, elegidaPorElViajero: false }
  }
  return { forma: 'excursion', porGps: false, elegidaPorElViajero: false }
}

/** Las cajas SALIDA / LLEGADA / VUELTA de una forma SIN billete ni día escrito: solo datos reales del lugar (los nombres de la estación o el puerto); nada de horas inventadas. */
export function cajasDeLaForma(forma: FormaDeIr, lugar: LugarDeExcursion | null | undefined): CajaDeExcursion[] {
  if (forma === 'excursion' || forma === 'coche') return []
  const d = lugar?.[forma]
  const medio = NOMBRE_DE_FORMA[forma].toLowerCase()
  const cajas: CajaDeExcursion[] = []
  if (d?.salida?.nombre) cajas.push({ dato: 'salida', etiqueta: 'SALIDA', grande: d.salida.nombre, sub: `Tu ${medio}` })
  if (d?.llegada?.nombre) cajas.push({ dato: 'llegada', etiqueta: 'LLEGADA', grande: d.llegada.nombre, sub: '' })
  if (d?.llegada?.nombre && d?.salida?.nombre) cajas.push({ dato: 'vuelta', etiqueta: 'VUELTA', grande: d.llegada.nombre, sub: `A ${d.salida.nombre}` })
  return cajas
}

/** «1 h», «1 h 15», «45 min» (redondeado a 5 minutos: 61 min es «1 h»). */
export function duracionLegible(min: number): string {
  const r = Math.max(5, Math.round(min / 5) * 5)
  if (r < 60) return `${r} min`
  const h = Math.floor(r / 60)
  const m = r % 60
  return m === 0 ? `${h} h` : `${h} h ${m}`
}

const MESES: Record<string, number> = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, sept: 9, oct: 10, nov: 11, dic: 12 }
/** La hora del último barco o tren de ese día según la temporada que dicen los datos: `ultima_todo_el_ano` y los tramos `verano_27_mar_25_oct` (día, mes, día, mes). El tramo que más tarde acaba y contiene la fecha gana. */
export function ultimaDeVuelta(vuelta: Record<string, string> | null | undefined, dateIso: string | null | undefined): string | null {
  if (!vuelta) return null
  const hora = (v: string | undefined): string | null => (v && /^\d{1,2}:\d{2}$/.test(v) ? v : null)
  let mejor = hora(vuelta.ultima_todo_el_ano)
  const f = dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso) ? { m: Number(dateIso.slice(5, 7)), d: Number(dateIso.slice(8, 10)) } : null
  if (!f) return mejor
  const clave = (m: number, d: number) => m * 100 + d
  for (const [k, v] of Object.entries(vuelta)) {
    const r = /^[a-z]+_(\d{1,2})_([a-z]+)_(\d{1,2})_([a-z]+)$/.exec(k)
    const h = hora(v)
    if (!r || !h) continue
    const m1 = MESES[r[2]]
    const m2 = MESES[r[4]]
    if (!m1 || !m2) continue
    const ini = clave(m1, Number(r[1]))
    const fin = clave(m2, Number(r[3]))
    const hoy = clave(f.m, f.d)
    if (hoy >= ini && hoy <= fin && (minutosDeLaHora(h) ?? 0) > (minutosDeLaHora(mejor) ?? 0)) mejor = h
  }
  return mejor
}

/** De un traslado escrito («Ferry de las 10:00 (Líneas Romero, 25-30 min, 29 € ida y vuelta)»): la empresa y los minutos del trayecto (el mayor de «25-30»). */
export function datosDelTraslado(texto: string | null | undefined): { empresa: string | null; trayectoMin: number | null } {
  const dentro = /\(([^)]*)\)/.exec(texto ?? '')?.[1] ?? ''
  const partes = dentro.split(',').map((p) => p.trim())
  const empresa = partes[0] && !/\d/.test(partes[0]) ? partes[0] : null
  const m = /(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*min/.exec(dentro)
  return { empresa, trayectoMin: m ? Number(m[2] ?? m[1]) : null }
}

export interface EstadoDeExcursion {
  /** [Ya he llegado] al punto de salida. */
  llegado: boolean
  /** [He embarcado] en el de ida. */
  embarcado: boolean
  /** [He embarcado] en el de vuelta. */
  vuelto: boolean
  /** La hora del de ida que el viajero cambió con [Cambiar la hora] (sin billete guardado; con billete se cambia la reserva). */
  horaIda: string | null
  /** El GPS ya lo vio en el destino alguna vez (para saber que ha vuelto cuando deja de estar). */
  estuvo: boolean
  /** (V93a) Con más de un billete de ida (o de vuelta), cuántos de los de antes del último ya se han cogido con [He embarcado]. */
  tramosIda?: number
  tramosVuelta?: number
}
export const ESTADO_VACIO: EstadoDeExcursion = { llegado: false, embarcado: false, vuelto: false, horaIda: null, estuvo: false }

export type TipoDePaso = 'salida' | 'ida' | 'tiempo' | 'vuelta' | 'casa'
export interface PasoDeExcursion {
  tipo: TipoDePaso
  numero: number
  titulo: string
  sub: string | null
  hecho: boolean
  ahora: boolean
  /** (V93a) En un paso de transporte, su billete (si lo hay) y, con varios, cuál es de los suyos. */
  billete?: ReservaExtra | null
  tramo?: number
  ultimoTramo?: boolean
}

export interface EntradaDePasos {
  nombre: string
  medio: MedioDeExcursion
  dia: DiaEscritoDeExcursion | null
  coche: CocheDelDia | null
  /** Los billetes unidos a la excursión (V76), por hora: los de ida y los de vuelta (`indiceDeLaVuelta`). */
  unidas: readonly ReservaExtra[]
  dateIso: string | null
  ahoraMin: number
  /** Dónde está el viajero respecto a la excursión (GPS): en el destino, en otro sitio o sin GPS. */
  gps: 'destino' | 'otro' | 'sin'
  /** El GPS lo pone cerca del punto de salida (el puerto de Órzola, la estación). */
  gpsEnSalida: boolean
  estado: EstadoDeExcursion
  /** (V103b) La ciudad de salida del destino, solo sin alojamiento ni zona: la caja SALIDA dice «Desde Arrecife». */
  desdeNombre?: string | null
}

/** Lo que dicen los traslados del día escrito: el de coche (a dónde) y el del ferry (hora y empresa). */
export function trasladosDelDia(dia: DiaEscritoDeExcursion | null | undefined): { coche: { hasta: string | null; consejo: string | null } | null; barco: { hora: string | null; empresa: string | null; trayectoMin: number | null } | null } {
  const partes = dia?.partes ? (dia.partes.unica ?? Object.values(dia.partes)[0]) : null
  const traslados = (partes?.manana ?? []).filter((r) => r.tipo === 'traslado')
  const coche = traslados.find((r) => r.como === 'coche')
  const barco = traslados.find((r) => r.como === 'ferry' || r.como === 'barco')
  return {
    coche: coche ? { hasta: /^A\s+([^(.,;]+?)\s*(?:\(|[.,;]|$)/.exec(coche.texto ?? '')?.[1]?.trim() ?? null, consejo: coche.consejo ?? null } : null,
    barco: barco ? { hora: barco.hora ?? null, ...datosDelTraslado(barco.texto) } : null,
  }
}

const horaCorta = (hhmm: string | null | undefined): string => (hhmm ? horaSinCero(hhmm) : '')

export interface ResultadoDePasos {
  pasos: PasoDeExcursion[]
  /** Los datos de lo que pasa: horas y banderas que usan la tarjeta y el aviso. */
  horaIda: string | null
  horaIdaMin: number | null
  llegadaMin: number | null
  ultima: string | null
  ultimaMin: number | null
  ultimaEsBillete: boolean
  idaPorLaHora: boolean
  idaHecha: boolean
  vueltaHecha: boolean
  cocheMin: number | null
  hasta: string | null
  empresa: string | null
}

/**
 * Los pasos del día por tu cuenta, de los datos (`partes`) y de los billetes: coche o transporte hasta la salida · transporte de ida · «Tu tiempo en…» · transporte de vuelta · «Vuelta a tu alojamiento».
 * Cuándo se da el transporte de ida por hecho: 1) con el GPS (está en el destino), 2) con [He embarcado], 3) sin las dos, pasada su hora más el trayecto (y entonces queda «¿No has cogido este barco?»).
 * NUNCA se supone el último de vuelta: solo con [He embarcado] o si el GPS ya no está en el destino después de haber estado.
 */
export function pasosDeLaExcursion(e: EntradaDePasos): ResultadoDePasos {
  const t = trasladosDelDia(e.dia)
  const corte = indiceDeLaVuelta(e.unidas)
  const idas = e.unidas.slice(0, corte)
  const vueltas = e.unidas.slice(corte)
  const ida = idas[0] ?? null
  const ultimaIda = idas[idas.length - 1] ?? null
  const vuelta = vueltas[0] ?? null
  const medio = e.medio
  const nombreMedio = medio === 'barco' ? 'Ferry' : medio === 'tren' ? 'Tren' : 'Autobús'
  const horaIda = e.estado.horaIda ?? ida?.time ?? t.barco?.hora ?? null
  const horaIdaMin = minutosDeLaHora(horaIda)
  // El trayecto: del billete (llegada − salida) o de los datos del traslado; sin ninguno, la hora no da por hecho nada.
  const deBillete = ultimaIda?.returnTime && minutosDeLaHora(ultimaIda.time) != null && minutosDeLaHora(ultimaIda.returnTime) != null ? (minutosDeLaHora(ultimaIda.returnTime) as number) - (minutosDeLaHora(ultimaIda.time) as number) : null
  const trayectoMin = deBillete != null && deBillete > 0 ? deBillete : t.barco?.trayectoMin ?? null
  // Con transbordo, se llega con el último billete de ida.
  const salidaDelUltimoTramo = idas.length > 1 ? minutosDeLaHora(ultimaIda?.time) : horaIdaMin
  const llegadaMin = salidaDelUltimoTramo != null && trayectoMin != null ? salidaDelUltimoTramo + trayectoMin : null
  const idaPorLaHora = llegadaMin != null && e.ahoraMin >= llegadaMin
  const idaHecha = e.estado.embarcado || e.gps === 'destino' || idaPorLaHora
  const ultimaDato = ultimaDeVuelta(e.dia?.vuelta, e.dateIso)
  const ultima = vuelta?.time ?? ultimaDato
  const ultimaMin = minutosDeLaHora(ultima)
  const vueltaHecha = e.estado.vuelto || (idaHecha && e.estado.estuvo && e.gps === 'otro')
  // El de vuelta pasa a ser «el de ahora» desde 1 h 30 antes (la hora del aviso de arriba).
  const vueltaToca = !vueltaHecha && idaHecha && ultimaMin != null && e.ahoraMin >= ultimaMin - 90
  // (V86 §4) Sin billete, sin compañía («Ferry de las 10:00»); con su billete guardado, la compañía de ESE billete. Nunca la de los datos del día.
  const empresa = ida?.compania?.trim() || null
  const cocheMin = e.coche?.activo && e.coche.ida?.minutos ? e.coche.ida.minutos : null
  const hasta = t.coche?.hasta ?? null
  const cocheVueltaMin = e.coche?.activo && e.coche.vuelta?.minutos ? e.coche.vuelta.minutos : null
  const salidaHecha = e.estado.llegado || idaHecha || e.gpsEnSalida

  const crudos: Omit<PasoDeExcursion, 'numero' | 'ahora'>[] = []
  if (t.coche && hasta) {
    crudos.push({ tipo: 'salida', titulo: `${e.coche?.activo ? 'Coche hasta' : 'Hasta'} ${hasta}${cocheMin ? ` · ${duracionLegible(cocheMin)}` : ''}`, sub: t.coche.consejo, hecho: salidaHecha })
  }
  const tituloIda = ida
    ? medio === 'barco'
      ? `Ferry de las ${horaCorta(horaIda)}${empresa ? ` · ${empresa}` : ''}`
      : `${nombreMedio} a ${e.nombre} · ${horaCorta(horaIda)}${ida.origen ? ` · ${ida.origen}` : ''}`
    : horaIda
      ? `${nombreMedio} de las ${horaCorta(horaIda)}${empresa ? ` · ${empresa}` : ''}`
      : `${nombreMedio} a ${e.nombre}`
  const tituloDelTramo = (b: ReservaExtra) => `${nombreMedio} a ${b.destinoDeViaje || e.nombre} · ${horaCorta(b.time)}${b.origen ? ` · ${b.origen}` : ''}`
  if (idas.length > 1) {
    idas.forEach((b, k) => {
      const ultimo = k === idas.length - 1
      const siguiente = minutosDeLaHora(idas[k + 1]?.time)
      crudos.push({ tipo: 'ida', titulo: tituloDelTramo(b), sub: null, hecho: ultimo ? idaHecha : idaHecha || (e.estado.tramosIda ?? 0) > k || (siguiente != null && e.ahoraMin >= siguiente), billete: b, tramo: k, ultimoTramo: ultimo })
    })
  } else crudos.push({ tipo: 'ida', titulo: tituloIda, sub: null, hecho: idaHecha, billete: ida, tramo: 0, ultimoTramo: true })
  crudos.push({ tipo: 'tiempo', titulo: `Tu tiempo en ${e.nombre}`, sub: 'Ideas para tu día, sin prisa:', hecho: vueltaHecha || vueltaToca })
  const tituloVuelta = vuelta ? `${nombreMedio} de vuelta · ${horaCorta(vuelta.time)}` : ultimaDato ? `${nombreMedio} de vuelta · último a las ${horaCorta(ultimaDato)}` : `${nombreMedio} de vuelta`
  if (vueltas.length > 1) {
    vueltas.forEach((b, k) => {
      const ultimo = k === vueltas.length - 1
      const siguiente = minutosDeLaHora(vueltas[k + 1]?.time)
      crudos.push({ tipo: 'vuelta', titulo: `${nombreMedio} de vuelta · ${horaCorta(b.time)}${b.origen ? ` · ${b.origen}` : ''}`, sub: null, hecho: ultimo ? vueltaHecha : vueltaHecha || (e.estado.tramosVuelta ?? 0) > k || (idaHecha && siguiente != null && e.ahoraMin >= siguiente), billete: b, tramo: k, ultimoTramo: ultimo })
    })
  } else crudos.push({ tipo: 'vuelta', titulo: tituloVuelta, sub: null, hecho: vueltaHecha, billete: vuelta, tramo: 0, ultimoTramo: true })
  crudos.push({ tipo: 'casa', titulo: `Vuelta a tu alojamiento${e.coche?.activo && hasta ? ` · en coche desde ${hasta}${cocheVueltaMin ? `, ${duracionLegible(cocheVueltaMin)}` : ''}` : ''}`, sub: null, hecho: false })

  // «Ahora»: el primero que no está hecho.
  let ya = false
  const pasos = crudos.map((p, i) => {
    const ahora = !ya && !p.hecho
    if (ahora) ya = true
    return { ...p, numero: i + 1, ahora }
  })
  return { pasos, horaIda, horaIdaMin, llegadaMin, ultima, ultimaMin, ultimaEsBillete: Boolean(vuelta), idaPorLaHora: idaPorLaHora && !e.estado.embarcado && e.gps !== 'destino', idaHecha, vueltaHecha, cocheMin, hasta, empresa }
}

/** El aviso rojo del último barco o tren: desde 1 h 30 antes y mientras no se haya cogido. Sale solo si ya se ha ido (el día está en marcha). */
export function avisoDelUltimo(a: { ultimaMin: number | null; ahoraMin: number; idaHecha: boolean; vueltaHecha: boolean }): { quedan: number } | null {
  if (a.ultimaMin == null || !a.idaHecha || a.vueltaHecha) return null
  const quedan = a.ultimaMin - a.ahoraMin
  return quedan <= 90 ? { quedan: Math.max(0, quedan) } : null
}

/** ¿El GPS está en el destino de la excursión (la isla, la ciudad)? */
export function gpsEnElDestino(ubicacion: { lat: number; lng: number } | null, destino: { lat: number; lng: number; radio_m: number } | null | undefined): 'destino' | 'otro' | 'sin' {
  if (!ubicacion) return 'sin'
  if (!destino) return 'sin'
  return haversineMeters(ubicacion, destino) <= destino.radio_m ? 'destino' : 'otro'
}

/** Las cajas de la tarjeta de la excursión por tu cuenta (SALIDA, FERRY/TREN/LLEGADA, VUELTA); cada una solo si se sabe. */
export interface CajaDeExcursion {
  dato: 'salida' | 'transporte' | 'llegada' | 'vuelta'
  etiqueta: string
  grande: string
  sub: string
  faltaBillete?: boolean
}
export function cajasPorTuCuenta(e: EntradaDePasos, r: ResultadoDePasos): CajaDeExcursion[] {
  const cajas: CajaDeExcursion[] = []
  const t = trasladosDelDia(e.dia)
  const corte = indiceDeLaVuelta(e.unidas)
  const ida = e.unidas[0] ?? null
  const ultimaIda = e.unidas[corte - 1] ?? null
  const vuelta = e.unidas[corte] ?? null
  const tipo = e.medio === 'barco' ? 'FERRY' : e.medio === 'tren' ? 'TREN' : 'AUTOBÚS'
  const ultimoNombre = e.medio === 'barco' ? 'barco' : e.medio === 'tren' ? 'tren' : 'autobús'
  const salirCoche = e.coche?.activo ? e.coche.ida?.salir : null
  // (V103b) La hora de salir, al cuarto de hora hacia abajo; y desde donde de verdad se cuenta (sin alojamiento ni zona, la ciudad de salida del destino).
  // (V103f, Eric) La hora de la excursión no se toca NUNCA (FERRY/TREN, exacta); lo único que se redondea es cuándo salir para llegar a ella. Si el billete (o la hora cambiada) no es el de la hora escrita del día, la salida se corre lo mismo.
  const escritaMin = minutosDeLaHora(t.barco?.hora)
  const salirMin = minutosDeLaHora(salirCoche)
  const salirReal = salirMin != null && escritaMin != null && r.horaIdaMin != null ? Math.max(0, salirMin + r.horaIdaMin - escritaMin) : salirMin
  const salir = salirReal != null ? `${Math.floor(salirReal / 60)}:${String(salirReal % 60).padStart(2, '0')}` : salirCoche
  if (salirCoche) cajas.push({ dato: 'salida', etiqueta: 'SALIDA', grande: horaAlCuarto(salir) as string, sub: e.desdeNombre ? `Desde ${e.desdeNombre}` : 'Desde tu alojamiento' })
  else if (ida && e.medio !== 'barco') cajas.push({ dato: 'salida', etiqueta: 'SALIDA', grande: horaCorta(ida.time), sub: ida.origen ?? '' })
  if (e.medio === 'barco' || !ida) {
    if (r.horaIda) cajas.push({ dato: 'transporte', etiqueta: tipo, grande: horaCorta(r.horaIda), sub: `${t.coche?.hasta ?? ida?.origen ?? ''}${ida ? '' : `${t.coche?.hasta ? ' · ' : ''}falta billete`}`, faltaBillete: !ida })
    else cajas.push({ dato: 'transporte', etiqueta: tipo, grande: 'Falta billete', sub: '', faltaBillete: true })
  } else if (ultimaIda?.returnTime) cajas.push({ dato: 'llegada', etiqueta: 'LLEGADA', grande: horaCorta(ultimaIda.returnTime), sub: ultimaIda.destinoDeViaje ?? '' })
  if (r.ultima) cajas.push({ dato: 'vuelta', etiqueta: 'VUELTA', grande: horaCorta(r.ultima), sub: vuelta ? `Tu ${ultimoNombre}` : `Último ${ultimoNombre}` })
  return cajas
}

/** (V80) Las cajas de una excursión ORGANIZADA, de la ficha del operador o de la reserva leída: RECOGIDA, DURACIÓN y TRANSPORTE. Cada una solo si se sabe; nada inventado. */
export interface CajaOrganizada { dato: 'recogida' | 'duracion' | 'transporte'; etiqueta: string; grande: string; sub: string }
export function cajasOrganizada(a: { recogida?: string | null; meetingPoint?: string | null; horaDeRecogida?: string | null; duracion?: string | null; incluye?: string | null; descripcion?: string | null; conGuia?: boolean }): CajaOrganizada[] {
  const cajas: CajaOrganizada[] = []
  const rec = (a.recogida ?? '').trim()
  const punto = (a.meetingPoint ?? '').trim()
  const hora = a.horaDeRecogida && /^\d{1,2}:\d{2}$/.test(a.horaDeRecogida) ? horaSinCero(a.horaDeRecogida) : null
  if (punto) cajas.push({ dato: 'recogida', etiqueta: 'RECOGIDA', grande: 'Punto de encuentro', sub: `${punto}${hora ? ` · ${hora}` : ''}` })
  else if (/hotel|alojamiento/i.test(rec)) cajas.push({ dato: 'recogida', etiqueta: 'RECOGIDA', grande: 'En el hotel', sub: hora ?? 'Sin hora aún' })
  if (a.duracion) cajas.push({ dato: 'duracion', etiqueta: 'DURACIÓN', grande: a.duracion, sub: a.conGuia ? 'Con guía' : '' })
  const texto = normalizar(`${a.incluye ?? ''} ${a.descripcion ?? ''}`)
  if (/no (se )?incluye(n)? (el )?(transporte|traslado)|transporte no incluido/.test(texto)) cajas.push({ dato: 'transporte', etiqueta: 'TRANSPORTE', grande: 'No incluido', sub: '' })
  else if (/\b(transporte|autobus|autocar|barco|ferry|traslado|tren|velero)\b/.test(texto)) {
    const medio = /autobus|autocar/.test(texto) ? 'Autocar' : /barco|ferry|velero/.test(texto) ? 'Barco' : /tren/.test(texto) ? 'Tren' : ''
    cajas.push({ dato: 'transporte', etiqueta: 'TRANSPORTE', grande: 'Incluido', sub: medio })
  }
  return cajas
}

/* ── Los datos (archivos del destino, en un trozo aparte que NO entra en el peso de arranque) ── */
type ArchivoHoy = { excursiones?: Record<string, DatosHoyDeExcursion>; lugares?: Record<string, LugarDeExcursion> }
type ArchivoListas = { dias?: Record<string, DiaEscritoDeExcursion> }
let HOY: Record<string, () => Promise<ArchivoHoy>> = {}
let LISTAS: Record<string, () => Promise<ArchivoListas>> = {}
try {
  HOY = import.meta.glob('../../data/dias/*/_excursion_hoy.json', { import: 'default' }) as Record<string, () => Promise<ArchivoHoy>>
  LISTAS = import.meta.glob('../../data/dias/*/listas.json', { import: 'default' }) as Record<string, () => Promise<ArchivoListas>>
} catch {
  HOY = {}
  LISTAS = {}
}
const delDestino = <T,>(cargadores: Record<string, () => Promise<T>>, destino: string): (() => Promise<T>) | null => {
  const k = Object.keys(cargadores).find((x) => x.split('/').at(-2) === normalizar(destino))
  return k ? cargadores[k] : null
}

/** Lo ya leído (para quien necesita el modo habitual sin esperar: la excursión cancelada). */
const EN_CACHE = new Map<string, DatosHoyDeExcursion>()

/** Los datos de HOY de una excursión (modo habitual, ideas, destino…); null si el destino o la excursión no los traen. */
export async function leerDatosHoyDeExcursion(destino: string | null | undefined, excursionId: string | null | undefined): Promise<DatosHoyDeExcursion | null> {
  if (!destino || !excursionId) return null
  try {
    const c = delDestino(HOY, destino)
    const datos = c ? ((await c()).excursiones?.[excursionId] ?? null) : null
    if (datos) EN_CACHE.set(excursionId, datos)
    return datos
  } catch {
    return null
  }
}

/** El día escrito de la excursión (`DG`) del archivo del destino; null si no está. */
export async function leerDiaEscritoDeExcursion(destino: string | null | undefined, diaEscritoId: string | null | undefined): Promise<DiaEscritoDeExcursion | null> {
  if (!destino || !diaEscritoId) return null
  try {
    const c = delDestino(LISTAS, destino)
    return c ? ((await c()).dias?.[diaEscritoId] ?? null) : null
  } catch {
    return null
  }
}

/** (V89) El LUGAR de la excursión (formas de llegar, imprescindibles) del archivo del destino; null si no está. */
export async function leerLugarDeExcursion(destino: string | null | undefined, lugarId: string | null | undefined): Promise<LugarDeExcursion | null> {
  if (!destino || !lugarId) return null
  try {
    const c = delDestino(HOY, destino)
    return c ? ((await c()).lugares?.[lugarId] ?? null) : null
  } catch {
    return null
  }
}

/** (V89) El lugar de una excursión y los ids de TODAS las excursiones de ese lugar (Florencia: sus dos tours), para listar los tours que se pueden reservar. */
export async function leerLugarDeUnaExcursion(destino: string | null | undefined, excursionId: string | null | undefined): Promise<{ lugarId: string | null; lugar: LugarDeExcursion | null; hermanas: string[] }> {
  const nada = { lugarId: null, lugar: null, hermanas: [] as string[] }
  if (!destino || !excursionId) return nada
  try {
    const c = delDestino(HOY, destino)
    if (!c) return nada
    const archivo = await c()
    const lugarId = archivo.excursiones?.[excursionId]?.lugar ?? null
    if (!lugarId) return nada
    return { lugarId, lugar: archivo.lugares?.[lugarId] ?? null, hermanas: Object.entries(archivo.excursiones ?? {}).filter(([, x]) => x.lugar === lugarId).map(([id]) => id) }
  } catch {
    return nada
  }
}
