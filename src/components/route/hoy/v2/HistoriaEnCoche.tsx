import { useEffect, useState } from 'react'
import type { Route, Stop } from '../../../../lib/types'
import { contraer, elSitio } from '../../../../lib/articulos'
import { displayStopName } from '../../../../lib/format'
import { apuntarOfrecida, EVENTO_HISTORIA, historiaDelSitio, historiaOida } from '../../../../lib/historiaAlLlegar'
import { sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { HISTORIA } from '../../../../lib/textosCompanero'
import { useCompaneroDelDestino } from '../../../../lib/useCompaneroDelDestino'
import { useVoz } from '../../../../lib/useVoz'
import { useSyncStore } from '../../../../store/useSyncStore'
import { AvisoDelCompanero, avisoCerrado, cerrarAvisoDelDia, TarjetaDelCompanero } from './AvisosHoy'
import { EVENTO_ESCUCHAR_PARADA } from './ParadaHoy'
import { useHistoriaDeParada } from './useHistoriaDeParada'

/** El trayecto en coche a partir del cual merece la pena ofrecer la historia. */
export const MINUTOS_DE_CARRETERA = 15

const CLAVE = (viaje: string, fecha: string) => `trazo:historia-coche:${viaje}:${fecha}`
const leer = (k: string): string | null => {
  try {
    return window.localStorage.getItem(k)
  } catch {
    return null
  }
}

/**
 * (V94b §2; guía §3.7) LA HISTORIA EN EL COCHE (solo en destinos de coche): con 15 min o más de carretera hasta un imprescindible con historia, una vez al día, «Nos quedan 25 min de carretera hasta Timanfaya.
 * ¿Te cuento su historia por el camino?» [Escuchar]. A pie, nunca. [Escuchar] la pone en la tarjeta de la parada (el mismo reproductor) y el aviso se va.
 */
export function HistoriaEnCoche({ route, dateIso, siguiente, minutos }: { route: Route; dateIso: string; siguiente: Stop; /** Minutos de carretera que quedan. */ minutos: number }) {
  const viaje = useSyncStore((s) => s.activeTripId) ?? route.id
  const companero = useCompaneroDelDestino(route.destination)
  const historia = useHistoriaDeParada(route.destination, siguiente)
  const voz = useVoz()
  const [, repintar] = useState(0)
  useEffect(() => {
    const cambia = () => repintar((n) => n + 1)
    window.addEventListener(EVENTO_HISTORIA, cambia)
    return () => window.removeEventListener(EVENTO_HISTORIA, cambia)
  }, [])
  const h = historiaDelSitio(siguiente.name, companero)
  const deHoy = leer(CLAVE(viaje, dateIso))
  const dia = `${viaje}:${dateIso}`
  const toca = Boolean(h && minutos >= MINUTOS_DE_CARRETERA && sugerenciasDelCompanero() && historia.hay && !historia.candado && !historiaOida(viaje, h) && (deHoy == null || deHoy === siguiente.id) && !avisoCerrado(dia, 'historia-coche'))
  if (!toca || !h) return null
  const cerrar = () => {
    cerrarAvisoDelDia(dia, 'historia-coche')
    repintar((n) => n + 1)
  }
  return (
    <AvisoDelCompanero id={`historia-coche:${siguiente.id}`} tipo="historiaCoche" viaje={route.id} dateIso={dateIso}>
      <Apunta clave={CLAVE(viaje, dateIso)} parada={siguiente.id} />
      <TarjetaDelCompanero
        frase={contraer(HISTORIA.enCoche(voz, minutos, elSitio(displayStopName(siguiente.name))))}
        boton={{
          texto: HISTORIA.escuchar,
          datos: { 'data-historia-coche-escuchar': '1' },
          onClick: () => {
            // El evento va dentro del toque: así el móvil deja sonar la voz.
            window.dispatchEvent(new CustomEvent(EVENTO_ESCUCHAR_PARADA, { detail: siguiente.id }))
            apuntarOfrecida(viaje, h, dateIso, siguiente.id)
            cerrar()
          },
        }}
        onIrse={cerrar}
        datos={{ 'data-hoy-historia-coche': siguiente.id }}
      />
    </AvisoDelCompanero>
  )
}

function Apunta({ clave, parada }: { clave: string; parada: string }) {
  useEffect(() => {
    try {
      window.localStorage.setItem(clave, parada)
    } catch {
      /* sin almacenamiento */
    }
  }, [clave, parada])
  return null
}
