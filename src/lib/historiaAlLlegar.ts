/**
 * (V94b §2; guía §3.7) LA HISTORIA AL LLEGAR: en qué sitios se ofrece (los imprescindibles del destino, y los conjuntos que van juntos —el Vaticano— con UN solo mensaje) y lo que ya se ha ofrecido o escuchado.
 * Se guarda en el móvil, por viaje (sin Supabase, sin migración).
 */
export interface CompaneroDeHistorias {
  imprescindibles: string[]
  /** Conjuntos con un solo mensaje, de los datos del destino (`historias_juntas`). */
  historiasJuntas?: { id: string; nombres: string[] }[]
}

export const nombreDeHistoria = (nombre: string): string => nombre.replace(/\s*\([^)]*\)/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

export interface HistoriaDelSitio {
  /** `sitio:<nombre>` o `junto:<id>`. */
  clave: string
  /** El conjunto («vaticano») o null. */
  junto: string | null
  /** Los nombres que cuentan para esta clave. */
  nombres: string[]
}

export function historiaDelSitio(nombre: string, companero: CompaneroDeHistorias | null): HistoriaDelSitio | null {
  if (!companero) return null
  const n = nombreDeHistoria(nombre)
  const junto = (companero.historiasJuntas ?? []).find((j) => j.nombres.some((x) => nombreDeHistoria(x) === n))
  if (junto) return { clave: `junto:${junto.id}`, junto: junto.id, nombres: junto.nombres.map(nombreDeHistoria) }
  if (companero.imprescindibles.some((x) => nombreDeHistoria(x) === n)) return { clave: `sitio:${n}`, junto: null, nombres: [n] }
  return null
}

const CLAVE = (viaje: string) => `trazo:historia-llegada:${viaje}`
const CLAVE_OIDAS = (viaje: string) => `trazo:historia-oida:${viaje}`
export const EVENTO_HISTORIA = 'trazo:historia-cambia'

type Marca = { fecha: string; parada: string; fin?: boolean }
const leer = <T,>(k: string, vacio: T): T => {
  try {
    return (JSON.parse(window.localStorage.getItem(k) ?? 'null') as T) ?? vacio
  } catch {
    return vacio
  }
}
const guardar = (k: string, v: unknown): void => {
  try {
    window.localStorage.setItem(k, JSON.stringify(v))
  } catch {
    /* sin almacenamiento: podría volver a salir */
  }
}
const avisar = () => {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_HISTORIA))
}

export const historiaOida = (viaje: string, h: HistoriaDelSitio): boolean => leer<string[]>(CLAVE_OIDAS(viaje), []).some((n) => h.nombres.includes(n))

/** Una vez por sitio (o conjunto) en el viaje: sale si nunca ha salido o si sigue siendo la misma llegada (mismo día y misma parada) y no se ha cerrado; nunca si ya se ha escuchado. */
export function puedeOfrecerse(viaje: string, h: HistoriaDelSitio, fecha: string, parada: string): boolean {
  if (historiaOida(viaje, h)) return false
  const m = leer<Record<string, Marca>>(CLAVE(viaje), {})[h.clave]
  return !m || (!m.fin && m.fecha === fecha && m.parada === parada)
}

export function apuntarOfrecida(viaje: string, h: HistoriaDelSitio, fecha: string, parada: string): void {
  const todo = leer<Record<string, Marca>>(CLAVE(viaje), {})
  if (!todo[h.clave]) guardar(CLAVE(viaje), { ...todo, [h.clave]: { fecha, parada } })
}

/** La cruz: se va sin escuchar y no vuelve. */
export function cerrarOfrecida(viaje: string, h: HistoriaDelSitio, fecha: string, parada: string): void {
  guardar(CLAVE(viaje), { ...leer<Record<string, Marca>>(CLAVE(viaje), {}), [h.clave]: { fecha, parada, fin: true } })
  avisar()
}

/** Ha empezado una historia, por donde sea: se apunta como escuchada (el mensaje de ese sitio ya no sale). */
export function apuntarOida(viaje: string, nombre: string): void {
  const n = nombreDeHistoria(nombre)
  const ya = leer<string[]>(CLAVE_OIDAS(viaje), [])
  if (!ya.includes(n)) guardar(CLAVE_OIDAS(viaje), [...ya, n])
  avisar()
}
