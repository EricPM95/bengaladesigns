import { type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { abrirComoLlegar } from '../../../lib/mapsLinks'
import { Icono } from '../../ui/Icono'
import { EscudoDorado, SimboloDorado } from '../dorados/Escudo'
import { creditoDeFoto } from '../dorados/FotoDorado'
import { Centro, FONDO_CALIDO, Ojo, PantallaOscura, Rayos, Estrellas, Titulo, Vuelo } from './base'
import type { PropsDePantalla } from './pantallas'

/**
 * (V95a) LAS DOS PANTALLAS DE LOS DORADOS, como las de los premios: a pantalla completa, sin cruz, con [Seguir] dorado abajo.
 *   - DR6 «¡Has encontrado un Dorado de Roma!»: el escudo, su nombre y su texto, la foto real (con su autor; sin foto libre, sin foto), «Dónde está» y la flecha de «ir», que abre el mapa del móvil con el PUNTO EXACTO.
 *   - CD-ANIM «La colección oculta»: los cinco escudos caen sobre el símbolo del destino, estallido, el símbolo completo gira una vez, y «Dorados de Roma · 5 de 5 · Completa».
 */
const ORO_DORADO = '#F3D88F'
const FONDO_DORADO = 'radial-gradient(120% 70% at 50% 28%,#7A5A22 0%,#3A2A12 52%,#1A1206 100%)'
const s = (m: Momento, k: string): string => String(m[k] ?? '')
const MONO = "'Geist Mono',monospace"
interface Foto {
  src: string
  autor: string
  licencia: string
  /** (V95c) Qué parte se ve en el cuadrito, si recortando por el centro se corta lo importante. */
  encuadre?: string
  origen?: string
}
const entra = (en: string) => ({ opacity: 0, animation: `moUp .7s ${en} ease both` })

export function PantallaDorado({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const foto = (m.foto ?? null) as Foto | null
  const credito = foto ? creditoDeFoto(foto) : null
  const conjunto = s(m, 'conjunto')
  const un = conjunto.replace(/^Dorados\b/, 'un Dorado')
  const eyebrow = conjunto.replace(/^Dorados\b/, 'Dorado')
  const lat = Number(m.lat)
  const lng = Number(m.lng)
  // En un móvil bajo el escudo encoge para que quepa todo sin deslizar.
  const alto = typeof window !== 'undefined' ? window.innerHeight : 844
  const tam = alto >= 800 ? 176 : alto >= 700 ? 132 : 100
  return (
    <PantallaOscura etiqueta={`¡Has encontrado ${un}!`} fondo={FONDO_DORADO} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="2.4s">
      <Estrellas n={18} />
      <Rayos color="rgba(255,220,140,.16)" halo="rgba(243,200,90,.42)" />
      <div data-dorado-pantalla={s(m, 'id')} style={{ position: 'relative', flex: 1, minHeight: 0, width: '100%', boxSizing: 'border-box', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 'calc(env(safe-area-inset-top,0px) + 62px) 24px 0', marginBottom: 'calc(env(safe-area-inset-bottom,0px) + 104px)' }}>
        <span style={{ font: `600 11px ${MONO}`, letterSpacing: '.22em', textTransform: 'uppercase', color: ORO_DORADO, ...entra('.9s') }}>{eyebrow}</span>
        <Vuelo>
          <div style={{ opacity: 0, animation: 'moDrop .9s .2s cubic-bezier(.2,.8,.2,1) both', filter: 'drop-shadow(0 18px 24px rgba(0,0,0,.6)) drop-shadow(0 0 24px rgba(243,200,90,.5))' }}>
            <EscudoDorado dibujo={s(m, 'dibujo')} tam={tam} />
          </div>
        </Vuelo>
        <span style={{ font: "400 32px/1.08 'Instrument Serif',serif", textWrap: 'balance', ...entra('1.2s') }}>{`¡Has encontrado ${un}!`}</span>
        <span data-dorado-nombre style={{ font: "400 25px/1.1 'Instrument Serif',serif", color: ORO_DORADO, ...entra('1.4s') }}>{m.nombre}</span>
        <span data-dorado-historia style={{ font: "500 13px/1.45 'Geist'", color: 'rgba(255,253,248,.86)', textWrap: 'pretty', ...entra('1.6s') }}>{s(m, 'texto')}</span>
        <div style={{ alignSelf: 'stretch', flex: 'none', display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left', borderRadius: 20, background: 'rgba(255,253,248,.1)', border: '1px solid rgba(243,216,143,.35)', padding: 8, marginTop: 4, ...entra('1.9s') }}>
          {foto && <img data-dorado-foto src={foto.src} alt={m.nombre} style={{ width: 64, height: 64, borderRadius: 14, objectFit: 'cover', objectPosition: foto.encuadre ?? '50% 50%', flex: 'none', background: '#3A2A12' }} />}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, paddingLeft: foto ? 0 : 6 }}>
            <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', color: ORO_DORADO }}>DÓNDE ESTÁ</span>
            <span data-dorado-donde style={{ font: "500 13px/1.35 'Geist'", color: '#FFFDF8' }}>{s(m, 'donde')}</span>
          </div>
          <button
            type="button"
            data-dorado-ir={`${lat},${lng}`}
            aria-label="Cómo llegar"
            onClick={(e) => {
              e.stopPropagation()
              abrirComoLlegar(`${lat},${lng}`, Boolean(m.en_coche))
            }}
            style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(255,253,248,.4)', background: '#FFFDF8', color: '#1C2230', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0 }}
          >
            <Icono nombre="comoIr" size={20} />
          </button>
        </div>
        {credito && <span data-dorado-credito style={{ font: "400 10px/1.3 'Geist'", color: 'rgba(255,253,248,.5)', ...entra('2s') }}>{credito}</span>}
        <span data-dorado-cuenta style={{ marginTop: 'auto', paddingTop: 8, font: `600 12px ${MONO}`, letterSpacing: '.14em', textTransform: 'uppercase', color: ORO_DORADO, ...entra('2.2s') }}>{`${conjunto} · ${Number(m.n ?? 1)} de ${Number(m.total ?? 5)}`}</span>
      </div>
    </PantallaOscura>
  )
}

/* ── CD-ANIM (Design «Colección Dorados de Roma», A) ── */
const ESTILOS =
  '@keyframes cdGlow{0%{opacity:0}30%{opacity:.5}60%,100%{opacity:1}}@keyframes cdPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}@keyframes cdOut{from{opacity:1}to{opacity:0}}@keyframes cdFlash{0%{opacity:0;transform:scale(.15)}12%{opacity:1}100%{opacity:0;transform:scale(3.4)}}@keyframes cdRays{0%{opacity:0;transform:rotate(0) scale(.3)}15%{opacity:.95}100%{opacity:0;transform:rotate(40deg) scale(2.2)}}@keyframes cdFull{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}@keyframes cdSpin{from{transform:perspective(520px) rotateY(0)}to{transform:perspective(520px) rotateY(360deg)}}@keyframes cdSheen{from{background-position:130% 0}to{background-position:-30% 0}}'
const CARA = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const

export function PantallaColeccionDeDorados({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const simbolo = s(m, 'simbolo')
  const dibujos = Array.isArray(m.dibujos) ? (m.dibujos as string[]) : []
  const total = Number(m.total ?? 5)
  const titulo = `¡Has encontrado la colección oculta de los ${s(m, 'nombre')}!`
  return (
    <PantallaOscura etiqueta={titulo} fondo={FONDO_CALIDO} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="7.4s">
      <style>{ESTILOS}</style>
      <span data-coleccion-dorada-titulo style={{ position: 'absolute', left: 28, right: 28, top: 'calc(env(safe-area-inset-top,0px) + 72px)', font: `600 12px/1.5 ${MONO}`, letterSpacing: '.14em', color: '#F3D59A', textTransform: 'uppercase', textWrap: 'balance', ...entra('6.2s') }}>{titulo}</span>
      <Centro estilo={{ gap: 0, paddingBottom: 60 }}>
        <Vuelo estilo={{ width: 240, height: 240, flex: 'none' }}>
          <div data-coleccion-dorada={simbolo} style={{ position: 'relative', width: 240, height: 240 }}>
            <span className="mo-con-mov" style={{ position: 'absolute', inset: 0, animation: 'cdOut .3s 5.35s ease both' }}>
              <SimboloDorado simbolo={simbolo} encendidos={0} entran />
              <span style={{ position: 'absolute', left: 50, top: 70, width: 140, height: 110, borderRadius: '50%', background: 'radial-gradient(circle,#fff 0%,rgba(255,244,196,.95) 18%,rgba(255,206,100,.6) 42%,rgba(255,190,80,.2) 62%,rgba(255,190,80,0) 74%)', opacity: 0, animation: 'cdGlow 1.4s 3s ease both,cdPulse .6s 3.5s ease-in-out 3' }} />
            </span>
            <span style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', WebkitTransformStyle: 'preserve-3d', opacity: 0, animation: 'cdFull .45s 5.3s ease both,cdSpin 1.8s 5.9s cubic-bezier(.45,.05,.3,1) both' }}>
              <span style={CARA}><SimboloDorado simbolo={simbolo} rayos /></span>
              <span style={{ ...CARA, transform: 'rotateY(180deg)' }}><SimboloDorado simbolo={simbolo} rayos /></span>
              <span className="mo-con-mov" style={{ ...CARA, borderRadius: 30, background: 'linear-gradient(105deg,rgba(255,255,255,0) 35%,rgba(255,255,255,.5) 50%,rgba(255,255,255,0) 65%)', backgroundSize: '260% 100%', mixBlendMode: 'soft-light', animation: 'cdSheen 1.8s 5.9s ease-in-out both' }} />
            </span>
            <span className="mo-con-mov" style={{ position: 'absolute', left: 60, top: 74, width: 120, height: 120, borderRadius: '50%', background: 'radial-gradient(circle,#fff 0%,rgba(255,240,190,.95) 30%,rgba(255,210,100,0) 70%)', opacity: 0, animation: 'cdFlash 1.1s 5.25s ease-out both', pointerEvents: 'none' }} />
            <span className="mo-con-mov" style={{ position: 'absolute', left: -10, top: -10, width: 260, height: 260, borderRadius: '50%', background: 'repeating-conic-gradient(from 0deg,rgba(255,236,170,.9) 0 4deg,rgba(255,236,170,0) 4deg 18deg)', WebkitMaskImage: 'radial-gradient(circle,#000 8%,transparent 70%)', maskImage: 'radial-gradient(circle,#000 8%,transparent 70%)', opacity: 0, animation: 'cdRays 1.3s 5.25s ease-out both', pointerEvents: 'none' }} />
          </div>
        </Vuelo>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 22, ...entra('6.35s') }}>
          {dibujos.map((d) => (
            <EscudoDorado key={d} dibujo={d} tam={54} />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: 18, padding: '0 28px' }}>
          <Titulo en="6.5s">{s(m, 'nombre')}</Titulo>
          <Ojo color="#9FE0B4" en="6.7s">{`${total} de ${total} · completa`}</Ojo>
          {m.linea && <span style={{ font: "500 14px/1.4 'Geist'", color: 'rgba(255,253,248,.75)', ...entra('6.9s') }}>{m.linea}</span>}
        </div>
      </Centro>
    </PantallaOscura>
  )
}
