import type { CSSProperties, ReactNode } from 'react'
import type { BloqueDeDorados } from '../pantallas/todos/api'
import { TAM_DE_ESCUDO_EN_LISTA } from '../dibujos/cuerpos'
import { EscudoDorado } from './Escudo'

/**
 * (V95a §6; Design «Dorados de Roma», DR10) EL BLOQUE DORADO DE UN DESTINO: «Dorados de Roma · 1 de 5 encontrados», debajo del de los emblemas ocultos y de su mismo tamaño. Los encontrados, con su escudo (se tocan y
 * abren su ficha); los demás, apagados con «?» y sin nombre. Se ve siempre: lo secreto es la colección, que solo se nombra aquí cuando ya está completa.
 * `fila`: la fila que se desliza («Tus logros en…», «Todos mis logros»); `rejilla`: tres por línea (la página del destino, como sus emblemas).
 */
const ESTILOS = '@keyframes doradoBarrido{0%,55%{transform:translateX(-120px) skewX(-20deg)}100%{transform:translateX(520px) skewX(-20deg)}}@media (prefers-reduced-motion: reduce){[data-bloque-dorados] [data-barrido]{display:none}}'

export function BloqueDorados({ bloque, forma = 'fila', abrir, estilo }: { bloque: BloqueDeDorados; forma?: 'fila' | 'rejilla'; abrir: (clave: string) => void; estilo?: CSSProperties }): ReactNode {
  const rejilla = forma === 'rejilla'
  const lado = rejilla ? 96 : 132
  const faltan = bloque.total - bloque.encontrados
  return (
    <div data-bloque-dorados={bloque.destino} data-completa={bloque.completa ? '1' : '0'} style={{ position: 'relative', flex: 'none', overflow: 'hidden', borderRadius: rejilla ? 24 : 20, background: 'radial-gradient(120% 160% at 10% 0%,#FFF1BE 0%,#F2CB6C 45%,#C98F2E 100%)', border: '1px solid rgba(255,244,200,.8)', boxShadow: '0 14px 24px -14px rgba(160,100,10,.8),inset 0 1px 0 rgba(255,255,255,.8)', color: '#2A1A06', padding: rejilla ? 14 : '14px 0 14px 14px', display: 'flex', flexDirection: 'column', gap: 10, ...estilo }}>
      <style>{ESTILOS}</style>
      <span data-barrido aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 70, background: 'linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.55),rgba(255,255,255,0))', animation: 'doradoBarrido 4.4s ease-in-out infinite', pointerEvents: 'none' }} />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, paddingRight: rejilla ? 0 : 14, textAlign: 'center' }}>
        <span data-dorados-titulo style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase', color: '#6A4710' }}>{bloque.nombre}</span>
        <span data-dorados-cuenta style={{ font: "400 24px/1.1 'Instrument Serif',serif" }}>{`${bloque.encontrados} de ${bloque.total} ${bloque.encontrados === 1 ? 'encontrado' : 'encontrados'}`}</span>
      </div>
      <div role="list" style={rejilla ? { position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, justifyItems: 'center' } : { position: 'relative', display: 'flex', gap: 10, overflowX: 'auto', overflowY: 'hidden', padding: '2px 14px 4px 0', scrollbarWidth: 'none', touchAction: 'pan-x', overscrollBehavior: 'contain' }}>
        {bloque.lista.map((x) => (
          <span key={x.id} role="listitem" data-dorado-hueco={x.hallado ? x.id : 'oculto'} style={{ flex: 'none', width: lado, height: lado, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {x.hallado && x.clave ? (
              <button type="button" aria-label={x.nombre ?? 'Un Dorado'} onClick={() => abrir(x.clave!)} style={{ width: '100%', height: '100%', border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 8px 10px rgba(90,56,0,.45))' }}>
                <EscudoDorado dibujo={x.dibujo} tam={rejilla ? TAM_DE_ESCUDO_EN_LISTA : Math.round(lado * 0.78)} />
              </button>
            ) : (
              <span aria-label="Un Dorado por encontrar" style={{ display: 'flex' }}><EscudoDorado tam={rejilla ? TAM_DE_ESCUDO_EN_LISTA : Math.round(lado * 0.78)} /></span>
            )}
          </span>
        ))}
      </div>
      {bloque.completa && bloque.clave_coleccion && (
        <button type="button" data-dorados-coleccion onClick={() => abrir(bloque.clave_coleccion!)} style={{ position: 'relative', alignSelf: 'center', minHeight: 40, marginRight: rejilla ? 0 : 14, padding: '0 16px', borderRadius: 999, border: 'none', background: 'linear-gradient(135deg,#4A3510,#2A1A06)', color: '#F8E4A0', font: "700 12.5px 'Geist'", cursor: 'pointer' }}>
          La colección completa ›
        </button>
      )}
      <span data-dorados-linea style={{ position: 'relative', paddingRight: rejilla ? 0 : 14, textAlign: 'center', font: "italic 400 15px/1.3 'Instrument Serif',serif", color: 'rgba(42,26,6,.8)' }}>{faltan > 0 ? `${bloque.subtitulo} · aún ${faltan === 1 ? 'queda 1' : `quedan ${faltan}`}` : bloque.subtitulo}</span>
    </div>
  )
}
