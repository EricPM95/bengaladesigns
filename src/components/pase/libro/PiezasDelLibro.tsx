import { type CSSProperties, type ReactNode } from 'react'
import { BOTON_ORO, DORADO } from '../../ui/botonesOro'
import { ICONOS_QUE_INCLUYE, TARJETA_DE_LA_PORTADA, type PaginaDelLibro } from './paginasDelLibro'
import { delViaje, monumentoDe, type ContextoDelLibro } from './ejemplosDelDestino'

/**
 * V111i. LAS PIEZAS DEL LIBRO DEL PASE (Design «Pase como libro», aprobado el 21-dic): los puntos de página, la portada, cada página, y la barra de abajo (flechas ‹ › y [Conseguir el pase]).
 * La forma es la de Design (mármol, dorado y azul noche); los dibujos y los textos salen de `paginasDelLibro.ts` (generado) con el destino, las fechas y los ejemplos del viaje (`ejemplosDelDestino.ts`).
 * Las pantallas del pase (`ListaDelPase.tsx`) las juntan y llevan el pago de siempre.
 */
export const ANCHO_DE_DISENO = 343
export const TOTAL_DE_PAGINAS = 12

const CIRCULO_CLARO: CSSProperties = { background: 'radial-gradient(circle at 35% 25%,#FFFFFF,#F7EFDF 65%,#EFE2C6)', boxShadow: 'inset 0 0 0 1px rgba(181,138,46,.2),0 5px 12px -7px rgba(110,80,24,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', borderRadius: '50%' }
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"

/** Los dibujos de Design son html con svg en línea: en la app el reset de Tailwind pone `svg { display: block }` y parte las frases («Sales a las 14:30 ✈ 17:10»), así que dentro de los dibujos el svg vuelve a ser en línea, como en Design. */
const Html = ({ html, estilo }: { html: string; estilo?: CSSProperties }) => <div className="libro-dibujo" style={estilo} dangerouslySetInnerHTML={{ __html: html }} />

/** Los 12 puntos de arriba: el de esta página, dorado y largo. */
export function PuntosDePagina({ actual }: { actual: number }) {
  return (
    <span data-libro-puntos={actual} aria-hidden="true" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
      {Array.from({ length: TOTAL_DE_PAGINAS }, (_, i) => (
        <span key={i} data-libro-punto={i === actual ? 'actual' : ''} style={{ width: i === actual ? 18 : 6, height: 6, borderRadius: 3, background: i === actual ? DORADO : '#DCD3C2', transition: 'width .2s' }} />
      ))}
    </span>
  )
}

/** El círculo claro con su icono (el de las filas de cada página). */
function IconoClaro({ svg, lado }: { svg: string; lado: number }) {
  return <span aria-hidden="true" style={{ ...CIRCULO_CLARO, width: lado, height: lado }} dangerouslySetInnerHTML={{ __html: svg }} />
}

