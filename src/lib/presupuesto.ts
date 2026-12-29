import { entreDeLosVuelos, esDeAlojamiento, esDeCoche, type GastoDeVuelo } from './vuelosDelGrupo'
import { conSumado, sumadoDe } from './precioSumado'
import type { Route } from './types'
import { esTourGratis } from './tourGratis'
import type { Reservation } from './bookings'
import type { GeneralBooking, TransportBooking } from './readiness'
import type { TuAlojamiento } from './tuAlojamiento'
import { precioDeAlojamiento } from './tuAlojamiento'
import { convertir, leerImporte, precioGuardado, sumar, type Cambio, type Importe } from './dinero'
import { buildDestinationSegments } from './destinationSegments'
import { countryDisplayName } from './readiness'
import { vistaDeGasto, type GastoCompartido, type VistaDeGasto } from './gastosCompartidos'
import { tripModes } from './arrivalReturn'
import { claveDeCoche } from './reservaEnGrupo'
import { marcaDeMiCuenta } from './cuentaPersonal'
import { claveDeSeguro, esYaTengo, segurosDeLaRuta, type GastoDeSeguro } from './seguros'
import { entreDeLoDelAdmin, esSoloDe, pagadoPorOtro, reservaEsPersonalSegunModo, type LoSuyoDeCadaUno, type ModoDeLasCuentas } from './loSuyo'

/**
 * El presupuesto del viaje (Tanda 6z2): UN solo cálculo, puro, con lo que el viajero ha puesto con su precio. Nunca un número inventado: lo que no tiene precio no sale (no es un gasto de 0)
 * y el Free Tour no suma nunca (es gratis). Todo se suma en la moneda del viajero; lo que está en otra se pasa con el cambio del día y, si no hay cambio de esa moneda, sale aparte sin sumar.
 */

/** A qué hoja se vuelve al tocar una línea (la misma de siempre; en el presupuesto no se reserva nada). */
export type AbrirLinea =
  | { tipo: 'reserva'; reservationId: string }
  | { tipo: 'llegada' | 'vuelta' }
  | { tipo: 'alojamiento'; segmentDayId: string }
  | { tipo: 'transporte'; dayId: string }
  | { tipo: 'seguro'; /** (V120e) Qué seguro de la lista (0 o sin poner = el primero). */ indice?: number }
  | { tipo: 'coche'; /** (V106c) Qué coche de la lista de coches (0 o sin poner = el primero). */ indice?: number }
  | { tipo: 'esim'; pais: string }
  | { tipo: 'extra'; id: string }

export interface LineaPresupuesto {
  /** (V124g §1) Quién la ha pagado (ids), en un viaje compartido. */
  pagan?: string[]
  /** (V124g §1) Pasada a «Mi cuenta» por quien la pagó (su id): no suma en lo común ni se debe. */
  miCuenta?: string
  /** (V120c) La línea de un billete comprado aparte: su dinero sale de la fila de esa persona, no de la ruta. */
  aparte?: boolean
  /** (V120c) Lo que va sumado en la línea del vuelo del grupo y es el billete de otra persona. */
  sumado?: Importe

  id: string
  nombre: string
  /** El día («Mié 11») o el destino, bajo el nombre. */
  sub?: string
  /** Tal como lo puso el viajero, en su moneda. */
  precio: Importe
  /** Pasado a la moneda del viajero con el cambio del día; null si no hay cambio de esa moneda. */
  enMonedaViajero: Importe | null
  abrir: AbrirLinea
  /** Solo en los Extras de un viaje compartido (Tanda 10N, apartado 9): de quién es el gasto y cómo se ve (del grupo, pendiente, «solo para ti» o rechazado). Solo suma al total lo del grupo. */
  compartido?: { gastoId: string | null; vista: VistaDeGasto; autorId: string | null; pagadoPor: string[] }
  /** (Tanda 10N6 §1k) Entre quién se reparte (reservas, alojamiento, coche, vuelos de un viaje compartido); sin él, entre todos. */
  entre?: string[]
  /** (Tanda 10N6 §1k) Solo para quien lo paga: no es del grupo; sale con el candado y «Solo tú». */
  personal?: boolean
}

