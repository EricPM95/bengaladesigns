/**
 * (V125d) BORRAR UN VUELO (tren, autobús, ferry) SIN QUE QUEDE NADA DETRÁS.
 *   · [Para todos]: la ruta, el dinero y lo de CADA persona (su fila de `documentos_de_entrada` y el billete de cada móvil). Los papeles son de la reserva y se van con ella.
 *   · [Solo el mío]: todo lo mío (billete, tarjeta, asiento, mi parte) y salgo de ese vuelo. Los vuelos aparte de otras personas son suyos y no se tocan.
 * La ruta guarda CUÁNDO se borró cada tramo (`tramosBorrados`): así cada móvil tira lo suyo de antes y no lo vuelve a subir. [Deshacer] lo devuelve todo.
 * CONSULTAS A SUPABASE: ninguna propia; solo al borrar, un `delete` por fila (≈ 0 KB de bajada) y, al deshacer, un `upsert` por fila (≈ 5 KB de subida).
 */
import { vaEnElVuelo } from './quienVaEnElVuelo'
import type { DocumentoGuardado } from './entradasPorPersona'
import type { Route } from './types'
import { useAddFlowStore } from '../store/useAddFlowStore'
import { useBilleteStore, type LegDelBillete } from '../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'

const TRANSPORTE = ['vuelo', 'tren', 'bus', 'ferry']
const MARGEN_SIN_VUELO_MS = 10 * 60_000

/** ¿Es del billete del grupo de este tramo? (los vuelos aparte de alguien, no). */
export const delTramo = (d: DocumentoGuardado, kind: LegDelBillete) => TRANSPORTE.includes(d.tipo) && d.refId === kind && !d.datos?.vuelo && !d.datos?.otroVuelo

/** ¿Es de antes de borrar este tramo? */
export const anteriorAlBorrado = (route: Route | null | undefined, kind: LegDelBillete, actualizado: string | null | undefined) => {
  const sello = route?.tramosBorrados?.[kind]
  return Boolean(sello && actualizado && actualizado < sello)
}

const tramoVacio = (r: Route, kind: LegDelBillete) => (kind === 'arrival' ? !r.arrivalFlightTime && !r.arrivalCodigo && !r.arrivalCompania : !r.departureFlightTime && !r.departureCodigo && !r.departureCompania)

const CAMPOS_DE_RUTA = (kind: LegDelBillete) => {
  const p = kind === 'arrival' ? 'arrival' : 'departure'
  return [...['FlightTime', 'PointId', 'Precio', 'Codigo', 'Compania', 'OtroPunto', 'OtraHora', 'Escalas'].map((s) => `${p}${s}`), ...(kind === 'departure' ? ['departureFechaVista'] : []), 'cuentasEntre', 'quienVaEn', 'pagadoPorDe', 'enMiCuenta', 'tramosBorrados']
}

const tripActivo = () => useSyncStore.getState().activeTripId

/** Lo que hay ahora de ese tramo, para poder devolverlo. */
function foto(kind: LegDelBillete) {
  const tripId = tripActivo()
  const route = useRouteStore.getState().route
  if (tripId) {
    useDocumentosDeEntrada.getState().cargar(tripId)
    useBilleteStore.getState().cargar(tripId)
  }
  const billete = useBilleteStore.getState().datos[kind] ?? null
  const docs = useDocumentosDeEntrada.getState().docs
  const campos = Object.fromEntries(CAMPOS_DE_RUTA(kind).map((c) => [c, (route as unknown as Record<string, unknown> | null)?.[c]]))
  return { tripId, billete, docs, campos }
}

function devolver(kind: LegDelBillete, antes: ReturnType<typeof foto>, filas: DocumentoGuardado[]) {
  const route = useRouteStore.getState().route
  if (route) useRouteStore.setState({ route: { ...route, ...antes.campos } as Route })
  if (!antes.tripId) return
  if (antes.billete) useBilleteStore.getState().poner(antes.tripId, kind, antes.billete, { sinEspejo: true })
  for (const d of filas) useDocumentosDeEntrada.getState().poner(antes.tripId, d)
}

const avisar = (message: string, previous: Route | null, alDeshacer: () => void) => useAddFlowStore.setState({ toast: { message, previous, id: Date.now(), alDeshacer } })

/** [Para todos]. */
export function borrarTramoParaTodos(kind: LegDelBillete): void {
  const antes = foto(kind)
  const filas = antes.docs.filter((d) => delTramo(d, kind))
  const previa = useRouteStore.getState().route
  useRouteStore.getState().removeFlightLeg(kind)
  if (antes.tripId) {
    // Primero mi billete (si no, volvería a subirse) y después las filas de todos.
    useBilleteStore.getState().quitar(antes.tripId, kind)
    for (const d of filas) useDocumentosDeEntrada.getState().quitar(antes.tripId, d)
  }
  avisar(`${kind === 'arrival' ? 'Ida' : 'Vuelta'} quitada del viaje`, previa, () => devolver(kind, antes, filas))
}

