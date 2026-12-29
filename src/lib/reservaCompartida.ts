/**
 * (V120d) ALOJAMIENTO Y COCHE COMPARTIDOS: las cuentas PURAS (sin React ni red).
 *   · Quién va: `route.cuentasEntre['aloj-<clave>' | 'coche' | 'coche:<id>']` (sin lista: todo el viaje, lo de antes).
 *   · Lo que contesta cada persona («¿Te alojas en el mismo sitio que ERIC?») va en SU fila de `documentos_de_entrada` (`datos.respuesta`); `route.quienVaEn[clave]` es cuándo la marcó quien guarda el viaje. MANDA EL ÚLTIMO.
 *   · Una reserva se ve si VAS en ella o si la PUSISTE tú (`puestoPor`; sin él, quien administra).
 * Vale para todos los destinos: todo sale del viaje.
 */
import { claveDeCoche } from './reservaEnGrupo'
import type { Route } from './types'
import type { DatosDeUnBillete, DocumentoGuardado, HotelPropio } from './entradasPorPersona'
import { precioSuyo } from './vuelosDelGrupo'

/** La fila de quien tiene SU alojamiento y no puede cambiar el viaje. */
export const REF_HOTEL_PROPIO = 'suyo'
export const claveDeAlojamiento = (clave: string): string => `aloj-${clave}`

type Ruta = Pick<Route, 'cuentasEntre' | 'quienVaEn'> | null | undefined
type DatosDe = (personaId: string) => DatosDeUnBillete | null | undefined

export const datosDeAlojamiento = (docs: readonly DocumentoGuardado[], ref: string, personaId: string): DatosDeUnBillete | null => docs.find((d) => d.tipo === 'alojamiento' && d.refId === ref && d.clave === personaId)?.datos ?? null

const cambioDe = (route: Ruta, clave: string, id: string): string => route?.quienVaEn?.[clave]?.[id] ?? ''

const respuestaQueVale = (route: Ruta, clave: string, id: string, datos: DatosDeUnBillete | null | undefined) => (datos?.respuesta && datos.respuesta.en >= cambioDe(route, clave, id) ? datos.respuesta : null)

/** ¿Va esta persona en la reserva de esa clave? */
export function vaEnLaClave(route: Ruta, clave: string, id: string, datos?: DatosDeUnBillete | null): boolean {
  const r = respuestaQueVale(route, clave, id, datos)
  if (r) return r.va
  const lista = route?.cuentasEntre?.[clave]
  return !lista || lista.length === 0 || lista.includes(id)
}

export const quienesVan = (route: Ruta, clave: string, ids: readonly string[], datosDe?: DatosDe): string[] => ids.filter((id) => vaEnLaClave(route, clave, id, datosDe?.(id)))

export const haDichoQueNoA = (route: Ruta, clave: string, id: string, datos: DatosDeUnBillete | null | undefined): boolean => respuestaQueVale(route, clave, id, datos)?.va === false

/** ¿La puse yo? Lo de antes no dice quién: entonces, quien administra el viaje. */
export const laPuse = (puestoPor: string | null | undefined, yoId: string | null | undefined, soyAdmin: boolean): boolean => (puestoPor ? puestoPor === yoId : soyAdmin)

export const laVeo = (e: { hayGrupo: boolean; yoId: string | null; quienes: readonly string[]; puestoPor?: string | null; soyAdmin: boolean }): boolean => !e.hayGrupo || !e.yoId || e.quienes.includes(e.yoId) || laPuse(e.puestoPor, e.yoId, e.soyAdmin)

/**
 * Al guardar «¿Quién se aloja aquí?». La lista del viaje (`cuentasEntre`) es quién puso el dinero JUNTO; quien se une después entra con su respuesta, sin mezclar dinero (caso 3).
 * Quien ya puso lo que le costó y se marca ahora no entra en la lista: «¿Lo pagaste tú?» (caso 4). `nuevo`: la reserva se crea ahora.
 */
export function alGuardarQuienSeAloja(e: { route: Ruta; clave: string; ids: readonly string[]; antes: readonly string[]; marcadas: readonly string[]; datosDe: DatosDe; nuevo: boolean; ahora: string }): { lista: string[]; cambios: Record<string, string>; preguntar: string[] } {
  const preguntar: string[] = []
  const cambios: Record<string, string> = {}
  if (e.nuevo) {
    for (const id of e.ids) cambios[id] = e.ahora
    return { lista: e.ids.filter((id) => e.marcadas.includes(id)), cambios, preguntar }
  }
  const previa = e.route?.cuentasEntre?.[e.clave]
  const lista = new Set(previa && previa.length > 0 ? previa : e.ids)
  for (const id of e.ids) {
    const esta = e.marcadas.includes(id)
    if (esta === e.antes.includes(id)) continue
    if (esta && precioSuyo(e.datosDe(id))) {
      preguntar.push(id)
      continue
    }
    cambios[id] = e.ahora
    if (esta) lista.add(id)
    else lista.delete(id)
  }
  return { lista: e.ids.filter((id) => lista.has(id)), cambios, preguntar }
}

