/**
 * LO QUE TE ESPERA (V94b; guía del compañero §1.16b): notificaciones que SOLO salen si no se ha visto en la app. Módulo PURO (sin red, sin base de datos, sin reloj propio), como `avisosDelViaje.js`.
 *
 *   - `planDeEspera`: CUÁNDO toca cada una (hora del destino). Solo son disparos: el texto se compone AL MANDARLO, con los datos de ese momento (lo ganado, lo que falta en RESERVAS).
 *   - `claveDeEspera`: la marca de «ya mandada o ya vista» (se guarda en `avisos_viaje_enviados`, la tabla de siempre: sin tablas ni columnas nuevas).
 *   - `loQueFaltaEnReservas` y `loGanadoDicho`: las cuentas.
 *
 * No cuentan para el tope de 4 avisos del viaje al día ni para las horas de silencio (las horas las dice la guía). Nunca más de una de estas al día (lo aplica el servidor).
 */
import { arrivalModeOf } from '../arrival/arrivalRules.js'
import { momentoDeLaNotificacionDelResumen, momentoDelLibro } from '../viaje/finDelViaje.js'
import { addDias, instanteDe, localDe, paradasDelDia, sitioDicho, tituloDelDia, ZONA_POR_DEFECTO } from './avisosDelViaje.js'

export const RESUMEN_DIA_MIN = 22 * 60
/** Con el día ya acabado (todo visto o saltado), el aviso sale este rato después de la última parada, nunca más tarde de las 22:00. */
export const DESPUES_DEL_DIA_MIN = 30
export const PLAZO_DE_RECLAMAR_DIAS = 30
export const SORPRESAS_ANTES_DIAS = 5
export const SORPRESAS_MIN = 10 * 60
export const VISPERA_MIN = 20 * 60
export const RESERVAS_DIAS_ANTES = 7
export const RESERVAS_MIN = 11 * 60
export const ANIVERSARIO_MIN = 11 * 60
/** Un disparo que se quedó atrás no se programa (la tarea tampoco lo mandaría pasados 30 min). */
const MARGEN_MIN = 30

/** (V113j) El regalo del día de prueba se avisa al móvil desde 3 días antes (el mismo número que `DIAS_ANTES_DE_LA_PRUEBA` de la app, src/lib/diaDePrueba.ts), a las 10:00 del destino. */
export const REGALO_DIAS_ANTES = 3
export const REGALO_MIN = 10 * 60
/** (V113t) La 7.ª notificación al móvil: el día antes de un tramo con billete (ida o vuelta), a las 18:00 del destino, si falta el billete de alguien del viaje. */
export const BILLETE_MIN = 18 * 60
/** (V113k) El regalo, el emblema exclusivo ganado y el plazo de reclamar (a los 15 días y a los 5 que quedan de los 30). */
export const EXCLUSIVO_ANTES_MIN = 20
export const PLAZO_AVISOS_QUEDAN = [15, 5]
export const TIPOS_DE_ESPERA = ['espera_dia', 'espera_viaje', 'espera_sorpresas', 'espera_vispera', 'espera_vuelo', 'espera_entradas', 'espera_aniversario', 'espera_regalo', 'espera_exclusivo', 'espera_billete', 'espera_plazo15', 'espera_plazo5', 'espera_libro']
/**
 * (V113k, Eric) CON LA APP CERRADA SOLO SALEN ESTAS NOTIFICACIONES (V117b añade «Tu viaje a Roma merece un libro», 24 h después del resumen): 1) el regalo del día de prueba · 2) «Has ganado un emblema exclusivo» · 3) «Tu resumen del viaje está listo» · 4) el plazo de reclamar (a los 15 y a los 5 días que quedan)
 * · 5) «Buenos días» · 6) «Sal ya para llegar a tu entrada de las 17:00…» (solo una entrada con hora y si se va justo). Es la ÚNICA lista: lo demás se sigue calculando (el código no se borra) pero no se manda ni se guarda para mandar.
 * «¿Qué te ha parecido…?» ya no va al móvil (solo dentro de la app) y el resumen del día tampoco (se ve al entrar).
 */
