/**
 * (V110a, Eric, 20-dic) LOS LOGROS DE VIAJERO SE ENSEÑAN AL FINAL DEL VIAJE.
 *
 * Durante el viaje solo sale lo del destino (emblema, maravilla, gemas, colecciones, Dorados, medalla y Patrimonio). Los logros de viajero (país nuevo, destino nuevo, nuevo continente y los «de viajero»:
 * «Primera parada», capitales, km de «La vuelta al mundo», Viajes, Escapada…) se GANAN igual (el servidor los da y la EXP cuenta), pero aquí se APARTAN antes de llegar a la fila de sorpresas y se guardan en
 * el móvil, por viaje (`jutrip:logros-viajero:<viaje>`). Al cerrar el viaje, DESPUÉS del resumen del viaje, sale su propia pantalla «Tus logros de viajero» (`LogrosDeViajero.tsx`), una sola vez.
 * Si la persona no llega a abrir el resumen, la pantalla sale la próxima vez que abra la app con el viaje ya acabado (`pendienteAlAbrir`). No se pierde ninguno y siguen en «Mis logros».
 *
 * Se quedan en el momento (no se apartan): la maravilla y Patrimonio (son de un sitio). (V113k) Los cuatro exclusivos (Viajero fundador, Edición Cero, Primeras huellas, la edición del año) ya NO salen en la parada: se apartan aquí mismo
 * y salen todos seguidos al final del día (`lib/exclusivosDelViaje.ts`).
 * Un solo sitio donde se decide (`esDeViajero`) y un solo sitio por donde pasan todas las respuestas de logros del servidor (`llamar`, en `lib/logros.ts`).
 * Consultas a Supabase: ninguna (todo vive en el móvil).
 */
import type { ExpDeRespuesta, Momento } from './logros'
import { apartarExclusivos } from './exclusivosDelViaje'

const EXCLUSIVOS = new Set(['fundador', 'probador', 'pionero', 'edicion_anio'])
const PREFIJO = 'jutrip:logros-viajero:'
const enMemoria = new Map<string, Momento[]>()

/** ¿Es un logro de viajero de los que se enseñan al final del viaje? País, destino y continente nuevos, y los «de viajero» que no son exclusivos. */
export function esDeViajero(m: Pick<Momento, 'tipo'> & { logro?: unknown }): boolean {
  if (m.tipo === 'pais' || m.tipo === 'destino_nuevo' || m.tipo === 'continente') return true
  return m.tipo === 'viajero' && !EXCLUSIVOS.has(String(m.logro ?? ''))
}

const clave = (viaje: string) => `${PREFIJO}${viaje}`

function leer(viaje: string): Momento[] {
  try {
    const t = window.localStorage.getItem(clave(viaje))
    if (!t) return enMemoria.get(viaje) ?? []
    const v = JSON.parse(t)
    return Array.isArray(v) ? (v as Momento[]) : []
  } catch {
    return enMemoria.get(viaje) ?? []
  }
}
function escribir(viaje: string, lista: Momento[]): void {
  enMemoria.set(viaje, lista)
  try {
    if (lista.length === 0) window.localStorage.removeItem(clave(viaje))
    else window.localStorage.setItem(clave(viaje), JSON.stringify(lista))
  } catch {
    /* sin almacenamiento: queda en memoria mientras la página siga abierta */
  }
}

/** Lo apartado de este viaje (sin quitarlo). */
export const pendientesDe = (viaje: string | null | undefined): Momento[] => (viaje ? leer(viaje) : [])
export const hayPendientes = (viaje: string | null | undefined): boolean => pendientesDe(viaje).length > 0

/** Lo apartado, quitado del móvil (se llama al enseñar la pantalla: sale UNA vez). */
export function consumirPendientes(viaje: string): Momento[] {
  const lista = leer(viaje)
  escribir(viaje, [])
  return lista
}

/** Los viajes con algo apartado (para buscar, al abrir la app, uno que ya haya acabado). */
export function viajesConPendientes(): string[] {
  const ids = new Set<string>([...enMemoria.entries()].filter(([, l]) => l.length > 0).map(([id]) => id))
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i)
      if (k?.startsWith(PREFIJO)) ids.add(k.slice(PREFIJO.length))
    }
  } catch {
    /* sin almacenamiento */
  }
  return [...ids].filter((id) => leer(id).length > 0)
}

/** Aparta lo de viajero de una respuesta del servidor: guarda esos momentos para el final del viaje y devuelve la respuesta solo con lo del destino (y la EXP sin lo apartado). */
export function apartarLogrosDeViajero<T extends { nuevos?: Momento[]; exp?: ExpDeRespuesta | null }>(r0: T, viaje: string | null | undefined): T {
  // (V113k) Primero los exclusivos: se guardan aparte (salen al final del día) y la EXP que traían no se enseña ahora.
  let r = r0
  if (Array.isArray(r0?.nuevos) && r0.nuevos.length > 0 && viaje) {
    const { resto, exp: expExclusivos } = apartarExclusivos(r0.nuevos, viaje)
    if (resto.length !== r0.nuevos.length) {
      const e = r0.exp
      const expNueva = e && e.ganada > 0 ? (e.ganada - expExclusivos > 0 ? { ...e, ganada: e.ganada - expExclusivos, ...(resto.length === 0 ? { sube_de_nivel: false } : {}) } : null) : e
      r = { ...r0, nuevos: resto, exp: expNueva }
    }
  }
  const nuevos = r?.nuevos
  if (!Array.isArray(nuevos) || nuevos.length === 0 || !viaje) return r
  const apartados = nuevos.filter((m) => m && typeof m === 'object' && esDeViajero(m))
  if (apartados.length === 0) return r
  const ya = leer(viaje)
  const claves = new Set(ya.map((m) => String(m.clave ?? '')).filter(Boolean))
  escribir(viaje, [...ya, ...apartados.filter((m) => !m.clave || !claves.has(String(m.clave)))])
  const restan = nuevos.filter((m) => !apartados.includes(m))
  // La EXP de lo apartado no se enseña ahora (sale en «Tus logros de viajero»); la del resto, sí.
  const exp = r.exp
  const deLoApartado = apartados.reduce((s, m) => s + (typeof m.exp === 'number' ? m.exp : 0), 0)
  const expNueva = exp && exp.ganada > 0 ? (exp.ganada - deLoApartado > 0 ? { ...exp, ganada: exp.ganada - deLoApartado, ...(restan.length === 0 ? { sube_de_nivel: false } : {}) } : null) : exp
  return { ...r, nuevos: restan, exp: expNueva }
}
