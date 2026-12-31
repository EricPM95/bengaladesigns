import type { CSSProperties } from 'react'
import { ESTILO_ANADELA } from './BotonesDeReserva'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { CandadoRedondo } from '../../pase/Candado'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { Icono } from '../../ui/Icono'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { BotonCodigoDeEntrada } from './EntradaConBillete'
import type { Stop } from '../../../lib/types'
import { useFotoDeLaEntrada } from './ReservaPlegable'
import { CarasPequenas } from './ReservaEnGrupo'
import type { Persona } from '../../../store/useViajeCompartido'
import { contraer, elSitio } from '../../../lib/articulos'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { TARJETA_BLANCA } from './PiezasDesignReservas'

/**
 * (10S6) Las tarjetas del bloque «Entradas y Free Tour», exactamente como Design `Piezas/Entradas Lista` (L1 y L2):
 * «Por reservar» (miniatura con la entrada, «En tu ruta · Jueves 26», nombre, [Reservar entrada] y «¿Ya la tienes? Añádela») y
 * «Reservada» (borde verde, ✓ en la miniatura, día entero · hora · precio y «Cambiar»). Sin el botón del código (llega con el billete de las entradas).
 */

const VERDE = '#2B7F45'
const ORO = '#B58A2E'

/** El rótulo de cada parte: «RESERVADAS · 2», «POR RESERVAR · 3». */
export const ROTULO: CSSProperties = { font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#6F4E37', textTransform: 'uppercase' }

/** El color de la miniatura, estable por nombre (la foto del sitio no está en los datos de la entrada). */
function tono(nombre: string): number {
  let h = 0
  for (const c of nombre) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

function Miniatura({ nombre, lado, parada, ciudad = '', freeTour = false, fotoFija, children }: { fotoFija?: string | null; nombre: string; lado?: number; parada?: Stop | null; ciudad?: string; freeTour?: boolean; children: React.ReactNode }) {
  const h = tono(nombre)
  const deLaParada = useFotoDeLaEntrada(parada, nombre, ciudad, freeTour)
  const foto = fotoFija || deLaParada
  return (
    <span className="relative block flex-none" style={lado ? undefined : { alignSelf: 'stretch' }}>
      <span
        data-miniatura-entrada={foto ? 'foto' : 'degradado'}
        className="relative block flex-none overflow-hidden"
        style={{ width: lado ?? 82, height: lado ?? '100%', minHeight: lado ?? 96, borderRadius: 16, background: `linear-gradient(150deg,oklch(0.72 0.07 ${h}),oklch(0.46 0.06 ${(h + 25) % 360}))` }}
      >
        {foto ? <ImagenConFundido src={foto} fondo="transparent" loading="lazy" /> : <span className="absolute inset-0" style={{ background: 'repeating-linear-gradient(135deg,rgba(255,255,255,.1) 0 2px,transparent 2px 12px)' }} />}
      </span>
      {children}
    </span>
  )
}

export function TarjetaReservada({ etiqueta, name, meta, nota, onChange, parada, ciudad, freeTour, onCodigo }: { etiqueta: string; name: string; meta: string; nota?: string; onChange?: () => void; parada?: Stop | null; ciudad?: string; freeTour?: boolean; /** (10S7 §4) El botón del código (el cuadradito de la derecha): solo si esa entrada tiene su billete. */ onCodigo?: () => void }) {
  return (
    <div data-entrada-color="verde" data-tarjeta-reservada className="flex items-center gap-3 rounded-[22px] bg-[#FFFDF8] p-2.5" style={{ border: `1.5px solid ${VERDE}` }}>
      <Miniatura nombre={name} lado={64} parada={parada} ciudad={ciudad} freeTour={freeTour}>
        <span className="absolute flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ right: -5, bottom: -5, background: VERDE, border: '2px solid #FFFDF8' }} aria-hidden="true">
          <Icono nombre="hecho" size={13} grosor={3} style={{ color: '#fff' }} />
        </span>
      </Miniatura>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.12em', color: VERDE, textTransform: 'uppercase' }}>{etiqueta}</span>
        <span className="[overflow-wrap:anywhere]" style={{ font: "400 21px/1.05 'Instrument Serif',serif" }}>
          {name}
        </span>
        <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.62)' }}>{meta}</span>
        {nota && (
          <span data-nota-reserva className="text-[12px] leading-snug text-text/60">
            {nota}
          </span>
        )}
      </div>
      {(onChange || onCodigo) && (
        <div className={onCodigo ? 'flex flex-none flex-col items-end gap-2' : 'flex-none self-start'}>
          {onCodigo && <BotonCodigoDeEntrada onClick={onCodigo} />}
          {onChange && (
            <button type="button" onClick={onChange} className="zona-toque px-1 py-1 text-ink underline underline-offset-[3px]" style={{ font: "italic 400 16px 'Instrument Serif',serif" }}>
              Cambiar
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function TarjetaPorReservar({
  eyebrow,
  name,
  buyLabel,
  onBuy,
  onAdd,
  nota,
  delGrupo = false,
  freeTour = false,
  parada,
  ciudad,
  onPorFuera,
  yaLaTengo = false,
  onSubir,
  entran,
  verbo = 'entran',
  foto,
}: {
  /** (V129z §1) En excursiones: «Ya salen a las …». */
  verbo?: 'entran' | 'salen'
  /** La foto de la excursión (no tiene parada). */
  foto?: string | null
  /** (V120e) Quienes ya tienen esta entrada, por hora: «(E)(A)(L) Ya entran a las 09:00». */
  entran?: { hora: string; gente: Persona[] }[]
  /** (V113g) La línea discreta de abajo «Solo la veré por fuera»; sin ella (museos que solo se ven por dentro), no sale. */
  onPorFuera?: () => void
  /** (V113g) «Ya las tienes»: sin día ni hora todavía. En vez de [Reservar entrada], [Añadir entrada] (gratis: pone el día y la hora) y [Subir entrada] (el documento, con candado sin pase). */
  yaLaTengo?: boolean
  /** Sin archivo, va sin pase (abre el pase). */
  onSubir?: (archivo: File) => void
  parada?: Stop | null
  ciudad?: string
  eyebrow: string
  name: string
  buyLabel: string
  onBuy: () => void
  onAdd: () => void
  nota?: string
  delGrupo?: boolean
  freeTour?: boolean
}) {
  // (V129f) Sin pase, «Ya las tienes» lleva un solo botón: [Añadir entrada], que abre la hoja (día, hora y los QR, gratis).
  const pase = usePaseParaDocumentos()
  return (
    <div
      data-entrada-color={yaLaTengo ? 'tengo' : delGrupo ? 'grupo' : 'falta'}
      data-tarjeta-por-reservar={yaLaTengo ? 'tengo' : 'falta'}
      className="flex flex-col gap-2 rounded-[20px] p-2.5"
      style={delGrupo ? { ...TARJETA_BLANCA, border: '1.5px solid rgba(233,199,122,.7)' } : TARJETA_BLANCA}
    >
      <div className="flex gap-3">
      <Miniatura nombre={name} parada={parada} ciudad={ciudad} freeTour={freeTour} fotoFija={foto}>
        <span className="absolute flex h-[26px] w-[26px] items-center justify-center rounded-full" style={{ left: 6, top: 6, background: '#1C2230', border: `1.5px solid ${ORO}` }} aria-hidden="true">
          <Icono nombre={freeTour ? 'free' : 'reservas'} size={13} style={{ color: '#F3D88F' }} />
        </span>
      </Miniatura>
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-0.5 pr-0.5">
        <span className="flex flex-col gap-[3px]">
          <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.12em', color: 'rgba(28,34,48,.5)', textTransform: 'uppercase' }}>{eyebrow}</span>
          <span data-entrada-nombre className="[overflow-wrap:anywhere]" style={{ font: "400 22px/1.05 'Instrument Serif',serif" }}>
            {name}
          </span>
          {nota && <span className="text-[11.5px] leading-snug text-text/60">{nota}</span>}
        </span>
        {yaLaTengo ? (
          <div className="flex items-center gap-2" data-ya-la-tengo-botones>
            <button type="button" onClick={onAdd} data-anadir-entrada className="zona-toque flex h-[46px] min-w-0 flex-1 items-center justify-center rounded-[13px] px-1 text-center active:scale-[.98]" style={{ ...BOTON_CLARO, font: "700 13px/1.1 'Geist'" }}>
              Añadir entrada
            </button>
            {onSubir && pase !== 'pendiente' && (
              // (V133b §2) El atajo del pase: con él, sube y se rellena solo; sin él, abre el pase.
              <label className="zona-toque relative flex h-[46px] min-w-0 flex-1 cursor-pointer items-center justify-center rounded-[13px] px-1 text-center active:scale-[.98]" style={{ ...BOTON_CLARO, font: "700 13px/1.1 'Geist'" }} data-billete-anadir="subir-entrada-tengo" data-anadir-doc="subir-entrada-tengo" data-con-candado={pase === 'sin' ? '1' : '0'}>
                Subir entrada
                {pase === 'sin' && <CandadoRedondo esquina />}
                {pase === 'sin' ? (
                  <button type="button" aria-label="Subir entrada" className="absolute inset-0 border-none bg-transparent" onClick={() => abrirAvisoPase('documento_entrada')} />
                ) : (
                  <input type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onSubir(f) }} />
                )}
              </label>
            )}
          </div>
        ) : (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBuy}
            data-reservar={delGrupo ? 'grupo' : 'claro'}
            className="zona-toque flex h-[46px] min-w-0 flex-1 items-center justify-center rounded-[13px] px-1 text-center active:scale-[.98]"
            style={
              delGrupo
                ? { background: '#1C2230', color: '#F3D88F', boxShadow: 'inset 0 0 0 1.2px rgba(233,199,122,.6)', font: "700 13px/1.1 'Geist'" }
                : { ...BOTON_CLARO, font: "700 13px/1.1 'Geist'" } // (V105c, Eric) en RESERVAS ningún botón de reservar entrada es dorado
            }
          >
            {buyLabel}
          </button>
          <span className="flex-none text-center" style={{ font: "500 12px/1.25 'Geist'", color: 'rgba(28,34,48,.6)' }}>
            ¿Ya la tienes?
            <br />
            <button type="button" onClick={onAdd} className="zona-toque" style={ESTILO_ANADELA}>
              Añádela
            </button>
          </span>
        </div>
        )}
      </div>
      </div>
      {entran?.map((g) => (
        <div key={g.hora} data-ya-entran={g.hora} className="flex items-center justify-center gap-2 pt-2" style={{ borderTop: '1px dashed rgba(28,34,48,.16)' }}>
          <CarasPequenas gente={g.gente} tam={22} />
          <span style={{ font: "600 12.5px 'Geist'", color: '#1C2230' }}>
            {g.gente.length > 1 ? 'Tienen' : 'Tiene'} {verbo === 'salen' ? 'reserva' : 'entrada'} a las {g.hora}
          </span>
        </div>
      ))}
      {onPorFuera && <LineaSoloPorFuera nombre={name} onClick={onPorFuera} />}
    </div>
  )
}

/** (V113g, A1) La línea discreta bajo cada entrada por reservar: «Solo la veré por fuera» con un ojo, a todo el ancho; mueve la entrada a «Solo por fuera». */
export function LineaSoloPorFuera({ onClick, nombre }: { onClick: () => void; nombre: string }) {
  return (
    <button type="button" onClick={onClick} data-solo-por-fuera className="zona-toque -mb-1.5 flex min-h-[28px] w-full items-center justify-center gap-1.5 border-0 bg-transparent px-1" style={{ borderTop: '1px dashed rgba(28,34,48,.16)', font: "500 11.5px/1.2 'Geist'", color: 'rgba(28,34,48,.62)' }}>
      <Icono nombre="ojo" size={14} />
      {contraer(`Veré ${elSitio(nombre)} por fuera`)}
    </button>
  )
}

/** (V113g, A3) Una de «Solo por fuera»: pequeña, gris suave, con un ojo y [Ver por dentro]. */
export function TarjetaPorFuera({ name, onVerPorDentro, parada, ciudad }: { name: string; onVerPorDentro: () => void; parada?: Stop | null; ciudad?: string }) {
  return (
    <div data-tarjeta-por-fuera className="flex items-center gap-3 rounded-[16px] p-2" style={{ background: 'rgba(28,34,48,.045)', border: '1px solid rgba(28,34,48,.08)' }}>
      
        <Miniatura nombre={name} lado={44} parada={parada} ciudad={ciudad}>{null}</Miniatura>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <Icono nombre="ojo" size={15} style={{ color: 'rgba(28,34,48,.5)', flex: 'none' }} />
        <span data-entrada-nombre className="[overflow-wrap:anywhere]" style={{ font: "500 14.5px/1.15 'Geist'", color: 'rgba(28,34,48,.7)' }}>{name}</span>
      </span>
      <button type="button" onClick={onVerPorDentro} data-ver-por-dentro className="zona-toque h-[34px] flex-none rounded-full px-3 text-[12.5px] font-semibold" style={BOTON_CLARO}>
        Ver por dentro
      </button>
    </div>
  )
}