export const TIPOS_AL_MOVIL = ['manana', 'turno', 'espera_regalo', 'espera_exclusivo', 'espera_viaje', 'espera_plazo15', 'espera_plazo5', 'espera_billete', 'espera_libro']
export const quedaAlMovil = (tipo) => TIPOS_AL_MOVIL.includes(tipo)
export const esDeEspera = (tipo) => TIPOS_DE_ESPERA.includes(tipo)

/** La marca de «mandada o vista», única por persona: el resumen del día es uno por día; las demás, una por viaje. */
export const claveDeEspera = (tripId, tipo, diaFecha = null) => `${tripId}|espera:${String(tipo).replace('espera_', '')}${tipo === 'espera_dia' || tipo === 'espera_billete' ? `:${diaFecha}` : ''}`
/** «Nunca más de una de estas al día»: la marca del día (hora del destino), por persona. */
export const claveDelDiaDeEspera = (fecha) => `espera-hoy:${fecha}`

const unAnioDespues = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCFullYear(d.getUTCFullYear() + 1)
  return d.toISOString().slice(0, 10)
}

/** A qué minuto se avisa del resumen de un día: las 22:00, o antes si ya se ha visto (o saltado) todo. */
function minutoDelResumen(day, fecha, tz) {
  const paradas = (day?.stops ?? []).filter((s) => !s.isZoneWalk && !s.isBreak && !s.passThrough && !s.isFreeTime && !s.isMeal && !s.isArrival)
  if (!paradas.length || !paradas.every((s) => s.saltada || s.checkedInAt)) return RESUMEN_DIA_MIN
  const vistas = paradasDelDia(day).map((s) => Date.parse(s.checkedInAt ?? '')).filter(Number.isFinite)
  if (!vistas.length) return RESUMEN_DIA_MIN
  const local = localDe(new Date(Math.max(...vistas)), tz)
  return local.fecha === fecha ? Math.min(RESUMEN_DIA_MIN, local.min + DESPUES_DEL_DIA_MIN) : RESUMEN_DIA_MIN
}

/**
 * Los disparos de un viaje que aún valen. `ahora` = instante: lo que ya quedó atrás (más de 30 min) no se programa.
 * @returns {{ clave: string, tipo: string, fecha: string, min: number, instante: Date, diaFecha: string, texto: string }[]}
 */
