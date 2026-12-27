import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BOTON_ORO } from '../ui/botonesOro'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { FONDO_DE_HOJA } from '../ui/fondoDeHoja'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { anotarLibroVisto, imagenDelLibro, pedirAvisoDelLibro, yaPidioAviso } from '../../lib/libroDeViaje'
import { anotarResumenVisto } from '../../lib/resumenVisto'

/**
 * (V117b §2b; Design «Tu viaje merece un libro», capturas A, B y C) UNA sola pantalla: la imagen del libro del destino, «PRÓXIMAMENTE», el título, «JUBOOK», la frase y [Avísame cuando esté disponible]
 * (al tocarlo, «Te avisaremos ✨» en azul noche). Sale sola 24 h después del resumen del viaje y desde el botón del libro de «Tu viaje en el mapa».
 */
const PAPEL = '#F8E9D6'
export default function VentanaDelLibro({ viaje, destino, onCerrar }: { /** Sin `viaje` (abierta desde la página de un destino, V129b) no se apunta como vista: la de 24 h después del viaje tiene que seguir saliendo. */ viaje?: string; destino?: string; onCerrar: () => void }): ReactNode {
  const abierta = useRouteStore((s) => s.route)
  const guardado = useSyncStore((s) => s.savedTrips?.find((v) => v.route.id === viaje)?.route)
  const lugar = destino ?? (abierta?.id === viaje ? abierta.destination : guardado?.destination) ?? ''
  const [avisado, setAvisado] = useState(() => yaPidioAviso())
  useEffect(() => {
    if (!viaje) return
    anotarLibroVisto(viaje)
    // Vista en la app: su notificación ya no sale.
    anotarResumenVisto(viaje, 'libro')
  }, [viaje])
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Tu viaje merece un libro" data-ventana-del-libro style={{ position: 'fixed', inset: 0, zIndex: 9400, background: FONDO_DE_HOJA, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'relative', width: '100%', maxWidth: 380, maxHeight: '100%', overflowY: 'auto', borderRadius: 30, background: PAPEL, color: '#2A2318', textAlign: 'center', boxShadow: '0 30px 60px -20px rgba(0,0,0,.6)' }}>
        <img src={imagenDelLibro(lugar)} alt="" data-imagen-del-libro width={1448} height={1086} style={{ display: 'block', width: '100%', height: 'auto', maskImage: 'linear-gradient(180deg,#000 84%,transparent)', WebkitMaskImage: 'linear-gradient(180deg,#000 84%,transparent)' }} />
        <CruzDeHoja onCerrar={onCerrar} estilo={{ top: 14, right: 14 }} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '4px 24px 22px' }}>
          <span style={{ font: "700 11px 'Geist Mono',monospace", letterSpacing: '.3em', color: '#A8762B' }}>PRÓXIMAMENTE</span>
          <h2 style={{ margin: 0, font: "400 38px/1.05 'Instrument Serif',serif", textWrap: 'balance' as never }}>Tu viaje merece un libro</h2>
          <span style={{ font: "700 10px 'Geist Mono',monospace", letterSpacing: '.34em', color: '#A8762B' }}>JUBOOK</span>
          <p style={{ margin: 0, font: "400 14.5px/1.45 'Geist'", color: 'rgba(42,35,24,.72)', textWrap: 'balance' as never }}>Tus recuerdos, convertidos en un libro único y personalizado.</p>
          {avisado ? (
            <span role="status" data-libro-avisado style={{ marginTop: 16, width: '100%', height: 54, borderRadius: 16, background: 'var(--azul-noche)', color: '#F3D59A', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "700 15.5px 'Geist'" }}>Te avisaremos ✨</span>
          ) : (
            <button
              type="button"
              data-libro-avisame
              onClick={() => {
                pedirAvisoDelLibro()
                setAvisado(true)
              }}
              style={{ ...BOTON_ORO, marginTop: 16, width: '100%', height: 54, border: 'none', borderRadius: 16, font: "700 15.5px 'Geist'", cursor: 'pointer' }}
            >
              Avísame cuando esté disponible
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
