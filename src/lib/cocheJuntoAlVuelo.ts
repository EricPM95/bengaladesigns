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

/** «30 min después» (de llegar a recoger) o «2 h 30 antes del vuelo» (de devolver a salir). Sin una de las dos horas, o si sale negativa, nada. */
export function pastillaEntre(tipo: EventoDeCoche['tipo'], horaDelCoche: string | null, horaDelViaje: string | null, palabra: string): string | null {
  const coche = minutos(horaDelCoche)
  const viaje = minutos(horaDelViaje)
  if (coche === null || viaje === null) return null
  const d = tipo === 'recoge' ? coche - viaje : viaje - coche
  if (d <= 0) return null
  return tipo === 'recoge' ? `${duracion(d)} después` : `${duracion(d)} antes del ${palabra}`
}
