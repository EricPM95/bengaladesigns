import type { Excursion, Route } from './types'
import { dayOfReservation, dayOnDate, type Reservation } from './bookings'
import type { GeneralBooking } from './readiness'
import { durationOf, shortOf, withA } from './reservationOverlaps'
import { eventosDeCoche } from './cochesDelViaje'
import { esReservaExtra } from './reservasExtra'
import { nombreDeLaExcursion, horaSinCero } from './reservasUnidas'

/**
 * (V108e; Design «Reservas sueltas en DÍAS: lápiz y aviso» B y C) «COINCIDE CON TU VISITA A…»: UNA sola función pura para DÍAS y RESERVAS que dice qué reservas YA HECHAS y con hora se pisan en el mismo día.
 *  · Una entrada o excursión reservada cuenta desde su hora hasta su hora + la duración de la visita (Coliseo 9:15 + 1 h 15 min = de 9:15 a 10:30).
 *  · Una reserva suelta (coche —recogida y devolución—, tren, autobús, ferry, «otra») cuenta en su hora (un punto).
 *  · Si la hora de una cae dentro de la otra (desde su inicio, sin contar su final), o dos tramos se cruzan, o dos puntos son la misma hora: coinciden.
 *  · NO cuentan las paradas sin reserva ni las entradas «por reservar» (sus horas son aproximadas), ni lo unido a una excursión o a la llegada y la vuelta (va dentro de ellas).
 *  · No mira si da tiempo a llegar de un sitio a otro: solo las horas. La app avisa, nunca prohíbe; el aviso se va solo al cambiar la hora o borrar la otra reserva (se calcula del estado cada vez).
 * Sin React ni peticiones.
 */
export interface ItemConHora {
  /** El id de la reserva (en un coche, el de cada momento: `<id>-recoge` / `<id>-devuelve`). */
  id: string
  clase: 'entrada' | 'excursion' | 'suelta' | 'coche'
  dayId: string
  /** Minutos desde las 00:00. */
  inicio: number
  /** Minutos del final de la visita; null en una reserva que cuenta solo en su hora. */
  fin: number | null
  hora: string
  /** «tu visita al Coliseo», «tu ferry», «tu recogida del coche»: lo que sigue a «Coincide con». */
  etiqueta: string
  esFreeTour: boolean
}

export interface Coincidencia {
  /** La OTRA reserva. */
  con: ItemConHora
}

const aMin = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** La duración de una excursión reservada, en minutos: hasta su hora de vuelta si la hay; si no, sus horas; si no, null (cuenta solo en su hora). */
function duracionDeExcursion(r: Reservation, inicio: number): number | null {
  const vuelta = aMin(r.returnTime)
  if (vuelta != null && vuelta > inicio) return vuelta - inicio
  const e = r.excursionData as Excursion | null | undefined
  const horas = e?.durationHours
  if (typeof horas === 'number' && horas > 0) return Math.round(horas * 60)
  return null
}

const NOMBRE_SUELTA: Record<string, string> = { ferry: 'tu ferry', tren: 'tu tren', bus: 'tu autobús', otra: 'tu reserva' }

/** Todas las reservas con hora del viaje, ya con su día, su inicio y su final. */
export function itemsConHora(route: Route, reservations: readonly Reservation[], coches: readonly GeneralBooking[], nombresCortos?: Record<string, string>): ItemConHora[] {
  const fuera: ItemConHora[] = []
  for (const r of reservations) {
    if (r.fueraDeRuta) continue
    const inicio = aMin(r.time)
    if (inicio == null) continue
    const day = dayOfReservation(route, r)
    if (!day) continue
    if (r.kind === 'entrada') {
      const esFreeTour = r.refId === 'Free Tour'
      const corto = shortOf(r, nombresCortos)
      const etiqueta = esFreeTour ? 'tu Free Tour' : corto ? `tu visita ${withA(corto)}` : `tu visita a ${r.name}`
      fuera.push({ id: r.id, clase: 'entrada', dayId: day.id, inicio, fin: inicio + durationOf(route, r), hora: r.time, etiqueta, esFreeTour })
    } else if (r.kind === 'excursion') {
      const d = duracionDeExcursion(r, inicio)
      fuera.push({ id: r.id, clase: 'excursion', dayId: day.id, inicio, fin: d == null ? null : inicio + d, hora: r.time, etiqueta: `tu excursión a ${nombreDeLaExcursion({ id: r.excursionId ?? r.refId, title: r.name })}`, esFreeTour: false })
    } else if (esReservaExtra(r) && !r.unidaA && !r.unidaALlegada) {
      fuera.push({ id: r.id, clase: 'suelta', dayId: day.id, inicio, fin: null, hora: r.time, etiqueta: NOMBRE_SUELTA[r.kind] ?? 'tu reserva', esFreeTour: false })
    }
  }
  for (const e of eventosDeCoche(coches)) {
    const inicio = aMin(e.hora)
    const day = dayOnDate(route, e.iso)
    if (inicio == null || !day) continue
    fuera.push({ id: e.id, clase: 'coche', dayId: day.id, inicio, fin: null, hora: e.hora as string, etiqueta: e.tipo === 'recoge' ? 'tu recogida del coche' : 'tu devolución del coche', esFreeTour: false })
  }
  return fuera
}

