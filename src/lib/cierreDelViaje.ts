import { useSyncExternalStore } from 'react'
import { useMomentosUI } from '../components/logros/momentos/useMomentosUI'
import { useLogrosStore } from '../store/useLogrosStore'
import { llamar, logrosActivos, type RespuestaDeHecho } from './logros'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { viajesDelPerfil } from './viajesPerfil'
import { todayIso } from './dateRange'
import { estadoDelPaseParaPintar } from './pago'
import { kmAlCerrar } from './vueltaDelViaje'
import { claveCerrado, claveSalio, hay, poner, resumenYaSalio, viajeCerrado } from './marcasDeCierre'
import { claveColeccionVista } from './coleccionCrece'
import { claveRecompensasVista } from '../components/logros/momentos/recompensas'
import { alCerrarElViaje } from '../components/logros/momentos/exclusivosAlFinal'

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
 * (V111f §4) ORDEN AL CERRAR EL VIAJE: resumen del viaje → pantalla grande de la vuelta al mundo → «¡Tu colección crece!» (la fila de los momentos lo ordena, `fila.ts`).
 * (V86i) AHORA «La vuelta al mundo» sale SIEMPRE que el viaje suma km (no solo al llegar a una meta), justo antes del Resumen del viaje y UNA vez por viaje (`trazo:vuelta:pantalla:<viaje>`, en el móvil): los km salen de los viajes guardados en el móvil (`kmAlCerrar`), sin preguntar nada nuevo.
 *    (V93c §4, cambia lo anterior) La meta de «La vuelta al mundo» es un logro de viajero: la pantalla de los km ya NO la quita. Orden: la de los km → si se ha cruzado una meta, la pantalla de logro de viajero de siempre (con la medalla de esa meta y su EXP) → el Resumen. Con 0 km, directo al Resumen.
 * Consultas a Supabase: la de «viaje acabado», UNA vez por viaje (al cerrarlo o al salir el resumen), una carga de logros (~30-60 KB); lo demás, ninguna (todo es del móvil).
 */
export { resumenYaSalio, viajeCerrado }
const oyentes = new Set<() => void>()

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
    // (V93c §4) Todo lo ganado se queda, también la meta de «La vuelta al mundo»: sale como logro de viajero, después de la pantalla de los km.
    // (V117b §2e) Su EXP no sale antes que el resumen: se guarda para las subidas de nivel (tras su pantalla) y para la sumada del final.
    useLogrosStore.getState().recibir({ ...r, exp: undefined })
    if (r.exp && r.exp.ganada > 0) useMomentosUI.setState({ expViaje: r.exp, nivelesViaje: (r as { secuencia?: ReturnType<typeof useMomentosUI.getState>['nivelesViaje'] }).secuencia ?? {} })
  })
  await Promise.race([pedida, new Promise<void>((f) => window.setTimeout(f, ESPERA_MAXIMA_MS))])
}

/** (V86i) Los km de este viaje: si suman algo y la pantalla aún no salió para este viaje, la deja lista (`abrir`: la pone en la cola de los momentos). Devuelve si hay pantalla para este viaje (salga ahora o ya haya salido). */
const clavePantalla = (id: string) => `trazo:vuelta:pantalla:${id}`
/** (V110d) Los km que se contaron al cerrar el viaje (en memoria): «¡Tu colección crece!» enseña EXACTAMENTE los mismos que la pantalla de los km. */
const kmDelCierre = new Map<string, { antes: number; suma: number }>()
export const kmGuardadosDe = (tripId: string) => kmDelCierre.get(tripId) ?? null
export function prepararLaVuelta(tripId: string, abrir = true): boolean {
  try {
    const rutaAbierta = useRouteStore.getState().route
    const guardados = useSyncStore.getState().savedTrips
    const todos = viajesDelPerfil(guardados ?? [], rutaAbierta).map((v) => ({ id: v.id, route: v.route, cerrado: viajeCerrado(v.id) || resumenYaSalio(v.id) }))
    const km = kmAlCerrar(todos, tripId, todayIso())
    if (!km) return false
    kmDelCierre.set(tripId, km)
    if (abrir && !hay(clavePantalla(tripId))) {
      poner(clavePantalla(tripId))
      useMomentosUI.getState().abrirVueltaViaje(km)
    }
    return true
  } catch {
    return false
  }
}

