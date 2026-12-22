/**
 * (V113k, Eric, 22-dic) LOS EXCLUSIVOS SALEN TODOS SEGUIDOS, NO EN LA PARADA.
 *
 * Los cuatro exclusivos (Viajero fundador, Edición Cero, Primeras huellas y la edición del año) se GANAN igual (el servidor los da y la EXP cuenta), pero ya no salen en la parada: aquí se APARTAN, antes de llegar a la
 * fila de sorpresas, y se guardan en el móvil por viaje (`jutrip:exclusivos:<viaje>`). Salen todos seguidos, justo antes del resumen del día, el primer día en que la persona usa HOY CON PASE
 * («usar» = tocar [Visto] / [He terminado] en una parada, aunque no dé recompensa, o subir una foto de la galería válida: del sitio y de la fecha). Reglas (`docs/dias/DECISIONES_V113k.md`):
 *   · SIN pase no hay exclusivos (tampoco el día de prueba): se quedan guardados, marcados `_sinPase`.
 *   · Comprar el pase NO basta: si ya se usó HOY en ese viaje (su día de prueba) salen a los 4 s de volver a la app tras comprar; si no (o se compra antes del viaje), esperan al final del primer día en que se use HOY.
 *   · Si ese día no se ganó nada (no hay resumen): salen solos a la hora en que saldría el resumen, o la próxima vez que se abra la app.
 *   · Después del viaje (los 30 días de reclamar): salen justo después de ver lo reclamado. Si no se usó HOY en todo el viaje: al cerrarlo, antes del resumen del viaje.
 * Un solo sitio donde se decide (`esExclusivo`) y un solo sitio por donde pasan todas las respuestas de logros del servidor (`llamar`, en `lib/logros.ts`, vía `apartarLogrosDeViajero`).
 * Consultas a Supabase: ninguna (todo vive en el móvil).
 */
import type { Momento } from './logros'
import { pagoActivo } from './pago'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { KM_FUERA_DEL_DESTINO } from './ubicacionHoy'
import type { Coordinates, Route } from './types'

const IDS = new Set(['fundador', 'probador', 'pionero', 'edicion_anio'])
const PREFIJO = 'jutrip:exclusivos:'

/** Un exclusivo apartado: el momento tal cual lo mandó el servidor y si se ganó cuando aún no había pase. */
export type ExclusivoApartado = Momento & { _sinPase?: boolean }
interface Guardado {
  momentos: ExclusivoApartado[]
  /** Se usó HOY (un Visto o una foto de la galería válida) con pase / sin pase (el día de prueba). */
  usoConPase: boolean
  usoSinPase: boolean
}
const vacio = (): Guardado => ({ momentos: [], usoConPase: false, usoSinPase: false })
const enMemoria = new Map<string, Guardado>()

/** ¿Es uno de los cuatro exclusivos? (Viajero fundador, Edición Cero, Primeras huellas, la edición del año.) */
export const esExclusivo = (m: { tipo?: unknown; logro?: unknown }): boolean => m.tipo === 'viajero' && IDS.has(String(m.logro ?? ''))

const clave = (viaje: string) => `${PREFIJO}${viaje}`

function leer(viaje: string): Guardado {
  try {
    const t = window.localStorage.getItem(clave(viaje))
    if (!t) return enMemoria.get(viaje) ?? vacio()
    const v = JSON.parse(t) as Partial<Guardado>
    return { momentos: Array.isArray(v.momentos) ? v.momentos : [], usoConPase: Boolean(v.usoConPase), usoSinPase: Boolean(v.usoSinPase) }
  } catch {
    return enMemoria.get(viaje) ?? vacio()
  }
}
function escribir(viaje: string, g: Guardado): void {
  enMemoria.set(viaje, g)
  try {
    if (g.momentos.length === 0 && !g.usoConPase && !g.usoSinPase) window.localStorage.removeItem(clave(viaje))
    else window.localStorage.setItem(clave(viaje), JSON.stringify(g))
  } catch {
    /* sin almacenamiento: queda en memoria mientras la página siga abierta */
  }
}

