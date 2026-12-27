import '../../../../../shared/textos/idiomas/es/perfil.exp.js'
import { t } from '../../../../../shared/textos/index.js'
import type { ReactNode } from 'react'
import { Chapa } from '../../dibujos'
import type { Ganados } from '../todos/api'

/**
 * (V102b §2, Design «Perfil de alguien nuevo») Con todo a cero, dentro de «Mis logros» y en lugar de las cuatro cifras: los tres primeros logros, en gris.
 * Nombre, texto y EXP salen de lo que manda el servidor (data/logros/viajero.json y exp.json), nunca escritos aquí. Sin consultas nuevas.
 */
const LOS_TRES = ['destinos', 'paises', 'viajes']

export function LogrosPorEmpezar({ g }: { g: Ganados }): ReactNode {
  const filas = g.viajero.flatMap((grupo) => grupo.filas)
  return (
    <span data-logros-por-empezar style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid rgba(28,34,48,.1)' }}>
      {LOS_TRES.map((id, i) => {
        const f = filas.find((x) => x.id === id)
        const primero = f?.niveles?.[0]
        if (!f || !primero) return null
        return (
          <span key={id} data-logro-por-empezar={id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 2px', borderTop: i === 0 ? undefined : '1px solid rgba(28,34,48,.08)' }}>
            <span aria-hidden="true" style={{ flex: 'none', width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Chapa logro={id} escalon={primero.n} tam={52} bloqueado />
            </span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ font: "400 19px/1.1 'Instrument Serif',serif", color: '#1C2230' }}>{primero.nombre}</span>
              {f.como && <span style={{ font: "500 13px/1.3 'Geist'", color: '#5F6470' }}>{f.como}</span>}
            </span>
            {primero.exp != null && <span style={{ flex: 'none', font: "600 11px 'Geist Mono',monospace", color: '#6E5018' }}>{t('perfil.exp.mas', { exp: primero.exp })}</span>}
          </span>
        )
      })}
    </span>
  )
}
