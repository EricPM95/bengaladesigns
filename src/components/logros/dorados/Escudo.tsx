import { useId } from 'react'
import { DIBUJOS_DE_DORADOS } from './dibujos'
import { CIUDAD_DEL_LAUREL, VOLCAN } from './trazosDelSimbolo'

/**
 * (V95a) LAS PIEZAS DE LOS DORADOS (Design): el escudo dorado de un Dorado (con «?» y apagado si aún no se ha encontrado) y el símbolo de cada colección oculta (Roma, la corona de laurel; Lanzarote, el volcán).
 * UNA pieza para HOY, la pantalla de haberlo encontrado, «Todos mis logros», las fichas y el estudio de sonidos.
 */
const FUERA = 'M50 3l40 16v44c0 22-18 36-40 42C28 99 10 85 10 63V19z'
const DENTRO = 'M50 9l34 14v40c0 18-15 30-34 36C31 93 16 81 16 63V23z'

export function EscudoDorado({ dibujo, tam = 62, datos, liso = false }: { /** El dibujo del Dorado; sin él (o null), «?»: aún no se ha encontrado. */ dibujo?: string | null; tam?: number; datos?: Record<string, string>; /** (V111j) El escudo dorado entero y SIN dibujo ni «?» (el aviso «Tu primer día» no enseña cuáles son: son secretos). */ liso?: boolean }) {
  const u = `esc${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const trazos = dibujo ? DIBUJOS_DE_DORADOS[dibujo] : null
  const hallado = Boolean(trazos) || liso
  return (
    <svg width={tam} height={Math.round(tam * 1.08)} viewBox="0 0 100 108" aria-hidden="true" data-escudo-dorado={hallado ? dibujo! : 'oculto'} style={{ display: 'block', flex: 'none', ...(hallado ? {} : { opacity: 0.55, filter: 'grayscale(1) brightness(1.05) contrast(.8)' }) }} {...datos}>
      <defs>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={hallado ? '#FFF0B8' : '#9A9484'} /><stop offset=".5" stopColor={hallado ? '#D9AE52' : '#6E695C'} /><stop offset="1" stopColor={hallado ? '#96702A' : '#4A463C'} /></linearGradient>
        <radialGradient id={`${u}b`} cx=".5" cy=".3" r=".9"><stop offset="0" stopColor={hallado ? '#5A4220' : '#3A3830'} /><stop offset="1" stopColor={hallado ? '#24190A' : '#1E1D1A'} /></radialGradient>
      </defs>
      <path d={FUERA} fill={`url(#${u}r)`} />
      <path d={DENTRO} fill={`url(#${u}b)`} />
      {trazos ? (
        <g fill="none" stroke="#F3D88F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" transform="translate(5 4) scale(.9)" dangerouslySetInnerHTML={{ __html: trazos }} />
      ) : liso ? null : (
        <text x="50" y="66" textAnchor="middle" fontFamily="Georgia, serif" fontSize="42" fill="rgba(255,253,248,.4)">?</text>
      )}
    </svg>
  )
}

/** El símbolo de cada colección oculta por su id («dorados_roma»). Un destino nuevo añade aquí el suyo (y en sus datos, `dorados.simbolo`). */
const SIMBOLO_DE: Record<string, string> = { dorados_roma: 'laurel', dorados_lanzarote: 'volcan' }
export const simboloDeColeccionDorada = (id: string): string => SIMBOLO_DE[id] ?? 'laurel'

const ESTRELLA = 'M50 38l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z'
const HOJA = 'M-12 0C-6 -6 6 -6 12 0C6 6 -6 6 -12 0Z'
const CINTA = 'M120 206L96 222L106 208L90 200L112 198ZM120 206L144 222L134 208L150 200L128 198Z'

function hojasDelLaurel() {
  const hojas: { tf: string; clara: boolean }[] = []
  const cx = 120
  const cy = 112
  const R = 92
  for (const [d, a0, a1] of [[1, 100, 262], [-1, 80, -82]]) {
    const n = 11
    for (let i = 0; i < n; i++) {
      const th = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180
      const x = cx + R * Math.cos(th)
      const y = cy + R * Math.sin(th)
      const tan = (th * 180) / Math.PI + (d === 1 ? 90 : -90)
      ;[[-1, 26], [1, -26]].forEach(([lado, giro], k) => {
        const nx = Math.cos(th) * lado * 5
        const ny = Math.sin(th) * lado * 5
        const sc = 0.8 + 0.5 * Math.sin((Math.PI * (i + 1)) / (n + 1))
        hojas.push({ tf: `translate(${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}) rotate(${(tan + giro).toFixed(1)}) scale(${sc.toFixed(2)})`, clara: (i + k) % 2 === 1 })
      })
    }
  }
  return hojas
}
const HOJAS = hojasDelLaurel()

