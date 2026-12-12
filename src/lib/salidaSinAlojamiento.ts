import datos from '../../data/destinos/salida_sin_alojamiento.json' with { type: 'json' }
import type { Coordinates, Route, Stop } from './types'
import { haversineMeters } from './distanceMock'
import { origenDelAlojamiento, zonaDeAlojamientoElegida } from './tuAlojamiento'

/**
 * (V100c, Eric) DE DÓNDE SE CUENTAN LOS MINUTOS: del alojamiento guardado; si no, de la zona («Desde Costa Teguise»); si tampoco, de la ciudad que diga el destino
 * («Desde Arrecife», en `data/destinos/salida_sin_alojamiento.json`). Un destino sin ese dato sigue como estaba («Desde el centro»). Sin consultas: va dentro de la app.
 */
export interface SalidaSinAlojamiento {
  nombre: string
  /** (V103b) El mismo punto en la tabla de coche del motor (`destination_config.zona_salida_por_defecto`). */
  zona: string
  coordinates: Coordinates
  /** La tabla en coche desde ahí: [lat, lng, minutos, km] (la del motor del destino). */
  trayectos: number[][]
}

/** La ciudad de salida del destino, SOLO si el viaje no tiene ni alojamiento ni zona; si no (o si el destino no la dice), null. */
export function salidaSinAlojamiento(route: Route, selections: Record<string, unknown>): SalidaSinAlojamiento | null {
  // (La zona elegida manda aunque su nombre aún no haya cargado: así nunca sale un momento la ciudad en lugar de la zona.)
  if (zonaDeAlojamientoElegida(route.accommodationZone) || origenDelAlojamiento(route, selections, null).tipo === 'alojamiento') return null
  return salidaPorDefecto(route.destination)
}

/** (V103b) El punto de salida por defecto del destino, tenga o no el viaje alojamiento; null si el destino no lo dice. */
export function salidaPorDefecto(destino: string): SalidaSinAlojamiento | null {
  const dato = (datos as Record<string, unknown>)[destino.trim().toLowerCase()] as { nombre: string; zona: string; lat: number; lng: number; trayectos?: number[][] } | undefined
  return dato ? { nombre: dato.nombre, zona: dato.zona, coordinates: { lat: dato.lat, lng: dato.lng }, trayectos: dato.trayectos ?? [] } : null
}

/** El punto de la tabla más cercano al sitio (a 3 km como mucho): sus minutos y km desde la ciudad de salida, o null. */
export function trayectoDesdeLaSalida(salida: SalidaSinAlojamiento, a: Coordinates): { minutos: number; km: number } | null {
  let mejor: { metros: number; fila: number[] } | null = null
  for (const fila of salida.trayectos) {
    const metros = haversineMeters({ lat: fila[0], lng: fila[1] }, a)
    if (metros <= 3000 && (!mejor || metros < mejor.metros)) mejor = { metros, fila }
  }
  return mejor ? { minutos: mejor.fila[2], km: mejor.fila[3] } : null
}

/**
 * La parada con el trayecto contado desde la ciudad de salida. El que trae del motor sale de una zona SUPUESTA (la que más coche suma ese día): no se usa.
 * Si el sitio no está en la tabla, se queda sin él y se cuenta en línea desde la ciudad.
 */
export function paradaDesdeLaSalida(salida: SalidaSinAlojamiento, parada: Stop): Stop {
  const t = trayectoDesdeLaSalida(salida, parada.coordinates)
  const aparcar = parada.trayectoCoche?.aparcar_min ?? 0
  return { ...parada, trayectoCoche: t ? ({ minutos: t.minutos, km: t.km, aparcar_min: aparcar } as Stop['trayectoCoche']) : undefined }
}
