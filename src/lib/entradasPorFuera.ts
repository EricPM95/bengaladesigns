/**
 * (V113g, Eric 22-dic) «SOLO POR FUERA» y «YA LA TENGO»: los cuatro estados de un sitio con entrada.
 *   Por reservar (rojo) · Ya la tengo (aún sin día ni hora) · Reservada (con su hora) · Solo por fuera (etiqueta suave con un ojo).
 * «Solo por fuera» y «Ya la tengo» ya no cuentan como pendientes (RESERVAS, «!» del menú, avisos, «lo que te queda por preparar» de HOY).
 *
 * DÓNDE SE GUARDA (dentro del viaje, sin migración: campos de la ruta, como `excursionesComoVas`):
 *  - `route.entradasPorFuera`: nombres de LUGAR (el de la parada: «Coliseo») que el viajero ve solo por fuera. Cada parada de ese lugar lleva `antesDeIrPorFuera` (su duración y su modo de antes, para volver por dentro) y
 *    pasa a `visitMode: 'fuera'` con su tiempo corto (`minutos_fuera` de los datos del sitio; sin dato, 20 min). Las demás paradas del día, sin pase o con él, adelantan su hora lo que se libera.
 *  - `route.entradasYaTengo`: nombres de ENTRADA (los de RESERVAS: «Coliseo, Foro y Palatino») que el viajero dice que ya tiene. No lleva día ni hora: mientras no los tenga, no se coloca en la ruta.
 * Es UNA sola marca para RESERVAS y para DÍAS: si cambia en un sitio, cambia en el otro.
 *
 * Qué sitios admiten «por fuera» sale de un dato del sitio (`solo_por_dentro: true` en `data/pipeline_v2/<destino>.json`): los museos y las visitas que solo se hacen por dentro (Museos Vaticanos, Galería Borghese,
 * Cúpula de San Pedro, Catacumbas…) no llevan la línea. Qué sitios comparten entrada sale del dato `entradas_reservas` del destino (`info.entradas`).
 */
import type { DayPlan, Route, Stop } from './types'
import { minutesToTime, parseTimeToMinutes, roundUpToQuarterHour } from './time'
import { enLista } from './nombresCortos'
import { elSitio, sitioEnPlural } from './articulos'

/** Cuánto dura ver un sitio por fuera si sus datos no lo dicen («unos 20 min»). */
export const MINUTOS_POR_FUERA = 20

const minutosRegistrados = new Map<string, number>()
/** Apunta los minutos de verlos por fuera de un destino (`por_fuera.minutos` de `/api/destination-excursions`: sin consultas nuevas). */
export function registrarMinutosPorFuera(lista: Record<string, number> | null | undefined): void {
  for (const [nombre, minutos] of Object.entries(lista ?? {})) if (Number.isFinite(minutos) && minutos > 0) minutosRegistrados.set(nombre, minutos)
}
export const minutosPorFuera = (nombre: string): number => minutosRegistrados.get(nombre) ?? MINUTOS_POR_FUERA

/** ¿Esta parada es de las que llevan entrada y pueden verse por fuera? (No el Free Tour, ni lo «de paso», ni una pausa, ni un paseo.) */
export const esParadaConEntrada = (stop: Stop): boolean => !stop.passThrough && !stop.isFreeTour && !stop.isBreak && !stop.isArrival && !stop.isFreeWalk && !stop.isZoneWalk && !stop.isNightExperience

/** ¿La parada está así por decisión del viajero («Solo por fuera»)? Distinta de la que el motor ya pone por fuera (cerrada, no cabe…). */
export const estaPorFueraElegida = (stop: Pick<Stop, 'antesDeIrPorFuera'>): boolean => Boolean(stop.antesDeIrPorFuera)

/**
 * ¿Admite la línea «Solo la veré por fuera»? Sí salvo que TODOS sus sitios sean de los que solo se ven por dentro (dato `solo_por_dentro` del sitio) o sea el Free Tour.
 * `soloDentro`: los nombres de lugar de `info.porFuera.soloDentro`.
 */
export function admitePorFuera(placeNames: string[], soloDentro: string[], isFreeTour = false): boolean {
  if (isFreeTour || placeNames.length === 0) return false
  return placeNames.some((lugar) => !soloDentro.includes(lugar))
}

const esFija = (stop: Stop): boolean => Boolean(stop.reservedId || stop.reservationTime || stop.isFreeTour || stop.isNightExperience || stop.isArrival)

