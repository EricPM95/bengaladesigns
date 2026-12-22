import { createPortal } from 'react-dom'
import { useAvisosDeUbicacionEncendidos, useUbicacionActivada } from '../../lib/avisosDeUbicacion'
import { BOTON_ORO } from '../ui/botonesOro'
import { Icono } from '../ui/Icono'

/**
 * (V113w, Design «La ubicación y las recompensas» 6) AJUSTES › UBICACIÓN: el estado de la ubicación con [Activar] y el interruptor «Avisos de ubicación» (se apaga con «No volver a preguntar» y aquí se vuelve a encender).
 * Todo vive en el móvil: 0 consultas a Supabase. Mismo marco que «Mis pases».
 */
export function UbicacionAjustes({ onVolver }: { onVolver: () => void }) {
  const ubic = useUbicacionActivada()
  const [encendidos, ponerEncendidos] = useAvisosDeUbicacionEncendidos()
  const fila = 'flex min-h-[56px] w-full items-center gap-3 px-3.5 py-3 text-left'
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Ubicación" data-ubicacion-ajustes className="fixed inset-0 z-[78] flex flex-col bg-marmol text-text">
      <header className="flex shrink-0 items-center gap-2.5 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+4px)]">
        <button type="button" onClick={onVolver} aria-label="Volver" className="flex h-11 w-11 items-center justify-center rounded-full border border-text/[.14] bg-[#FFFDF8]">
          <Icono nombre="atras" size={16} grosor={2} />
        </button>
        <h1 data-titulo-de-hoja="1" className="m-0 titulo-de-hoja text-[26px] leading-none">Ubicación</h1>
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-4 pb-10 pt-0.5" style={{ scrollbarWidth: 'none' }}>
        <div className="overflow-hidden rounded-[20px] border border-text/[.07] bg-[#FFFDF8]">
          <div className={fila} data-ubicacion-estado>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[14.5px] font-medium">Ubicación</span>
              <span className="text-[12px] leading-[1.35] text-text/60">{ubic.activada ? 'Activada. Tus fotos y tus Vistos pueden ganar recompensas.' : 'Desactivada. Sin ella, tus fotos se guardan pero no ganan recompensas.'}</span>
              {ubic.error && <span className="text-[12px] leading-[1.35]" style={{ color: 'rgb(var(--accent-red))' }}>{ubic.error}</span>}
            </span>
            {ubic.activada ? (
              <span data-ubicacion-activada className="flex h-9 flex-none items-center rounded-full px-3.5 text-[12.5px] font-semibold" style={{ background: '#E6F1EA', color: '#2F6E48' }}>
                ✓ Activada
              </span>
            ) : (
              <button type="button" onClick={() => void ubic.pedir()} disabled={ubic.pidiendo} data-ubicacion-activar className="flex h-9 flex-none items-center rounded-full px-3.5 text-[12.5px] font-semibold disabled:opacity-60" style={{ ...BOTON_ORO, border: 'none' }}>
                {ubic.pidiendo ? 'Buscando…' : 'Activar'}
              </button>
            )}
          </div>
          <button type="button" role="switch" aria-checked={encendidos} data-ubicacion-avisos onClick={() => ponerEncendidos(!encendidos)} className={`${fila} border-t border-text/[.07]`}>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-[14.5px] font-medium">Avisos de ubicación</span>
              <span className="text-[12px] leading-[1.35] text-text/60">Los apagaste con «No volver a preguntar». Actívalos para que te lo recordemos.</span>
            </span>
            <span aria-hidden="true" className="flex h-7 w-[46px] flex-none rounded-full p-[3px]" style={{ background: encendidos ? 'oklch(0.55 0.11 150)' : 'rgba(28,34,48,.18)', justifyContent: encendidos ? 'flex-end' : 'flex-start' }}>
              <span className="h-[22px] w-[22px] rounded-full bg-white" style={{ boxShadow: '0 1px 3px rgba(0,0,0,.25)' }} />
            </span>
          </button>
        </div>
      </main>
    </div>,
    document.body,
  )
}
