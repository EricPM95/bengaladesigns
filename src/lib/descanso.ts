import { aHora, aplicarOpADia, claseDe, conMeal, FIN_MIN, mejorDiaPara, minDe, nombre, ORDEN_DE_QUITAR, sube10, viajeMin, type Contexto, type Op, type Propuesta } from './hoyCambiarPlan'
import { comidasTrasInsertar, type NombreComida } from './lineaDelDia'
import { cuadradoDelDia, semanaDelDia, type TarjetaDePropuesta } from './tarjetasDePropuesta'
import { yaEsDeViaje } from './diasPasados'
import { elSitio, lugarCon } from './articulos'
import { estimatedWalkMinutes, isFreeDay } from './freeDays'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { segunGrupo } from './viajaEnGrupo'
import type { Coordinates, DayPlan, Descanso, MealSlot, Route, Stop, TipoDescanso } from './types'

/**
 * (V93a) EL DESCANSO: «Tomarse un descanso» en DÍAS y en HOY. Todo puro (sin React ni almacén), salvo la carga del catálogo de sitios de descanso.
 *  · El descanso es una parada más del día (`isBreak`, sin número, no cuenta como visita) con `descanso` (de qué tipo es).
 *  · Los sitios (parques, jardines, playas) salen de `data/dias/<destino>/_descanso.json`: un catálogo aparte, sin fotos y que no sale en EXPLORAR. Se baja solo al abrir la hoja (unos 3 KB); no pregunta a Supabase.
 *  · REGLA (Eric, 2-dic) para todo lo que cambia las horas del día: si alguna parada cambia de hora más de 15 min o deja de caber, antes se pregunta con la hoja de propuesta (`planearEnHueco` → `preguntar`).
 */

export const DURACIONES = [30, 60, 120, 180] as const
export const textoDuracion = (min: number): string => (min < 60 || min % 60 !== 0 ? `${min} min` : `${min / 60} h`)

export const ICONO_DESCANSO: Record<TipoDescanso, string> = {
  cafe: 'M5 9h11v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3',
  alojamiento: 'M3 19V7M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-8v6M7 11.5a1.6 1.6 0 1 0 0-.01',
  parque: 'M12 21v-6M12 15a5 5 0 1 0-4-8 4 4 0 0 0-1 7.5A4 4 0 0 0 12 15zM8 21h8',
  playa: 'M3 20h18M12 20V10M4.5 10c2.5-5 12.5-5 15 0M12 10L7 14M12 10l5 4',
}

export interface SitioDeDescanso {
  id: string
  nombre: string
  tipo: 'parque' | 'playa'
  coordinates: Coordinates
}
export interface CatalogoDeDescanso {
  /** La tercera opción del destino: «Un parque o un jardín» o, en destinos de playa, «La playa». */
  tercera_opcion: 'parque' | 'playa'
  sitios: SitioDeDescanso[]
}

const claveDestino = (d: string): string => d.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/\s+/g, '-')

let CARGADORES: Record<string, () => Promise<unknown>> = {}
try {
  CARGADORES = import.meta.glob('../../data/dias/*/_descanso.json', { import: 'default' }) as Record<string, () => Promise<unknown>>
} catch {
  // Fuera de Vite (las pruebas que empaquetan para Node): se leen los mismos JSON con `fs`.
  try {
    const nodo = (globalThis as { process?: { getBuiltinModule?: (n: string) => any; cwd?: () => string } }).process
    const fs = nodo?.getBuiltinModule?.('node:fs')
    const raiz = `${nodo?.cwd?.()}/data/dias`
    if (fs) for (const d of fs.readdirSync(raiz)) { const f = `${raiz}/${d}/_descanso.json`; if (fs.existsSync(f)) CARGADORES[`../../data/dias/${d}/_descanso.json`] = async () => JSON.parse(fs.readFileSync(f, 'utf8')) }
  } catch { /* sin archivos: sin tercera opción */ }
}

/** El catálogo de sitios de descanso de un destino; null si no tiene (entonces la hoja enseña solo el café y el alojamiento). */
export async function catalogoDeDescanso(destino: string): Promise<CatalogoDeDescanso | null> {
  const k = claveDestino(destino)
  const ruta = Object.keys(CARGADORES).find((r) => r.endsWith(`/dias/${k}/_descanso.json`))
  if (!ruta) return null
  try {
    return (await CARGADORES[ruta]()) as CatalogoDeDescanso
  } catch {
    return null
  }
}