export interface ResultadoPorFuera {
  route: Route
  /** Minutos que se liberan (los que se ganan) por día, por id de día. Con `fuera: false`, vacío. */
  ganados: Record<string, number>
  /** Cuántas paradas han cambiado. */
  paradas: number
}

/**
 * Pone o quita «solo por fuera» en las paradas de esos LUGARES (puro). `fuera: true`: cada parada pasa a verse por fuera con su tiempo corto y las de detrás del día adelantan su hora lo que se libera (sin pisar una entrada con hora
 * ni lo nocturno; nunca antes de que acabe la parada de delante). `fuera: false` («Ver por dentro»): vuelve su tiempo y las de detrás se empujan solo lo que haga falta para no pisarse. Idempotente.
 */
export function aplicarPorFuera(route: Route, lugares: string[], fuera: boolean, minutos: (nombre: string) => number = minutosPorFuera): ResultadoPorFuera {
  const nombres = new Set(lugares)
  const ganados: Record<string, number> = {}
  let paradas = 0
  const tocados = new Set<string>()
  const days = route.days.map((day): DayPlan => {
    if (!day.stops.some((stop) => nombres.has(stop.name) && esParadaConEntrada(stop) && (fuera ? !stop.antesDeIrPorFuera : stop.antesDeIrPorFuera))) return day
    let corrimiento = 0 // minutos que se han liberado (+) o ocupado (−) por delante y que mueven lo de detrás
    let parado = false
    const salida: Stop[] = []
    for (const stop of day.stops) {
      const objetivo = nombres.has(stop.name) && esParadaConEntrada(stop) && (fuera ? !stop.antesDeIrPorFuera : Boolean(stop.antesDeIrPorFuera))
      if (objetivo) {
        paradas++
        tocados.add(stop.name)
        if (fuera) {
          const nueva = Math.min(stop.durationMinutes, minutos(stop.name))
          const yaFuera = stop.visitMode === 'fuera'
          salida.push({
            ...stop,
            antesDeIrPorFuera: { durationMinutes: stop.durationMinutes, visitMode: stop.visitMode, outsideKind: stop.outsideKind, outsideReason: stop.outsideReason ?? null },
            visitMode: 'fuera',
            outsideKind: yaFuera ? stop.outsideKind : 'a_proposito',
            outsideReason: yaFuera ? stop.outsideReason : null,
            durationMinutes: nueva,
          })
          corrimiento += stop.durationMinutes - nueva
          ganados[day.id] = (ganados[day.id] ?? 0) + (stop.durationMinutes - nueva)
        } else {
          const antes = stop.antesDeIrPorFuera!
          const { antesDeIrPorFuera: _quitar, ...resto } = stop
          void _quitar
          salida.push({ ...resto, durationMinutes: antes.durationMinutes, visitMode: antes.visitMode, outsideKind: antes.outsideKind, outsideReason: antes.outsideReason ?? undefined })
          corrimiento += stop.durationMinutes - antes.durationMinutes
        }
        continue
      }
      if (corrimiento === 0 || parado) {
        salida.push(stop)
        continue
      }
      if (esFija(stop)) {
        parado = true
        salida.push(stop)
        continue
      }
      const hora = parseTimeToMinutes(stop.time)
      if (Number.isNaN(hora)) {
        salida.push(stop)
        continue
      }
      const anterior = [...salida].reverse().find((candidata) => !candidata.isNightExperience)
      const horaDeAntes = anterior ? parseTimeToMinutes(anterior.time) : Number.NaN
      const minimo = anterior && !Number.isNaN(horaDeAntes) ? roundUpToQuarterHour(horaDeAntes + anterior.durationMinutes + (anterior.walkingTimeToNextMinutes ?? 0)) : Number.NEGATIVE_INFINITY
      // Adelantar (corrimiento > 0): nunca antes de que acabe la de delante, ni más de lo liberado. Empujar (< 0): solo lo que haga falta para no pisarse.
      const nueva = corrimiento > 0 ? Math.min(hora, Math.max(hora - corrimiento, minimo)) : Math.max(hora, minimo)
      salida.push(nueva === hora ? stop : { ...stop, time: minutesToTime(nueva) })
      corrimiento = hora - nueva
    }
    return { ...day, stops: salida, originalSnapshot: day.originalSnapshot }
  })
  if (paradas === 0) return { route, ganados: {}, paradas: 0 }
  const lista = new Set(route.entradasPorFuera ?? [])
  for (const nombre of tocados) (fuera ? lista.add(nombre) : lista.delete(nombre))
  if (!fuera) for (const nombre of nombres) lista.delete(nombre)
  return { route: { ...route, days, entradasPorFuera: lista.size > 0 ? [...lista] : null }, ganados, paradas }
}

