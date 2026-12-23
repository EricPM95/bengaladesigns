import { createPortal } from 'react-dom'
import type { ResumenViaje } from '../../lib/viajesPerfil'
import { AlbumDeViaje } from './AlbumDeViaje'
import { BarraDelPerfil } from '../layout/BarraDelPerfil'
import { BloquesDelViaje } from './BloquesDelViaje'
import { abrirViajeEnRuta } from '../../lib/abrirViaje'
import { useMomentosUI } from '../logros/momentos/useMomentosUI'
import { BOTON_CLARO } from '../ui/botonesOro'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useDestinosCurados } from '../../lib/destinosCurados'
import { ESTILO_FLECHA_NOCHE } from '../ui/marmol'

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
  const volverDelAlbum = usePerfilUi((s) => s.volverDelAlbum)
  const cerrarAlbum = usePerfilUi((s) => s.cerrarAlbum)
  // La flecha del álbum: a donde se abrió (la tarjeta o la página del viaje); si no, a la página de este viaje.
  const salirDelAlbum = () => {
    if (!volverDelAlbum) return abrirAlbum(viaje.id)
    cerrarAlbum()
    volverDelAlbum()
  }
  const flecha = (
    <button type="button" onClick={enAlbum ? salirDelAlbum : onVolver} aria-label={enAlbum ? 'Volver al viaje' : 'Volver a mis viajes'} className="flex h-10 w-10 flex-none items-center justify-center rounded-full text-[22px]" style={ESTILO_FLECHA_NOCHE}>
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
            <button type="button" data-abrir-el-viaje onClick={() => { if (abrirViajeEnRuta(viaje)) usePerfilUi.getState().cerrar() }} className="mt-3 flex h-[54px] w-full items-center justify-center rounded-full text-[15px] font-semibold text-[#FFFDF8]" style={{ background: '#1C2230' }}>
              Abrir el viaje
            </button>
            <button type="button" data-ver-resumen-del-viaje onClick={() => useMomentosUI.getState().abrirResumenViaje({ tripId: viaje.guardado?.id ?? viaje.id, route: viaje.route })} className="mt-2.5 flex h-[54px] w-full items-center justify-center rounded-full text-[15px] font-semibold" style={BOTON_CLARO}>
              Ver el resumen del viaje
            </button>
            <div className="mt-3">
              <BloquesDelViaje viaje={viaje} onAlbum={() => abrirAlbum(viaje.id, 'album')} />
            </div>
          </>
        )}
      </div>
      <BarraDelPerfil />
    </div>,
    document.body,
  )
}
