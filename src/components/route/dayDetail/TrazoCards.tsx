import { useState } from 'react'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { urlDeTarjeta } from '../../../lib/miniatura'
import type { ReactNode } from 'react'
import { KIND_ICON, KIND_STYLE, PERIOD_STYLE, type DayPeriod, type StopKind } from '../../../lib/stopKind'
import { Icono, IconoRuta } from '../../ui/Icono'
import { EtiquetaBarrio } from '../../ui/EtiquetaBarrio'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { AddStopButton } from './StopConnector'

/**
 * Piezas del día abierto en DIAS con el diseño "Trazo Itinerario": UNA sola tarjeta para todo lo que
 * pasa en el día (paradas, comidas, llegada), alargada, con la franja izquierda del color de su tipo;
 * la cabecera de cada franja del día; y la fila discreta de lo que no lleva tarjeta ni número ("de
 * paso", tiempo libre). Solo aspecto: el contenido lo decide quien las usa.
 */

function Icon({ d, size = 13, className = '' }: { d: string; size?: number; className?: string }) {
  return <IconoRuta d={d} size={size} className={`shrink-0 ${className}`} />
}

export type CardVariant = 'normal' | 'sunset' | 'night'

export interface CardMeta {
  icon?: keyof typeof KIND_ICON
  text: string
  /** Aviso (cerrado, temporada…): en rojo, en la misma línea. */
  warn?: boolean
  /** (V104d) Buena noticia («Abierto siempre»): en verde (el mismo verde de las etiquetas de la ficha). */
  bien?: boolean
}

interface TrazoCardProps {
  kind: StopKind
  variant?: CardVariant
  /** El número del mapa; sin número (comida, llegada) no hay círculo. */
  number?: number | null
  /** "09:00", "13:00 – 14:30"… */
  time?: string | null
  name: string
  /** Línea opcional bajo el nombre (por qué está, el paseo nocturno…). */
  sub?: string | null
  /** Tanda 6f: la línea de arriba de una reserva puesta («Entrada a las 9:00 · llega a las 8:30: …»). */
  topNote?: string | null
  /** Línea de horario, duración y notas (reserva, atardecer…). */
  meta?: CardMeta[]
  /** (V113x, F) Las caras pequeñas de quien va (parada con entrada, viaje en grupo), sin nombres. */
  caras?: ReactNode
  /** (10S10, apartado 2) El aviso de horario: una línea pequeña y gris, con «posiblemente», que solo está mientras sea verdad (src/lib/avisoDeHorario.ts). */
  aviso?: string | null
  /** (V103k; Design «Cabecera del día» E) La línea naranja de cierre, dentro de la tarjeta y fija mientras sea verdad. */
  cierre?: string | null
  /** Píldoras de tipo de lugar (del JSON curado). */
  /** `green`: lo reservado (Reservada ✓ / Fijada), en verde. */
  tags?: { label: string; kind: StopKind; green?: boolean; /** (V113g) un ojo delante («Por fuera»: el viajero la ve sin entrar). */ ojo?: boolean }[]
  /** La etiqueta de barrio del lugar («Trastevere», en lila; Tanda 6y4), la de su zona en los datos; null = sin etiqueta. */
  barrio?: string | null
  photoUrl?: string | null
  /** Sin foto de verdad (comida, llegada): la franja de color se alarga y el hueco va en degradado. */
  noPhoto?: boolean
  /** Icono propio en vez del del tipo (Free Tour, pausa…). */
  iconPath?: string
  dashed?: boolean
  onOpen?: () => void
  /** Menú "···", arriba a la derecha dentro de la tarjeta. */
  menu?: ReactNode
  /** Contenido extra al final (sugerencias de la pausa…). */
  children?: ReactNode
  /** Un control propio abajo a la derecha, fuera del botón de abrir ("Quiero entrar"). */
  action?: ReactNode
  /** La pestañita de entrada pegada al borde derecho, a media altura (Tanda 6n: EntradaEdgeTab). */
  edgeTab?: ReactNode
  /** Tanda 10N4: la tarjeta lleva el botón redondo de la entrada abajo a la derecha: las filas de abajo (horario, etiquetas) le dejan su sitio y bajan a otra línea si no caben, nunca por debajo del botón. */
  conBotonEntrada?: boolean
  /** El número en el color del día (PROMPT_UI, Parte 2): relleno claro, número fuerte y borde blanco. */
  numberColors?: { bg: string; text: string }
}

