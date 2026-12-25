import type { Importe } from './dinero'
import { leerImporte } from './dinero'
import type { Route } from './types'

/**
 * EL VUELO Y EL ALOJAMIENTO DE CADA UNO (Tanda 10N5 §6c; diseño `Piezas/Reservas Cada Uno`). Funciones puras, sin React ni red.
 *
 *   · El administrador pone el vuelo y el alojamiento DEL VIAJE (viven en la ruta, y la ruta los sigue) y dice «¿Para quién es?» (`route.cuentasEntre`: 'llegada', 'vuelta' y `aloj-…`; sin clave: para todos).
 *   · Cada persona puede poner el SUYO (también quien solo recomienda): es suyo, no cambia la ruta de nadie, no se reparte y la saca del reparto del administrador.
 *   · Si el administrador pone el suyo «para» esa persona, se borra lo de ella (lo hace la base de datos, migración 0049) y le llega el aviso.
 */
export interface MiTramo {
  /** «HH:MM». */
  hora: string
  /** Aeropuerto, estación o puerto (texto libre). */
  punto?: string | null
  /** Lo que ha pagado ella (no se reparte). */
  precio?: Importe | null
  codigo?: string | null
  /** (Tanda 10N8 §7c) El día del tramo (yyyy-mm-dd), si se eligió. */
  fecha?: string | null
}

/** (Tanda 10N8 §7c) Cualquiera puede poner un vuelo o un alojamiento para varios: quién lo puso y para quién es. Sin esto, es de quien lo tiene. */
export interface DeQuienEs {
  puestoPor?: string | null
  para?: string[] | null
}

export interface MiVuelo extends DeQuienEs {
  ida: MiTramo | null
  vuelta: MiTramo | null
}

export interface MiAlojamiento extends DeQuienEs {
  name: string
  /** La zona (texto libre: «Trastevere»). */
  zona?: string | null
  precio?: Importe | null
}

export interface LoSuyoDeCadaUno {
  vuelo: MiVuelo | null
  alojamiento: MiAlojamiento | null
}

/** Quién del grupo tiene lo suyo (sin los datos), tal como lo cuenta `lo_suyo_del_grupo`. */
export type QuienTieneLoSuyo = Record<string, { vuelo: boolean; alojamiento: boolean }>

export const VACIO: LoSuyoDeCadaUno = { vuelo: null, alojamiento: null }

/** Lee lo que viene del servidor o del móvil sin fiarse de la forma. */
export function leerLoSuyo(crudo: unknown): LoSuyoDeCadaUno {
  const o = (crudo && typeof crudo === 'object' ? crudo : {}) as { vuelo?: unknown; alojamiento?: unknown }
  const tramo = (t: unknown): MiTramo | null => {
    const x = t as Partial<MiTramo> | null
    if (!x || typeof x.hora !== 'string' || !/^\d{1,2}:\d{2}$/.test(x.hora)) return null
    return { hora: x.hora, punto: typeof x.punto === 'string' && x.punto.trim() ? x.punto.trim() : null, precio: leerImporte(x.precio) ?? null, codigo: typeof x.codigo === 'string' && x.codigo.trim() ? x.codigo.trim() : null, fecha: typeof x.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.fecha) ? x.fecha : null }
  }
  const de = (x: unknown): DeQuienEs => {
    const d = (x && typeof x === 'object' ? x : {}) as { puestoPor?: unknown; para?: unknown }
    return { puestoPor: typeof d.puestoPor === 'string' ? d.puestoPor : null, para: Array.isArray(d.para) ? d.para.filter((i): i is string => typeof i === 'string') : null }
  }
  const v = o.vuelo as { ida?: unknown; vuelta?: unknown } | null | undefined
  const ida = v ? tramo(v.ida) : null
  const vuelta = v ? tramo(v.vuelta) : null
  const a = o.alojamiento as Partial<MiAlojamiento> | null | undefined
  const alojamiento = a && typeof a.name === 'string' && a.name.trim() ? { name: a.name.trim(), zona: typeof a.zona === 'string' && a.zona.trim() ? a.zona.trim() : null, precio: leerImporte(a.precio) ?? null, ...de(a) } : null
  return { vuelo: ida || vuelta ? { ida, vuelta, ...de(v) } : null, alojamiento }
}

