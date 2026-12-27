/**
 * (V121a §3) CADA UNO, SU VUELO en DÍAS y HOY (tren, autobús y ferry igual). Quien NO va en el vuelo del viaje ve la ruta con los datos de SU vuelo (o sin vuelo, si aún no lo tiene):
 * el billete, el día de llegada y el de vuelta, «Sal hacia el aeropuerto», el fin del viaje… Es solo una VISTA: la ruta guardada (la del grupo) no se toca y nada de esto se guarda (`miVuelo` marca la copia).
 * Sin tabla ni consultas nuevas: sale de las filas de `documentos_de_entrada` que ya se sincronizan (V120c).
 */
import type { Route } from './types'
import type { DocumentoGuardado, DatosDeUnBillete } from './entradasPorPersona'
import { esDelVuelo, type Leg } from './vuelosDelGrupo'
import { tripModes } from './arrivalReturn'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'

const TIPOS = ['vuelo', 'tren', 'bus', 'ferry']

export const miFilaDelTramo = (docs: readonly DocumentoGuardado[], kind: Leg, yoId: string): DocumentoGuardado | null => docs.find((d) => d.refId === kind && d.clave === yoId && TIPOS.includes(d.tipo)) ?? null

/** `puntoDe`: el id del aeropuerto o la estación a partir de su nombre corto (sale de los datos del destino). Devuelve LA MISMA ruta si voy en el vuelo del viaje. */
export function rutaConMiVuelo(route: Route, docs: readonly DocumentoGuardado[], yoId: string | null, personas: number, puntoDe?: (kind: Leg, nombre: string) => string | null): Route {
  if (!yoId || personas < 2) return route
  let salida: Route = route
  const modos = tripModes(route)
  for (const kind of ['arrival', 'departure'] as const) {
    if (modos[kind] === 'coche') continue
    const datos: DatosDeUnBillete | undefined = miFilaDelTramo(docs, kind, yoId)?.datos
    if (esDelVuelo(route, kind, yoId, datos)) continue
    const v = datos?.vuelo ?? (datos?.otroVuelo ? { codigo: datos.numero ?? null, hora: datos.hora ?? null } : null)
    const punto = v?.punto ? (puntoDe?.(kind, v.punto) ?? null) : null
    const miVuelo = { ...(salida.miVuelo ?? {}), [kind]: true }
    salida =
      kind === 'arrival'
        ? { ...salida, miVuelo, arrivalFlightTime: v?.hora ?? null, arrivalOtraHora: v?.otraHora ?? null, arrivalCompania: v?.compania ?? null, arrivalCodigo: v?.codigo ?? null, arrivalOtroPunto: v?.otroPunto ?? null, arrivalPointId: punto ?? salida.arrivalPointId, arrivalEscalas: null, arrivalEquipaje: null, arrivalRetraso: null, planLlegada: undefined }
        : { ...salida, miVuelo, departureFlightTime: v?.hora ?? null, departureOtraHora: v?.otraHora ?? null, departureCompania: v?.compania ?? null, departureCodigo: v?.codigo ?? null, departureOtroPunto: v?.otroPunto ?? null, departurePointId: punto ?? salida.departurePointId, departureEscalas: null, departureEquipaje: null, departureRetraso: null, planVuelta: undefined }
  }
  return salida
}

/** Lo mismo, fuera de React (el fin del viaje, el resumen): solo para el viaje abierto, que es del que se conocen las filas. */
export function miRutaAhora(route: Route): Route {
  if (useRouteStore.getState().route?.id !== route.id) return route
  const tripId = useSyncStore.getState().activeTripId
  const docs = useDocumentosDeEntrada.getState()
  if (!tripId || docs.tripId !== tripId) return route
  const gente = useViajeCompartido.getState().gente
  return rutaConMiVuelo(route, docs.docs, gente.find((p) => p.esYo)?.id ?? null, gente.length)
}

/**
 * «Vuelo retrasado» en HOY de quien va aparte: la hora nueva va a SU fila (1 `upsert` de ≈ 1 KB, ≈ 5 KB con código; solo al tocar), nunca al vuelo del viaje.
 */
export function guardarMiHora(kind: Leg, hora: string): void {
  const tripId = useSyncStore.getState().activeTripId
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? null
  const docs = useDocumentosDeEntrada.getState()
  const fila = tripId && yoId && docs.tripId === tripId ? miFilaDelTramo(docs.docs, kind, yoId) : null
  if (!tripId || !fila) return
  docs.poner(tripId, { ...fila, datos: { ...fila.datos, hora, vuelo: { ...(fila.datos?.vuelo ?? {}), hora } } })
}