/** Aparta los exclusivos de una lista de momentos del servidor: los guarda para el final del día y devuelve (`resto`) lo demás. `exp`: la EXP de lo apartado, para quitarla de la que se enseña ahora. */
export function apartarExclusivos(nuevos: Momento[], viaje: string | null | undefined): { resto: Momento[]; exp: number } {
  if (!viaje) return { resto: nuevos, exp: 0 }
  const apartados = nuevos.filter((m) => m && typeof m === 'object' && esExclusivo(m))
  if (apartados.length === 0) return { resto: nuevos, exp: 0 }
  const g = leer(viaje)
  const claves = new Set(g.momentos.map((m) => String(m.clave ?? '')).filter(Boolean))
  const sinPase = !pagoActivo()
  escribir(viaje, { ...g, momentos: [...g.momentos, ...apartados.filter((m) => !m.clave || !claves.has(String(m.clave))).map((m) => ({ ...m, _sinPase: sinPase }))] })
  return { resto: nuevos.filter((m) => !apartados.includes(m)), exp: apartados.reduce((s, m) => s + (typeof m.exp === 'number' ? m.exp : 0), 0) }
}

/** Apunta que en este viaje se ha USADO HOY (un [Visto] o una foto de la galería válida), con pase o sin él. Lo llama `mandarHecho`. */
export function marcarUsoDeHoyEnElViaje(viaje: string | null | undefined): void {
  if (!viaje) return
  const g = leer(viaje)
  const conPase = pagoActivo()
  if ((conPase && g.usoConPase) || (!conPase && g.usoSinPase)) return
  escribir(viaje, conPase ? { ...g, usoConPase: true } : { ...g, usoSinPase: true })
}

export const usoDeHoyEn = (viaje: string | null | undefined): { conPase: boolean; sinPase: boolean } => {
  const g = viaje ? leer(viaje) : vacio()
  return { conPase: g.usoConPase, sinPase: g.usoSinPase }
}
/** Lo apartado de este viaje (sin quitarlo). */
export const exclusivosApartadosDe = (viaje: string | null | undefined): ExclusivoApartado[] => (viaje ? leer(viaje).momentos : [])
export const hayExclusivosApartados = (viaje: string | null | undefined): boolean => exclusivosApartadosDe(viaje).length > 0

/** Los viajes con algún exclusivo apartado (para buscar, al abrir la app, uno que ya haya acabado). */
export function viajesConExclusivos(): string[] {
  const ids = new Set<string>([...enMemoria.entries()].filter(([, g]) => g.momentos.length > 0).map(([id]) => id))
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k?.startsWith(PREFIJO)) ids.add(k.slice(PREFIJO.length))
    }
  } catch {
    /* sin almacenamiento */
  }
  return [...ids].filter((id) => leer(id).momentos.length > 0)
}

/** Los motivos por los que se piden los exclusivos (cada uno con su regla). */
export type MotivoDeExclusivos = 'fin_del_dia' | 'compra' | 'reclamo' | 'cierre'

/** ¿Puede salir ahora este viaje por ese motivo? Pura sobre lo guardado y sobre si hay pase. `conPase`: el pase de verdad (no el día de prueba). */
export function puedenSalir(viaje: string | null | undefined, motivo: MotivoDeExclusivos, conPase: boolean): boolean {
  if (!viaje || !conPase) return false // sin pase no hay exclusivos (tampoco el día de prueba)
  const g = leer(viaje)
  if (g.momentos.length === 0) return false
  // Al comprar: solo lo que se ganó SIN pase, y solo si ya se usó HOY en este viaje (comprar no demuestra que se esté en el destino).
  if (motivo === 'compra') return g.momentos.some((m) => m._sinPase) && (g.usoSinPase || g.usoConPase)
  // Al final del día: la persona ha usado HOY con pase (el primer día en que lo hace).
  if (motivo === 'fin_del_dia') return g.usoConPase
  // Tras reclamar con fotos (después del viaje) y al cerrar el viaje (sin haber usado HOY): sin más condición que el pase.
  return true
}

