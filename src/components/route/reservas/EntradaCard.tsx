import { botonChampan } from '../../../lib/marcaBoton'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { withCampaign } from '../../../lib/affiliateLinks'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { enlaceDelViaje } from '../../../lib/enlaceDeReserva'
import { Icono } from '../../ui/Icono'
import { ESTILO_ANADELA, LapizDeReserva } from './BotonesDeReserva'

// El frambuesa de la app: los tokens de `src/index.css` (un solo sitio).
const ROSE = 'rgb(var(--frambuesa))'
export const GREEN = 'oklch(0.55 0.11 150)'
const GREEN_INK = 'oklch(0.45 0.11 150)'
/** Otro del grupo la tiene (Tanda 10N5): el azul oscuro de la marca y su dorado. */
const AZUL_GRUPO = 'linear-gradient(135deg,#1C2230,#252F55 60%,#1C2230)'
const ORO_GRUPO = '#E9C77A'

function TicketIcon() {
  return (
    <Icono nombre="reservas" size={22} />
  )
}

/** Abre la compra en otra pestaña con el aviso corto; nunca el nombre del proveedor. Lo usan RESERVAS y la pestaña «Entradas» de la ficha. */
export function openTicketShop(href: string | null, message = 'Abriendo la tienda de entradas…') {
  useAddFlowStore.setState({ toast: { message, previous: null, id: Date.now() } })
  // (V117a) Con las fechas, desde dónde se reserva y el mercado, como los enlaces que se pulsan (ver lib/enlaceDeReserva).
  if (href) window.open(withCampaign(enlaceDelViaje(href), null), '_blank', 'noopener,noreferrer')
}

/**
 * La tarjeta de cada entrada en RESERVAS (Tanda 6m, diseño «Entrada Tarjeta»). Sin reservar, en rosa: «ENTRADA · Día 1» (con fechas, «Mar 12 ene»), el nombre entero, el botón
 * grande [Reservar entrada] (abre el enlace de compra, con un aviso corto; nunca el nombre del proveedor) y «¿Ya la tienes? Añádela». Reservada, en verde: «✓ Reservada · 14:00 · Cambiar».
 * Del diseño se copia lo visual; los datos y las reglas son los de la app.
 */
