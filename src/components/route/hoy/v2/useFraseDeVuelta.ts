import { useEffect } from 'react'
import type { Route, Stop } from '../../../../lib/types'
import { salioBuenosDias } from '../../../../lib/buenosDias'
import { contraer, elSitio } from '../../../../lib/articulos'
import { destinoRepetido } from '../../../../lib/destinoRepetido'
import { useDestinationExcursions } from '../../../../lib/destinationExcursions'
import { displayStopName } from '../../../../lib/format'
import { horaCorta, minutosDe } from '../../../../lib/hoyParada'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { apuntarGanchos, ganchoLibre, nombrar, VUELTA } from '../../../../lib/textosCompanero'
import { useVoz } from '../../../../lib/useVoz'
import { useSyncStore } from '../../../../store/useSyncStore'

/**
 * (V94a, guía §2.3) LA FRASE DEL COMPAÑERO EN LA TARJETA DE LA VUELTA. La despedida solo si ese día no salió el bloque de la mañana (que ya la dice). El dato, solo con vuelo guardado y su hora de salir:
 * si cabe una parada de hoy antes de salir, se dice cuál; si queda la hora de comer, «podrás comer con calma»; si no, «llegarás sin prisas». Ya de camino o en el aeropuerto, no se dice «si sales».
 * «Embarque en N min» NO se dice: la app no guarda la hora de embarque y no se inventa. Sin consultas nuevas.
 */
const COMER_DESDE = 12 * 60 + 30
const COMER_HASTA = 14 * 60 + 30
const RATO_DE_COMER = 90

export function useFraseDeVuelta(p: { route: Route; dateIso: string; paradas: Stop[]; /** Hay vuelo de vuelta guardado y se va en avión, sin un tren unido. */ conVuelo: boolean; horaVuelo: string | null; horaDeSalir: string | null; ahoraMin: number; /** Ya ha salido o ya está en el aeropuerto. */ enCamino: boolean }): string | null {
  const voz = useVoz()
  const destino = useNombreDelDestino()
  const info = useDestinationExcursions(p.route.destination)
  const tripId = useSyncStore((s) => s.activeTripId)
  const viajes = useSyncStore((s) => s.savedTrips)
  const momento = `vuelta:${p.dateIso}`
  const saleMin = minutosDe(p.horaDeSalir)
  const cabe = saleMin == null ? null : (p.paradas.find((s) => !s.checkedInAt && !s.saltada && minutosDe(s.time) != null && Math.max(minutosDe(s.time) as number, p.ahoraMin) + (s.durationMinutes || 30) <= saleMin) ?? null)
  const gancho = cabe ? ganchoLibre(p.route.id, momento, cabe.name, info.ganchos[cabe.name]) : null

  let dato: string | null = null
  let usaGancho = false
  if (p.conVuelo && p.horaVuelo && saleMin != null && !p.enCamino && p.ahoraMin < saleMin) {
    const vuelo = horaCorta(p.horaVuelo)
    const salir = horaCorta(p.horaDeSalir)
    if (cabe) {
      dato = VUELTA.parada(voz, vuelo, salir, nombrar(elSitio(displayStopName(cabe.name)), gancho))
      usaGancho = Boolean(gancho)
    } else if (p.ahoraMin <= COMER_HASTA && saleMin - Math.max(p.ahoraMin, COMER_DESDE) >= RATO_DE_COMER) dato = VUELTA.comer(voz, vuelo, salir)
    else dato = VUELTA.sinPrisas(voz, vuelo, salir)
  }
  const despedida = !p.enCamino && p.horaVuelo && !salioBuenosDias(p.route.id, p.dateIso) ? VUELTA.despedida(voz, destino, destinoRepetido(viajes, tripId, p.route.destination) === false) : null
  const clave = usaGancho && cabe ? cabe.name : null
  useEffect(() => {
    if (clave) apuntarGanchos(p.route.id, momento, [clave])
  }, [p.route.id, momento, clave])
  const texto = [despedida, dato].filter(Boolean).join(' ')
  return texto ? contraer(texto) : null
}
