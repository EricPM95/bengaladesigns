import { dayOfReservation, excursionesDeLaRuta } from './bookings'
import { elSitio, lugarCon } from './articulos'
import { DIA_DE_VUELTA, esDiaDeExcursion } from './tituloDelDia'
import type { Reservation } from './bookings'
import { hasRealCoordinates, haversineMeters, minutosEnCocheDeMetros, KM_POR_HORA_COCHE_APP, RODEO_COCHE_APP } from './distanceMock'
import { displayStopName } from './format'
import { numberedStopsOf } from './stopKind'
import { parseTimeToMinutes } from './time'
import { diaSiguiente } from './puestaDeSolYManana'
import { etiquetaDeTerminal } from './etiquetaDeTerminal'
import type { Coordinates, DayPlan, Excursion, MealSlot, Route, Stop } from './types'
import { useRouteStore } from '../store/useRouteStore'

/**
 * HOY1 (tanda del 4-nov, agente A, apartados 1, 2, 7 y 8): la lógica PURA de la siguiente parada y de su día. Sin React (salvo `aplicarCambio`, que escribe en el almacén de la ruta).
 *  · el trayecto («A pie · 12 min», «En coche · 22 min · 17 km · +5 min para aparcar»);
 *  · «Sal ahora para llegar a tu turno…» y «Vas tarde…» (solo con hora fija; desde 15 min antes de la hora de salir);
 *  · «Ya estás aquí» (por la ubicación, dentro del radio del sitio);
 *  · [Necesito más tiempo]: correr el resto del día, quitando primero lo opcional, con su [Deshacer];
 *  · «Tu día» (las filas de la lista, con la comida y la cena) y el «Parada X de Y»;
 *  · lo de mañana de la 13 y la cuenta de «Hoy vuelves a casa» (la 14).
 * Nada de esto mueve nada solo: lo que cambia el día lo propone el viajero con un toque y lleva [Deshacer]. Las paradas con reserva no se tocan nunca.
 */

export const METROS_POR_MINUTO_A_PIE = 80
/** Coche: 40 km/h de media por la isla, con la curva de la carretera (1,35 sobre la línea recta). Solo cuando el motor no trae el trayecto de la parada. */
export const KM_POR_HORA_COCHE = KM_POR_HORA_COCHE_APP
export const RODEO_COCHE = RODEO_COCHE_APP
/** «Ya estás aquí»: dentro de este radio del sitio (m). El radio propio de cada sitio vive en los datos de los logros (servidor); aquí, uno de calle para la tarjeta. */
export const RADIO_YA_ESTAS_AQUI_M = 150
/** «Sal ahora…» sale desde estos minutos antes de la hora a la que hay que salir. */
export const AVISO_DE_SALIDA_ANTES_MIN = 15
/** Pasada la hora fija más esto, el aviso deja de salir (ya no tiene sentido). */
export const AVISO_DE_SALIDA_DESPUES_MIN = 30
/** El día no se corre más allá de esta hora (23:00). */
export const FIN_DEL_DIA_MIN = 23 * 60