/**
 * Vuelve a aplicar lo marcado «solo por fuera» a una ruta cuyos días se han rehecho (el motor devuelve paradas nuevas, sin la marca). Un sitio que ya tiene su entrada reservada deja de estar «por fuera» (reservar es entrar).
 * Sin marcas, la misma ruta. Se llama al final de `reapplyReservations`.
 */
export function reaplicarPorFuera(route: Route, reservas: { kind: string; placeNames?: string[] }[] = []): Route {
  const marcados = route.entradasPorFuera ?? []
  if (marcados.length === 0) return route
  const reservados = new Set(reservas.filter((r) => r.kind === 'entrada').flatMap((r) => r.placeNames ?? []))
  const vigentes = marcados.filter((lugar) => !reservados.has(lugar))
  const base = vigentes.length === marcados.length ? route : { ...route, entradasPorFuera: vigentes.length > 0 ? vigentes : null }
  const sinMarca = vigentes.filter((lugar) => base.days.some((day) => day.stops.some((stop) => stop.name === lugar && esParadaConEntrada(stop) && !stop.antesDeIrPorFuera)))
  return sinMarca.length === 0 ? base : aplicarPorFuera(base, sinMarca, true).route
}

/** Marcar o quitar «ya la tengo» (nombres de entrada). Puro. */
export function conYaLaTengo(route: Route, entrada: string, tengo: boolean): Route {
  const lista = new Set(route.entradasYaTengo ?? [])
  if (tengo) lista.add(entrada)
  else lista.delete(entrada)
  return { ...route, entradasYaTengo: lista.size > 0 ? [...lista] : null }
}

/** Las paradas de la ruta de esos lugares (las que llevan entrada), con su día. */
export function paradasDeLosLugares(route: Route, lugares: string[]): { day: DayPlan; stop: Stop }[] {
  return route.days.flatMap((day) => day.stops.filter((stop) => lugares.includes(stop.name) && esParadaConEntrada(stop)).map((stop) => ({ day, stop })))
}

/**
 * (V113g, C) Los OTROS sitios que van con la misma entrada que éste y siguen por dentro en la ruta («El Foro y el Palatino van con la misma entrada que el Coliseo»). Sale del dato `entradas_reservas` del destino
 * (`grupos`: nombre y lugares). Vacío si la entrada es solo de este sitio o los otros ya van por fuera.
 */
export function lugaresConLaMismaEntrada(route: Route, lugar: string, grupos: { name: string; places: string[] }[]): string[] {
  const grupo = grupos.find((entrada) => entrada.places.includes(lugar))
  if (!grupo) return []
  return grupo.places.filter((otro) => otro !== lugar && route.days.some((day) => day.stops.some((stop) => stop.name === otro && esParadaConEntrada(stop) && !stop.antesDeIrPorFuera)))
}

/** «El Foro Romano y Palatino va con la misma entrada que el Coliseo.» (de los nombres y artículos de los datos; en plural, «van»). */
export function fraseDeLaMismaEntrada(otros: string[], este: string): { texto: string; otrosDichos: string } {
  const dicho = (nombre: string) => elSitio(nombre)
  const lista = otros.map(dicho)
  const unidos = lista.length <= 1 ? (lista[0] ?? '') : `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`
  const plural = lista.length > 1 || otros.some((nombre) => sitioEnPlural(nombre) || / y /.test(nombre))
  const inicio = unidos.charAt(0).toUpperCase() + unidos.slice(1)
  return { texto: `${inicio} ${plural ? 'van' : 'va'} con la misma entrada que ${dicho(este)}.`, otrosDichos: unidos }
}

/** El nombre corto de una entrada para un aviso («Coliseo, Foro y Palatino» → «Coliseo»; si tiene nombre corto, ese sin artículo). */
export function nombreParaAviso(nombreDeEntrada: string): string {
  const primero = nombreDeEntrada.split(',')[0].trim()
  return enLista(primero).replace(/^(el|la|los|las)\s+/i, '').replace(/^./, (c) => c.toUpperCase())
}

/** (V113g) Al crear el viaje: las entradas marcadas en «¿Ya tienes alguna entrada?» pasan a la ruta (`entradasYaTengo`). Sin ninguna, la ruta tal cual. */
export function conEntradasQueYaTiene(route: Route, marcadas: string[] | undefined): Route {
  return marcadas && marcadas.length > 0 ? { ...route, entradasYaTengo: [...marcadas] } : route
}
