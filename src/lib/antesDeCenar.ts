/**
 * (V124d, Eric) AL REORGANIZAR, una parada de día va ANTES de la cena: si cabe con la cena como mucho a la hora de cena tardía del destino (Roma: 21:30; en las tardes largas, 22:00), se queda antes; si no
 * cabe, pasa a otro día donde quepa (o a «Lugares pendientes»). Nunca a la noche. En un destino en coche cada día es una zona: no se mueven paradas sueltas. Lo de hora fija no se toca.
 * Sin consultas: los datos del destino ya están en memoria.
 */
import type { DayPlan, Route, Stop } from './types'
import { trasladoEntre } from './colocarEnSuHora'
import { catalogoEnMemoria } from './destinationPlacesApi'
import { esDeDia, posicionDeLaCena } from './franjaDelDia'
import { aplicarOpADia, conMeal, minDe } from './hoyCambiarPlan'
import { cargaDatosDeHorario, datosDeHorarioEnMemoria } from './horarioDeParada'
import { claveDeSitio, diaBloqueado, mejorDia } from './reorganizarMinimo'
import { grupoDe, gruposQueVanJuntos, meterBloque, sinParadas } from './vanJuntos'
import { esDestinoDeCoche } from './experienceCategoryBank'
import { displayStopName } from './format'

const hh = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const arriba = (m: number) => Math.ceil(m / 5) * 5
const esFija = (s: Stop) => Boolean(s.reservedId || s.reservationTime || s.isFreeTour || s.checkedInAt || s.isArrival || s.saltada)

/** La hora de cena tardía del destino (sus datos); con la cena a las 20:30 o más (tardes largas), la suya. */
export function cenaTardia(destino: string, horaDeLaCena: number): number {
  const datos = catalogoEnMemoria(destino)?.colocacion?.cena
  return horaDeLaCena >= 20 * 60 + 30 ? (minDe(datos?.hasta_larga) ?? 22 * 60) : (minDe(datos?.hasta) ?? 21 * 60 + 30)
}

/** Las horas del día hasta la cena: cada parada de día, cuando se llega (o a su hora, si es más tarde); `juntas` = sin esperas, lo más pronto posible. */
function horasHastaLaCena(route: Route, day: DayPlan, juntas: boolean): { horas: Map<string, number>; llegaACenar: number; hayDeDia: boolean } {
  const traslado = trasladoEntre(route, day)
  const horas = new Map<string, number>()
  let previa: Stop | null = null
  let fin = 0
  let hayDeDia = false
  // Juntando las horas, el día empieza a su primera hora de día (aunque esa parada se haya quedado la última) y con su rato para comer.
  const inicio = Math.min(...day.stops.filter((s) => esDeDia(s) && !s.saltada).map((s) => minDe(s.time) ?? Infinity))
  const comida = minDe(day.meals.find((m) => m.mealTime === 'lunch')?.time)
  let comido = comida == null
  for (const s of day.stops) {
    if (!esDeDia(s) || s.saltada) continue
    const propia = minDe(s.time)
    if (propia == null && !previa) continue
    let llega = previa ? arriba(fin + traslado(previa, s)) : juntas && Number.isFinite(inicio) ? inicio : (propia as number)
    if (juntas && !comido && llega >= (comida as number) && !esFija(s)) {
      llega += 75
      comido = true
    }
    const empieza = esFija(s) ? (propia ?? llega) : juntas ? llega : !previa ? (propia as number) : Math.max(propia ?? llega, llega)
    horas.set(s.id, empieza)
    fin = empieza + (s.durationMinutes || 0)
    previa = s
    hayDeDia = true
  }
  const cena = day.meals.find((m) => m.mealTime === 'dinner')
  const sitio = cena?.chosenRestaurant?.coordinates ?? cena?.coordinates
  // Lo que va DELANTE de algo de hora fija acaba a tiempo para llegar (una parada puesta antes del Free Tour no se queda con su hora de la noche).
  const orden = day.stops.filter((s) => horas.has(s.id))
  for (let i = orden.length - 2; i >= 0; i--) {
    const s = orden[i]
    const tope = (horas.get(orden[i + 1].id) as number) - traslado(s, orden[i + 1]) - (s.durationMinutes || 0)
    if (!esFija(s) && (horas.get(s.id) as number) > (horas.get(orden[i + 1].id) as number) && tope >= 0) horas.set(s.id, Math.floor(tope / 5) * 5)
  }
  const tramo = previa ? (sitio ? traslado(previa, { ...previa, coordinates: sitio, trayectoCoche: null }) : 15) : 0
  return { horas, llegaACenar: fin + tramo, hayDeDia }
}

