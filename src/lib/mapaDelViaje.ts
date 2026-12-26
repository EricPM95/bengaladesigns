/**
 * (V115b §4; V120a) «TU VIAJE EN EL MAPA»: cada día ya acabado, con TODAS las paradas de la ruta que la persona tenía ese día al acabarlo (con o sin ubicación, con o sin fotos). Sin preguntas.
 *  · SIN PASE: todas las de la ruta de ese día (las eliminadas ya no están en ella).
 *  · CON PASE: igual, menos las que acabaron en «Pendientes» (`saltada`) sin marcar; las mandadas a otro día ya no están en ese día. Las marcadas «He terminado» o «Visto» salen siempre.
 * Un día se acaba a las 00:00 del día siguiente (el último, con la regla del final del viaje); con pase, además, al marcar «He terminado» en su última parada (si luego se añade otra, se vuelve a abrir).
 * La foto de la ruta de cada día acabado se guarda en la propia ruta (`route.mapaDias`, `cerrarDiasDelMapa`), para que lo que se cambie después (la hoja de la mañana) no borre nada del mapa.
 * Cuentas puras. SOLO para el mapa y los recuerdos: las recompensas siguen pidiendo estar allí de verdad.
 */
import { dayColor, dayColorIndex } from './dayColors'
import { diasDelViaje } from './duracionViaje'
import { hasRealCoordinates } from './distanceMock'
import { kmAPie } from './kmAPie'
import { getPoolPhoto } from './placePhoto'
import { numberedStopsOf } from './stopKind'
import { todayIso } from './dateRange'
import { yaLlegoACasa } from './finDelViaje'
import type { DayPlan, DiaDelMapaGuardado, Route, Stop } from './types'
import type { FotoViaje } from './fotosViaje'

export interface ParadaDelMapa {
  id: string
  nombre: string
  lat: number
  lng: number
  dia: number
  dayId: string
  /** La primera foto del viajero en esa parada (miniatura), o null. */
  foto: string | null
  /** La foto de la app de ese sitio (si no hay del viajero; en color normal). */
  fotoDelSitio: string | null
  fotos: FotoViaje[]
}
export interface DiaDelMapa {
  dia: number
  dayId: string
  /** «Jue 24». */
  etiqueta: string
  color: string
  acabado: boolean
  paradas: ParadaDelMapa[]
  plan: DayPlan
}

const SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']

export function fechaDelDia(route: Route, dia: number): string | null {
  const inicio = route.answers?.dateRange?.start
  if (!inicio) return null
  return new Date(Date.parse(`${inicio}T12:00:00Z`) + (dia - 1) * 86_400_000).toISOString().slice(0, 10)
}

/** ¿Se da hoy por acabado antes de medianoche? La última parada del día está marcada y, desde que se cerró, no se ha añadido ninguna sin marcar. */
export function cerradoAntesDeMedianoche(plan: DayPlan, guardado: DiaDelMapaGuardado | undefined): boolean {
  const van = numberedStopsOf(plan).filter((s) => !s.saltada)
  if (!van.length || !van[van.length - 1].checkedInAt) return false
  return !guardado || guardado.definitivo || van.every((s) => Boolean(s.checkedInAt) || guardado.ids.includes(s.id))
}

/** Lo que se guarda de una parada: lo justo para pintarla y contar los km y las horas. */
const resumida = (s: Stop): Stop =>
  ({ id: s.id, name: s.name, coordinates: s.coordinates, durationMinutes: s.durationMinutes, photoUrl: s.photoUrl, checkedInAt: s.checkedInAt ?? null, saltada: Boolean(s.saltada), trayectoCoche: s.trayectoCoche }) as Stop

/**
 * Apunta en la ruta los días que ya están acabados (`route.mapaDias`). `antes` es la ruta de justo antes del último cambio: si el día se acabó y lo primero que pasa después es un cambio
 * (la hoja de la mañana lo manda a otro día o a Pendientes), la foto se saca de como estaba. Devuelve la misma ruta si no hay nada que apuntar.
 */
