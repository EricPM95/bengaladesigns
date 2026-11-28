import type { ReactNode } from 'react'
import { Icono } from '../../../ui/Icono'
import { plural } from '../../../../lib/viajesPerfil'
import { PiezaDeVitrina } from './PiezaDeVitrina'
import type { PiezaReciente } from './api'

/**
 * (V83, Design «Perfil Vuelta Mundo» PV1 y PV3) «MI VITRINA» DEL PERFIL, mucho más grande: las 3 medallas llenan su luz, cada una sobre su peana, sin franja vacía debajo.
 *  · Las medallas son las REALES de los logros elegidos (los que se llevan a la vitrina desde la ficha de cada logro; si no ha elegido ninguno, los últimos que ganó), con el mismo dibujo que en «Todos mis logros» y el nivel que toca.
 *    Sin nombre debajo y sin «+»: la vitrina se llena desde la ficha de cada logro.
 *  · Arriba a la derecha, «19 logros ›» (con 0 logros, «Mis logros ›»): abre «Todos mis logros».
 *  · Vacía (PV3): las 3 luces sin medalla y, debajo de las luces, «Elige los logros que quieres presumir». Sin otro botón.
 */
export const TAM_MEDALLA_DE_VITRINA = 104
const DORADO = '#F3D59A'

export function VitrinaDelPerfil({ logros, recientes, onAbrir }: { logros: number; recientes: PiezaReciente[]; onAbrir: () => void }): ReactNode {
  const huecos = Array.from({ length: 3 }, (_, i) => recientes[i] ?? null)
  const vacia = recientes.length === 0
  return (
    <section data-vitrina-del-perfil data-vitrina-vacia={vacia ? '1' : undefined} aria-label="Mi vitrina" style={{ position: 'relative', flex: 'none', borderRadius: 34, overflow: 'hidden', background: 'radial-gradient(120% 90% at 50% 0%,#2B3158 0%,#171B30 55%,#0E1120 100%)', boxShadow: '0 24px 36px -26px rgba(14,17,32,.9),inset 0 0 0 1px rgba(243,213,154,.25)', color: '#FFFDF8', padding: '16px 14px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 6px 0 6px' }}>
        <span style={{ flex: 1, font: "400 30px/1 'Instrument Serif',serif" }}>Mi vitrina</span>
        <button type="button" onClick={onAbrir} data-abrir-vitrina className="zona-toque" style={{ height: 36, padding: '0 10px 0 14px', borderRadius: 999, border: '1px solid rgba(243,213,154,.4)', background: 'rgba(243,213,154,.1)', display: 'flex', alignItems: 'center', gap: 4, font: "600 13px 'Geist'", color: DORADO, whiteSpace: 'nowrap', cursor: 'pointer', flex: 'none' }}>
          {logros > 0 ? plural(logros, 'logro', 'logros') : 'Mis logros'}
          <Icono nombre="adelante" size={15} grosor={2.4} />
        </button>
      </div>
      <div data-luces-de-vitrina style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', marginTop: 8 }}>
        {huecos.map((p, i) => (
          <div key={p ? p.clave : `hueco${i}`} data-hueco-de-vitrina={p ? 'pieza' : 'vacio'} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', height: vacia ? 164 : 152 }}>
            {/* La luz de arriba: el foco que cae sobre la medalla. */}
            <span aria-hidden="true" style={{ position: 'absolute', top: -4, width: 100, height: 130, background: 'linear-gradient(180deg,rgba(243,213,154,.34),rgba(243,213,154,0))', clipPath: 'polygon(34% 0,66% 0,100% 100%,0 100%)' }} />
            <span data-pieza-de-vitrina-caja style={{ position: 'relative', marginTop: 8, width: TAM_MEDALLA_DE_VITRINA, height: TAM_MEDALLA_DE_VITRINA, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.55))' }}>
              {p ? <PiezaDeVitrina pieza={p} tam={TAM_MEDALLA_DE_VITRINA} /> : null}
            </span>
            {/* La peana: donde se apoya cada medalla. */}
            <span aria-hidden="true" style={{ position: 'relative', marginTop: -2, width: 92, height: 14, borderRadius: '50%', background: 'radial-gradient(ellipse,rgba(243,213,154,.55),rgba(243,213,154,.08) 60%,transparent 72%)', borderBottom: '1px solid rgba(243,213,154,.5)' }} />
          </div>
        ))}
        {vacia && (
          <p data-elige-tus-logros style={{ position: 'absolute', left: 0, right: 0, bottom: 4, margin: 0, textAlign: 'center', font: "italic 400 17px/1.2 'Instrument Serif',serif", color: '#FFFDF8' }}>
            Elige los logros que quieres presumir
          </p>
        )}
      </div>
    </section>
  )
}
