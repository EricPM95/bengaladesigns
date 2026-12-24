/** (V115b §4) «TU VIAJE EN EL MAPA»: solo lo HECHO y solo de los días ya acabados. Cuentas puras (más la marca local de «HOY me detectó aquí»). */
import { dayColor, dayColorIndex } from './dayColors'
import { hasRealCoordinates } from './distanceMock'
import { kmAPie } from './kmAPie'
import { numberedStopsOf } from './stopKind'
import { todayIso } from './dateRange'
import { yaLlegoACasa } from './finDelViaje'
import type { DayPlan, Route } from './types'
import type { FotoViaje } from './fotosViaje'

const CLAVE = (viaje: string) => `trazo:paradas-detectadas:${viaje}`
const claveDeParada = (dia: number, nombre: string) => `${dia}|${nombre}`

/** HOY ha visto con la ubicación (o [Ya he llegado]) que estás en esta parada: cuenta como hecha. Se guarda en el móvil. */
export function anotarDetectada(viaje: string, dia: number, nombre: string): void {
  try {
    const van = detectadas(viaje)
    if (van.has(claveDeParada(dia, nombre))) return
    window.localStorage.setItem(CLAVE(viaje), JSON.stringify([...van, claveDeParada(dia, nombre)]))
  } catch {
    /* sin almacenamiento */
  }
}
export function detectadas(viaje: string): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(CLAVE(viaje)) ?? '[]') as string[])
  } catch {
    return new Set()
  }
}

export interface ParadaDelMapa {
  id: string
  nombre: string
  lat: number
  lng: number
  dia: number
  dayId: string
  /** La primera foto del viajero en esa parada (miniatura), o null. */
  foto: string | null
  /** La foto de la app de ese sitio (se enseña más apagada si no hay del viajero). */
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

export function diasDelMapa(route: Route, fotos: readonly FotoViaje[], conPase: boolean, hoy: string = todayIso(), vistas: Set<string> = detectadas(route.id)): DiaDelMapa[] {
  return route.days
    .filter((d) => !d.isReturnLeg || numberedStopsOf(d).length > 0)
    .map((plan, i) => {
      const fecha = fechaDelDia(route, plan.dayNumber)
      const acabado = Boolean(fecha && fecha < hoy) || yaLlegoACasa(route, hoy) // (V117b §2) con el viaje terminado, también el último día
      const paradas = !acabado
        ? []
        : numberedStopsOf(plan)
            .filter((s) => hasRealCoordinates(s.coordinates))
            .map((s, orden) => {
              const suyas = fotos.filter((f) => f.dayNumber === plan.dayNumber && f.stopName === s.name).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
              // Sin pase solo cuentan las fotos.
              const hecha = suyas.length > 0 || (conPase && (Boolean(s.checkedInAt) || vistas.has(claveDeParada(plan.dayNumber, s.name))))
              const cuando = s.checkedInAt ?? suyas[0]?.createdAt ?? null
              return { hecha, orden, cuando, parada: { id: s.id, nombre: s.name, lat: s.coordinates.lat, lng: s.coordinates.lng, dia: plan.dayNumber, dayId: plan.id, foto: suyas[0] ? suyas[0].urlMin || suyas[0].url : null, fotoDelSitio: s.photoUrl ?? null, fotos: suyas } }
            })
            .filter((x) => x.hecha)
            // En el orden en que se hicieron; sin hora, en el de la ruta.
            .sort((a, b) => (a.cuando && b.cuando ? a.cuando.localeCompare(b.cuando) : a.orden - b.orden))
            .map((x) => x.parada)
      const f = fecha ? new Date(`${fecha}T12:00:00Z`) : null
      return { dia: plan.dayNumber, dayId: plan.id, etiqueta: f ? `${SEMANA[f.getUTCDay()]} ${f.getUTCDate()}` : `Día ${plan.dayNumber}`, color: dayColor(dayColorIndex(plan, i)), acabado, paradas, plan }
    })
}

/** «4 días · 18 paradas» (de los días que ya cuentan). */
export function totalesDelMapa(dias: readonly DiaDelMapa[]): { dias: number; paradas: number } {
  const con = dias.filter((d) => d.paradas.length > 0)
  return { dias: con.length, paradas: con.reduce((n, d) => n + d.paradas.length, 0) }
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
