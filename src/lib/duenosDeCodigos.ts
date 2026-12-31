/**
 * (V133a) CADA QR A SU PERSONA, gratis y en el móvil. PURO (lo lee `pruebaV133a.mjs` sin navegador).
 * Cada código llega con el TEXTO que tiene al lado en el PDF (su página, o su trozo si hay varios en una). Sin IA ni consultas.
 *   · Sale el nombre de alguien del viaje (el de la app o «nombre y apellidos») → es suyo.
 *   · El papel trae nombres pero este no es de nadie → «sin dueño».
 *   · El papel no trae ningún nombre → por orden: adultos, niños (del mayor al menor) y bebés.
 *   · Sin texto (foto, captura) → todos «sin dueño».
 */
import { duenoDePagina } from './nombrePorPagina.ts'

export interface PersonaDelPapel {
  id: string
  nombre: string | null
  completo?: string | null
  edad?: number | null
}

const limpio = (t: string) => ` ${t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `
const palabras = (t: string | null | undefined) => limpio(t ?? '').trim().split(' ').filter((x) => x.length > 1)
const GENERICO = /^(adulto|nino|bebe|persona)( \d+)?$/

/** Un nombre escrito junto a una etiqueta del papel («Nombre: PEPE LÓPEZ»), aunque no sea de nadie del viaje. */
export function nombreEtiquetado(texto: string): string | null {
  const m = /(?:nombre(?: del (?:visitante|pasajero|titular))?|titular|visitante|pasajero|passeggero|passenger|visitor name|name|nominativo)\s*[:：]\s*([\p{Lu}][\p{L}'’.-]+(?: [\p{Lu}][\p{L}'’.-]+){0,4})/iu.exec(texto)
  const n = m?.[1]?.trim() ?? ''
  return n.split(' ').length >= 2 ? n : null
}

/** La persona del viaje cuyo nombre sale en ese texto; solo si es UNA. */
export function personaDelTrozo<P extends PersonaDelPapel>(texto: string, personas: readonly P[]): P | null {
  if (!texto.trim()) return null
  const t = limpio(texto)
  // Primero el nombre y apellidos: con dos palabras o más en el texto, una sola persona.
  const porCompleto = personas
    .map((p) => ({ p, n: palabras(p.completo).filter((w) => t.includes(` ${w} `)).length }))
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.n - a.n)
  if (porCompleto.length > 0 && (porCompleto.length === 1 || porCompleto[0].n > porCompleto[1].n)) return porCompleto[0].p
  // «Niño», «Bebé» o «Adulto 2» son también el tipo de entrada: solo cuentan como nombre tras «Nombre:», «Pasajero:»…
  const etiquetado = (p: P) => new RegExp(`(nombre|pasajero|titular|passenger|passeggero|visitante|name|nominativo)\\s*[:：]?\\s*${palabras(p.nombre).join(' ')} `).test(t)
  return duenoDePagina(texto, personas.filter((p) => !GENERICO.test(limpio(p.nombre ?? '').trim()) || etiquetado(p)))
}

/** Adultos primero; después niños, del mayor al menor; los bebés, los últimos. */
const rango = (p: PersonaDelPapel) => (p.edad == null || p.edad > 17 ? 0 : p.edad >= 2 ? 1 : 2)
export const enOrdenDeReparto = <P extends PersonaDelPapel>(personas: readonly P[]): P[] => [...personas].sort((a, b) => rango(a) - rango(b) || (rango(a) === 1 ? (b.edad ?? 0) - (a.edad ?? 0) : 0))

export interface Reparto {
  /** id de la persona → índice del código. */
  puestos: Record<string, number>
  sueltos: { indice: number; nombre: string | null }[]
}

export function repartirPorElPapel(trozos: readonly string[], personas: readonly PersonaDelPapel[], opciones: { primero?: string; yaTiene?: (id: string) => boolean; nombres?: readonly (string | null)[] } = {}): Reparto {
  const { primero, yaTiene = () => false, nombres = [] } = opciones
  const puestos: Record<string, number> = {}
  const sueltos: Reparto['sueltos'] = []
  const leidos = trozos.map((t, i) => ({ dueno: personaDelTrozo(nombres[i] ? `${nombres[i]} ${t}` : t, personas), nombre: nombres[i] ?? nombreEtiquetado(t) }))
  const hayNombres = leidos.some((x) => x.dueno || x.nombre)
  const hayTexto = trozos.some((t) => t.trim())
  const resto: number[] = []
  leidos.forEach((x, i) => {
    if (x.dueno && !(x.dueno.id in puestos)) puestos[x.dueno.id] = i
    else resto.push(i)
  })
  if (hayNombres || !hayTexto) for (const i of resto) sueltos.push({ indice: i, nombre: leidos[i].nombre })
  else {
    const orden = enOrdenDeReparto(personas)
    // La fila desde la que se sube va la primera de su grupo (adultos, niños o bebés), y nunca pasa por delante de un adulto.
    const libres = orden
      .filter((p) => !(p.id in puestos) && !yaTiene(p.id))
      .sort((a, b) => rango(a) - rango(b) || Number(b.id === primero) - Number(a.id === primero))
    for (const i of resto) {
      const p = libres.shift()
      if (p) puestos[p.id] = i
      else sueltos.push({ indice: i, nombre: null })
    }
  }
  return { puestos, sueltos }
}
