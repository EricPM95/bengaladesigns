/**
 * (V125g §3, Eric) LOS GRUPOS QUE VAN JUNTOS. Hay sitios que se ven el mismo día y seguidos (en Roma, los Museos Vaticanos con la Basílica, la Plaza y Sant'Angelo). La lista es de cada destino
 * (`van_juntos` en sus datos; llega en `catalogoEnMemoria(destino).colocacion.juntos`). La regla es SOLO para lo que la app hace sola (Reorganizar): a mano, cada parada se mueve donde se quiera.
 *   · Solo se cuida lo que YA estaba junto: la app no junta por su cuenta lo que el viajero tenía separado.
 *   · Si el grupo cabe en un día, va entero; si hace falta, sale de ese día lo que no es imprescindible. Solo si no cabe en ningún día se parte (se intenta mantener junto su `nucleo`) y la hoja lo dice.
 * Todo es puro (los horarios y el catálogo, los que ya están en memoria). (V130g §4) También en coche (Teguise y su Castillo se separaban); allí, lo que sale para hacer sitio va a «Lugares pendientes», no a otro día (cada día es una zona).
 */
import type { DayPlan, Route, Stop } from './types'
import { aplicarOpADia, conMeal, limiteDelDia, minDe, viajeMin } from './hoyCambiarPlan'
import { horarioDeParada, normalizaNombre } from './horarioDeParada'
import { fechaDelDia } from './nombreDeDia'
import { catalogoEnMemoria } from './destinationPlacesApi'
import { esSoloDeDia, minutosDeLaHora } from './sitiosDeDia'
import { atardecerDelDestino, horaDelSol } from './puestaDeSolYManana'
import { claveDeSitio, diaBloqueado, enUnTramo } from './reorganizarMinimo'

export interface GrupoJunto {
  nombre: string
  /** En el orden en que se visitan. */
  sitios: string[]
  /** Lo que se intenta mantener junto si el grupo entero no cabe en ningún día. */
  nucleo?: string[]
}

export type Horarios = Map<string, Record<string, unknown>>

export const gruposQueVanJuntos = (destino: string): GrupoJunto[] => catalogoEnMemoria(destino)?.colocacion?.juntos ?? []

const esDeNoche = (s: Stop) => Boolean(s.isNightExperience || s.isNightView)
const esVisita = (s: Stop) => !s.isArrival && !s.isBreak && !esDeNoche(s)
export const esFijaDeGrupo = (s: Stop) => Boolean(s.reservedId || s.isFreeTour || (s.reservationTime && !s.isFreeTour) || s.checkedInAt)
const diurnas = (d: DayPlan) => d.stops.filter((s) => esVisita(s) && !s.saltada && minDe(s.time) != null)
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const arriba = (m: number) => Math.ceil(m / 5) * 5

/** El nombre del grupo al que pertenece un sitio (o null). */
export function grupoDe(grupos: GrupoJunto[], nombre: string): GrupoJunto | null {
  const clave = claveDeSitio(nombre)
  return grupos.find((g) => g.sitios.some((s) => claveDeSitio(s) === clave)) ?? null
}

/**
 * Mete el bloque de paradas, seguidas y en su orden, en el hueco del día que menos lo alarga: lo de después va más tarde (nunca antes), nada de hora fija se mueve, todo abre y cierra a su hora, la
 * comida se respeta y el día acaba antes de la cena y de la primera nocturna. null si no cabe.
 */