const aHora = (min: number, ancho: boolean): string => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  return `${ancho ? String(h).padStart(2, '0') : h}:${String(m % 60).padStart(2, '0')}`
}
/** «9:00» tal cual (sin el cero de delante). */
export const horaCorta = (hhmm: string | null | undefined): string => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  return m ? `${Number(m[1])}:${m[2]}` : (hhmm ?? '')
}
export const minutosDe = (hhmm: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/* ------------------------------------------------------------------ */
/* El trayecto                                                          */
/* ------------------------------------------------------------------ */

export interface TrayectoDeParada {
  modo: 'pie' | 'coche'
  /** Minutos del trayecto (sin aparcar). */
  min: number
  km: number | null
  aparcar: number
  /** «A pie · 12 min» / «En coche · 22 min». */
  titulo: string
  /** «Desde el Panteón» / «17 km · +5 min para aparcar». */
  detalle: string | null
  /** El trayecto de verdad hasta llegar (con aparcar). */
  totalMin: number
  /** true cuando los minutos son los del motor (coche) o los de la ubicación real. */
  desdeUbicacion: boolean
  /** (V63 §9) De dónde cuenta de verdad esta cifra: 'ubicacion' (tú), 'parada' (la parada anterior: `origenNombre`), 'casa' (el alojamiento o la zona) o 'motor' (el motor la calculó desde `origenNombre`, un punto que no es la parada anterior). */
  origen: 'ubicacion' | 'parada' | 'casa' | 'motor'
  origenNombre: string | null
}

export function trayectoHasta(p: { siguiente: Stop; ubicacion: Coordinates | null; anterior?: Stop | null; enCoche: boolean; /** La zona del alojamiento (para la primera parada del día, que no tiene parada de antes). */ casa?: Coordinates | null; /** El trayecto de salir de casa a la primera parada que trae el motor de coche (`day.coche.ida`). */ ida?: { minutos: number; km: number; aparcar_min?: number } | null }): TrayectoDeParada | null {
  const { siguiente, ubicacion, anterior, enCoche } = p
  const reales = hasRealCoordinates(siguiente.coordinates)
  const deAnterior = anterior && hasRealCoordinates(anterior.coordinates) ? anterior.coordinates : null
  const deCasa = !deAnterior && p.casa && hasRealCoordinates(p.casa) ? p.casa : null
  const desde = ubicacion ?? deAnterior ?? deCasa
  const nombreDesde = ubicacion ? null : deAnterior && anterior ? `Desde ${displayStopName(anterior.name)}` : deCasa ? 'Desde tu alojamiento' : null
  if (enCoche) {
    // (V63 §9) La cifra del motor vale solo si su punto de salida es la parada anterior de HOY (a menos de 3 km: el aparcamiento no es la puerta). Si el viajero saltó una parada o cambió el orden, se cuenta de nuevo desde la anterior con la cuenta común.
    const delMotor = siguiente.trayectoCoche ?? null
    const motorDesde = delMotor?.desde && Number.isFinite(delMotor.desde.lat) ? { lat: delMotor.desde.lat, lng: delMotor.desde.lng } : null
    const motorVale = Boolean(delMotor) && (!deAnterior || !motorDesde || haversineMeters(motorDesde, deAnterior) <= 3000)
    const t = (motorVale ? delMotor : null) ?? (p.ida && !anterior ? { minutos: p.ida.minutos, km: p.ida.km, aparcar_min: p.ida.aparcar_min } : null)
    if (t && Number.isFinite(t.minutos) && !ubicacion) {
      const origenMotor: Pick<TrayectoDeParada, 'origen' | 'origenNombre'> = deAnterior && anterior ? { origen: 'parada', origenNombre: displayStopName(anterior.name) } : delMotor === t && delMotor?.desde?.nombre && p.casa && motorDesde && haversineMeters(motorDesde, p.casa) > 3000 ? { origen: 'motor', origenNombre: delMotor.desde.nombre.replace(/^aparcamientos+(de la|del|de los|de las|de)s+/i, '').trim() } : { origen: 'casa', origenNombre: null }
      const aparcar = t.aparcar_min ?? 0
      const km = Number.isFinite(t.km) ? Math.round(t.km) : null
      return { modo: 'coche', min: t.minutos, km, aparcar, titulo: `En coche · ${t.minutos} min`, detalle: [km != null ? `${km} km` : null].filter(Boolean).join(' · ') || nombreDesde, totalMin: t.minutos + aparcar, desdeUbicacion: false, ...origenMotor }
    }
    if (reales && desde) {
      const m = haversineMeters(desde, siguiente.coordinates) * RODEO_COCHE
      const min = minutosEnCocheDeMetros(haversineMeters(desde, siguiente.coordinates))
      const km = Math.max(1, Math.round(m / 1000))
      const aparcar = siguiente.trayectoCoche?.aparcar_min ?? p.ida?.aparcar_min ?? 0
      return { modo: 'coche', min, km, aparcar, titulo: `En coche · ${min} min`, detalle: [`${km} km`].filter(Boolean).join(' · '), totalMin: min + aparcar, desdeUbicacion: Boolean(ubicacion), origen: ubicacion ? 'ubicacion' : deAnterior && anterior ? 'parada' : 'casa', origenNombre: !ubicacion && deAnterior && anterior ? displayStopName(anterior.name) : null }
    }
    return null
  }
  if (reales && desde) {
    const min = Math.max(1, Math.round(haversineMeters(desde, siguiente.coordinates) / METROS_POR_MINUTO_A_PIE))
    const delMotor = !ubicacion && anterior?.walkingTimeToNextMinutes && anterior.walkingTimeToNextMinutes > 0 ? anterior.walkingTimeToNextMinutes : null
    const m = delMotor ?? min
    return { modo: 'pie', min: m, km: null, aparcar: 0, titulo: `A pie · ${m} min`, detalle: nombreDesde, totalMin: m, desdeUbicacion: Boolean(ubicacion), origen: ubicacion ? 'ubicacion' : deAnterior && anterior ? 'parada' : 'casa', origenNombre: !ubicacion && deAnterior && anterior ? displayStopName(anterior.name) : null }
  }
  return null
}

/* ------------------------------------------------------------------ */
/* «Sal ahora» y «Vas tarde»                                            */
/* ------------------------------------------------------------------ */

export type AvisoDeSalida = 'sal' | 'tarde' | null

/** La hora fija de una parada, en minutos: su turno o reserva (con hora) o el Free Tour. Sin hora fija, null: entonces no hay aviso. */
export function horaFijaDe(stop: Stop, reserva: Pick<Reservation, 'time'> | null): number | null {
  const r = minutosDe(reserva?.time) ?? minutosDe(stop.reservationTime ?? null)
  if (r != null) return r
  if (stop.isFreeTour && stop.time) return minutosDe(stop.time)
  return null
}

/**
 * «Sal ahora…» desde 15 min antes de la hora a la que hay que salir (hora fija − trayecto); en rojo «Vas tarde…» si ya no llega (ahora + trayecto > hora fija).
 * Pasados 30 min de la hora fija, nada. Solo con hora fija.
 */
export function avisoDeSalida(ahoraMin: number, horaFijaMin: number | null, trayectoMin: number | null): AvisoDeSalida {
  if (horaFijaMin == null || trayectoMin == null) return null
  if (ahoraMin > horaFijaMin + AVISO_DE_SALIDA_DESPUES_MIN) return null
  const salir = horaFijaMin - trayectoMin
  if (ahoraMin > salir) return 'tarde'
  if (ahoraMin >= salir - AVISO_DE_SALIDA_ANTES_MIN) return 'sal'
  return null
}

export const textoDeSalida = (aviso: Exclude<AvisoDeSalida, null>, horaFijaMin: number): string =>
  aviso === 'tarde' ? `Vas tarde para tu turno de las ${aHora(horaFijaMin, false)}` : `Sal ahora para llegar a tu turno de las ${aHora(horaFijaMin, false)}`

/* ------------------------------------------------------------------ */
/* «Ya estás aquí»                                                      */
/* ------------------------------------------------------------------ */

export function estaAqui(ubicacion: Coordinates | null, stop: Stop, radioM: number = RADIO_YA_ESTAS_AQUI_M): boolean {
  if (!ubicacion || !hasRealCoordinates(stop.coordinates)) return false
  return haversineMeters(ubicacion, stop.coordinates) <= radioM
}

/* ------------------------------------------------------------------ */
/* «Tu día»: la lista y el «Parada X de Y»                              */
/* ------------------------------------------------------------------ */

export type FilaDeTuDia = { tipo: 'parada'; stop: Stop } | { tipo: 'comida'; meal: MealSlot } | { tipo: 'noche' }

/** La lista del día: las paradas numeradas, la comida y la cena donde caen (donde el viajero las dejó, o por su hora) y la cabecera «Noche». */
export function filasDelDia(day: DayPlan, paradas: Stop[]): FilaDeTuDia[] {
  const posiciones: { meal: MealSlot; despuesDe: number }[] = []
  for (const meal of day.meals) {
    if (meal.mealTime !== 'lunch' && meal.mealTime !== 'dinner') continue
    const movida = day.mealAfter?.[meal.mealTime]
    let despuesDe = movida != null && movida >= -1 && movida < paradas.length ? movida : -2
    if (despuesDe === -2) {
      const t = parseTimeToMinutes(meal.time)
      despuesDe = paradas.filter((s) => s.time && !Number.isNaN(t) && parseTimeToMinutes(s.time) < t).length - 1
    }
    posiciones.push({ meal, despuesDe })
  }
  const filas: FilaDeTuDia[] = []
  let nocheDicha = false
  const metaComidas = (despuesDe: number) => posiciones.filter((p) => p.despuesDe === despuesDe).forEach((p) => filas.push({ tipo: 'comida', meal: p.meal }))
  metaComidas(-1)
  paradas.forEach((stop, i) => {
    if (!nocheDicha && (stop.isNightExperience || stop.isNightView)) {
      filas.push({ tipo: 'noche' })
      nocheDicha = true
    }
    filas.push({ tipo: 'parada', stop })
    metaComidas(i)
  })
  return filas
}

export const tituloDeComida = (meal: MealSlot): string => {
  const base = meal.mealTime === 'dinner' ? 'Cena' : 'Comida'
  const sitio = meal.chosenRestaurant?.name ?? meal.recommendedRestaurant?.name
  if (sitio) return `${base} · ${sitio}`
  return meal.noRestaurant ? 'Comida, cerca de tu alojamiento' : meal.mealTime === 'dinner' ? 'Hora de cenar' : 'Hora de comer'
}

export interface CuentaDelDia {
  /** Las paradas del día que cuentan (las saltadas no). */
  total: number
  /** Las que ya están hechas. */
  hechas: number
  /** El «X» de «Parada X de Y»: la que toca ahora (hechas + 1, sin pasar del total). 0 si no queda ninguna. */
  ahora: number
}
/** «Parada X de Y» y «Tu día · X de Y» salen de la MISMA cuenta (las paradas del día sin las saltadas). */
export function cuentaDelDia(paradas: Stop[]): CuentaDelDia {
  const vigentes = paradas.filter((s) => !s.saltada)
  const hechas = vigentes.filter((s) => s.checkedInAt).length
  const total = vigentes.length
  return { total, hechas, ahora: hechas >= total ? 0 : hechas + 1 }
}

/* ------------------------------------------------------------------ */
/* [Necesito más tiempo]: correr el resto del día                       */
/* ------------------------------------------------------------------ */

export interface CambioDelDia {
  dayId: string
  /** Lo que valía antes (para [Deshacer]): hora y «saltada» de cada parada tocada, y hora de cada comida. */
  antes: { stops: { id: string; time: string; saltada: boolean }[]; meals: { id: string; time: string }[] }
  despues: { stops: { id: string; time: string; saltada: boolean }[]; meals: { id: string; time: string }[] }
  /** Las paradas opcionales que se han quitado para que el día quepa. */
  quitadas: string[]
  /** Cuántas paradas cambian de hora. */
  corridas: number
  /** Si, aun quitando lo opcional, algo no cabe (se avisa; no se esconde). */
  noCabe: boolean
  minutos: number
}

/**
 * Propone correr `minutos` el resto del día a partir de la parada de ahora. Las paradas con reserva (hora fija) NO se mueven; las demás se corren; si una no cabe antes de la siguiente hora
 * fija (o de las 23:00), se quita primero lo OPCIONAL (de atrás hacia delante). null si no hay nada que correr.
 */
export function proponerCorrerElDia(day: DayPlan, paradaId: string, minutos: number, fijas: Set<string>): CambioDelDia | null {
  const orden = numberedStopsOf(day)
  const i = orden.findIndex((s) => s.id === paradaId)
  if (i < 0 || minutos <= 0) return null
  const actual = orden[i]
  const t0 = minutosDe(actual.time)
  const siguientes = orden.slice(i + 1).filter((s) => !s.saltada && !s.checkedInAt)
  const plan = siguientes.map((s) => {
    const t = minutosDe(s.time)
    const fija = fijas.has(s.id) || t == null
    return { stop: s, t, fija, nueva: fija || t == null ? t : t + minutos, quitada: false }
  })
  // Lo corrido tiene que caber antes de la siguiente hora fija (o de las 23:00): si no, fuera lo OPCIONAL (el más cercano de atrás hacia delante). Lo que se quita libera su tiempo para lo que viene después.
  let noCabe = false
  const recalcular = () => {
    let libre = 0
    for (const p of plan) {
      if (p.quitada) {
        libre += p.stop.durationMinutes || 0
        continue
      }
      p.nueva = p.fija || p.t == null ? p.t : p.t + Math.max(0, minutos - libre)
    }
  }
  const limiteDe = (k: number): number => {
    for (let j = k + 1; j < plan.length; j++) if (plan[j].fija && plan[j].t != null) return plan[j].t as number
    return FIN_DEL_DIA_MIN
  }
  const sobra = (k: number): boolean => {
    const p = plan[k]
    if (p.quitada || p.fija || p.nueva == null || p.t == null || p.nueva === p.t) return false
    return p.nueva + (p.stop.durationMinutes || 0) > limiteDe(k)
  }
  recalcular()
  for (let intento = 0; intento < plan.length + 1; intento++) {
    const mal = plan.findIndex((_, k) => sobra(k))
    if (mal < 0) break
    let quitar = -1
    for (let k = mal; k >= 0; k--) if (!plan[k].fija && !plan[k].quitada && plan[k].stop.optional) { quitar = k; break }
    if (quitar < 0) {
      noCabe = true
      break
    }
    plan[quitar].quitada = true
    recalcular()
  }
  const antesS: CambioDelDia['antes']['stops'] = []
  const despuesS: CambioDelDia['despues']['stops'] = []
  const quitadas: string[] = []
  let corridas = 0
  const ancho = (s: Stop) => /^\d{2}:/.test(s.time)
  for (const p of plan) {
    if (p.quitada) {
      antesS.push({ id: p.stop.id, time: p.stop.time, saltada: Boolean(p.stop.saltada) })
      despuesS.push({ id: p.stop.id, time: p.stop.time, saltada: true })
      quitadas.push(p.stop.id)
      continue
    }
    if (p.fija || p.nueva == null || p.t == null || p.nueva === p.t) continue
    antesS.push({ id: p.stop.id, time: p.stop.time, saltada: Boolean(p.stop.saltada) })
    despuesS.push({ id: p.stop.id, time: aHora(p.nueva, ancho(p.stop)), saltada: Boolean(p.stop.saltada) })
    corridas++
  }
  // Las comidas y cenas que vienen después se corren igual (sin reserva con hora: las de restaurante reservado no se tocan).
  const antesM: CambioDelDia['antes']['meals'] = []
  const despuesM: CambioDelDia['despues']['meals'] = []
  const desde = t0 ?? 0
  for (const m of day.meals) {
    if (m.mealTime !== 'lunch' && m.mealTime !== 'dinner') continue
    if (fijas.has(m.id)) continue
    const t = minutosDe(m.time)
    if (t == null || t < desde) continue
    const nueva = t + minutos
    if (nueva > FIN_DEL_DIA_MIN) continue
    antesM.push({ id: m.id, time: m.time })
    despuesM.push({ id: m.id, time: aHora(nueva, /^\d{2}:/.test(m.time)) })
  }
  if (antesS.length === 0 && antesM.length === 0) return null
  return { dayId: day.id, antes: { stops: antesS, meals: antesM }, despues: { stops: despuesS, meals: despuesM }, quitadas, corridas, noCabe, minutos }
}

/** Escribe un lado del cambio (`despues` para aplicar, `antes` para [Deshacer]) en la ruta. */
export function aplicarCambio(cambio: CambioDelDia, lado: 'antes' | 'despues'): void {
  const datos = cambio[lado]
  const stops = new Map(datos.stops.map((s) => [s.id, s]))
  const meals = new Map(datos.meals.map((m) => [m.id, m]))
  useRouteStore.setState((state) => {
    if (!state.route) return state
    return {
      route: {
        ...state.route,
        days: state.route.days.map((d) =>
          d.id !== cambio.dayId
            ? d
            : {
                ...d,
                stops: d.stops.map((s) => {
                  const x = stops.get(s.id)
                  return x ? { ...s, time: x.time, saltada: x.saltada } : s
                }),
                meals: d.meals.map((m) => {
                  const x = meals.get(m.id)
                  return x ? { ...m, time: x.time } : m
                }),
              },
        ),
      },
    }
  })
}

/** Los ids de lo que no se mueve nunca: las paradas con entrada o reserva (con hora) y las comidas con restaurante reservado. */
export function fijasDelDia(route: Route, day: DayPlan, reservations: Reservation[]): Set<string> {
  const fijas = new Set<string>()
  const delDia = reservations.filter((r) => dayOfReservation(route, r)?.id === day.id)
  for (const s of day.stops) {
    if (s.reservedId || s.reservationTime) fijas.add(s.id)
    if (s.isFreeTour) fijas.add(s.id)
    if (delDia.some((r) => r.kind === 'entrada' && r.time && r.placeNames.includes(s.name))) fijas.add(s.id)
  }
  // (Las comidas no tienen reserva propia en la app: no hay ninguna fija. Se corren con el resto del día.)
  return fijas
}

/* ------------------------------------------------------------------ */
/* H6: «Sal de casa a las…»                                             */
/* ------------------------------------------------------------------ */

export interface SalidaDeCasa {
  /** «9:26». */
  hora: string
  trayecto: TrayectoDeParada
}

/**
 * La mañana (H6): la hora de salir de casa para llegar a la primera parada a su hora. En coche, la del motor (`day.coche.ida.salir`); a pie, la hora de la parada − el paseo desde la zona del alojamiento
 * (con pase y zona: sin esas coordenadas no se dice ninguna hora). Redondea hacia abajo de 1 en 1 (nunca se llega tarde).
 */
export function salidaDeCasa(p: { day: DayPlan; primera: Stop; zona: Coordinates | null; enCoche: boolean }): SalidaDeCasa | null {
  const { day, primera, zona, enCoche } = p
  if (enCoche) {
    const ida = day.coche?.activo ? day.coche.ida : null
    const t = primera.trayectoCoche ?? (ida ? { minutos: ida.minutos, km: ida.km, aparcar_min: ida.aparcar_min } : null)
    const hora = ida?.salir ?? /(\d{1,2}:\d{2})/.exec(day.coche?.salir_texto ?? '')?.[1] ?? null
    if (!hora || !t) return null
    const aparcar = t.aparcar_min ?? 0
    const km = Number.isFinite(t.km) ? Math.round(t.km) : null
    return { hora: horaCorta(hora), trayecto: { modo: 'coche', min: t.minutos, km, aparcar, titulo: `En coche · ${t.minutos} min`, detalle: [km != null ? `${km} km` : null].filter(Boolean).join(' · ') || null, totalMin: t.minutos + aparcar, desdeUbicacion: false, origen: 'casa', origenNombre: null } }
  }
  const inicio = minutosDe(primera.time)
  if (inicio == null || !zona || !hasRealCoordinates(zona) || !hasRealCoordinates(primera.coordinates)) return null
  const min = Math.max(1, Math.round(haversineMeters(zona, primera.coordinates) / METROS_POR_MINUTO_A_PIE))
  return { hora: aHora(inicio - min, false), trayecto: { modo: 'pie', min, km: null, aparcar: 0, titulo: `A pie · ${min} min`, detalle: null, totalMin: min, desdeUbicacion: false, origen: 'casa', origenNombre: null } }
}

/* ------------------------------------------------------------------ */
/* H13: el atardecer y lo de mañana                                     */
/* ------------------------------------------------------------------ */

/** Una línea de la tarjeta de mañana: su icono (de `iconos.ts`) y su texto, ya con mayúscula. */
export interface LineaManana {
  icono: 'reloj' | 'reservas' | 'ubicacion' | 'excursion'
  texto: string
}

export interface MananaH13 {
  diaId: string
  /** (V73) El título de la tarjeta: el nombre del día de mañana («La Graciosa», «Centro histórico»), sin «(excursión)». */
  titulo: string
  /** (V73) Mañana es un día de excursión. */
  esExcursion: boolean
  /** (V73) La id del día escrito (`DG`, `D2`…): con ella se leen del archivo del destino el traslado con hora y el consejo de la excursión. */
  diaEscritoId: string | null
  /** (V93b) Mañana es el último día del viaje (el de la vuelta). */
  esUltimo: boolean
  /** (V93d) Mañana es el día de la vuelta: su título es siempre «Vuelves a casa» (nunca «Hoy»). */
  esVuelta: boolean
  /** (V93b) Mañana no tiene ninguna parada ni es excursión. */
  libre: boolean
  /** (V93b) La primera parada de mañana (null si no hay) y si es el Free Tour (entonces la frase no la dice: queda su fila). */
  primeraParada: string | null
  primeraEsFreeTour: boolean
  /** (V93b) La entrada guardada que ABRE el día: con ella la frase lo dice todo («tenemos entrada a las 9:00, así que llega a las 8:30») y no hay fila de la reserva. */
  reservaPrimera: { quien: string; hora: string; llegada: string } | null
  /** (V93b) Mañana es excursión con hora de salida conocida (su reserva o el primer billete unido) y, si lo hay, desde dónde. */
  salida: { hora: string; minutos: number; medio: string | null; origen: string | null } | null
  /** (V73) La fila de siempre: «Aún no tienes la reserva de La Graciosa» (excursión por reservar) o «Empiezas por Timanfaya» (día normal). Null en una excursión por libre: la línea es «Ferry de las 10:00 desde Órzola», que sale de los datos del día (la pone la tarjeta al leerlos). */
  primera: LineaManana | null
  /** (V73) Con la excursión por reservar y aún sin reserva: [Añadir tu reserva] abre RESERVAS en esa excursión. */
  anadirReserva: { excursion: Excursion; dayId: string } | null
  /** «Turno en la Cueva a las 11:30»: la entrada con hora de mañana que NO abre el día (la que lo abre ya la dice la frase). */
  turno: string | null
  /** (V93b) Los sitios con entrada guardada mañana, con su artículo («el Coliseo»): para «Lleva tu entrada». */
  entradas: string[]
}

const cap = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)