export function planDeEspera({ route, zona, ahora, zonaPersona = null }) {
  const inicio = route?.answers?.dateRange?.start
  const dias = [...(route?.days ?? [])].sort((a, b) => a.dayNumber - b.dayNumber)
  if (!inicio || !dias.length) return []
  const tz = zona || ZONA_POR_DEFECTO
  const ultimo = dias[dias.length - 1]
  const fin = addDias(inicio, ultimo.dayNumber - 1)
  const hayVuelta = Boolean(ultimo.isReturnLeg === true || route.departureFlightTime || ultimo.coche?.vuelta?.limite_t1)
  const filas = []
  const poner = (tipo, fecha, min, diaFecha, extra = '', zonaDeLaHora = tz) => {
    const instante = instanteDe(fecha, min, zonaDeLaHora)
    filas.push({ clave: `${tipo}:${diaFecha}${extra ? `:${extra}` : ''}`, tipo, fecha, min, instante, diaFecha, texto: '' })
  }
  for (const day of dias) {
    if (day === ultimo && hayVuelta) continue // el día de la vuelta no tiene resumen del día: tiene el del viaje
    const fecha = addDias(inicio, day.dayNumber - 1)
    const minResumen = minutoDelResumen(day, fecha, tz)
    poner('espera_dia', fecha, minResumen, fecha)
    // (V113k) «Has ganado un emblema exclusivo»: un poco antes de la hora del resumen del día (solo sale si hay uno por ver).
    poner('espera_exclusivo', fecha, Math.max(0, minResumen - EXCLUSIVO_ANTES_MIN), fecha)
  }
  // (V117b §2) El resumen del viaje: 60 min después de llegar (sin vuelta, al día siguiente); 24 h después, el libro. Nunca de noche (a las 9:00) y con la hora del MÓVIL de la persona (`travelers.zona`).
  for (const [tipo, m] of [['espera_viaje', momentoDeLaNotificacionDelResumen(route)], ['espera_libro', momentoDelLibro(route)]]) if (m) poner(tipo, m.fecha, m.min, fin, '', zonaPersona || tz)
  poner('espera_sorpresas', addDias(fin, PLAZO_DE_RECLAMAR_DIAS - SORPRESAS_ANTES_DIAS), SORPRESAS_MIN, fin)
  // (V113k) El plazo de reclamar son los 30 días de después del viaje: a los 15 días que quedan y a los 5.
  for (const quedan of PLAZO_AVISOS_QUEDAN) poner(`espera_plazo${quedan}`, addDias(fin, PLAZO_DE_RECLAMAR_DIAS - quedan), SORPRESAS_MIN, fin)
  poner('espera_vispera', addDias(inicio, -1), VISPERA_MIN, inicio)
  poner('espera_regalo', addDias(inicio, -REGALO_DIAS_ANTES), REGALO_MIN, inicio)
  // (V113t) «Mañana vuelas · Falta el billete de Marta»: el día antes de la ida y el día antes de la vuelta (el día de la ida y de la vuelta). En coche no hay billete.
  {
    const contenido = dias.filter((d) => !d.isReturnLeg).length
    const llegada = arrivalModeOf(route?.transportContext?.transport_option?.id, contenido)
    const vueltaModo = route?.returnTransportOptionId ? arrivalModeOf(route.returnTransportOptionId, contenido) : llegada
    if (llegada !== 'coche') poner('espera_billete', addDias(inicio, -1), BILLETE_MIN, inicio)
    if (hayVuelta && vueltaModo !== 'coche' && fin !== inicio) poner('espera_billete', addDias(fin, -1), BILLETE_MIN, fin)
  }
  // Lo que falta en RESERVAS: desde 7 días antes (si el viaje se crea más tarde, desde el día siguiente). Se repite el disparo hasta 2 días antes por si ese día no pudo ser; la marca impide que salga dos veces.
  for (let antes = RESERVAS_DIAS_ANTES; antes >= 2; antes--) {
    const fecha = addDias(inicio, -antes)
    poner('espera_vuelo', fecha, RESERVAS_MIN, inicio, fecha)
    poner('espera_entradas', fecha, RESERVAS_MIN + 5, inicio, fecha)
  }
  poner('espera_aniversario', unAnioDespues(inicio), ANIVERSARIO_MIN, inicio)
  const desde = ahora ? ahora.getTime() - MARGEN_MIN * 60000 : -Infinity
  return filas.filter((f) => f.instante.getTime() >= desde).sort((a, b) => a.instante - b.instante)
}

