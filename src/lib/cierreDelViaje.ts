import { useSyncExternalStore } from 'react'
import { useMomentosUI } from '../components/logros/momentos/useMomentosUI'
import { useLogrosStore } from '../store/useLogrosStore'
import { llamar, logrosActivos, type RespuestaDeHecho } from './logros'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { viajesDelPerfil } from './viajesPerfil'
import { todayIso } from './dateRange'
import { kmAlCerrar } from './vueltaDelViaje'

/**
 * (V79, apartado 1; Design «La vuelta en HOY», VL6) «CERRAR MI VIAJE» Y EL RESUMEN QUE SALE UNA SOLA VEZ.
 *  · [Cerrar mi viaje] (la tarjeta de debajo de la del vuelo, ya en el aeropuerto): abre el resumen del viaje y HOY pasa a «después» (`HoyDespuesV2`). No se borra NADA del viaje: solo se apunta, en este móvil, que
 *    la persona lo ha cerrado (`trazo:hoy:viaje-cerrado:<viaje>`).
 *  · Si no lo pulsa, el resumen sale solo, UNA vez (V74): 2 horas después de «Ya en el aeropuerto» (el minuto que apunta la tarjeta de la vuelta en `trazo:hoy:enaeropuerto:<viaje>:<día>`) o, si no pasó por ahí,
 *    2 horas después de la hora del vuelo de vuelta (`hoyYaEsDespues`).
 *  · «Una vez» = por viaje, para siempre (`trazo:hoy:resumen-salio:<viaje>`, en el móvil): salga por la hora o por el botón, no vuelve a salir solo. Se vuelve a abrir a mano desde [Ver el resumen de mi viaje]
 *    (HOY después), «Tus logros» y el resumen del día.
 * (V86b) AL ACABAR EL VIAJE se cuentan sus km para «La vuelta al mundo»: antes de abrir el resumen se avisa al servidor (`POST /api/logros/viaje-acabado`) y, si con ese viaje se llega a una meta, su pantalla de logro sale
 *    JUSTO ANTES del resumen (la fila de los momentos pone la ronda antes que el resumen del viaje). Se pide UNA vez por viaje (`trazo:vuelta:acabado:<viaje>`, en el móvil).
 * (V86i) AHORA «La vuelta al mundo» sale SIEMPRE que el viaje suma km (no solo al llegar a una meta), justo antes del Resumen del viaje y UNA vez por viaje (`trazo:vuelta:pantalla:<viaje>`, en el móvil): los km salen de los viajes guardados en el móvil (`kmAlCerrar`), sin preguntar nada nuevo.
 *    Si el servidor da la meta nueva como una pantalla de logro, esa pantalla se quita de la ronda (la nueva pantalla ya enseña la medalla nueva); su EXP sigue saliendo. Con 0 km, directo al Resumen.
 * Consultas a Supabase: la de «viaje acabado», UNA vez por viaje (al cerrarlo o al salir el resumen), una carga de logros (~30-60 KB); lo demás, ninguna (todo es del móvil).
 */
const claveCerrado = (id: string) => `trazo:hoy:viaje-cerrado:${id}`
const claveSalio = (id: string) => `trazo:hoy:resumen-salio:${id}`
/** Sin almacenamiento (modo privado): se recuerda mientras la página siga abierta. */
const enMemoria = new Set<string>()
const oyentes = new Set<() => void>()

function hay(clave: string): boolean {
  try {
    return window.localStorage.getItem(clave) === 'si'
  } catch {
    return enMemoria.has(clave)
  }
}
function poner(clave: string): void {
  try {
    window.localStorage.setItem(clave, 'si')
  } catch {
    enMemoria.add(clave) // sin almacenamiento: queda en memoria
  }
}

/** ¿La persona ya pulsó [Cerrar mi viaje]? */
export const viajeCerrado = (tripId: string): boolean => hay(claveCerrado(tripId))
/** ¿El resumen del viaje ya salió solo (o al cerrar el viaje)? */
export const resumenYaSalio = (tripId: string): boolean => hay(claveSalio(tripId))

const claveAvisado = (id: string) => `trazo:vuelta:acabado:${id}`
/** Lo que se espera, como mucho, a la respuesta del servidor antes de abrir el resumen igualmente (sin cobertura, no se queda esperando). */
const ESPERA_MAXIMA_MS = 3500

/**
 * (V86b) Avisa al servidor de que el viaje ha acabado, UNA vez por viaje, y deja lo ganado (la pantalla de logro de «La vuelta al mundo») en la fila de los momentos. Espera la respuesta un máximo de 3,5 s.
 * Con los logros apagados no hace nada.
 */
