/**
 * (V129b §1) QUIEN SE QUITA DE UNA ENTRADA O EXCURSIÓN. Quien solo recomienda no puede cambiar el viaje: su «ya no voy» se guarda en SU fila de `documentos_de_entrada`
 * (`datos.respuesta.va = false`, con `para` = todas las cuentas del viaje para que la lean). Sin migración: es la misma forma que ya usan los vuelos y el alojamiento.
 * Todos los móviles quitan a esa persona de «¿Quién va?»; quien puede editar, además, lo guarda en el viaje. Si quien guarda el viaje la vuelve a marcar después
 * (`route.quienVaEn`), manda lo último. 0 consultas nuevas: las filas son las que ya se piden.
 */
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import type { Reservation } from './bookings'
import type { DocumentoGuardado } from './entradasPorPersona'
import { idsIncluidos } from './reservasGrupo'
import { claveDeCoche } from './reservaEnGrupo'
import { claveDeAlojamiento, haDichoQueNoA, vaEnLaClave } from './reservaCompartida'
import { haDichoQueNo } from './vuelosDelGrupo'
import type { Persona } from '../store/useViajeCompartido'
import type { Route } from './types'

export type TipoDeVisita = 'entrada' | 'excursion'
export const claveDeVisita = (tipo: TipoDeVisita, refId: string): string => `${tipo}:${refId}`

const tipoDe = (r: Pick<Reservation, 'kind'>): TipoDeVisita | null => (r.kind === 'entrada' ? 'entrada' : r.kind === 'excursion' ? 'excursion' : null)

/** ¿Ha dicho esta persona que ya no va (y nadie la ha vuelto a marcar después)? */
export function seFue(route: Pick<Route, 'quienVaEn'> | null | undefined, docs: readonly DocumentoGuardado[], tipo: TipoDeVisita, refId: string, id: string): boolean {
  const r = docs.find((d) => d.tipo === tipo && d.refId === refId && d.clave === id)?.datos?.respuesta
  return Boolean(r && r.va === false && r.en >= (route?.quienVaEn?.[claveDeVisita(tipo, refId)]?.[id] ?? ''))
}

/** La reserva sin quienes se han quitado. `null`: ya no va nadie. La misma reserva (sin copiar) si no se ha ido nadie. */
export function sinLosQueSeFueron(reserva: Reservation, gente: readonly Persona[], docs: readonly DocumentoGuardado[], route: Pick<Route, 'quienVaEn'> | null | undefined): Reservation | null {
  const tipo = tipoDe(reserva)
  if (!tipo || gente.length < 2) return reserva
  const van = idsIncluidos(reserva, gente)
  const quedan = van.filter((id) => !seFue(route, docs, tipo, reserva.refId, id))
  if (quedan.length === van.length) return reserva
  if (quedan.length === 0) return null
  return { ...reserva, paraQuien: quedan, pagadoPor: reserva.pagadoPor?.filter((id) => quedan.includes(id)) ?? null }
}

/** Quien guarda el viaje vuelve a marcar a alguien que se había quitado: desde ahora manda eso. */
export function marcarQueVuelven(tipo: TipoDeVisita, refId: string, ids: readonly string[]): void {
  const { route } = useRouteStore.getState()
  const { docs } = useDocumentosDeEntrada.getState()
  const vuelven = ids.filter((id) => seFue(route, docs, tipo, refId, id))
  if (vuelven.length === 0) return
  const en = new Date().toISOString()
  useRouteStore.getState().setQuienVaEn(claveDeVisita(tipo, refId), Object.fromEntries(vuelven.map((id) => [id, en])))
}

const DE_TRANSPORTE = ['vuelo', 'tren', 'bus', 'ferry']

