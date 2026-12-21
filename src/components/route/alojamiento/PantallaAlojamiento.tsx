import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import type { Route } from '../../../lib/types'
import type { DestinationExcursions } from '../../../lib/destinationExcursions'
import { useRouteStore } from '../../../store/useRouteStore'
import { mapaAlojamientoUrl } from './mapaAlojamientoUrl'
import { monedaDelViajero } from '../../../lib/useMoneda'
import { BottomBar } from '../../layout/BottomBar'
import { FlechaVolverFlotante } from '../../ui/FlechaVolverFlotante'
import { useReservasFocusStore } from '../../../store/useReservasFocusStore'

/**
 * El mapa de alojamientos a pantalla completa (Tanda 6z), sin tirador, sin cruz ni título propios (V97f; V105c: con la flecha de volver flotante); el mapa de Stay22 (el del destino, con las fechas del viaje y el código de campaña) llena el resto,
 * y debajo, fuera del mapa, el enlace «¿Ya tienes alojamiento? Añádelo» que abre «Tu alojamiento». Es lo único a lo que llevan los botones de hoteles de la app.
 */
export function PantallaAlojamiento({ route, ciudad, mapa, onTengo, onClose }: { route: Route; ciudad: string; mapa: DestinationExcursions['mapaAlojamiento']; onTengo?: () => void; onClose: () => void }) {
  const campaignCode = useRouteStore((state) => state.campaignCode)
  const url = useMemo(() => (mapa ? mapaAlojamientoUrl(mapa, route, campaignCode, monedaDelViajero(route)) : null), [mapa, route, campaignCode])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  // (V105c, Eric) La flecha vuelve a RESERVAS › Alojamiento, se haya abierto desde donde se haya abierto.
  const volver = () => {
    onClose()
    useRouteStore.getState().setMode('bookings')
    useReservasFocusStore.getState().pedir('aloj')
  }
  return createPortal(
    <div className="map-cover-overlay fixed inset-0 z-[90] flex flex-col bg-marmol" role="dialog" aria-modal="true" aria-label={`Alojamiento en ${ciudad}`} data-flotantes data-pantalla-alojamiento>
      {/* (V105c) La flecha va en su franja, encima del buscador y a la izquierda: así no tapa ninguno de sus botones (el buscador es de otra web y no sabemos dónde pone los suyos). */}
      <div className="flex shrink-0 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <FlechaVolverFlotante onClick={volver} datos="alojamiento" />
      </div>
      <div className="mx-3 mt-2 min-h-0 flex-1 overflow-hidden rounded-[22px] bg-[#F5EFE4] md:mx-8">
        {url ? (
          <iframe title={`Alojamientos en ${ciudad}`} src={url} className="h-full w-full border-0" allow="geolocation" />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-[13px] text-text/60">Todavía no tenemos el mapa de alojamientos de este destino.</div>
        )}
      </div>
      {/* (Tanda 10N3 §2.7) Quien mira el viaje de otra persona solo mira: sin «Añádelo» (ni «mandarle la idea» al dueño). */}
      {onTengo && (
        <div className="flex shrink-0 justify-center px-4 pb-2 pt-3">
          <button type="button" data-ya-tengo-alojamiento onClick={onTengo} className="px-2 py-1.5 text-text underline underline-offset-[3px]" style={{ font: "italic 400 17px 'Instrument Serif',serif" }}>
            ¿Ya tienes alojamiento? Añádelo
          </button>
        </div>
      )}
      {/* (V97f, Eric) Sin cruz ni título nuestros (el buscador de alojamientos ya trae su cabecera): se sale con la flecha de arriba (V105c) o con la barra de abajo. */}
      <BottomBar enFlujo alElegir={(pestana) => { onClose(); useRouteStore.getState().setMode(pestana) }} />
    </div>,
    document.body,
  )
}
