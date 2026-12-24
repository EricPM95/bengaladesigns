/**
 * (V117b §2) CUÁNDO SE DA UN VIAJE POR TERMINADO: UNA sola regla para todo (HOY, cámara, RUTA, resumen, mapa, notificaciones). Funciones puras, para la app y el servidor, iguales en todos los destinos.
 *   · Con la vuelta puesta (vuelo, tren, autobús o ferry) y su hora de LLEGADA: el viaje termina a esa hora (con escalas, la del último tramo; si una hora es anterior a la de antes, es del día siguiente).
 *   · (V121a §4) Sin hora de llegada pero con la de SALIDA de la vuelta: a la salida + 2 horas.
 *   · Sin ninguna hora de la vuelta: a las 00:00 del día siguiente al último día.
 * Las horas se comparan con el reloj del MÓVIL de la persona (la llegada es la de casa). `hoy` es AAAA-MM-DD y `ahoraMin` los minutos desde las 00:00.
 */
const HORA = /^(\d{1,2}):(\d{2})/
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const aMin = (h) => {
  const m = HORA.exec(String(h ?? ''))
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
const sumarDias = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/** El último día del viaje (el de la vuelta), o null sin fechas. */
export function ultimoDiaDelViaje(route) {
  const inicio = route?.answers?.dateRange?.start
  if (!FECHA.test(String(inicio ?? ''))) return null
  const numeros = (route.days ?? []).map((d) => Number(d.dayNumber)).filter(Number.isFinite)
  if (numeros.length) return sumarDias(inicio, Math.max(...numeros) - 1)
  const fin = route.answers.dateRange.end
  return FECHA.test(String(fin ?? '')) ? fin : null
}

/** (V121a §4) Cuánto después de la hora de salida se da por terminado el viaje cuando no se sabe la de llegada. */
export const MINUTOS_TRAS_LA_SALIDA = 120

/** El final del viaje según la vuelta: `{ fecha, min }` de la llegada a casa o, sin ella, de la salida + 2 horas. null si no hay ninguna hora. */
export function llegadaDeLaVuelta(route) {
  const dia = ultimoDiaDelViaje(route)
  if (!dia) return null
  const tramos = [[route.departureFlightTime, route.departureOtraHora], ...(route.departureEscalas ?? []).map((t) => [t?.salida, t?.llegada])]
  const conLlegada = aMin(tramos[tramos.length - 1][1]) != null
  let dias = 0
  let antes = null
  for (const h of tramos.flat()) {
    const m = aMin(h)
    if (m == null) continue
    if (antes != null && m < antes) dias += 1
    antes = m
  }
  if (antes == null) return null
  const momento = { fecha: sumarDias(dia, dias), min: antes }
  return conLlegada ? momento : masMinutos(momento, MINUTOS_TRAS_LA_SALIDA)
}

export const yaPaso = (momento, hoy, ahoraMin) => Boolean(momento) && (hoy > momento.fecha || (hoy === momento.fecha && ahoraMin >= momento.min))

/** ¿Ha llegado ya de la vuelta? (false si no se sabe la hora de llegada) */
export const yaLlegoDeLaVuelta = (route, hoy, ahoraMin) => yaPaso(llegadaDeLaVuelta(route), hoy, ahoraMin)

/** El momento en que el viaje termina: la llegada o las 00:00 del día siguiente al último. */
export function momentoDelFin(route) {
  const llegada = llegadaDeLaVuelta(route)
  if (llegada) return llegada
  const dia = ultimoDiaDelViaje(route)
  return dia ? { fecha: sumarDias(dia, 1), min: 0 } : null
}

export const masMinutos = (m, n) => {
  const total = m.min + n
  return { fecha: sumarDias(m.fecha, Math.floor(total / 1440)), min: ((total % 1440) + 1440) % 1440 }
}

/** Horas de silencio de las notificaciones: de las 22:00 a las 7:30; lo que caiga ahí sale a las 9:00. */
export function fueraDelSilencio(m) {
  if (m.min >= 22 * 60) return { fecha: sumarDias(m.fecha, 1), min: 9 * 60 }
  if (m.min < 7 * 60 + 30) return { fecha: m.fecha, min: 9 * 60 }
  return m
}

/** El resumen del viaje: 60 minutos después del final. */
export const MINUTOS_HASTA_EL_RESUMEN_DEL_VIAJE = 60
export const momentoDelResumen = (route) => {
  const f = momentoDelFin(route)
  return f ? masMinutos(f, MINUTOS_HASTA_EL_RESUMEN_DEL_VIAJE) : null
}
/** La notificación «Tu resumen de Roma está listo» (de noche, a las 9:00). */
export const momentoDeLaNotificacionDelResumen = (route) => {
  const r = momentoDelResumen(route)
  return r ? fueraDelSilencio(r) : null
}
/** La ventana del libro (§2b): 24 h después de la notificación del resumen. */
export const momentoDelLibro = (route) => {
  const n = momentoDeLaNotificacionDelResumen(route)
  return n ? fueraDelSilencio({ fecha: sumarDias(n.fecha, 1), min: n.min }) : null
}