/** (V129v) Vuelo (tren, autobús, ferry) y alojamiento: quien ha dicho en SU fila que ya no va sale también de la cuenta, en todos los móviles (como si la hubieran desmarcado en «¿Quién va?»). */
function aplicarVuelosYHoteles(todas: string[]): void {
  const { route } = useRouteStore.getState()
  const { docs, tripId } = useDocumentosDeEntrada.getState()
  // Las filas que hay en memoria pueden ser todavía las del viaje de antes.
  if (!route || (tripId !== route.id && tripId !== useSyncStore.getState().activeTripId)) return
  const sigue = (kind: 'arrival' | 'departure') => (id: string) => !haDichoQueNo(route, kind, id, docs.find((d) => DE_TRANSPORTE.includes(d.tipo) && d.refId === kind && d.clave === id)?.datos)
  const ida = route.cuentasEntre?.llegada ?? todas
  const vuelta = route.cuentasEntre?.vuelta ?? ida
  const enIda = ida.filter(sigue('arrival'))
  const enVuelta = vuelta.filter(sigue('departure'))
  const { setCuentasEntre } = useRouteStore.getState()
  // La vuelta sin lista propia hereda la de la ida: se le pone la suya para que no cambie sola.
  if (enVuelta.length > 0 && (enVuelta.length < vuelta.length || (enIda.length < ida.length && !route.cuentasEntre?.vuelta))) setCuentasEntre('vuelta', enVuelta)
  if (enIda.length > 0 && enIda.length < ida.length) setCuentasEntre('llegada', enIda)
  for (const ref of new Set(docs.filter((d) => d.tipo === 'alojamiento' && d.datos?.respuesta?.va === false).map((d) => d.refId))) {
    const clave = claveDeAlojamiento(ref)
    const lista = useRouteStore.getState().route?.cuentasEntre?.[clave] ?? todas
    const quedan = lista.filter((id) => !haDichoQueNoA(route, clave, id, docs.find((d) => d.tipo === 'alojamiento' && d.refId === ref && d.clave === id)?.datos))
    if (quedan.length > 0 && quedan.length < lista.length) setCuentasEntre(clave, quedan)
  }
}

function aplicar(): void {
  const gente = useViajeCompartido.getState().gente
  const { docs } = useDocumentosDeEntrada.getState()
  const { route, reservations } = useRouteStore.getState()
  if (!route || gente.length < 2 || docs.length === 0) return
  // El coche: quien ha dicho que no sale también de la cuenta (el dinero se reparte entre quienes quedan).
  const { rentalVehicleBooking, otrosCoches } = useRouteStore.getState()
  const todas = gente.map((p) => p.id)
  aplicarVuelosYHoteles(todas)
  for (const [i, coche] of [rentalVehicleBooking, ...otrosCoches].entries()) {
    if (!coche) continue
    const clave = claveDeCoche(coche, i)
    const ref = coche.id ?? 'coche'
    const lista = useRouteStore.getState().route?.cuentasEntre?.[clave] ?? todas
    const quedan = lista.filter((id) => vaEnLaClave(route, clave, id, docs.find((d) => d.tipo === 'coche' && d.refId === ref && d.clave === id)?.datos))
    if (quedan.length > 0 && quedan.length < lista.length) useRouteStore.getState().setCuentasEntre(clave, quedan)
  }
  let cambia = false
  const nuevas: Reservation[] = []
  for (const r of reservations) {
    const limpia = sinLosQueSeFueron(r, gente, docs, route)
    if (limpia !== r) cambia = true
    if (limpia) nuevas.push(limpia)
  }
  if (cambia) useRouteStore.setState({ reservations: nuevas })
}

let iniciado = false
/** Se engancha una vez: al llegar filas nuevas o cambiar las reservas. Va en el siguiente turno para que [Deshacer] pueda devolver antes la fila y la reserva a la vez. */
export function iniciarQuienSeFue(): void {
  if (iniciado) return
  iniciado = true
  let pendiente = 0
  const pedir = () => {
    window.clearTimeout(pendiente)
    pendiente = window.setTimeout(aplicar, 0)
  }
  useDocumentosDeEntrada.subscribe((s, a) => {
    if (s.docs !== a.docs) pedir()
  })
  useRouteStore.subscribe((s, a) => {
    if (s.reservations !== a.reservations || s.route?.cuentasEntre !== a.route?.cuentasEntre) pedir()
  })
  useViajeCompartido.subscribe((s, a) => {
    if (s.gente !== a.gente) pedir()
  })
  pedir()
}