const mismoPunto = (a?: Coordinates | null, b?: Coordinates | null): boolean => Boolean(a && b && hasRealCoordinates(a) && hasRealCoordinates(b) && haversineMeters(a, b) < 30)

/** Los minutos hasta un sitio (andando como en DÍAS; en coche, como en HOY); sin punto de partida, null. */
export function minutosHasta(desde: Coordinates | null | undefined, a: Coordinates, enCoche: boolean): number | null {
  if (!desde || !hasRealCoordinates(desde) || !hasRealCoordinates(a)) return null
  return enCoche ? viajeMin({ coordinates: desde }, { coordinates: a }, true) : Math.max(1, estimatedWalkMinutes(desde, a))
}

export interface SitioCerca {
  sitio: SitioDeDescanso
  min: number | null
}
/** «Cerca de ti»: los 3 sitios más cercanos de la tercera opción del destino, el más cercano primero. */
export function sitiosCerca(catalogo: CatalogoDeDescanso | null, desde: Coordinates | null | undefined, enCoche: boolean, tope = 3): SitioCerca[] {
  if (!catalogo) return []
  const lista = catalogo.sitios.filter((s) => s.tipo === catalogo.tercera_opcion)
  return lista
    .map((sitio) => ({ sitio, min: minutosHasta(desde, sitio.coordinates, enCoche), metros: desde && hasRealCoordinates(desde) ? haversineMeters(desde, sitio.coordinates) : 0 }))
    .sort((a, b) => a.metros - b.metros)
    .slice(0, tope)
    .map(({ sitio, min }) => ({ sitio, min }))
}

export interface DatosDelDescanso {
  tipo: TipoDescanso
  minutos: number
  /** Parque o playa elegidos. */
  sitio?: SitioDeDescanso | null
  /** El hotel guardado (nombre) y su punto, si los hay. */
  hotel?: string | null
  puntoHotel?: Coordinates | null
  /** Dónde está el viajero al empezar (la parada de antes o, sin ella, la de después). */
  desde: Coordinates | null
}

export function nombreDelDescanso(tipo: TipoDescanso, sitio?: { nombre: string } | null, hotel?: string | null): string {
  if (tipo === 'cafe') return 'Un café o una pausa'
  if (tipo === 'alojamiento') return hotel || 'Tu alojamiento'
  return sitio?.nombre ?? (tipo === 'playa' ? 'La playa' : 'Un parque o un jardín')
}

/** La parada del descanso (sin hora: la pone `planearEnHueco`). */
export function paradaDeDescanso(d: DatosDelDescanso, id = `descanso-${Date.now().toString(36)}`): Stop {
  const aSuSitio = d.tipo === 'alojamiento' ? d.puntoHotel : d.sitio?.coordinates
  const sinSitio = !aSuSitio
  const descanso: Descanso = { tipo: d.tipo, puesto: new Date().toISOString(), ...(d.sitio ? { sitio: { id: d.sitio.id, nombre: d.sitio.nombre } } : {}), ...(sinSitio ? { sinSitio: true } : {}), ...(d.tipo === 'alojamiento' && d.hotel ? { conHotel: true } : {}) }
  return {
    id,
    time: '',
    name: nombreDelDescanso(d.tipo, d.sitio, d.hotel),
    description: '',
    durationMinutes: d.minutos,
    coordinates: aSuSitio ?? d.desde ?? { lat: 0, lng: 0 },
    photoUrl: '',
    isBreak: true,
    addedByUser: true,
    descanso,
  }
}

/** La línea de debajo del bloque en DÍAS («1 h · un rato a la sombra»). */
export function lineaDelBloque(stop: Pick<Stop, 'durationMinutes' | 'descanso'>): string {
  const t = textoDuracion(stop.durationMinutes)
  if (stop.descanso?.tipo === 'parque') return `${t} · un rato a la sombra`
  if (stop.descanso?.tipo === 'playa') return `${t} · un rato de sol y mar`
  return t
}

/** «un café o una pausa», «descansar en el alojamiento», «un rato en Villa Borghese» (HOY: «Después: …»). */
export function frasecitaDelDescanso(stop: Pick<Stop, 'name' | 'descanso'>): string {
  if (stop.descanso?.tipo === 'cafe') return 'un café o una pausa'
  if (stop.descanso?.tipo === 'alojamiento') return 'descansar en el alojamiento'
  return `un rato ${lugarCon('en', stop.name)}`
}

/** El nombre de lo de ahora en HOY: «Un café o una pausa», «Descansar en el alojamiento», «Villa Borghese». */
export const tituloDelDescanso = (stop: Pick<Stop, 'name' | 'descanso'>): string => (stop.descanso?.tipo === 'alojamiento' && !stop.descanso.conHotel ? 'Descansar en el alojamiento' : stop.name)