/** Las claves de `cuentasEntre` del vuelo del administrador. */
export const CLAVES_VUELO = ['llegada', 'vuelta'] as const

/** «¿Para quién es?» del vuelo del administrador: la lista de ids, o null = para todos. La ida y la vuelta se eligen juntas (la ida manda). */
export function paraQuienDelVuelo(route: Pick<Route, 'cuentasEntre'> | null | undefined): string[] | null {
  const lista = route?.cuentasEntre?.llegada ?? route?.cuentasEntre?.vuelta
  return lista && lista.length > 0 ? lista : null
}

/** La clave de `cuentasEntre` del alojamiento del administrador (`aloj-<primer día>`), si ya hay un alojamiento puesto. */
export function claveDelAlojamiento(route: Pick<Route, 'days'> | null | undefined, selections: Record<string, unknown>): string | null {
  const dia = route?.days?.[0]?.id
  if (dia && selections[dia]) return `aloj-${dia}`
  const otra = Object.keys(selections)[0]
  return otra ? `aloj-${otra}` : null
}

/**
 * A quién se reparte de verdad lo del administrador: los que él marcó (o todos), SIN quien ha puesto lo suyo. Si no quedara nadie, se queda para el administrador (lo pagó él).
 */
export function entreEfectivo(declarado: readonly string[] | null | undefined, todos: readonly string[], conLoSuyo: ReadonlySet<string>, adminId: string | null): string[] {
  const base = declarado && declarado.length > 0 ? declarado : todos
  const sin = base.filter((id) => !conLoSuyo.has(id))
  if (sin.length > 0) return [...sin]
  return adminId ? [adminId] : [...base]
}

/** Los ids que tienen lo suyo (vuelo o alojamiento) a partir de lo que cuenta el servidor. */
export function idsConLoSuyo(quien: QuienTieneLoSuyo, que: 'vuelo' | 'alojamiento'): Set<string> {
  return new Set(Object.entries(quien).filter(([, v]) => v[que]).map(([id]) => id))
}

/** «A las 13:40 · Ciampino» etc.: las dos líneas del vuelo de una persona, como en el diseño: «✈ Ida · mar 10 · 13:40 · Ciampino». */
export function lineasDeMiVuelo(v: MiVuelo, dia: { ida: string; vuelta: string }): string[] {
  const una = (etiqueta: string, d: string, t: MiTramo | null) => (t ? [`✈ ${etiqueta} · ${d}`, t.hora, t.codigo ? t.codigo.toUpperCase() : '', t.punto ?? ''].filter(Boolean).join(' · ') : null)
  return [una('Ida', dia.ida, v.ida), una('Vuelta', dia.vuelta, v.vuelta)].filter((x): x is string => x !== null)
}

/** «Te alojas en Trastevere» / «Te alojas en Hotel Artemide». */
export const lineaDeMiAlojamiento = (a: MiAlojamiento): string => `Te alojas en ${a.zona || a.name}`

/**
 * (Tanda 10N6 §1k) LO QUE ES SOLO PARA QUIEN LO PAGA ES PERSONAL. Una reserva o un gasto solo para quien lo paga no es del grupo: no cuenta en «Del grupo» ni en «Cuentas del grupo» y sale en el presupuesto de esa
 * persona (con el candado y «Solo tú»), contando en «Tu parte». Si es para otro o para varios, sí es del grupo.
 */
export const esSoloDe = (entre: readonly string[] | null | undefined, personaId: string | null | undefined): boolean => Boolean(personaId) && Boolean(entre) && entre!.length === 1 && entre![0] === personaId

/** (V120g §3) ¿Lo ha pagado alguien para quien NO es? Entonces no es personal: esa persona le debe su parte a quien pagó (aunque sea para una sola). */
export const pagadoPorOtro = (entre: readonly string[] | null | undefined, pagan: readonly string[] | null | undefined): boolean => Boolean(entre?.length) && Boolean(pagan?.some((id) => !entre!.includes(id)))

