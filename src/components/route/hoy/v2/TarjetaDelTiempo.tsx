import { useEffect, useRef } from 'react'
import { sonar } from '../../../../lib/sonidos'
import { BOTON_CLARO } from '../../../ui/botonesOro'
import { CruzDeAviso } from './AvisosHoy'

/**
 * (V93b §4; Design «Avisos del tiempo») EL AVISO DEL TIEMPO DEL COMPAÑERO: lluvia, nubes y viento, cada uno con su ambiente suave y una animación pequeña (gotas que caen, nubes que pasan, líneas
 * de viento), el icono DENTRO de la tarjeta, un solo botón claro y una X pequeña arriba a la derecha (nunca «Ahora no»). El comportamiento es el de siempre: la X (o deslizarla hacia arriba) lo
 * cierra por ese día. Con «reducir movimiento» no se mueve nada (index.css). Suena una vez, al salir por primera vez (tarjetas del estudio de sonidos; sonido provisional).
 */
export type TipoDeTiempo = 'lluvia' | 'nubes' | 'viento'

const ICONOS_DEL_TIEMPO: Record<TipoDeTiempo, string> = {
  lluvia: 'M7 14a4 4 0 0 1 0-8 5 5 0 0 1 9.5 1A3.5 3.5 0 0 1 16 14zM8 17l-1 3M12 17l-1 3M16 17l-1 3',
  nubes: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 9.5 1A3.5 3.5 0 0 1 16 18z',
  viento: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8',
}
const AMBIENTE: Record<TipoDeTiempo, { fondo: string; borde: string }> = {
  lluvia: { fondo: 'linear-gradient(180deg,#C7D1DC,#E6EBF1)', borde: 'rgba(80,104,132,.28)' },
  nubes: { fondo: 'linear-gradient(180deg,#CBD5E1,#EDF0F5)', borde: 'rgba(80,104,132,.28)' },
  viento: { fondo: 'linear-gradient(180deg,#EDF5EA,#DCE8DA)', borde: 'rgba(90,130,90,.3)' },
}
/** [izquierda %, arriba px, retraso s, duración s] */
const GOTAS: [number, number, number, number][] = [[6, 28, 0, 1.5], [14, 74, 0.7, 1.7], [27, 40, 1.1, 1.4], [39, 96, 0.3, 1.6], [52, 54, 0.9, 1.5], [66, 22, 0.2, 1.8], [74, 84, 1.3, 1.5], [83, 36, 0.5, 1.6], [92, 66, 1, 1.4]]

function Nube({ izquierda, arriba, ancho, color, retraso }: { izquierda: string; arriba: number; ancho: number; color: string; retraso: number }) {
  return <span className="tiempo-nube absolute block rounded-full" style={{ left: izquierda, top: arriba, width: ancho, height: ancho * 0.42, background: `radial-gradient(ellipse at 50% 60%,${color} 0%,${color} 38%,transparent 72%)`, filter: 'blur(3px)', animationDelay: `${retraso}s` }} />
}

function Ambiente({ tipo }: { tipo: TipoDeTiempo }) {
  return (
    <span aria-hidden="true" data-tiempo-ambiente={tipo} className="pointer-events-none absolute inset-0 overflow-hidden">
      {tipo === 'lluvia' && (
        <>
          <Nube izquierda="-12%" arriba={-34} ancho={200} color="rgba(96,116,140,.62)" retraso={0} />
          <Nube izquierda="48%" arriba={-42} ancho={240} color="rgba(86,106,130,.58)" retraso={-4} />
          {GOTAS.map(([x, y, d, t]) => (
            <span key={`${x}-${y}`} data-tiempo-gota className="tiempo-gota absolute block rounded-full" style={{ left: `${x}%`, top: y, width: 1.5, height: 15, background: 'linear-gradient(180deg,rgba(70,100,136,0),rgba(70,100,136,.75))', animationDelay: `${d}s`, animationDuration: `${t}s` }} />
          ))}
        </>
      )}
      {tipo === 'nubes' && (
        <>
          <svg viewBox="0 0 340 60" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[52px] w-full">
            <path d="M0 48L60 26l40 14 55-34 52 30 46-12 87 24v12H0z" fill="rgba(110,128,150,.34)" />
            <path d="M0 60V50l80-12 62 14 70-20 58 18 70-8v18z" fill="rgba(96,114,136,.45)" />
          </svg>
          <Nube izquierda="6%" arriba={6} ancho={150} color="rgba(255,255,255,.92)" retraso={0} />
          <Nube izquierda="55%" arriba={26} ancho={130} color="rgba(255,255,255,.85)" retraso={-5} />
          <Nube izquierda="28%" arriba={112} ancho={170} color="rgba(255,255,255,.65)" retraso={-9} />
        </>
      )}
      {tipo === 'viento' && (
        <svg viewBox="0 0 340 190" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" fill="none" strokeLinecap="round">
          <path className="tiempo-racha" d="M150 40C200 28 240 30 288 28" stroke="rgba(88,128,92,.5)" strokeWidth="1.6" />
          <path className="tiempo-racha" style={{ animationDelay: '-1.2s' }} d="M-10 122C50 114 96 138 150 128" stroke="rgba(88,128,92,.42)" strokeWidth="1.6" />
          <path className="tiempo-racha" style={{ animationDelay: '-2.1s' }} d="M214 118C262 104 300 116 350 124" stroke="rgba(88,128,92,.45)" strokeWidth="1.6" />
          <path className="tiempo-hoja" d="M246 52c5-2 9 2 7 8-5 1-8-2-7-8z" fill="rgba(104,148,84,.75)" />
          <path className="tiempo-hoja" style={{ animationDelay: '-1.6s' }} d="M136 76c6-6 11-4 12 0-4 5-9 5-12 0z" fill="rgba(104,148,84,.65)" />
        </svg>
      )}
    </span>
  )
}

