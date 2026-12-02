import type { Coordinates, DayPlan, Route, Stop } from './types'
import type { CompaneroDelDestino, DestinationPlace, ExperienciaDeNoche } from './destinationPlacesApi'
import { hasRealCoordinates } from './distanceMock'
import { viajeMin, type Propuesta } from './hoyCambiarPlan'
import { restaurantesAbiertos, type RestauranteCerca } from './hoyComer'
import { minutosDe } from './hoyParada'
import { NOCHE } from './textosCompanero'

/**
 * (V93b §2) «¿Te quedan ganas? Ideas para esta noche»: SOLO lo que es verdad y tiene sentido ahora, de los datos del destino (nada escrito para una ciudad):
 *  · la cena: la del día si la hay y aún no ha pasado; si el día no tiene sitio para cenar, uno abierto ahora y cerca;
 *  · una experiencia nocturna: un paseo de varias paradas (con [Añadir a esta noche]) o, si no queda ninguno, una experiencia suelta;
 *  · un mirador iluminado que no vaya ya en el paseo.
 * Antes de las 23:00; a 30 min como mucho; sin repetir una nocturna que ya está en la ruta. Sin nada, lista vacía (y entonces no hay botón). Archivo puro: sin React ni red.
 */
export const HASTA_LAS_MIN = 23 * 60
const CENAR_CERCA_DESDE = 18 * 60 + 30
const CENAR_CERCA_HASTA = 22 * 60 + 30
/** El mirador marcado «solo antes de cenar» no se propone a partir de esta hora. */
const MIRADOR_ANTES_DE_CENAR_MIN = 21 * 60
const CERCA_MIN = 30
const NOCHE_DESDE_MIN = 20 * 60

export const sinNoche = (t: string): string => t.replace(/\s*\(noche\)\s*$/i, '').normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().trim()

export type IdeaDeNoche =
  | { tipo: 'tu_cena'; nombre: string; coordinates: Coordinates; minutos: number | null }
  | { tipo: 'cenar_cerca'; restaurante: RestauranteCerca }
  | { tipo: 'paseo'; id: string; nombre: string; paradas: ExperienciaDeNoche[]; minutos: number | null }
  | { tipo: 'experiencia' | 'mirador'; experiencia: ExperienciaDeNoche; minutos: number | null }

export function ideasDeNoche(p: { route: Route; day: DayPlan; dateIso: string; ahoraMin: number; origen: Coordinates | null; enCoche: boolean; lugares: DestinationPlace[]; companero: CompaneroDelDestino | null }): IdeaDeNoche[] {
  if (p.ahoraMin >= HASTA_LAS_MIN) return []
  const hayOrigen = Boolean(p.origen && hasRealCoordinates(p.origen))
  const a = (c: Coordinates): number | null => (hayOrigen ? viajeMin({ coordinates: p.origen as Coordinates }, { coordinates: c }, p.enCoche) : null)
  const cerca = (m: number | null): boolean => m == null || m <= CERCA_MIN
  const ideas: IdeaDeNoche[] = []

  const cena = p.day.meals.find((m) => m.mealTime === 'dinner')
  const sitio = cena?.chosenRestaurant ?? cena?.recommendedRestaurant ?? null
  const horaCena = minutosDe(cena?.time)
  if (sitio && hasRealCoordinates(sitio.coordinates)) {
    if (p.ahoraMin < (horaCena ?? NOCHE_DESDE_MIN) + 120) ideas.push({ tipo: 'tu_cena', nombre: sitio.name, coordinates: sitio.coordinates, minutos: a(sitio.coordinates) })
  } else if (!cena?.noRestaurant && hayOrigen && p.ahoraMin >= CENAR_CERCA_DESDE && p.ahoraMin <= CENAR_CERCA_HASTA) {
    const abierto = restaurantesAbiertos({ restaurantes: p.lugares.filter((l) => l.kind === 'restaurant'), origen: p.origen, dateIso: p.dateIso, ahoraMin: p.ahoraMin, enCoche: p.enCoche, limite: 40 }).find((r) => !r.revisaHorario && (r.tipo == null || r.tipo === 'Restaurante' || r.tipo === 'Pizzería'))
    if (abierto) ideas.push({ tipo: 'cenar_cerca', restaurante: abierto })
  }

  const sueltas = new Map((p.companero?.noche.sueltas ?? []).map((e) => [e.nombre, e]))
  const yaEnLaRuta = new Set(p.route.days.flatMap((d) => d.stops.filter((s) => s.isNightExperience && !s.saltada).map((s) => sinNoche(s.name))))
  const vale = (e: ExperienciaDeNoche): boolean => !yaEnLaRuta.has(sinNoche(e.nombre)) && !yaEnLaRuta.has(sinNoche(e.lugar)) && !(e.solo_antes_de_cenar && p.ahoraMin >= Math.min(horaCena ?? MIRADOR_ANTES_DE_CENAR_MIN, MIRADOR_ANTES_DE_CENAR_MIN))

  const paseos = (p.companero?.noche.paseos ?? [])
    .map((w) => ({ w, paradas: w.recorrido.map((n) => sueltas.get(n)).filter((e): e is ExperienciaDeNoche => e != null && vale(e)).slice(0, w.maximo ?? undefined) }))
    .filter((x) => x.paradas.length >= 2)
    .map((x) => ({ ...x, minutos: a(x.paradas[0].coordinates) }))
    .filter((x) => cerca(x.minutos))
    .sort((x, y) => (x.minutos ?? 0) - (y.minutos ?? 0) || y.paradas.length - x.paradas.length)
  const paseo = paseos[0] ?? null
  const enElPaseo = new Set((paseo?.paradas ?? []).map((e) => e.nombre))
  const sobran = [...sueltas.values()]
    .filter((e) => vale(e) && !enElPaseo.has(e.nombre))
    .map((e) => ({ experiencia: e, minutos: a(e.coordinates) }))
    .filter((x) => cerca(x.minutos))
    .sort((x, y) => (x.minutos ?? 0) - (y.minutos ?? 0))
  if (paseo) ideas.push({ tipo: 'paseo', id: paseo.w.id, nombre: paseo.w.nombre, paradas: paseo.paradas, minutos: paseo.minutos })
  else {
    const una = sobran.find((x) => !x.experiencia.mirador)
    if (una) ideas.push({ tipo: 'experiencia', ...una })
  }
  const mirador = sobran.find((x) => x.experiencia.mirador)
  if (mirador) ideas.push({ tipo: 'mirador', ...mirador })
  return ideas
}