/** ¿Esta línea suma al total? Todo suma, salvo lo que en un viaje compartido es solo de una persona (los [Para mí], los pendientes y los rechazados): eso no cuenta para el grupo. */
export const lineaCuenta = (linea: Pick<LineaPresupuesto, 'compartido' | 'miCuenta'>): boolean => !linea.miCuenta && (!linea.compartido || linea.compartido.vista === 'grupo')

export type BloqueId = 'transporte' | 'ruta' | 'util' | 'extras'

export interface BloquePresupuesto {
  id: BloqueId
  titulo: string
  lineas: LineaPresupuesto[]
  /** La suma de lo que se puede pasar a la moneda del viajero. */
  suma: Importe
}

export interface Presupuesto {
  moneda: string
  bloques: BloquePresupuesto[]
  total: Importe
  /** Gastos en una moneda sin cambio: salen aparte, en su moneda, sin sumar. */
  sinCambio: LineaPresupuesto[]
  /** ¿Algún gasto está en otra moneda y se ha pasado con el cambio? (para la línea «Cambio aproximado del …»). */
  hayConversion: boolean
  /** (Tanda 10N6 §1k) Lo del grupo que esta persona no ve en su presupuesto (el vuelo del administrador si no va en él…): no suma aquí, pero las cuentas del grupo lo necesitan. */
  ocultas: LineaPresupuesto[]
  /** (Tanda 10N7 §1b) Solo en una cuenta conjunta: lo «Solo para mí» de quien mira (reservas, vuelos, alojamiento, gastos). Va aparte, en «Lo tuyo»; no suma en `total` (lo común). */
  loTuyo: LineaPresupuesto[]
  /** La suma de `loTuyo` en la moneda del viajero. */
  sumaLoTuyo: Importe
  /** Lo común más lo tuyo («De los dos 180 € · Lo tuyo 40 € · Total 220 €»). Sin lo tuyo, es igual que `total`. */
  totalConLoTuyo: Importe
}

/**
 * (Tanda 10N6 §1k y 0a-8) Cómo se reparte y quién mira, en un viaje compartido. Quien mira ve LO SUYO: el administrador, todo; un invitado, lo que le incluye (y lo suyo propio: su vuelo, su alojamiento, sus entradas).
 * Lo personal (solo para quien lo paga) sale con el candado y no cuenta en «Del grupo».
 */
export interface RepartoDelViaje {
  yoId: string | null
  adminId: string | null
  /** (Tanda 10N7) Cómo se llevan las cuentas: en la conjunta, lo común es todo menos lo «solo para mí», que sale aparte en «Lo tuyo». */
  modo?: ModoDeLasCuentas
  esInvitado: boolean
  todos: string[]
  /** (Tanda 10N10 §5a) Entre quién se reparte lo que no dice «entre quién»: todos, salvo si la cuenta conjunta de dos pasó a ser del grupo (entonces, esos dos). */
  porDefecto?: string[]
  entreDe?: Record<string, string[]> | null
  conVueloPropio?: ReadonlySet<string>
  conAlojamientoPropio?: ReadonlySet<string>
  /** Las entradas que ha comprado quien mira, si es invitado. */
  reservasPropias?: readonly Reservation[]
  /** Las entradas de los invitados reservadas para otras personas (las personales no llegan). */
  entradasDeInvitados?: readonly { userId: string; reservas: readonly Reservation[] }[]
  /** Su vuelo y su alojamiento, si tiene los suyos. */
  loSuyo?: LoSuyoDeCadaUno | null
}

