import type { Coordinates, DayPlan, Route, Stop } from './types'
import type { Reservation } from './bookings'
import { catalogoEnMemoria, type DatosDeColocacion } from './destinationPlacesApi'
import { hasRealCoordinates, haversineMeters } from './distanceMock'
import { datosDeHorarioEnMemoria, horarioDeParada, normalizaNombre } from './horarioDeParada'
import { fechaDelDia } from './nombreDeDia'
import { diaDesordenado, reordenarAlrededorDeReservas } from '../../shared/viaje/reordenarConReservas.js'

/**
 * (V100e, respuestas 5, 6 y 8) Lo que pasa con un DÍA cuando entra una hora reservada: lo que el Free Tour ya enseña sale de ese día y el día se vuelve a ordenar alrededor de la hora (a pie, o en coche con su ida,
 * sus tramos y su vuelta). Regla común de todos los destinos: grupos, accesos, lo que cubre el tour y los tiempos en coche son datos del destino (`catalogoEnMemoria(destino).colocacion`, del mismo
 * `/api/destination-places` que la app ya pide una vez por destino).
 */

const DIFERENCIA_MIN = 15

const enMin = (hora: string | null | undefined): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora ?? '').trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const aHora = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
const esNoche = (stop: Stop) => Boolean(stop.isNightExperience || stop.isNightView)
const esFija = (stop: Stop) => Boolean(stop.reservedId || stop.isFreeTour || stop.reservationTime)
const dura = (stop: Stop) => (stop.durationMinutes && stop.durationMinutes > 0 ? stop.durationMinutes : stop.passThrough ? 5 : 60)

type Coche = NonNullable<DatosDeColocacion['coche']>

/** El punto de aparcamiento de la tabla de coche que le toca a una parada. */
export function puntoDe(coche: Coche, stop: Stop): number {
  const donde = (stop.trayectoCoche?.destino as { lat?: number; lng?: number } | undefined) ?? stop.coordinates
  const c: Coordinates = donde && Number.isFinite(donde.lat) && Number.isFinite(donde.lng) ? { lat: donde.lat as number, lng: donde.lng as number } : stop.coordinates
  let mejor = -1
  let metros = Number.POSITIVE_INFINITY
  coche.puntos.forEach((p, i) => {
    if (p.zona) return
    const m = haversineMeters(c, { lat: p.lat, lng: p.lng })
    if (m < metros) { metros = m; mejor = i }
  })
  return mejor
}

