/**
 * (V130b) NIÑOS: quién lo es y de qué color va su círculo. Puro (sin React ni red).
 * El color de una cara sale de la PERSONA (niño, niña o adulto), nunca de su posición en la lista.
 */
interface Alguien {
  id?: string
  nombre?: string | null
  edad?: number
  genero?: 'm' | 'f'
  esAdmin?: boolean
}

/** «niña (5 años)», «Niño», «NIÑO 2»: el nombre que pone la app (o que empieza igual). */
const NOMBRE_DE_NINO = /^niñ([oa])(\s|\(|$)/i

/** `'f'` si su nombre dice «Niña», `'m'` si dice «Niño»; si no dice nada, sin definir. */
export const generoDeNombre = (nombre: string | null | undefined): 'm' | 'f' | undefined => {
  const m = NOMBRE_DE_NINO.exec((nombre ?? '').trim())
  return m ? (m[1].toLowerCase() === 'a' ? 'f' : 'm') : undefined
}

/** 17 años o menos; sin edad guardada (viajes de antes), si se llama «Niño» o «Niña». */
export const esDeNino = (p: Alguien): boolean => (p.edad != null ? p.edad <= 17 : NOMBRE_DE_NINO.test((p.nombre ?? '').trim()))

export interface Tono {
  fondo: string
  texto: string
}
/** (V130f) Todos los niños, el mismo verde pastel: la app no pregunta si es niño o niña. */
export const VERDE_DE_NINO: Tono = { fondo: '#BFE3C6', texto: '#1C2230' }
/** Ninguno es verde: ese color es solo de los niños. */
const ADULTOS: Tono[] = [
  { fondo: '#1C2230', texto: '#F3D59A' },
  { fondo: '#F3D59A', texto: '#1C2230' },
  { fondo: '#DCD3EA', texto: '#1C2230' },
]

/** El color de un niño; `null` en un adulto. */
export const tonoDeNino = (p: Alguien): Tono | null => (esDeNino(p) ? VERDE_DE_NINO : null)

/** El color del círculo: niños, verde; quien administra, azul noche; los demás adultos, uno fijo sacado de su id (no cambia al quitar a otra persona). */
export function tonoDePersona(p: Alguien): Tono {
  const deNino = tonoDeNino(p)
  if (deNino) return deNino
  if (p.esAdmin) return ADULTOS[0]
  const suma = Array.from(p.id ?? '').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  return ADULTOS[suma % ADULTOS.length]
}

/** (V130f) El nombre que pone la app a un niño sin nombre: «Niño (6 años)», «Niña», «Niño 2». */
const NINO_SIN_NOMBRE = /^niñ[oa](\s*\(\d+ años?\))?(\s*\d+)?$/i
/** «N1», «N2»… cuando hay dos o más niños sin nombre, por su orden en la lista; si no, `null` (manda la inicial de siempre). */
export function inicialDeNinoSinNombre(p: { id?: string; nombre?: string | null }, gente: readonly { id?: string; nombre?: string | null }[]): string | null {
  const sinNombre = (x: { nombre?: string | null }) => NINO_SIN_NOMBRE.test((x.nombre ?? '').trim())
  if (!sinNombre(p)) return null
  const todos = gente.filter(sinNombre)
  // Con id se busca por id; quien solo trae el nombre (una línea de entradas), por el nombre.
  const i = todos.findIndex((x) => (p.id ? x.id === p.id : (x.nombre ?? '').toLowerCase() === (p.nombre ?? '').toLowerCase()))
  return todos.length > 1 && i >= 0 ? `N${i + 1}` : null
}
