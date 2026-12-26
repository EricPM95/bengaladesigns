import { tripModes } from './arrivalReturn'
import { tipoDeTransporte } from './billetesDelGrupo'
import type { TipoDeTransporteCompartido } from './entradasPorPersona'
import type { Route } from './types'

/** El tipo de fila (vuelo, tren, bus, ferry) del tramo de un viaje. */
export const vaEnElVuelo = (route: Route, kind: 'arrival' | 'departure'): TipoDeTransporteCompartido => {
  const modo = kind === 'arrival' ? tripModes(route).arrival : tripModes(route).departure
  return tipoDeTransporte(modo === 'coche' ? 'avion' : modo) ?? 'vuelo'
}
