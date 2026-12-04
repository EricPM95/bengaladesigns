import { ICONOS } from '../../../../lib/iconos'
import { CruzDeAviso } from './AvisosHoy'

/**
 * (V94b §2; guía §3.7) «Ya estás en el Panteón. ¿Te cuento su historia mientras lo ves?»: una pastilla con su play y su cruz ENCIMA de la foto de la parada, en su parte de abajo (no empuja nada).
 * Tocarla es pulsar el botón de las ondas (el mismo reproductor). En cuanto la historia empieza, por donde sea, desaparece sin ruido ni animación.
 */
export function MensajeDeHistoria({ frase, onEscuchar, onCerrar }: { frase: string; onEscuchar: () => void; onCerrar: () => void }) {
  return (
    <div data-hoy-historia className="flex items-center gap-1 rounded-[22px] pl-2 pr-1" style={{ background: 'rgba(251,243,226,.97)', border: '1px solid #C9A24E', boxShadow: '0 10px 18px -12px rgba(0,0,0,.7)', color: '#1C2230' }}>
      <button type="button" onClick={onEscuchar} data-hoy-historia-escuchar className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 py-1.5 text-left">
        <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full" style={{ background: '#F3D88F', border: '1px solid #B58A2E', color: '#4A3510' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d={ICONOS.seguir} />
          </svg>
        </span>
        <span data-hoy-historia-frase className="min-w-0 flex-1 text-[12.5px] font-bold leading-[1.25]">{frase}</span>
      </button>
      <span data-hoy-historia-x className="flex flex-none">
        <CruzDeAviso onClick={onCerrar} />
      </span>
    </div>
  )
}
