import { useEffect } from 'react'
import { useRouteStore } from '../store/useRouteStore'
import { isManualRoute } from '../lib/manualPlan'
import { DATE_NOTICE_ICONS } from '../lib/dateNotices'
import type { DateNotice, DateNoticeIcon, Route } from '../lib/types'

/**
 * (V113r) «LA HAGO YO» TAMBIÉN TIENE LA VENTANA DE FECHA ESPECIAL Y LA DE CIERRES, igual que «nuestra ruta» (regla de siempre: todo igual en las dos formas).
 * Una ruta a mano no pasa por el motor, así que aquí se le pregunta al servidor (`/api/avisos-de-ruta-a-mano`, sin Claude ni Supabase: usa los datos del destino y la
 * MISMA función de avisos): la fecha especial sale por destino y fechas del viaje; los cierres, solo de los sitios que el viajero ha puesto en cada día.
 * CADA CUÁNTO: al abrir la ruta y cuando cambian las fechas o los sitios de un día (pausa de 1,5 s, solo con la pantalla visible); sin cambios, ninguna petición.
 * CUÁNTO BAJA: ~1-3 KB por petición (los avisos de las fechas del viaje). Ninguna llamada a Supabase (el resultado se guarda con el viaje, como cualquier otro cambio).
 */

/** La huella de lo que decide los avisos: destino, fecha de inicio y los sitios de cada día. */
export function huellaDeAvisosAMano(route: Route | null | undefined): string | null {
  if (!route || !isManualRoute(route)) return null
  const inicio = route.answers?.dateRange?.start
  if (!inicio) return null
  return `${route.id}|${route.destination}|${inicio}|${route.days.map((day) => `${day.dayNumber}:${day.stops.map((stop) => stop.name).join(',')}`).join(';')}`
}

export function useAvisosDeRutaAMano() {
  const huella = useRouteStore((s) => huellaDeAvisosAMano(s.route))
  useEffect(() => {
    if (!huella) return undefined
    let vivo = true
    const reloj = window.setTimeout(async () => {
      const route = useRouteStore.getState().route
      if (!vivo || !route || huellaDeAvisosAMano(route) !== huella) return
      if (document.visibilityState !== 'visible') return
      try {
        const respuesta = await fetch('/api/avisos-de-ruta-a-mano', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ destination: route.destination, start: route.answers.dateRange!.start, days: route.days.map((day) => ({ day_number: day.dayNumber, stops: day.stops.map((stop) => stop.name) })) }),
        })
        if (!respuesta.ok || !vivo) return
        const datos = (await respuesta.json()) as { season_note?: { season: string; text: string; icon?: string; title?: string; linea?: string } | null; date_notices?: Array<Record<string, unknown>> }
        const avisos: DateNotice[] = (datos.date_notices ?? []).map((n) => ({
          id: String(n.id),
          dayNumber: (n.day_number as number | null) ?? null,
          dateIso: (n.date_iso as string | null) ?? null,
          icon: (DATE_NOTICE_ICONS.includes(n.icon as DateNoticeIcon) ? n.icon : 'fiesta') as DateNoticeIcon,
          title: String(n.title),
          tag: String(n.tag),
          texts: (n.texts as string[]) ?? [],
          kind: n.kind as DateNotice['kind'],
          ...(Array.isArray(n.cierran) ? { cierran: n.cierran as string[] } : {}),
          ...(n.campana ? { campana: n.campana as string } : {}),
          ...((n.cierre as DateNotice['cierre'])?.sitios?.length ? { cierre: n.cierre as DateNotice['cierre'] } : {}),
          ...(n.transporte ? { transporte: n.transporte as string } : {}),
          ...(n.hecho ? { hecho: n.hecho as string } : {}),
        }))
        useRouteStore.getState().setAvisosDeRutaAMano(route.id, datos.season_note ?? null, avisos)
      } catch {
        // Sin conexión: la ruta sigue como está; se vuelve a preguntar cuando cambie algo.
      }
    }, 1500)
    return () => {
      vivo = false
      window.clearTimeout(reloj)
    }
  }, [huella])
}
