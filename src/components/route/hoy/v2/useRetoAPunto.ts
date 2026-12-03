import { useEffect, useState } from 'react'
import type { Coordinates, Route, Stop } from '../../../../lib/types'
import { catalogoEnMemoria, fetchDestinationPlaces, type DestinationPlace } from '../../../../lib/destinationPlacesApi'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { normalizaNombre } from '../../../../lib/horarioDeParada'
import { useAbiertoAhora } from './useAbiertoAhora'
import { useCompaneroStore } from '../../../../lib/hoyCompanero'
import { trayectoHasta } from '../../../../lib/hoyParada'
import { alContarMensaje, cabeHoy } from '../../../../lib/topeCompanero'
import type { RetoDeHoy, SitioDeReto } from '../useCercaDeAqui'
import { avisoCerrado, cerrarAvisoDelDia } from './AvisosHoy'

/**
 * (V94a, guía §3.10) EL RETO «A PUNTO»: falta 1 sitio para completar una colección y está a 15 min o menos a pie (20 o menos en coche), abierto ahora.
 * Mientras lo está, su tarjeta sube a la zona de avisos y no sale abajo (nunca dos veces). Con la cruz se quita ese día y no vuelve. Si el compañero ya ha dicho su tope del día, se queda abajo, como siempre.
 * Sin consultas nuevas: los retos ya los trae «cerca de aquí» y el catálogo del destino es el de siempre (se pide una vez y se queda en memoria).
 */
export interface ArgsRetoAPunto {
  route: Route
  dateIso: string
  /** Desde dónde se cuentan los minutos: la ubicación (si vale) o la parada de ahora. */
  origen: Coordinates | null
  enCoche: boolean
  ahoraMin: number
  /** Los nombres de las paradas de hoy ya hechas: a lo ya visto solo le falta la foto, no «está a punto». */
  vistos: string[]
}

export interface RetoAPunto {
  reto: RetoDeHoy
  sitio: SitioDeReto
  lugar: DestinationPlace
  min: number
}

export const MAX_MIN_A_PIE = 15
export const MAX_MIN_EN_COCHE = 20
const AVISO = 'reto-a-punto'
const CAMBIO = 'trazo:reto-a-punto'

export function cerrarRetoAPunto(viaje: string, dateIso: string): void {
  cerrarAvisoDelDia(`${viaje}:${dateIso}`, AVISO)
  window.dispatchEvent(new Event(CAMBIO))
}

const seParecen = (a: string, b: string) => {
  const x = normalizaNombre(a)
  const y = normalizaNombre(b)
  return x === y || x.includes(y) || y.includes(x)
}

/** `punto`: el reto que va arriba (o null). `arriba`: la colección que abajo no se pinta (la de arriba, o la que se cerró con la cruz). */
export function useRetoAPunto(a: ArgsRetoAPunto | null): { punto: RetoAPunto | null; arriba: string | null } {
  const retos = useCompaneroStore((s) => s.cerca?.retos)
  const destino = a?.route.destination ?? ''
  const abierto = useAbiertoAhora(destino, a?.dateIso ?? null)
  const [catalogo, setCatalogo] = useState(() => (destino ? catalogoEnMemoria(destino) : null))
  const [, repintar] = useState(0)
  useEffect(() => {
    if (!destino) return undefined
    let vivo = true
    void fetchDestinationPlaces(destino).then((c) => vivo && setCatalogo(c))
    return () => {
      vivo = false
    }
  }, [destino])
  useEffect(() => {
    const otra = () => repintar((n) => n + 1)
    window.addEventListener(CAMBIO, otra)
    const quitar = alContarMensaje(otra)
    return () => {
      window.removeEventListener(CAMBIO, otra)
      quitar()
    }
  }, [])

  if (!a || !a.origen || !catalogo || !retos) return { punto: null, arriba: null }

  let punto: RetoAPunto | null = null
  for (const reto of retos) {
    if (reto.faltan !== 1) continue
    const sitio = reto.sitios.find((s) => !s.ganado)
    if (!sitio || a.vistos.some((v) => seParecen(v, sitio.nombre))) continue
    const lugares = catalogo.places.filter((p) => p.kind === 'place' && hasRealCoordinates(p.coordinates))
    const lugar = lugares.find((p) => normalizaNombre(p.name) === normalizaNombre(sitio.nombre)) ?? lugares.find((p) => seParecen(p.name, sitio.nombre))
    if (!lugar || abierto(lugar.name, a.ahoraMin) !== 'abierto') continue
    const min = trayectoHasta({ siguiente: { id: `reto:${lugar.name}`, name: lugar.name, coordinates: lugar.coordinates } as unknown as Stop, ubicacion: a.origen, enCoche: a.enCoche })?.totalMin
    if (min == null || min > (a.enCoche ? MAX_MIN_EN_COCHE : MAX_MIN_A_PIE)) continue
    punto = { reto, sitio, lugar, min }
    break
  }
  if (!punto) return { punto: null, arriba: null }
  if (avisoCerrado(`${a.route.id}:${a.dateIso}`, AVISO)) return { punto: null, arriba: punto.reto.coleccion }
  if (!cabeHoy(a.route.id, a.dateIso, AVISO)) return { punto: null, arriba: null }
  return { punto, arriba: punto.reto.coleccion }
}
