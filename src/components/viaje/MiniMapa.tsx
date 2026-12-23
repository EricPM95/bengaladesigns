import type { DiaDelMapa } from '../../lib/mapaDelViaje'

/** El dibujito del viaje (sin descargar ningún mapa): las paradas hechas en su sitio relativo, unidas por día. */
export function MiniMapa({ dias, ancho = 120, alto = 84, className = '' }: { dias: readonly DiaDelMapa[]; ancho?: number; alto?: number; className?: string }) {
  const puntos = dias.flatMap((d) => d.paradas)
  const xs = puntos.map((p) => p.lng)
  const ys = puntos.map((p) => p.lat)
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const margen = 10
  const escala = puntos.length > 1 ? Math.min((ancho - 2 * margen) / Math.max(maxX - minX, 1e-6), (alto - 2 * margen) / Math.max(maxY - minY, 1e-6)) : 0
  const x = (lng: number) => ancho / 2 + (lng - (minX + maxX) / 2) * escala
  const y = (lat: number) => alto / 2 - (lat - (minY + maxY) / 2) * escala
  return (
    <svg data-mini-mapa viewBox={`0 0 ${ancho} ${alto}`} className={className} style={{ width: ancho, height: alto, borderRadius: 14, background: '#F3EBD8' }} aria-hidden="true">
      {dias.map((d) => (
        <g key={d.dia}>
          {d.paradas.length > 1 && <polyline points={d.paradas.map((p) => `${x(p.lng)},${y(p.lat)}`).join(' ')} fill="none" stroke={d.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
          {d.paradas.map((p) => (
            <circle key={p.id} cx={x(p.lng)} cy={y(p.lat)} r="4" fill={d.color} stroke="#FFFDF8" strokeWidth="1.5" />
          ))}
        </g>
      ))}
    </svg>
  )
}