/** El día como quedaría con el orden suelto (las horas son los huecos del día y se reparten por posición; lo reservado, en la suya). */
export function conOrden(day: DayPlan, order: string[]): DayPlan {
  const porId = new Map(day.stops.map((s) => [s.id, s]))
  if (order.length !== day.stops.length || order.some((id) => !porId.has(id))) return day
  const huecos = day.stops.filter((s) => !s.reservedId).map((s) => s.time)
  let n = 0
  return { ...day, stops: order.map((id) => porId.get(id) as Stop).map((s) => (s.reservedId ? s : { ...s, time: huecos[n++] ?? s.time })) }
}

export interface AcomodadoAntesDeCenar {
  /** Los días que cambian, ya como quedan. */
  dias: Map<string, DayPlan>
  movidas: Map<string, string[]>
}

export async function acomodarAntesDeCenar(route: Route, dayIds: string[], trabajo: Map<string, DayPlan>): Promise<AcomodadoAntesDeCenar> {
  const dias = new Map<string, DayPlan>()
  const movidas = new Map<string, string[]>()
  const poner = (day: DayPlan, ids: string[]) => {
    trabajo.set(day.id, day)
    dias.set(day.id, day)
    movidas.set(day.id, [...(movidas.get(day.id) ?? []), ...ids])
  }
  const enCoche = esDestinoDeCoche(route.destination)
  for (const dayId of dayIds) {
    let day = trabajo.get(dayId)
    if (!day || day.isReturnLeg || day.dayType === 'excursion' || day.interruptor?.mode === 'excursion' || diaBloqueado(route, day)) continue
    const cena = day.meals.find((m) => m.mealTime === 'dinner')
    const horaDeCena = minDe(cena?.time)
    if (!cena || horaDeCena == null) continue
    await cargaDatosDeHorario(route.destination).catch(() => undefined) // (también trae la hora de cena tardía; sin red desde la memoria)
    const tope = cenaTardia(route.destination, horaDeCena)
    const sobra = (d: DayPlan, juntas: boolean) => horasHastaLaCena(route, d, juntas).llegaACenar > tope
    const actual = horasHastaLaCena(route, day, false)
    // En un día que se está reordenando, además, ninguna parada puede llevar una hora posterior a la de la que va detrás.
    const alReves = day !== route.days.find((d) => d.id === dayId) && day.stops.some((s) => actual.horas.has(s.id) && (minDe(s.time) ?? 0) > (actual.horas.get(s.id) as number))
    // Solo se toca un día en el que hay DE VERDAD una parada de día en la noche: en la franja «noche», a la hora de la cena o más tarde, o que acaba pasada la cena tardía. Un día normal del motor no se mira.
    const deNoche = day.stops.some((s) => esDeDia(s) && !s.saltada && (s.franja === 'noche' || (minDe(s.time) ?? 0) >= horaDeCena || (minDe(s.time) ?? 0) + (s.durationMinutes || 0) > tope))
    if (!actual.hayDeDia || (!deNoche && !alReves)) continue
    const fuera: string[] = []
    // Si ni juntando las horas cabe, sale la última parada de día que se puede mover: al día donde quepa.
    for (let vuelta = 0; !enCoche && vuelta < 4 && deNoche && sobra(day, true); vuelta++) {
      // (V125g §3) Primero sale lo que no va en ningún grupo; un grupo sale entero a otro día si cabe.
      const grupos = gruposQueVanJuntos(route.destination)
      const movible = (s: Stop) => esDeDia(s) && !esFija(s) && !s.isSunset
      const acompanada = (s: Stop) => {
        const g = grupoDe(grupos, s.name)
        return Boolean(g && day!.stops.some((o) => o.id !== s.id && esDeDia(o) && grupoDe([g], o.name)))
      }
      let i = day.stops.map((s) => movible(s) && !acompanada(s)).lastIndexOf(true)
      if (i < 0) {
        i = day.stops.map(movible).lastIndexOf(true)
        if (i < 0) break
        const g = grupoDe(grupos, day.stops[i].name)
        const bloque = g ? g.sitios.flatMap((n) => day!.stops.filter((s) => movible(s) && claveDeSitio(s.name) === claveDeSitio(n))) : []
        if (bloque.length > 1) {
          const ids = new Set(bloque.map((s) => s.id))
          const origen = sinParadas(day, ids)
          const otro = route.days.find((d) => {
            const x = trabajo.get(d.id) as DayPlan
            return d.dayNumber > origen.dayNumber && !diaBloqueado(route, x) && !x.isReturnLeg && x.dayType !== 'excursion' && x.dayType !== 'manual' && !x.isExcursionDay && x.interruptor?.mode !== 'excursion' && meterBloque(route, x, bloque, datosDeHorarioEnMemoria(route.destination), enCoche) != null
          })
          if (otro) {
            poner(meterBloque(route, trabajo.get(otro.id) as DayPlan, bloque, datosDeHorarioEnMemoria(route.destination), enCoche) as DayPlan, [...ids])
            day = origen
            trabajo.set(day.id, day)
            fuera.push(...ids)
            continue
          }
        }
      }
      const parada: Stop = day.stops[i]
      day = aplicarOpADia(day, { t: 'sacar', dia: day.id, stop: parada, indice: i, ...conMeal(day, i, false) }, 'adelante')
      trabajo.set(day.id, day)
      const destino = mejorDia(route, trabajo, day, parada, datosDeHorarioEnMemoria(route.destination), enCoche, new Date().toISOString().slice(0, 10))
      if (destino) poner(destino.dia, [parada.id])
      else day = { ...day, spareStops: [...(day.spareStops ?? []), { ...parada, spareReason: `${displayStopName(parada.name)} no cabe antes de cenar.` }] }
      fuera.push(parada.id)
    }
    // Si con sus horas ya cabe, se respetan; si no, se juntan (lo más pronto posible).
    const suyas = horasHastaLaCena(route, day, false)
    const juntas = deNoche && suyas.llegaACenar > tope ? horasHastaLaCena(route, day, true) : null
    const plan = juntas && juntas.llegaACenar <= tope ? juntas : suyas
    const horas = plan.horas
    const stops = day.stops.map((s) => {
      const t = horas.get(s.id)
      return t == null || hh(t) === s.time ? s : { ...s, time: hh(t), nextLegPending: true }
    })
    const nuevaCena = deNoche ? Math.max(horaDeCena, Math.min(arriba(plan.llegaACenar), tope)) : horaDeCena
    const meals = nuevaCena === horaDeCena ? day.meals : day.meals.map((m) => (m === cena ? { ...m, time: hh(nuevaCena), ...(m.windowEnd ? { windowEnd: hh(nuevaCena + 90) } : {}) } : m))
    const at = posicionDeLaCena(stops, -1, false)
    if (!fuera.length && stops.every((s, i) => s === day!.stops[i]) && meals === day.meals) continue
    poner({ ...day, stops, meals, mealAfter: { ...(day.mealAfter ?? {}), ...(at >= 0 ? { dinner: at } : {}) }, cenaAMano: false }, fuera)
  }
  return { dias, movidas }
}