/** (V93b) Cuánto antes de la hora de la entrada hay que llegar. */
const ANTES_DE_LA_ENTRADA_MIN = 30

/**
 * (V73) Lo de mañana: el título del día y lo que la tarjeta necesita para su frase (V93b, guía §2.5), sus filas y sus consejos. Nada inventado: si un dato no existe, no sale. El último día no lleva.
 */
export function mananaH13(p: { route: Route; day: DayPlan; reservations: Reservation[]; nombreDelDia: (d: DayPlan) => string; nombreCorto?: (r: Reservation) => string | null }): MananaH13 | null {
  const manana = diaSiguiente(p.route, p.day)
  if (!manana) return null
  const esExcursion = esDiaDeExcursion(manana)
  const paradas = numberedStopsOf(manana).filter((s) => !s.saltada)
  const primera = paradas.find((s) => s.time) ?? paradas[0] ?? null
  const delDia = esExcursion ? [] : p.reservations.filter((r) => r.kind === 'entrada' && !r.fueraDeRuta && r.refId !== 'Free Tour' && dayOfReservation(p.route, r)?.id === manana.id)
  const conHora = delDia.filter((r) => r.time).sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time))
  const quienEs = (r: Reservation) => elSitio(p.nombreCorto?.(r) ?? displayStopName(r.placeNames[0] ?? r.name))
  const sencillo = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  const abre = conHora[0] && primera && !primera.isFreeTour && (conHora[0].placeNames.some((n) => sencillo(n) === sencillo(primera.name)) || (primera.time != null && parseTimeToMinutes(conHora[0].time) <= parseTimeToMinutes(primera.time) + 15)) ? conHora[0] : null
  // El nombre del día sin «(excursión)» ni «(excursión, 7 días)»: la tarjeta ya dice que es mañana.
  const nombre = p.nombreDelDia(manana).replace(/\s*\((?:[^)]*\b)?excursi[oó]n\b[^)]*\)/i, '').trim() || p.nombreDelDia(manana)
  // Si el día aún no tiene nombre propio (solo la ciudad, «Lanzarote»), el título es su primera parada, como hasta ahora.
  const titulo = !esExcursion && primera && sencillo(nombre) === sencillo(`${p.route.destination ?? ''}`) ? displayStopName(primera.name) : nombre
  let linea: LineaManana | null = null
  let anadirReserva: MananaH13['anadirReserva'] = null
  let salida: MananaH13['salida'] = null
  if (esExcursion) {
    const fila = excursionesDeLaRuta(p.route, p.reservations).find((f) => f.day.id === manana.id)
    // (V76) Con el ferry (o tren, autobús) unido a la excursión: la hora y el puerto del primer billete, de la MISMA reserva de RESERVAS.
    const unida = fila?.unidas.length && !fila.reservation ? fila.unidas[0] : null
    const hora = unida?.time || fila?.reservation?.time || null
    if (hora) salida = { hora: horaCorta(hora), minutos: parseTimeToMinutes(hora), medio: unida ? (unida.kind === 'tren' ? 'Tren' : unida.kind === 'bus' ? 'Autobús' : 'Ferry') : null, origen: unida?.origen ?? null }
    if (unida?.origen) linea = { icono: 'reloj', texto: `${salida?.medio} desde ${unida.origen}` }
    else if (fila && !fila.reservation && !unida) {
      linea = { icono: 'reservas', texto: `Aún no tienes la reserva de ${titulo}` }
      anadirReserva = { excursion: fila.excursion, dayId: manana.id }
    }
  } else if (primera) linea = { icono: 'ubicacion', texto: `Empiezas por ${elSitio(displayStopName(primera.name))}` }
  const otra = conHora.find((r) => r !== abre)
  const indice = p.route.days.findIndex((d) => d.id === manana.id)
  // (V93d, ML2 y ML3) El día de la vuelta (el marcado por el motor o, si no es una excursión, el último del viaje) siempre se titula «Vuelves a casa», con paradas o sin ellas.
  const esVuelta = Boolean(manana.isReturnLeg) || (!esExcursion && p.route.days.length > 1 && indice === p.route.days.length - 1)
  return {
    diaId: manana.id,
    titulo: esVuelta ? DIA_DE_VUELTA : titulo,
    esVuelta,
    esExcursion,
    diaEscritoId: manana.diaEscritoId ?? null,
    esUltimo: Boolean(manana.isReturnLeg) || indice === p.route.days.length - 1,
    libre: !esExcursion && paradas.length === 0,
    primeraParada: primera ? displayStopName(primera.name) : null,
    primeraEsFreeTour: Boolean(primera?.isFreeTour),
    reservaPrimera: abre ? { quien: quienEs(abre), hora: horaCorta(abre.time), llegada: horaCorta(aHora(Math.max(0, parseTimeToMinutes(abre.time) - ANTES_DE_LA_ENTRADA_MIN), true)) } : null,
    salida,
    primera: linea,
    anadirReserva,
    turno: otra ? cap(`turno ${lugarCon('en', quienEs(otra))} a las ${horaCorta(otra.time)}`) : null,
    entradas: delDia.map(quienEs),
  }
}