const SUNSET_PANEL = 'linear-gradient(170deg, oklch(0.78 0.15 70), oklch(0.62 0.19 22))'
const NIGHT_PANEL = 'linear-gradient(160deg, oklch(0.45 0.13 285), oklch(0.3 0.09 270))'
const SUNSET_CARD = 'linear-gradient(115deg, #FFF4E6, #FBDCCB)'
const NIGHT_CARD = 'linear-gradient(135deg, oklch(0.27 0.06 275), oklch(0.21 0.04 265))'

/** La foto de la tarjeta del día: la de 640 px (`_p`) y, si no existe, la grande (FINDE, Paso 4: antes bajaba la de 1600 px, hasta 1 MB por parada). */
function FotoDeTarjeta({ url }: { url: string }) {
  const [src, setSrc] = useState(() => urlDeTarjeta(url) ?? url)
  const [antes, setAntes] = useState(url)
  if (antes !== url) {
    setAntes(url)
    setSrc(urlDeTarjeta(url) ?? url)
  }
  return <ImagenConFundido src={src} fondo="transparent" loading="lazy" onError={() => { if (src !== url) setSrc(url) }} />
}

export function TrazoCard({ kind, variant = 'normal', number, time, name, sub, topNote, meta = [], caras = null, aviso = null, cierre = null, tags = [], barrio = null, photoUrl, noPhoto, iconPath, dashed, onOpen, menu, children, action, numberColors, edgeTab, conBotonEntrada = false }: TrazoCardProps) {
  const style = KIND_STYLE[kind]
  const hasPhoto = Boolean(photoUrl) && !noPhoto
  const night = variant === 'night'
  const sunset = variant === 'sunset'
  const panel = sunset ? SUNSET_PANEL : night ? NIGHT_PANEL : style.color
  const photoBg = sunset
    ? 'linear-gradient(180deg, oklch(0.8 0.12 60), oklch(0.66 0.17 25))'
    : night
      ? 'linear-gradient(180deg, oklch(0.3 0.08 275), oklch(0.45 0.1 60))'
      : `linear-gradient(135deg, ${style.color.replace(')', ' / .45)')}, ${style.color.replace(')', ' / .15)')})`
  const ink = night ? '#F3EEE4' : undefined
  const ink2 = night ? 'rgba(243,238,228,.72)' : undefined
  const timeColor = night ? 'oklch(0.82 0.1 285)' : sunset ? 'oklch(0.5 0.17 35)' : style.ink
  const badge = sunset ? 'oklch(0.64 0.18 30)' : night ? 'oklch(0.42 0.13 285)' : style.color

  const body = (
    <>
      {/* Franja de color con el icono + la foto en paralelogramo (diseño "Trazo Itinerario"). */}
      {/* (La zona de la foto, el doble de ancha: 208 px, 168 en el móvil. PROMPT_UI_REPASO_4, 3.) */}
      <div className={`relative shrink-0 overflow-hidden rounded-l-[17px] ${hasPhoto ? 'w-[208px] max-[479px]:w-[168px] max-[430px]:w-[142px] max-[379px]:w-[112px]' : 'w-[64px] max-[430px]:w-[52px]'}`} style={hasPhoto ? { marginRight: -14 } : undefined}>
        <div className="absolute inset-0 [clip-path:polygon(0_0,58px_0,32px_100%,0_100%)] max-[430px]:[clip-path:polygon(0_0,46px_0,24px_100%,0_100%)]" style={{ background: panel }} />
        <span className="absolute bottom-0 left-0 top-0 flex w-9 items-center justify-center text-white max-[430px]:w-7">
          <Icon d={iconPath ?? style.icon} size={20} className="max-[430px]:h-4 max-[430px]:w-4" />
        </span>
        {/* (Tanda 6r: sin foto no hay recuadro, ni vacío ni de color: la tarjeta va solo con la franja de su color.) */}
        {hasPhoto && (
          <div className="absolute bottom-0 left-[30px] right-0 top-0 max-[430px]:left-[24px]" style={{ clipPath: 'polygon(26px 0, 100% 0, calc(100% - 20px) 100%, 0 100%)', background: photoBg }}>
            <FotoDeTarjeta url={photoUrl!} />
          </div>
        )}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col justify-center gap-[3px] pl-[18px] pr-10 pt-[11px] text-left max-[379px]:pr-8 max-[430px]:pl-[14px] max-[479px]:gap-[2px] max-[479px]:pt-2 ${action ? 'pb-10' : 'pb-[11px] max-[479px]:pb-2'}`}>
        {topNote && <span className={`text-[11.5px] font-medium leading-[1.3] ${night ? '' : 'text-text/75'}`} style={{ color: ink2 }}>{topNote}</span>}
        {time && (
          <span className="whitespace-nowrap font-mono text-[10.5px] font-semibold tracking-[.04em] max-[479px]:text-[10.5px] max-[479px]:tracking-normal" style={{ color: timeColor }}>
            {time}
          </span>
        )}
        {/* (V102c; V103e: 22 px en el móvil) Dos líneas. (V103k, Eric) A 360 px la foto se estrecha para que el nombre quepa sin «…» y la letra baja 1 px; solo ahí, un nombre larguísimo usa una tercera línea antes que cortarse. */}
        <span data-nombre-de-parada className="line-clamp-2 font-display text-[23px] leading-[1.08] max-[479px]:text-[22px] max-[379px]:line-clamp-3 max-[379px]:text-[21px] [overflow-wrap:anywhere]">{name}</span>
        {sub && (
          <span title={sub} className={`line-clamp-2 text-[11px] leading-[1.3] max-[479px]:text-[11px] ${night ? '' : 'text-text/60'}`} style={{ color: ink2 }}>
            {sub}
          </span>
        )}
        {meta.length > 0 && (
          <span className={`flex flex-wrap items-center gap-x-[9px] gap-y-0.5 ${conBotonEntrada ? 'pr-[22px]' : ''}`}>
            {meta.map((item, index) => (
              <span
                key={`${item.text}-${index}`}
                className={`flex items-center gap-1 text-[11px] leading-[1.3] max-[479px]:text-[10px] ${item.warn ? 'text-accent-red' : night ? '' : 'text-text/60'}`}
                style={item.warn ? undefined : item.bien ? { color: '#2B7F45', fontWeight: 600 } : { color: ink2 }}
              >
                {item.icon && <Icon d={KIND_ICON[item.icon]} />}
                {item.text}
              </span>
            ))}
          </span>
        )}
        {caras && <span className="mt-0.5 flex" data-caras-de-la-parada>{caras}</span>}
        {cierre && (
          <span data-linea-de-cierre="1" className={`mt-0.5 flex w-fit max-w-full items-center gap-[5px] rounded-lg bg-[#FDEBD8] px-[9px] py-1 text-[12px] font-semibold leading-[1.25] text-[#B4570F] ${conBotonEntrada ? 'mr-[22px]' : ''}`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            {cierre}
          </span>
        )}
        {aviso && (
          <span data-aviso-horario className={`text-[10.5px] leading-[1.3] ${night ? '' : 'text-text/55'} ${conBotonEntrada ? 'pr-[22px]' : ''}`} style={{ color: ink2 }}>
            {aviso}
          </span>
        )}
        {(tags.length > 0 || barrio) && (
          <span className={`mt-0.5 flex flex-wrap gap-1 ${conBotonEntrada ? 'pr-[22px]' : ''}`} data-etiquetas-tarjeta>
            {tags.map((tag) => (
              <span
                key={tag.label}
                className="inline-flex min-h-[19px] max-w-full shrink-0 items-center rounded-full px-2 py-[2px] text-[10.5px] font-medium"
                style={tag.green ? { background: 'rgb(var(--accent-green-soft))', color: 'rgb(var(--accent-green))' } : night ? { background: 'rgba(200,190,255,.16)', color: 'oklch(0.88 0.07 285)' } : { background: KIND_STYLE[tag.kind].soft, color: KIND_STYLE[tag.kind].ink }}
              >
                {tag.ojo && <Icono nombre="ojo" size={12} className="mr-1 flex-none" />}
                {tag.label}
              </span>
            ))}
            {/* La etiqueta de barrio («Trastevere», Tanda 6y4): en lila, la última. */}
            <EtiquetaBarrio etiqueta={barrio} />
          </span>
        )}
        {children}
      </div>
    </>
  )

  return (
    <div
      className={`relative flex min-h-[116px] w-full rounded-[18px] border ${dashed ? 'border-dashed' : ''} ${night ? 'border-white/[.06]' : 'border-text/[.08]'} ${!night && !sunset ? 'bg-white' : ''}`}
      style={{
        background: night ? NIGHT_CARD : sunset ? SUNSET_CARD : undefined,
        color: ink,
        boxShadow: (cierre ? '0 0 0 1.5px #F2B27A, ' : '') + (night ? '0 14px 30px -16px rgba(30,20,80,.6)' : '0 1px 2px rgba(28,34,48,.05), 0 10px 24px -18px rgba(28,34,48,.35)'),
      }}
    >
      {onOpen ? (
        <button type="button" onClick={onOpen} className="flex w-full min-w-0 text-left">
          {body}
        </button>
      ) : (
        <div className="flex w-full min-w-0">{body}</div>
      )}
      {number != null && (
        <span
          className="absolute -left-[9px] -top-[9px] z-[2] flex h-6 w-6 items-center justify-center rounded-full border-[2.5px] border-white text-[11px] font-semibold text-white"
          style={numberColors ? { background: numberColors.bg, color: numberColors.text } : { background: badge }}
        >
          {number}
        </span>
      )}
      {edgeTab}
      {menu && <div className="absolute right-2 top-2 z-20">{menu}</div>}
      {action && <div className="absolute bottom-2.5 right-3 z-20">{action}</div>}
    </div>
  )
}