export interface EntradaPresupuesto {
  route: Route
  reservations: Reservation[]
  accommodationSelections: Record<string, TuAlojamiento>
  transportBookings: Record<string, TransportBooking>
  insuranceBooking: GeneralBooking | null
  rentalVehicleBooking: GeneralBooking | null
  /** (V106c) Los coches de alquiler de más (el primero va en `rentalVehicleBooking`). */
  otrosCoches?: GeneralBooking[]
  esimPrecios: Record<string, Importe>
  moneda: string
  cambio: Cambio | null
  /** (10S4) Ya no condiciona los billetes: el precio del vuelo, tren, autobús y barco suma siempre, con pase y sin él. Se deja por compatibilidad. */
  pago: boolean
  /** Viaje compartido (Tanda 10N, apartado 9): los Extras salen de los gastos compartidos que veo (no de la ruta). `extrasDeLaRutaMios`: los de la ruta (anteriores a compartir) son del administrador: «solo para ti». */
  compartido?: { gastos: GastoCompartido[]; extrasDeLaRutaMios: boolean; reparto?: RepartoDelViaje; /** (V120c) Billetes comprados aparte y otros vuelos. */ vuelos?: { gastos: GastoDeVuelo[]; nombreDe: (id: string) => string }; /** (V122 §2) El seguro que ha puesto quien va invitado. */ seguros?: GastoDeSeguro[] }
}

const TITULOS: Record<BloqueId, string> = { transporte: 'Transporte y alojamiento', ruta: 'Ruta', util: 'Útil para el viaje', extras: 'Extras' }
const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
/** (10S5) La línea del billete de ida y vuelta: «Vuelo a Roma», «Tren a Roma», «Autobús a Roma», «Barco a Roma» (es el billete entero, ida y vuelta). En coche no hay billete: «Ida a Roma» como siempre. */
const NOMBRE_DEL_BILLETE: Record<string, string> = { avion: 'Vuelo', tren: 'Tren', bus: 'Autobús', ferry: 'Barco' }
function nombreDelBillete(route: Route, tramo: 'arrival' | 'departure' = 'arrival'): string {
  const siNo = tramo === 'arrival' ? 'Ida' : 'Vuelta'
  try {
    return NOMBRE_DEL_BILLETE[tripModes(route)[tramo]] ?? siNo
  } catch {
    return siNo
  }
}

/** Quién pagó una reserva, si su hoja lo apuntó. */
const pagadoresDe = (r: Reservation): string[] | null => {
  const p = (r as { pagadoPor?: unknown }).pagadoPor
  return Array.isArray(p) && p.length > 0 ? p.filter((x): x is string => typeof x === 'string') : null
}

/** (V120g §1) El billete, de dónde a dónde: «Vuelo Barcelona – Roma». Sin origen (o el mismo sitio), como antes. */
const trayecto = (nombre: string, de: string | null | undefined, a: string | null | undefined, siNo: string): string => (de?.trim() && a?.trim() && de.trim() !== a.trim() ? `${nombre} ${de.trim()} – ${a.trim()}` : siNo)

/** (10S5) «Miércoles 11»: las fechas van enteras en las listas y las tarjetas (solo los cuadrados de elegir día las llevan cortas). */
export function diaCorto(dateIso: string): string {
  const fecha = new Date(`${dateIso}T00:00:00`)
  return `${DIAS[fecha.getDay()]} ${fecha.getDate()}`
}

