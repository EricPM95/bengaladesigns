import { yaLlegoACasa } from './finDelViaje'
import { useMemo } from 'react'
import lugaresDeExcursion from '../../data/destinos/lugares_de_excursion.json'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { todayIso } from './dateRange'
import { viajesDelPerfil, type ResumenViaje } from './viajesPerfil'
import { resumenYaSalio, viajeCerrado } from './cierreDelViaje'
import {
  faltanParaLaVuelta,
  fraccionDeVuelta,
  kmTotales,
  paradasVistasDeLaRuta,
  metasConseguidas,
  METAS_VUELTA,
  recorridosDe,
  siguienteMeta,
  textoDeKm,
  viajesDeLaVuelta,
  VUELTA_COMPLETA_KM,
} from '../../shared/logros/kilometros.js'

/**
 * (V83) «LA VUELTA AL MUNDO» en la app: de los viajes guardados en este dispositivo salen los kilómetros, los recorridos y las metas. La CUENTA es una sola y está en `shared/logros/kilometros.js`
 * (la usa también el servidor para el logro): cada viaje ACABADO (V86b) suma origen → destino(s) → origen en línea recta; un recorrido repetido suma las dos veces; los viajes sin empezar y los borrados no cuentan.
 * No pregunta nada a Supabase: solo mira los viajes que ya están en el móvil (cada vez que cambian), así que no gasta datos.
 */
export interface PuntoDelMundo {
  nombre: string
  lat: number
  lng: number
}
export interface Recorrido {
  nombre: string
  origen: PuntoDelMundo
  destinos: { ciudad: string; lat: number; lng: number }[]
  viajes: number
  km: number
}
export interface ViajeDeLaVuelta {
  id: string
  origen: PuntoDelMundo
  destinos: { ciudad: string; lat: number; lng: number }[]
  km: number
  inicio: string
}
export interface LaVuelta {
  /** (V86b) Los países (iso, en minúsculas) de los viajes que cuentan: la bola los pinta del mismo color que el mapa del pasaporte. */
  paises: string[]
  /** Los viajes que cuentan (los empezados), en el orden en que empezaron. */
  viajes: ViajeDeLaVuelta[]
  /** Una fila por recorrido distinto, de más km a menos. */
  recorridos: Recorrido[]
  km: number
  /** De 0 a 1 (sin pasarse). */
  fraccion: number
  /** Las metas ya conseguidas con esos km. */
  conseguidas: { km: number; nombre: string }[]
  siguiente: { km: number; nombre: string; faltan: number } | null
  faltanParaLaVuelta: number
}

export const METAS = METAS_VUELTA as { km: number; nombre: string }[]
export const KM_DE_LA_VUELTA = VUELTA_COMPLETA_KM as number
export const textoKm = textoDeKm as (km: number) => string

/** Pura: la vuelta al mundo de una lista de viajes (los del Perfil) en el día `hoyIso`. */
export function vueltaDeLosViajes(viajes: (Pick<ResumenViaje, 'id' | 'route'> & { cerrado?: boolean; paises?: string[] })[], hoyIso: string = todayIso()): LaVuelta {
  // (V90) Los destinos visitados en una excursión de un día suman como un recorrido más (Roma → Florencia).
  const cuentan = viajesDeLaVuelta(viajes.map((v) => ({ ...v, paradasVistas: paradasVistasDeLaRuta(v.route) })), hoyIso, lugaresDeExcursion) as ViajeDeLaVuelta[]
  const km = kmTotales(cuentan) as number
  const ids = new Set(cuentan.map((c) => c.id))
  return {
    paises: [...new Set(viajes.filter((v) => ids.has(v.id)).flatMap((v) => v.paises ?? []))],
    viajes: cuentan,
    recorridos: recorridosDe(cuentan) as Recorrido[],
    km,
    fraccion: fraccionDeVuelta(km) as number,
    conseguidas: metasConseguidas(km) as { km: number; nombre: string }[],
    siguiente: siguienteMeta(km) as LaVuelta['siguiente'],
    faltanParaLaVuelta: faltanParaLaVuelta(km) as number,
  }
}

/** La vuelta al mundo de los viajes de este dispositivo (la usan la tarjeta del Perfil y la pantalla grande). */
export function useLaVuelta(viajes?: ResumenViaje[]): LaVuelta {
  const rutaAbierta = useRouteStore((s) => s.route)
  const guardados = useSyncStore((s) => s.savedTrips)
  // (V86b) Cuentan los viajes ACABADOS: su último día ya pasó o la persona los cerró (o salió su resumen).
  return useMemo(() => vueltaDeLosViajes((viajes ?? viajesDelPerfil(guardados ?? [], rutaAbierta)).map((v) => ({ id: v.id, route: v.route, paises: 'paises' in v ? (v as ResumenViaje).paises : [], cerrado: viajeCerrado(v.id) || resumenYaSalio(v.id) || yaLlegoACasa(v.route) }))), [viajes, guardados, rutaAbierta])
}
