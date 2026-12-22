import type { Route } from './types'
import type { EstadoPase } from './paseEstado'
import { DIAS_ANTES_DE_LA_PRUEBA, diasEntre, diaYNumero } from './diaDePrueba'
import { REGALO } from '../../shared/avisos/textosDeNotificaciones.js'

/**
 * (V113j) EL REGALO DEL DÍA DE PRUEBA: cuándo hay que avisarlo y con qué palabras. Pura, salvo la marca de «ya la viste» (en el móvil, sin pedir nada a Supabase).
 *
 * Hay regalo cuando se cumple TODO: el cobro está puesto, la persona no tiene pase, su día de prueba está sin usar y es de ESTE viaje, ese día todavía no ha pasado y estamos a 3 días del viaje o menos
 * (`DIAS_ANTES_DE_LA_PRUEBA`, el mismo número que la tarjeta de HOY). El día lo elige el servidor (`elegirDiaDePrueba`): aquí solo se lee. Los textos son de `REGALO` (shared/avisos/textosDeNotificaciones.js).
 * Lo usan la ventana grande (R1/R2, `VentanaDelRegalo`) y la campana (R3, `useAppNotices`).
 */
export interface RegaloDeHoy {
  /** El día del regalo (AAAA-MM-DD). */
  fecha: string
  /** true si el regalo es el primer día del viaje («Tu primer día con HOY»); si no, «Un día con HOY». */
  primerDia: boolean
  /** «viernes 1» */
  dia: string
}

export function regaloDeHoy(p: { route: Pick<Route, 'answers'> | null | undefined; hoyIso: string; pase: EstadoPase | null; tripId: string | null }): RegaloDeHoy | null {
  const inicio = p.route?.answers?.dateRange?.start
  const pase = p.pase
  const prueba = pase?.prueba
  if (!inicio || !pase || !pase.cobro || pase.conPase || !prueba || prueba.estado !== 'pendiente' || !prueba.fecha) return null
  if (prueba.tripId && p.tripId && prueba.tripId !== p.tripId) return null
  const fecha = prueba.fecha.slice(0, 10)
  if (fecha < p.hoyIso) return null
  if (diasEntre(p.hoyIso, inicio) > DIAS_ANTES_DE_LA_PRUEBA) return null
  return { fecha, primerDia: fecha === inicio, dia: diaYNumero(fecha) }
}

/** El título corto del regalo («🎁 Te regalamos tu primer día con HOY») y la línea gris de la campana («Viernes 1, gratis y completo»). */
export const tituloDelRegalo = (r: RegaloDeHoy): string => REGALO.titulo(r.primerDia)
export const lineaDelRegalo = (r: RegaloDeHoy): string => REGALO.campana(r.dia)

/** «Ya has visto la ventana del regalo»: UNA vez por viaje, aunque se cierre sin tocar nada. Se guarda en el móvil. */
const claveVista = (tripId: string) => `trazo:regalo:ventana-vista:${tripId}`
export function ventanaDelRegaloVista(tripId: string | null): boolean {
  if (!tripId) return true
  try {
    return window.localStorage.getItem(claveVista(tripId)) === '1'
  } catch {
    return false
  }
}
export function marcarVentanaDelRegaloVista(tripId: string | null): void {
  if (!tripId) return
  try {
    window.localStorage.setItem(claveVista(tripId), '1')
  } catch {
    /* sin almacenamiento: vuelve a salir al reabrir, nada más */
  }
}
