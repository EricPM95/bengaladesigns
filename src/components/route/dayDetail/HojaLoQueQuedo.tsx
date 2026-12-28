import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { avisarSiCierra } from '../../../lib/avisoDeCierre'
import { fetchDestinationPlaces, type DestinationPlace } from '../../../lib/destinationPlacesApi'
import { diaDeHoy } from '../../../lib/diaDeHoy'
import { pendientesDelViaje } from '../../../lib/hoyPendientes'
import { duracionCorta, lineaDe, loQueTeQuedo, type LoQueQuedo } from '../../../lib/loQueQuedo'
import { getPoolPhoto, prefetchPoolPhotos } from '../../../lib/placePhoto'
import { displayStopName } from '../../../lib/format'
import { semanaDelDia } from '../../../lib/tarjetasDePropuesta'
import type { DayPlan, Route, Stop } from '../../../lib/types'
import { useRouteStore } from '../../../store/useRouteStore'
import { Hoja } from '../../ui/Hoja'
import { Icono } from '../../ui/Icono'
import { CirculoMarmol } from '../../ui/marmol'
import { FotoDeLaParada } from '../hoy/v2/FotoDeLaParada'
import { stopFromPlace } from '../placeExplorer/PlaceExplorerScreen'

export { duracionCorta }

/**
 * (V130d §2, Design «Lo que te quedó por ver») La hoja del último día: «Tienes hasta las 14:30» y hasta 5 sitios (lo dejado en pendientes y lo imprescindible sin ver), cada uno con [+] que lo
 * pone en ese día y pasa a «✓ Añadido». La lista se hace al abrir (lo añadido no desaparece). Vacía: el check dorado.
 * Consultas: el catálogo del destino (`fetchDestinationPlaces`, memoria o una petición a la API de la app); nada a Supabase.
 */
export function HojaLoQueQuedo({ route, day, hasta, onCerrar }: { route: Route; day: DayPlan; hasta: string | null; onCerrar: () => void }): ReactNode {
  const simulada = useRouteStore((s) => s.dev_simulated_today_iso)
  const [sitios, setSitios] = useState<DestinationPlace[] | null>(null)
  const [anadidos, setAnadidos] = useState<string[]>([])

  useEffect(() => {
    let vivo = true
    void fetchDestinationPlaces(route.destination).then((c) => {
      if (!vivo) return
      setSitios(c.places)
    })
    return () => {
      vivo = false
    }
  }, [route.destination])

  // La lista se fija al abrir (con el catálogo): añadir un sitio no lo quita de la hoja.
  const lista = useMemo<LoQueQuedo[] | null>(() => {
    if (!sitios) return null
    const actual = useRouteStore.getState().route ?? route
    const hoy = diaDeHoy(actual, simulada)
    const pendientes = pendientesDelViaje({ route: actual, hoy, semana: (d) => semanaDelDia(actual, d) })
    return loQueTeQuedo({ route: actual, pendientes, sitios, desdeDia: hoy?.dayNumber ?? 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sitios, route.id])

  useEffect(() => {
    if (lista) void prefetchPoolPhotos(route.destination, lista.map((l) => l.nombre))
  }, [lista, route.destination])

  const paradaDe = (l: LoQueQuedo): Stop => (l.de === 'pendientes' ? l.pendiente.stop : stopFromPlace(l.sitio, getPoolPhoto(route.destination, l.nombre) ?? ''))

  const anadir = (l: LoQueQuedo) => {
    if (anadidos.includes(l.clave)) return
    setAnadidos((a) => [...a, l.clave])
    const { spareReason: _motivo, ...base } = paradaDe(l)
    void _motivo
    const parada: Stop = { ...base, addedByUser: true, saltada: false }
    const almacen = useRouteStore.getState()
    if (l.de === 'pendientes') {
      const de = l.pendiente.dayId
      // Sale de donde estaba (la lista de «no cabía» o su día) para que no quede dos veces.
      if (l.pendiente.origen === 'sobra') useRouteStore.setState((s) => (s.route ? { route: { ...s.route, days: s.route.days.map((d) => (d.id === de ? { ...d, spareStops: (d.spareStops ?? []).filter((x) => x.id !== l.pendiente.stop.id) } : d)) } } : s))
      else if (de !== day.id) almacen.removeStop(de, l.pendiente.stop.id)
      else {
        almacen.setStopSaltada(day.id, l.pendiente.stop.id, false)
        return
      }
    }
    useRouteStore.getState().addStop(day.id, parada)
    avisarSiCierra(day.id, parada)
  }

  return (
    <Hoja onCerrar={onCerrar} datos="lo-que-quedo">
      <div data-lo-que-quedo className="relative flex flex-col gap-3 pb-2">
        <div className="flex items-center gap-3 pr-9">
          <CirculoMarmol lado={44}>
            <Icono nombre="marcador" size={20} />
          </CirculoMarmol>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h3 className="titulo-de-hoja font-display text-[24px] leading-[1.1] text-[#1C2230]">Lo que te quedó por ver</h3>
            {hasta && <p data-lo-que-quedo-hasta className="text-[13px] text-[#1C2230]/60">{`Tienes hasta las ${hasta}`}</p>}
          </span>
        </div>
        {lista && lista.length === 0 && (
          <div data-lo-que-quedo-vacio className="flex flex-col items-center gap-4 py-10 text-center">
            <span aria-hidden="true" className="flex h-[56px] w-[56px] items-center justify-center rounded-full text-[#2A2008]" style={{ background: 'linear-gradient(135deg,#F6E7BD,#D9BC7C 35%,#B58A2E 62%,#E9CF8E)' }}>
              <Icono nombre="hecho" size={26} grosor={2.4} />
            </span>
            <p className="font-display text-[24px] leading-[1.15] text-[#1C2230]">
              Lo has visto todo.
              <br />
              ¡Disfruta tu último día!
            </p>
          </div>
        )}
        {lista?.map((l) => (
          <div key={l.clave} data-lo-que-quedo-fila={l.clave} className="flex items-center gap-3 border-t border-[rgba(181,138,46,.2)] pt-3 first-of-type:border-t-0">
            <span className="h-[54px] w-[54px] flex-none overflow-hidden rounded-[14px]">
              <FotoDeLaParada parada={paradaDe(l)} ciudad={route.destination} dateIso="" alto={54} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-display text-[19px] leading-[1.1] text-[#1C2230]">{displayStopName(l.nombre)}</span>
              <span className="text-[12px] leading-[1.3] text-[#1C2230]/55">{lineaDe(l)}</span>
            </span>
            {anadidos.includes(l.clave) ? (
              <span data-lo-que-quedo-anadido className="flex flex-none items-center gap-1 text-[13px] font-bold text-[#9A7228]">
                <Icono nombre="hecho" size={14} grosor={2.4} />
                Añadido
              </span>
            ) : (
              <button type="button" onClick={() => anadir(l)} data-lo-que-quedo-anadir aria-label={`Añadir ${l.nombre}`} className="zona-toque flex h-[40px] w-[40px] flex-none items-center justify-center rounded-full border border-[rgba(181,138,46,.55)] text-[#9A7228]">
                <Icono nombre="anadir" size={18} />
              </button>
            )}
          </div>
        ))}
      </div>
    </Hoja>
  )
}