export function construirPresupuesto(entrada: EntradaPresupuesto): Presupuesto {
  const { route, moneda, cambio } = entrada
  const linea = (id: string, nombre: string, precio: Importe | null, abrir: AbrirLinea, sub?: string): LineaPresupuesto | null =>
    precio ? { id, nombre, sub, precio, enMonedaViajero: convertir(precio, moneda, cambio), abrir } : null
  const sinNulos = (lineas: (LineaPresupuesto | null)[]): LineaPresupuesto[] => lineas.filter((l): l is LineaPresupuesto => l !== null)

  // (Tanda 10N6 §1k y 0a-8) En un viaje compartido cada línea del administrador (y las de los invitados) sabe entre quién va: lo personal sale con el candado (y solo a su dueño), lo del grupo solo a quien incluye.
  const rep = entrada.compartido?.reparto
  const ocultas: LineaPresupuesto[] = []
  const soyAdmin = Boolean(rep && rep.adminId && rep.yoId === rep.adminId)
  const conjunta = rep?.modo === 'conjunta'
  const mio = (l: LineaPresupuesto, entre: string[]): LineaPresupuesto => ({ ...l, entre, personal: true, compartido: { gastoId: null, vista: 'mio', autorId: rep?.yoId ?? null, pagadoPor: [] } })
  /** Lo que pone el administrador, con su «entre quién»: personal (solo suyo), del grupo, o escondido a quien no va en ello. */
  const delAdmin = (l: LineaPresupuesto | null, entre: string[] | null, pagan: readonly string[] | null = l ? (route.pagadoPorDe?.[l.id] ?? null) : null): LineaPresupuesto | null => {
    if (!l || !rep) return l
    const e = entre && entre.length > 0 ? entre : (rep.porDefecto ?? rep.todos)
    // (V120g §3) Pagado por alguien para quien no es: no es personal; lo ven quien va y quien lo pagó.
    const porOtro = pagadoPorOtro(e, pagan)
    if (esSoloDe(e, rep.adminId) && !porOtro) {
      if (soyAdmin) return mio(l, e)
      ocultas.push({ ...l, entre: e })
      return null
    }
    if (rep.yoId && !e.includes(rep.yoId) && !(porOtro && pagan!.includes(rep.yoId))) { // (V114a, Eric) cada uno ve solo lo suyo también en el total: administrador o invitado
      ocultas.push({ ...l, entre: e })
      return null
    }
    return { ...l, entre: e }
  }
  const delVuelo = (id: 'llegada' | 'vuelta', l: LineaPresupuesto | null) => delAdmin(l, rep ? entreDeLoDelAdmin({ tipo: 'vuelo', clave: id, entreDe: entreDeLosVuelos(rep.entreDe, conjunta, entrada.compartido?.vuelos?.gastos, rep.porDefecto ?? rep.todos), todos: rep.porDefecto ?? rep.todos, adminId: rep.adminId, conVueloPropio: rep.conVueloPropio }) : null)

  const ciudad = route.days[0]?.city ?? route.destination
  // (V120c) «Lo pagué yo»: se suma al precio del vuelo del grupo. Los demás billetes comprados aparte, cada uno su línea, para quien le toca (en una cuenta conjunta, para los dos).
  const vuelos = entrada.compartido?.vuelos
  const sumado = sumadoDe(route, vuelos?.gastos ?? [])
  const conLoSumado = (l: LineaPresupuesto | null, aqui: boolean): LineaPresupuesto | null => (l && sumado && aqui && l.precio.currency === sumado.currency ? { ...l, precio: conSumado(l.precio, sumado)!, enMonedaViajero: convertir(conSumado(l.precio, sumado)!, moneda, cambio), sumado } : l)
  // (V120d) Lo que «pagué yo» de quien se compró su alojamiento aparte se suma a la línea de ese hotel.
  const conAlojSumado = (l: LineaPresupuesto | null): LineaPresupuesto | null => {
    const amount = (vuelos?.gastos ?? []).filter((g) => g.sumado && l && g.leg === l.id && g.precio.currency === l.precio.currency).reduce((s, g) => s + g.precio.amount, 0)
    if (!l || amount <= 0) return l
    const precio = { amount: l.precio.amount + amount, currency: l.precio.currency }
    return { ...l, precio, enMonedaViajero: convertir(precio, moneda, cambio), sumado: { amount, currency: precio.currency } }
  }
  // (V123a §1) «Lo pagué yo» va DENTRO del precio del grupo: sin precio del grupo no hay gasto (solo en otra moneda sale aparte).
  const delGrupo = route.arrivalPrecio ?? route.departurePrecio
  const monedaDelGrupo = delGrupo?.currency
  // Un total guardado a 0 es que todo lo escrito ya va sumado: esas filas siguen siendo el gasto.
  const soloLoSumado = Boolean(delGrupo) && !leerImporte(delGrupo)
  const aparte = (vuelos?.gastos ?? [])
    .filter((g) => !g.sumado || (!esDeAlojamiento(g) && Boolean(monedaDelGrupo) && (soloLoSumado || g.precio.currency !== monedaDelGrupo)))
    .map((g): LineaPresupuesto | null => {
      const dia = g.leg.slice(5)
      const l = linea(`vuelo-aparte-${g.leg}-${g.personaId}`, `${esDeAlojamiento(g) ? 'Alojamiento' : esDeCoche(g) ? 'Coche' : nombreDelBillete(route)} · ${vuelos!.nombreDe(g.personaId)}`, g.precio, esDeAlojamiento(g) ? { tipo: 'alojamiento', segmentDayId: dia } : esDeCoche(g) ? { tipo: 'coche' } : { tipo: g.leg === 'arrival' ? 'llegada' : 'vuelta' })
      if (!l || !rep) return l
      const entre = conjunta ? (rep.porDefecto ?? rep.todos) : g.entre
      const conPagador = { ...l, aparte: true, entre, pagan: g.pagan }
      if (rep.yoId && !entre.includes(rep.yoId) && !g.pagan.includes(rep.yoId)) {
        ocultas.push(conPagador)
        return null
      }
      return rep.yoId && esSoloDe(entre, rep.yoId) && esSoloDe(g.pagan, rep.yoId) ? { ...mio(l, entre), aparte: true, pagan: g.pagan } : conPagador
    })
  const suyo = rep?.loSuyo ?? null
  // (V121b §5) Un solo precio puesto y las dos mitades en el mismo medio: es «Vuelo ida y vuelta», un solo gasto.
  const idaYVuelta = Boolean(route.arrivalPrecio && !route.departurePrecio && route.arrivalFlightTime && route.departureFlightTime && nombreDelBillete(route) === nombreDelBillete(route, 'departure'))
  const transporte = sinNulos([
    delVuelo('llegada', conLoSumado(linea('llegada', trayecto(idaYVuelta ? `${nombreDelBillete(route)} ida y vuelta` : nombreDelBillete(route), route.origin, ciudad, `${nombreDelBillete(route)} a ${ciudad}`), leerImporte(route.arrivalPrecio), { tipo: 'llegada' }), Boolean(route.arrivalPrecio))),
    delVuelo('vuelta', conLoSumado(linea('vuelta', trayecto(nombreDelBillete(route, 'departure'), ciudad, route.origin, `Vuelta a ${route.origin}`), leerImporte(route.departurePrecio), { tipo: 'vuelta' }), !route.arrivalPrecio)),
    ...aparte,
    // (Tanda 10N6 0a-8) Su vuelo y su alojamiento, si tiene los suyos: solo suyos (candado), nunca del grupo.
    ...(rep && suyo?.vuelo?.ida?.precio ? [mio(linea('mi-ida', 'Tu vuelo de ida', suyo.vuelo.ida.precio, { tipo: 'extra', id: 'mi-ida' })!, rep.yoId ? [rep.yoId] : [])] : []),
    ...(rep && suyo?.vuelo?.vuelta?.precio ? [mio(linea('mi-vuelta', 'Tu vuelo de vuelta', suyo.vuelo.vuelta.precio, { tipo: 'extra', id: 'mi-vuelta' })!, rep.yoId ? [rep.yoId] : [])] : []),
    ...(rep && suyo?.alojamiento?.precio ? [mio(linea('mi-aloj', `Tu alojamiento · ${suyo.alojamiento.name}`, suyo.alojamiento.precio, { tipo: 'extra', id: 'mi-aloj' })!, rep.yoId ? [rep.yoId] : [])] : []),
    ...Object.entries(entrada.transportBookings ?? {}).map(([dayId, booking]) => linea(`transporte-${dayId}`, booking.operator, precioGuardado(booking), { tipo: 'transporte', dayId })),
    ...buildDestinationSegments(route.days)
      .filter((segment) => segment.nights > 0)
      .map((segment) => {
        const hotel = entrada.accommodationSelections[segment.dayIds[0]]
        if (!hotel) return null
        const id = `aloj-${segment.dayIds[0]}`
        return delAdmin(conAlojSumado(linea(id, hotel.name, precioDeAlojamiento(hotel), { tipo: 'alojamiento', segmentDayId: segment.dayIds[0] }, segment.city)), rep ? entreDeLoDelAdmin({ tipo: 'alojamiento', clave: id, entreDe: rep.entreDe, todos: rep.porDefecto ?? rep.todos, adminId: rep.adminId, conAlojamientoPropio: rep.conAlojamientoPropio }) : null)
      }),
    // (V109b) Los alojamientos que no son el primero (`extra:<id>`): cada uno su línea, con su precio, como los coches.
    ...Object.entries(entrada.accommodationSelections)
      .filter(([clave, hotel]) => clave.startsWith('extra:') && hotel)
      .map(([clave, hotel]) => {
        const id = `aloj-${clave}`
        return delAdmin(conAlojSumado(linea(id, hotel.name || 'Alojamiento', precioDeAlojamiento(hotel), { tipo: 'alojamiento', segmentDayId: clave }, route.destination)), rep ? entreDeLoDelAdmin({ tipo: 'alojamiento', clave: id, entreDe: rep.entreDe, todos: rep.porDefecto ?? rep.todos, adminId: rep.adminId, conAlojamientoPropio: rep.conAlojamientoPropio }) : null)
      }),
    // (V106c) Cada coche de alquiler es su línea: el primero con la clave de siempre («coche»), los demás «coche-2», «coche-3»…; su precio cuenta en el presupuesto como el de cualquier reserva.
    ...[entrada.rentalVehicleBooking, ...(entrada.otrosCoches ?? [])].flatMap((coche, i) => {
      if (!coche) return []
      // (V113z) La clave del 2.º coche en adelante es la MISMA que usa «¿Para quién?» y «¿Quién lo ha pagado?» (`coche:<id>`): así su dinero entra en el presupuesto y en las cuentas.
      const clave = claveDeCoche(coche, i)
      return [delAdmin(linea(clave, coche.provider?.trim() ? `Coche ${coche.provider.trim()}` : 'Coche de alquiler', precioGuardado(coche), i === 0 ? { tipo: 'coche' } : { tipo: 'coche', indice: i }), rep ? entreDeLoDelAdmin({ tipo: 'coche', clave, entreDe: rep.entreDe, todos: rep.porDefecto ?? rep.todos, adminId: rep.adminId }) : null)]
    }),
  ])

  // Las entradas y las excursiones, con su día debajo. El Free Tour no lleva precio ni suma nunca.
  const lineaDeReserva = (reserva: Reservation) => linea(`reserva-${reserva.id}`, reserva.name, leerImporte(reserva.precio), { tipo: 'reserva', reservationId: reserva.id }, reserva.dateIso ? diaCorto(reserva.dateIso) : reserva.dayNumber ? `Día ${reserva.dayNumber}` : undefined)
  const candidatas: { reserva: Reservation; l: LineaPresupuesto | null }[] = entrada.reservations
    .filter((reserva) => reserva.refId !== 'Free Tour' && !esTourGratis(reserva))
    .map((reserva) => {
      const l = lineaDeReserva(reserva)
      // Las del administrador: personal si es solo para él (o de antes de compartir); del grupo, entre los marcados.
      return { reserva, l: rep && l ? delAdmin(l, reservaEsPersonalSegunModo(rep.modo, reserva.paraQuien, rep.adminId) && rep.adminId && !pagadoPorOtro(reserva.paraQuien, pagadoresDe(reserva)) ? [rep.adminId] : (reserva.paraQuien ?? null), pagadoresDe(reserva)) : l }
    })
  // (V124g §1) Quién pagó cada reserva: lo que apuntó su hoja o, sin dato, quien la puso.
  const pagadoresDeReserva = new Map<string, string[]>()
  if (rep) {
    for (const c of candidatas) if (rep.adminId) pagadoresDeReserva.set(`reserva-${c.reserva.id}`, pagadoresDe(c.reserva) ?? route.pagadoPorDe?.[`reserva-${c.reserva.id}`] ?? [rep.adminId])
    for (const r of rep.reservasPropias ?? []) if (rep.yoId) pagadoresDeReserva.set(`reserva-${r.id}`, pagadoresDe(r) ?? [rep.yoId])
    for (const g of rep.entradasDeInvitados ?? []) for (const r of g.reservas) pagadoresDeReserva.set(`reserva-${r.id}`, pagadoresDe(r) ?? [g.userId])
  }
  if (rep) {
    // Las que compra el invitado: las suyas (personal si es solo para él) y las de los demás invitados que le incluyen (o, para el administrador, todas las del grupo).
    for (const reserva of rep.reservasPropias ?? []) {
      if (reserva.refId === 'Free Tour' || esTourGratis(reserva) || candidatas.some((c) => c.reserva.id === reserva.id)) continue
      const l = lineaDeReserva(reserva)
      if (!l) continue
      candidatas.push({ reserva, l: reservaEsPersonalSegunModo(rep.modo, reserva.paraQuien, rep.yoId) && !pagadoPorOtro(reserva.paraQuien, pagadoresDe(reserva)) ? mio(l, rep.yoId ? [rep.yoId] : []) : { ...l, entre: reserva.paraQuien && reserva.paraQuien.length > 0 ? reserva.paraQuien : conjunta ? (rep.porDefecto ?? rep.todos) : [] } })
    }
    for (const grupo of rep.entradasDeInvitados ?? []) {
      if (grupo.userId === rep.yoId) continue
      for (const reserva of grupo.reservas) {
        if (reserva.kind !== 'entrada' || reserva.refId === 'Free Tour' || esTourGratis(reserva) || (reservaEsPersonalSegunModo(rep.modo, reserva.paraQuien, grupo.userId) && !pagadoPorOtro(reserva.paraQuien, pagadoresDe(reserva))) || candidatas.some((c) => c.reserva.id === reserva.id)) continue
        const l = lineaDeReserva(reserva)
        if (!l) continue
        const e = reserva.paraQuien && reserva.paraQuien.length > 0 ? reserva.paraQuien : conjunta ? (rep.porDefecto ?? rep.todos) : []
        if (rep.yoId && !e.includes(rep.yoId) && !pagadoresDe(reserva)?.includes(rep.yoId)) { // (V114a, Eric) cada uno ve solo lo suyo también en el total: administrador o invitado
          ocultas.push({ ...l, entre: e })
          continue
        }
        candidatas.push({ reserva, l: { ...l, entre: e } })
      }
    }
  }
  const ruta = sinNulos(
    candidatas
      .sort((a, b) => (a.reserva.dateIso ?? '9999').localeCompare(b.reserva.dateIso ?? '9999') || a.reserva.time.localeCompare(b.reserva.time))
      .map((c) => c.l),
  )

  // (V122 §2) El seguro de quien va invitado: su línea, para quien cubre o quien lo pagó (en una cuenta conjunta, para los dos).
  const segurosDeCadaUno = (entrada.compartido?.seguros ?? []).map((g): LineaPresupuesto | null => {
    const l = linea(`seguro-doc-${g.personaId}`, 'Seguro de viaje', g.precio, { tipo: 'extra', id: `seguro-doc-${g.personaId}` })
    if (!l || !rep) return l
    const entre = conjunta ? (rep.porDefecto ?? rep.todos) : g.entre
    const conPagador = { ...l, aparte: true, entre, pagan: g.pagan }
    if (rep.yoId && !entre.includes(rep.yoId) && !g.pagan.includes(rep.yoId)) {
      ocultas.push(conPagador)
      return null
    }
    return rep.yoId && esSoloDe(entre, rep.yoId) && esSoloDe(g.pagan, rep.yoId) ? { ...mio(l, entre), aparte: true, pagan: g.pagan } : conPagador
  })
  const util = sinNulos([
    ...segurosDeCadaUno,
    // (V120e §4) Cada seguro, su línea, para quien cubre (cada uno ve solo lo suyo).
    ...segurosDeLaRuta(entrada.insuranceBooking).map((s, i) => (esYaTengo(s) ? null : delAdmin(linea(claveDeSeguro(s), i === 0 ? 'Seguro de viaje' : `Seguro de viaje ${i + 1}`, precioGuardado(s), i === 0 ? { tipo: 'seguro' } : { tipo: 'seguro', indice: i }), route.cuentasEntre?.[claveDeSeguro(s)] ?? null))),
    ...Object.entries(entrada.esimPrecios ?? {}).map(([pais, precio]) => linea(`esim-${pais}`, `eSIM de ${countryDisplayName(pais)}`, leerImporte(precio), { tipo: 'esim', pais })),
  ])

  const deLaRuta = sinNulos((route.gastosExtras ?? []).map((extra) => linea(`extra-${extra.id}`, extra.nombre, leerImporte(extra.precio), { tipo: 'extra', id: extra.id })))
  const extras: LineaPresupuesto[] = entrada.compartido
    ? [
        ...(entrada.compartido.extrasDeLaRutaMios ? deLaRuta.map((l): LineaPresupuesto => ({ ...l, compartido: { gastoId: null, vista: conjunta || ['couple', 'family'].includes(route.answers?.companion ?? '') ? 'grupo' : 'mio', autorId: null, pagadoPor: [] } })) : []),
        ...entrada.compartido.gastos.map((g): LineaPresupuesto => ({ id: `gasto-${g.id}`, nombre: g.nombre, precio: g.precio, enMonedaViajero: convertir(g.precio, moneda, cambio), abrir: { tipo: 'extra', id: g.id }, compartido: { gastoId: g.id, vista: vistaDeGasto(g), autorId: g.autorId, pagadoPor: g.pagadoPor } })),
      ]
    : deLaRuta

  // (V124g §1) Cada línea sabe quién la pagó y, si quien la pagó la ha pasado a «Mi cuenta», lo dice: sigue a la vista, pero no suma en lo común.
  const conMiCuenta = (l: LineaPresupuesto): LineaPresupuesto => {
    if (!rep || l.personal || l.compartido?.gastoId || l.id.startsWith('mi-')) return l
    const pagan = l.pagan ?? pagadoresDeReserva.get(l.id) ?? route.pagadoPorDe?.[l.id] ?? (rep.adminId ? [rep.adminId] : [])
    const m = marcaDeMiCuenta(route.enMiCuenta, l.id, pagan)
    return m ? { ...l, pagan, miCuenta: m } : { ...l, pagan }
  }
  for (const lista of [transporte, ruta, util, ocultas]) lista.forEach((l, i) => (lista[i] = conMiCuenta(l)))

  // (Tanda 10N7 §1b) En una cuenta conjunta lo «solo para mí» sale de sus bloques y va aparte, en «Lo tuyo»: cada uno el suyo, y nunca suma en lo común.
  // (Tanda 10N8 §8b-d) Igual en «Cada uno lo suyo»: lo «Solo tú» va en su bloque, no dentro de «Ruta». Viajando solo (sin reparto), todo suma en su bloque como siempre.
  const esDeLoTuyo = (l: LineaPresupuesto) => Boolean(rep) && (l.personal === true || l.compartido?.vista === 'mio')
  // (V123a §1) Un precio a 0 no es un gasto: ni línea, ni parte.
  const conPrecio = (l: LineaPresupuesto) => l.precio.amount > 0
  const loTuyo = [...transporte, ...ruta, ...util, ...extras].filter(conPrecio).filter(esDeLoTuyo)
  const bloques: BloquePresupuesto[] = (
    [
      { id: 'transporte', lineas: transporte },
      { id: 'ruta', lineas: ruta },
      { id: 'util', lineas: util },
      { id: 'extras', lineas: extras },
    ] as { id: BloqueId; lineas: LineaPresupuesto[] }[]
  )
    .map((bloque) => ({ ...bloque, lineas: bloque.lineas.filter((l) => !esDeLoTuyo(l) && conPrecio(l)) }))
    .filter((bloque) => bloque.lineas.length > 0)
    .map((bloque) => ({ ...bloque, titulo: TITULOS[bloque.id], suma: sumar(bloque.lineas.flatMap((l) => (lineaCuenta(l) && l.enMonedaViajero ? [l.enMonedaViajero] : [])), moneda) }))

  const todas = bloques.flatMap((bloque) => bloque.lineas).filter(lineaCuenta)
  const total = sumar(bloques.map((bloque) => bloque.suma), moneda)
  const sumaLoTuyo = sumar(loTuyo.flatMap((l) => (l.enMonedaViajero ? [l.enMonedaViajero] : [])), moneda)
  return {
    moneda,
    bloques,
    total,
    loTuyo,
    sumaLoTuyo,
    totalConLoTuyo: sumar([total, sumaLoTuyo], moneda),
    sinCambio: todas.filter((l) => l.enMonedaViajero === null),
    hayConversion: todas.some((l) => l.enMonedaViajero !== null && l.precio.currency !== moneda),
    ocultas: ocultas.filter(conPrecio),
  }
}
