/**
 * (V133f §1) CON EL PASE, LO SUBIDO SE VUELVE A LEER SOLO. La parte PURA (la lee `pruebaV133f.mjs` sin navegador): qué archivos se leen, qué se rellena y qué queda por preguntar.
 */
import { personaDelTrozo, type PersonaDelPapel } from './duenosDeCodigos.ts'

export interface FilaParaReleer {
  tipo: string
  refId: string
  clave: string
  nombre?: string | null
  codigo?: { tarjeta?: string | null; texto?: string | null; imagen?: string | null } | null
  datos?: { archivo?: { url: string; nombre: string } | null } | null
}

export interface ArchivoPorLeer {
  url: string
  tipo: string
  /** La reserva, sin «papel:» ni «suelto:». */
  refId: string
  /** De quién es (la imagen de UNA tarjeta); null = el archivo de la reserva. */
  clave: string | null
  /** La fila sin dueño de la que sale la imagen. */
  suelto: string | null
}

const TRANSPORTE = ['vuelo', 'tren', 'bus', 'ferry']
export const refBase = (refId: string) => refId.replace(/^(papel|suelto|sinentrada):/, '')

/** Los archivos guardados del viaje, cada uno UNA vez. Con el archivo de la reserva, sus imágenes de tarjeta no se leen aparte (es el mismo papel). */
export function archivosPorLeer(filas: readonly FilaParaReleer[]): ArchivoPorLeer[] {
  const salida: ArchivoPorLeer[] = []
  const vistas = new Set<string>()
  const poner = (a: ArchivoPorLeer) => {
    if (vistas.has(a.url) || !/^data:(image|application\/pdf)/.test(a.url)) return
    vistas.add(a.url)
    salida.push(a)
  }
  for (const f of filas) if (f.datos?.archivo?.url) poner({ url: f.datos.archivo.url, tipo: f.tipo, refId: refBase(f.refId), clave: null, suelto: null })
  const conArchivo = new Set(salida.map((a) => `${a.tipo}|${a.refId}`))
  for (const f of filas) {
    const url = f.codigo?.tarjeta
    if (!url || !TRANSPORTE.includes(f.tipo) || f.refId.startsWith('papel:') || conArchivo.has(`${f.tipo}|${refBase(f.refId)}`)) continue
    const suelto = f.refId.startsWith('suelto:')
    poner({ url, tipo: f.tipo, refId: refBase(f.refId), clave: suelto ? null : f.clave, suelto: suelto ? f.clave : null })
  }
  return salida
}

/** La marca de «este archivo ya se ha leído» (no se guarda el archivo entero). */
export function huellaDeArchivo(url: string): string {
  let h = 5381
  for (let i = 0; i < url.length; i += Math.max(1, Math.floor(url.length / 4000))) h = ((h * 33) ^ url.charCodeAt(i)) >>> 0
  return `${url.length}:${h.toString(36)}`
}

/** Solo lo que está VACÍO y el papel trae: nunca pisa lo escrito. Devuelve null si no hay nada que rellenar. */
export function soloLoVacio<T extends object>(actual: T | null | undefined, leido: Partial<Record<keyof T, unknown>>): Partial<T> | null {
  const cambios: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(leido)) {
    if (v === null || v === undefined || v === '') continue
    const hay = (actual as Record<string, unknown> | null | undefined)?.[k]
    if (hay === null || hay === undefined || (typeof hay === 'string' && !hay.trim())) cambios[k] = v
  }
  return Object.keys(cambios).length ? (cambios as Partial<T>) : null
}

export interface SueltoPorColocar {
  clave: string
  nombre: string | null
}

/** Cada billete o entrada sin dueño: a su persona si el nombre es de alguien del viaje y no tiene ya la suya; a la campana si el nombre no está en el viaje. Sin nombre, se queda como estaba. */
export function colocarSueltos(sueltos: readonly SueltoPorColocar[], gente: readonly PersonaDelPapel[], tieneCodigo: (id: string) => boolean) {
  const colocar: { clave: string; personaId: string }[] = []
  const preguntar: string[] = []
  const ocupadas = new Set<string>()
  for (const s of sueltos) {
    if (!s.nombre?.trim()) continue
    const p = personaDelTrozo(`Nombre: ${s.nombre}`, gente)
    if (!p) preguntar.push(s.clave)
    else if (!tieneCodigo(p.id) && !ocupadas.has(p.id)) {
      ocupadas.add(p.id)
      colocar.push({ clave: s.clave, personaId: p.id })
    }
  }
  return { colocar, preguntar }
}

/** Una cosa que la lectura no puede resolver sola. Se enseña en la campana hasta que se contesta. */
export interface CosaPorRevisar {
  id: string
  clase: 'nombre' | 'no_cuadra'
  tipo: string
  refId: string
  /** 'nombre': la fila sin dueño. */
  clave?: string
  /** 'no_cuadra': la pregunta. */
  titulo?: string
  texto?: string
}

/** Las que siguen pendientes: la de un nombre se va en cuanto esa fila sin dueño deja de estar (o su nombre ya es de alguien del viaje). */
export function siguenPendientes(cosas: readonly CosaPorRevisar[], filas: readonly FilaParaReleer[], gente: readonly PersonaDelPapel[]): CosaPorRevisar[] {
  return cosas.filter((c) => {
    if (c.clase !== 'nombre') return true
    const fila = filas.find((f) => f.tipo === c.tipo && f.refId === `suelto:${c.refId}` && f.clave === c.clave)
    return Boolean(fila?.nombre) && !personaDelTrozo(`Nombre: ${fila!.nombre}`, gente)
  })
}

export const tituloDePorRevisar = (n: number) => `Hemos leído tus reservas con el pase · ${n} ${n === 1 ? 'cosa' : 'cosas'} por revisar`
