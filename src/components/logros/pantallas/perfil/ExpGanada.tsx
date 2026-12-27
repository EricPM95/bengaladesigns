import '../../../../../shared/textos/idiomas/es/perfil.exp.js'
import '../../../../../shared/textos/idiomas/es/perfil.exp_ganada.js'
import { t as tx } from '../../../../../shared/textos/index.js'
import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { ResumenDeExp } from './api'
import { InicialEnMarco, MarcoDeRango } from './MarcoDeRango'
import { entre, miles, movimientoReducido, suave } from './util'
import { useReloj } from './useReloj'
import { TarjetaDeAbajo, useIrseSola, useTurnoDeTarjeta, Z_TARJETA } from '../../../ui/TarjetaDeAbajo'
import { Trazo } from '../../visto/trazos'

/**
 * LA EXP GANADA (V112c §5, Design «Experiencia-EXP» y la captura 11; sustituye a la tarjeta oscura de E1/E2 de la 8C2). Sale la ÚLTIMA, después de todo lo ganado en una parada: la pantalla de detrás se oscurece un poco y
 * abajo entra la tarjeta pequeña (`TarjetaDeAbajo`, la misma de la gema): la insignia de nivel del viajero (su marco de rango, el de siempre), «+120 EXP» en dorado, «Explorador · nivel 4», «850 / 1.000» y la barra
 * que se llena con brillo. Si SUBE DE NIVEL, la insignia cambia a la nueva con un destello, «¡Nivel 5!» y el rango («Trotamundos»), y «+120 EXP» pasa a la derecha. Unos 4 s: baja, se va sola y vuelve la luz.
 * Al tocarla (o su flecha «›») se abre `ExpYNivel` (la misma EXP en grande, a pantalla completa con fondo de mármol): `onGrande`. Si se toca, la tarjeta deja de irse sola.
 * Todos los números salen de lo que manda el servidor (`antes`, `despues`). Con «reducir movimiento»: ya puesta, sin deslizarse ni contar, y se va sola a los 3 s.
 *
 * Props: ganada, antes, despues (`ResumenDeExp`), onFin (al irse), onGrande (al tocarla), inicial (la letra del marco).
 */
export const DURACION_EXP_GANADA = 4000
const DURACION_SUBE = 4800
const DURACION_QUIETA = 3000
const ORO_TEXTO = '#A9782A'

/** «Explorador · nivel 4»; en la Leyenda, con sus estrellas: «Leyenda ★3». */
export const rangoYNivel = (e: Pick<ResumenDeExp, 'nivel' | 'rango' | 'leyenda_estrellas'>): string => (e.leyenda_estrellas > 0 ? `${e.rango} ★${e.leyenda_estrellas}` : `${e.rango} · nivel ${e.nivel}`)

/** Cuánto dura la tarjeta de EXP antes de irse sola (ms). */
export const duracionDeLaExp = (sube: boolean, quieto: boolean): number => (quieto ? DURACION_QUIETA : sube ? DURACION_SUBE : DURACION_EXP_GANADA)

export function ExpGanada({ ganada, antes, despues, onFin, onGrande, inicial = 'V', z = Z_TARJETA }: { ganada: number; antes: ResumenDeExp; despues: ResumenDeExp; onFin?: () => void; onGrande?: () => void; inicial?: string; z?: number }): ReactNode {
  const quieto = movimientoReducido()
  const sube = despues.nivel > antes.nivel || despues.rango_ix > antes.rango_ix
  const toca = useTurnoDeTarjeta()
  const [tocada, setTocada] = useState(false)
  const ms = duracionDeLaExp(sube, quieto)
  const { saliendo } = useIrseSola(ms, () => onFin?.(), tocada || !toca)
  const abrir = () => {
    setTocada(true)
    onGrande?.()
  }
  return (
    <>
      {/* Detrás, la pantalla se oscurece un poco mientras la tarjeta está; al irse, vuelve la luz. */}
      {toca &&
        createPortal(
          <div aria-hidden="true" data-exp-oscuro style={{ position: 'fixed', inset: 0, zIndex: z - 1, background: 'rgba(24,18,10,.40)', pointerEvents: 'none', opacity: saliendo ? 0 : 1, transition: quieto ? 'none' : 'opacity .3s ease', animation: quieto ? 'none' : 'expOscuroEntra .3s ease both' }}>
            <style>{'@keyframes expOscuroEntra{from{opacity:0}to{opacity:1}}'}</style>
          </div>,
          document.body,
        )}
      <TarjetaDeAbajo z={z} toca={toca} etiqueta={tx('perfil.exp_ganada.exp', { ganada: miles(ganada) })} datos={{ 'data-exp-ganada': '1' }} saliendo={saliendo} alTocar={onGrande ? abrir : undefined}>
        <CuerpoDeExp ganada={ganada} antes={antes} despues={despues} sube={sube} quieto={quieto} inicial={inicial} conFlecha={Boolean(onGrande)} />
      </TarjetaDeAbajo>
    </>
  )
}

