import '../../../shared/textos/idiomas/es/perfil.ficha_de_viaje.js'
import { t } from '../../../shared/textos/index.js'
import { createPortal } from 'react-dom'
import type { ResumenViaje } from '../../lib/viajesPerfil'
import { AlbumDeViaje } from './AlbumDeViaje'
import { PaginaDelViaje } from './PaginaDelViaje'
import { BarraDelPerfil } from '../layout/BarraDelPerfil'
import { usePerfilUi } from '../../store/usePerfilUi'
import { ESTILO_FLECHA_NOCHE } from '../ui/marmol'

/**
 * (V115b §2) UN VIAJE DEL PERFIL, a pantalla completa: su página (`PaginaDelViaje`, V118a) y, desde «Álbum» (o desde «Guarda tus recuerdos»), el álbum (`AlbumDeViaje`).
 */
export function FichaDeViaje({ viaje, onVolver }: { viaje: ResumenViaje; onVolver: () => void }) {
  const vista = usePerfilUi((s) => s.vista)
  const abrirAlbum = usePerfilUi((s) => s.abrirAlbum)
  const enAlbum = vista === 'album'
  const volverDelAlbum = usePerfilUi((s) => s.volverDelAlbum)
  const cerrarAlbum = usePerfilUi((s) => s.cerrarAlbum)
  // La flecha del álbum: a donde se abrió (la tarjeta o la página del viaje); si no, a la página de este viaje.
  const salirDelAlbum = () => {
    if (!volverDelAlbum) return abrirAlbum(viaje.id)
    cerrarAlbum()
    volverDelAlbum()
  }
  if (!enAlbum) {
    return createPortal(
      <div role="dialog" aria-modal="true" aria-label={t('perfil.ficha_de_viaje.viaje_a', { destino: viaje.destino })} className="fixed inset-0 z-[70] flex flex-col bg-marmol text-text">
        <div className="min-h-0 flex-1 overflow-y-auto pb-[calc(var(--alto-menu)+1.5rem)]" style={{ scrollbarWidth: 'none' }}>
          <PaginaDelViaje viaje={viaje} onVolver={onVolver} onAlbum={() => abrirAlbum(viaje.id, 'album')} />
        </div>
        <BarraDelPerfil />
      </div>,
      document.body,
    )
  }
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t('perfil.ficha_de_viaje.viaje_a', { destino: viaje.destino })} className="fixed inset-0 z-[70] flex flex-col bg-marmol text-text">
      <header className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+12px)]">
        <button type="button" onClick={salirDelAlbum} aria-label={t('perfil.ficha_de_viaje.volver_al_viaje')} className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[22px]" style={ESTILO_FLECHA_NOCHE}>
          ‹
        </button>
        <span className="flex min-w-0 flex-col">
          <h2 className="m-0 font-serif text-[26px] font-normal leading-tight">{t('perfil.ficha_de_viaje.album_de', { destino: viaje.destino })}</h2>
          {viaje.cuando && <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: '#9A7228' }}>{viaje.cuando}</span>}
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(var(--alto-menu)+1.5rem)]">
        <div className="mt-2">
          <AlbumDeViaje viaje={viaje} />
        </div>
      </div>
      <BarraDelPerfil />
    </div>,
    document.body,
  )
}