/* ------------------------------------------------------------------ */
/* Meter algo en un hueco y recalcular el resto del día                 */
/* ------------------------------------------------------------------ */

type Posiciones = { lunch?: number | null; dinner?: number | null }
type Elemento = { k: 's'; s: Stop } | { k: 'm'; m: MealSlot; cual: NombreComida }

const DURA_COMIDA: Record<NombreComida, number> = { lunch: 75, dinner: 90 }
const horaDe = (e: Elemento): number | null => minDe(e.k === 's' ? e.s.time : e.m.time)
const duraDe = (e: Elemento): number => (e.k === 's' ? e.s.durationMinutes || 0 : DURA_COMIDA[e.cual])
const puntoDe = (e: Elemento): Coordinates | null => {
  const c = e.k === 's' ? e.s.coordinates : (e.m.chosenRestaurant?.coordinates ?? e.m.coordinates)
  return c && hasRealCoordinates(c) ? c : null
}
const comidasDe = (day: DayPlan): { cual: NombreComida; m: MealSlot }[] =>
  (['lunch', 'dinner'] as const).flatMap((cual) => {
    const m = day.meals.find((x) => x.mealTime === cual)
    return m ? [{ cual, m }] : []
  })

/** Detrás de qué parada cae cada comida: lo guardado o, sin ello, por la hora. */
export function posicionesDeComidas(day: DayPlan): Posiciones {
  const salida: Posiciones = {}
  for (const { cual, m } of comidasDe(day)) {
    const guardada = day.mealAfter?.[cual]
    if (typeof guardada === 'number') {
      salida[cual] = guardada
      continue
    }
    const t = minDe(m.time)
    if (t == null) continue
    let i = -1
    day.stops.forEach((s, k) => {
      const ts = minDe(s.time)
      if (!s.isNightExperience && ts != null && ts < t) i = k
    })
    salida[cual] = i
  }
  return salida
}

export interface PeticionDeHueco {
  route: Route
  day: DayPlan
  /** El puesto en `day.stops` donde entra. */
  indice: number
  /** El hueco de encima de la tarjeta de una comida: entra antes de ella. */
  antesDe?: NombreComida | null
  /** Dónde se ven la comida y la cena en DÍAS (detrás de qué puesto). */
  comidas?: Posiciones
  stop: Stop
  ctx: Contexto
  /** Desde HOY: la hora de ahora (lo nuevo empieza ahora, no antes). */
  ahoraMin?: number | null
  /** (V94b) Desde HOY, para más tarde (el descanso de las horas de calor): no empieza antes de esta hora; las comidas de antes se quedan delante. */
  inicioFijo?: number | null
  /**
   * (V104d, P1/P2) SIN pase el descanso se añade y punto: lo de después va más tarde, nada cambia de día y nada se quita (`soloAnadir`). Con pase (por defecto) y si no cabe todo, el motor de siempre:
   * lo que no cabe pasa a otro día o a «Lugares pendientes».
   */
  soloAnadir?: boolean
}

export interface PlanDeHueco {
  propuesta: Propuesta
  /** Alguna parada cambia de hora más de 15 min o deja de caber: antes se enseña la hoja de propuesta. */
  preguntar: boolean
  /** La parada nueva, ya con su hora. */
  stop: Stop
  /** (V104d) Todo cabe: nada se quita, nada pasa a otro día y ninguna reserva se pierde. */
  cabe: boolean
  /** (V104d) Algo pasaría a otro día, a «Lugares pendientes» o no llegaría a su reserva (con el pase, ordenándolo). */
  mueve: boolean
  inicio: number
  fin: number
  /** Cuánto se retrasa el primer sitio de después (minutos). */
  retraso: number
  /** A qué hora acabaría el día. */
  finDelDia: number | null
  /** «DESPUÉS SIGUES CON»: el primer sitio (o comida) de después, con su hora nueva. */
  siguiente: TarjetaDePropuesta | null
  /** Las líneas que se enseñan arriba (E1, E2 y E3). */
  textos: { franja: string; encabezado: string; intro: string }
}

/** «40 min», «3 h», «1 h 10 min». */
export const textoDeRetraso = (min: number): string => {
  const m = Math.max(0, Math.round(min))
  return m < 60 ? `${m} min` : m % 60 === 0 ? `${m / 60} h` : `${Math.floor(m / 60)} h ${m % 60} min`
}

