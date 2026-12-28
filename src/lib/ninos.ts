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
export const AZUL_DE_NINO: Tono = { fondo: '#C9D6EA', texto: '#1C2230' }
export const ROSA_DE_NINA: Tono = { fondo: '#E9D2DD', texto: '#1C2230' }
const ADULTOS: Tono[] = [
  { fondo: '#1C2230', texto: '#F3D59A' },
  { fondo: '#F3D59A', texto: '#1C2230' },
  { fondo: '#CFE3D4', texto: '#1C2230' },
]

/** El color de un niño (azul) o una niña (rosa); `null` en un adulto. */
export const tonoDeNino = (p: Alguien): Tono | null => (esDeNino(p) ? ((p.genero ?? generoDeNombre(p.nombre)) === 'f' ? ROSA_DE_NINA : AZUL_DE_NINO) : null)

/** El color del círculo: niños, azul o rosa; quien administra, azul noche; los demás adultos, uno fijo sacado de su id (no cambia al quitar a otra persona). */
export function tonoDePersona(p: Alguien): Tono {
  const deNino = tonoDeNino(p)
  if (deNino) return deNino
  if (p.esAdmin) return ADULTOS[0]
  const suma = Array.from(p.id ?? '').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  return ADULTOS[suma % ADULTOS.length]
}