export function cerrarDiasDelMapa(route: Route, antes: Route | null, hoy: string = todayIso()): Route {
  if (!route.answers?.dateRange?.start || route.ligero) return route
  const previa = antes && antes.id === route.id && !antes.ligero ? antes : null
  const llegado = yaLlegoACasa(route, hoy)
  const guardados: Record<string, DiaDelMapaGuardado> = { ...(route.mapaDias ?? {}) }
  let cambia = false
  for (const plan of route.days) {
    const fecha = fechaDelDia(route, plan.dayNumber)
    if (!fecha) continue
    let g: DiaDelMapaGuardado | undefined = guardados[plan.id]
    // Con otras fechas, lo apuntado ya no vale.
    if (g && g.fecha !== fecha) {
      delete guardados[plan.id]
      g = undefined
      cambia = true
    }
    if (fecha < hoy || llegado) {
      if (g?.definitivo) continue
      const deAntes = previa?.mapaDias?.[plan.id]
      if (deAntes?.definitivo && deAntes.fecha === fecha) guardados[plan.id] = deAntes
      else {
        const paradas = numberedStopsOf(previa?.days.find((d) => d.id === plan.id) ?? plan).map(resumida)
        guardados[plan.id] = { fecha, definitivo: true, ids: paradas.map((s) => s.id), paradas }
      }
      cambia = true
    } else if (g?.definitivo) {
      // La fecha ha vuelto atrás (modo de pruebas): el día vuelve a estar abierto.
      delete guardados[plan.id]
      cambia = true
    } else if (fecha === hoy && !g && cerradoAntesDeMedianoche(plan, undefined)) {
      guardados[plan.id] = { fecha, definitivo: false, ids: numberedStopsOf(plan).map((s) => s.id) }
      cambia = true
    }
  }
  return cambia ? { ...route, mapaDias: guardados } : route
}

/**
 * (V124e §1) TODOS los días del viaje, en orden, también los de llegada y vuelta sin paradas («29 – 31 dic · 3 días»). Con fechas mandan las del calendario: el día que la ruta no tiene entra
 * vacío, y un día de vuelta de más (fuera de las fechas) solo cuenta si tiene paradas.
 */
export function diasDeTodoElViaje(route: Route): DayPlan[] {
  const total = route.answers?.dateRange?.start && route.answers.dateRange.end ? diasDelViaje(route) : 0
  if (!total) return route.days
  const salida = route.days.filter((d) => d.dayNumber <= total || numberedStopsOf(d).length > 0)
  for (let n = 1; n <= total; n++) if (!salida.some((d) => d.dayNumber === n)) salida.push({ id: `dia-sin-paradas-${n}`, dayNumber: n, stops: [] } as unknown as DayPlan)
  return salida.sort((a, b) => a.dayNumber - b.dayNumber)
}

export function diasDelMapa(route: Route, fotos: readonly FotoViaje[], conPase: boolean, hoy: string = todayIso()): DiaDelMapa[] {
  const llegado = yaLlegoACasa(route, hoy) // (V117b §2) con el viaje terminado, también el último día
  return diasDeTodoElViaje(route)
    .map((plan, i) => {
      const fecha = fechaDelDia(route, plan.dayNumber)
      const guardado = route.mapaDias?.[plan.id]
      const valido = guardado && guardado.fecha === fecha ? guardado : undefined
      const pasado = Boolean(fecha && fecha < hoy) || llegado
      const acabado = pasado || (conPase && fecha === hoy && cerradoAntesDeMedianoche(plan, valido))
      const deLaRuta = numberedStopsOf(plan)
      const delDia = pasado && valido?.definitivo && valido.paradas ? valido.paradas : deLaRuta
      // Un «Visto» o «He terminado» puesto después de cerrar el día también cuenta.
      const hecha = (s: Stop) => Boolean(s.checkedInAt) || deLaRuta.some((x) => x.id === s.id && x.checkedInAt)
      const lista = !acabado ? [] : delDia.filter((s) => hasRealCoordinates(s.coordinates) && (!conPase || !s.saltada || hecha(s)))
      const paradas = lista.map((s) => {
        const suyas = fotos.filter((f) => f.dayNumber === plan.dayNumber && f.stopName === s.name).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        return { id: s.id, nombre: s.name, lat: s.coordinates.lat, lng: s.coordinates.lng, dia: plan.dayNumber, dayId: plan.id, foto: suyas[0] ? suyas[0].urlMin || suyas[0].url : null, fotoDelSitio: s.photoUrl || getPoolPhoto(route.destination, s.name), fotos: suyas }
      })
      const f = fecha ? new Date(`${fecha}T12:00:00Z`) : null
      // El plan del mapa (km y horas): exactamente las paradas que salen.
      return { dia: plan.dayNumber, dayId: plan.id, etiqueta: f ? `${SEMANA[f.getUTCDay()]} ${f.getUTCDate()}` : `Día ${plan.dayNumber}`, color: dayColor(dayColorIndex(plan, i)), acabado, paradas, plan: { ...plan, stops: lista.map((s) => ({ ...s, saltada: false })) } }
    })
}