/** (V104d) «Tu mañana» hasta las 12:00, «tu tarde» hasta las 20:00, «tu noche» después (a las 13:00 ya es la tarde). */
export const franjaDe = (min: number): string => (min < 12 * 60 ? 'tu mañana' : min < 20 * 60 ? 'tu tarde' : 'tu noche')

function queHace(s: Stop): string {
  const t = s.descanso?.tipo
  if (t === 'cafe') return segunGrupo('paráis a tomar un café', 'paras a tomar un café')
  if (t === 'alojamiento') return segunGrupo('descansáis en el alojamiento', 'descansas en el alojamiento')
  if (t) return `${segunGrupo('descansáis', 'descansas')} ${lugarCon('en', s.name)}`
  return `añadimos ${elSitio(nombre(s))}`
}

export function planearEnHueco(p: PeticionDeHueco): PlanDeHueco {
  const { route, day, ctx } = p
  const enHoy = p.ahoraMin != null
  const ahora = p.ahoraMin ?? 0
  const indice = Math.min(Math.max(p.indice, 0), day.stops.length)
  const sinHoras = isFreeDay(day) || Boolean(day.untimed)
  const pos: Posiciones = { ...posicionesDeComidas(day), ...(p.comidas ?? {}) }
  const comidas = comidasDe(day)

  // Qué queda delante y qué detrás de lo nuevo.
  const antes: Elemento[] = []
  const despues: Elemento[] = []
  let antesDe = p.antesDe ?? null
  if (!enHoy) {
    const vaDetras = (cual: NombreComida) => cual === antesDe || (antesDe === 'lunch' && cual === 'dinner' && pos.lunch === pos.dinner)
    for (let i = -1; i < day.stops.length; i++) {
      if (i >= 0 && !day.stops[i].saltada) (i < indice ? antes : despues).push({ k: 's', s: day.stops[i] })
      for (const { cual, m } of comidas) {
        if (pos[cual] !== i) continue
        const delante = i < indice - 1 || (i === indice - 1 && !vaDetras(cual))
        ;(delante ? antes : despues).push({ k: 'm', m, cual })
      }
    }
  } else {
    day.stops.forEach((s, i) => {
      if (s.saltada) return
      if (i < indice) antes.push({ k: 's', s })
      else if (!s.checkedInAt) despues.push({ k: 's', s })
    })
    for (const { cual, m } of comidas) {
      const t = minDe(m.time)
      if (t == null || t < ahora) continue
      if (p.inicioFijo != null && t < p.inicioFijo) {
        const j = antes.findIndex((e) => (horaDe(e) ?? -1) > t)
        antes.splice(j < 0 ? antes.length : j, 0, { k: 'm', m, cual })
        continue
      }
      const k = despues.findIndex((e) => (horaDe(e) ?? -1) > t)
      despues.splice(k < 0 ? despues.length : k, 0, { k: 'm', m, cual })
      if (pos[cual] === indice - 1 && !antesDe) antesDe = cual
    }
  }

  const previo = [...antes].reverse().find((e) => horaDe(e) != null) ?? null
  const finPrevio = previo ? (horaDe(previo) as number) + duraDe(previo) : null
  const puntoNuevo = hasRealCoordinates(p.stop.coordinates) ? p.stop.coordinates : null
  const andar = (a: Coordinates | null, b: Coordinates | null): number => (!a || !b ? 0 : mismoPunto(a, b) ? 0 : viajeMin({ coordinates: a }, { coordinates: b }, ctx.enCoche))
  const alLlegar = andar(previo ? puntoDe(previo) : null, puntoNuevo)
  const previoHecho = Boolean(previo && previo.k === 's' && previo.s.checkedInAt)
  const salgo = enHoy ? (previoHecho || finPrevio == null ? ahora : Math.max(ahora, finPrevio)) : finPrevio
  const primeraDespues = despues.map(horaDe).find((t) => t != null) ?? null
  const cuanto = salgo == null ? (primeraDespues ?? 10 * 60) : enHoy ? Math.ceil((salgo + alLlegar) / 5) * 5 : sube10(salgo + alLlegar)
  const inicio = p.inicioFijo != null ? Math.max(cuanto, p.inicioFijo) : cuanto
  const dura = p.stop.durationMinutes || 45
  const fin = inicio + dura

  const fechaIso = ctx.fechaDe?.(day) ?? null
  const fijas = ctx.fijasDe(day)
  const esFija = (e: Elemento): boolean => e.k === 's' && claseDe(e.s, fijas, ctx.datos) === 'fija'

  const recorrer = (desdeMin: number, desdePunto: Coordinates | null, quitados: Set<string>) => {
    let cur = desdeMin
    let prev = desdePunto
    const salida = new Map<Elemento, { inicio: number; llega: number }>()
    for (const e of despues) {
      if (e.k === 's' && quitados.has(e.s.id)) continue
      const t = horaDe(e)
      if (t == null) continue
      const punto = puntoDe(e)
      const llega = cur + andar(prev, punto)
      const empieza = esFija(e) ? t : Math.max(t, llega)
      salida.set(e, { inicio: empieza, llega })
      cur = Math.max(t, llega) + duraDe(e)
      prev = punto ?? prev
    }
    return salida
  }
  const base = recorrer(enHoy ? Math.max(ahora, previoHecho || finPrevio == null ? ahora : finPrevio) : (finPrevio ?? 0), previo ? puntoDe(previo) : null, new Set())
  const nuevaHora = (e: Elemento, con: { inicio: number }): number => {
    const t = horaDe(e) as number
    const delta = con.inicio - (base.get(e)?.inicio ?? t)
    return delta > 0 ? sube10(t + delta) : t
  }
  const pega = (quitados: Set<string>) => {
    const con = recorrer(fin, puntoNuevo ?? (previo ? puntoDe(previo) : null), quitados)
    for (const [e, v] of con) {
      const t = horaDe(e) as number
      const b = base.get(e)
      if (esFija(e)) {
        if (v.llega > t && !(b && b.llega > t)) return { e, con }
        continue
      }
      if (e.k !== 's') continue
      const nueva = nuevaHora(e, v)
      if (nueva === t) continue
      const dur = duraDe(e)
      const antesAcababa = (b?.inicio ?? t) + dur
      const h = ctx.horarioEn?.(e.s, fechaIso) ?? null
      if ((nueva + dur > FIN_MIN && antesAcababa <= FIN_MIN) || (h?.cierra != null && nueva + dur > h.cierra && antesAcababa <= h.cierra)) return { e, con }
    }
    return { e: null, con }
  }

  const quitados = new Set<string>()
  let tardeA: Stop | null = null
  if (!sinHoras && !p.soloAnadir) {
    for (let vuelta = 0; vuelta <= despues.length; vuelta++) {
      const { e } = pega(quitados)
      if (!e || e.k !== 's') break
      if (!esFija(e)) {
        quitados.add(e.s.id)
        continue
      }
      // Una reserva a la que no se llega: sale lo más prescindible de lo que hay delante de ella.
      const k = despues.indexOf(e)
      const candidato = despues
        .slice(0, k)
        .reverse()
        .flatMap((x) => (x.k === 's' && !quitados.has(x.s.id) && !esFija(x) ? [x.s] : []))
        .sort((a, b) => ([...ORDEN_DE_QUITAR, 'imprescindible'] as string[]).indexOf(claseDe(a, fijas, ctx.datos)) - ([...ORDEN_DE_QUITAR, 'imprescindible'] as string[]).indexOf(claseDe(b, fijas, ctx.datos)))[0]
      if (!candidato) {
        tardeA = e.s
        break
      }
      quitados.add(candidato.id)
    }
  }
  const con = sinHoras ? new Map<Elemento, { inicio: number; llega: number }>() : pega(quitados).con

  // Las operaciones.
  const cambios: { e: Elemento; antes: number; despues: number }[] = []
  for (const [e, v] of con) {
    if (esFija(e)) continue
    const t = horaDe(e) as number
    const nueva = Math.min(nuevaHora(e, v), 23 * 60 + 50)
    if (nueva > t) cambios.push({ e, antes: t, despues: nueva })
  }
  const textoHora = (original: string, min: number) => aHora(min, /^\d{2}:/.test(original))
  const corridas = cambios.map((c) => ({ id: c.e.k === 's' ? c.e.s.id : c.e.m.id, antes: c.e.k === 's' ? c.e.s.time : c.e.m.time, despues: textoHora(c.e.k === 's' ? c.e.s.time : c.e.m.time, c.despues), ...(c.e.k === 'm' ? { comida: true } : {}) }))
  const nuevo: Stop = { ...p.stop, time: sinHoras ? '' : aHora(inicio, true), nextLegPending: true, ...(p.stop.descanso ? { descanso: { ...p.stop.descanso, ...(corridas.length ? { corridas } : {}) } } : {}) }
  const guardaComidas = Boolean(p.comidas || day.mealAfter || comidas.length)
  const mealDespues = guardaComidas ? comidasTrasInsertar(pos as { lunch?: number; dinner?: number }, indice, { antesDe }) : day.mealAfter
  const meter: Op = { t: 'meter', dia: day.id, stop: nuevo, indice, mealAntes: day.mealAfter, mealDespues }
  const ops: Op[] = [meter]
  let trabajo = aplicarOpADia(day, meter, 'adelante')
  let dias: DayPlan[] = route.days

  const tarjetas: TarjetaDePropuesta[] = []
  const quitadas: Propuesta['quitadas'] = []
  const semana = semanaDelDia(route, day)
  const hoyCuadro = cuadradoDelDia(route, day)
  const tarjetaBase = (s: Stop) => ({ nombre: nombre(s), fotoUrl: s.photoUrl || s.fixedPhotoUrl || '', parada: s, ciudad: day.city, diaDeHoy: semana })
  for (const id of quitados) {
    const s = day.stops.find((x) => x.id === id) as Stop
    const i = trabajo.stops.findIndex((x) => x.id === id)
    const sacar: Op = { t: 'sacar', dia: day.id, stop: s, indice: i, ...conMeal(trabajo, i, false) }
    ops.push(sacar)
    trabajo = aplicarOpADia(trabajo, sacar, 'adelante')
    const clase = claseDe(s, fijas, ctx.datos)
    if (s.descanso) {
      quitadas.push({ id, nombre: nombre(s), clase, destino: 'sobra' })
      tarjetas.push({ ...tarjetaBase(s), cuando: 'Se quita de este día', ...hoyCuadro, destino: semana, quitar: true })
      continue
    }
    const mejor = mejorDiaPara({ route, day, stop: s, ctx, dias })
    if (mejor) {
      ops.push(...mejor.col.ops)
      for (const op of mejor.col.ops) dias = dias.map((d) => (d.id === op.dia ? aplicarOpADia(d, op, 'adelante') : d))
      quitadas.push({ id, nombre: nombre(s), clase, destino: 'otro', aDia: mejor.etiqueta })
      tarjetas.push({ ...tarjetaBase(s), cuando: `Pasa al ${mejor.etiqueta}`, ...cuadradoDelDia(route, mejor.dia), destino: mejor.etiqueta })
    } else {
      ops.push({ t: 'sobra_meter', dia: day.id, stop: { ...s, saltada: false, spareReason: 'No cabía tras un cambio del día.' } })
      quitadas.push({ id, nombre: nombre(s), clase, destino: 'sobra' })
      tarjetas.push({ ...tarjetaBase(s), ...(yaEsDeViaje(route) ? { cuando: 'A «Lugares pendientes»', aPendientes: true } : { cuando: 'Sale de tu ruta', quitar: true }) /* (V131e §3) antes del viaje no hay «Lugares pendientes» */, ...hoyCuadro, destino: semana })
    }
  }
  for (const c of cambios) {
    if (c.e.k === 's') {
      const s = c.e.s
      ops.push({ t: 'campo', dia: day.id, id: s.id, antes: { time: s.time, saltada: Boolean(s.saltada) }, despues: { time: textoHora(s.time, c.despues), saltada: Boolean(s.saltada) } })
    } else ops.push({ t: 'comida', dia: day.id, id: c.e.m.id, antes: c.e.m.time, despues: textoHora(c.e.m.time, c.despues) })
    // (V104d, P3) Un sitio que sigue el mismo día solo a otra hora NO lleva tarjeta (va en la línea de arriba).
  }

  const siguiente = despues.find((e) => !(e.k === 's' && (quitados.has(e.s.id) || e.s.passThrough)) && horaDe(e) != null) ?? null
  const horaSiguiente = siguiente ? (cambios.find((c) => c.e === siguiente)?.despues ?? (horaDe(siguiente) as number)) : null
  const conQue = siguiente ? (siguiente.k === 'm' ? (siguiente.cual === 'lunch' ? 'la comida' : 'la cena') : siguiente.s.descanso ? 'el descanso' : elSitio(nombre(siguiente.s))) : null
  const queda = sinHoras ? '' : `Así queda ${franjaDe(inicio)}: ${queHace(nuevo)} de ${aHora(inicio, false)} a ${aHora(fin, false)}${conQue && horaSiguiente != null ? ` y seguimos a las ${aHora(horaSiguiente, false)} con ${conQue}` : ''}.`
  // (V104d) Lo que se enseña: el primer sitio de después, a qué hora acaba el día y los textos de E1, E2 y E3.
  const horaNueva = (e: Elemento): number => cambios.find((c) => c.e === e)?.despues ?? (horaDe(e) as number)
  const retraso = siguiente ? Math.max(0, horaNueva(siguiente) - (horaDe(siguiente) as number)) : 0
  const finales = despues.filter((e) => !(e.k === 's' && quitados.has(e.s.id)) && horaDe(e) != null).map((e) => horaNueva(e) + duraDe(e))
  const finDelDia = sinHoras ? null : Math.max(fin, ...finales)
  const cuandoSigue = enHoy ? 'Hoy' : `El ${semana}`
  let siguienteTarjeta: TarjetaDePropuesta | null = null
  if (siguiente && horaSiguiente != null) {
    const cuando = `${cuandoSigue} a las ${aHora(horaSiguiente, false)}`
    if (siguiente.k === 's') siguienteTarjeta = { ...tarjetaBase(siguiente.s), cuando, ...hoyCuadro, destino: semana }
    else {
      const sitio = siguiente.m.chosenRestaurant ?? siguiente.m.recommendedRestaurant ?? null
      siguienteTarjeta = { nombre: sitio?.name ?? (siguiente.cual === 'lunch' ? 'La comida' : 'La cena'), fotoUrl: '', comida: siguiente.cual === 'lunch' ? 'comer' : 'cenar', cuando, ...hoyCuadro, destino: semana, diaDeHoy: semana }
    }
  }
  const horaFija = tardeA ? (ctx.horaFijaMin?.(tardeA) ?? minDe(tardeA.time)) : null
  const intro = tardeA && horaFija != null ? `${queda} Con este cambio no llegas a tu reserva de las ${aHora(horaFija, false)}.` : queda
  const reserva = despues.find((e) => esFija(e) && e.k === 's' && e.s !== tardeA)
  const horaReserva = reserva && reserva.k === 's' ? (ctx.horaFijaMin?.(reserva.s) ?? minDe(reserva.s.time)) : null
  // La franja verde: tu entrada, si queda detrás; si no, la de siempre (los sitios que no toca nada: `franjaDePropuesta`).
  const franja = horaReserva != null && horaReserva > fin ? `Tu entrada de las ${aHora(horaReserva, false)} no cambia` : undefined
  const cabe = sinHoras || (quitados.size === 0 && !tardeA && pega(quitados).e == null)
  const preguntar = !sinHoras && (!cabe || cambios.some((c) => c.despues - c.antes > 15))
  const lade = franjaDe(inicio)
  const sigue = retraso > 0 ? `Tu ${lade.replace(/^tu /, '')} sigue igual, solo ${textoDeRetraso(retraso)} más tarde.` : `Tu ${lade.replace(/^tu /, '')} sigue igual.`
  const textos = {
    franja: lade,
    encabezado: p.stop.descanso ? `${p.stop.descanso.tipo === 'cafe' ? 'Café' : p.stop.descanso.tipo === 'alojamiento' ? 'Descanso en tu alojamiento' : `Descanso ${lugarCon('en', p.stop.name)}`} de ${aHora(inicio, false)} a ${aHora(fin, false)}` : `${nombre(nuevo)} de ${aHora(inicio, false)} a ${aHora(fin, false)}`,
    intro: !cabe && !(quitados.size > 0) && finDelDia != null ? `Tu día acabará sobre las ${aHora((Math.ceil(finDelDia / 10) * 10) % (24 * 60), true)}.` : quitados.size > 0 ? `El resto de ${lade}, ${textoDeRetraso(retraso)} más tarde.` : sigue,
  }
  const propuesta: Propuesta = {
    id: `hueco-${nuevo.id}`,
    tipo: p.stop.descanso ? 'descanso' : 'anadir',
    intro,
    cambia: { titulo: nombre(nuevo), detalle: '' },
    mantiene: { titulo: 'tus reservas', detalle: '' },
    ops,
    quitadas,
    corridas: cambios.length,
    intactas: despues.flatMap((e) => (esFija(e) && e.k === 's' ? [e.s.id] : [])),
    boton: p.stop.descanso ? `Descansar de ${aHora(inicio, false)} a ${aHora(fin, false)}` : 'Añadirlo a mi día',
    ...(franja ? { franja } : {}),
    tarjetasDia: tarjetas,
  }
  return { propuesta, preguntar, stop: nuevo, cabe, mueve: quitados.size > 0 || Boolean(tardeA), inicio, fin, retraso, finDelDia, siguiente: siguienteTarjeta, textos }
}

