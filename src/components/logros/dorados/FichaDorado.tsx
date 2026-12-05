import type { ReactNode } from 'react'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import type { Ganados, ItemGanado } from '../pantallas/todos/api'
import { PastillaDeVitrina, PieDeFicha, useVitrinaDe } from '../pantallas/todos/FichaGrande'
import { fechaCorta } from '../pantallas/todos/formato'
import { EscudoDorado, SimboloDorado } from './Escudo'
import { FotoDorado } from './FotoDorado'
import '../pantallas/todos/todos.css'

/**
 * (V95a; Design «Todos mis logros nuevo», N8-N11) LA FICHA DE UN DORADO (y la de su colección oculta, cuando ya se tiene). A pantalla completa, la vitrina a la izquierda y la cruz a la derecha (V93c).
 *  · Un Dorado: el escudo grande, su línea, su foto real entera (V95c) y su historia, «Conseguido» (dónde y cuándo, y cuántos van de su conjunto) y [Compartir]. Sin «Dónde está», sin [Volver a ver] y sin título.
 *  · La colección: el símbolo del destino, los cinco escudos, cuándo se completó, [Compartir] y [Volver a ver].
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const VERDE = '#9DE0B0'

export const esFichaDorado = (it: ItemGanado | null | undefined): boolean => Boolean(it && (it.tipo === 'dorado' || it.dorados))

export function FichaDorado({ g, item, cerrar }: { g: Ganados; item: ItemGanado; cerrar: () => void }): ReactNode {
  const vitrina = useVitrinaDe(g, item)
  const coleccion = item.tipo !== 'dorado'
  const bloque = (g.dorados ?? []).find((b) => b.destino === item.destino) ?? null
  const eyebrow = (bloque?.nombre ?? 'Dorados').replace(/^Dorados\b/, 'Dorado')
  const caja = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 18, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(157,224,176,.4)', textAlign: 'left' } as const
  return (
    <div role="dialog" aria-modal="true" aria-label={item.nombre} data-ficha={item.clave} data-ficha-dorado={coleccion ? 'coleccion' : 'dorado'} style={{ position: 'fixed', inset: 0, zIndex: 41, paddingTop: 'env(safe-area-inset-top,0px)', background: 'radial-gradient(120% 60% at 50% 0%,#2B3158 0%,#171B30 55%,#0E1120 100%)', color: '#FFFDF8', display: 'flex', flexDirection: 'column', animation: 'vtFade .25s ease both', overflow: 'hidden' }}>
      <div style={{ flex: 'none', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '4px 12px 0 14px', position: 'relative', zIndex: 2 }}>
        {item.balda ? <PastillaDeVitrina vitrina={vitrina} /> : <span />}
        <CruzDeHoja onCerrar={cerrar} enLinea oscura estilo={{ marginRight: 0, marginTop: 0 }} />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <span aria-hidden style={{ position: 'absolute', left: '50%', top: -20, width: 400, height: 480, marginLeft: -200, background: 'conic-gradient(from 160deg at 50% 0%,transparent 0 16deg,rgba(243,213,154,.26) 30deg,transparent 46deg,transparent 58deg,rgba(243,213,154,.16) 74deg,transparent 90deg,transparent 360deg)', filter: 'blur(7px)', pointerEvents: 'none' }} />
        <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 20px 14px', textAlign: 'center' }}>
          <span data-dibujo-de-ficha-dorado style={{ display: 'flex', filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.55)) drop-shadow(0 0 22px rgba(243,200,90,.4))' }}>
            {coleccion ? <SimboloDorado simbolo={item.simbolo ?? 'laurel'} tam={220} /> : <EscudoDorado dibujo={item.dibujo} tam={186} />}
          </span>
          <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.22em', textTransform: 'uppercase', color: coleccion ? VERDE : '#F3D59A', marginTop: 6 }}>{coleccion ? `Colección completa · ${bloque?.total ?? 5} de ${bloque?.total ?? 5}` : eyebrow}</span>
          <span style={{ font: `400 36px/1.05 ${SERIF}`, textWrap: 'balance' as never }}>{item.nombre}</span>
          {item.linea && <span style={{ font: `italic 400 18px/1.3 ${SERIF}`, color: 'rgba(255,253,248,.82)', textWrap: 'balance' as never }}>{item.linea}</span>}
        </div>
        <div style={{ position: 'relative', flex: 'none', display: 'flex', flexDirection: 'column', gap: 11, padding: '16px 18px calc(env(safe-area-inset-bottom,0px) + 22px)', borderRadius: '32px 32px 0 0', background: 'linear-gradient(180deg,rgba(255,253,248,.1),rgba(255,253,248,.04))', borderTop: '1px solid rgba(243,213,154,.4)' }}>
          {!coleccion && item.foto_dorado && <FotoDorado foto={item.foto_dorado} nombre={item.nombre} alto={250} oscura />}
          {!coleccion && item.texto && <span data-dorado-ficha-texto style={{ font: "500 12.5px/1.45 'Geist'", color: 'rgba(255,253,248,.82)', textWrap: 'pretty' as never }}>{item.texto}</span>}
          {coleccion && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
              {(bloque?.lista ?? []).map((x) => (
                <EscudoDorado key={x.id} dibujo={x.dibujo} tam={44} />
              ))}
            </div>
          )}
          <div style={caja}>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ font: `600 9.5px ${MONO}`, letterSpacing: '.16em', color: VERDE }}>{coleccion ? 'CONSEGUIDA' : 'CONSEGUIDO'}</span>
              <span style={{ font: `400 22px/1.1 ${SERIF}` }}>{coleccion ? fechaCorta(item.fecha) : item.lugar}</span>
              <span data-dorado-ficha-cuenta style={{ font: "500 12.5px 'Geist'", color: 'rgba(255,253,248,.65)' }}>{coleccion ? 'Los cinco Dorados, encontrados' : `${fechaCorta(item.fecha)} · ${bloque?.nombre ?? 'Dorados'}, ${bloque?.encontrados ?? 1} de ${bloque?.total ?? 5}`}</span>
            </span>
            {coleccion ? (
              <span aria-hidden style={{ flex: 'none', color: VERDE, font: "700 22px 'Geist'" }}>✓</span>
            ) : (
              <span style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                {(bloque?.lista ?? []).map((x) => (
                  <span key={x.id} style={{ display: 'block', opacity: x.hallado ? 1 : 0.6 }}><EscudoDorado dibujo={x.dibujo} tam={20} /></span>
                ))}
              </span>
            )}
          </div>
          <PieDeFicha oscuro momento={item.momento} sinRepetir={!coleccion} />
        </div>
      </div>
    </div>
  )
}
