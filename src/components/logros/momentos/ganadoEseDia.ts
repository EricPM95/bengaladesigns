import { useEffect, useState } from 'react'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { demoActivo } from '../../../lib/logros'
import { useVistoStore } from '../visto/vistoStore'
import { pedirResumen, type ResumenLogros } from './api'
import { ORDEN_FILAS } from './textosResumen'

/**
 * (V93c §6) ¿SE GANÓ ALGO NUEVO ESE DÍA? Si no, no hay resumen que abrir y la tarjeta del fin del día no enseña [Ver resumen del día] (nunca un botón que no hace nada).
 */
export const seGanoAlgo = (r: ResumenLogros | null): boolean => Boolean(r && (ORDEN_FILAS.some((k) => (r.por_categoria?.[k] ?? 0) > 0) || (r.ganado ?? []).some((g) => g.logro === 'sello')))

/** Lo ya contestado (en memoria): al volver a HOY el botón sale al instante y no se vuelve a preguntar. */
const contestado = new Map<string, boolean>()
export const olvidarLoGanadoDeLosDias = () => contestado.clear()

/**
 * true solo cuando el servidor ha dicho que ese día se ganó algo. `firma`: las paradas vistas (si cambian, se vuelve a preguntar solo si antes fue que no).
 * Consultas a Supabase (a través de nuestro servidor, `GET /api/logros/resumen`: una carga de logros, ~1-3 KB de respuesta): UNA vez cuando el día está acabado, y otra solo si después se marca algo más
 * o entra un logro nuevo. Se espera a que termine el envío del último Visto. Nunca en bucle; con la respuesta «sí» ya no se vuelve a preguntar.
 */
export function useSeGanoEseDia(dateIso: string, firma: string): boolean {
  const route = useRouteStore((s) => s.route)
  const tripId = useSyncStore((s) => s.activeTripId) ?? (demoActivo() ? (route?.id ?? null) : null)
  const enviando = useVistoStore((s) => s.ocupado > 0)
  const porEnsenar = useLogrosStore((s) => s.momentos.length)
  const clave = `${tripId}|${dateIso}`
  const [, repintar] = useState(0)
  useEffect(() => {
    if (!tripId || enviando || contestado.get(clave)) return
    let vivo = true
    void pedirResumen(tripId, dateIso).then((r) => {
      if (!r) return
      contestado.set(clave, seGanoAlgo(r))
      if (vivo) repintar((n) => n + 1)
    })
    return () => {
      vivo = false
    }
  }, [clave, tripId, dateIso, firma, enviando, porEnsenar > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  return contestado.get(clave) === true
}
