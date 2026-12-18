import { useEffect, useMemo, useState } from 'react'
import type { Coordinates } from '../../../lib/types'
import { refineConnectorWithRealDistance, type ConnectorInfo } from '../../../lib/mockDayDetail'
import { hasRealCoordinates } from '../../../lib/distanceMock'
import { trayectoEnLineaRecta, trayectoEnTransporte, TRAYECTO_MAXIMO_A_PIE_M } from '../../../lib/sitioDeLaReserva'
import { findTransitOption } from '../../../lib/transitLines'
import { haversineMeters } from '../../../lib/distanceMock'

/**
 * (V106c, punto 4) Los trayectos de antes y de después de una reserva suelta CUYO SITIO ESCRITO coincide con uno de nuestros datos (`puntoDeNuestraLista`): de la parada de antes al sitio de la reserva y del sitio de la reserva a la parada
 * de después. El resto de huecos de una reserva solo llevan «+ Añadir» (sin minutos ni km). (V108b) Los de más de 3 km salen EN TRANSPORTE (no andando), sin consulta a Mapbox. Sale primero la estimación en línea recta entre los dos puntos reales (nunca un número inventado) y, cuando contesta Mapbox, el tiempo andando de verdad.
 * Consultas a Mapbox Directions: una por trayecto, la primera vez que se abre el día, guardada en memoria por par de puntos (`getRoutedDistance`); nada en bucle; ~1 KB cada una. Sin consultas a Supabase.
 */
export interface ParDeTrayecto {
  clave: string
  desde: Coordinates | undefined
  hasta: Coordinates | undefined
}

export function useTrayectosDeReservas(pares: readonly ParDeTrayecto[], ciudad: string): Record<string, ConnectorInfo> {
  const [resueltos, setResueltos] = useState<Record<string, ConnectorInfo>>({})
  // Solo los pares con los dos puntos reales; la huella evita repetir el efecto cuando solo cambia el objeto.
  const validos = useMemo(() => pares.filter((p) => hasRealCoordinates(p.desde) && hasRealCoordinates(p.hasta)), [pares])
  const huella = validos.map((p) => `${p.clave}:${p.desde!.lat},${p.desde!.lng}>${p.hasta!.lat},${p.hasta!.lng}`).join('|')
  useEffect(() => {
    let vivo = true
    for (const p of validos) {
      const clave = `${p.clave}@${p.desde!.lat},${p.desde!.lng}>${p.hasta!.lat},${p.hasta!.lng}`
      // (V108b) Más de 3 km: en transporte (sin pedir nada a Mapbox: andar no es la opción).
      if (haversineMeters(p.desde!, p.hasta!) > TRAYECTO_MAXIMO_A_PIE_M) {
        const largo = trayectoEnTransporte(p.desde!, p.hasta!, findTransitOption(ciudad, p.desde, p.hasta))
        setResueltos((antes) => (antes[clave] ? antes : { ...antes, [clave]: largo }))
        continue
      }
      setResueltos((antes) => (antes[clave] ? antes : { ...antes, [clave]: trayectoEnLineaRecta(p.desde!, p.hasta!) }))
      void refineConnectorWithRealDistance(p.desde, p.hasta, ciudad).then((real) => {
        if (vivo && real) setResueltos((antes) => ({ ...antes, [clave]: real }))
      })
    }
    return () => {
      vivo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huella, ciudad])
  const salida: Record<string, ConnectorInfo> = {}
  for (const p of validos) {
    const c = resueltos[`${p.clave}@${p.desde!.lat},${p.desde!.lng}>${p.hasta!.lat},${p.hasta!.lng}`]
    if (c) salida[p.clave] = c
  }
  return salida
}