/** [Solo el mío]: fuera lo mío y salgo del vuelo. */
export function salirDelTramo(kind: LegDelBillete): void {
  const antes = foto(kind)
  const { gente } = useViajeCompartido.getState()
  const yo = gente.find((p) => p.esYo)
  const route = useRouteStore.getState().route
  if (!yo || !antes.tripId || !route) return
  const mias = antes.docs.filter((d) => delTramo(d, kind) && d.clave === yo.id)
  const tipo = mias[0]?.tipo ?? antes.docs.find((d) => delTramo(d, kind))?.tipo ?? vaEnElVuelo(route, kind)
  useBilleteStore.getState().quitar(antes.tripId, kind)
  // Mi fila se queda solo con «no voy en este vuelo»: ni tarjeta, ni asiento, ni localizador, ni precio.
  useDocumentosDeEntrada.getState().poner(antes.tripId, {
    tipo,
    refId: kind,
    clave: yo.id,
    subidoPor: yo.id,
    para: [],
    nombre: null,
    localizador: null,
    personas: null,
    codigo: null,
    datos: { respuesta: { va: false, en: new Date().toISOString() }, seBajo: true },
  })
  if (yo.esAdmin || yo.permiso !== 'recomendar') {
    const clave = kind === 'arrival' ? 'llegada' : 'vuelta'
    const todos = gente.map((p) => p.id)
    const store = useRouteStore.getState()
    // La vuelta sin lista propia hereda la de la ida: se le copia antes para que no cambie sola.
    if (clave === 'llegada' && !route.cuentasEntre?.vuelta) store.setCuentasEntre('vuelta', route.cuentasEntre?.llegada ?? null)
    const lista = (route.cuentasEntre?.[clave] ?? (clave === 'vuelta' ? route.cuentasEntre?.llegada : undefined) ?? todos).filter((id) => id !== yo.id)
    if (lista.length > 0) store.setCuentasEntre(clave, lista)
    // (V129z §4) Si antes se quitó la pregunta de su vuelo, vuelve a salir: se ha bajado ahora.
    const ahora = useRouteStore.getState().route
    if (ahora?.preguntasQuitadas?.includes(`${clave}:${yo.id}`)) useRouteStore.setState({ route: { ...ahora, preguntasQuitadas: ahora.preguntasQuitadas.filter((x) => x !== `${clave}:${yo.id}`) } })
  }
  avisar('Has salido de este vuelo', route, () => {
    if (antes.tripId && mias.length === 0) useDocumentosDeEntrada.getState().quitar(antes.tripId, { tipo, refId: kind, clave: yo.id })
    devolver(kind, antes, mias)
  })
}

/**
 * Tira lo que se quedó colgado: lo de antes de borrar el tramo y lo de un tramo sin vuelo desde hace más de 10 minutos. Solo lo que esta persona puede borrar (lo suyo, lo que subió o, con permiso, lo de todos).
 */
export function limpiarTramosBorrados(): void {
  const tripId = tripActivo()
  const route = useRouteStore.getState().route
  if (!tripId || !route) return
  const docs = useDocumentosDeEntrada.getState()
  if (docs.tripId !== tripId) return
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  if (!yo) return
  const puedo = (d: DocumentoGuardado) => yo.esAdmin || yo.permiso === 'editar' || d.clave === yo.id || d.subidoPor === yo.id
  const viejo = (kind: LegDelBillete, actualizado: string) => anteriorAlBorrado(route, kind, actualizado) || (tramoVacio(route, kind) && Date.now() - Date.parse(actualizado) > MARGEN_SIN_VUELO_MS)
  for (const kind of ['arrival', 'departure'] as const) {
    const billetes = useBilleteStore.getState()
    billetes.cargar(tripId)
    const local = useBilleteStore.getState().datos[kind]
    if (local && viejo(kind, local.actualizado)) useBilleteStore.getState().quitar(tripId, kind)
    for (const d of useDocumentosDeEntrada.getState().docs) if (delTramo(d, kind) && viejo(kind, d.actualizado) && puedo(d)) useDocumentosDeEntrada.getState().quitar(tripId, d)
  }
}

/** Lo vigila: al llegar filas nuevas o cambiar el viaje. */
export function iniciarLimpiezaDeTramos(): void {
  let pendiente = 0
  const pedir = () => {
    window.clearTimeout(pendiente)
    pendiente = window.setTimeout(limpiarTramosBorrados, 400)
  }
  useDocumentosDeEntrada.subscribe((s, a) => { if (s.docs !== a.docs) pedir() })
  useRouteStore.subscribe((s, a) => { if (s.route?.tramosBorrados !== a.route?.tramosBorrados || Boolean(s.route) !== Boolean(a.route)) pedir() })
}
