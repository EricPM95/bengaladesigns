/** (V95b) Los dibujos del mapa de logros: la gema (tuya, dorada; la que falta, gris), los iconos de los filtros y la estrella del círculo. Todos quietos. */
export const ICONO_MAPA = 'M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13'
export const ICONO_TROFEO = 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 14v3M8.5 20h7M10 17h4l.5 3h-5z'
export const ICONO_ESTRELLA = 'M12 4l2.4 5 5.4.7-4 3.7 1 5.4L12 16.2 7.2 18.8l1-5.4-4-3.7 5.4-.7z'
export const ICONO_ESCUDO = 'M5 4h14v8c0 4.5-3 7-7 8.5C8 19 5 16.5 5 12z'
export const ICONO_ROMBO = 'M6 4h12l4 6-10 11L2 10zM2 10h20'

const CONTORNO = 'M6 4h12l4 6-10 11L2 10z'
const CARAS = ['M6 4l2.2 6H2z', 'M18 4l-2.2 6H22z', 'M6 4h12l-2.2 6H8.2z', 'M2 10h6.2L12 21z', 'M15.8 10H22L12 21z', 'M8.2 10h7.6L12 21z']
const ARISTAS = 'M2 10h20M8.2 10L6 4M15.8 10L18 4M8.2 10L12 21M15.8 10L12 21'
const ORO = { fondo: '#3A2810', caras: ['#4A3510', '#2F200C', '#6B4C1A', '#2F200C', '#1F1507', '#3E2B10'], borde: '#F3D88F', arista: '#F3D88F', brillo: 0.55 }
const GRIS = { fondo: '#D9D5C9', caras: ['#CFCABD', '#C2BDAF', '#EEEBE2', '#BDB8AA', '#A9A496', '#B4AFA1'], borde: '#7A766C', arista: '#7A766C', brillo: 0.55 }

export function GemaSvg({ tuya, tam = 22.4 }: { tuya: boolean; tam?: number }) {
  const t = tuya ? ORO : GRIS
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true">
      <path d={CONTORNO} fill={t.fondo} />
      {CARAS.map((d, i) => (
        <path key={d} d={d} fill={t.caras[i]} />
      ))}
      <path d={CONTORNO} fill="none" stroke={t.borde} strokeWidth="1.3" strokeLinejoin="round" />
      <path d={ARISTAS} fill="none" stroke={t.arista} strokeWidth=".7" opacity=".6" />
      <path d="M9 5.4h3.4l-1 2.4H8z" fill="#fff" opacity={t.brillo} />
    </svg>
  )
}

/** El círculo de 40 px de una gema en el mapa. */
export function PinDeGema({ tuya }: { tuya: boolean }) {
  return (
    <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: '50%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2.5px solid #FFFDF8', background: tuya ? 'linear-gradient(135deg,#F7E8BA,#DDBE78 50%,#B58A2E)' : 'linear-gradient(160deg,#EDE9DE,#CFC9BB)', boxShadow: tuya ? '0 0 0 4px rgba(233,199,122,.38),0 7px 12px -4px rgba(110,80,24,.65),inset 0 1px 0 rgba(255,255,255,.75)' : '0 6px 10px -5px rgba(28,34,48,.55),inset 0 1px 0 rgba(255,255,255,.85)' }}>
      <GemaSvg tuya={tuya} />
    </span>
  )
}