const maps = (p: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`

/** Los tramos «En coche · X min · Y km», la ida, la vuelta y la hora de salir, con el orden nuevo. */
export function conSusTrayectos(day: DayPlan, antes: DayPlan, stops: Stop[], coche: Coche): DayPlan {
  const deDia = stops.filter((s) => !esNoche(s))
  const previaDeAntes = new Map(antes.stops.map((s, i) => [s.id, antes.stops[i - 1]?.id ?? null]))
  const punto = (i: number) => ({ nombre: coche.puntos[i].nombre, lat: coche.puntos[i].lat, lng: coche.puntos[i].lng })
  const nuevas = stops.map((stop, at) => {
    if (esNoche(stop)) return stop
    const previa = stops[at - 1]
    if (!previa) return stop.trayectoCoche ? { ...stop, trayectoCoche: null } : stop
    if (previaDeAntes.get(stop.id) === previa.id) return stop
    const a = puntoDe(coche, previa)
    const b = puntoDe(coche, stop)
    if (a < 0 || b < 0 || a === b) return { ...stop, trayectoCoche: null }
    const minutos = coche.min[a][b]
    const aparcar = coche.puntos[b].aparcar ?? 0
    return { ...stop, trayectoCoche: { modo: 'car' as const, minutos, km: coche.km[a][b], aparcar_min: aparcar, minutos_total: minutos + aparcar, texto: `En coche · ${minutos} min · ${Math.round(coche.km[a][b])} km`, desde: punto(a), destino: punto(b), maps_url: maps(punto(b)) } }
  })
  const info = day.coche
  if (!info?.activo || deDia.length === 0) return { ...day, stops: nuevas }
  const zona = coche.puntos.findIndex((p) => p.id === info.zona?.id)
  const primera = deDia[0]
  const ultima = deDia[deDia.length - 1]
  const p0 = puntoDe(coche, primera)
  const pn = puntoDe(coche, ultima)
  let ida = info.ida ?? null
  let vuelta = info.vuelta ?? null
  let salirTexto = info.salir_texto
  const empieza = enMin(primera.time)
  if (ida && zona >= 0 && p0 >= 0 && empieza != null) {
    const desdeAeropuerto = Boolean((ida as { desde_aeropuerto?: boolean }).desde_aeropuerto)
    const origen = desdeAeropuerto ? coche.puntos.findIndex((p) => p.id === 'aeropuerto_ace') : zona
    const o = origen >= 0 ? origen : zona
    const aparcar = coche.puntos[p0].aparcar ?? 0
    const salir = aHora(Math.max(0, Math.floor((empieza - coche.min[o][p0] - aparcar) / 5) * 5))
    ida = { ...ida, minutos: coche.min[o][p0], km: coche.km[o][p0], aparcar_min: aparcar, salir, destino: punto(p0), maps_url: maps(punto(p0)) }
    salirTexto = desdeAeropuerto ? `Sales del aeropuerto a las ${salir}` : `Sal del alojamiento a las ${salir}`
  }
  const fin = enMin(ultima.time)
  if (vuelta && pn >= 0 && fin != null) {
    const meta = vuelta.al_aeropuerto ? coche.puntos.findIndex((p) => p.id === 'aeropuerto_ace') : zona
    if (meta >= 0) {
      const sale = fin + dura(ultima)
      vuelta = { ...vuelta, minutos: coche.min[pn][meta], km: coche.km[pn][meta], sale: aHora(sale), llegas: aHora(sale + coche.min[pn][meta]) }
    }
  }
  const enCoche = (ida?.minutos ?? 0) + (vuelta?.minutos ?? 0) + nuevas.reduce((n, s) => n + (!esNoche(s) && s.trayectoCoche?.modo === 'car' ? s.trayectoCoche.minutos : 0), 0)
  const tope = info.tope_min ?? 180
  const aviso = enCoche > tope ? { minutos_de_mas: enCoche - tope, texto: `Hoy conduces unas ${Math.floor(enCoche / 60)} h ${String(enCoche % 60).padStart(2, '0')} min: pasa ${enCoche - tope} min de las 3 h.` } : null
  return { ...day, stops: nuevas, coche: { ...info, ida, vuelta, salir_texto: salirTexto, coche_min: enCoche, aviso_tope: aviso } }
}

/**
 * El día `dayId` de `route` (ya con la reserva puesta) tal como tiene que quedar. `antes` es el viaje de antes de ponerla: de él salen las horas y el orden de las demás paradas.
 */
export function conSuDiaReordenado(antes: Route, route: Route, reservation: Reservation, dayId: string): Route {
  const day = route.days.find((d) => d.id === dayId)
  const original = antes.days.find((d) => d.id === dayId)
  if (!day || !original || day.dayType === 'excursion') return route
  const catalogo = catalogoEnMemoria(route.destination)
  const colocacion = catalogo?.colocacion ?? null
  const reservada = day.stops.find((s) => s.reservedId === reservation.id)
  if (!reservada) return route
  const esElTour = reservation.refId === 'Free Tour'

  // (6) Lo que el tour ya enseña se quita de su día (no se corre detrás). Una visita por dentro, una reserva o un paseo de noche se quedan.
  const cubre = new Set(esElTour ? (colocacion?.cubre ?? []).map(normalizaNombre) : [])
  const horaDelTour = enMin(reservada.time)
  const sobra = (s: Stop) => esElTour && !s.isFreeTour && !s.reservedId && !s.addedByUser && ((!esNoche(s) && s.visitMode !== 'dentro' && cubre.has(normalizaNombre(s.name))) || (esNoche(s) && horaDelTour != null && horaDelTour >= 19 * 60))
  const quitadas = day.stops.filter(sobra)
  const quedan = day.stops.filter((s) => !sobra(s))

  const horaOriginal = new Map(original.stops.map((s) => [s.id, s.time]))
  const estaba = original.stops.find((s) => s.id === reservada.id)
  const antesDe = enMin(estaba?.time)
  const nueva = enMin(reservada.time)
  const cambiaDeSitio = !estaba || antesDe == null || nueva == null || Math.abs(antesDe - nueva) > DIFERENCIA_MIN
  const grupos = colocacion?.grupos ?? []
  const accesos = colocacion?.accesos ?? []
  const comoEstan = quedan.filter((s) => !esNoche(s)).map((s) => ({ id: s.id, nombre: s.name, t: enMin(s.time), dur: dura(s), fija: esFija(s) }))
  if (quitadas.length === 0 && !cambiaDeSitio && !diaDesordenado(comoEstan, { grupos, accesos })) return route

  // Las demás, en el orden y a las horas que tenían (lo que se había corrido al poner la reserva se deshace); lo que llega de otro día, detrás de su vecina.
  const puesto = new Map(original.stops.map((s, i) => [s.id, i]))
  let ultimo = -1
  const conPuesto = quedan.map((s) => {
    const p = puesto.get(s.id)
    if (p != null) ultimo = p
    return { s, p: p ?? ultimo + 0.5 }
  })
  const deDia = conPuesto.filter((x) => !esNoche(x.s)).sort((a, b) => a.p - b.p).map((x) => x.s)

  const fecha = fechaDelDia(route, day.dayNumber)
  const horarios = datosDeHorarioEnMemoria(route.destination)
  const coche = day.coche?.activo && colocacion?.coche ? colocacion.coche : null
  const paradas = deDia.map((s) => {
    const datos = (s.hoursData as Record<string, unknown> | null | undefined) ?? horarios.get(normalizaNombre(s.name)) ?? null
    const horario = datos && s.visitMode !== 'fuera' && !s.passThrough ? horarioDeParada({ hoursData: datos }, fecha, route.answers.month ?? null) : null
    const abre = enMin(horario?.abre)
    const cierra = enMin(horario?.cierra)
    const fija = esFija(s)
    const t = enMin(fija ? s.time : (horaOriginal.get(s.id) ?? s.time))
    // El atardecer se queda a su hora (media hora de holgura).
    const sol = !fija && t != null && (s.isSunset || /^Atardecer/i.test(s.name))
    return {
      id: s.id, nombre: s.name, dur: dura(s), fija, sol: Boolean(sol), llegada: Boolean(s.isArrival), t,
      // (V103f) Una entrada (no un tour) a partir de las 17:00 remata el día si está apartada: ver `reordenarAlrededorDeReservas`.
      remata: fija && !s.isFreeTour && t != null && t >= 17 * 60,
      abre: sol ? t - 30 : abre, cierra: sol ? t + dura(s) + 30 : cierra != null && abre != null && cierra <= abre ? null : cierra, stop: s,
      // (V103f) Los tramos del día, para no meter una visita en el cierre de mediodía (los que pasan de medianoche no se miran).
      tramos: sol ? null : (horario?.tramos ?? []).map((x) => ({ abre: enMin(x.abre) ?? 0, cierra: enMin(x.cierra) ?? 0 })).filter((x) => x.cierra > x.abre),
    }
  }).filter((p) => !p.fija || p.t != null)
  if (paradas.length !== deDia.length) return route

  const metros = (a: { stop: Stop }, b: { stop: Stop }) => (hasRealCoordinates(a.stop.coordinates) && hasRealCoordinates(b.stop.coordinates) ? haversineMeters(a.stop.coordinates, b.stop.coordinates) : 0)
  const traslado = (a: { stop: Stop }, b: { stop: Stop }): number => {
    if (coche) {
      const i = puntoDe(coche, a.stop)
      const j = puntoDe(coche, b.stop)
      if (i >= 0 && j >= 0) return i === j ? Math.min(10, Math.ceil(metros(a, b) / 80)) : coche.min[i][j] + (coche.puntos[j].aparcar ?? 0)
    }
    return Math.ceil((metros(a, b) * 1.3) / 75)
  }
  const comida = day.meals.find((m) => m.mealTime === 'lunch')
  const cena = enMin(day.meals.find((m) => m.mealTime === 'dinner')?.time)
  const comidaT = enMin(comida?.time)
  // El día empieza y acaba donde empezaba y acababa.
  const horasDeAntes = original.stops.filter((s) => !esNoche(s)).map((s) => ({ t: enMin(s.time), d: dura(s) })).filter((x): x is { t: number; d: number } => x.t != null)
  const plan = reordenarAlrededorDeReservas({
    inicio: horasDeAntes.length > 0 ? Math.min(...horasDeAntes.map((x) => x.t)) : undefined,
    acababa: horasDeAntes.length > 0 ? Math.max(...horasDeAntes.map((x) => x.t + x.d)) : undefined,
    paradas, grupos, accesos, juntas: reservation.placeNames.length > 1 ? [{ order: reservation.placeNames }] : [], traslado, distancia: metros,
    comida: comidaT != null ? { t: comidaT } : null, fin: cena ?? 21 * 60,
  })
  if (!plan) return route

  const porId = new Map(deDia.map((s) => [s.id, s]))
  const ordenadas: Stop[] = plan.orden.map((id: string) => {
    const s = porId.get(id) as Stop
    const t = plan.horas.get(id) as number
    const franja = s.franja && s.franja !== 'noche' ? { franja: t < 14 * 60 ? ('manana' as const) : ('tarde' as const) } : {}
    const minutos = plan.duraciones.get(id) as number
    return { ...s, ...franja, time: esFija(s) ? s.time : aHora(t), ...(!esFija(s) && minutos < dura(s) ? { durationMinutes: minutos } : {}) }
  })
  // Los paseos de noche van detrás, y nunca antes de que acabe lo último del día.
  let finDelDia = ordenadas.reduce((n, s) => Math.max(n, (enMin(s.time) ?? 0) + dura(s)), 0)
  const noches = quedan.filter(esNoche).map((x) => {
    const s = { ...x, time: horaOriginal.get(x.id) ?? x.time }
    const t = enMin(s.time)
    if (t == null || t >= finDelDia || t < 4 * 60) return s
    const nuevaHora = Math.min(23 * 60 + 40, Math.ceil((finDelDia + 15) / 5) * 5)
    finDelDia = nuevaHora + dura(s)
    return { ...s, time: aHora(nuevaHora) }
  })
  const juntasTodas = [...ordenadas, ...noches]
  // Los tramos a pie que ya no son los mismos se calculan de nuevo, como al añadir cualquier parada.
  const siguienteDeAntes = new Map(original.stops.map((s, i) => [s.id, original.stops[i + 1]?.id ?? null]))
  const stops = juntasTodas.map((s, at) => {
    const siguiente = juntasTodas[at + 1]?.id ?? null
    if (siguienteDeAntes.get(s.id) === siguiente) return s
    return { ...s, walkingTimeToNextMinutes: undefined, nextStopNote: undefined, nextLegPending: siguiente != null || undefined }
  })
  const meals = comida && plan.comidaT != null ? day.meals.map((m) => (m === comida ? { ...m, time: aHora(plan.comidaT as number), ...(m.windowEnd ? { windowEnd: aHora(Math.max(enMin(m.windowEnd) ?? 0, (plan.comidaT as number) + 75)) } : {}) } : m)) : day.meals
  let siguienteDia: DayPlan = { ...day, stops, meals, mealAfter: undefined }
  if (coche) siguienteDia = conSusTrayectos(siguienteDia, original, stops, coche)
  return { ...route, days: route.days.map((d) => (d.id === dayId ? siguienteDia : d)) }
}
