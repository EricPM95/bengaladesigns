import type { ReactNode } from 'react'
import { CapaComun, D, GF, GH, svgAbs, type ConfigEscena, type FantasmaD, type TrazoD } from './cine'

/**
 * Pompeya · el cielo se apaga («Emblemas Cine», E14; V90, el emblema del SITIO ÚNICO de Pompeya): el cielo se oscurece sobre el Vesubio. Se dibujan el volcán y las columnas del foro entre ceniza y brasas, y sube la
 * columna de humo; una luz naranja late y, con un destello, aparece el emblema (el volcán con humo y las columnas rotas). Usa los MISMOS momentos clave que las escenas de Roma (los de `tiemposDeEscena()`: no escribe `dim`,
 * `fl` ni `x`), así que el sonido de «Emblema de Roma» del estudio le vale tal cual.
 */
const s2 = (n: number) => `${n.toFixed(2)}s`
function construir() {
  const draw: TrazoD[] = [D('M0 650L96 470L132 488L168 410L195 380L224 412L262 488L300 462L390 650', 0.4, 2, 2.4), D('M0 650H390', 0.6, 1.2, 2)]
  const columnas: [number, number][] = [[34, 606], [92, 588], [150, 610], [236, 596], [296, 584], [352, 612]]
  columnas.forEach(([x, y], k) => {
    draw.push(D(`M${x} 650V${y}`, 1.4 + k * 0.35, 0.8, 3.4), D(`M${x - 9} ${y}H${x + 9}`, 1.8 + k * 0.35, 0.5, 2.4), D(`M${x - 4} 640V${y + 8}M${x + 4} 640V${y + 8}`, 1.6 + k * 0.35, 0.8, 1, GF))
  })
  const ghost: FantasmaD[] = [GH('M195 380C160 320 236 280 196 214C164 170 240 140 202 86', 3.2, '6 7', 2.2, 'rgba(255,170,100,.6)'), GH('M60 300C100 330 140 310 180 340', 3.6, '2 6')]
  const brasas = Array.from({ length: 26 }, (_, k) => ({ x: 150 + ((k * 31) % 100), y: 300 + ((k * 53) % 260), r: 1.2 + (k % 3) * 0.6, f: k % 3 ? '#FF9A4A' : '#FFD08A', d: 3.6 + k * 0.05, d2: 4 + (k % 5) * 0.3, l: 2.2 + (k % 4) * 0.5 }))
  const ceniza = Array.from({ length: 30 }, (_, k) => ({ x: 10 + ((k * 43) % 370), y: 20 + ((k * 67) % 380), r: 0.8 + (k % 3) * 0.7, l: 3 + (k % 4), d: (k % 6) * 0.5 }))
  return { draw, ghost, brasas, ceniza }
}
const DATOS = construir()

function Arte(): ReactNode {
  const { draw, ghost, brasas, ceniza } = DATOS
  return (
    <>
      <svg width="390" height="844" viewBox="0 0 390 844" style={svgAbs}>
        {ceniza.map((c, i) => (
          <circle key={'c' + i} cx={c.x} cy={c.y} r={c.r} fill="#FFF3D6" style={{ opacity: 0, animation: `ecFade .8s ${s2(c.d)} ease both, ecDust ${c.l}s ${s2(c.d)} ease-in-out infinite` }} />
        ))}
        {brasas.map((b, i) => (
          <g key={'b' + i} style={{ opacity: 0, animation: `ecFade .5s ${s2(b.d)} ease both` }}>
            <circle cx={b.x} cy={b.y} r={b.r} fill={b.f} style={{ animation: `ecDust2 ${s2(b.l)} ${s2(b.d2)} ease-in-out infinite` }} />
          </g>
        ))}
      </svg>
      <CapaComun ghost={ghost} draw={draw} />
    </>
  )
}
const config: ConfigEscena = {
  fondo: 'radial-gradient(circle at 50% 36%,#5A2A14 0%,#1B0D08 62%,#0A0504 100%)',
  frases: [{ t: 'El cielo se apagó en pleno día…', d: 1, l: 3 }, { t: 'Y la ciudad quedó dormida bajo la ceniza.', d: 4.4, l: 3 }],
  y: 740,
  orbe: { x: 0, y: 20, color: '#FF9A4A' },
  orbeD: 6.6,
  orbeL: 1.3,
  halo: 'rgba(255,150,70,.6)',
  anillo: '#FFB070',
  Arte,
}
export default config
