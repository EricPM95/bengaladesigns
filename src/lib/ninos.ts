/**
 * (V130b) NIÑOS: quién lo es y de qué color va su círculo. Puro (sin React ni red).
 * El color de una cara es de la PERSONA (niño, administrador o su turno de adulto): el mismo en todas las pantallas y móviles.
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
/** (V130j) El bebé (menos de 2 años), amarillo vainilla: ni el naranja de un adulto ni el verde de un niño. */
export const VAINILLA_DE_BEBE: Tono = { fondo: '#F8EDB4', texto: '#1C2230' }
export const esDeBebe = (p: Alguien): boolean => p.edad != null && p.edad < 2
/** (V130g) Quien administra, azul noche, en todos los viajes. */
const ADMIN: Tono = { fondo: '#1C2230', texto: '#F3D59A' }
/** (V130g) Los demás adultos, por turnos: lila, naranja y rosa (el 4.º vuelve a lila). Ninguno es verde: ese color es solo de los niños. */
export const PASTELES_DE_ADULTO: Tono[] = [
  { fondo: '#DCD3EA', texto: '#1C2230' },
  { fondo: '#FAD3AC', texto: '#1C2230' },
  { fondo: '#F6C9D6', texto: '#1C2230' },
]

/** El color de un niño; `null` en un adulto. */
export const tonoDeNino = (p: Alguien): Tono | null => (esDeBebe(p) ? VAINILLA_DE_BEBE : esDeNino(p) ? VERDE_DE_NINO : null)

/**
 * (V130g) EL TURNO de cada adulto. Se reparte una vez, en el orden de la lista (la misma en todos los móviles), y se guarda con el viaje (`route.turnosDeColor`): así quitar a alguien
 * no cambia el color de los demás, y quien entra con su cuenta hereda el del sitio que ocupa (`personaId`). Devuelve el mapa completo (lo guardado y lo nuevo).
 */
export function turnosDeColor(gente: readonly (Alguien & { personaId?: string | null })[], guardados: Readonly<Record<string, number>> = {}): Record<string, number> {
  const turnos: Record<string, number> = { ...guardados }
  let siguiente = Object.values(turnos).reduce((n, t) => Math.max(n, t + 1), 0)
  for (const p of gente) {
    if (!p.id || p.esAdmin || esDeNino(p) || turnos[p.id] !== undefined) continue
    turnos[p.id] = (p.personaId ? turnos[p.personaId] : undefined) ?? siguiente++
  }
  return turnos
}

let guardadosDelViaje: Record<string, number> = {}
let repartidos: Record<string, number> = {}
let administradores = new Set<string>()
/** (V132d §4) Cada persona de la lista, por su id: manda lo que se sabe de ella, no lo que traiga quien pinta su cara. */
let conocidas = new Map<string, Alguien>()
/** Los turnos ya guardados en el viaje abierto. */
export function ponerTurnosGuardados(turnos: Record<string, number> | undefined): void {
  guardadosDelViaje = turnos ?? {}
}
/** La gente de AHORA (la llama el almacén del viaje cada vez que cambia): con ella `tonoDePersona` sabe el color de cada id. */
export function repartirColores(gente: readonly (Alguien & { personaId?: string | null })[]): Record<string, number> {
  administradores = new Set(gente.filter((p) => p.esAdmin && p.id).map((p) => p.id!))
  conocidas = new Map(gente.filter((p) => p.id).map((p) => [p.id!, p]))
  repartidos = turnosDeColor(gente, guardadosDelViaje)
  return repartidos
}

/** El color del círculo de una persona, el único de toda la app: niños, verde; quien administra, azul noche; los demás adultos, el de su turno. */
export function tonoDePersona(p: Alguien): Tono {
  // (V132d §4) Hay pantallas que pasan solo el id (o marcan «soy yo» como quien administra): con la persona en la lista, sus datos mandan; así el color es el mismo en todos los móviles.
  const conocida = p.id ? conocidas.get(p.id) : undefined
  const deNino = tonoDeNino(conocida ? { ...p, edad: conocida.edad ?? p.edad, nombre: conocida.nombre ?? p.nombre } : p)
  if (deNino) return deNino
  if (conocida && administradores.size > 0 ? administradores.has(p.id!) : p.esAdmin) return ADMIN
  const turno = p.id ? (repartidos[p.id] ?? guardadosDelViaje[p.id]) : undefined
  // Alguien que no está en la lista (salió hace tiempo): uno fijo sacado de su id.
  const suma = turno ?? Array.from(p.id ?? '').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  return PASTELES_DE_ADULTO[suma % PASTELES_DE_ADULTO.length]
}

/**
 * (V130g) Dos niños sin nombre de la misma edad se llaman igual («Niño (6 años)») y saldrían los dos «N1» donde solo se mira el nombre: al enseñarlos, el 2.º es «Niño (6 años) 2».
 * Lo guardado no cambia.
 */
export function sinRepetirNinos<T extends { nombre: string }>(lista: readonly T[]): T[] {
  const veces = new Map<string, number>()
  return lista.map((p) => {
    const clave = p.nombre.trim().toLowerCase()
    if (!NINO_SIN_NOMBRE.test(clave)) return p
    const n = (veces.get(clave) ?? 0) + 1
    veces.set(clave, n)
    return n > 1 ? { ...p, nombre: `${p.nombre.trim()} ${n}` } : p
  })
}

/** (V130f) El nombre que pone la app a un niño sin nombre: «Niño (6 años)», «Niña», «Niño 2». */
const NINO_SIN_NOMBRE = /^niñ[oa](\s*\(\d+ años?\))?(\s*\d+)?$/i
/** (V130m) La edad NUNCA se ve: «Niño (4 años)», lo que la app ponía antes, se enseña «Niño». */
export const sinEdadEnElNombre = (nombre: string): string => nombre.replace(/\s*\(\d+ años?\)/i, '')

/** «N1», «N2»… cuando hay dos o más niños sin nombre, por su orden en la lista; si no, `null` (manda la inicial de siempre). */
export function inicialDeNinoSinNombre(p: { id?: string; nombre?: string | null }, gente: readonly { id?: string; nombre?: string | null }[]): string | null {
  const sinNombre = (x: { nombre?: string | null }) => NINO_SIN_NOMBRE.test((x.nombre ?? '').trim())
  if (!sinNombre(p)) return null
  const todos = gente.filter(sinNombre)
  // Con id se busca por id; quien solo trae el nombre (una línea de entradas), por el nombre.
  const i = todos.findIndex((x) => (p.id ? x.id === p.id : (x.nombre ?? '').toLowerCase() === (p.nombre ?? '').toLowerCase()))
  return todos.length > 1 && i >= 0 ? `N${i + 1}` : null
}
