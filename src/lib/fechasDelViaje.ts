import { cambianLasFechas, faseDelViaje, fechasBloqueadas, inicioFijo, MENSAJE_FECHAS_BLOQUEADAS, MENSAJE_INICIO_FIJO, puedeAnadirDia, puedeGuardarFechas, puedeQuitarDia } from '../../shared/viaje/fechasDelViaje.js'
import { fechaDelDia, hoyDelViaje } from './diasPasados'
import { resumenYaSalio, viajeCerrado } from './marcasDeCierre'
import { yaLlegoACasa } from './finDelViaje'
import { modoPruebasActivo } from '../store/useModoPruebas'
import type { DateRange, Route } from './types'

/**
 * (P2b, 3; P2c) Las fechas del viaje en la app: la regla es la de `shared/viaje/fechasDelViaje.js` (la misma de la base de datos, migración 0096); aquí solo se le dan el «hoy» del destino (o el simulado del
 * modo de pruebas), si el viaje está cerrado a mano en este móvil y el modo. Antes del viaje, todo libre; durante, el día de empezar fijo, añadir sí y quitar solo días futuros; acabado, nada.
 * El administrador con el «Modo viajes de prueba», todo. Consultas a Supabase: ninguna.
 */
export { cambianLasFechas, MENSAJE_FECHAS_BLOQUEADAS, MENSAJE_INICIO_FIJO, puedeGuardarFechas }

function datos(route: Route, simuladaIso?: string | null) {
  return { inicio: route.answers?.dateRange?.start, fin: route.answers?.dateRange?.end, hoy: hoyDelViaje(route, simuladaIso), cerrado: viajeCerrado(route.id) || resumenYaSalio(route.id) || yaLlegoACasa(route, simuladaIso) }
}

export type FaseDelViaje = 'sin_fechas' | 'antes' | 'durante' | 'acabado'
export const faseDeEsteViaje = (route: Route | null | undefined, simuladaIso?: string | null): FaseDelViaje => (route ? (faseDelViaje(datos(route, simuladaIso)) as FaseDelViaje) : 'sin_fechas')

/** ¿No se pueden cambiar las fechas de este viaje de ninguna manera? (acabado y sin el modo de pruebas). Sin viaje o sin fechas, no. */
export function fechasDelViajeBloqueadas(route: Route | null | undefined, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): boolean {
  if (!route) return false
  return fechasBloqueadas({ ...datos(route, simuladaIso), modoPruebas })
}

/** ¿El viaje está en marcha y solo se puede mover la vuelta? */
export function inicioDelViajeFijo(route: Route | null | undefined, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): boolean {
  if (!route) return false
  return inicioFijo({ ...datos(route, simuladaIso), modoPruebas })
}

/** ¿Este cambio de fechas de un viaje abierto se puede guardar? */
export function puedeCambiarLasFechas(route: Route | null | undefined, nuevo: DateRange | undefined, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): boolean {
  if (!route) return false
  const d = datos(route, simuladaIso)
  return puedeGuardarFechas({ anterior: route.answers?.dateRange ?? null, nuevo: nuevo ?? null, hoy: d.hoy, cerrado: d.cerrado, modoPruebas }).ok
}

/** ¿Se puede añadir un día a este viaje? (no, con el viaje acabado) */
export function sePuedeAnadirUnDia(route: Route | null | undefined, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): boolean {
  if (!route) return false
  return puedeAnadirDia({ fase: faseDeEsteViaje(route, simuladaIso), modoPruebas })
}

/** ¿Se puede quitar este día? Antes del viaje, sí; durante, solo los futuros; acabado, ninguno. */
export function sePuedeQuitarElDia(route: Route | null | undefined, dayId: string, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): boolean {
  const day = route?.days.find((d) => d.id === dayId)
  if (!route || !day) return false
  return puedeQuitarDia({ fase: faseDeEsteViaje(route, simuladaIso), fechaDelDia: fechaDelDia(route, day.dayNumber), hoy: hoyDelViaje(route, simuladaIso), modoPruebas })
}

/** LOS DÍAS QUE NO SE TOCAN al añadir o quitar días: durante el viaje, los pasados y hoy; acabado, todos. Antes, sin fechas o con el modo de pruebas, ninguno. Son siempre los primeros del viaje. */
export function diasIntocables(route: Route | null | undefined, simuladaIso?: string | null, modoPruebas: boolean = modoPruebasActivo()): Set<string> {
  const salida = new Set<string>()
  if (!route || modoPruebas) return salida
  const fase = faseDeEsteViaje(route, simuladaIso)
  if (fase !== 'durante' && fase !== 'acabado') return salida
  const hoy = hoyDelViaje(route, simuladaIso)
  for (const day of route.days) {
    const fecha = fechaDelDia(route, day.dayNumber)
    if (fase === 'acabado' || (fecha && fecha <= hoy)) salida.add(day.id)
  }
  return salida
}
