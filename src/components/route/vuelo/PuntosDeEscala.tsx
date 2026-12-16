import type { PuntoDeEscala } from '../../../lib/billete'

/**
 * (V105b; Design «Llegada a Roma» A4/A4b y «La llegada en HOY» L1e/L3e) Las escalas sobre la línea del billete: un punto por escala y debajo el aeropuerto y lo que se espera. La MISMA pieza en DÍAS y en HOY.
 * Va dentro de una línea `relative`; no añade alto (la línea se sube con un margen, dentro de lo que ya miden las horas).
 */
export function PuntosDeEscala({ puntos }: { puntos: PuntoDeEscala[] }) {
  return (
    <>
      {puntos.map((p, i) => (
        <span key={i} data-punto-de-escala={p.codigo} data-escala-justa={p.justa ? '1' : '0'} className="absolute top-1/2 h-0 w-0" style={{ left: `${((i + 1) * 100) / (puntos.length + 1)}%` }}>
          <span className="absolute h-[11px] w-[11px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: '#FFFDF8', boxShadow: '0 0 0 2px #C99A44' }} />
          <span className="absolute top-[9px] flex -translate-x-1/2 flex-col items-center whitespace-nowrap" style={{ font: "600 10px/1.25 'Geist Mono',monospace", letterSpacing: '.06em' }}>
            <span style={{ color: p.justa ? '#8A6100' : '#1C2230' }}>{p.codigo}</span>
            {p.texto && <span data-punto-de-escala-tiempo style={{ fontWeight: 500, color: p.justa ? '#8A6100' : '#8A8F98' }}>{p.texto}</span>}
          </span>
        </span>
      ))}
    </>
  )
}
