/**
 * (V120c) VUELOS (tren, autobús, ferry): LOS CASOS RAROS. Funciones PURAS. Sin tabla ni columnas nuevas: lo de cada persona va en SU fila de `documentos_de_entrada` (`datos`, jsonb; cualquiera del viaje puede escribirla).
 *   · `route.cuentasEntre.llegada | vuelta`: quién COMPRÓ junto el billete del grupo (el dinero). La ida y la vuelta, por separado; sin lista de vuelta, la de la ida.
 *   · `datos.respuesta`: lo que la persona contestó («¿Vas en el mismo vuelo?»). `route.quienVaEn`: cuándo la marcó o desmarcó quien guarda el viaje. MANDA EL ÚLTIMO.
 *   · `datos.vuelo`: su vuelo aparte (otro vuelo). `datos.precio`: lo que costó su billete; `datos.sumado`: «lo pagué yo» (se suma al precio del grupo).
 */
import type { Route } from './types'
import type { DatosDeUnBillete, DocumentoGuardado, VueloAparte } from './entradasPorPersona'
import type { Importe } from './dinero'

export type Leg = 'arrival' | 'departure'
export const claveDeLeg = (leg: Leg): 'llegada' | 'vuelta' => (leg === 'arrival' ? 'llegada' : 'vuelta')

type RutaDeVuelos = Pick<Route, 'cuentasEntre' | 'quienVaEn'> | null | undefined

/** La lista de quien compró junto (`null` = todo el viaje, lo de antes de la V120c). */
export function listaDelVuelo(route: RutaDeVuelos, leg: Leg): string[] | null {
  const l = route?.cuentasEntre?.[claveDeLeg(leg)] ?? (leg === 'departure' ? route?.cuentasEntre?.llegada : undefined)
  return l && l.length > 0 ? l : null
}

/** (V129v §3) Quién compró la reserva: quien la pagó; sin eso, quien administra (si va en ella) o la primera persona que va. */
export function quienLoCompro(route: Pick<Route, 'pagadoPorDe'> | null | undefined, clave: string, van: readonly string[], adminId: string | null): string | null {
  return route?.pagadoPorDe?.[clave]?.[0] ?? (adminId && van.includes(adminId) ? adminId : (van[0] ?? null))
}

const cambioDe = (route: RutaDeVuelos, leg: Leg, id: string): string => route?.quienVaEn?.[claveDeLeg(leg)]?.[id] ?? ''

/** ¿Vale todavía lo que contestó ella? (nadie la ha marcado o desmarcado después). */
const respuestaQueVale = (route: RutaDeVuelos, leg: Leg, id: string, datos: DatosDeUnBillete | null | undefined) => (datos?.respuesta && datos.respuesta.en >= cambioDe(route, leg, id) ? datos.respuesta : null)

/** Tiene un vuelo aparte vigente. */
export function vaAparte(route: RutaDeVuelos, leg: Leg, id: string, datos: DatosDeUnBillete | null | undefined): boolean {
  if (!datos?.vuelo && !datos?.otroVuelo) return false
  if (respuestaQueVale(route, leg, id, datos)?.va) return false
  // (V123d §2) El vuelo que puso ELLA es suyo: nadie la saca de él marcándola en otro (para cambiar, primero lo quita con su papelera).
  if (datos.vuelo && datos.creadoPor === id) return true
  // La han marcado en el vuelo del grupo después.
  const lista = listaDelVuelo(route, leg)
  return !(cambioDe(route, leg, id) > (datos.respuesta?.en ?? '') && lista?.includes(id))
}

/** ¿Va en el vuelo del grupo? */
export function esDelVuelo(route: RutaDeVuelos, leg: Leg, id: string, datos: DatosDeUnBillete | null | undefined): boolean {
  if (vaAparte(route, leg, id, datos)) return false
  const r = respuestaQueVale(route, leg, id, datos)
  if (r) return r.va
  const lista = listaDelVuelo(route, leg)
  return !lista || lista.includes(id)
}

export const haDichoQueNo = (route: RutaDeVuelos, leg: Leg, id: string, datos: DatosDeUnBillete | null | undefined): boolean => respuestaQueVale(route, leg, id, datos)?.va === false

