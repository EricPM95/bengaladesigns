import '../../../../../shared/textos/idiomas/es/perfil.tarjetas_del_perfil.js'
import { t as tx } from '../../../../../shared/textos/index.js'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { usePaisesYTierra } from '../mundo/paises'
import { trazadoDe, type Vista } from '../mundo/proyeccion'
import { giroDe, trazadoDeArco, trazadoVisibleLargo } from '../vuelta/geometria'
import { tramosYMarcas } from '../vuelta/tramos'
import { reducirMovimiento } from '../mundo/paises'
import { textoKm, type LaVuelta } from '../../../../lib/vueltaAlMundo'

/**
 * (V83, Design «Perfil Vuelta Mundo» PV1) LAS DOS TARJETAS DEL MISMO TAMAÑO que van al final del Perfil, debajo del pasaporte: «¿A dónde te apetece ir?» (tres postales en abanico) y «La vuelta al mundo»
 * (la bola pequeña con los arcos de tus viajes, un anillo que se llena según los km y los km debajo). Tocar una abre su pantalla en grande. Sin texto debajo de las postales.
 */
const ORO_TARJETA = '#B58A2E'
const CAJA: React.CSSProperties = { position: 'relative', flex: 1, minWidth: 0, height: 236, borderRadius: 26, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.4)', boxShadow: '0 14px 24px -20px rgba(28,34,48,.5)', padding: '14px 10px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', textAlign: 'left', color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif" }
const TITULO: React.CSSProperties = { alignSelf: 'flex-start', font: "400 19px/1.1 'Instrument Serif',serif", padding: '0 28px 0 4px', textWrap: 'balance' }