/** Los alojamientos propios (de quien no puede cambiar el viaje). */
export const hotelesPropios = (docs: readonly DocumentoGuardado[]): { personaId: string; hotel: HotelPropio }[] =>
  docs.flatMap((d) => (d.tipo === 'alojamiento' && d.refId === REF_HOTEL_PROPIO && d.datos?.hotel ? [{ personaId: d.clave, hotel: d.datos.hotel }] : []))

export interface SitioConGente {
  clave: string
  nombre: string
  ids: string[]
  nochesIso: string[]
}

const coinciden = (a: readonly string[], b: readonly string[]) => a.some((n) => b.includes(n))

/** (§2) Bajo un hotel: quién no está en él y tiene OTRO alojamiento que coincide con esas noches. Sin nada esas noches, no sale. */
export function enOtroSitio(este: SitioConGente, sitios: readonly SitioConGente[], yoId: string | null): { nombre: string; ids: string[] }[] {
  const salida: { nombre: string; ids: string[] }[] = []
  for (const s of sitios) {
    if (s.clave === este.clave || !coinciden(s.nochesIso, este.nochesIso)) continue
    const ids = s.ids.filter((id) => id !== yoId && !este.ids.includes(id))
    if (ids.length === 0) continue
    const ya = salida.find((x) => x.nombre === s.nombre)
    if (ya) ya.ids = [...new Set([...ya.ids, ...ids])]
    else salida.push({ nombre: s.nombre, ids })
  }
  return salida
}

/** Quien no está en NINGÚN alojamiento del viaje. */
export const sinNingunSitio = (ids: readonly string[], sitios: readonly { ids: readonly string[] }[]): string[] => ids.filter((id) => !sitios.some((s) => s.ids.includes(id)))

/** «¿Quién…?» de una reserva nueva: los que aún no van en ninguna otra esas fechas; si todos van ya en alguna (un cambio de hotel), todos. */
export function marcadasDeUnaNueva(ids: readonly string[], otrasQueCoinciden: readonly { ids: readonly string[] }[]): string[] {
  const libres = sinNingunSitio(ids, otrasQueCoinciden)
  return libres.length > 0 ? libres : [...ids]
}

export interface ReservaConFechas {
  clave: string
  nombre: string
  ids: string[]
  /** `YYYY-MM-DD`: entrada o recogida. */
  inicio: string | null
  /** `YYYY-MM-DD`: salida o devolución. */
  fin: string | null
}

/**
 * (§3 y §4) «¿Te fuiste antes?» / «¿Lo devolviste antes?»: la vieja que se pisa con la nueva y que habría que acortar al día en que empieza la nueva. Solo si la nueva empieza DENTRO de la vieja y acaba el mismo día o después
 * (si queda en medio, solo el aviso de siempre), yo voy en las dos y nadie de la vieja se queda fuera de la nueva (acortarla le quitaría días).
 */
export function laQueSeAcorta(nueva: ReservaConFechas, viejas: readonly ReservaConFechas[], yoId: string | null, hayGrupo: boolean): ReservaConFechas | null {
  if (!nueva.inicio || !nueva.fin) return null
  return (
    viejas.find((v) => {
      if (v.clave === nueva.clave || !v.inicio || !v.fin) return false
      if (!(v.inicio < (nueva.inicio as string) && (nueva.inicio as string) < v.fin && (nueva.fin as string) >= v.fin)) return false
      if (!hayGrupo) return true
      return Boolean(yoId) && v.ids.includes(yoId!) && nueva.ids.includes(yoId!) && v.ids.every((id) => nueva.ids.includes(id))
    }) ?? null
  )
}

/**
 * (V129r §2, respuesta a V129g) Quien dijo [Sí, voy en el coche] paga el coche SIEMPRE, tenga el permiso que tenga (también «Recomendar», que no puede cambiar la lista del viaje: su «sí» está en SU fila).
 * Se añaden a «entre quién» del coche, sin tocar lo guardado. Quien lo compró aparte (su fila lleva precio) no entra en el reparto del grupo. Los niños no pagan (eso ya lo hace el reparto).
 */
export function conLosDelCoche(cuentasEntre: Record<string, string[]> | undefined, docs: readonly DocumentoGuardado[] | null | undefined, coches: readonly ({ id?: string } | null | undefined)[], quienVaEn?: Record<string, Record<string, string>>): Record<string, string[]> | undefined {
  if (!cuentasEntre || !docs?.length) return cuentasEntre
  let out = cuentasEntre
  coches.forEach((coche, i) => {
    if (!coche) return
    const clave = claveDeCoche(coche, i)
    const lista = out[clave]
    if (!lista?.length) return
    const ref = coche.id ?? 'coche'
    const mas = docs.filter((d) => d.tipo === 'coche' && d.refId === ref && d.datos?.respuesta?.va === true && !d.datos?.precio && !lista.includes(d.clave)
      // (V131a §10) Si DESPUÉS de su «sí» se le ha desmarcado en «¿Quién va?», manda eso: deja de pagar.
      && !((quienVaEn?.[clave]?.[d.clave] ?? '') > (d.datos.respuesta.en ?? ''))).map((d) => d.clave)
    if (mas.length > 0) out = { ...out, [clave]: [...lista, ...mas] }
  })
  return out
}