/** Cabecera de una franja del día: "MAÑANA" (sin hora: las horas de las franjas solo las usa el motor por dentro). */
export function PeriodHeader({ period, onAddStop, primero = false }: { period: DayPeriod; onAddStop?: () => void; primero?: boolean }) {
  const style = PERIOD_STYLE[period]
  return (
    // (40 px arriba, para que se vea dónde empieza cada parte del día, también la primera; 12 hasta lo primero de la
    // franja: PROMPT_UI_REPASO_4, 2.)
    // (V105d, Eric: más aire encima de Mañana, Tarde y Noche, para que la cabecera —con su franja o el vuelo— sea un bloque y las paradas otro: 24 en la primera, que ya lleva lo de arriba, y 52 en las demás.)
    <div data-period-header={period} className={`mb-2 ${primero ? 'mt-6' : 'mt-[52px]'} flex items-center gap-2 pl-0.5`}>
      <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full" style={{ background: style.soft, color: style.color }}>
        <Icon d={style.icon} />
      </span>
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[.12em] text-text/60">
        {style.label}
      </span>
      {/* (Tanda 6i: en la misma línea que el título de la franja, a la derecha. V111e, Eric: dice «+ Añadir», como en todos los huecos —la misma pieza—, nunca «+ Añadir parada»; Design D y Q lo ponen largo y no vale.) */}
      {onAddStop && <AddStopButton onAddStop={onAddStop} />}
    </div>
  )
}

