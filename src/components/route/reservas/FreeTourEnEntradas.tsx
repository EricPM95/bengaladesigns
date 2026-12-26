import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { limpiarNombre } from '../../../../shared/logros/articulos.js'
import type { DestinationExcursions, FreeTourEnFicha } from '../../../lib/destinationExcursions'
import { fetchPlacePhoto } from '../../../lib/placePhoto'
import { cubreElSitio, meCubre } from '../../../lib/entradasDelGrupo'
import { fechaDeLaReserva, horaCorta } from '../../../lib/reservasGrupo'
import { useEntradasDelGrupo } from '../../../hooks/useEntradasDelGrupo'
import { useRouteStore } from '../../../store/useRouteStore'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { AddReservationSheet } from './AddReservationSheet'
import { TuEntrada } from './CajasEntrada'
import { BanderasDeIdioma, Estrella, banderasDeIdiomas } from './EntradaDeLaFicha'
import { freeTourAvailable } from './FreeTourSheet'
import { FREE_TOUR_KEY } from './useStopEntradas'
import { useVerEntrada } from './useVerEntrada'

/**
 * (V103h §1, Design «Ficha de parada» › «ENTRADAS · FREE TOUR GRATIS») EL FREE TOUR, UNA OPCIÓN MÁS DE LA PESTAÑA «ENTRADAS» en los sitios que se ven en él: la misma forma que la tarjeta de una entrada
 * (foto, nombre del tour, nota y opiniones solo si se tienen, bandera, duración y, donde va el precio, «Gratis» en verde). Tocarla hace lo mismo que «Ver el Free Tour» (abre su página). (V105c: su «Añádela»
 * es el único del final de la pestaña, `YaLaTienesDeLaFicha`.) Con el Free Tour ya reservado sale «Tu entrada», arriba del todo, como con cualquier entrada.
 */