export function TarjetaDelTiempo({ tipo, titulo, texto, boton, onCerrar, datos, sonarClave = null }: { tipo: TipoDeTiempo; titulo: string; texto: string; boton?: { texto: string; onClick: () => void; datos?: Record<string, string> }; onCerrar?: () => void; datos?: Record<string, string>; /** Con una clave (viaje, día y aviso), suena la primera vez que sale; sin ella (el estudio), no. */ sonarClave?: string | null }) {
  const inicio = useRef<number | null>(null)
  useEffect(() => {
    if (!sonarClave) return
    const k = `trazo:tiempo:sonado:${sonarClave}`
    try {
      if (window.localStorage.getItem(k) === '1') return
      window.localStorage.setItem(k, '1')
    } catch {
      return
    }
    void sonar(`tiempo_${tipo}`)
  }, [sonarClave, tipo])
  const a = AMBIENTE[tipo]
  return (
    <div
      data-tiempo-tarjeta={tipo}
      {...datos}
      onTouchStart={(e) => {
        inicio.current = e.touches[0].clientY
      }}
      onTouchEnd={(e) => {
        const y = inicio.current
        inicio.current = null
        if (y != null && e.changedTouches[0].clientY - y < -30) onCerrar?.()
      }}
      className="relative flex flex-none flex-col gap-3 overflow-hidden rounded-[22px] px-4 pb-4 pt-3.5"
      style={{ background: a.fondo, border: `1px solid ${a.borde}`, boxShadow: '0 12px 22px -16px rgba(40,56,80,.6)', color: '#1C2230' }}
    >
      <Ambiente tipo={tipo} />
      <span className="relative flex items-center gap-2.5">
        <span className="flex h-[42px] w-[42px] flex-none items-center justify-center rounded-full" style={{ background: '#FFFDF8', border: '1px solid #B58A2E' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#5A3E0C" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICONOS_DEL_TIEMPO[tipo]} />
          </svg>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.15em', color: '#6F4E37' }}>TU COMPAÑERO</span>
          <b data-hoy-aviso-titulo className="text-[14.5px] leading-[1.25]">{titulo}</b>
        </span>
        {onCerrar && (
          <span data-tiempo-cerrar className="flex flex-none self-start">
            <CruzDeAviso onClick={onCerrar} />
          </span>
        )}
      </span>
      <span data-tiempo-texto className="relative" style={{ font: "400 19px/1.28 'Instrument Serif',serif", textWrap: 'pretty' as never }}>{texto}</span>
      {boton && (
        <button type="button" onClick={boton.onClick} {...boton.datos} className="relative flex h-11 flex-none items-center self-start rounded-xl px-4 text-[13.5px] font-bold" style={BOTON_CLARO}>
          {boton.texto}
        </button>
      )}
    </div>
  )
}

/**
 * (V94b §4; Design «HOY horas de calor», C1) EL BLOQUE DEL SOL: el ambiente cálido de los avisos del tiempo, la frase del compañero, un botón claro y la X. Sin título ni etiqueta (como el dibujo).
 * Su sonido es el suave de los mensajes del compañero (lo pone la zona de avisos).
 */
export function TarjetaDelCalor({ frase, boton, onCerrar, datos }: { frase: string; boton: { texto: string; onClick: () => void; datos?: Record<string, string> }; onCerrar: () => void; datos?: Record<string, string> }) {
  const inicio = useRef<number | null>(null)
  return (
    <div
      data-tiempo-tarjeta="calor"
      {...datos}
      onTouchStart={(e) => {
        inicio.current = e.touches[0].clientY
      }}
      onTouchEnd={(e) => {
        const y = inicio.current
        inicio.current = null
        if (y != null && e.changedTouches[0].clientY - y < -30) onCerrar()
      }}
      className="relative flex flex-none flex-col gap-3 overflow-hidden rounded-[22px] px-4 pb-4 pt-3.5"
      style={{ background: 'linear-gradient(180deg,#FFEFC9,#FCD08E)', border: '1px solid rgba(196,128,40,.35)', boxShadow: '0 12px 22px -16px rgba(150,90,20,.6)', color: '#1C2230' }}
    >
      <span aria-hidden="true" data-tiempo-ambiente="calor" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="tiempo-sol absolute block rounded-full" style={{ right: 14, top: -26, width: 130, height: 130, background: 'radial-gradient(circle,#FFFDF2 0%,rgba(255,226,150,.95) 22%,rgba(255,180,80,.45) 46%,transparent 70%)' }} />
        <svg viewBox="0 0 340 22" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-[18px] w-full">
          <path d="M0 12C60 2 110 20 170 12S280 2 340 12V22H0z" fill="rgba(240,150,70,.28)" />
        </svg>
      </span>
      <span className="relative flex items-start gap-2">
        <span data-tiempo-texto className="min-w-0 flex-1" style={{ font: "400 19px/1.28 'Instrument Serif',serif", textWrap: 'pretty' as never }}>{frase}</span>
        <span data-tiempo-cerrar className="flex flex-none">
          <CruzDeAviso onClick={onCerrar} />
        </span>
      </span>
      <button type="button" onClick={boton.onClick} {...boton.datos} className="relative flex h-11 flex-none items-center self-start rounded-xl px-4 text-[13.5px] font-bold" style={BOTON_CLARO}>
        {boton.texto}
      </button>
    </div>
  )
}
