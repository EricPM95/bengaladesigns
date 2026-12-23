import { CruzDeHoja } from '../ui/CruzDeHoja'
import { usePerfilUi } from '../../store/usePerfilUi'
import { INK, MONO, THEME, ORO_CLARO } from './trazoUi'

/**
 * (V114c, punto 2) LA CABECERA DE TODOS LOS PASOS DE «CREAR UN VIAJE» (Design «Crear un viaje · la misma cabecera»): UNA sola pieza, la usan los 8 pasos.
 *   fila 1: flecha ‹ a la izquierda (un paso atrás; en el paso 1 no sale) y «Volver a mi viaje» a la derecha;
 *   fila 2: las rayitas de los pasos con «N/8»;
 *   fila 3: las chapitas de lo ya elegido (Barcelona → Lanzarote, Avión, 14 sep…; si no caben, se deslizan). En el paso 1 no hay chapitas.
 * Sin logo JUTRIP ni «Cambiar ruta». «Volver a mi viaje» sale solo si hay otro viaje al que volver (`onVolver`); sin él y en el paso 1, la X al perfil de siempre.
 * Nunca se escribe otra cabecera para un paso nuevo: se usa esta. Alto: ver `altoDeCabecera`.
 */
export const ARRIBA_DE_CABECERA = 'max(18px, calc(env(safe-area-inset-top) + 6px))'
/** El alto de la cabecera (fila de la flecha + rayitas + chapitas si las hay), para colocar lo que va debajo. */
export const altoDeCabecera = (conChapitas: boolean): string => `calc(${ARRIBA_DE_CABECERA} + 38px + 10px + 16px${conChapitas ? ' + 10px + 28px' : ''})`

export function CabeceraDePaso({
  paso,
  total,
  progreso = 0,
  chapitas,
  onAtras,
  onVolver,
  cruzAlPerfil = false,
  etiquetaFinal,
}: {
  /** Paso actual, desde 0. */
  paso: number
  total: number
  /** Cuánto lleva la barra del paso 2 (los transportes se calculan), de 0 a 1. */
  progreso?: number
  chapitas: string[]
  onAtras: (() => void) | null
  onVolver: (() => void) | null
  /** Sin viaje al que volver y en el primer paso: la X al perfil. */
  cruzAlPerfil?: boolean
  etiquetaFinal?: string
}) {
  return (
    <div data-cabecera-de-paso style={{ position: 'absolute', left: 0, right: 0, top: 0, zIndex: 6, padding: `${ARRIBA_DE_CABECERA} 20px 0`, display: 'flex', flexDirection: 'column', gap: 10, pointerEvents: 'none' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 38, pointerEvents: 'none' }}>
        {onAtras ? (
          <button
            className="zona-toque"
            type="button"
            onClick={onAtras}
            aria-label="Atrás"
            data-paso-atras
            style={{ width: 36, height: 36, flex: 'none', borderRadius: '50%', border: '1px solid rgba(28,34,48,.14)', background: 'rgba(255,255,255,0.80)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', color: INK, fontSize: 16, cursor: 'pointer', pointerEvents: 'auto' }}
          >
            ←
          </button>
        ) : (
          <span style={{ width: 36, height: 36 }} aria-hidden="true" />
        )}
        {onVolver ? (
          <button
            className="zona-toque"
            type="button"
            onClick={onVolver}
            data-volver-a-mi-viaje
            style={{ height: 38, padding: '0 16px', borderRadius: 999, border: '1px solid #D9B66A', background: 'rgba(255,253,248,.9)', color: INK, font: '700 13px Geist, sans-serif', cursor: 'pointer', pointerEvents: 'auto' }}
          >
            Volver a mi viaje
          </button>
        ) : cruzAlPerfil ? (
          // (V103c, Eric) Sin viaje al que volver, de aquí se sale al Perfil: la X arriba a la derecha.
          <span style={{ pointerEvents: 'auto' }}>
            <CruzDeHoja onCerrar={() => usePerfilUi.getState().abrir()} fuerte enLinea datos={{ 'data-salir-sin-viaje': '' }} etiqueta="Volver a mi perfil" />
          </span>
        ) : null}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 16 }}>
        <div style={{ flex: 1, display: 'flex', gap: 4 }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} style={{ flex: 1, height: 3, borderRadius: 3, background: THEME.track, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: paso > i ? '100%' : paso === i ? (i === 1 ? `${Math.max(30, Math.round(progreso * 100))}%` : '30%') : '0%', background: ORO_CLARO, borderRadius: 3, transition: 'width .6s cubic-bezier(.2,.8,.2,1)' }} />
            </div>
          ))}
        </div>
        <span data-paso-contador style={{ font: `500 11px ${MONO}`, letterSpacing: '.08em', color: 'rgba(28,34,48,.7)', minWidth: 30, textAlign: 'right' }}>{etiquetaFinal ?? `${paso + 1}/${total}`}</span>
      </div>
      {chapitas.length > 0 && (
        <div
          className="trazo-noscroll"
          data-paso-chapitas
          style={{ display: 'flex', gap: 6, overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain', height: 28, pointerEvents: 'auto', WebkitMaskImage: 'linear-gradient(90deg,#000 82%,transparent)', maskImage: 'linear-gradient(90deg,#000 82%,transparent)' }}
        >
          {chapitas.map((chip) => (
            <span
              key={chip}
              style={{ flex: 'none', height: 28, padding: '0 11px', display: 'inline-flex', alignItems: 'center', gap: 7, borderRadius: 999, background: 'rgba(255,255,255,0.90)', border: '1px solid rgba(28,34,48,.12)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', font: "500 12px 'Geist'", color: INK, whiteSpace: 'nowrap', animation: 'trazo-chipIn .55s cubic-bezier(.2,.8,.2,1) both' }}
            >
              <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#B58A2E' }} />
              {chip}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
