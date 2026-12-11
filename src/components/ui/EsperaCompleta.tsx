import type { ReactNode } from 'react'
import { FONDO_DE_CARGA, PantallaDeCarga, useEsperaLarga } from './PantallaDeCarga'
import { CruzDeHoja } from './CruzDeHoja'
import { BOTON_CLARO } from './botonesOro'

/**
 * (V102b §1 y §4) Mientras una pantalla carga, SOLO la pantalla de carga, a pantalla completa: ni título, ni cabecera, ni trozos de la pantalla de debajo.
 *  · El fondo liso tapa desde el primer fotograma; el logo sale solo si la espera pasa de ~0,5 s (V97d).
 *  · A los 4 s aparece la cruz (si hay `onCerrar`), para no dejar a nadie atrapado.
 *  · `onReintentar`: cuando los reintentos solos se han acabado, el mensaje y [Reintentar].
 * Va DENTRO de su pantalla (sin portal): una pantalla escondida de la pila esconde también su espera.
 */
export function EsperaCompleta({ tono = 'crema', onCerrar, onReintentar, mensaje = 'No se ha podido cargar.' }: { tono?: 'crema' | 'marino'; onCerrar?: () => void; onReintentar?: () => void; mensaje?: string }): ReactNode {
  const larga = useEsperaLarga(true)
  const muyLarga = useEsperaLarga(true, 4000)
  return (
    <div data-espera-completa={onReintentar ? 'fallo' : 'cargando'} style={{ position: 'fixed', inset: 0, zIndex: 81, background: FONDO_DE_CARGA[tono] }}>
      {onReintentar ? (
        <div role="alert" style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, padding: '0 28px', textAlign: 'center' }}>
          <p style={{ margin: 0, font: "italic 400 20px/1.3 'Instrument Serif',serif", color: tono === 'marino' ? '#FFFDF8' : '#1C2230' }}>{mensaje}</p>
          <button type="button" data-reintentar onClick={onReintentar} style={{ ...BOTON_CLARO, height: 48, padding: '0 26px', borderRadius: 16, font: "600 15px 'Geist'", cursor: 'pointer' }}>
            Reintentar
          </button>
        </div>
      ) : (
        larga && <PantallaDeCarga tono={tono} />
      )}
      {onCerrar && (muyLarga || onReintentar) && (
        <span data-cerrar-espera style={{ position: 'absolute', right: 0, top: 'env(safe-area-inset-top)', zIndex: 6, display: 'block', width: 60, height: 60 }}>
          <CruzDeHoja onCerrar={onCerrar} oscura={tono === 'marino'} />
        </span>
      )}
    </div>
  )
}