export async function avisarViajeAcabado(tripId: string, cerrado: boolean): Promise<void> {
  if (!logrosActivos() || hay(claveAvisado(tripId))) return
  const pedida = llamar<RespuestaDeHecho>('/api/logros/viaje-acabado', { metodo: 'POST', cuerpo: { trip_id: tripId, cerrado } }).then((r) => {
    if (!r?.ok) return
    poner(claveAvisado(tripId))
    // (V86i) La meta nueva de «La vuelta al mundo» la enseña la pantalla nueva (con su medalla): se quita de la ronda; su EXP se queda.
    const hayPantalla = prepararLaVuelta(tripId, false)
    useLogrosStore.getState().recibir(hayPantalla ? { ...r, nuevos: (r.nuevos ?? []).filter((m) => !((m as { logro?: string }).logro === 'vuelta_al_mundo')) } : r)
  })
  await Promise.race([pedida, new Promise<void>((f) => window.setTimeout(f, ESPERA_MAXIMA_MS))])
}

/** (V86i) Los km de este viaje: si suman algo y la pantalla aún no salió para este viaje, la deja lista (`abrir`: la pone en la cola de los momentos). Devuelve si hay pantalla para este viaje (salga ahora o ya haya salido). */
const clavePantalla = (id: string) => `trazo:vuelta:pantalla:${id}`
export function prepararLaVuelta(tripId: string, abrir = true): boolean {
  try {
    const rutaAbierta = useRouteStore.getState().route
    const guardados = useSyncStore.getState().savedTrips
    const todos = viajesDelPerfil(guardados ?? [], rutaAbierta).map((v) => ({ id: v.id, route: v.route, cerrado: viajeCerrado(v.id) || resumenYaSalio(v.id) }))
    const km = kmAlCerrar(todos, tripId, todayIso())
    if (!km) return false
    if (abrir && !hay(clavePantalla(tripId))) {
      poner(clavePantalla(tripId))
      useMomentosUI.getState().abrirVueltaViaje(km)
    }
    return true
  } catch {
    return false
  }
}

/** (V86b) Abre el resumen del viaje; si con este viaje se ha ganado algo (la pantalla de logro de «La vuelta al mundo»), esa ronda pide su turno ANTES, para que salga justo antes del resumen. */
function abrirElResumenConLoGanado(tripId?: string): void {
  const ui = useMomentosUI.getState()
  if (tripId && logrosActivos()) prepararLaVuelta(tripId)
  if (useLogrosStore.getState().momentos.length > 0) ui.pedir('ronda')
  ui.abrirResumenViaje()
}

/** Lo que hace [Cerrar mi viaje]: apunta que está cerrado (HOY pasa a «después»), apunta que el resumen ya salió, cuenta los km del viaje (V86b) y abre el resumen. */
export function cerrarMiViaje(tripId: string): void {
  poner(claveCerrado(tripId))
  poner(claveSalio(tripId))
  oyentes.forEach((f) => f())
  void avisarViajeAcabado(tripId, true).finally(() => abrirElResumenConLoGanado(tripId))
}

/** El resumen que sale solo, UNA vez por viaje: si aún no había salido, se apunta y se abre (devuelve true); si ya salió, no hace nada (false). */
export function abrirElResumenUnaVez(tripId: string): boolean {
  if (resumenYaSalio(tripId)) return false
  poner(claveSalio(tripId))
  void avisarViajeAcabado(tripId, true).finally(() => abrirElResumenConLoGanado(tripId))
  return true
}

/** El estado de «viaje cerrado» como dato de React: al pulsar [Cerrar mi viaje], HOY se repinta solo. */
export function useViajeCerrado(tripId: string): boolean {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => viajeCerrado(tripId),
    () => false,
  )
}

/** Las horas que pasan desde «Ya en el aeropuerto» (o desde la hora del vuelo) hasta que sale el resumen. */
export const MINUTOS_HASTA_EL_RESUMEN = 120

/**
 * ¿HOY ya es el de «después del viaje»? Pura (la usa `HoyDuranteV2` y la prueba):
 *  · con el viaje cerrado a mano, siempre;
 *  · si no, 2 h después del minuto en que ya estabas en el aeropuerto (`enElSitioMin`) o, si no se apuntó, 2 h después de la hora del vuelo (`vueloMin`).
 */
export function hoyYaEsDespues({ cerrado, ahoraMin, enElSitioMin, vueloMin }: { cerrado: boolean; ahoraMin: number; enElSitioMin: number | null; vueloMin: number | null }): boolean {
  if (cerrado) return true
  const base = enElSitioMin ?? vueloMin
  return base != null && ahoraMin >= Math.max(base, 0) + MINUTOS_HASTA_EL_RESUMEN
}