function CuerpoDeExp({ ganada, antes, despues, sube, quieto, inicial, conFlecha }: { ganada: number; antes: ResumenDeExp; despues: ResumenDeExp; sube: boolean; quieto: boolean; inicial: string; conFlecha: boolean }): ReactNode {
  // Con reducir movimiento el reloj se queda en el instante en que todo ya está puesto y la tarjeta aún se ve.
  const t = useReloj(quieto ? 3200 : 4800, quieto)
  const max = antes.exp_para_siguiente
  const hasta = sube ? max : despues.exp_en_nivel
  const llena = suave(entre(t, 350, 1750))
  const lleno = Math.min(max, antes.exp_en_nivel + (hasta - antes.exp_en_nivel) * llena)
  // Al subir de nivel: la insignia pasa de la vieja a la nueva con un destello (2,1 a 3,0 s) y la barra empieza la del nivel nuevo.
  const cambio = sube ? suave(entre(t, 2100, 2800)) : 0
  const destello = sube ? Math.sin(Math.PI * entre(t, 2000, 3100)) : 0
  const yaNuevo = sube && t >= 2450
  const marcoNuevo = (
    <MarcoDeRango rango={despues.rango_ix} estrellas={despues.estrellas} leyenda={despues.leyenda_estrellas} tam={62}>
      <InicialEnMarco letra={inicial} tam={62} />
    </MarcoDeRango>
  )
  const marcoViejo = (
    <MarcoDeRango rango={antes.rango_ix} estrellas={antes.estrellas} leyenda={antes.leyenda_estrellas} tam={62}>
      <InicialEnMarco letra={inicial} tam={62} />
    </MarcoDeRango>
  )
  const pctNuevo = despues.exp_para_siguiente > 0 ? (despues.exp_en_nivel / despues.exp_para_siguiente) * 100 : 0
  const ancho = yaNuevo ? pctNuevo * suave(entre(t, 2600, 3500)) : max > 0 ? (lleno / max) * 100 : 0
  const numero = yaNuevo ? despues.exp_en_nivel * suave(entre(t, 2600, 3500)) : lleno
  return (
    <div data-exp-cuerpo className="relative flex items-center" style={{ gap: 12, padding: '12px 10px 12px 12px', minHeight: 92 }}>
      {/* El brillo que recorre la tarjeta mientras la barra se llena. */}
      <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '34%', background: 'linear-gradient(100deg,transparent,rgba(255,244,210,.55),transparent)', transform: `translateX(${(-120 + 440 * entre(t, 600, 1600)).toFixed(0)}%)`, pointerEvents: 'none', opacity: quieto ? 0 : 1 }} />
      {/* La insignia de nivel: centrada en su hueco, que nunca se sale de la tarjeta. */}
      <span data-exp-insignia className="relative flex flex-none items-center justify-center overflow-hidden" style={{ width: 72, height: 76 }}>
        <span style={{ position: 'absolute', left: '50%', top: '50%', width: 62, height: 68, marginLeft: -31, marginTop: -34, opacity: quieto ? (sube ? 0 : 1) : 1 - cambio }}>{sube ? marcoViejo : marcoNuevo}</span>
        {sube && <span style={{ position: 'absolute', left: '50%', top: '50%', width: 62, height: 68, marginLeft: -31, marginTop: -34, opacity: quieto ? 1 : cambio }}>{marcoNuevo}</span>}
        {sube && !quieto && <span aria-hidden="true" data-exp-destello style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 46%,rgba(255,244,190,.95),rgba(255,214,120,.45) 38%,transparent 68%)', opacity: destello, transform: `scale(${(0.7 + 0.5 * destello).toFixed(2)})`, pointerEvents: 'none' }} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 4 }}>
        <span className="flex items-baseline justify-between" style={{ gap: 8 }}>
          {yaNuevo || (quieto && sube) ? (
            <b data-exp-sube style={{ font: "800 23px/1 'Geist'", color: ORO_TEXTO, letterSpacing: '-.01em' }}>{tx('perfil.exp_ganada.nivel', { nivel: despues.nivel })}</b>
          ) : (
            <b data-exp-mas style={{ font: "800 23px/1 'Geist'", color: ORO_TEXTO, letterSpacing: '-.01em' }}>{tx('perfil.exp.mas', { exp: miles(ganada) })}</b>
          )}
          {yaNuevo || (quieto && sube) ? (
            <span style={{ font: "700 11.5px 'Geist Mono',monospace", color: ORO_TEXTO, whiteSpace: 'nowrap' }}>{tx('perfil.exp.mas', { exp: miles(ganada) })}</span>
          ) : (
            <span data-exp-numero style={{ font: "700 11.5px 'Geist Mono',monospace", color: ORO_TEXTO, whiteSpace: 'nowrap' }}>
              {miles(numero)} / {miles(max)}
            </span>
          )}
        </span>
        <span data-exp-nivel style={{ font: "400 17px/1.1 'Instrument Serif',serif", color: '#1C2230' }}>
          {yaNuevo || (quieto && sube) ? despues.rango : rangoYNivel(antes)}
        </span>
        <span style={{ height: 7, borderRadius: 7, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
          <span data-exp-barra style={{ display: 'block', height: '100%', width: `${Math.max(0, Math.min(100, quieto && sube ? pctNuevo : ancho)).toFixed(1)}%`, borderRadius: 7, background: 'linear-gradient(90deg,#C9962F,#F3D88F 70%,#FFF1B8)' }} />
        </span>
      </span>
      {conFlecha && (
        <span aria-hidden="true" data-exp-flecha className="flex flex-none items-center justify-center" style={{ width: 24, height: 28, color: ORO_TEXTO }}>
          <Trazo d="M9 6l6 6-6 6" tam={18} grosor={2.2} />
        </span>
      )}
    </div>
  )
}