const ESCUDOS: Record<'laurel' | 'volcan', { x: number[]; t: number[]; r: number[]; sc: number }> = {
  laurel: { x: [58, 89, 120, 151, 182], t: [130, 120, 116, 120, 130], r: [-10, -5, 0, 5, 10], sc: 0.32 },
  volcan: { x: [52, 86, 120, 154, 188], t: [146, 152, 154, 152, 146], r: [-6, -3, 0, 3, 6], sc: 0.34 },
}

const ESTILOS = '@keyframes doradoCae{0%{opacity:0;transform:translateY(-70px) scale(1.25)}65%{opacity:1}100%{opacity:1;transform:none}}@keyframes doradoGira{to{transform:rotate(360deg)}}@keyframes doradoRayo{0%,100%{opacity:.45}50%{opacity:1}}@media (prefers-reduced-motion: reduce){[data-simbolo-dorado] *{animation:none!important;opacity:1}}'

export function SimboloDorado({ simbolo, tam = 240, encendidos = 5, rayos = false, entran = false }: { simbolo: string; tam?: number; /** Cuántos de los cinco escudos van encendidos (de izquierda a derecha). */ encendidos?: number; rayos?: boolean; /** Los escudos caen uno a uno. */ entran?: boolean }) {
  const u = `sim${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const tipo = simbolo === 'volcan' ? 'volcan' : 'laurel'
  const pos = ESCUDOS[tipo]
  const url = (n: string) => `url(#${u}${n})`
  return (
    <svg width={tam} height={tam} viewBox="0 0 240 240" aria-hidden="true" data-simbolo-dorado={tipo} style={{ display: 'block', overflow: 'visible', flex: 'none' }}>
      <style>{ESTILOS}</style>
      <defs>
        <linearGradient id={`${u}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFBEA" /><stop offset=".38" stopColor="#F3D98F" /><stop offset=".7" stopColor="#D9A93E" /><stop offset="1" stopColor="#A57420" /></linearGradient>
        <linearGradient id={`${u}c2`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF3CC" /><stop offset=".5" stopColor="#E7BE62" /><stop offset="1" stopColor="#B4812A" /></linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF0B8" /><stop offset=".5" stopColor="#D9AE52" /><stop offset="1" stopColor="#8A6420" /></linearGradient>
        <linearGradient id={`${u}n`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E4E1DA" /><stop offset="1" stopColor="#8E8A80" /></linearGradient>
        <radialGradient id={`${u}h`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#FFE9A0" stopOpacity=".9" /><stop offset="1" stopColor="#FFE9A0" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="120" cy="226" rx="84" ry="8" fill="rgba(0,0,0,.3)" />
      {rayos && (
        <g style={{ animation: 'doradoRayo 2.4s ease-in-out infinite' }}>
          <ellipse cx="120" cy="112" rx="112" ry="100" fill={url('h')} />
        </g>
      )}
      {tipo === 'laurel' ? (
        <g>
          <g dangerouslySetInnerHTML={{ __html: CIUDAD_DEL_LAUREL }} />
          <path d={CINTA} fill={url('c2')} stroke="#fff" strokeOpacity=".85" strokeWidth="1.6" strokeLinejoin="round" />
          {HOJAS.map((h, i) => (
            <g key={i} transform={h.tf}>
              <path d={HOJA} fill={url(h.clara ? 'c' : 'c2')} stroke="#fff" strokeOpacity=".9" strokeWidth="1.3" />
              <path d="M-12 0C-6 -6 6 -6 12 0L-12 0Z" fill="#fff" opacity=".35" />
              <path d="M-9 0H9" stroke="#8A5C16" strokeWidth=".9" opacity=".55" />
            </g>
          ))}
          <path d="M120 204Q118 218 108 226M120 204Q122 218 132 226" fill="none" stroke="#A57420" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g dangerouslySetInnerHTML={{ __html: VOLCAN.replace(/__u__/g, u) }} />
      )}
      {pos.x.map((x, j) => {
        const si = j < encendidos
        return (
          <g key={j} style={entran ? { opacity: 0, animation: `doradoCae .8s ${(0.2 + j * 0.4).toFixed(2)}s cubic-bezier(.2,.8,.3,1) both` } : undefined}>
            <g transform={`translate(${x} ${pos.t[j]}) rotate(${pos.r[j]}) translate(-${(50 * pos.sc).toFixed(1)} 0) scale(${pos.sc})`}>
              <path d={FUERA} fill={url(si ? 'g' : 'n')} stroke="rgba(255,248,220,.95)" strokeWidth="2.6" />
              <path d="M50 3l40 16v44c0 22-18 36-40 42z" fill="#7A5214" opacity=".2" />
              <path d="M50 12l32 13v38c0 16-14 27-32 33C32 90 18 79 18 63V25z" fill={si ? '#2A1D0A' : '#5E5B55'} />
              <path d={ESTRELLA} fill={si ? '#F3D88F' : '#B8B4AA'} />
              <path d="M14 20L50 6L50 40L14 36Z" fill="#fff" opacity=".3" />
            </g>
          </g>
        )
      })}
    </svg>
  )
}