const sube10 = (m: number): number => Math.ceil(m / 10) * 10
const hhmm = (m: number): string => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** [Añadir a esta noche]: las paradas del paseo entran AL FINAL del día (en DÍAS y en HOY, que las guía una a una). Nada de lo que ya hay se mueve; con [Deshacer]. */
export function proponerNoche(p: { day: DayPlan; paseo: { id: string; nombre: string; paradas: ExperienciaDeNoche[] }; ahoraMin: number; origen: Coordinates | null; enCoche: boolean }): Propuesta {
  const cena = p.day.meals.find((m) => m.mealTime === 'dinner')
  const horaCena = minutosDe(cena?.time)
  let desde: { coordinates: Coordinates } | null = p.origen ? { coordinates: p.origen } : null
  let reloj = p.ahoraMin
  const stops = p.paseo.paradas.map((e, i): Stop => {
    reloj += viajeMin(desde, { coordinates: e.coordinates }, p.enCoche)
    if (i === 0) reloj = Math.max(reloj, NOCHE_DESDE_MIN, horaCena != null && p.ahoraMin < horaCena + 90 ? horaCena + 90 : 0)
    reloj = sube10(reloj)
    const stop: Stop = {
      id: `noche-${p.day.id}-${sinNoche(e.nombre).replace(/[^a-z0-9]+/g, '-')}`,
      time: hhmm(reloj),
      name: e.nombre,
      description: e.descripcion,
      durationMinutes: e.duracion ?? 30,
      coordinates: e.coordinates,
      photoUrl: '',
      photoName: e.lugar,
      wikipediaTitle: e.wikipedia_title ?? null,
      isNightExperience: true,
      nightWalkName: p.paseo.nombre,
      addedByUser: true,
    }
    reloj += stop.durationMinutes
    desde = { coordinates: e.coordinates }
    return stop
  })
  const fin = p.day.stops.length
  return {
    id: `noche-${p.day.id}-${p.paseo.id}`,
    tipo: 'anadir',
    intro: '',
    cambia: { titulo: p.paseo.nombre, detalle: '' },
    mantiene: { titulo: '', detalle: '' },
    ops: stops.map((stop, i) => ({ t: 'meter' as const, dia: p.day.id, stop, indice: fin + i, mealAntes: p.day.mealAfter, mealDespues: p.day.mealAfter })),
    avisoTexto: NOCHE.anadido(p.paseo.nombre),
    quitadas: [],
    corridas: 0,
    intactas: [],
  }
}