/** Puso lo que le costó y nadie ha dicho que lo pagara otro. */
export const precioSuyo = (datos: DatosDeUnBillete | null | undefined): boolean => Boolean(datos?.precio) && !datos?.sumado

/** Lo que sale marcado en «¿Quién va?»: los que van, menos quien puso su propio precio (no compró con los demás). */
export function marcadasEnLaHoja(route: RutaDeVuelos, leg: Leg, ids: readonly string[], datosDe: (id: string) => DatosDeUnBillete | null | undefined): string[] {
  return ids.filter((id) => esDelVuelo(route, leg, id, datosDe(id)) && !precioSuyo(datosDe(id)))
}

/**
 * (V123d §2) QUIÉN TIENE YA OTRO VUELO DE ESTE TRAMO (una persona va en UN vuelo, tren, autobús o ferry de ida y en UNO de vuelta): sale en gris en «¿Quién va?» y no se puede marcar.
 * `destino`: 'comun' (la hoja del vuelo del grupo) o las personas del vuelo aparte que se está poniendo. `comunPuesto`: el vuelo del grupo de ese tramo existe.
 */
export function conOtroVuelo(a: { route: RutaDeVuelos; leg: Leg; ids: readonly string[]; datosDe: (id: string) => DatosDeUnBillete | null | undefined; destino: 'comun' | readonly string[]; comunPuesto: boolean }): string[] {
  const { route, leg, ids, datosDe, destino, comunPuesto } = a
  const suyoAparte = (id: string) => Boolean(datosDe(id)?.vuelo) && vaAparte(route, leg, id, datosDe(id))
  if (destino === 'comun') return ids.filter(suyoAparte)
  return ids.filter((id) => !destino.includes(id) && (suyoAparte(id) || (comunPuesto && esDelVuelo(route, leg, id, datosDe(id)))))
}

/** (V123d §3) ¿Mando en este vuelo aparte? Quien lo puso; si ya no está en el viaje (o no se sabe quién fue), quienes van en él; y el administrador cuando todos van sin la app. */
export function mandaEnElAparte(a: { yoId: string | null; puestoPor: string | null | undefined; ids: readonly string[]; genteIds: readonly string[]; soyAdmin: boolean; sinApp: ReadonlySet<string> }): boolean {
  const { yoId, puestoPor, ids, genteIds, soyAdmin, sinApp } = a
  if (!yoId) return false
  if (puestoPor === yoId) return true
  if ((!puestoPor || !genteIds.includes(puestoPor)) && ids.includes(yoId)) return true
  return soyAdmin && ids.every((id) => sinApp.has(id))
}

export interface CambioDeQuienVa {
  lista: string[]
  /** Los que se han marcado o desmarcado ahora, con la hora. */
  cambios: Record<string, string>
  /** Marcadas que ya habían puesto lo que les costó: «¿Lo pagaste tú?» (no entran en la lista). */
  preguntar: string[]
}

/**
 * Al guardar «¿Quién va?». `nuevo`: el vuelo se crea ahora (la lista es la marcada y valen estas marcas, no las respuestas de antes).
 * Si no, solo cuenta lo que se ha cambiado respecto a lo que salía marcado.
 */
export function alGuardarQuienVa(entrada: { route: RutaDeVuelos; leg: Leg; ids: readonly string[]; antes: readonly string[]; marcadas: readonly string[]; datosDe: (id: string) => DatosDeUnBillete | null | undefined; nuevo: boolean; ahora: string }): CambioDeQuienVa {
  const { route, leg, ids, antes, marcadas, datosDe, nuevo, ahora } = entrada
  const preguntar: string[] = []
  const cambios: Record<string, string> = {}
  if (nuevo) {
    for (const id of ids) cambios[id] = ahora
    return { lista: ids.filter((id) => marcadas.includes(id)), cambios, preguntar }
  }
  const lista = new Set(listaDelVuelo(route, leg) ?? ids)
  for (const id of ids) {
    const esta = marcadas.includes(id)
    if (esta === antes.includes(id)) continue
    if (esta && precioSuyo(datosDe(id))) {
      preguntar.push(id)
      continue
    }
    cambios[id] = ahora
    if (esta) lista.add(id)
    else lista.delete(id)
  }
  return { lista: ids.filter((id) => lista.has(id)), cambios, preguntar }
}

