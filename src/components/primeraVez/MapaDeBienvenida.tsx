import { memo, useMemo } from 'react'
import { BANDERAS, TIERRA } from './datosDelMapa'

/**
 * (V102a, Design «Bienvenida con vida») EL MAPA DE LA BIENVENIDA: la tierra a puntos, las banderas que van apareciendo, una ruta de puntos y el avión que la recorre. Todo dibujado en el propio archivo (nada de fuera).
 * Con «reducir movimiento»: banderas puestas, ruta quieta y avión parado. La ruta y el avión los pide el prompt (en el dibujo de la bienvenida no salen).
 */
const AVION = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'
// España → México → Brasil → Egipto → Japón (posiciones de sus banderas en la caja de 410 x 198, +7 al centro)
const RUTA = 'M207 54 C180 20 130 45 106 84 C100 125 140 150 176 140 C215 150 235 100 262 82 C290 45 335 35 364 62'

const CSS = `@keyframes bvPin{0%{opacity:0;transform:scale(0)}2.5%{opacity:1;transform:scale(1.45)}4.5%{transform:scale(1)}82%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.4)}}
@keyframes bvRip{0%{opacity:0;transform:scale(.4)}2%{opacity:.9}9%,100%{opacity:0;transform:scale(1.9)}}
@keyframes bvDash{to{stroke-dashoffset:-22}}
.bv-pin{opacity:0;animation:bvPin 18s ease-out infinite}.bv-rip{opacity:0;animation:bvRip 18s ease-out infinite}.bv-dash{animation:bvDash 1.6s linear infinite}
@media (prefers-reduced-motion:reduce){.bv-pin{opacity:1;animation:none}.bv-rip{animation:none}.bv-dash{animation:none}}`

const quieto = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export const MapaDeBienvenida = memo(function MapaDeBienvenida({ ancho = 410 }: { ancho?: number }) {
  const parado = useMemo(quieto, [])
  const k = ancho / 410
  return (
    <div data-mapa-bienvenida aria-hidden="true" style={{ position: 'relative', width: ancho, height: 198 * k, flex: 'none' }}>
      <style>{CSS}</style>
      <div style={{ position: 'absolute', left: 0, top: 0, width: 410, height: 198, transform: `scale(${k})`, transformOrigin: '0 0' }}>
        <svg width="410" height="198" viewBox="0 0 360 174" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <pattern id="bvDots" width="2.3" height="2.3" patternUnits="userSpaceOnUse">
              <circle cx="1.15" cy="1.15" r=".62" fill="#B58A2E" />
            </pattern>
            <path id="bvTierra" d={TIERRA} />
          </defs>
          <use href="#bvTierra" fill="rgba(181,138,46,.07)" />
          <use href="#bvTierra" fill="url(#bvDots)" opacity=".75" />
        </svg>
        {BANDERAS.map(([x, y, retraso, pais, fondo]) => (
          <span key={pais} style={{ position: 'absolute', left: x, top: y, width: 14, height: 14 }}>
            <span className="bv-rip" style={{ position: 'absolute', inset: -6, borderRadius: '50%', border: '1.5px solid #C9A04A', animationDelay: `${retraso}s` }} />
            <span className="bv-pin" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: fondo, boxShadow: '0 0 0 1.5px #FFFDF8,0 3px 6px rgba(60,40,10,.35)', animationDelay: `${retraso}s` }} />
          </span>
        ))}
        <svg width="410" height="198" viewBox="0 0 410 198" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          <path className="bv-dash" d={RUTA} fill="none" stroke="#8E6820" strokeWidth="1.8" strokeDasharray="2 9" strokeLinecap="round" />
          <g transform={parado ? 'translate(364 62)' : undefined} style={{ filter: 'drop-shadow(0 3px 4px rgba(110,80,24,.4))' }}>
            {!parado && <animateMotion dur="14s" repeatCount="indefinite" rotate="auto" path={RUTA} />}
            <path d={AVION} transform="rotate(90) translate(-12 -12)" fill="#C99A44" stroke="#7A5716" strokeWidth=".6" strokeLinejoin="round" />
          </g>
        </svg>
      </div>
    </div>
  )
})