/* ------------------------------------------------------------------ */
/* H14: «Hoy vuelves a casa»                                            */
/* ------------------------------------------------------------------ */

/**
 * (V86h) «DEVUELVE EL COCHE», SOLO CON DATOS REALES. Una sola función para las dos tarjetas de la vuelta (con pase y sin pase) y para la línea de la tarjeta oscura:
 *  - Con el coche guardado en RESERVAS: su lugar y su hora de devolución, tal cual («Devuelve el coche · en Aeropuerto de Lanzarote · a las 16:30»).
 *  - Sin él: «Devuelve el coche en el aeropuerto» y «Llega antes de las 17:00» (la hora de llegar al aeropuerto que calcula el motor, no la de devolver el coche).
 *  - La terminal, SOLO si sale del billete guardado (nunca «T1» escrito a mano).
 * Vale igual para todos los destinos en coche.
 */
export function devolverElCoche(p: { coche?: { lugarDevolucion?: string | null; horaDevolucion?: string | null } | null; limiteT1?: string | null; terminal?: string | null }): { grande: string; sub: string; linea: string } {
  const lugarGuardado = p.coche?.lugarDevolucion?.trim() ?? ''
  const horaGuardada = /^\d{1,2}:\d{2}/.test(p.coche?.horaDevolucion ?? '') ? (p.coche?.horaDevolucion as string) : ''
  const terminal = etiquetaDeTerminal(p.terminal)
  const lugar = lugarGuardado || `el aeropuerto${terminal ? ` (${terminal})` : ''}`
  const hora = horaGuardada ? `a las ${horaCorta(horaGuardada)}` : p.limiteT1 ? `llega antes de las ${horaCorta(p.limiteT1)}` : ''
  return { grande: 'Devuelve el coche', sub: [`en ${lugar}`, hora].filter(Boolean).join(' · '), linea: `Devuelve el coche en ${lugar}${hora ? (horaGuardada ? `, ${hora}.` : ` (${hora}).`) : '.'}` }
}

