import type { DayPlan, Route } from './types'
import type { GeneralBooking } from './readiness'
import { dayOnDate } from './bookings'

/**
 * (V106c) LOS COCHES DE ALQUILER DEL VIAJE: la lista de coches (el primero va en `rentalVehicleBooking`, los demás en `otrosCoches`; los viajes de antes, con uno solo, se leen igual) y, en un destino SIN coche
 * (Roma), lo que sale en DÍAS: el día de recogida «Recoges el coche · aeropuerto · 10:00» y el de devolución «Devuelves el coche · aeropuerto · antes de las 17:00», a su hora. La ruta NO pasa a ir en coche.
 * En un destino de coche (Lanzarote) DÍAS ya cuenta la recogida y la devolución en su sitio (la llegada y la vuelta): no se repite. Pura (sin React ni peticiones).
 */

export const listaDeCoches = (principal: GeneralBooking | null | undefined, otros: readonly GeneralBooking[] | null | undefined): GeneralBooking[] => [...(principal ? [principal] : []), ...(otros ?? [])]

export interface EventoDeCoche {
  /** Único por coche y por tipo (también el `data-stop-id` para bajar hasta él). */
  id: string
  tipo: 'recoge' | 'devuelve'
  /** El día en que ocurre (AAAA-MM-DD). */
  iso: string
  /** `HH:MM` o null si no se sabe. */
  hora: string | null
  lugar: string | null
  /** Qué coche de la lista (0 = el primero). */
  indice: number
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/

/** Los dos momentos de cada coche con fecha. Sin fecha buena, ese momento no sale. */
export function eventosDeCoche(coches: readonly GeneralBooking[]): EventoDeCoche[] {
  return coches.flatMap((c, indice) => {
    const base = c.id ?? `coche-${indice + 1}`
    const fuera: EventoDeCoche[] = []
    if (FECHA.test(c.startDate ?? '')) fuera.push({ id: `${base}-recoge`, tipo: 'recoge', iso: c.startDate, hora: c.horaRecogida || null, lugar: c.lugarRecogida?.trim() || null, indice })
    if (FECHA.test(c.endDate ?? '')) fuera.push({ id: `${base}-devuelve`, tipo: 'devuelve', iso: c.endDate, hora: c.horaDevolucion || null, lugar: c.lugarDevolucion?.trim() || null, indice })
    return fuera
  })
}

/** Los de un día, por hora (el que no tiene hora: la recogida va la primera y la devolución la última). */
export function eventosDeCocheDelDia(route: Route, coches: readonly GeneralBooking[], day: DayPlan): EventoDeCoche[] {
  const clave = (e: EventoDeCoche) => e.hora ?? (e.tipo === 'recoge' ? '00:00' : '23:59')
  return eventosDeCoche(coches)
    .filter((e) => dayOnDate(route, e.iso)?.id === day.id)
    .sort((a, b) => clave(a).localeCompare(clave(b)))
}

/** «Recoges el coche · aeropuerto · 10:00» / «Devuelves el coche · aeropuerto · antes de las 17:00». Lo que no se sabe, no se dice. */
export function textoDeEventoDeCoche(e: Pick<EventoDeCoche, 'tipo' | 'hora' | 'lugar'>): string {
  return e.tipo === 'recoge'
    ? ['Recoges el coche', e.lugar, e.hora].filter(Boolean).join(' · ')
    : ['Devuelves el coche', e.lugar, e.hora ? `antes de las ${e.hora}` : null].filter(Boolean).join(' · ')
}

/** La hora de un evento en minutos (para ponerlo en su sitio del día); sin hora, la recogida al principio y la devolución al final. */
export function minutosDeEventoDeCoche(e: Pick<EventoDeCoche, 'tipo' | 'hora'>): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(e.hora ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : e.tipo === 'recoge' ? 0 : 24 * 60 - 1
}
