import { BOTON_CLARO } from '../../ui/botonesOro'
import { ICONO_MAPA } from './iconos'

/** (V95b §1; Design «Mapa de logros v2», las dos entradas) El botón claro que abre el mapa de logros, debajo de la tarjeta de la medalla. */
export function BotonDelMapa({ texto, onClick, entrada }: { texto: string; onClick: () => void; entrada: 'hoja' | 'destino' }) {
  return (
    <button type="button" data-abrir-mapa-de-logros={entrada} onClick={onClick} style={{ ...BOTON_CLARO, flex: 'none', width: '100%', minHeight: 48, borderRadius: 15, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0 14px', cursor: 'pointer', font: "700 14px 'Geist',system-ui,sans-serif" }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={ICONO_MAPA} />
      </svg>
      {texto}
    </button>
  )
}