export interface LineasDeVuelta {
  /** «Tu vuelo sale a las 18:05». */
  titulo: string
  /** Las tres líneas de la tarjeta, con su icono. */
  lineas: { icono: 'reloj' | 'coche' | 'ubicacion' | 'llave'; texto: string }[]
  /** Sin pase: la frase que explica lo que daría el pase. */
  lineaPase: string | null
}

/** Las palabras de cada medio de vuelta. */
const PALABRA_VUELTA: Record<string, string> = { avion: 'vuelo', tren: 'tren', bus: 'autobús', ferry: 'barco', coche: 'viaje' }

export function lineasDeVuelta(p: {
  modo: string
  hora: string | null
  /** «hasta las 13:40» (con pase; null sin hora o sin tiempo). */
  hasta: string | null
  /** Minutos del trayecto a su aeropuerto/estación/puerto. */
  trayectoMin: number | null
  sitio: string | null
  /** «2 horas», «30 minutos». */
  margen: string | null
  enCoche: boolean
  /** Lanzarote: la hora límite del coche en la T1 (planVuelta.limite_t1). */
  limiteT1: string | null
  conPase: boolean
  nombreDelPase: string
  /** (V86h) El coche guardado en RESERVAS y la terminal del billete guardado (la devolución sale de datos reales). */
  coche?: { lugarDevolucion?: string | null; horaDevolucion?: string | null } | null
  terminal?: string | null
}): LineasDeVuelta {
  const palabra = PALABRA_VUELTA[p.modo] ?? 'vuelo'
  const sitioConArticulo = p.sitio ? `${p.sitio === 'estación' ? 'la' : 'el'} ${p.sitio}` : 'el aeropuerto'
  const titulo = p.hora ? `Tu ${palabra} sale a las ${horaCorta(p.hora)}` : 'Hoy vuelves a casa'
  const lineas: LineasDeVuelta['lineas'] = []
  if (p.conPase) {
    // (V57) «Sal hacia el aeropuerto a las …»: la misma cuenta que antes decía «día libre hasta las» (vuelo − estar allí − trayecto).
    if (p.hasta) lineas.push({ icono: 'reloj', texto: `Sal hacia ${sitioConArticulo} a las ${horaCorta(p.hasta)}.` })
    if (p.trayectoMin != null) lineas.push({ icono: p.enCoche ? 'coche' : 'ubicacion', texto: `${p.sitio === 'estación' ? 'A la estación' : p.sitio === 'puerto' ? 'Al puerto' : 'Al aeropuerto'}: ${p.trayectoMin} min${p.enCoche ? ' en coche' : ''}.` })
  } else {
    if (p.hora) lineas.push({ icono: 'reloj', texto: `Tu ${palabra} sale a las ${horaCorta(p.hora)}.` })
    lineas.push({ icono: p.enCoche ? 'coche' : 'ubicacion', texto: p.enCoche ? `Al aeropuerto en coche.` : `Estate en ${sitioConArticulo}${p.margen ? ` ${p.margen} antes` : ''}.` })
  }
  if (p.enCoche) lineas.push({ icono: 'llave', texto: devolverElCoche({ coche: p.coche, limiteT1: p.conPase ? p.limiteT1 : null, terminal: p.terminal }).linea })
  else if (p.conPase && p.margen) lineas.push({ icono: 'ubicacion', texto: `Estate en ${sitioConArticulo} ${p.margen} antes.` })
  return { titulo, lineas, lineaPase: p.conPase ? null : `Con el ${p.nombreDelPase}, te decimos hasta qué hora tienes el día.` }
}

/** [Cómo llegar] de la tarjeta: a pie (Roma) o en coche (Lanzarote), desde donde está el viajero (sin origen: la ubicación del móvil) o desde la parada de antes. */
export function urlComoLlegar(destino: Coordinates, origen: Coordinates | null, enCoche: boolean): string {
  const params = new URLSearchParams({ api: '1', destination: `${destino.lat},${destino.lng}`, travelmode: enCoche ? 'driving' : 'walking' })
  if (origen) params.set('origin', `${origen.lat},${origen.lng}`)
  return `https://www.google.com/maps/dir/?${params.toString()}`
}