/** Quita lo apartado de este viaje y lo devuelve (se llama al enseñarlo: sale UNA vez). Con `soloSinPase` (al comprar), solo lo que se ganó sin pase. */
export function tomarExclusivos(viaje: string, soloSinPase = false): ExclusivoApartado[] {
  const g = leer(viaje)
  const salen = soloSinPase ? g.momentos.filter((m) => m._sinPase) : g.momentos
  escribir(viaje, { ...g, momentos: g.momentos.filter((m) => !salen.includes(m)) })
  return salen.map(({ _sinPase: _s, ...m }) => m as Momento)
}

/** Borra todo lo de un viaje (al eliminar el viaje). */
export function olvidarExclusivosDe(viaje: string): void {
  enMemoria.delete(viaje)
  try {
    window.localStorage.removeItem(clave(viaje))
  } catch {
    /* sin almacenamiento */
  }
}

/**
 * (V113r, Eric, 22-dic) «USAR HOY» PARA LOS EXCLUSIVOS DEMUESTRA QUE LA PERSONA ESTÁ EN EL DESTINO. Cuenta SOLO si hay una ubicación REAL (no simulada) DENTRO del destino del viaje y en sus fechas, venga de un [Visto] o
 * [He terminado] con ubicación, de una foto de la cámara de la app (que ya manda su ubicación) o de una foto de la galería (su lugar y su fecha). Un [Visto] sin ubicación, o con la ubicación en casa, no cuenta.
 * «Dentro del destino» = a menos de ${KM_FUERA_DEL_DESTINO} km de alguna parada del viaje (la misma medida de HOY para «Estás lejos», `zonaDeUbicacion`); sin paradas con coordenadas, a menos de ese tope del punto del destino.
 * «En sus fechas» = el día del hecho cae entre el primer y el último día del viaje (hora del móvil); un viaje sin fechas no pone límite.
 * Todo en el móvil: ninguna consulta nueva.
 */
export function dentroDelDestino(u: { lat: number; lng: number } | null | undefined, route: Pick<Route, 'days' | 'destinationCoordinates'> | null | undefined): boolean {
  if (!u || !Number.isFinite(u.lat) || !Number.isFinite(u.lng) || !route) return false
  const punto: Coordinates = { lat: u.lat, lng: u.lng }
  const paradas = route.days.flatMap((d) => d.stops).map((s) => s.coordinates).filter((c) => hasRealCoordinates(c))
  const referencias = paradas.length > 0 ? paradas : route.destinationCoordinates && hasRealCoordinates(route.destinationCoordinates) ? [route.destinationCoordinates] : []
  return referencias.some((c) => haversineMeters(punto, c as Coordinates) <= KM_FUERA_DEL_DESTINO * 1000)
}

/** ¿Cae el instante (ISO) en los días del viaje? Sin fechas en el viaje o sin hora en el hecho, no se puede decir que no. */
export function enLasFechasDelViaje(instante: string | null | undefined, route: Pick<Route, 'answers'> | null | undefined): boolean {
  const rango = route?.answers?.dateRange
  if (!rango?.start || !rango?.end) return true
  if (!instante) return true
  const t = new Date(instante)
  if (Number.isNaN(t.getTime())) return true
  const dia = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
  return dia >= rango.start && dia <= rango.end
}

/** ¿Este hecho demuestra que la persona está en el destino (para los exclusivos)? Pura. */
export function usoValidoParaExclusivos(hecho: { ubicacion?: { lat: number; lng: number } | null; simulada?: boolean; instante?: string | null }, route: Pick<Route, 'days' | 'destinationCoordinates' | 'answers'> | null | undefined): boolean {
  if (!hecho.ubicacion || hecho.simulada === true) return false
  return dentroDelDestino(hecho.ubicacion, route) && enLasFechasDelViaje(hecho.instante, route)
}

/** ¿Hay exclusivos guardados sin demostrar todavía que se está en el destino? Con ellos, un [Visto] o una foto SIN ubicación pide «Activa tu ubicación para ganar tus recompensas». */
export function hayExclusivosPorGanar(viaje: string | null | undefined): boolean {
  if (!viaje) return false
  const g = leer(viaje)
  return g.momentos.length > 0 && !g.usoConPase && !g.usoSinPase
}