function Ampliar(): ReactNode {
  return (
    <span aria-hidden="true" style={{ position: 'absolute', right: 8, top: 8, width: 30, height: 30, borderRadius: '50%', background: '#FFFDF8', border: `1.5px solid ${ORO_TARJETA}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" />
      </svg>
    </span>
  )
}

/** Las postales, siempre las mismas tres: Japón, Nueva York y Capadocia (nuestras fotos, las de la entrada). */
const POSTALES = [
  { foto: '/fotos/entrada/japon.webp', izq: 10, top: 22, giro: -14, z: 1, nombre: tx('perfil.tarjetas_del_perfil.japon') },
  { foto: '/fotos/entrada/capadocia.webp', izq: 50, top: 22, giro: 12, z: 2, nombre: tx('perfil.tarjetas_del_perfil.capadocia') },
  { foto: '/fotos/entrada/nueva_york.webp', izq: 30, top: 14, giro: -2, z: 3, nombre: tx('perfil.tarjetas_del_perfil.nueva_york') },
]

export function TarjetaDondeIr({ onAbrir }: { onAbrir: () => void }): ReactNode {
  return (
    <button type="button" data-tarjeta-donde-ir onClick={onAbrir} aria-label={tx('perfil.tarjetas_del_perfil.a_donde_te_apetece_ir')} style={{ ...CAJA, gap: 8 }}>
      <Ampliar />
      <span style={TITULO}>
        {tx('perfil.tarjetas_del_perfil.a_donde_te')}{' '}<em style={{ color: '#8A6A2C' }}>{tx('perfil.tarjetas_del_perfil.apetece_ir')}</em>
      </span>
      <span aria-hidden="true" style={{ position: 'relative', width: 132, height: 132, display: 'block' }}>
        {POSTALES.map((p) => (
          <span key={p.foto} data-postal={p.nombre} style={{ position: 'absolute', left: p.izq, top: p.top, width: 70, height: 88, borderRadius: 8, background: '#fff', padding: '4px 4px 12px', boxShadow: '0 8px 14px -6px rgba(28,34,48,.5)', transform: `rotate(${p.giro}deg)`, zIndex: p.z, boxSizing: 'border-box' }}>
            <img src={p.foto} alt="" loading="lazy" decoding="async" draggable={false} style={{ display: 'block', width: '100%', height: '100%', borderRadius: 4, objectFit: 'cover' }} />
          </span>
        ))}
      </span>
    </button>
  )
}

const LADO = 132
const R_ANILLO = 62
const ANILLO = 2 * Math.PI * R_ANILLO

/** La bola pequeña de la tarjeta: quieta, con los arcos de tus viajes y su luz (una luz por arco, cada una a su ritmo). La luz se para cuando la tarjeta no se ve y con «reducir movimiento». */
function BolaPequena({ vuelta }: { vuelta: LaVuelta }): ReactNode {
  const { tierra } = usePaisesYTierra()
  const svg = useRef<SVGSVGElement>(null)
  const quieto = reducirMovimiento()
  const { tramos, marcas, centro } = useMemo(() => tramosYMarcas(vuelta.recorridos), [vuelta.recorridos])
  const lat0 = Math.max(8, Math.min(46, centro.lat))
  const g = useMemo(() => giroDe(centro.lng, lat0), [centro.lng, lat0])
  const R = 62
  const tierraD = useMemo(() => {
    if (!tierra) return ''
    const vista: Vista = { rot: [-centro.lng, -lat0], R, cx: 66, cy: 66 }
    let d = ''
    for (const anillos of Object.values(tierra)) d += trazadoDe(anillos, vista)
    return d
  }, [tierra, centro.lng, lat0])
  const arcos = useMemo(() => tramos.map((t) => ({ t, d: trazadoDeArco(t.arco, g, 66, 66, R, 28), luz: trazadoVisibleLargo(t.arco, g, 66, 66, R, 28) })), [tramos, g])
  // Las luces se paran cuando la tarjeta no se ve (otra pestaña, otra pantalla encima, fuera de la vista).
  useEffect(() => {
    const el = svg.current
    if (!el || quieto || typeof el.pauseAnimations !== 'function') return undefined
    let enVista = true
    const decidir = () => {
      if (enVista && document.visibilityState === 'visible') el.unpauseAnimations()
      else el.pauseAnimations()
    }
    const obs = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((e) => {
      enVista = e.some((x) => x.isIntersecting)
      decidir()
    })
    obs?.observe(el)
    document.addEventListener('visibilitychange', decidir)
    decidir()
    return () => {
      obs?.disconnect()
      document.removeEventListener('visibilitychange', decidir)
    }
  }, [quieto, arcos])
  return (
    <svg ref={svg} width={LADO} height={LADO} viewBox={`0 0 ${LADO} ${LADO}`} aria-hidden="true" data-bola-pequena data-arcos={arcos.length} style={{ flex: 'none' }}>
      <defs>
        <radialGradient id="vmPeq" cx=".36" cy=".3" r=".95">
          <stop offset="0" stopColor="#E4F1F6" />
          <stop offset="1" stopColor="#9CC0D4" />
        </radialGradient>
        <clipPath id="vmPeqCl">
          <circle cx="66" cy="66" r={R} />
        </clipPath>
      </defs>
      {/* El anillo, como una órbita: se llena en dorado según los km. */}
      <circle cx="66" cy="66" r={R_ANILLO} fill="none" stroke="rgba(181,138,46,.22)" strokeWidth="4" />
      <circle data-anillo-pequeno={vuelta.fraccion.toFixed(4)} cx="66" cy="66" r={R_ANILLO} fill="none" stroke={ORO_TARJETA} strokeOpacity={vuelta.fraccion > 0 ? 1 : 0} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(vuelta.fraccion * ANILLO).toFixed(1)} ${ANILLO.toFixed(1)}`} transform="rotate(-90 66 66)" />
      <g transform="translate(66 66) scale(.82) translate(-66 -66)">
        <circle cx="66" cy="66" r={R} fill="url(#vmPeq)" stroke="#fff" strokeWidth="2" />
        <g clipPath="url(#vmPeqCl)">
          <path d={tierraD} fill="#F1E8D3" stroke="#D2C29C" strokeWidth=".5" strokeLinejoin="round" />
        </g>
        {arcos.map(({ t, d }) => (
          <path key={t.i} d={d} fill="none" stroke={ORO_TARJETA} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {!quieto &&
          arcos.map(({ t, luz }) =>
            luz ? (
              <circle key={`l${t.i}`} r="2.6" fill="#FFF6D8" stroke={ORO_TARJETA} strokeWidth=".8" opacity="0">
                <animateMotion path={luz} dur={`${t.periodo.toFixed(2)}s`} begin={`-${(t.fase * t.periodo).toFixed(2)}s`} repeatCount="indefinite" calcMode="linear" keyPoints="0;1;1" keyTimes="0;0.8;1" />
                <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.06;0.74;0.82;1" dur={`${t.periodo.toFixed(2)}s`} begin={`-${(t.fase * t.periodo).toFixed(2)}s`} repeatCount="indefinite" />
              </circle>
            ) : null,
          )}
      </g>
      {/* Los puntos de los viajes: no se pintan en la bola pequeña (no se leerían); los arcos y su luz bastan. */}
      <title>{`${marcas.length} lugares`}</title>
    </svg>
  )
}

export function TarjetaVueltaAlMundo({ vuelta, onAbrir }: { vuelta: LaVuelta; onAbrir: () => void }): ReactNode {
  return (
    <button type="button" data-tarjeta-vuelta-mundo data-km={Math.round(vuelta.km)} onClick={onAbrir} aria-label={tx('perfil.tarjetas_del_perfil.la_vuelta_al_mundo_km', { km: textoKm(vuelta.km) })} style={{ ...CAJA, gap: 6 }}>
      <Ampliar />
      <span style={TITULO}>
        {tx('perfil.tarjetas_del_perfil.la_vuelta_al')}{' '}<em style={{ color: '#8A6A2C' }}>{tx('perfil.tarjetas_del_perfil.mundo')}</em>
      </span>
      <BolaPequena vuelta={vuelta} />
      <span data-km-de-la-tarjeta style={{ font: "400 26px/1 'Instrument Serif',serif" }}>
        {tx('perfil.tarjetas_del_perfil.km', { km: textoKm(vuelta.km) })}
      </span>
    </button>
  )
}

/** La fila de las dos tarjetas, del mismo tamaño. */
export function FilaDeTarjetas({ vuelta, onDondeIr, onVuelta }: { vuelta: LaVuelta; onDondeIr: () => void; onVuelta: () => void }): ReactNode {
  return (
    <div data-fila-de-tarjetas style={{ display: 'flex', gap: 12 }}>
      <TarjetaDondeIr onAbrir={onDondeIr} />
      <TarjetaVueltaAlMundo vuelta={vuelta} onAbrir={onVuelta} />
    </div>
  )
}
