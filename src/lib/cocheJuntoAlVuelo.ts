/**
 * (V130o §1) EL COCHE DE ALQUILER JUNTO AL VUELO: cuándo va enganchado al billete y qué dice la pastilla entre los dos. Puro: vale para todos los destinos y para vuelo, tren, barco y autobús.
 */
import type { EventoDeCoche } from './cochesDelViaje'

const PALABRAS_DEL_PUNTO: Record<string, RegExp> = {
  avion: /aeropuerto|aerop\.|airport|terminal|\bt[1-9]\b/,
  tren: /estacion|tren|station|termini/,
  bus: /estacion|autobus|bus/,
  ferry: /puerto de|muelle|ferry|terminal/,
}

const llano = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** ¿La recogida (o la devolución) es donde se llega (o de donde se sale)? Sin lugar escrito, sí. */
export function esEnElPuntoDelViaje(lugar: string | null, modo: string, punto: string | null | undefined): boolean {
  if (!lugar?.trim()) return true
  const l = llano(lugar)
  const nombre = llano(punto ?? '')
  return (nombre.length > 2 && (l.includes(nombre) || nombre.includes(l))) || (PALABRAS_DEL_PUNTO[modo]?.test(l) ?? false)
}

const minutos = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

const duracion = (min: number): string => (min < 60 ? `${min} min` : min % 60 === 0 ? `${min / 60} h` : `${Math.floor(min / 60)} h ${min % 60}`)

/** (V131d §1) «Muy justo»: el coche se devuelve menos de una hora antes de salir (o después de salir). */
export function vaMuyJusto(horaDelCoche: string | null, horaDelViaje: string | null): boolean {
  const coche = minutos(horaDelCoche)
  const viaje = minutos(horaDelViaje)
  return coche !== null && viaje !== null && viaje - coche < 60
}

/** (V131d §1) La pastilla del último día: «2 h 35 antes del vuelo», «Muy justo · 5 min antes del vuelo» o, sin una de las dos horas, «Antes del vuelo». */
export function pastillaDeLaVuelta(horaDelCoche: string | null, horaDelViaje: string | null, palabra: string): string {
  const coche = minutos(horaDelCoche)
  const viaje = minutos(horaDelViaje)
  if (coche === null || viaje === null) return `Antes del ${palabra}`
  const d = viaje - coche
  if (d < 0) return `Muy justo · ${duracion(-d)} después del ${palabra}`
  if (d === 0) return `Muy justo · a la vez que el ${palabra}`
  return d < 60 ? `Muy justo · ${duracion(d)} antes del ${palabra}` : `${duracion(d)} antes del ${palabra}`
}

/** (V131d §1) «Libre hasta»: lo que llegue ANTES entre la hora de salir hacia el aeropuerto y la de devolver el coche menos el trayecto (al cuarto, hacia abajo). */
export function libreHastaConElCoche(salir: string | null, horasDelCoche: (string | null)[], trayectoMin: number): string | null {
  const topes = [minutos(salir), ...horasDelCoche.map((h) => { const m = minutos(h); return m === null ? null : Math.floor((m - trayectoMin) / 15) * 15 })].filter((m): m is number => m !== null && m >= 0)
  if (!topes.length) return null
  const m = Math.min(...topes)
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

/** «30 min después» (de llegar a recoger) o «2 h 30 antes del vuelo» (de devolver a salir). Sin una de las dos horas, o si sale negativa, nada. */
export function pastillaEntre(tipo: EventoDeCoche['tipo'], horaDelCoche: string | null, horaDelViaje: string | null, palabra: string): string | null {
  const coche = minutos(horaDelCoche)
  const viaje = minutos(horaDelViaje)
  if (coche === null || viaje === null) return null
  const d = tipo === 'recoge' ? coche - viaje : viaje - coche
  if (d <= 0) return null
  return tipo === 'recoge' ? `${duracion(d)} después` : `${duracion(d)} antes del ${palabra}`
}
