import type { ReactNode } from 'react'
import { LogrosPorEmpezar } from './LogrosPorEmpezar'
import type { Ganados } from '../todos/api'
import { cifrasDeMisLogros, numerosDeColeccion } from '../todos/numeros'

/**
 * (V96c, Design «Perfil Vuelta Mundo» PV1 y PV3) LA TARJETA «MIS LOGROS» del Perfil, entre «Mis viajes» y «Mi vitrina»: el título con su flecha redonda y, debajo de una raya, las cuatro cifras
 * (medallas · colecciones · emblemas · exclusivos). Las cifras salen de `numerosDeColeccion`, la MISMA cuenta que la cabecera de «Todos mis logros» (V82): nunca se cuenta aparte. Sin nivel ni EXP
 * (ya están en la tarjeta de arriba). Al tocarla abre «Todos mis logros». La colección oculta de los Dorados no cuenta hasta conseguirla (lo hace esa cuenta).
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"

export function TarjetaMisLogros({ g, onAbrir }: { g: Ganados; onAbrir: () => void }): ReactNode {
  const cifras = cifrasDeMisLogros(numerosDeColeccion(g))
  return (
    <button type="button" data-tarjeta-mis-logros aria-label="Todos mis logros" onClick={onAbrir} style={{ flex: 'none', position: 'relative', borderRadius: 30, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)', boxShadow: '0 14px 26px -20px rgba(28,34,48,.5)', padding: '16px 16px 14px', display: 'flex', flexDirection: 'column', gap: 12, cursor: 'pointer', textAlign: 'left', color: '#1C2230', width: '100%' }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ font: `400 28px/1 ${SERIF}`, color: '#1C2230' }}>Mis logros</span>
        <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: '50%', background: '#F3E6C8', color: '#6E5018', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </span>
      {/* (V102b §2) Con todo a cero, los tres primeros logros en gris en lugar de cuatro ceros; en cuanto gana el primero, las cifras. */}
      {g.total === 0 ? (
        <LogrosPorEmpezar g={g} />
      ) : (
      <span style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', borderTop: '1px solid rgba(28,34,48,.1)', paddingTop: 12 }}>
        {cifras.map((c, i) => (
          <span key={c.etiqueta} data-cifra-mis-logros={c.etiqueta} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, borderLeft: i === 0 ? undefined : '1px solid rgba(28,34,48,.1)' }}>
            <span style={{ font: `400 30px/1 ${SERIF}`, color: '#1C2230' }}>{c.n}</span>
            <span style={{ font: `600 9.5px ${MONO}`, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(28,34,48,.58)' }}>{c.etiqueta}</span>
          </span>
        ))}
      </span>
      )}
    </button>
  )
}