export interface OtroVuelo {
  clave: string
  vuelo: VueloAparte
  ids: string[]
}

/** Los vuelos aparte de un tramo, con quién va en cada uno. */
export function otrosVuelosDe(route: RutaDeVuelos, leg: Leg, docs: readonly DocumentoGuardado[], ids: readonly string[]): OtroVuelo[] {
  const salida: OtroVuelo[] = []
  for (const id of ids) {
    const d = docs.find((x) => x.clave === id && x.refId === leg)?.datos
    if (!d || !vaAparte(route, leg, id, d)) continue
    const vuelo: VueloAparte = d.vuelo ?? { codigo: d.numero ?? null, hora: d.hora ?? null }
    const clave = `${(vuelo.codigo ?? '').replace(/\s+/g, '').toUpperCase()}|${vuelo.hora ?? ''}`
    const ya = clave === '|' ? undefined : salida.find((o) => o.clave === clave)
    if (ya) ya.ids.push(id)
    else salida.push({ clave: clave === '|' ? `${clave}${id}` : clave, vuelo, ids: [id] })
  }
  return salida
}

/** ¿Es el mismo vuelo? (mismo número; sin número, misma hora). */
export function mismoVuelo(a: { codigo?: string | null; hora?: string | null }, b: { codigo?: string | null; hora?: string | null }): boolean {
  const n = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, '').toUpperCase()
  if (n(a.codigo) && n(b.codigo)) return n(a.codigo) === n(b.codigo)
  return Boolean(a.hora) && a.hora === b.hora
}

export interface GastoDeVuelo {
  /** 'arrival' | 'departure' (billetes) o la clave `aloj-…` (V120d). */
  leg: Leg | `aloj-${string}` | `coche-${string}`
  personaId: string
  precio: Importe
  pagan: string[]
  entre: string[]
  /** «Lo pagué yo»: va sumado a la línea del vuelo del grupo, no en línea aparte. */
  sumado: boolean
}

export const esDeAlojamiento = (g: Pick<GastoDeVuelo, 'leg'>): boolean => g.leg.startsWith('aloj-')
/** (V124b §2) El coche propio de quien solo «recomienda». */
export const esDeCoche = (g: Pick<GastoDeVuelo, 'leg'>): boolean => g.leg.startsWith('coche-')

/** El dinero que está en las filas de cada persona (billetes comprados aparte y otros vuelos). */
export function gastosDeVuelos(docs: readonly DocumentoGuardado[]): GastoDeVuelo[] {
  return docs.flatMap((d): GastoDeVuelo[] => {
    const x = d.datos
    const aloj = d.tipo === 'alojamiento'
    const coche = d.tipo === 'coche' && Boolean(x?.cocheSuyo)
    if (!x?.precio || (!aloj && !coche && ((d.refId !== 'arrival' && d.refId !== 'departure') || !['vuelo', 'tren', 'bus', 'ferry'].includes(d.tipo)))) return []
    return [{ leg: aloj ? (`aloj-${d.refId}` as const) : coche ? (`coche-${d.refId}` as const) : (d.refId as Leg), personaId: d.clave, precio: x.precio, pagan: x.pagadoPor?.length ? x.pagadoPor : [d.clave], entre: x.para?.length ? x.para : [d.clave], sumado: Boolean(x.sumado) }]
  })
}

/** En una cuenta conjunta, cuando hay billetes comprados aparte, el del grupo es de los dos como los demás («A medias son 102,50 cada uno»). */
export function entreDeLosVuelos(entreDe: Record<string, string[]> | null | undefined, conjunta: boolean, gastos: readonly GastoDeVuelo[] | undefined, todos: readonly string[]): Record<string, string[]> | null | undefined {
  if (!conjunta || !gastos?.length) return entreDe
  const salida: Record<string, string[]> = { ...(entreDe ?? {}) }
  if (gastos.some((g) => !esDeAlojamiento(g) && !esDeCoche(g))) Object.assign(salida, { llegada: [...todos], vuelta: [...todos] })
  for (const g of gastos) if (esDeAlojamiento(g)) salida[g.leg] = [...todos]
  return salida
}