export function meterBloque(route: Route, day: DayPlan, bloque: Stop[], horarios: Horarios, enCoche: boolean, empiezaElDia: number | null = null): DayPlan | null {
  const fecha = fechaDelDia(route, day.dayNumber)
  // (El desayuno y los descansos también ocupan su rato: cuentan como algo de hora fija.)
  const lista = day.stops.filter((s) => !s.isArrival && !s.saltada && !esDeNoche(s) && minDe(s.time) != null)
  if (diurnas(day).length === 0) return null
  const comida = minDe(day.meals.find((m) => m.mealTime === 'lunch')?.time)
  const noches = day.stops.filter((s) => esDeNoche(s) && (minDe(s.time) ?? 0) >= 16 * 60).map((s) => minDe(s.time) as number)
  // (Un día que ya acababa más tarde no se da por imposible: basta con no alargarlo.)
  const acababa = Math.max(0, ...diurnas(day).map((s) => (minDe(s.time) as number) + (s.durationMinutes || 0)))
  const tope = Math.max(Math.min(limiteDelDia(day), ...noches), acababa)
  const sol = minutosDeLaHora(horaDelSol(day) ?? atardecerDelDestino(route.destination, fecha ?? undefined)?.hora)
  const horarioDe = (s: Stop) => {
    const datos = (s.hoursData as Record<string, unknown> | null | undefined) ?? horarios.get(normalizaNombre(s.name)) ?? null
    return datos && s.visitMode !== 'fuera' && !s.passThrough ? horarioDeParada({ hoursData: datos }, fecha, route.answers.month ?? null) : null
  }
  /** La primera hora, desde `llega`, a la que la visita cabe (abierto, fuera de la comida y con luz si la necesita); null si no. */
  const empieza = (s: Stop, llega: number): number | null => {
    const horario = horarioDe(s)
    if (horario?.cerrado) return null
    const dur = s.durationMinutes || 0
    let t = Math.max(llega, minDe(horario?.abre) ?? 0)
    if (comida != null && t < comida + 60 && t + dur > comida && t >= comida - 30) t = comida + 60
    t = arriba(enUnTramo(horario, t, dur))
    const cierra = minDe(horario?.cierra)
    const abre = minDe(horario?.abre)
    if (cierra != null && (abre == null || cierra > abre) && t + dur > cierra) return null
    if (sol != null && esSoloDeDia(s.name) && t + dur > sol) return null
    return t
  }
  let mejor: { dia: DayPlan; fin: number } | null = null
  for (let i = lista.length; i >= 0; i--) {
    let previa: Stop | null = i > 0 ? lista[i - 1] : null
    let fin = previa ? (minDe(previa.time) as number) + (previa.durationMinutes || 0) : Math.min(minDe(lista[0].time) as number, empiezaElDia ?? Infinity)
    const horas = new Map<string, number>()
    let cabe = true
    for (const s of bloque) {
      const t = empieza(s, previa ? arriba(fin + viajeMin(previa, s, enCoche)) : fin)
      if (t == null) { cabe = false; break }
      horas.set(s.id, t)
      fin = t + (s.durationMinutes || 0)
      previa = s
    }
    for (let j = i; cabe && j < lista.length; j++) {
      const s = lista[j]
      const llega = arriba(fin + viajeMin(previa, s, enCoche))
      const propia = minDe(s.time) as number
      const fija = esFijaDeGrupo(s) || Boolean(s.isSunset || s.isBreak)
      // Lo que no se mueve de su hora no se vuelve a mirar.
      const t = llega <= propia ? propia : fija ? null : empieza(s, llega)
      if (t == null) { cabe = false; break }
      horas.set(s.id, t)
      fin = t + (s.durationMinutes || 0)
      previa = s
    }
    if (!cabe || fin > tope || (mejor && mejor.fin <= fin)) continue
    // Dónde entra en la lista completa del día (con las comidas en su sitio).
    let dia = day
    let donde = i < lista.length ? dia.stops.findIndex((x) => x.id === lista[i].id) : dia.stops.findIndex((x) => x.id === lista[i - 1].id) + 1
    for (const s of bloque) {
      const nueva: Stop = { ...s, checkedInAt: undefined, saltada: false, spareReason: undefined, time: hhmm(horas.get(s.id) as number), nextLegPending: true }
      dia = aplicarOpADia(dia, { t: 'meter', dia: dia.id, stop: nueva, indice: donde, ...conMeal(dia, donde, true) }, 'adelante')
      donde += 1
    }
    dia = { ...dia, stops: dia.stops.map((s) => { const t = horas.get(s.id); return t == null || hhmm(t) === s.time ? s : { ...s, time: hhmm(t), nextLegPending: true } }) }
    mejor = { dia, fin }
  }
  return mejor?.dia ?? null
}

export function sinParadas(day: DayPlan, ids: Set<string>): DayPlan {
  let dia = day
  for (const stop of day.stops) {
    if (!ids.has(stop.id)) continue
    const i = dia.stops.findIndex((x) => x.id === stop.id)
    dia = aplicarOpADia(dia, { t: 'sacar', dia: dia.id, stop, indice: i, ...conMeal(dia, i, false) }, 'adelante')
  }
  return dia
}

export interface OpcionesDeGrupos {
  horarios: Horarios
  enCoche: boolean
  hoy: string
  /** true si ese día puede recibir paradas. */
  recibe: (day: DayPlan) => boolean
  /** Lo que cuesta sacar una parada para hacer sitio (null = nunca sale). */
  coste: (stop: Stop) => number | null
  motivo: string
}

const MAX_FUERA = 4

/**
 * Junta los grupos que la propuesta ha partido (`trabajo` = los días como quedarían; se cambia aquí). Devuelve las paradas movidas por día.
 */