/** Una reserva (entrada, excursión…) de `pagaId`: ¿es personal? Sin «¿Para quién es?» también (las de antes de compartir el viaje son «solo para mí»). */
export const reservaEsPersonal = (paraQuien: readonly string[] | null | undefined, pagaId: string | null | undefined): boolean => !paraQuien || paraQuien.length === 0 || esSoloDe(paraQuien, pagaId)

/**
 * Entre quién se reparte lo que el administrador pone en RESERVAS (alojamiento, coche, vuelo): los que marcó (o todos), sin quien ha puesto lo suyo; si no queda nadie, es suyo. Una sola función para el
 * presupuesto y las cuentas: así cuadran siempre. `clave`: la de la línea (`aloj-…`, `coche`, `llegada`, `vuelta`).
 */
export function entreDeLoDelAdmin(e: { tipo: 'alojamiento' | 'coche' | 'vuelo' | 'seguro'; clave: string; entreDe?: Record<string, string[]> | null; todos: readonly string[]; adminId: string | null; conVueloPropio?: ReadonlySet<string>; conAlojamientoPropio?: ReadonlySet<string> }): string[] {
  const marcadas = (e.entreDe?.[e.clave] ?? (e.tipo === 'vuelo' ? (e.entreDe?.llegada ?? e.entreDe?.vuelta) : undefined) ?? []).filter(Boolean)
  const propios = e.tipo === 'vuelo' ? e.conVueloPropio : e.tipo === 'alojamiento' ? e.conAlojamientoPropio : undefined
  return propios && propios.size > 0 ? entreEfectivo(marcadas, e.todos, propios, e.adminId) : marcadas.length > 0 ? marcadas : [...e.todos]
}

/**
 * (Tanda 10N7 §1b) «Solo para mí» de la cuenta conjunta. En una cuenta conjunta lo común es TODO lo que no es «solo para mí»: una reserva sin «¿Para quién es?» (las de antes de que se uniera nadie) también es de los dos.
 * Solo es personal lo que dice «solo para mí» (la lista es solo quien lo paga). En «Cada uno lo suyo» y viajando solo sigue la regla de la 10N6 (`reservaEsPersonal`).
 */
export type ModoDeLasCuentas = 'solo' | 'conjunta' | 'cada_uno'
export const reservaEsPersonalSegunModo = (modo: ModoDeLasCuentas | null | undefined, paraQuien: readonly string[] | null | undefined, pagaId: string | null | undefined): boolean =>
  modo === 'conjunta' ? esSoloDe(paraQuien, pagaId) : reservaEsPersonal(paraQuien, pagaId)


/**
 * (Tanda 10N8 §7b y 7c) LA PASTILLA «Lo ha puesto Eric · para Eric y para ti», SIEMPRE DESDE QUIEN MIRA. `ids`: para quién es; `puestoPor`: quién lo puso.
 * Si lo puse yo: «Lo has puesto tú · para ti y Luis».
 */
export function textoLoHaPuesto(e: { ids: readonly string[]; puestoPor: string | null; yoId: string | null; nombreDe: (id: string) => string; total: number }): { quien: string; para: string } {
  const { ids, puestoPor, yoId, nombreDe, total } = e
  const lo = puestoPor && puestoPor === yoId ? 'Lo has puesto tú' : `Lo ha puesto ${nombreDe(puestoPor ?? '') || 'el administrador'}`
  if (total > 0 && ids.length >= total) return { quien: lo, para: 'para todos' }
  const yo = Boolean(yoId) && ids.includes(yoId as string)
  const otros = ids.filter((i) => i !== yoId).map((i) => nombreDe(i) || 'Alguien')
  if (!yo) return { quien: lo, para: `para ${otros.join(', ')}` }
  if (otros.length === 0) return { quien: lo, para: 'solo para ti' }
  if (puestoPor && puestoPor !== yoId && otros.length === 1) return { quien: lo, para: `para ${otros[0]} y para ti` }
  if (otros.length === 1) return { quien: lo, para: `para ti y ${otros[0]}` }
  return { quien: lo, para: `para ti, ${otros.slice(0, -1).join(', ')} y ${otros[otros.length - 1]}` }
}
