import { createPortal } from 'react-dom'
import type { ResumenViaje } from '../../lib/viajesPerfil'
import { AlbumDeViaje } from './AlbumDeViaje'
import { BarraDelPerfil } from '../layout/BarraDelPerfil'
import { BloqueMapa } from '../viaje/BloqueMapa'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useDestinosCurados } from '../../lib/destinosCurados'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { urlParaMostrar } from '../../lib/fotosViaje'
import { ESTILO_FLECHA_NOCHE, ESTILO_TARJETA } from '../ui/marmol'

/**
 * (V115b §2 y §4; Design «Tu viaje en el mapa», D1) UN VIAJE DEL PERFIL, a pantalla completa: la foto del destino con su nombre y fechas y, debajo, dos bloques, «Álbum» y «Tu viaje en el mapa».
 * Desde «Álbum» (o desde «Guarda tus recuerdos») se ve el álbum (`AlbumDeViaje`).
 */
export function FichaDeViaje({ viaje, onVolver }: { viaje: ResumenViaje; onVolver: () => void }) {
  const vista = usePerfilUi((s) => s.vista)
  const abrirAlbum = usePerfilUi((s) => s.abrirAlbum)
  const enAlbum = vista === 'album'
  const curados = useDestinosCurados()
  const portada = (curados ?? []).find((c) => c.nombre.toLowerCase() === viaje.destino.split(/[→,]/)[0].trim().toLowerCase())?.portada ?? null
  const { fotos } = useFotosViaje(viaje.id)
  const flecha = (
    <button type="button" onClick={enAlbum ? () => abrirAlbum(viaje.id) : onVolver} aria-label={enAlbum ? 'Volver al viaje' : 'Volver a mis viajes'} className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[22px]" style={ESTILO_FLECHA_NOCHE}>
      ‹
    </button>
  )
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Viaje a ${viaje.destino}`} className="fixed inset-0 z-[70] flex flex-col bg-marmol text-text">
      <header className="flex shrink-0 items-center gap-3 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+12px)]">
        {flecha}
        {enAlbum && (
          <span className="flex min-w-0 flex-col">
            <h2 className="m-0 font-serif text-[26px] font-normal leading-tight">Álbum · {viaje.destino}</h2>
            {viaje.cuando && <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: '#9A7228' }}>{viaje.cuando}</span>}
          </span>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(var(--alto-menu)+1.5rem)]">
        {enAlbum ? (
          <div className="mt-2">
            <AlbumDeViaje viaje={viaje} />
          </div>
        ) : (
          <>
            <div className="relative flex h-[170px] flex-col justify-end overflow-hidden rounded-[26px] p-4" style={{ background: portada ? `linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,.6)), url("${portada}") center/cover` : 'var(--azul-noche-degradado)' }}>
              <h2 className="m-0 font-serif text-[36px] font-normal leading-none" style={{ color: '#FFFDF8' }}>{viaje.destino}</h2>
              <span className="mt-1 text-[13px] font-semibold" style={{ color: '#F3D59A' }}>{[viaje.cuando, viaje.duracion.split(' · ')[0]].filter(Boolean).join(' · ')}</span>
            </div>
            <button type="button" data-bloque-album onClick={() => abrirAlbum(viaje.id, 'album')} className="mt-3 flex w-full flex-col gap-3 rounded-[22px] p-3.5 text-left" style={ESTILO_TARJETA}>
              <span className="flex w-full items-center gap-2">
                <span className="min-w-0 flex-1 font-serif text-[21px]">Álbum</span>
                <span className="text-[13px] font-semibold" style={{ color: '#9A7228' }}>{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</span>
                <span aria-hidden="true" className="text-[20px] text-text-soft">›</span>
              </span>
              {fotos.length > 0 && (
                <span className="grid w-full grid-cols-4 gap-2">
                  {fotos.slice(0, 4).map((f) => (
                    <img key={f.id} src={urlParaMostrar(f)} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                  ))}
                </span>
              )}
            </button>
            <div className="mt-3 rounded-[22px] p-3.5 empty:hidden" style={ESTILO_TARJETA}>
              <BloqueMapa route={viaje.route} siempre />
            </div>
          </>
        )}
      </div>
      <BarraDelPerfil />
    </div>,
    document.body,
  )
}
