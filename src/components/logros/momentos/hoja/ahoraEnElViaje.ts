/**
 * (V86f, Design `Hoja Logros Destino` H1, H1b y H2) EL BLOQUE «AHORA · DÍA 3 DE 6» DE LA HOJA «TUS LOGROS EN…» DURANTE EL VIAJE. Funciones puras (sin React, sin red) para poder probarlas:
 *   · `etiquetaAhora`: «AHORA · DÍA 3 DE 6».
 *   · `textoDeHoy`: «Hoy llevas 3 gemas» (singular y plural bien); sin gemas pero con un emblema, «Hoy has encontrado 1 emblema».
 *   · `siguienteConGema`: la siguiente parada de HOY que da gema (un sitio de una colección que aún no se ha ganado), con el tiempo que ya calcula HOY (`trayectoHasta`, la misma función de la tarjeta de la parada).
 *   · `lineaSiguiente`: «Siguiente: Cueva de los Verdes · a 12 min». Si hoy no quedan sitios con gema, no hay línea.
 * Todo vale para todos los destinos: los nombres salen de los datos del destino (`estado.colecciones[].sitios[].nombre`), nunca de un sitio escrito aquí.
 */
import type { DayPlan, Route, Stop } from '../../../../lib/types'
import { displayStopName } from '../../../../lib/format'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { trayectoHasta } from '../../../../lib/hoyParada'
import { esDestinoDeCoche } from '../../../../lib/experienceCategoryBank'
import type { EstadoLogros } from '../api'

const partes = (f: string) => ({ a: Number(f.slice(0, 4)), m: Number(f.slice(5, 7)), d: Number(f.slice(8, 10)) })
const diasEntre = (a: string, b: string) => {
  const p = partes(a)
  const q = partes(b)
  return Math.round((Date.UTC(q.a, q.m - 1, q.d) - Date.UTC(p.a, p.m - 1, p.d)) / 86400000)
}

/** «AHORA · DÍA 3 DE 6» (los días son los de las fechas del viaje). */
export function etiquetaAhora(viaje: { inicio?: string; fin?: string; hoy?: string } | null | undefined): string {
  if (!viaje?.inicio || !viaje.fin || !viaje.hoy) return 'AHORA'
  const total = diasEntre(viaje.inicio, viaje.fin) + 1
  const n = diasEntre(viaje.inicio, viaje.hoy) + 1
  return total > 0 && n > 0 ? `AHORA · DÍA ${n} DE ${total}` : 'AHORA'
}

/** «Hoy llevas 1 gema» / «Hoy llevas 3 gemas»; solo con emblemas, «Hoy has encontrado 1 emblema» / «… 2 emblemas». null si hoy no se ha ganado nada. */
export function textoDeHoy(deHoy: EstadoLogros['de_hoy'] | undefined): string | null {
  if (!deHoy) return null
  if (deHoy.gemas > 0) return `Hoy llevas ${deHoy.gemas} ${deHoy.gemas === 1 ? 'gema' : 'gemas'}`
  if (deHoy.emblemas > 0) return `Hoy has encontrado ${deHoy.emblemas} ${deHoy.emblemas === 1 ? 'emblema' : 'emblemas'}`
  return null
}

const sinTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s*\((noche|por fuera)\)\s*$/i, '').trim()

export interface SiguienteConGema {
  nombre: string
  /** Minutos de camino hasta ese sitio (los de HOY); null si no se pueden contar. */
  min: number | null
}

/**
 * La siguiente parada de HOY que da gema. Recorre las paradas del día que aún no están vistas ni saltadas, en el orden de HOY, y se queda con la primera cuyo nombre es el de un sitio de una colección del destino
 * que el viajero aún NO ha ganado. Los minutos son los que cuenta HOY (`trayectoHasta`: el motor o la distancia) desde la parada de antes; si la parada con gema no es la siguiente de HOY, se suman los tramos
 * de las que quedan por el camino. Sin GPS (la hoja se abre desde cualquier pestaña): es el tiempo del plan, nunca una cifra inventada.
 */
export function siguienteConGema({ route, day, estado }: { route: Route; day: DayPlan; estado: EstadoLogros | null }): SiguienteConGema | null {
  if (!estado) return null
  const sinGanar = new Set<string>()
  for (const c of estado.colecciones) for (const s of c.sitios) if (!s.visto && s.nombre) sinGanar.add(sinTildes(s.nombre))
  if (sinGanar.size === 0) return null
  const paradas = numberedStopsOf(day)
  const enCoche = esDestinoDeCoche(route.destination)
  let acumulado = 0
  let contable = true
  let anterior: Stop | null = null
  for (const s of paradas) {
    if (s.saltada) continue
    if (s.checkedInAt) {
      if (!s.isBreak) anterior = s
      continue
    }
    const t = trayectoHasta({ siguiente: s, ubicacion: null, anterior, enCoche, casa: null, ida: null })
    if (t) acumulado += t.totalMin
    else contable = false
    if (sinGanar.has(sinTildes(s.name))) return { nombre: displayStopName(s.name), min: contable ? acumulado : null }
    if (!s.isBreak) anterior = s
  }
  return null
}

/** «Siguiente: Cueva de los Verdes · a 12 min» (sin minutos: «Siguiente: Cueva de los Verdes»). */
export function lineaSiguiente(s: SiguienteConGema | null): string | null {
  if (!s) return null
  return `Siguiente: ${s.nombre}${s.min != null && s.min > 0 ? ` · a ${s.min} min` : ''}`
}