export function EntradaCard({
  eyebrow = 'Entrada',
  when,
  name,
  reservedTime,
  buyLabel = 'Reservar entrada',
  botonYaLaTengo = false,
  buyHref = null,
  onBuy,
  onAdd,
  onChange,
  notes = [],
  delGrupo = false,
  claro = false,
  fechaReserva,
}: {
  /** (V117a) El día concreto de lo que se reserva (`fromDate` y `toDate` del enlace). Sin él, las fechas del viaje. */
  fechaReserva?: string
  /** (V100c) [Reservar …] en claro: solo una tarjeta de la lista lleva el dorado. */
  claro?: boolean
  /** La etiqueta de arriba: «Entrada», «Free Tour» o «Excursión». */
  eyebrow?: string
  /** «Día 1» o «Mar 12 ene» (en RESERVAS, «En tu ruta el mié 11»). Sin él (las de «Ver más», que no están en la ruta), no sale. */
  when?: string | null
  name: string
  /** La hora de la reserva, si ya está reservada. */
  reservedTime: string | null
  buyLabel?: string
  /** (V45 §5) En vez del texto «¿Ya la tienes? Añádela»: el botón de borde [Ya la tengo] junto al dorado (abre lo mismo que `onAdd`). */
  botonYaLaTengo?: boolean
  /** El enlace de compra (excursiones). Las entradas y el Free Tour usan `onBuy`. */
  buyHref?: string | null
  /** [Reservar …] abre esto (la ficha del sitio, en su pestaña «Entradas», Tanda 6v) en vez del enlace. */
  onBuy?: () => void
  /** «Añádela»: abre la hoja de la hora. Sin él (las de «Ver más»), no sale «¿Ya la tienes? Añádela». */
  onAdd?: () => void
  /** «Cambiar»: la misma hoja, con la reserva y «Eliminar reserva». */
  onChange?: () => void
  notes?: { text: string; warn?: boolean }[]
  /** (Tanda 10N5) Los tres colores: otro del grupo ya la tiene y a ti te queda elegir la tuya → azul oscuro con dorado (en vez del frambuesa de «te falta»). */
  delGrupo?: boolean
}) {
  const reserved = reservedTime != null
  const accent = reserved ? GREEN : delGrupo ? AZUL_GRUPO : ROSE
  const buy = () => (onBuy ? onBuy() : openTicketShop(buyHref))
  return (
    <div
      data-entrada-color={reserved ? 'verde' : delGrupo ? 'grupo' : 'falta'}
      data-fecha-reserva={fechaReserva}
      className="relative flex min-h-[112px] w-full bg-white"
      style={{
        borderRadius: 18,
        border: `1px solid ${reserved ? 'oklch(0.55 0.11 150 / .4)' : delGrupo ? 'rgba(233,199,122,.55)' : 'rgba(28,34,48,.08)'}`,
        boxShadow: '0 1px 2px rgba(28,34,48,.05),0 12px 26px -18px rgba(28,34,48,.4)',
      }}
    >
      <div className="relative w-[74px] shrink-0 overflow-hidden text-white" style={{ borderRadius: '17px 0 0 17px' }}>
        <span aria-hidden="true" className="absolute inset-0" style={{ clipPath: 'polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%)', background: accent, transition: 'background .35s' }} />
        <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 flex w-[58px] items-center justify-center" style={delGrupo && !reserved ? { color: '#F3D88F' } : undefined}>
          <TicketIcon />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-[5px] py-3 pl-2.5 pr-3.5">
        <span className="flex items-center gap-1.5 text-text/50" style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: reserved ? GREEN : delGrupo ? ORO_GRUPO : 'rgba(28,34,48,.35)' }} />
          {eyebrow}
          {when && (
            <>
              <span className="opacity-50">·</span>
              <span className="text-text/65" style={{ letterSpacing: '.04em', textTransform: 'none', fontWeight: 500 }}>
                {when}
              </span>
            </>
          )}
        </span>
        <span className="font-display text-text [overflow-wrap:anywhere]" style={{ fontSize: 18, lineHeight: 1.08 }}>
          {name}
        </span>
        {notes.map((note) => (
          <span key={note.text} className={note.warn ? 'text-accent-red' : 'text-text/60'} style={{ font: "400 11.5px 'Geist'", lineHeight: 1.3 }}>
            {note.text}
          </span>
        ))}
        {reserved ? (
          <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-text/65" style={{ font: "400 12px 'Geist'" }}>
            <span className="inline-flex items-center gap-1 font-semibold" style={{ color: GREEN_INK }}>
              ✓ Reservada
            </span>
            <span>·</span>
            <span className="text-text" style={{ font: "600 12px 'Geist Mono',monospace" }}>
              {reservedTime}
            </span>
            {/* (10S10 §5) antes «Cambiar» en texto pequeño → ahora el lápiz de 44 × 44 de las demás reservas */}
            <span className="-my-2.5 ml-auto">
              <LapizDeReserva onClick={(onChange ?? onAdd) as () => void} etiqueta={`Cambiar ${name}`} datos="entrada-cambiar" />
            </span>
          </span>
        ) : (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <button
              type="button"
              onClick={buy}
              data-reservar={delGrupo ? 'grupo' : claro ? 'claro' : 'dorado'}
              className="zona-toque h-8 whitespace-nowrap rounded-full px-3.5 transition-transform active:scale-[.97]"
              style={delGrupo ? { background: '#1C2230', color: '#F3D88F', boxShadow: 'inset 0 0 0 1.2px rgba(233,199,122,.6)', font: "600 12.5px 'Geist'" } : { ...(claro ? BOTON_CLARO : botonChampan()), font: "600 12.5px 'Geist'" }}
            >
              {buyLabel}
            </button>
            {onAdd && botonYaLaTengo && (
              <button type="button" onClick={onAdd} data-ya-la-tengo className="zona-toque h-8 whitespace-nowrap rounded-full border-[1.5px] border-text/25 bg-transparent px-3.5 text-text transition-transform active:scale-[.97]" style={{ font: "600 12.5px 'Geist'" }}>
                Ya la tengo
              </button>
            )}
            {onAdd && !botonYaLaTengo && (
              <span className="text-text/55" style={{ font: "400 11px 'Geist'" }}>
                ¿Ya la tienes?{' '}
                <button type="button" onClick={onAdd} className="zona-toque" style={ESTILO_ANADELA}>
                  Añádela
                </button>
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  )
}