const norma = (s: string): string => limpiarNombre(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Pura: el Free Tour que se enseña en la ficha de este sitio (null = este sitio no se ve en él, o el destino no tiene). La parada del propio Free Tour no: ya tiene su entrada. */
export function freeTourDelSitio(info: Pick<DestinationExcursions, 'freeTourEnFicha'>, stop: { name: string; isFreeTour?: boolean; inFreeTour?: unknown } | null | undefined): FreeTourEnFicha | null {
  const tour = info.freeTourEnFicha
  if (!tour || !stop || stop.isFreeTour) return null
  if (stop.inFreeTour) return tour
  const clave = norma(stop.name)
  return tour.se_ve_en.some((n) => norma(n) === clave) ? tour : null
}

/** «2 h 30», «2 h», «45 min». */
export const duracionDelTour = (min: number | null): string | null => (min == null || min <= 0 ? null : min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`)

// (V124c) La tarjeta de la ficha, la misma que «Tus recuerdos».
const TARJETA: CSSProperties = { display: 'flex', width: '100%', gap: 14, padding: 12, borderRadius: 24, ...ESTILO_TARJETA, textAlign: 'left', textDecoration: 'none', color: '#1C2230' }

/** La reserva del Free Tour de ESTE viaje (la mía o la del dueño que me cubre) y lo que abre su hoja. La comparten la tarjeta y el «Añádela» del final de la pestaña. */
export function useFreeTourDeEsteViaje(tour: FreeTourEnFicha | null, ciudad: string) {
  const route = useRouteStore((s) => s.route)
  const reservations = useRouteStore((s) => s.reservations)
  const grupo = useEntradasDelGrupo()
  const enEsteViaje = route && route.destination === ciudad ? route : null
  if (!tour) return null
  const cubre = (r: Parameters<typeof cubreElSitio>[0]) => cubreElSitio(r, { name: tour.nombre, isFreeTour: true })
  const propia = enEsteViaje ? ((grupo.esInvitado ? grupo.mias : reservations).find(cubre) ?? null) : null
  const delDueno = !propia && enEsteViaje ? (grupo.deOtros.find((x) => cubre(x.reserva) && meCubre(x, grupo.yoId))?.reserva ?? null) : null
  const reserva = propia ?? delDueno
  const dia = enEsteViaje ? (enEsteViaje.days.find((d) => d.stops.some((s) => s.isFreeTour)) ?? null) : null
  const target = { kind: 'entrada' as const, refId: FREE_TOUR_KEY, name: reserva?.name ?? tour.nombre, placeNames: reserva?.placeNames ?? [tour.nombre], currentDayId: dia?.id ?? null, existing: propia }
  // «Añádela»: solo en un viaje de este destino que admite Free Tour (la misma regla que EXPLORAR y «+ Añadir»).
  return { enEsteViaje, reserva, delDueno, target, sePuedeAnadir: Boolean(enEsteViaje && freeTourAvailable(enEsteViaje)) && !reserva }
}

export function FreeTourEnEntradas({ tour, info, ciudad }: { tour: FreeTourEnFicha; info: Pick<DestinationExcursions, 'entradasPorSitio'>; ciudad: string }): ReactNode {
  const [hoja, setHoja] = useState(false)
  // Con la API de consulta encendida, la nota, las opiniones, los idiomas y la foto del tour vienen con su entrada «Free Tour».
  const entrada = info.entradasPorSitio[FREE_TOUR_KEY]?.[0] ?? null
  const c = entrada?.civitatis ?? null
  const fotoDeLaApi = c?.fotos.principal?.url ?? null
  const [foto, setFoto] = useState<string | null>(fotoDeLaApi)
  useEffect(() => {
    if (fotoDeLaApi) {
      setFoto(fotoDeLaApi)
      return undefined
    }
    if (!tour.foto_de) return undefined
    let vivo = true
    void fetchPlacePhoto(tour.foto_de, ciudad, null, 'small').then((u) => vivo && setFoto(u))
    return () => {
      vivo = false
    }
  }, [fotoDeLaApi, tour.foto_de, ciudad])

  const { enEsteViaje, reserva, delDueno, target } = useFreeTourDeEsteViaje(tour, ciudad)!
  const verEntrada = useVerEntrada({ esFreeTour: true, puntoDeEncuentro: tour.punto_de_encuentro ?? null, route: enEsteViaje, reservation: reserva, target: reserva ? target : null, cubiertaPorElDueno: Boolean(delDueno) })

  if (reserva && enEsteViaje) {
    return (
      <div className="order-first" data-free-tour-en-entradas="reservado">
        <TuEntrada
          hora={horaCorta(reserva.time)}
          nombre={tour.nombre}
          foto={foto}
          freeTour
          fecha={fechaDeLaReserva(enEsteViaje, reserva)}
          onAnadirDocumento={verEntrada.texto ? verEntrada.alPulsar : null}
          onCambiarHora={delDueno ? null : () => setHoja(true)}
          onVerEntrada={verEntrada.texto ? verEntrada.alPulsar : null}
          textoVerEntrada={verEntrada.texto ?? undefined}
          datos={verEntrada.datos}
            fila={verEntrada.fila}
            codigo={verEntrada.bloque}
          onAbrirCodigo={verEntrada.abrirCodigo}
          siempre={verEntrada.nodos}
        />
        {hoja && <AddReservationSheet route={enEsteViaje} target={target} onClose={() => setHoja(false)} />}
      </div>
    )
  }

  const valoracion = c?.valoracion ?? tour.valoracion
  const opiniones = c?.opiniones ?? tour.opiniones
  const idiomas = c?.idiomas?.length ? c.idiomas : tour.idiomas
  const duracion = duracionDelTour(tour.duracion_min)
  const url = c?.url ?? entrada?.url ?? tour.url
  const cuerpo = (
    <>
      {tour.foto_de || foto ? (
        <span data-entrada-foto style={{ position: 'relative', display: 'block', flex: 'none', width: 96, height: 96, borderRadius: 18, overflow: 'hidden', background: '#E9DFC8' }}>
          {foto && <ImagenConFundido src={foto} fondo="#E9DFC8" loading="eager" decoding="async" />}
        </span>
      ) : null}
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span data-entrada-nombre style={{ font: "400 20px/1.1 'Instrument Serif',serif", textWrap: 'balance' as never }}>{tour.nombre}</span>
        {(valoracion != null || opiniones != null) && (
          <span data-nota-entrada style={{ display: 'flex', alignItems: 'center', gap: 6, font: "500 13px 'Geist'", color: 'rgba(28,34,48,.62)' }}>
            {valoracion != null && <Estrella />}
            {valoracion != null && <b style={{ fontSize: 15, color: '#1C2230' }}>{valoracion.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</b>}
            {opiniones != null && <span>{`${valoracion != null ? '· ' : ''}${opiniones.toLocaleString('de-DE')} opiniones`}</span>}
          </span>
        )}
        <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {banderasDeIdiomas(idiomas).banderas.length > 0 && <BanderasDeIdioma idiomas={idiomas} />}
          {duracion && <span data-duracion-entrada style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{duracion}</span>}
          <span data-precio-entrada style={{ marginLeft: 'auto', font: "400 24px/1 'Instrument Serif',serif", color: '#1F6B3A' }}>Gratis</span>
        </span>
      </span>
    </>
  )
  return (
    <div data-free-tour-en-entradas="opcion" className="flex flex-col gap-3">
      {url ? (
        <a data-free-tour-tarjeta href={url} target="_blank" rel="noreferrer" style={TARJETA}>
          {cuerpo}
        </a>
      ) : (
        <div data-free-tour-tarjeta style={TARJETA}>
          {cuerpo}
        </div>
      )}
    </div>
  )
}