/** Lo que no lleva tarjeta ni número: "de paso" y el tiempo libre. Una fila discreta con la hora. */
export function TimelineNote({ time, children, onClick, photoUrl }: { time?: string | null; children: ReactNode; onClick?: () => void; photoUrl?: string | null }) {
  const content = (
    <>
      <span className="absolute -left-[19px] top-[13px] h-[9px] w-[9px] rounded-full border-[1.5px] border-text/30 bg-bg-card" aria-hidden="true" />
      {time && <span className="shrink-0 font-mono text-[11px] font-semibold text-text/50">{time}</span>}
      <span className="min-w-0 flex-1 text-[12.5px] leading-[1.4] text-text/65">{children}</span>
      {photoUrl && <span className="relative block h-9 w-9 shrink-0 overflow-hidden rounded-lg"><ImagenConFundido src={photoUrl} /></span>}
    </>
  )
  return onClick ? (
    <button type="button" onClick={onClick} className="relative flex w-full items-start gap-2 py-2 text-left">
      {content}
    </button>
  ) : (
    <div className="relative flex w-full items-start gap-2 py-2">{content}</div>
  )
}

/** Una línea de «cómo llegar» bajo el restaurante: solo con datos reales. */
export interface LineaDeComida {
  texto: string
  modo: 'coche' | 'andando' | null
}

