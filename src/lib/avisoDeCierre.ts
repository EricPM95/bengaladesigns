import { create } from 'zustand'
import { useRouteStore } from '../store/useRouteStore'
import { avisoDeCierreAlAnadir, cierraEseDia } from './cierreAlAnadir'
import { fechaDelDia } from './nombreDeDia'
import { primeraVez } from './avisosUnaVez'
import type { Stop } from './types'

/**
 * (V103k) El aviso de arriba cuando el viajero pone una parada en un día en que ese sitio cierra: UNA sola pieza para DÍAS, EXPLORAR y HOY.
 * Sale UNA vez por parada y día (la marca, en el móvil: `avisosUnaVez`) y se va solo a los 3 s. No prohíbe nada: la parada ya está puesta.
 * Sin consultas: los datos de horario van con la parada.
 */
export const useAvisoDeCierre = create<{ texto: string | null }>(() => ({ texto: null }))

export const quitarAvisoDeCierre = (): void => useAvisoDeCierre.setState({ texto: null })

/** Se llama desde la acción del viajero (añadir o mover), nunca al cargar ni al deshacer. */
export function avisarSiCierra(dayId: string, stop: Pick<Stop, 'name' | 'hoursData' | 'scheduleText' | 'hours'>): void {
  const route = useRouteStore.getState().route
  const day = route?.days.find((d) => d.id === dayId)
  if (!route || !day || !cierraEseDia(route, day.dayNumber, stop)) return
  if (!primeraVez(route.id, fechaDelDia(route, day.dayNumber) ?? String(day.dayNumber), `cierra:${stop.name}`)) return
  useAvisoDeCierre.setState({ texto: avisoDeCierreAlAnadir(route, day.dayNumber, stop.name) })
}
