import { Suspense, useState, type ReactNode } from 'react'
import { imagenDelLibro } from '../../lib/libroDeViaje'
import { lazyReintentable } from '../../lib/cargaSegura'
import { ESTILO_TARJETA } from '../ui/marmol'

const VentanaDelLibro = lazyReintentable(() => import('./VentanaDelLibro'))

/**
 * (V129b §2; Design «01_jubook_bloque_destino») EL JUBOOK al final de la página de un destino: toda la tarjeta se toca y abre la ventana del libro de ese destino.
 * Desde aquí NO se apunta como visto (la que sale sola después del viaje sigue saliendo). Vale para todos los destinos: la portada sale de `data/libro/libro.json`.
 */
export function BloqueJubook({ destino }: { destino: string }): ReactNode {
  const [abierta, setAbierta] = useState(false)
  return (
    <div className="px-6">
      <button type="button" data-bloque-jubook onClick={() => setAbierta(true)} className="flex w-full cursor-pointer items-center gap-4 text-left" style={{ ...ESTILO_TARJETA, borderRadius: 22, padding: 14, background: '#FBF3E4' }}>
        <span className="relative h-[92px] w-[70px] flex-none overflow-hidden rounded-[10px]" style={{ boxShadow: '0 10px 18px -12px rgba(80,55,15,.7)' }}>
          <img src={imagenDelLibro(destino)} alt="" data-portada-jubook loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[26px] leading-[1.05]" style={{ fontFamily: "'Instrument Serif',serif" }}>JUBOOK</span>
          <span className="font-mono text-[10px] font-semibold tracking-[.18em] text-[#8E6820]">PRÓXIMAMENTE</span>
          <span className="text-[14px] leading-[1.35] text-text/70">Al volver, tu viaje se convierte en un libro</span>
        </span>
        <span aria-hidden="true" className="flex-none text-[22px] text-[#8E6820]">›</span>
      </button>
      {abierta && (
        <Suspense fallback={null}>
          <VentanaDelLibro destino={destino} onCerrar={() => setAbierta(false)} />
        </Suspense>
      )}
    </div>
  )
}