/* ---------------------------------------------------------------- Lo que falta en RESERVAS */
const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** La misma regla que «una excursión por día» de RESERVAS (`excursionDeUnDia`, src/lib/bookings.ts). */
function excursionDeUnDia(day) {
  if (!(day.dayType === 'excursion' || day.halfDayExcursion)) return null
  const opciones = day.excursions ?? []
  if (day.selectedExcursionId) return opciones.find((o) => o.id === day.selectedExcursionId) ?? null
  if (day.dayType !== 'excursion') return null
  const nombre = sinTildes(day.curatedTitle ?? day.title ?? '')
  return nombre ? opciones.find((o) => nombre.startsWith(sinTildes(String(o.title).replace(/\s*\(.*$/, '')))) ?? null : null
}

/**
 * Lo que aún no está guardado, con las mismas reglas que las fichas de RESERVAS (`ReservasPanel` y `buildEntradasBloque`).
 * @param {object} p.entradas `{ orden: {arriba, mas}, grupos: [{name, places}], sitios: string[] }` (los datos del destino, los mismos que da /api/destination-excursions)
 * @param {object} p.datos    los datos de artículos de `avisosDelViaje` (`{ articulos }`)
 */
export function loQueFaltaEnReservas({ route, bookings, entradas, datos = {} }) {
  const reservas = bookings?.reservations ?? []
  const dias = route?.days ?? []
  const contenido = dias.filter((d) => !d.isReturnLeg).length
  const llegada = arrivalModeOf(route?.transportContext?.transport_option?.id, contenido)
  const vuelta = route?.returnTransportOptionId ? arrivalModeOf(route.returnTransportOptionId, contenido) : llegada
  const vuelo = (llegada === 'avion' && !route?.arrivalFlightTime) || (vuelta === 'avion' && !route?.departureFlightTime)
  const primero = dias.find((d) => !d.isReturnLeg)
  // Con un solo día no se duerme fuera: no hay alojamiento que guardar.
  const noches = dias.filter((d) => !d.isReturnLeg).length > 1
  const puesto = primero ? bookings?.accommodationSelections?.[primero.id] : null
  const alojamiento = noches && !(puesto && (typeof puesto.name !== 'string' || puesto.name.trim() !== ''))

  const faltan = []
  const paradas = dias.flatMap((d) => (d.stops ?? []).filter((s) => !s.passThrough))
  const orden = entradas?.orden ?? { arriba: [], mas: [] }
  const grupos = entradas?.grupos ?? []
  const cubiertos = new Set(grupos.flatMap((g) => g.places))
  const extras = (entradas?.sitios ?? []).filter((n) => !orden.arriba.includes(n) && !orden.mas.includes(n) && !cubiertos.has(n) && !/^free tour\b/i.test(n))
  const freeTour = paradas.find((s) => s.isFreeTour) ?? null
  for (const nombre of [...orden.arriba, ...orden.mas, ...extras]) {
    const esFreeTour = Boolean(freeTour) && nombre === freeTour.name
    const lugares = esFreeTour ? [nombre] : grupos.find((g) => g.name === nombre)?.places ?? [nombre]
    const enRuta = esFreeTour || paradas.some((s) => lugares.includes(s.name) && !s.isFreeTour && s.visitMode !== 'fuera')
    if (!enRuta) continue
    const tiene = reservas.some((r) => r.kind === 'entrada' && (esFreeTour ? r.refId === 'Free Tour' : r.refId === nombre || (r.placeNames ?? []).some((p) => lugares.includes(p))))
    if (tiene) continue
    // (V113g) «Ya la tengo»: el viajero dice que ya la tiene (aún sin día ni hora): no es una entrada que falte. «Solo por fuera» ya queda fuera arriba (`visitMode: fuera`).
    if ((route?.entradasYaTengo ?? []).includes(nombre)) continue
    // En una lista, «Coliseo, Foro y Palatino» se dice «Coliseo» (si no, no se entiende dónde acaba cada nombre).
    const corto = nombre.split(',')[0].trim()
    const dicho = esFreeTour ? 'el Free Tour' : sitioDicho(datos, corto)
    faltan.push({ clase: 'entrada', nombre: esFreeTour ? 'Free Tour' : corto, a: dicho.startsWith('el ') ? `al ${dicho.slice(3)}` : `a ${dicho}` })
  }
  const vistas = new Set()
  for (const day of dias) {
    const excursion = excursionDeUnDia(day)
    if (!excursion || vistas.has(excursion.id)) continue
    vistas.add(excursion.id)
    if (reservas.some((r) => (r.kind === 'excursion' && r.refId === excursion.id) || r.unidaA === excursion.id)) continue
    const corto = tituloDelDia(day) || String(excursion.title).replace(/\s*\(.*$/, '')
    faltan.push({ clase: 'excursion', nombre: corto, a: `a ${corto}` })
  }
  return { vuelo, alojamiento, entradas: faltan }
}

/* ---------------------------------------------------------------- Lo ganado, dicho */
const unirY = (n) => (n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`)

/** «3 gemas y la medalla de bronce de Roma». `ganado` = lo que devuelve el resumen del día (`{ logro, escalon }[]`). */
export function loGanadoDicho(ganado, ciudad) {
  const lista = ganado ?? []
  if (!lista.length) return ''
  const partes = []
  const gemas = lista.filter((x) => x.logro === 'pedazo').length
  const medallas = lista.filter((x) => x.logro === 'sello').map((x) => String(x.escalon ?? '').split(':')[1]).filter(Boolean)
  const ocultos = lista.filter((x) => x.logro === 'emblema').length
  if (gemas) partes.push(gemas === 1 ? '1 gema' : `${gemas} gemas`)
  if (medallas.length === 1) partes.push(`la medalla de ${medallas[0]} de ${ciudad}`)
  else if (medallas.length > 1) partes.push(`${medallas.length} medallas`)
  if (ocultos) partes.push(ocultos === 1 ? '1 emblema' : `${ocultos} emblemas`)
  if (!partes.length) partes.push(lista.length === 1 ? '1 logro' : `${lista.length} logros`)
  return unirY(partes)
}