export function juntarGrupos(route: Route, trabajo: Map<string, DayPlan>, grupos: GrupoJunto[], opciones: OpcionesDeGrupos): Map<string, string[]> {
  const movidas = new Map<string, string[]>()
  const dias = () => route.days.map((d) => trabajo.get(d.id) as DayPlan)
  for (const grupo of grupos) {
    const claves = grupo.sitios.map(claveDeSitio)
    for (const original of route.days) {
      if (diaBloqueado(route, original, opciones.hoy)) continue
      const estaban = original.stops.filter((s) => esVisita(s) && !s.saltada && !s.checkedInAt && claves.includes(claveDeSitio(s.name)))
      if (estaban.length < 2) continue
      const enOrden = (nombres: string[]) => nombres.map((n) => claveDeSitio(n)).filter((c) => estaban.some((s) => claveDeSitio(s.name) === c))
      const intentos = [enOrden(grupo.sitios), enOrden(grupo.nucleo ?? [])].filter((x) => x.length >= 2)
      for (const quiero of intentos) {
        if (juntar(quiero, original)) break
      }
      arrimar(enOrden(grupo.sitios))
    }
  }
  return movidas

  /** La parada que menos cuesta sacar de ese día para hacer sitio (nunca una del grupo). */
  function laQueSale(dia: DayPlan, quiero: string[]): Stop | null {
    const sale = diurnas(dia)
      .filter((s) => !quiero.includes(claveDeSitio(s.name)))
      .map((s) => ({ s, c: opciones.coste(s) }))
      .filter((x): x is { s: Stop; c: number } => x.c != null)
      .sort((a, b) => a.c - b.c)[0]
    return sale?.s ?? null
  }

  /** Lo que ha salido para hacer sitio: a otro día donde quepa; si no, a «Lugares pendientes». */
  function recolocar(fuera: Stop[], diaId: string): void {
    for (const s of fuera) {
      if (s.passThrough) continue
      let puesta = false
      for (const d of opciones.enCoche ? [] : route.days) {
        if (d.id === diaId || d.isReturnLeg || diaBloqueado(route, d, opciones.hoy) || !opciones.recibe(trabajo.get(d.id) as DayPlan)) continue
        const hecho = meterBloque(route, trabajo.get(d.id) as DayPlan, [s], opciones.horarios, opciones.enCoche)
        if (!hecho) continue
        trabajo.set(d.id, hecho)
        movidas.set(d.id, [...(movidas.get(d.id) ?? []), s.id])
        puesta = true
        break
      }
      if (puesta) continue
      const d = trabajo.get(diaId) as DayPlan
      trabajo.set(diaId, { ...d, spareStops: [...(d.spareStops ?? []), { ...s, spareReason: opciones.motivo }] })
    }
  }

  /** Lo que se haya quedado suelto del grupo se cuela, de uno en uno, en el día donde está la mayoría (sacando como mucho dos cosas que no son imprescindibles). */
  function arrimar(quiero: string[]): void {
    const cuantos = (d: DayPlan) => d.stops.filter((s) => esVisita(s) && quiero.includes(claveDeSitio(s.name))).length
    const mayoria = [...dias()].filter((d) => !d.isReturnLeg && !diaBloqueado(route, d, opciones.hoy)).sort((a, b) => cuantos(b) - cuantos(a) || a.dayNumber - b.dayNumber)[0]
    if (!mayoria || cuantos(mayoria) === 0) return
    for (const c of quiero) {
      const destino = trabajo.get(mayoria.id) as DayPlan
      if (destino.stops.some((s) => esVisita(s) && claveDeSitio(s.name) === c)) continue
      const suelta = dias().flatMap((d) => d.stops).find((s) => esVisita(s) && claveDeSitio(s.name) === c) ?? dias().flatMap((d) => d.spareStops ?? []).find((s) => claveDeSitio(s.name) === c)
      if (!suelta || esFijaDeGrupo(suelta)) continue
      let dia = sinParadas(destino, new Set([suelta.id]))
      const fuera: Stop[] = []
      let hecho = meterBloque(route, dia, [suelta], opciones.horarios, opciones.enCoche)
      while (!hecho && fuera.length < 2) {
        const sale = laQueSale(dia, quiero)
        if (!sale) break
        fuera.push(sale)
        dia = sinParadas(dia, new Set([sale.id]))
        hecho = meterBloque(route, dia, [suelta], opciones.horarios, opciones.enCoche)
      }
      if (!hecho) continue
      for (const d of route.days) {
        const actual = d.id === mayoria.id ? hecho : sinParadas(trabajo.get(d.id) as DayPlan, new Set([suelta.id]))
        const pendientes = actual.spareStops?.filter((s) => claveDeSitio(s.name) !== c)
        trabajo.set(d.id, pendientes && pendientes.length !== actual.spareStops?.length ? { ...actual, spareStops: pendientes } : actual)
      }
      movidas.set(mayoria.id, [...(movidas.get(mayoria.id) ?? []), suelta.id])
      recolocar(fuera, mayoria.id)
    }
  }

  /** true si ya van juntos o se han podido juntar. */
  function juntar(quiero: string[], original: DayPlan): boolean {
    const de = (lista: Stop[]) => lista.filter((s) => esVisita(s) && quiero.includes(claveDeSitio(s.name)))
    const donde = quiero.map((c) => dias().find((d) => d.stops.some((s) => esVisita(s) && claveDeSitio(s.name) === c))?.id ?? 'pendientes')
    if (donde[0] !== 'pendientes' && new Set(donde).size === 1) return true
    // Cada sitio del grupo, como está ahora (en su día o en «Lugares pendientes»); si el día rehecho lo perdió, como estaba.
    const bloque: Stop[] = quiero.map((c) => {
      const en = dias().flatMap((d) => d.stops).find((s) => esVisita(s) && claveDeSitio(s.name) === c)
      return en ?? dias().flatMap((d) => d.spareStops ?? []).find((s) => claveDeSitio(s.name) === c) ?? original.stops.find((s) => claveDeSitio(s.name) === c)!
    })
    const fijas = bloque.filter(esFijaDeGrupo)
    const diaFijo = fijas.length ? dias().find((d) => d.stops.some((s) => s.id === fijas[0].id)) : null
    if (fijas.some((f) => !diaFijo?.stops.some((s) => s.id === f.id))) return false
    const mueven = bloque.filter((s) => !esFijaDeGrupo(s))
    if (mueven.length === 0) return false
    const libres = route.days.filter((d) => !d.isReturnLeg && !diaBloqueado(route, d, opciones.hoy))
    const cuantas = (d: DayPlan) => de((trabajo.get(d.id) as DayPlan).stops).length
    const candidatos = (diaFijo ? libres.filter((d) => d.id === diaFijo.id) : libres.filter((d) => cuantas(d) > 0 || opciones.recibe(trabajo.get(d.id) as DayPlan)))
      .sort((a, b) => cuantas(b) - cuantas(a) || a.dayNumber - b.dayNumber)
    const ids = new Set(mueven.map((s) => s.id))
    const nombres = new Set(mueven.map((s) => claveDeSitio(s.name)))
    const sacadoDe = (id: string) => sinParadas(trabajo.get(id) as DayPlan, ids)
    // La hora a la que empezaba ese día: lo que se saca de la mañana deja su hueco libre.
    const empezaba = (d: DayPlan) => minDe(diurnas(d)[0]?.time)
    for (const hacerSitio of [false, true]) {
      for (const candidato of candidatos) {
        let dia = sacadoDe(candidato.id)
        const fuera: Stop[] = []
        // (El día de llegada no puede empezar antes de lo que ya empieza: se llega a esa hora.)
        const desde = (route.arrivalFlightTime && candidato.id === route.days[0]?.id ? undefined : empezaba(candidato)) ?? empezaba(trabajo.get(candidato.id) as DayPlan)
        let hecho = meterBloque(route, dia, mueven, opciones.horarios, opciones.enCoche, desde)
        while (!hecho && hacerSitio && fuera.length < MAX_FUERA) {
          const sale = laQueSale(dia, quiero)
          if (!sale) break
          fuera.push(sale)
          dia = sinParadas(dia, new Set([sale.id]))
          hecho = meterBloque(route, dia, mueven, opciones.horarios, opciones.enCoche, desde)
        }
        if (!hecho) continue
        // Fuera de los demás días y de «Lugares pendientes».
        for (const d of route.days) {
          const actual = d.id === candidato.id ? hecho : sacadoDe(d.id)
          const pendientes = actual.spareStops?.filter((s) => !nombres.has(claveDeSitio(s.name)))
          trabajo.set(d.id, pendientes && pendientes.length !== actual.spareStops?.length ? { ...actual, spareStops: pendientes } : actual)
        }
        movidas.set(candidato.id, [...(movidas.get(candidato.id) ?? []), ...mueven.map((s) => s.id)])
        recolocar(fuera, candidato.id)
        return true
      }
    }
    return false
  }
}

/** Los grupos que iban juntos y en `despues` quedan repartidos (para decirlo en la hoja). */
export function gruposPartidos(route: Route, despues: DayPlan[], grupos: GrupoJunto[]): string[] {
  const nuevos = new Map(despues.map((d) => [d.id, d]))
  const dias = route.days.map((d) => nuevos.get(d.id) ?? d)
  const salida: string[] = []
  for (const g of grupos) {
    const claves = g.sitios.map(claveDeSitio)
    const partido = route.days.some((original) => {
      const estaban = original.stops.filter((s) => esVisita(s) && claves.includes(claveDeSitio(s.name))).map((s) => claveDeSitio(s.name))
      if (estaban.length < 2) return false
      const ahora = estaban.map((c) => dias.find((d) => d.stops.some((s) => esVisita(s) && claveDeSitio(s.name) === c))?.id ?? 'pendientes')
      return new Set(ahora).size > 1
    })
    if (partido) salida.push(g.nombre)
  }
  return salida
}
