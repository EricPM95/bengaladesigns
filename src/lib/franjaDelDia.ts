/**
 * (V68, apartado 4) LA FRANJA (MAÑANA / TARDE / NOCHE) DE CADA PARADA SALE DE LA HORA A LA QUE EL MOTOR LA PONE.
 *
 * La regla de DÍAS (10S10) era «antes de la comida, MAÑANA; entre la comida y la cena, TARDE; después de la cena, NOCHE»: un día de llegada tardía (aterrizas a las 17:30: sin comida, con cena)
 * no tiene comida, y lo de antes de la cena se quedaba en «MAÑANA» aunque fueran las 19:30. Ahora, además, la hora manda como SUELO: desde las 14:00 nunca es MAÑANA; desde las 20:00 es NOCHE.
 * Una sola función para la pantalla (`DayDetailPanel`) y para la comprobación por script (`scripts/destino/comprobarReorganizarV68.mjs`). Vale igual para todos los destinos.
 */
import type { DayPlan, Route, Stop } from './types'

export type FranjaDelDia = 'manana' | 'tarde' | 'noche'

/** Desde esta hora (14:00) una parada ya no es de la mañana; desde las 20:00 es de la noche. */
export const TARDE_DESDE_MIN = 14 * 60
export const NOCHE_DESDE_MIN = 20 * 60

const aMin = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** La franja mínima que da la hora de inicio de una parada: null si no hay hora (entonces manda el orden con la comida y la cena). */
export function franjaMinimaPorHora(inicioMin: number | null | undefined): FranjaDelDia | null {
  if (inicioMin == null || Number.isNaN(inicioMin)) return null
  return inicioMin >= NOCHE_DESDE_MIN ? 'noche' : inicioMin >= TARDE_DESDE_MIN ? 'tarde' : null
}

const ORDEN: FranjaDelDia[] = ['manana', 'tarde', 'noche']
export const masTardia = (a: FranjaDelDia, b: FranjaDelDia | null): FranjaDelDia => (b && ORDEN.indexOf(b) > ORDEN.indexOf(a) ? b : a)

/**
 * La franja de cada parada de un día, en el orden en que se ven: antes de la comida, MAÑANA; entre la comida y la cena, TARDE; después de la cena, NOCHE; con el suelo de la hora (arriba).
 * Pura. `hora` = la hora de la parada (puede faltar).
 */
export function franjasDelDia(day: DayPlan): { nombre: string; hora: string | null; franja: FranjaDelDia }[] {
  const comida = aMin(day.meals.find((m) => m.mealTime === 'lunch')?.time)
  const cena = aMin(day.meals.find((m) => m.mealTime === 'dinner')?.time)
  let fase: FranjaDelDia = 'manana'
  const salida: { nombre: string; hora: string | null; franja: FranjaDelDia }[] = []
  for (const stop of day.stops) {
    if (stop.isArrival || stop.isBreak) continue
    const inicio = aMin(stop.time)
    if (inicio != null) {
      if (comida != null && inicio >= comida && fase === 'manana') fase = 'tarde'
      if (cena != null && inicio >= cena) fase = 'noche'
    }
    fase = masTardia(fase, franjaMinimaPorHora(inicio))
    salida.push({ nombre: stop.name, hora: stop.time ?? null, franja: fase === 'noche' && esDeDia(stop) ? 'tarde' : fase })
  }
  return salida
}

/*
 * (V124d, Eric) LA NOCHE ES SOLO PARA EXPERIENCIAS NOCTURNAS (Trastevere de noche, atardeceres, miradores de noche…). Una parada de día NUNCA pasa a la NOCHE: la cena va detrás de la última parada de
 * día, y los viajes que ya tenían una parada de día en la NOCHE la ven en su franja. Vale para todos los destinos, para «nuestra ruta» y para «la hago yo».
 */

/** ¿Es una experiencia nocturna (puede ir en la NOCHE)? Lo dice la parada: de noche, mirador de noche o atardecer, su nombre, o una hora reservada ya de noche (Free Tour desde las 19:00; lo demás, desde las 20:00). */
export function esNocturna(stop: Stop): boolean {
  if (stop.isNightExperience || stop.isNightView || stop.isSunset) return true
  if (/(^|\s)de noche|nocturn|iluminad|atardecer/i.test(stop.name)) return true
  const hora = aMin(stop.time)
  if (stop.isFreeTour) return hora != null && hora >= 19 * 60
  return Boolean(stop.reservedId || stop.reservationTime) && hora != null && hora >= NOCHE_DESDE_MIN
}

/** Una parada DE DÍA: la que se visita. Lo de camino, las pausas, los paseos, el tiempo libre y la llegada no cuentan (se quedan donde estaban). */
export function esDeDia(stop: Stop): boolean {
  return !esNocturna(stop) && !stop.passThrough && !stop.isBreak && !stop.isZoneWalk && !stop.isFreeWalk && !stop.isFreeTime && !stop.isArrival
}

/** Detrás de qué parada va la CENA: donde le tocaba por la hora (o donde estaba guardada), pero nunca delante de una parada de día. Si el viajero la puso ahí a mano (`cenaAMano`), se respeta. */
export function posicionDeLaCena(stops: Stop[], indice: number, aMano: boolean | undefined): number {
  if (aMano) return indice
  let ultima = -1
  stops.forEach((s, i) => {
    if (esDeDia(s)) ultima = i
  })
  return Math.max(indice, ultima)
}

/**
 * LA LIMPIEZA de un viaje ya guardado: una parada de día que quedó DETRÁS de una experiencia de noche (de las que empiezan a las 19:00 o más tarde) vuelve delante de ella, y ninguna parada de día se
 * queda con la franja «noche». Nada se quita ni cambia de hora. Idempotente: devuelve la MISMA ruta si no hay nada que hacer. Sin consultas.
 */
export function conLaNocheSoloDeNoche(route: Route): Route {
  let cambio = false
  const days = route.days.map((day) => {
    const limpia = (s: Stop): Stop => (s.franja === 'noche' && esDeDia(s) ? { ...s, franja: (aMin(s.time) ?? TARDE_DESDE_MIN) < TARDE_DESDE_MIN ? 'manana' : 'tarde' } : s)
    let stops = day.stops.map(limpia)
    let cambiaEste = stops.some((s, i) => s !== day.stops[i])
    const noche = stops.findIndex((s) => s.isNightExperience && (aMin(s.time) ?? 0) >= 19 * 60)
    if (noche >= 0 && !day.cenaAMano) {
      const fuera = stops.filter((s, i) => i > noche && esDeDia(s) && !s.reservedId && !s.reservationTime && !s.isFreeTour)
      if (fuera.length > 0) {
        const resto = stops.filter((s) => !fuera.includes(s))
        const at = resto.indexOf(stops[noche])
        stops = [...resto.slice(0, at), ...fuera, ...resto.slice(at)]
        cambiaEste = true
      }
    }
    if (!cambiaEste) return day
    cambio = true
    return { ...day, stops }
  })
  return cambio ? { ...route, days } : route
}