/**
 * (V130o, Design «La cena y la comida, más claras») LA COMIDA Y LA CENA, UNA sola forma: icono, «COMIDA» / «CENA» y el título entero; debajo, la frase gris o las líneas de cómo llegar; abajo, un botón claro a todo el ancho.
 * El bloque NO se toca entero: solo sus botones ([Ver restaurantes] / [Cambiar de restaurante] y, con restaurante, el de cómo llegar arriba a la derecha). Cambian el icono y el tono.
 */
export function MealCard({ cena, reservedTime, name, sub = null, lineas = [], lejos = null, accion, onAccion, onIr }: {
  cena: boolean
  /** Solo la hora que el viajero ha reservado en el restaurante; la franja de la comida no se enseña. */
  reservedTime?: string | null
  name: string
  /** La frase gris (sin restaurante, o una nota de la reserva). */
  sub?: string | null
  lineas?: LineaDeComida[]
  /** (V114c) «Tu cena queda a 49 min»: aviso naranja; su [Cambiar] es el botón de abajo, que busca cerca de la parada de antes. */
  lejos?: string | null
  accion: string
  onAccion?: () => void
  /** Cómo llegar al restaurante elegido. */
  onIr?: () => void
}) {
  const tono = cena ? { fondo: 'linear-gradient(160deg,#FCEDEE,#F8E3E5)', borde: '#EFC9CD', letra: '#A13A45' } : { fondo: 'linear-gradient(160deg,#FDF0E7,#FAE6D9)', borde: '#F1CDB5', letra: '#B1521F' }
  return (
    <div data-comida={cena ? 'cena' : 'comida'} className="flex w-full flex-col gap-3 rounded-[24px] border p-4" style={{ background: tono.fondo, borderColor: tono.borde }}>
      <div className="flex items-start gap-3.5">
        <span aria-hidden="true" className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[15px]" style={{ background: cena ? 'var(--azul-noche-degradado)' : 'linear-gradient(160deg,#EBA46C,#C86C3B)', color: cena ? 'var(--oro-sobre-noche)' : '#FFF8F0', boxShadow: '0 10px 18px -12px rgba(50,30,20,.6)' }}>
          <Icon d={KIND_ICON.fork} size={22} />
          {cena && <><span className="absolute right-[9px] top-[9px] h-[3px] w-[3px] rounded-full" style={{ background: 'var(--oro-sobre-noche)' }} /><span className="absolute bottom-[9px] left-[10px] h-[2px] w-[2px] rounded-full" style={{ background: 'var(--oro-sobre-noche)' }} /></>}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5 text-left">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[.12em]" style={{ color: tono.letra }}>
            {cena ? 'Cena' : 'Comida'}
            {reservedTime ? ` · ${reservedTime}` : ''}
          </span>
          <span data-comida-titulo className="font-display text-[23px] leading-[1.12] text-text [overflow-wrap:anywhere] max-[479px]:text-[21px]">{name}</span>
        </span>
        {onIr && (
          <button type="button" data-comida-ir aria-label="Cómo llegar" title="Cómo llegar" onClick={onIr} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={BOTON_CLARO}>
            <Icono nombre="comoIr" size={16} grosor={1.9} />
          </button>
        )}
      </div>
      {sub && <p className="text-[13px] leading-[1.4] text-text/65">{sub}</p>}
      {lineas.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {lineas.map((linea) => (
            <li key={linea.texto} data-comida-linea className="flex items-start gap-2 text-[13px] leading-[1.35] text-text/70">
              <span className="mt-[2px] shrink-0" style={{ color: tono.letra }}>{linea.modo ? <Icono nombre={linea.modo} size={14} grosor={1.8} /> : null}</span>
              <span>{linea.texto}</span>
            </li>
          ))}
        </ul>
      )}
      {lejos && (
        <p data-comida-lejos="1" className="text-[13px] font-semibold leading-[1.35]" style={{ color: '#B4570F' }}>
          {lejos}
          {onAccion && <> · <button type="button" onClick={onAccion} className="underline underline-offset-2">Cambiar</button></>}
        </p>
      )}
      {onAccion && (
        <button type="button" data-comida-boton onClick={onAccion} className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[14px] px-4 text-[14px] font-bold" style={BOTON_CLARO}>
          {accion} <span aria-hidden="true">›</span>
        </button>
      )}
    </div>
  )
}

