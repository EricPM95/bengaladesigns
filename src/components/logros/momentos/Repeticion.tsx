import { type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { EnRepeticion } from './base'

/**
 * (V93c §1) [VOLVER A VER] A PANTALLA COMPLETA, la misma pieza para todo lo que se vuelve a ver (una ficha, un secreto de «Tus logros en…», las 7 maravillas): la pantalla de lo ganado tal como salió,
 * a toda pantalla, que se cierra SOLO con la cruz de arriba a la derecha (sin [Seguir], sin [Saltar] y sin cerrarse al tocar: tocar una escena de emblema solo salta al final de la animación).
 */
export function Repeticion({ alCerrar, children }: { alCerrar: () => void; children: ReactNode }): ReactNode {
  // En el `body`: dentro de una ficha o de una lista que se mueve, una capa «fija» quedaba encerrada en la hoja (así salía como una hoja oscura desde abajo).
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Volver a ver" data-volver-a-ver-pantalla onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: 9080, background: '#0E1220' }}>
      <EnRepeticion.Provider value={true}>{children}</EnRepeticion.Provider>
      <CruzDeHoja oscura onCerrar={alCerrar} datos={{ 'data-cerrar-repeticion': '' }} estilo={{ position: 'fixed', zIndex: 9090, right: 8, top: 'calc(env(safe-area-inset-top,0px) + 10px)' }} />
    </div>,
    document.body,
  )
}
