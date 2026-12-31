/**
 * (V132g) LOS ARCHIVOS GUARDADOS DE UNA RESERVA («+ Subir otra reserva») y lo que guarda «Otra» al pulsar [Guardar]. PURO: lo lee `pruebaV132g.mjs` sin navegador.
 *
 * Cada archivo es UNA fila de `documentos_de_entrada`: mismo `tipo` que la reserva, `ref_id` = «papel:<refId>» y `clave` = «papel:<id>». Con otro `ref_id`, nada de lo que mira
 * los documentos de la reserva (quién tiene su QR, «un QR para todos») se entera. Sin tabla ni columna nueva (sin migración).
 */
const PREFIJO = 'papel:'

export const refDeArchivos = (refId: string) => `${PREFIJO}${refId}`
export const esRefDeArchivos = (refId: string) => refId.startsWith(PREFIJO)
/** (V133a) Los códigos SIN DUEÑO de una reserva: `ref_id` = «suelto:<refId>», una fila por código. Tampoco son de ninguna persona. */
export const refDeSueltos = (refId: string) => `suelto:${refId}`
export const esRefDeSueltos = (refId: string) => refId.startsWith('suelto:') || refId.startsWith('sinentrada:')
/** (V133b) Quien va pero no necesita entrada (un niño o un bebé): una fila por persona en «sinentrada:<refId>». Sin migración. */
export const refDeSinEntrada = (refId: string) => `sinentrada:${refId}`
export const sinEntradaDe = (docs: readonly { tipo: string; refId: string; clave: string }[], tipo: string, refId: string): string[] => docs.filter((d) => d.tipo === tipo && d.refId === refDeSinEntrada(refId)).map((d) => d.clave)
export const claveDeSuelto = (ahora = Date.now(), azar = Math.random()) => `suelto:${ahora.toString(36)}-${azar.toString(36).slice(2, 7)}`
export const nuevaClaveDeArchivo = (ahora = Date.now(), azar = Math.random()) => `${PREFIJO}${ahora.toString(36)}-${azar.toString(36).slice(2, 7)}`

/** Elegir dos veces el mismo archivo no lo guarda dos veces. */
export const yaEstaElArchivo = (lista: readonly { url: string }[], url: string) => lista.some((a) => a.url === url)

type ConTexto = { texto?: string | null; imagen?: unknown } | null | undefined

const elMismo = (a: ConTexto, b: ConTexto) => Boolean(a && b && (a.texto || b.texto ? a.texto === b.texto : a.imagen === b.imagen))

/**
 * Lo que se guarda de los códigos puestos en la hoja. `puestas`: lo tocado (un código, o null = quitado); lo no tocado no está y no se cambia.
 * `mio`: lo que va a MI billete (undefined: no se toca). `poner` y `quitar`: las filas de los demás (y la de todos, «comun»).
 */
export function planDePapeles<C extends ConTexto>({ puestas, ids, yoId, paraTodos, comunQuitado }: { puestas: Record<string, C | null>; ids: readonly string[]; yoId: string | null; paraTodos: boolean; comunQuitado: boolean }): { mio: C | null | undefined; poner: { clave: string; codigo: C }[]; quitar: string[] } {
  const mio = yoId && yoId in puestas ? puestas[yoId] : undefined
  if (!yoId) return { mio: undefined, poner: [], quitar: [] }
  const tocados = Object.entries(puestas)
  // El mismo código en los recuadros de todos (o «Sí, para todos»): UNA fila para todos.
  const primero = tocados.find(([, c]) => c)?.[1] ?? null
  if (primero && ids.length > 1 && (paraTodos || ids.every((id) => elMismo(puestas[id], primero)))) {
    return { mio: primero, poner: [{ clave: 'comun', codigo: primero }], quitar: [...ids] }
  }
  const poner: { clave: string; codigo: C }[] = []
  const quitar: string[] = comunQuitado ? ['comun'] : []
  for (const [id, c] of tocados) {
    if (!c) quitar.push(id)
    else if (id !== yoId || ids.length > 1) poner.push({ clave: id, codigo: c })
  }
  return { mio, poner, quitar }
}