/** «4 días · 18 paradas»: (V124e §1) los días son TODOS los del viaje; las paradas, las que ya salen en el mapa. */
export function totalesDelMapa(dias: readonly DiaDelMapa[]): { dias: number; paradas: number } {
  return { dias: dias.length, paradas: dias.reduce((n, d) => n + d.paradas.length, 0) }
}

export interface PinEnPantalla {
  x: number
  y: number
}
/**
 * (V124e §2) Qué pins se tocan en pantalla: se juntan (también en cadena) hasta que ningún círculo pisa a otro. Cada grupo lleva los índices que junta y su centro. Ninguno desaparece.
 */
export function juntarPines(pines: readonly PinEnPantalla[], distancia: number): { indices: number[]; x: number; y: number }[] {
  const grupos = pines.map((p, i) => ({ indices: [i], x: p.x, y: p.y }))
  for (let junto = true; junto; ) {
    junto = false
    for (let a = 0; a < grupos.length && !junto; a++) {
      for (let b = a + 1; b < grupos.length && !junto; b++) {
        if (Math.hypot(grupos[a].x - grupos[b].x, grupos[a].y - grupos[b].y) >= distancia) continue
        const indices = [...grupos[a].indices, ...grupos[b].indices].sort((m, n) => m - n)
        grupos[a] = { indices, x: indices.reduce((s, i) => s + pines[i].x, 0) / indices.length, y: indices.reduce((s, i) => s + pines[i].y, 0) / indices.length }
        grupos.splice(b, 1)
        junto = true
      }
    }
  }
  return grupos
}

/** «24–27 dic», «30 dic – 2 ene», «24 dic». */
export function fechasCortasDelViaje(inicio: string | null | undefined, fin: string | null | undefined): string {
  if (!inicio) return ''
  const trozos = (iso: string) => {
    const d = new Date(`${iso}T12:00:00Z`)
    return { dia: d.getUTCDate(), mes: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'][d.getUTCMonth()] }
  }
  const a = trozos(inicio)
  if (!fin || fin === inicio) return `${a.dia} ${a.mes}`
  const b = trozos(fin)
  return a.mes === b.mes ? `${a.dia}–${b.dia} ${a.mes}` : `${a.dia} ${a.mes} – ${b.dia} ${b.mes}`
}

export function cifrasDelMapa(dias: readonly DiaDelMapa[], elegido: number | null): { valor: string; unidad: string }[] {
  const km = (lista: readonly DiaDelMapa[]) => lista.reduce((n, d) => n + (d.paradas.length ? kmAPie({ ...d.plan, stops: d.plan.stops.filter((s) => d.paradas.some((p) => p.id === s.id)) }) : 0), 0)
  const enKm = (n: number) => (n < 10 ? n.toFixed(1).replace('.0', '').replace('.', ',') : String(Math.round(n)))
  if (elegido === null) {
    const t = totalesDelMapa(dias)
    return [
      { valor: String(t.dias), unidad: t.dias === 1 ? 'día' : 'días' },
      { valor: String(t.paradas), unidad: t.paradas === 1 ? 'parada' : 'paradas' },
      { valor: `${enKm(km(dias))} km`, unidad: 'a pie' },
    ]
  }
  const d = dias.find((x) => x.dia === elegido)
  const lista = d ? [d] : []
  const min = d ? d.plan.stops.filter((s) => d.paradas.some((p) => p.id === s.id)).reduce((n, s) => n + (s.durationMinutes || 0), 0) : 0
  const n = d?.paradas.length ?? 0
  return [
    { valor: String(n), unidad: n === 1 ? 'parada' : 'paradas' },
    { valor: `${enKm(km(lista))} km`, unidad: 'a pie' },
    { valor: `${Math.round(min / 60)} h`, unidad: 'de actividad' },
  ]
}

const VISTO = (viaje: string) => `trazo:mapa-animado:${viaje}`
export function diasYaAnimados(viaje: string): number[] {
  try {
    return JSON.parse(window.localStorage.getItem(VISTO(viaje)) ?? '[]') as number[]
  } catch {
    return []
  }
}
export function apuntarAnimados(viaje: string, dias: number[]): void {
  try {
    window.localStorage.setItem(VISTO(viaje), JSON.stringify([...new Set([...diasYaAnimados(viaje), ...dias])]))
  } catch {
    /* sin almacenamiento */
  }
}