/** Una página 1 a 11: su dibujo, su título y sus frases (o su nota). */
export function PaginaDelLibro({ pagina }: { pagina: PaginaDelLibro }) {
  return (
    <>
      <Html html={pagina.dibujo} />
      <span style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {pagina.kicker && <span style={{ font: `700 10px ${MONO}`, letterSpacing: '.18em', color: '#8E6820' }}>{pagina.kicker}</span>}
        <span data-libro-titulo="1" style={{ font: `400 29px/1.02 ${SERIF}`, color: '#2A2418' }}>
          {pagina.titulo}
        </span>
      </span>
      {pagina.puntos.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {pagina.puntos.map((p) => (
            <div key={p.titulo} data-libro-punto-de-texto={p.titulo} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <IconoClaro svg={p.icono} lado={32} />
              <span style={{ display: 'flex', flexDirection: 'column', gap: 1, paddingTop: 2 }}>
                <span style={{ font: "700 13.5px 'Geist',system-ui,sans-serif", color: '#2A2418' }}>{p.titulo}</span>
                <span style={{ font: "500 12px/1.3 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{p.linea}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      {pagina.nota && <span style={{ font: "500 13px/1.4 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{pagina.nota}</span>}
    </>
  )
}

export interface PrecioDeLaPortada {
  id: 'uno' | 'duo' | 'grupo'
  etiqueta: string
  precio: string
  sub: string
}

/** La portada: la tarjeta azul noche, el día de prueba (si lo hay), los tres precios (si no hay pase) y «Lo que incluye» (cada icono lleva a su página). */
export function Portada({ ctx, pase, diaDePrueba, precios, elegido, onElegir, activo, irA }: { ctx: ContextoDelLibro; pase: string; diaDePrueba: string | null; precios: PrecioDeLaPortada[]; elegido: PrecioDeLaPortada['id']; onElegir: (id: PrecioDeLaPortada['id']) => void; activo: ReactNode | null; irA: (pagina: number) => void }) {
  const tarjeta = delViaje(TARJETA_DE_LA_PORTADA.replace('{{MONUMENTO}}', monumentoDe(ctx.destino)), ctx)
  return (
    <>
      <Html html={tarjeta} />
      {diaDePrueba && (
        <div data-libro-dia-de-prueba="1" style={{ borderRadius: 20, padding: '12px 14px', background: 'linear-gradient(160deg,#FBF1DA,#F1DDA9)', boxShadow: '0 12px 22px -16px rgba(110,80,24,.6)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span aria-hidden="true" style={{ ...CIRCULO_CLARO, width: 40, height: 40, background: 'radial-gradient(circle at 35% 25%,#FFFFFF,#F7EFDF 65%,#EFE2C6)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A98236" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ font: "700 14px 'Geist',system-ui,sans-serif", color: '#3E2A0C' }}>Tienes un día de prueba</span>
            <span style={{ font: "500 12px 'Geist',system-ui,sans-serif", color: '#5E4512' }}>{diaDePrueba}</span>
          </span>
        </div>
      )}
      {activo ??
        (precios.length > 0 && (
          <div data-libro-precios="1" role="radiogroup" aria-label={`Elige tu ${pase}`} style={{ display: 'flex', gap: 8 }}>
            {precios.map((p) => {
              const marcado = p.id === elegido
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={marcado}
                  data-libro-precio={p.id}
                  data-elegido={marcado ? '1' : '0'}
                  onClick={() => onElegir(p.id)}
                  style={{ flex: 1, border: 'none', cursor: 'pointer', borderRadius: 18, padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, textAlign: 'center', background: marcado ? 'radial-gradient(circle at 30% 0%,#3A4258,#1C2230 60%)' : '#FFFEFB', boxShadow: marcado ? '0 12px 20px -12px rgba(10,13,26,.8)' : '0 8px 16px -12px rgba(70,50,15,.5)' }}
                >
                  <span style={{ font: `700 10px ${MONO}`, letterSpacing: '.14em', color: marcado ? '#E9C77A' : '#8E6820' }}>{p.etiqueta}</span>
                  <span style={{ font: `400 25px/1 ${SERIF}`, color: marcado ? '#FFFDF8' : '#2A2418' }}>{p.precio}</span>
                  <span style={{ font: "500 10px/1.2 'Geist',system-ui,sans-serif", color: marcado ? '#C9CCD8' : '#8A8170', minHeight: 12 }}>{p.sub}</span>
                </button>
              )
            })}
          </div>
        ))}
      <div data-libro-incluye="1" style={{ background: '#FFFEFB', borderRadius: 26, boxShadow: '0 18px 34px -20px rgba(70,50,15,.4),0 2px 6px -3px rgba(70,50,15,.12)', padding: '12px 12px 10px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ font: `700 10px ${MONO}`, letterSpacing: '.16em', color: '#8E6820' }}>LO QUE INCLUYE</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, font: "600 12px 'Geist',system-ui,sans-serif", color: '#8E6820' }}>
            Desliza
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#A98236" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
              <path d="m9 6 6 6-6 6" />
            </svg>
          </span>
        </span>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '8px 4px' }}>
          {ICONOS_QUE_INCLUYE.map((x, i) => (
            <button key={x.texto} type="button" data-libro-incluye-icono={x.texto} onClick={() => irA(PAGINA_DE_CADA_ICONO[i] ?? 1)} style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <IconoClaro svg={x.icono} lado={34} />
              <span style={{ font: "600 10.5px 'Geist',system-ui,sans-serif", color: '#4A4236' }}>{x.texto}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

/** Dónde lleva cada icono de «Lo que incluye»: Tu ruta · HOY · Avisos (la lluvia) · Cerca · Reservas · Historias · Colección · Recuerdos. */
export const PAGINA_DE_CADA_ICONO = [1, 3, 4, 6, 7, 8, 9, 10]

const FLECHA: CSSProperties = { width: 34, height: 34, flex: 'none', borderRadius: '50%', border: 'none', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }

/** La barra de abajo, siempre a la vista: ‹ «Pase Roma · Desliza para ver más · n/12» › y el botón dorado. */
export function BarraDeAbajo({ pagina, nombre, boton, alAnterior, alSiguiente, alConseguir }: { pagina: number; nombre: string | null; boton: string | null; alAnterior: () => void; alSiguiente: () => void; alConseguir: () => void }) {
  const ultima = pagina === TOTAL_DE_PAGINAS - 1
  return (
    <>
      <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20, height: boton ? 150 : 100, background: 'linear-gradient(180deg,rgba(248,243,234,0),rgba(248,243,234,.96) 26%)', pointerEvents: 'none' }} />
      <div data-libro-barra="1" style={{ position: 'absolute', left: 12, right: 12, bottom: 'max(16px, env(safe-area-inset-bottom))', zIndex: 21, borderRadius: 24, background: '#FFFEFB', boxShadow: '0 0 0 1px rgba(28,34,48,.06),0 16px 34px -10px rgba(28,34,48,.35)', padding: '10px 10px 10px 12px', display: 'flex', flexDirection: 'column', gap: 9 }}>
        <style>{'@keyframes pnNudge{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}@media (prefers-reduced-motion: reduce){[data-libro-siguiente]{animation:none!important}}'}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {pagina > 0 ? (
            <button type="button" aria-label="Página anterior" data-libro-anterior="1" onClick={alAnterior} style={{ ...FLECHA, background: 'radial-gradient(circle at 35% 30%,#fff,#EFEAE0 70%,#DCD3C2)', boxShadow: '0 6px 14px -8px rgba(60,40,10,.5),inset 0 1px 0 #fff' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A98236" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
          ) : (
            <span aria-hidden="true" style={{ width: 34, flex: 'none' }} />
          )}
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            {nombre && <span style={{ font: `400 18px/1 ${SERIF}`, color: '#2A2418' }}>{nombre}</span>}
            <span data-libro-contador="1" style={{ font: "600 10.5px 'Geist',system-ui,sans-serif", color: '#8E6820' }}>
              {ultima ? 'Eso es todo' : 'Desliza para ver más'} · {pagina + 1}/{TOTAL_DE_PAGINAS}
            </span>
          </span>
          {!ultima ? (
            <button type="button" aria-label="Página siguiente" data-libro-siguiente="1" onClick={alSiguiente} style={{ ...FLECHA, background: 'radial-gradient(circle at 35% 25%,#3A4258,#1C2230 60%)', boxShadow: '0 8px 14px -8px rgba(10,13,26,.7)', animation: 'pnNudge 1.6s ease-in-out infinite' }}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E9C77A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          ) : (
            <span aria-hidden="true" style={{ width: 34, flex: 'none' }} />
          )}
        </div>
        {boton && (
          <button type="button" data-elegir-pase="1" onClick={alConseguir} style={{ ...BOTON_ORO, border: 'none', height: 50, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', font: "700 15.5px 'Geist',system-ui,sans-serif", cursor: 'pointer' }}>
            {boton}
          </button>
        )}
      </div>
    </>
  )
}
