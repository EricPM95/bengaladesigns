import type { ReactNode } from 'react'
import { Icono } from '../../ui/Icono'
import type { SinEntrada } from '../../../lib/destinationExcursions'
import type { NearbyTransit } from '../../../lib/nearbyTransitApi'
import { BOTON_ORO } from '../../ui/botonesOro'
import { FONDO_ENTRADA } from '../reservas/EntradaEdgeTab'

/**
 * Las piezas del diseño nuevo de la ficha de cada lugar (Tanda 6y4, «Ficha Lugar.dc.html»): solo aspecto. `StopDetailSheet` las monta con los datos de NUESTROS datos; cada pieza que no recibe datos NO pinta nada
 * (una sección sin datos no sale). Los textos que ve el viajero vienen siempre de fuera; aquí no hay ni un texto de ejemplo del diseño.
 */

// (V103g, Design «Ficha de parada») UNA tarjeta para todo lo que hay debajo de las pestañas: blanca, esquinas de 24 y su sombra suave, sin borde.
export const TARJETA_DE_FICHA = 'rounded-[24px] bg-bg-card shadow-[0_14px_26px_-20px_rgba(28,34,48,.45)]'
const TARJETA = TARJETA_DE_FICHA
const OJO = 'font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-text/55'

/** La cabecera de una sección (Design): el círculo oscuro de 34 con el icono dorado y el título en letra de titular. */
export function CabeceraDeSeccion({ icono, titulo }: { icono: Parameters<typeof Icono>[0]['nombre']; titulo: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full bg-[#1C2230] text-[#F3D88F]">
        <Icono nombre={icono} size={17} />
      </span>
      <h3 className="min-w-0 flex-1 font-display text-[26px] font-normal leading-none text-text [text-wrap:balance]">{titulo}</h3>
    </div>
  )
}

/**
 * (V103g) LA TARJETA DESTACADA CON LA COMILLA: nuestro consejo del sitio. «NUESTRO CONSEJO»; «EL MEJOR MOMENTO» solo si el consejo habla de la hora o del momento de ir (`lib/consejoDeLaFicha.ts`).
 */
export function FichaConsejo({ etiqueta, texto }: { etiqueta: string; texto: string }) {
  return (
    <div data-ficha-seccion="consejo" className="relative overflow-hidden rounded-[24px] px-[18px] py-5 text-text" style={{ background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', boxShadow: 'inset 0 0 0 1.5px rgba(181,138,46,.6),0 16px 28px -20px rgba(110,80,24,.55)' }}>
      <span aria-hidden="true" className="absolute -top-1.5 right-3.5 font-display text-[96px] leading-none" style={{ color: 'rgba(181,138,46,.25)' }}>
        “
      </span>
      <span data-ficha-consejo-etiqueta className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[.16em]" style={{ color: '#8E6820' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B58A2E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={etiqueta === 'El mejor momento' ? 'M12 4v2M5.6 7.6l1.4 1.4M18.4 7.6L17 9M3 16h18M7 16a5 5 0 0 1 10 0M6 20h12' : 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.5.4.6 1 .6 1.7V16h6v-.5c0-.7.1-1.3.6-1.7A6 6 0 0 0 12 3z'} />
        </svg>
        {etiqueta}
      </span>
      <p className="relative m-0 mt-3 text-[16px] font-medium leading-[1.55] [text-wrap:pretty]">{texto}</p>
    </div>
  )
}

/** (V103g) La descripción del sitio: la letra normal del texto, con la letra capital dorada al principio. */
export function FichaDescripcion({ texto, capital = true }: { texto: string; capital?: boolean }) {
  return (
    <p
      data-ficha-seccion="descripcion"
      className={`m-0 flow-root px-0.5 text-[16px] leading-[1.6] text-[#3A3F4A] [text-wrap:pretty] ${capital ? 'first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-display first-letter:text-[54px] first-letter:leading-[.8] first-letter:text-[#B58A2E]' : ''}`}
    >
      {texto}
    </p>
  )
}

/** (V103g) «Por qué te lo recomendamos»: la tarjeta dorada suave con su barra a la izquierda. */
export function FichaPorQue({ texto }: { texto: string }) {
  return (
    <div data-ficha-seccion="por-que" className="relative overflow-hidden rounded-[22px] py-[18px] pl-[22px] pr-[18px]" style={{ background: 'linear-gradient(135deg,#F6E8BE,#EFD9A0)' }}>
      <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 w-1.5" style={{ background: 'linear-gradient(180deg,#C99A44,#8E6820)' }} />
      <CabeceraDeSeccion icono="gusta" titulo="Por qué te lo recomendamos" />
      <p className="m-0 mt-3 text-[15.5px] font-medium leading-[1.5] [text-wrap:pretty]" style={{ color: '#3B2A0C' }}>
        {texto}
      </p>
    </div>
  )
}

/** El icono de la entrada en frambuesa con su número (el rosa del botón de la entrada de la tarjeta de DÍAS, `FONDO_ENTRADA.falta`). Design «Ficha de parada». */
function EntradaConNumero({ numero }: { numero: number }) {
  return (
    <span data-ficha-pestana-numero className="relative ml-1.5 inline-flex h-[18px] w-[26px] flex-none items-center justify-center align-[-3px]">
      <svg aria-hidden="true" width="26" height="18" viewBox="0 0 26 18" className="absolute inset-0">
        <path d="M3 1h20a2 2 0 0 1 2 2v3.2a2.8 2.8 0 0 0 0 5.6V15a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-3.2a2.8 2.8 0 0 0 0-5.6V3a2 2 0 0 1 2-2z" strokeWidth="1.3" style={{ fill: FONDO_ENTRADA.falta.borde, stroke: FONDO_ENTRADA.falta.borde }} />
      </svg>
      <span className="relative" style={{ font: "700 11px/1 'Geist',sans-serif", color: '#fff' }}>
        {numero}
      </span>
    </span>
  )
}

/** Las pestañas de la ficha (Resumen · Entradas · Tips · Logros), como en Design «Ficha de parada»: píldora blanca y la elegida en dorado claro. Pegadas arriba al hacer scroll. */
export function FichaPestanas<T extends string>({ pestanas, activa, onPick }: { pestanas: { id: T; label: string; /** (10S10 §7) El número de la pestaña (Entradas · 9), dentro del icono de la entrada. */ numero?: number }[]; activa: T; onPick: (id: T) => void }) {
  if (pestanas.length < 2) return null
  return (
    <div data-ficha-pestanas className="sticky top-0 z-[4] -mx-4 bg-bg px-4 py-2">
      <div className="flex gap-0.5 rounded-full border border-text/[.14] bg-bg-card p-1 shadow-[0_8px_18px_-12px_rgba(28,34,48,.45)]">
        {pestanas.map((pestana) => (
          <button
            key={pestana.id}
            type="button"
            onClick={() => onPick(pestana.id)}
            aria-pressed={activa === pestana.id}
            className={`zona-toque flex h-[42px] flex-auto items-center justify-center whitespace-nowrap rounded-full px-1.5 text-[14.5px] text-text transition-colors duration-200 ${activa === pestana.id ? 'bg-[#F3E6C8] font-bold shadow-[inset_0_0_0_1.5px_#C9A04A]' : 'font-semibold'}`}
          >
            {pestana.label}
            {pestana.numero != null && pestana.numero > 0 && <EntradaConNumero numero={pestana.numero} />}
          </button>
        ))}
      </div>
    </div>
  )
}

/** «Qué vas a ver»: la lista numerada en una tarjeta, con la línea de puntos que une los números (`numerar: false` para un párrafo suelto, sin número). Sin puntos, nada. */
export function FichaQueVeras({ puntos, titulo = 'Qué vas a ver', numerar = true }: { puntos: readonly string[]; titulo?: string; numerar?: boolean }) {
  if (puntos.length === 0) return null
  return (
    <div className={`flex flex-col gap-4 px-4 py-[18px] ${TARJETA}`} data-ficha-seccion="que-veras">
      <CabeceraDeSeccion icono="ojo" titulo={titulo} />
      <div className="flex flex-col">
        {puntos.map((punto, indice) => (
          <div key={indice} className={`relative flex gap-3.5 ${indice < puntos.length - 1 ? 'pb-3.5' : ''}`}>
            {numerar && indice < puntos.length - 1 && <span aria-hidden="true" className="absolute -bottom-0.5 left-[15px] top-[34px] w-0.5" style={{ background: 'repeating-linear-gradient(180deg,#D8BE84 0 4px,transparent 4px 8px)' }} />}
            {numerar && (
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full font-display text-[19px] leading-none" style={{ background: 'linear-gradient(135deg,#F3E2B0,#C99A44)', color: '#3B2A0C' }}>
                {indice + 1}
              </span>
            )}
            <span className={`flex-1 text-[14.5px] leading-[1.45] [text-wrap:pretty] ${numerar ? 'pt-1.5' : ''}`}>{punto}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** «Por el camino»: la tarjeta de borde a rayas con calles y recomendaciones de paso. Sin textos, nada. */
export function FichaPorElCamino({ textos }: { textos: readonly string[] }) {
  if (textos.length === 0) return null
  return (
    <div data-ficha-seccion="por-el-camino" className="flex items-start gap-3.5 rounded-[22px] border-[1.5px] border-dashed border-[#E3A46A] bg-bg-card p-4">
      <span aria-hidden="true" className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#FBE3CC] text-[#B5622A]">
        <Icono nombre="ruta" size={20} />
      </span>
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[.16em] text-[#B5622A]">Por el camino</span>
        {textos.map((texto, indice) => (
          <span key={indice} className="text-[14px] font-medium leading-[1.45] text-[#5F6470] [text-wrap:pretty]">
            {texto}
          </span>
        ))}
      </span>
    </div>
  )
}

export interface FilaHorario {
  /** «Todo el año · lunes» (los días o la época). */
  d: string
  /** «11:30 – 22:00». */
  h: string
  /** «Última entrada 21:00». */
  l?: string | null
}

/**
 * «Horario»: el aviso de ese día arriba (verde si está abierto o se visita siempre, rojo si no), los avisos de cierre, las filas de días y horas (si el dato las trae por separado), los párrafos del horario
 * auditado y el pie fijo («Los horarios pueden cambiar…»). Todo opcional: sin nada que decir, la tarjeta no sale.
 */
export function FichaHorario({
  aviso,
  avisosRojos = [],
  avisoGris = null,
  filas = [],
  otraTemporada = null,
  parrafos = [],
  pie,
}: {
  aviso?: { texto: string; tono: 'ok' | 'cierra' } | null
  avisosRojos?: string[]
  avisoGris?: string | null
  filas?: FilaHorario[]
  /** (V103k) La línea gris de la otra temporada, sin fecha («En verano, de 7:00 a 18:00»). */
  otraTemporada?: string | null
  parrafos?: string[]
  pie: string | null
}) {
  if (!aviso && avisosRojos.length === 0 && !avisoGris && filas.length === 0 && parrafos.length === 0) return null
  return (
    <div data-ficha-seccion="horario" className={`flex flex-col gap-3.5 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono="reloj" titulo="Horario" />
      {aviso && (
        <div
          className="flex items-center gap-2 self-start rounded-xl px-3 py-2 text-[13.5px] font-semibold leading-[1.35]"
          style={aviso.tono === 'ok' ? { background: '#E3F1E6', color: '#1F6B3A' } : { background: 'rgb(var(--accent-red) / .12)', color: 'rgb(var(--accent-red))' }}
        >
          <Icono nombre={aviso.tono === 'ok' ? 'hecho' : 'reloj'} size={15} grosor={2.2} className="flex-none" />
          {aviso.texto}
        </div>
      )}
      {avisosRojos.map((texto) => (
        <p key={texto} className="m-0 text-[13.5px] font-medium leading-[1.4] text-accent-red">
          {texto}
        </p>
      ))}
      {avisoGris && <p className="m-0 text-[13.5px] leading-[1.4] text-text-muted">{avisoGris}</p>}
      {filas.length > 0 && (
        <div className="flex flex-col overflow-hidden rounded-2xl bg-[#F7F1E4]">
          {filas.map((fila, indice) => (
            <div key={`${fila.d}-${indice}`} className={`flex items-center justify-between gap-3 px-3.5 py-3 ${indice > 0 ? 'border-t border-text/[.08]' : ''}`}>
              <span className="min-w-0 text-[13.5px] font-medium leading-[1.35] text-[#5F6470]">{fila.d}</span>
              <span className="flex flex-none flex-col items-end gap-0.5">
                <span className="whitespace-nowrap font-mono text-[16px] font-semibold">{fila.h}</span>
                {fila.l && <span className="text-[11.5px] font-medium text-[#5F6470]">{fila.l}</span>}
              </span>
            </div>
          ))}
        </div>
      )}
      {otraTemporada && (
        <p data-otra-temporada="1" className="-mt-1.5 m-0 text-[12.5px] leading-[1.4] text-[#8A8F98]">
          {otraTemporada}
        </p>
      )}
      {parrafos.map((texto, indice) => (
        <p key={indice} className="m-0 text-[14.5px] leading-[1.5] text-[#3A3F4A] [text-wrap:pretty]">
          {texto}
        </p>
      ))}
      {pie && <p className="m-0 text-[12px] leading-[1.4] text-[#5F6470]">{pie}</p>}
    </div>
  )
}

/** La letra o las siglas de una línea de metro («Línea A» → «A»), para su cuadradito de color. */
export function siglaDeLinea(linea: string): string {
  const limpia = linea.replace(/^l[ií]nea\s*/i, '').trim()
  return limpia.length <= 3 ? limpia : limpia.charAt(0).toUpperCase()
}

/** (V103g) Las líneas de una entrada de metro, una a una: «Línea A/B» → A y B. */
export function siglasDeMetro(linea: string): string[] {
  return lineasDe(linea).map(siglaDeLinea).filter(Boolean)
}

/** Las líneas de bus de una entrada («52, 53, 62») como lista. */
export function lineasDe(linea: string): string[] {
  return linea
    .split(/\s*[,;/]\s*/)
    .map((parte) => parte.trim())
    .filter(Boolean)
}

/** (V103g) El cuadradito de una línea de metro con SU color oficial (de los datos del destino, `metro.colores`); sin color en los datos, gris oscuro. */
export function LineaDeMetro({ sigla, colores }: { sigla: string; colores: Record<string, string> | null }) {
  return (
    <span data-linea-de-metro={sigla} className="flex h-[22px] min-w-[22px] items-center justify-center rounded-md px-1 text-[12px] font-bold text-white" style={{ background: colores?.[sigla.toUpperCase()] ?? '#5F6470' }}>
      {sigla}
    </span>
  )
}

/**
 * «Cómo llegar»: la dirección, el metro (cada línea con su color), los buses (con sus números en pastillas grises) y la web, y el botón dorado [Cómo llegar] (solo si hay dirección o un nombre al que ir).
 * Cada fila sale solo si hay dato; sin ninguna, la tarjeta no sale.
 */
export function FichaComoLlegar({ direccion, transporte, web, onComoLlegar, coloresDeMetro = null }: { direccion: string | null; transporte: NearbyTransit; web: string | null; onComoLlegar: (() => void) | null; coloresDeMetro?: Record<string, string> | null }) {
  const hayTransporte = transporte.metro.length > 0 || transporte.bus.length > 0
  if (!direccion && !hayTransporte && !web) return null
  const caja = (icono: Parameters<typeof Icono>[0]['nombre']) => (
    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px] bg-[#F3E6C8] text-[#6E5018]">
      <Icono nombre={icono} size={17} />
    </span>
  )
  const FILA = 'flex items-center gap-3 py-2.5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-text/[.08]'
  return (
    <div data-ficha-seccion="como-llegar" className={`flex flex-col gap-3 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono="explorar" titulo="Cómo llegar" />
      <div className="flex flex-col">
        {direccion && (
          <div className={FILA}>
            {caja('mapa')}
            <span className="flex-1 text-[15px] font-medium">{direccion}</span>
          </div>
        )}
        {transporte.metro.map((entrada, indice) => (
          <div key={`metro-${indice}`} className={FILA}>
            {caja('metro')}
            <span className="flex flex-1 flex-col gap-1">
              <span className="flex items-center gap-2">
                {entrada.linea && siglasDeMetro(entrada.linea).map((sigla) => <LineaDeMetro key={sigla} sigla={sigla} colores={coloresDeMetro} />)}
                <span className="text-[15px] font-bold">{entrada.parada}</span>
              </span>
              {entrada.nota && <span className="text-[12.5px] text-[#5F6470]">{entrada.nota}</span>}
            </span>
          </div>
        ))}
        {transporte.bus.map((entrada, indice) => (
          <div key={`bus-${indice}`} className={FILA}>
            {caja(entrada.kind === 'tram' ? 'tranvia' : 'bus')}
            <span className="flex flex-1 flex-col gap-1.5">
              <span className="flex flex-wrap gap-1.5">
                {lineasDe(entrada.linea).map((linea) => (
                  <span key={linea} data-linea-de-bus className="flex h-[26px] items-center rounded-lg border border-text/[.16] bg-bg-card px-2 text-[13px] font-semibold text-text">
                    {linea}
                  </span>
                ))}
              </span>
              <span className="text-[12.5px] text-[#5F6470]">{entrada.parada}</span>
              {entrada.nota && <span className="text-[12.5px] text-[#5F6470]">{entrada.nota}</span>}
            </span>
          </div>
        ))}
        {web && (
          <a href={web.startsWith('http') ? web : `https://${web}`} target="_blank" rel="noopener noreferrer" className={`${FILA} text-[13.5px] text-accent-hover hover:text-accent`}>
            {caja('web')}
            <span className="min-w-0 flex-1 truncate">{web.replace(/^https?:\/\//, '')}</span>
          </a>
        )}
      </div>
      {onComoLlegar && (
        <button type="button" onClick={onComoLlegar} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[15.5px] font-bold" style={BOTON_ORO}>
          <Icono nombre="comoIr" size={17} grosor={2} />
          Cómo llegar
        </button>
      )}
    </div>
  )
}

/**
 * (LZ2b1) «Dónde aparcar»: en un destino de coche (Lanzarote) sustituye a «Cómo llegar». El texto corto del aparcamiento de la parada (nuestro, de los datos; `aparcar_verificar` no sale nunca)
 * y [Abrir en Maps] a la coordenada de la parada (su aparcamiento). Sin líneas de transporte. Sin texto, la tarjeta no sale.
 */
export function FichaDondeAparcar({ texto, lat, lng, consulta = null }: { texto: string | null; lat: number | null; lng: number | null; consulta?: string | null }) {
  if (!texto) return null
  // (LZ3b) Por el nombre del sitio y su pueblo, para que Google Maps o Apple Maps lleven donde ellos saben; solo si el nombre es ambiguo o Maps no lo conoce, a nuestra coordenada.
  const enlace = consulta
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`
    : typeof lat === 'number' && typeof lng === 'number' && (lat !== 0 || lng !== 0) ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving` : null
  return (
    <div data-ficha-seccion="donde-aparcar" className={`flex flex-col gap-3 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono="coche" titulo="Dónde aparcar" />
      <p className="m-0 text-[14.5px] leading-[1.5] text-[#3A3F4A]">{texto}</p>
      {enlace && (
        <a href={enlace} target="_blank" rel="noopener noreferrer" className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl text-[15.5px] font-bold" style={BOTON_ORO}>
          Abrir en Maps
          <Icono nombre="flecha" size={15} grosor={2} />
        </a>
      )}
    </div>
  )
}

/**
 * «No necesitas entrada» (la pestaña Entradas de un sitio que no vende entrada pero cobra por acercarse, p. ej. la tasa de la Fontana de Trevi): la tarjeta verde con su frase y, debajo, la tasa con su concepto,
 * su importe y su detalle. TODO viene del dato (`entrada_de_pago` del lugar): sin importe, el bloque va sin números; sin detalle, la tarjeta de debajo no sale.
 */
export function FichaSinEntrada({ bloque }: { bloque: SinEntrada }) {
  const hayTasa = Boolean(bloque.titulo || bloque.concepto) && Boolean(bloque.precio || bloque.detalle)
  return (
    <div data-ficha-seccion="sin-entrada" className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3 rounded-[20px] p-3.5" style={{ background: 'oklch(0.96 0.035 150)', border: '1px solid oklch(0.55 0.11 150 / .3)' }}>
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-white" style={{ background: 'oklch(0.55 0.11 150)' }}>
          <Icono nombre="hecho" size={16} grosor={2.4} />
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-display text-[20px] leading-[1.1]" style={{ color: 'oklch(0.3 0.08 150)' }}>
            No necesitas entrada
          </span>
          {bloque.libre && (
            <span className="text-[13px] leading-[1.45]" style={{ color: 'oklch(0.36 0.07 150)' }}>
              {bloque.libre}
            </span>
          )}
        </span>
      </div>
      {hayTasa && (
        <div className={`${TARJETA} flex flex-col gap-2 p-4`}>
          <span className="flex items-baseline justify-between gap-2.5">
            <span className="font-display text-[19px] leading-[1.1]">{bloque.titulo ?? bloque.concepto}</span>
            {bloque.precio && <span className="font-display text-[26px] leading-none">{bloque.precio}</span>}
          </span>
          {bloque.detalle && <span className="text-[13px] leading-[1.5] text-text/72">{bloque.detalle}</span>}
        </div>
      )}
    </div>
  )
}

/**
 * «✓ Tu entrada: 10:30» (Tanda 6y4, punto 6): la hora de la entrada sale UNA sola vez, aquí. Debajo, sin hora calculada, la línea de llegar antes («Llega unos 30 minutos antes: hay cola de control»,
 * 15 en el Free Tour) y lo que el viajero apuntó (punto de encuentro, n.º de reserva). `children`: [Cambiar] y las marcas.
 */
export function FichaTuEntrada({ hora, nota, children }: { hora: string; nota?: string | null; children?: ReactNode }) {
  return (
    <div data-ficha-seccion="tu-entrada" className="flex flex-col gap-2 rounded-[20px] p-3.5" style={{ background: 'oklch(0.96 0.035 150)', border: '1px solid oklch(0.55 0.11 150 / .3)' }}>
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-white" style={{ background: 'oklch(0.55 0.11 150)' }}>
          <Icono nombre="hecho" size={16} grosor={2.4} />
        </span>
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="font-display text-[20px] leading-[1.1]" style={{ color: 'oklch(0.3 0.08 150)' }}>
            {`Tu entrada: ${hora}`}
          </span>
          {nota && (
            <span className="text-[13px] leading-[1.45]" style={{ color: 'oklch(0.36 0.07 150)' }}>
              {nota}
            </span>
          )}
        </span>
      </div>
      {children}
    </div>
  )
}

/** Un consejo de la pestaña Tips: tarjeta con el círculo oscuro de la bombilla; el «secreto local» lleva su ojo y su etiqueta. */
export function FichaTip({ tipo, texto }: { tipo: 'practico' | 'secreto'; texto: string }) {
  const secreto = tipo === 'secreto'
  return (
    <div data-ficha-seccion="tip" className={`${TARJETA} flex gap-3 p-4`}>
      <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${secreto ? 'bg-accent-lilac text-text' : 'bg-text text-bg'}`}>
        <Icono nombre={secreto ? 'ojo' : 'tips'} size={16} />
      </span>
      <span className="flex flex-1 flex-col gap-0.5">
        {secreto && <span className={OJO}>Secreto local</span>}
        <span className="text-[14.5px] leading-[1.5] text-[#3A3F4A] [text-wrap:pretty]">{texto}</span>
      </span>
    </div>
  )
}
