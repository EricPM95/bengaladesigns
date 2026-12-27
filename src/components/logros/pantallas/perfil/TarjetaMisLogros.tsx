import '../../../../../shared/textos/idiomas/es/perfil.tarjeta_mis_logros.js'
import { t } from '../../../../../shared/textos/index.js'
import { Fragment, type ReactNode } from 'react'
import { LogrosPorEmpezar } from './LogrosPorEmpezar'
import type { Ganados } from '../todos/api'
import { cifrasDeLogros, filasDeCifras, numerosDeColeccion } from '../todos/numeros'

/**
 * (V96c, Design «Perfil Vuelta Mundo» PV1 y PV3; V103a, «Mis logros 8 cifras») LA TARJETA «MIS LOGROS» del Perfil, entre «Mis viajes» y «Mi vitrina»: el título con su flecha redonda y, debajo de una raya,
 * de 5 a 8 cifras en dos filas, sin iconos; las que están a cero, apagadas. Las cifras salen de `numerosDeColeccion`, la MISMA cuenta que la cabecera de «Todos mis logros» (V82): nunca se cuenta aparte. Sin nivel ni EXP
 * (ya están en la tarjeta de arriba). Al tocarla abre «Todos mis logros». La colección oculta de los Dorados no cuenta hasta conseguirla (lo hace esa cuenta).
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"

export function TarjetaMisLogros({ g, onAbrir }: { g: Ganados; onAbrir: () => void }): ReactNode {
  const numeros = numerosDeColeccion(g)
  const { porFila, filas } = filasDeCifras(cifrasDeLogros(numeros))
  return (
    <button type="button" data-tarjeta-mis-logros aria-label={t('perfil.tarjeta_mis_logros.todos_mis_logros')} onClick={onAbrir} style={{ flex: 'none', position: 'relative', borderRadius: 30, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)', boxShadow: '0 14px 26px -20px rgba(28,34,48,.5)', padding: '16px 16px 14px', display: 'flex', flexDirection: 'column', gap: 12, cursor: 'pointer', textAlign: 'left', color: '#1C2230', width: '100%' }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ font: `400 28px/1 ${SERIF}`, color: '#1C2230' }}>{t('perfil.tarjeta_mis_logros.mis_logros')}</span>
        <span aria-hidden="true" style={{ width: 32, height: 32, borderRadius: '50%', background: '#F3E6C8', color: '#6E5018', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </span>
      </span>
      {/* (V102b §2) Sin ningún logro, los tres primeros en gris en lugar de una fila de ceros; en cuanto gana el primero, sea del tipo que sea, las cifras. */}
      {numeros.total === 0 ? (
        <LogrosPorEmpezar g={g} />
      ) : (
        <span data-cifras-mis-logros={filas.map((f) => f.length).join('+')} style={{ display: 'flex', flexDirection: 'column', gap: 12, borderTop: '1px solid rgba(28,34,48,.1)', paddingTop: 14 }}>
          {filas.map((fila, f) => (
            <Fragment key={f}>
              {f > 0 && <span aria-hidden="true" style={{ height: 1, margin: '0 18px', background: 'rgba(28,34,48,.08)' }} />}
              <span data-fila-de-cifras style={{ display: 'flex', justifyContent: 'center' }}>
                {fila.map((c, i) => (
                  <span key={c.etiqueta} data-cifra-mis-logros={c.etiqueta.toLowerCase()} data-cifra-a-cero={c.n === 0 ? '1' : undefined} style={{ flex: `0 0 ${100 / porFila}%`, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, borderLeft: i === 0 ? undefined : '1px solid rgba(28,34,48,.1)' }}>
                    <span style={{ font: `400 30px/1 ${SERIF}`, color: c.n === 0 ? 'rgba(28,34,48,.32)' : '#1C2230' }}>{c.n}</span>
                    <span style={{ font: `600 8.5px ${MONO}`, letterSpacing: '.03em', textTransform: 'uppercase', whiteSpace: 'nowrap', color: c.n === 0 ? 'rgba(95,100,112,.55)' : '#5F6470' }}>{c.etiqueta}</span>
                  </span>
                ))}
              </span>
            </Fragment>
          ))}
        </span>
      )}
    </button>
  )
}
