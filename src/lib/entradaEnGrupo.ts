import type { ModoDeQr } from './entradasPorPersona'

/**
 * (V113x; Design «Reservas en grupo · entradas y excursiones» A a H) LAS ENTRADAS, LAS EXCURSIONES Y EL FREE TOUR EN GRUPO. Funciones puras, sin React ni red.
 * Las tres funcionan IGUAL; depende del documento:
 *   · un QR por persona (lo normal en Coliseo y Vaticano): «✓ Tu entrada · 3 de 4», «Los de cada uno» y «Cambiar mi entrada»;
 *   · un QR para todos (excursión de un proveedor, free tour) o sin documento: «✓ Tu reserva · 4 personas», «Más datos» plegado y las caras («EN ESTA EXCURSIÓN»).
 * Quien no va no sale (la cuenta baja: «3 de 3»). Quien va a otra hora tiene SU PROPIO BLOQUE («ENTRADA DE MARTA»). Sin migración: todo sale de `paraQuien` y de los documentos que ya existen.
 */

export type TipoDeReservaEnGrupo = 'entrada' | 'excursion' | 'free'

export interface QuienVa {
  nombre: string
  esYo?: boolean
  esAdmin?: boolean
}

/** (V113z) ¿Voy yo en esta reserva? Sin grupo, o sin nadie marcado, sí. Quien no va NO la ve (cada uno ve solo lo suyo). */
export const vaYoEnLaReserva = (gente: readonly { esYo?: boolean }[], hayGrupo: boolean): boolean => !hayGrupo || gente.length === 0 || gente.some((p) => p.esYo)

const nombreDePila = (n: string) => n.trim().split(/\s+/)[0] ?? ''

/** El simbolito de la tarjeta (tal cual el dibujo): «ENTRADA», «EXCURSIÓN», «FREE TOUR». */
export const rotuloDeTalon = (tipo: TipoDeReservaEnGrupo): string => (tipo === 'excursion' ? 'EXCURSIÓN' : tipo === 'free' ? 'FREE TOUR' : 'ENTRADA')

export interface TextosDeLaEntradaEnGrupo {
  /** ¿Voy yo en ella? */
  voy: boolean
  /** Hay grupo (2 o más personas en el viaje) y la reserva se cuenta como de grupo. */
  enGrupo: boolean
  /** Un QR por persona. */
  porPersona: boolean
  /** Un solo QR para todos (o sin documento aún): «Tu reserva · 4 personas» y las caras. */
  unQr: boolean
  /** «ENTRADA DE MARTA»: el título del bloque de quien va por su lado; null si la reserva es mía. */
  rotuloDeBloque: string | null
  /** El texto de la fila cerrada; undefined = el de siempre (viajando solo). */
  rotuloDeFila: string | undefined
  /** «3 de 4» (solo un QR por persona). */
  chapita: string | null
  /** «4 personas» (solo un QR para todos). */
  detalle: string | null
  /** «EN ESTA EXCURSIÓN» / «EN ESTE FREE TOUR» / «EN ESTA ENTRADA» (solo mía y de un QR para todos). */
  tituloDeCaras: string | null
  /** ¿La fila cerrada lleva el ✓ dorado? Con documento o, en el free tour, con la reserva apuntada. */
  filaConCheck: boolean
}

/** Todos los textos de una tarjeta de entrada, excursión o free tour. `hayGrupo` = en el viaje hay 2 personas o más; sin grupo no cambia nada. */
export function textosDeLaEntradaEnGrupo(e: {
  tipo: TipoDeReservaEnGrupo
  modo: ModoDeQr
  hayGrupo: boolean
  quienes: readonly QuienVa[]
  /** Cuántas personas de la reserva tienen ya su código. */
  conCodigo: number
  /** ¿Hay algún documento con código (suyo, de otro o común)? */
  hayDocumento: boolean
}): TextosDeLaEntradaEnGrupo {
  const n = e.quienes.length
  const voy = !e.hayGrupo || n === 0 || e.quienes.some((p) => p.esYo)
  const enGrupo = e.hayGrupo && n >= 1
  const porPersona = enGrupo && voy && n >= 2 && e.modo === 'porPersona' && e.conCodigo > 0
  const unQr = enGrupo && !porPersona && n >= 2
  const dueno = e.quienes.find((p) => p.esAdmin) ?? e.quienes[0]
  const pila = dueno ? nombreDePila(dueno.nombre) || 'otra persona' : 'otra persona'
  const rotuloDeBloque = e.hayGrupo && !voy ? `${rotuloDeTalon(e.tipo)} DE ${pila.toUpperCase()}` : null
  const rotuloDeFila = !enGrupo ? undefined : !voy ? `Reserva de ${pila}` : porPersona && e.tipo === 'entrada' ? 'Tu entrada' : 'Tu reserva'
  return {
    voy,
    enGrupo,
    porPersona,
    unQr,
    rotuloDeBloque,
    rotuloDeFila,
    chapita: porPersona ? `${e.conCodigo} de ${n}` : null,
    detalle: unQr && voy ? `${n} personas` : null,
    tituloDeCaras: unQr && voy ? (e.tipo === 'excursion' ? 'EN ESTA EXCURSIÓN' : e.tipo === 'free' ? 'EN ESTE FREE TOUR' : 'EN ESTA ENTRADA') : null,
    filaConCheck: e.hayDocumento || (e.tipo === 'free' && enGrupo),
  }
}

/** «Los de cada uno»: los demás de la reserva (nunca tú), con si ya tienen su código. */
export function losDeCadaUnoDeLaEntrada<T extends { personaId: string; esMio: boolean; doc: { codigo?: unknown } | null }>(lista: readonly T[], tiene: (x: T) => boolean): { x: T; tiene: boolean }[] {
  return lista.filter((x) => !x.esMio).map((x) => ({ x, tiene: tiene(x) }))
}

/** Lo que pone el QR grande abajo: «Un solo QR para los 4» si es de todos; si no, lo de siempre. */
export const pieDelQrGrande = (personas: number | null, modo: ModoDeQr, normal: string): string => (modo === 'comun' && personas && personas > 1 ? `Un solo QR para los ${personas}` : normal)

/** El título del QR grande: «Coliseo · 4 personas» (solo con grupo). */
export const tituloDelQrGrande = (nombre: string, personas: number): string => (personas >= 2 ? `${nombre} · ${personas} personas` : nombre)

/** «ENTRADA DE MARTA» sobre la tarjeta de quien va por su lado (a otra hora); null si la reserva es mía o no hay grupo. */
export function rotuloDelBloqueDeOtro(tipo: TipoDeReservaEnGrupo, hayGrupo: boolean, quienes: readonly QuienVa[]): string | null {
  if (!hayGrupo || quienes.length === 0 || quienes.some((p) => p.esYo)) return null
  const d = quienes.find((p) => p.esAdmin) ?? quienes[0]
  return `${rotuloDeTalon(tipo)} DE ${(nombreDePila(d.nombre) || 'otra persona').toUpperCase()}`
}
