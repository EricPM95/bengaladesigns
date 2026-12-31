import { articuloDeLosDatos, elSitio, lugarCon } from '../../../lib/articulos'
import { useRouteStore } from '../../../store/useRouteStore'
import { usePorFueraPrimeraVez } from '../../../store/usePorFueraPrimeraVez'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaOpciones } from '../../ui/HojaOpciones'
import { ImagenConFundido } from '../../ui/ImagenConFundido'

const PRONOMBRE: Record<string, string> = { la: 'la', los: 'los', las: 'las' }

/** (V131e §1, Design «Ver por fuera, la primera vez») Sin ✕ ni tirador: [Cancelar] y [Verlo por fuera]. */
export function HojaPorFueraPrimeraVez() {
  const pendiente = usePorFueraPrimeraVez((s) => s.pendiente)
  const foto = useRouteStore((s) => (pendiente ? s.route?.days.flatMap((d) => d.stops).find((p) => p.name === pendiente.sitio && p.photoUrl)?.photoUrl ?? null : null))
  if (!pendiente) return null
  const { sitio } = pendiente
  const { cancelar, confirmar } = usePorFueraPrimeraVez.getState()
  const lo = PRONOMBRE[articuloDeLosDatos(sitio) ?? ''] ?? 'lo'
  return (
    <HojaOpciones hayQueElegir titulo={`Ver ${elSitio(sitio)} por fuera`} onCerrar={cancelar} datos="por-fuera-primera-vez">
      <p data-por-fuera-frase className="-mt-1 text-[14px] leading-[1.4]" style={{ color: 'rgba(28,34,48,.55)' }}>
        {`Irás ${lugarCon('a', sitio)} igualmente, pero ${lo} verás solo por fuera. Por eso no necesitas entrada.`}
      </p>
      <div data-por-fuera-volver className="flex flex-col gap-2 rounded-[14px] px-3 py-2.5" style={{ background: 'rgba(181,138,46,.1)', border: '1px solid rgba(181,138,46,.25)' }}>
        <span className="text-[12px] font-bold text-[#6F6A60]">{`Para volver a ver${lo} por dentro:`}</span>
        <span className="flex items-center gap-2 text-[#B58A2E]">
          <span aria-label="Entrada" role="img" className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full" style={{ background: '#FBE7EE', color: '#A8325A', border: '1px solid rgba(168,50,90,.3)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 7v10" />
            </svg>
          </span>
          <span aria-hidden="true">›</span>
          <span className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full bg-white font-bold text-[#1C2230]" style={{ boxShadow: 'var(--tarjeta-sombra)' }}>•••</span>
          <span aria-hidden="true">›</span>
          <span className="rounded-full bg-white px-3 py-1 text-[12.5px] font-bold text-[#6E4E14]" style={{ border: '1px solid rgba(181,138,46,.45)' }}>Quiero entrar</span>
        </span>
      </div>
      {foto && (
        <span data-por-fuera-foto className="relative block h-[150px] w-full shrink-0 overflow-hidden rounded-[20px]" style={{ boxShadow: '0 14px 24px -18px rgba(28,34,48,.6)' }}>
          <ImagenConFundido src={foto} fondo="transparent" loading="lazy" />
        </span>
      )}
      <div className="mt-1 grid grid-cols-2 gap-2.5">
        <button type="button" data-por-fuera-cancelar onClick={cancelar} className="zona-toque flex h-[52px] items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_CLARO}>
          Cancelar
        </button>
        <button type="button" data-por-fuera-si onClick={confirmar} className="zona-toque flex h-[52px] items-center justify-center rounded-[15px] text-[14px] font-bold" style={BOTON_ORO}>
          {`Ver${lo} por fuera`}
        </button>
      </div>
    </HojaOpciones>
  )
}
