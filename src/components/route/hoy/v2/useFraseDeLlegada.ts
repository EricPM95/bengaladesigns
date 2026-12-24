import { useEffect } from 'react'
import type { DayPlan, Route, Stop } from '../../../../lib/types'
import { contraer, elSitio } from '../../../../lib/articulos'
import { useDestinationExcursions } from '../../../../lib/destinationExcursions'
import { viajeMin } from '../../../../lib/hoyCambiarPlan'
import { displayStopName } from '../../../../lib/format'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { horaCorta, minutosDe } from '../../../../lib/hoyParada'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { apuntarGanchos, elegirVariante, frasesDeLlegada, ganchoLibre, LLEGADA_TARDE_MIN, nombrar } from '../../../../lib/textosCompanero'
import { puntoDelDia } from '../../../../lib/hotelDelDia'
import { estanciasDelViaje } from '../../../../lib/tuAlojamiento'
import { useCompaneroDelDestino } from '../../../../lib/useCompaneroDelDestino'
import { useVoz } from '../../../../lib/useVoz'
import { useRouteStore } from '../../../../store/useRouteStore'

/**
 * (V94a, guía §2.2) LA FRASE DEL COMPAÑERO EN LA TARJETA DE LA LLEGADA. Solo con datos de verdad: la primera parada de hoy, los minutos desde el alojamiento guardado (si son 30 o menos),
 * la hora de entrada que se haya guardado en RESERVAS y la hora del vuelo (o del tren) del viaje; si llega tarde, el sitio que se ve de noche a 15 min o menos del alojamiento. Lo que falte, no se dice.
 * Sin consultas nuevas: la ruta, el catálogo y los textos del destino ya están en memoria.
 */
const MAX_MIN_A_LA_PRIMERA = 30
const MAX_MIN_DE_NOCHE = 15
const DESTINO = '@destino'

export function useFraseDeLlegada(p: { route: Route; day: DayPlan; dateIso: string; paradas: Stop[]; /** La hora de llegada guardada (vuelo, tren…). */ horaLlegada: string | null; /** El motor no ha puesto paradas porque se llega tarde. */ tarde: boolean; enCoche: boolean }): { id: string; texto: string } | null {
  const voz = useVoz()
  const destino = useNombreDelDestino()
  const info = useDestinationExcursions(p.route.destination)
  const companero = useCompaneroDelDestino(p.route.destination)
  const selections = useRouteStore((s) => s.accommodationSelections)
  const estancia = estanciasDelViaje(p.route)[0] ?? null
  const hotel = estancia ? (selections[estancia.segmentDayId] ?? null) : null
  const casa = hotel?.name?.trim() ? puntoDelDia(p.route, selections, p.day.id, 'salida') : null
  const primera = p.paradas[0] ?? null
  const momento = `llegada:${p.dateIso}`
  const claveGancho = primera ? primera.name : null
  const gancho = claveGancho ? ganchoLibre(p.route.id, momento, claveGancho, info.ganchos[claveGancho]) : null
  const ganchoDestino = ganchoLibre(p.route.id, momento, DESTINO, info.ganchoDestino)
  const minutos = casa && primera && hasRealCoordinates(primera.coordinates) ? viajeMin({ coordinates: casa }, { coordinates: primera.coordinates }, p.enCoche) : null
  const llegaReal = minutosDe(p.horaLlegada)
  const llegaMin = p.tarde ? Math.max(llegaReal ?? LLEGADA_TARDE_MIN, LLEGADA_TARDE_MIN) : llegaReal
  const comida = minutosDe(p.day.meals.find((m) => m.mealTime === 'lunch')?.time ?? null)
  const primeraMin = minutosDe(primera?.time ?? null)
  const noche = casa && llegaMin != null && llegaMin >= LLEGADA_TARDE_MIN
    ? (companero?.noche.sueltas ?? [])
        .filter((e) => !e.mirador)
        .map((e) => ({ sitio: elSitio(displayStopName(e.lugar)), min: viajeMin({ coordinates: casa }, { coordinates: e.coordinates }, p.enCoche) }))
        .filter((x) => x.min <= MAX_MIN_DE_NOCHE)
        .sort((a, b) => a.min - b.min)[0] ?? null
    : null
  const frases = frasesDeLlegada(voz, {
    destino,
    ganchoDestino,
    primera: primera ? nombrar(elSitio(displayStopName(primera.name)), gancho) : null,
    min: minutos != null && minutos <= MAX_MIN_A_LA_PRIMERA ? minutos : null,
    horaEntrada: hotel?.reserva?.horaEntrada ? horaCorta(hotel.reserva.horaEntrada) : null,
    llegaMin,
    llegaHora: p.horaLlegada ? horaCorta(p.horaLlegada) : null,
    aMediodia: !p.tarde && comida != null && primeraMin != null && llegaMin != null && comida < primeraMin && llegaMin <= comida,
    deNoche: noche,
  })
  const frase = frases.length > 0 ? elegirVariante(p.route.id, momento, frases) : null
  const texto = frase ? contraer(frase.texto) : null
  const dichos = texto ? [ganchoDestino && texto.includes(ganchoDestino) ? DESTINO : null, gancho && claveGancho && texto.includes(gancho) ? claveGancho : null].filter((x): x is string => Boolean(x)) : []
  const clave = dichos.join('|')
  useEffect(() => {
    if (clave) apuntarGanchos(p.route.id, momento, clave.split('|'))
  }, [p.route.id, momento, clave])
  return frase && texto ? { id: frase.id, texto } : null
}