/**
 * (V97d §6) Los datos del resumen, LISTOS antes de abrirlo: se pide el estado del viaje (el que usa el resumen; la misma petición, sin duplicar: `pedirEstado` la comparte) con un tope de 4 s.
 * Si llega, el resumen abre con todo puesto; si no llega, abre igualmente y él mismo enseña la pantalla de carga y reintenta (nunca «Todavía no hay nada que enseñar»).
 * Consulta: GET /api/logros/estado, una vez por viaje al abrir el resumen (≈30-60 KB; la misma que haría el resumen).
 */
async function tenerListosLosDatos(tripId: string): Promise<void> {
  try {
    const { pedirEstado } = await import('../components/logros/momentos/api')
    await Promise.race([pedirEstado(tripId), new Promise<void>((f) => window.setTimeout(f, 4000))])
  } catch {
    /* sin datos: el resumen reintenta por su cuenta */
  }
}

/** (V97d §6) Los viajes cuyo resumen se está preparando ahora mismo: aunque lo pidan dos piezas a la vez (HOY y el botón, o dos montajes de HOY), se abre UNA vez. */
const enMarcha = new Set<string>()
/** (V110a) ¿Se está preparando ahora mismo el resumen de este viaje? (Los logros de viajero esperan: salen DESPUÉS de él.) */
export const resumenSePrepara = (tripId: string): boolean => enMarcha.has(tripId)

function abrirCuandoEstenLosDatos(tripId: string): void {
  if (enMarcha.has(tripId)) return
  enMarcha.add(tripId)
  void avisarViajeAcabado(tripId, true)
    .then(() => tenerListosLosDatos(tripId))
    .finally(() => {
      enMarcha.delete(tripId)
      abrirElResumenConLoGanado(tripId)
    })
}

/** (V86b, V111f §4) Abre el resumen del viaje. Después de él, seguidas: la pantalla grande de los km (V86i) y «¡Tu colección crece!». */
function abrirElResumenConLoGanado(tripId?: string): void {
  const ui = useMomentosUI.getState()
  if (tripId && logrosActivos()) prepararLaVuelta(tripId)
  // (V111f §4) La pantalla grande de los km NO se pide aquí: la pide el anfitrión (`useTurno`) y la fila la deja salir DESPUÉS del resumen del viaje (y antes de «¡Tu colección crece!»).
  if (useLogrosStore.getState().momentos.length > 0) ui.pedir('ronda')
  // (V113k) Los exclusivos que aún no salieron (por ejemplo, si no se usó HOY en todo el viaje) salen ANTES del resumen del viaje (la fila los pone delante), solo con pase.
  if (tripId) alCerrarElViaje(tripId)
  ui.abrirResumenViaje()
  if (tripId) useMomentosUI.setState({ secuencia: { viaje: tripId } })
  // (V117c §2) Después del resumen, «Nuevo sello en tu pasaporte» (con pase y sin él; la pantalla misma se quita si no toca).
  if (tripId && logrosActivos()) ui.abrirSello(tripId)
  // (V110a, V110d) «¡Tu colección crece!»: lo que avanza en los logros de viajero con este viaje (y la vuelta al mundo) sale en SU pantalla, DESPUÉS del resumen (la fila la pone detrás), UNA vez por viaje. Si no hay nada que enseñar, se cierra sola.
  // (V117b §2d) Sin pase no hay «¡Tu colección crece!» (sus logros son del pase).
  if (tripId && logrosActivos() && !hay(claveColeccionVista(tripId)) && estadoDelPaseParaPintar() !== 'sin') ui.abrirLogrosDeViajero(tripId)
  // (V113m) Y la ÚLTIMA de todas, solo sin pase: «Hasta N recompensas te esperan» (la pantalla misma decide si hay pase y si queda algo por ganar en su ruta; una vez por viaje).
  if (tripId && logrosActivos() && !hay(claveRecompensasVista(tripId))) ui.abrirRecompensas(tripId)
}

/** Lo que hace [Cerrar mi viaje]: apunta que está cerrado (HOY pasa a «después»), apunta que el resumen ya salió, cuenta los km del viaje (V86b) y abre el resumen. */
export function cerrarMiViaje(tripId: string): void {
  poner(claveCerrado(tripId))
  poner(claveSalio(tripId))
  oyentes.forEach((f) => f())
  abrirCuandoEstenLosDatos(tripId)
}

/** El resumen que sale solo, UNA vez por viaje: si aún no había salido, se apunta y se abre (devuelve true); si ya salió, no hace nada (false). */
export function abrirElResumenUnaVez(tripId: string): boolean {
  if (resumenYaSalio(tripId) || enMarcha.has(tripId)) return false
  poner(claveSalio(tripId))
  abrirCuandoEstenLosDatos(tripId)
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