/** ¿Se pisan dos reservas? Dos puntos: la misma hora. Un tramo y un punto: el punto cae dentro (desde el inicio, sin el final). Dos tramos: se cruzan. */
export function sePisan(a: Pick<ItemConHora, 'inicio' | 'fin'>, b: Pick<ItemConHora, 'inicio' | 'fin'>): boolean {
  if (a.fin == null && b.fin == null) return a.inicio === b.inicio
  if (a.fin == null) return a.inicio >= b.inicio && a.inicio < (b.fin as number)
  if (b.fin == null) return b.inicio >= a.inicio && b.inicio < a.fin
  return a.inicio < b.fin && b.inicio < a.fin
}

/** Lo que coincide con cada reserva: `id` de la reserva → las otras con las que se pisa (por hora). Sin coincidencias, no sale. */
export function reservasQueCoinciden(route: Route, reservations: readonly Reservation[], coches: readonly GeneralBooking[], nombresCortos?: Record<string, string>): Map<string, Coincidencia[]> {
  const items = itemsConHora(route, reservations, coches, nombresCortos)
  const mapa = new Map<string, Coincidencia[]>()
  const anota = (id: string, con: ItemConHora) => mapa.set(id, [...(mapa.get(id) ?? []), { con }])
  const base = (id: string) => id.replace(/-(recoge|devuelve)$/, '')
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i]
      const b = items[j]
      if (a.dayId !== b.dayId || !sePisan(a, b)) continue
      // La recogida y la devolución del MISMO coche no se avisan entre sí.
      if (a.clase === 'coche' && b.clase === 'coche' && base(a.id) === base(b.id)) continue
      anota(a.id, b)
      anota(b.id, a)
    }
  }
  for (const lista of mapa.values()) lista.sort((x, y) => x.con.inicio - y.con.inicio)
  return mapa
}

/** Las coincidencias de un coche entero (su recogida y su devolución). */
export const coincidenciasDelCoche = (mapa: ReadonlyMap<string, Coincidencia[]>, idDelCoche: string): Coincidencia[] => [...(mapa.get(`${idDelCoche}-recoge`) ?? []), ...(mapa.get(`${idDelCoche}-devuelve`) ?? [])]

const h = (min: number) => horaSinCero(`${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`)

/** DÍAS (B), la franja de una reserva suelta: «Coincide con tu visita al Coliseo» y, debajo, «Entras a las 9:15 y acabas hacia las 10:30»; con otra suelta: «Coincide con tu ferry · 10:00» (sin segunda línea). */
export function textoParaDias(c: Coincidencia): { titulo: string; detalle: string | null } {
  const o = c.con
  if (o.fin == null) return { titulo: `Coincide con ${o.etiqueta} · ${horaSinCero(o.hora)}`, detalle: null }
  const entra = o.clase === 'entrada' && !o.esFreeTour
  return { titulo: `Coincide con ${o.etiqueta}`, detalle: `${entra ? 'Entras' : 'Empieza'} a las ${horaSinCero(o.hora)} y ${entra ? 'acabas' : 'acaba'} hacia las ${h(o.fin)}` }
}

/** RESERVAS (C), la línea pequeña del final de la tarjeta: «Coincide con tu visita al Coliseo (9:15)». */
export const textoParaReservas = (c: Coincidencia): string => `Coincide con ${c.con.etiqueta} (${horaSinCero(c.con.hora)})`