/**
 * "De camino" (PROMPT_UI, Parte 2: "De camino B · Mini-tarjeta"): lo que se pilla andando de una parada a otra sin
 * desviarse (una calle, una fuente pequeña, una plaza). Sin número ni hora, no suma tiempo: una tarjeta baja con borde
 * discontinuo, un poco metida a la derecha, con su foto redonda, "DE CAMINO · SIN DESVÍO", el nombre y "Ver ›".
 */
export function OnTheWayCard({ name, onOpen, menu }: { name: string; onOpen?: () => void; menu?: ReactNode }) {
  return (
    // (Alineada con las tarjetas de las paradas y con 16 px de aire arriba y abajo: PROMPT_UI_REPASO 6.)
    <div className="relative my-4 flex min-h-[60px] items-center gap-3 rounded-[16px] border-[1.5px] border-dashed border-text/[.18] bg-[#FFFEFB] py-1 pl-2 pr-2 max-[479px]:min-h-[52px] max-[479px]:gap-2.5">
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="whitespace-nowrap font-mono text-[9.5px] font-semibold uppercase tracking-[.12em] text-text/50 max-[479px]:tracking-[.06em]">De camino · sin desvío</span>
          <span data-nombre-de-parada className="line-clamp-2 font-display text-[23px] leading-[1.1] text-text max-[479px]:text-[22px]">{name}</span>
        </span>
        <span className="shrink-0 pr-1 text-[12.5px] font-semibold text-accent">Ver ›</span>
      </button>
      {menu && <div className="shrink-0">{menu}</div>}
    </div>
  )
}

/**
 * Dos o más «de camino» seguidos (Tanda 4): UNA sola tarjeta, «De camino a {siguiente parada}», con cada sitio en una línea y su frase. La barra
 * horaria y el mapa siguen marcando cada sitio; cada línea abre su ficha.
 */
export interface OnTheWayLine {
  id: string
  name: string
  phrase?: string | null
  onOpen?: () => void
}
export function OnTheWayGroupCard({ toName, lines }: { toName: string | null; lines: OnTheWayLine[] }) {
  // Plegada por defecto, en una sola línea: «De camino a Parque de Villa Borghese · pasas por la Fuente del Tritón, Via Veneto y Porta Pinciana ▾». Al tocarla se despliega.
  const [open, setOpen] = useState(false)
  const names = lines.map((line) => line.name)
  const pasas = names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
  return (
    <div className="relative my-3 rounded-[16px] border-[1.5px] border-dashed border-text/[.18] bg-[#FFFEFB] px-2 py-1.5">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex w-full items-start gap-2 px-1 py-1 text-left">
        <span className="min-w-0 flex-1 text-[12.5px] leading-[1.35] text-text/70">
          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[.12em] text-text/50">{toName ? `De camino a ${toName}` : 'De camino'}</span>
          {!open && <span> · pasas por {pasas}</span>}
        </span>
        <Icono nombre="abajo" className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-text/50 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul className="flex flex-col">
          {lines.map((line) => (
            <li key={line.id} data-stop-id={line.id}>
              <button type="button" onClick={line.onOpen} className="flex w-full min-w-0 items-center gap-3 rounded-[12px] px-1 py-1.5 text-left">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span data-nombre-de-parada className="line-clamp-2 font-display text-[23px] leading-[1.1] text-text max-[479px]:text-[22px]">{line.name}</span>
                  {line.phrase && <span className="line-clamp-2 text-[12.5px] leading-[1.35] text-text/60">{line.phrase}</span>}
                </span>
                <span className="shrink-0 pr-1 text-[12.5px] font-semibold text-accent">Ver ›</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
