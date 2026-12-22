import { useMemo } from 'react'
import { useEntradasDelGrupo } from './useEntradasDelGrupo'
import { cubreElSitio } from '../lib/entradasDelGrupo'
import { idsIncluidos } from '../lib/reservasGrupo'
import type { Persona } from '../store/useViajeCompartido'

/**
 * (V113x, F) QUIÉN VA a una parada con entrada (o al Free Tour), para las caras pequeñas de DÍAS: la unión de las personas de todas las reservas de ese sitio (la tuya, la de otro y la de quien va a otra hora), tú primero.
 * Vacío si el viaje es de una sola persona o la parada no tiene reserva. Sin consultas: sale de lo que ya hay en el móvil.
 */
export function useCarasDeLaParada(stop: { name: string; isFreeTour?: boolean }): Persona[] {
  const grupo = useEntradasDelGrupo()
  return useMemo(() => {
    if (grupo.gente.length < 2) return []
    const reservas = [...grupo.reservasDelDueno, ...grupo.deOtros.map((x) => x.reserva), ...grupo.mias].filter((r) => cubreElSitio(r, stop))
    if (reservas.length === 0) return []
    const ids = new Set(reservas.flatMap((r) => idsIncluidos(r, grupo.gente)))
    const lista = grupo.gente.filter((p) => ids.has(p.id))
    return [...lista.filter((p) => p.esYo), ...lista.filter((p) => !p.esYo)]
  }, [grupo.gente, grupo.reservasDelDueno, grupo.deOtros, grupo.mias, stop.name, stop.isFreeTour]) // eslint-disable-line react-hooks/exhaustive-deps
}
