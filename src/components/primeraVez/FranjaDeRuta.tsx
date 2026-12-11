import { memo, type ReactNode } from 'react'
import { MONUMENTOS } from './datosDeMonumentos'

/**
 * (V102a, Design «Bienvenida con vida») LA FRANJA DE ARRIBA de cada pregunta: el cielo, las nubes, la cinta de monumentos que rueda despacio y la ruta con una parada por pregunta; el avión está en la parada de esta pregunta
 * (sustituye a las rayitas de progreso). `cinta={false}` en la pregunta del país. Con «reducir movimiento», todo quieto. Sin fotos ni nada de fuera.
 * La ruta se pega abajo de la franja, así vale para cualquier alto (los móviles bajos la llevan más corta).
 */
const AVION = 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'
const ALTO = 130 // alto de la zona de la ruta, en las unidades del dibujo (390 de ancho)
const ALTURAS = [48, 20, 40, 12, 32]

const CSS = `@keyframes bvCloud{from{transform:translateX(-40px)}to{transform:translateX(480px)}}
@keyframes bvBelt{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes bvDash{to{stroke-dashoffset:-22}}
@keyframes bvBob{0%,100%{transform:translate(0,0)}50%{transform:translate(2px,-4px)}}
@keyframes bvPulse{0%,100%{transform:scale(.8);opacity:.9}50%{transform:scale(1.25);opacity:.3}}
.bv-nube{position:absolute;border-radius:50%;animation:bvCloud linear infinite}
.bv-cinta{display:flex;width:max-content;animation:bvBelt 90s linear infinite}
.bv-dash{animation:bvDash 1.6s linear infinite}.bv-pulso{animation:bvPulse 2.4s ease-in-out infinite}.bv-flota{animation:bvBob 3.2s ease-in-out infinite}
.bv-avion{transition:left .8s cubic-bezier(.4,0,.2,1),top .8s cubic-bezier(.4,0,.2,1)}
@media (prefers-reduced-motion:reduce){.bv-nube,.bv-cinta,.bv-dash,.bv-pulso,.bv-flota{animation:none!important}.bv-avion{transition:none!important}}`

const puntos = (total: number): [number, number][] => Array.from({ length: total }, (_, i) => [40 + (310 * i) / Math.max(1, total - 1), ALTURAS[i % ALTURAS.length] + 44])
const camino = (p: [number, number][]): string => p.slice(1).reduce((d, [x, y], i) => { const [ax, ay] = p[i]; const m = (x - ax) / 3; return `${d} C ${ax + m} ${ay} ${x - m} ${y} ${x} ${y}` }, `M${p[0][0]} ${p[0][1]}`)

const NUBES: [number, string, number, number, number, number][] = [
  [-60, '30%', 180, 44, 38, 0],
  [120, '8%', 140, 34, 52, -20],
  [220, '48%', 200, 50, 46, -8],
]

export const FranjaDeRuta = memo(function FranjaDeRuta({ paso, total, cinta = true }: { paso: number; total: number; cinta?: boolean }): ReactNode {
  const p = puntos(total)
  const [x, y] = p[Math.min(paso, total - 1)]
  return (
    <div data-franja-ruta className="relative flex-none overflow-hidden" style={{ height: cinta ? 'clamp(150px, 28dvh, 250px)' : 'clamp(128px, 20dvh, 180px)', background: 'linear-gradient(180deg,#F1D3A6 0%,#F6E3C2 42%,#F5EFE4 100%)' }}>
      <style>{CSS}</style>
      <span aria-hidden="true" style={{ position: 'absolute', right: -80, top: -90, width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,244,214,1) 0%,rgba(255,226,160,.55) 35%,rgba(255,226,160,0) 70%)' }} />
      {NUBES.map(([l, t, w, h, dur, desde]) => (
        <span key={dur} aria-hidden="true" className="bv-nube" style={{ left: l, top: t, width: w, height: h, background: 'radial-gradient(ellipse,rgba(255,255,255,.8),rgba(255,255,255,0) 70%)', animationDuration: `${dur}s`, animationDelay: `${desde}s` }} />
      ))}
      {cinta && (
        <div data-cinta-monumentos aria-hidden="true" className="absolute inset-x-0 overflow-hidden" style={{ bottom: 6, height: 'clamp(46px, 8dvh, 64px)', opacity: 0.6 }}>
          <div className="bv-cinta" style={{ height: '100%' }}>
            {[0, 1].map((i) => (
              <svg key={i} viewBox="0 -14 2142 218" style={{ flex: 'none', display: 'block', height: '100%', width: 'auto', aspectRatio: '2142 / 218' }}>
                <path d={MONUMENTOS} fill="none" stroke="#5A4636" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              </svg>
            ))}
          </div>
        </div>
      )}
      {/* La zona de la ruta: 390 x 130, pegada justo encima de la cinta. */}
      <div className="absolute left-1/2 w-full -translate-x-1/2" style={{ bottom: cinta ? 'clamp(40px, 7dvh, 56px)' : 22, maxWidth: 430, aspectRatio: `390 / ${ALTO}`, maxHeight: ALTO }}>
        <svg role="img" aria-label={`Pregunta ${paso + 1} de ${total}`} viewBox={`0 0 390 ${ALTO}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" style={{ overflow: 'visible' }}>
          <path className="bv-dash" d={camino(p)} fill="none" stroke="#B58A2E" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
          {p.map(([cx, cy], i) =>
            i === paso ? (
              <g key={i} data-parada-actual={i + 1}>
                <circle className="bv-pulso" cx={cx} cy={cy} r="15" fill="rgba(201,160,74,.18)" style={{ transformOrigin: `${cx}px ${cy}px` }} />
                <circle cx={cx} cy={cy} r="8" fill="#FFFDF8" stroke="#B58A2E" strokeWidth="2.5" />
              </g>
            ) : i < paso ? (
              <circle key={i} cx={cx} cy={cy} r="7" fill="#C9A04A" stroke="#FFFDF8" strokeWidth="2.5" />
            ) : (
              <circle key={i} cx={cx} cy={cy} r="6" fill="#FFFDF8" stroke="rgba(28,34,48,.28)" strokeWidth="1.5" />
            ),
          )}
        </svg>
        <span aria-hidden="true" className="bv-avion absolute" data-avion={paso + 1} style={{ left: `calc(${(x / 390) * 100}% - 14px)`, top: `calc(${(y / ALTO) * 100}% - 42px)`, width: 28, height: 28 }}>
          <span className="bv-flota block" style={{ filter: 'drop-shadow(0 4px 5px rgba(110,80,24,.35))' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" style={{ display: 'block', transform: 'rotate(80deg)' }}>
              <path d={AVION} fill="#C9A04A" stroke="#7A5716" strokeWidth=".6" strokeLinejoin="round" />
            </svg>
          </span>
        </span>
      </div>
    </div>
  )
})