/** Quitar un descanso: sale del día y lo que se corrió por él vuelve a su hora (si nadie lo ha tocado después). */
export function opsDeQuitarDescanso(day: DayPlan, stopId: string, comidas?: Posiciones): Op[] {
  const i = day.stops.findIndex((s) => s.id === stopId)
  if (i < 0) return []
  const stop = day.stops[i]
  const guardadas = { ...(day.mealAfter ?? {}), ...Object.fromEntries(Object.entries(comidas ?? {}).filter(([, v]) => typeof v === 'number')) } as { lunch?: number; dinner?: number }
  const conPos: DayPlan = Object.keys(guardadas).length ? { ...day, mealAfter: guardadas } : day
  const ops: Op[] = [{ t: 'sacar', dia: day.id, stop, indice: i, ...conMeal(conPos, i, false), mealAntes: day.mealAfter }]
  for (const c of stop.descanso?.corridas ?? []) {
    if (c.comida) {
      if (day.meals.some((m) => m.id === c.id && m.time === c.despues)) ops.push({ t: 'comida', dia: day.id, id: c.id, antes: c.despues, despues: c.antes })
    } else {
      const s = day.stops.find((x) => x.id === c.id)
      if (s && s.time === c.despues) ops.push({ t: 'campo', dia: day.id, id: s.id, antes: { time: s.time, saltada: Boolean(s.saltada) }, despues: { time: c.antes, saltada: Boolean(s.saltada) } })
    }
  }
  return ops
}

/* ------------------------------------------------------------------ */
/* En HOY                                                               */
/* ------------------------------------------------------------------ */

/** Dónde entra lo que se pone AHORA desde HOY: antes de la parada de la tarjeta; si el viajero ya está en ella, justo después. Sin nada por hacer, al final. */
export function huecoDeAhora(day: DayPlan, llegadoA: string | null): number {
  const i = day.stops.findIndex((s) => !s.isBreak && !s.isZoneWalk && !s.passThrough && !s.isFreeTime && !s.saltada && !s.checkedInAt)
  if (i < 0) return day.stops.length
  return day.stops[i].id === llegadoA ? i + 1 : i
}

const horaDelCheck = (iso: string | null | undefined): number | null => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d.getHours() * 60 + d.getMinutes()
}

export interface DescansoDeHoy {
  /** El descanso que es «lo de ahora» (con la parada de antes terminada y su rato sin pasar). */
  ahora: Stop | null
  /** El descanso que viene justo detrás de la parada de la tarjeta («Después: …»). */
  luego: Stop | null
  /** (V94a) Hay un descanso recién acabado antes de la parada de la tarjeta: «¿Seguimos? Ahora toca…». */
  acabado: boolean
}

/** Qué descanso toca en HOY. `siguiente`: la parada numerada por hacer (la de la tarjeta). Pasado su rato, sigue solo. */
export function descansoDeHoy(day: DayPlan, siguiente: Stop | null, ahoraMin: number): DescansoDeHoy {
  const stops = day.stops
  const iSig = siguiente ? stops.findIndex((s) => s.id === siguiente.id) : stops.length
  const numerada = (s: Stop) => !s.isBreak && !s.isZoneWalk && !s.passThrough && !s.isFreeTime
  let ahora: Stop | null = null
  let terminado = false
  for (let i = 0; i < iSig; i++) {
    const s = stops[i]
    if (!s.descanso || s.saltada) continue
    // Solo cuenta si detrás de él no hay nada ya terminado (si lo hay, ese descanso quedó atrás).
    if (stops.slice(i + 1, iSig).some((x) => numerada(x) && x.checkedInAt)) continue
    const previo = [...stops.slice(0, i)].reverse().find((x) => numerada(x) && !x.saltada)
    const planeado = minDe(s.time)
    const acabado = horaDelCheck(previo?.checkedInAt)
    // Su rato empieza al acabar la parada de antes; si se puso DESPUÉS de acabarla (desde HOY), cuando se puso.
    const puestoDespues = Boolean(s.descanso.puesto && previo?.checkedInAt && s.descanso.puesto > previo.checkedInAt)
    const desde = acabado == null ? (planeado ?? ahoraMin) : puestoDespues ? Math.max(acabado, horaDelCheck(s.descanso.puesto) ?? 0) : acabado
    if (!s.checkedInAt && ahoraMin < desde + s.durationMinutes) ahora = s
    else terminado = Boolean(siguiente)
  }
  let luego: Stop | null = null
  if (siguiente) {
    for (let i = iSig + 1; i < stops.length; i++) {
      const s = stops[i]
      if (numerada(s) && !s.saltada) break
      if (s.descanso && !s.saltada && !s.checkedInAt) {
        luego = s
        break
      }
    }
  }
  return { ahora, luego, acabado: terminado && !ahora }
}
