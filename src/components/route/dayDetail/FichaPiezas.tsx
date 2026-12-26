import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Icono } from '../../ui/Icono'
import type { SinEntrada } from '../../../lib/destinationExcursions'
import type { NearbyTransit } from '../../../lib/nearbyTransitApi'
import { BOTON_ORO } from '../../ui/botonesOro'
import { FONDO_ENTRADA } from '../reservas/EntradaEdgeTab'
import { ESTILO_DORADO_PESTANA, ESTILO_TARJETA } from '../../ui/marmol'

/**
 * Las piezas del diseño nuevo de la ficha de cada lugar (Tanda 6y4, «Ficha Lugar.dc.html»): solo aspecto. `StopDetailSheet` las monta con los datos de NUESTROS datos; cada pieza que no recibe datos NO pinta nada
 * (una sección sin datos no sale). Los textos que ve el viajero vienen siempre de fuera; aquí no hay ni un texto de ejemplo del diseño.
 */

// (V103g, Design «Ficha de parada») UNA tarjeta para todo lo que hay debajo de las pestañas: blanca, esquinas de 24 y su sombra suave, sin borde.
// (V124c) La MISMA tarjeta que «Tus recuerdos»: blanca, borde fino dorado y sombra (las variables de `index.css`). En la ficha no hay ninguna caja ni franja de otro color.
export const TARJETA_DE_FICHA = 'rounded-[24px] border border-[color:var(--tarjeta-borde)] [background:var(--tarjeta-fondo)] [box-shadow:var(--tarjeta-sombra)]'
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
    <div data-ficha-seccion="consejo" className={`relative overflow-hidden px-[18px] py-5 text-text ${TARJETA_DE_FICHA}`}>
      <span aria-hidden="true" className="absolute -top-1.5 right-3.5 font-display text-[96px] leading-none" style={{ color: 'rgba(181,138,46,.25)' }}>
        “
      </span>
      <span data-ficha-consejo-etiqueta className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[.16em]" style={{ color: '#8E6820' }}>
        <Icono nombre={etiqueta === 'El mejor momento' ? 'amanecer' : 'bombilla'} size={16} grosor={1.8} style={{ color: '#B58A2E' }} />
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

/** (V103g; V124c: la tarjeta blanca de la ficha) «Por qué te lo recomendamos». */
export function FichaPorQue({ texto }: { texto: string }) {
  return (
    <div data-ficha-seccion="por-que" className={`p-[18px] ${TARJETA_DE_FICHA}`}>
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

/** Cuando las pestañas están pegadas arriba de la lista, dónde poner una copia del fondo de la ficha (`[data-ficha-panel]`) para que quede pixel con pixel sobre la de detrás; si no están pegadas, null (transparentes). */
function useFondoAlPegarse(caja: RefObject<HTMLDivElement | null>, activo: boolean): CSSProperties | null {
  const [fondo, setFondo] = useState<CSSProperties | null>(null)
  useLayoutEffect(() => {
    const el = caja.current
    const lista = el?.closest<HTMLElement>('.overflow-y-auto')
    const panel = el?.closest<HTMLElement>('[data-ficha-panel]')
    if (!activo || !el || !lista || !panel) return undefined
    const mirar = () => {
      const c = el.getBoundingClientRect()
      const p = panel.getBoundingClientRect()
      if (c.top > lista.getBoundingClientRect().top + 0.5) return setFondo(null)
      const nuevo = { left: p.left - c.left, top: p.top - c.top, width: p.width, height: p.height }
      setFondo((antes) => (antes && antes.left === nuevo.left && antes.top === nuevo.top && antes.width === nuevo.width && antes.height === nuevo.height ? antes : nuevo))
    }
    mirar()
    lista.addEventListener('scroll', mirar, { passive: true })
    // El panel cambia de alto al arrastrar el mapa: se vuelve a mirar.
    const vigia = new ResizeObserver(mirar)
    vigia.observe(panel)
    return () => {
      lista.removeEventListener('scroll', mirar)
      vigia.disconnect()
    }
  }, [caja, activo])
  return fondo
}

/** Las pestañas de la ficha (Resumen · Entradas · Tips · Logros), como en Design «Ficha de parada» (V111f, Y1 y K): píldora blanca y la elegida en la pastilla dorada de la pestaña (la del menú). Pegadas arriba al hacer scroll. */
export function FichaPestanas<T extends string>({ pestanas, activa, onPick }: { pestanas: { id: T; label: string; /** (10S10 §7) El número de la pestaña (Entradas · 9), dentro del icono de la entrada. */ numero?: number }[]; activa: T; onPick: (id: T) => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const fondo = useFondoAlPegarse(caja, pestanas.length >= 2)
  if (pestanas.length < 2) return null
  return (
    <div ref={caja} data-ficha-pestanas data-pegadas={fondo ? '1' : '0'} className="sticky top-0 z-[4] -mx-4 py-2 px-4">
      {/* (V124c, punto 1) Nunca una franja de color: pegadas arriba, detrás va el MISMO fondo de la ficha, en su mismo sitio, para que lo que sube no se cruce con las pestañas. */}
      {fondo && (
        <span aria-hidden="true" data-fondo-de-pestanas className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <span className="bg-marmol absolute" style={fondo} />
        </span>
      )}
      <div className="flex gap-0.5 rounded-full p-1" style={ESTILO_TARJETA}>
        {pestanas.map((pestana) => (
          <button
            key={pestana.id}
            type="button"
            onClick={() => onPick(pestana.id)}
            aria-pressed={activa === pestana.id}
            className={`zona-toque flex h-[42px] flex-auto items-center justify-center whitespace-nowrap rounded-full px-1.5 text-[14.5px] text-text transition-colors duration-200 ${activa === pestana.id ? 'font-bold' : 'font-semibold'}`}
            style={activa === pestana.id ? ESTILO_DORADO_PESTANA : undefined}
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
            {numerar && indice < puntos.length - 1 && <span aria-hidden="true" className="absolute -bottom-0.5 left-[15px] top-[34px] w-0.5" style={{ background: 'repeating-linear-gradient(180deg,#C9B07A 0 4px,transparent 4px 8px)' }} />}
            {numerar && (
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full font-display text-[19px] leading-none" data-ficha-numero-perla style={{ background: 'radial-gradient(circle at 32% 28%,#FFFFFF,#EFE8DA 62%,#DCD2BF)', color: '#6A5A36', boxShadow: '0 0 0 1px rgba(181,138,46,.35),0 3px 6px -3px rgba(110,80,24,.45)' }}>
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

/** (V104f) La caja del horario de la ficha (Design «Horario de la ficha» A, B y C): el horario del día de la visita con sus horas en grande. */
export interface CajaDeHorario {
  /** «Abre todos los días», «Cerrado los lunes»… */
  titulo: string
  /** «EN TU VIAJE · INVIERNO» (la temporada solo si el sitio tiene otra distinta). null = sin etiqueta. */
  etiqueta: string | null
  /** Ese día no abre: la caja dice «Cerrado» y no lleva horas. */
  cerrado: boolean
  /** Los tramos del día («8:30» «16:30»). Dos o más = mañana y tarde, con «Cerrado» en medio (caso C). */
  tramos: { abre: string; cierra: string }[]
  /** «15:30», si los datos lo traen. */
  ultimaEntrada: string | null
  /** Solo true si la hora de la visita cae dentro del horario: sale la pastilla verde. */
  abiertoALaHora: boolean
}

/** (V104f) Una nota con su icono y su color, de los datos del sitio: fechas cerrado (rojo), entrada gratis (verde) o bueno saber (azul). */
export interface NotaDeHorario {
  tipo: 'cerrado' | 'gratis' | 'saber'
  texto: string
}

const SVG_NOTA = { stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const
const NOTAS: Record<NotaDeHorario['tipo'], { titulo: string; fondo: string; color: string; d: string[] }> = {
  cerrado: { titulo: 'Fechas cerrado', fondo: '#FBE9EB', color: '#B3263E', d: ['M4 6h16v14H4zM4 10h16M9 3v4M15 3v4M9.5 13l5 5M14.5 13l-5 5'] },
  gratis: { titulo: 'Entrada gratis', fondo: '#E3F1E6', color: '#1F6B3A', d: ['M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V4H4z', 'M12 4v16'] },
  saber: { titulo: 'Bueno saber', fondo: '#E8EEF6', color: '#2E5A8C', d: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 11v5M12 8h.01'] },
}

/** (V104f) La etiqueta de lo que se enseña en la fila de un tramo: «MAÑANA» si abre antes de las 14:00, «TARDE» si no. */
const esDeManana = (abre: string) => Number(abre.split(':')[0]) < 14
const cero = (hora: string) => hora.padStart(5, '0')

/**
 * «Horario» (V104f, Design «Horario de la ficha»): arriba la caja del horario de tu viaje con su temporada; debajo, siempre, el de la otra temporada (si es distinto);
 * después cada nota con su icono y su color (de los datos; sin dato no sale). Todo opcional: sin nada que decir, la tarjeta no sale.
 * Fuera del dibujo y apuntado en DECISIONES: los avisos del sitio (`avisosRojos`, `avisoGris`) y el aviso de «Visitable todo el año» de un sitio sin caja se mantienen.
 */
export function FichaHorario({
  caja = null,
  aviso,
  avisosRojos = [],
  avisoGris = null,
  otraTemporada = null,
  notas = [],
  parrafos = [],
}: {
  caja?: CajaDeHorario | null
  /** Solo se usa si no hay caja (un sitio sin horas): «Visitable todo el año». */
  aviso?: { texto: string; tono: 'ok' | 'cierra' } | null
  avisosRojos?: string[]
  avisoGris?: string | null
  /** La línea gris de la otra temporada, sin fecha («En verano abre de 08:30 a 19:15»). */
  otraTemporada?: string | null
  notas?: NotaDeHorario[]
  parrafos?: string[]
}) {
  if (!caja && !aviso && avisosRojos.length === 0 && !avisoGris && notas.length === 0 && parrafos.length === 0) return null
  const dosTramos = caja && !caja.cerrado && caja.tramos.length >= 2
  const pastilla = caja?.abiertoALaHora && (
    <span data-horario-abierto="1" className="flex h-7 items-center gap-1.5 self-start rounded-full bg-[#E3F1E6] px-[11px] text-[13px] font-semibold text-[#1F6B3A]">
      <Icono nombre="hecho" size={13} grosor={2.6} className="flex-none" />
      Abierto a la hora de tu visita
    </span>
  )
  return (
    <div data-ficha-seccion="horario" className={`flex flex-col gap-3 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono="reloj" titulo="Horario" />
      {caja && (
        <div data-horario-caja="1" className={`flex flex-col rounded-[18px] bg-[#F7F1E4] p-3.5 ${dosTramos ? 'gap-2' : 'gap-2.5'}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14.5px] font-semibold text-text">{caja.titulo}</span>
            {caja.etiqueta && <span data-horario-etiqueta="1" className="flex-none font-mono text-[9.5px] font-semibold uppercase tracking-[.14em] text-[#8E6820]">{caja.etiqueta}</span>}
          </div>
          {caja.cerrado ? (
            <div data-horario-fila="cerrado" className="flex items-center gap-3 rounded-[14px] bg-[#FBE9EB] px-3.5 py-2.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[.12em] text-[#B3263E]">CERRADO</span>
              <span className="font-display text-[22px] leading-none text-[#B3263E]">Ese día no abre</span>
            </div>
          ) : dosTramos ? (
            caja.tramos.flatMap((tramo, indice) => {
              const manana = esDeManana(tramo.abre)
              const fila = (
                <div key={`t${indice}`} data-horario-fila={manana ? 'manana' : 'tarde'} className="flex items-center gap-3 rounded-[14px] bg-bg-card px-3.5 py-2.5">
                  <span className="flex w-[92px] flex-none items-center gap-[7px] font-mono text-[10.5px] font-semibold uppercase tracking-[.12em] text-[#8A7F6C]">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" {...SVG_NOTA} style={{ color: '#8E6820' }} className="flex-none">
                      <path d={manana ? 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4' : 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'} />
                    </svg>
                    {manana ? 'MAÑANA' : 'TARDE'}
                  </span>
                  <span className="font-display text-[28px] leading-none text-text">{cero(tramo.abre)}</span>
                  <span className="font-display text-[20px] leading-none text-[#B8AE9C]">→</span>
                  <span className="font-display text-[28px] leading-none text-text">{cero(tramo.cierra)}</span>
                </div>
              )
              const siguiente = caja.tramos[indice + 1]
              if (!siguiente) return [fila]
              return [
                fila,
                <div key={`c${indice}`} data-horario-fila="cerrado" className="flex items-center gap-3 rounded-[14px] bg-[#FBE9EB] px-3.5 py-2.5">
                  <span className="flex w-[92px] flex-none items-center gap-[7px] font-mono text-[10.5px] font-semibold uppercase tracking-[.12em] text-[#B3263E]">
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" {...SVG_NOTA} className="flex-none">
                      <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" />
                    </svg>
                    CERRADO
                  </span>
                  <span className="font-display text-[28px] leading-none text-[#B3263E]">{cero(tramo.cierra)}</span>
                  <span className="font-display text-[20px] leading-none text-[#D99AA4]">→</span>
                  <span className="font-display text-[28px] leading-none text-[#B3263E]">{cero(siguiente.abre)}</span>
                </div>,
              ]
            })
          ) : (
            <div className="flex gap-2">
              {([['ABRE', caja.tramos[0]?.abre], ['CIERRA', caja.tramos.at(-1)?.cierra]] as const).map(([rotulo, hora]) => (
                <span key={rotulo} data-horario-hora={rotulo === 'ABRE' ? 'abre' : 'cierra'} className="flex flex-1 flex-col gap-0.5 rounded-[14px] bg-bg-card px-3 py-2.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[.14em] text-[#8A7F6C]">{rotulo}</span>
                  <span className="font-display text-[30px] leading-none text-text">{hora ? cero(hora) : '—'}</span>
                </span>
              ))}
            </div>
          )}
          {!caja.cerrado && caja.ultimaEntrada && (
            <span data-horario-ultima="1" className="flex items-center gap-[7px] text-[13.5px] font-medium text-[#5F6470]">
              <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" {...SVG_NOTA} style={{ color: '#8E6820' }} className="flex-none">
                <path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V4H4z" />
              </svg>
              Última entrada a las {caja.ultimaEntrada}
            </span>
          )}
          {pastilla}
        </div>
      )}
      {!caja && aviso && (
        <div
          className="flex items-center gap-2 self-start rounded-xl px-3 py-2 text-[13.5px] font-semibold leading-[1.35]"
          style={aviso.tono === 'ok' ? { background: '#E3F1E6', color: '#1F6B3A' } : { background: 'rgb(var(--accent-red) / .12)', color: 'rgb(var(--accent-red))' }}
        >
          <Icono nombre={aviso.tono === 'ok' ? 'hecho' : 'reloj'} size={15} grosor={2.2} className="flex-none" />
          {aviso.texto}
        </div>
      )}
      {otraTemporada && (
        <p data-otra-temporada="1" className="m-0 px-1.5 text-[14px] font-medium leading-[1.4] text-[#8A8F98]">
          {otraTemporada}
        </p>
      )}
      {(avisosRojos.length > 0 || avisoGris) && (
        <div className="flex flex-col gap-1.5">
          {avisosRojos.map((texto) => (
            <p key={texto} className="m-0 text-[13.5px] font-medium leading-[1.4] text-accent-red">
              {texto}
            </p>
          ))}
          {avisoGris && <p className="m-0 text-[13.5px] leading-[1.4] text-text-muted">{avisoGris}</p>}
        </div>
      )}
      {notas.length > 0 && <div className="my-0.5 h-px bg-text/[.08]" />}
      {notas.map((nota) => {
        const estilo = NOTAS[nota.tipo]
        return (
          <div key={nota.tipo} data-horario-nota={nota.tipo} className="flex items-start gap-3 rounded-2xl px-3.5 py-3" style={{ background: estilo.fondo }}>
            <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-[11px] bg-bg-card" style={{ color: estilo.color }}>
              <svg width="18" height="18" viewBox="0 0 24 24" {...SVG_NOTA}>
                {estilo.d.map((d) => (
                  <path key={d} d={d} strokeDasharray={nota.tipo === 'gratis' && d === 'M12 4v16' ? '2 2' : undefined} />
                ))}
              </svg>
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[14px] font-bold" style={{ color: estilo.color }}>{estilo.titulo}</span>
              <span className="text-[13.5px] leading-[1.4] text-[#3A3F4A] [text-wrap:pretty]">{nota.texto}</span>
            </span>
          </div>
        )
      })}
      {parrafos.map((texto, indice) => (
        <p key={indice} className="m-0 text-[14.5px] leading-[1.5] text-[#3A3F4A] [text-wrap:pretty]">
          {texto}
        </p>
      ))}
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
export function FichaComoLlegar({ direccion, transporte, web, onComoLlegar, coloresDeMetro = null, titulo = 'Cómo llegar', icono = 'explorar', soloMetro = false, iconoDeDireccion = 'mapa' }: { direccion: string | null; transporte: NearbyTransit; web: string | null; onComoLlegar: (() => void) | null; coloresDeMetro?: Record<string, string> | null; /** (V104b) El Free Tour la usa como «Punto de encuentro»: su dirección y su metro, sin buses. */ titulo?: string; icono?: Parameters<typeof Icono>[0]['nombre']; soloMetro?: boolean; iconoDeDireccion?: Parameters<typeof Icono>[0]['nombre'] }) {
  if (soloMetro) transporte = { ...transporte, bus: [] }
  const hayTransporte = transporte.metro.length > 0 || transporte.bus.length > 0
  if (!direccion && !hayTransporte && !web) return null
  const caja = (icono: Parameters<typeof Icono>[0]['nombre']) => (
    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px] bg-[#F3E6C8] text-[#6E5018]">
      <Icono nombre={icono} size={17} />
    </span>
  )
  const FILA = 'flex items-center gap-3 py-2.5 [&:not(:last-child)]:border-b [&:not(:last-child)]:border-text/[.08]'
  return (
    <div data-ficha-seccion={titulo === 'Cómo llegar' ? 'como-llegar' : 'punto-de-encuentro'} className={`flex flex-col gap-3 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono={icono} titulo={titulo} />
      <div className="flex flex-col">
        {direccion && (
          <div className={FILA}>
            {caja(iconoDeDireccion)}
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
      <div className={`flex items-center gap-3 p-3.5 ${TARJETA}`}>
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

/**
 * (V104b, Design «Ficha de parada» › «FREE TOUR · PESTAÑA RESUMEN») «Con este Free Tour verás»: la tarjeta con la lista de lo que recorre el tour, cada punto con su tick verde. Sin puntos, nada.
 */
export function FichaListaConTicks({ titulo, puntos }: { titulo: string; puntos: readonly string[] }) {
  if (puntos.length === 0) return null
  return (
    <div data-ficha-seccion="free-tour-veras" className={`flex flex-col gap-3 px-4 py-[18px] ${TARJETA}`}>
      <CabeceraDeSeccion icono="ojo" titulo={titulo} />
      <div className="flex flex-col gap-2.5 rounded-[18px] bg-[#FBF4E4] p-3.5">
        {puntos.map((punto, indice) => (
          <span key={`${punto}-${indice}`} className="flex items-center gap-2.5">
            <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-[#DCEFE1] text-[#1F6B3A]">
              <Icono nombre="hecho" size={12} grosor={3.2} />
            </span>
            <span className="text-[15px] font-medium leading-[1.4]">{punto}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/**
 * (V104b) «El tour termina en {sitio}»: la tarjeta naranja con los cubiertos. `linea` es la frase de debajo («Te hemos buscado la comida por esa zona.», solo si el día tiene la comida justo después) y
 * `extra`, lo que añade el destino si hay algo (el mercadillo de Teguise). Sin sitio ni texto, nada.
 */
export function FichaTerminaEn({ sitio, linea = null, extra = null }: { sitio: string | null; linea?: string | null; extra?: string | null }) {
  if (!sitio && !linea && !extra) return null
  return (
    <div data-ficha-seccion="free-tour-termina" className={`flex items-center gap-3.5 p-4 ${TARJETA}`}>
      <span aria-hidden="true" className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-2xl bg-[#FBE3CF] text-[#A8481E]" style={{ boxShadow: '0 6px 12px -8px rgba(150,70,30,.6)' }}>
        <Icono nombre="comida" size={24} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {sitio && <span className="font-mono text-[10px] font-semibold uppercase tracking-[.16em] text-[#A8481E]">El tour termina en</span>}
        {sitio && <span className="font-display text-[24px] leading-none">{sitio}</span>}
        {linea && <span className="text-[13.5px] leading-[1.35] text-[#5A3A28]">{linea}</span>}
        {extra && <span className="text-[13.5px] leading-[1.35] text-[#5A3A28]">{extra}</span>}
      </span>
    </div>
  )
}

/**
 * (V104b) Lo que dice el texto de «dónde acaba» del Free Tour (`Stop.freeTourEnd`, que arma el motor): el sitio, si la comida es justo después y lo que añade el destino. Un texto que no tiene esa forma
 * (un viaje guardado de antes) sale entero como `extra`, sin sitio.
 */
export function leerFinDelFreeTour(texto: string | null | undefined): { sitio: string | null; comida: boolean; extra: string | null } | null {
  const limpio = (texto ?? '').trim()
  if (!limpio) return null
  const m = /^El tour acaba en (.+?)(?::\s*te hemos buscado la comida por esa zona[^.]*\.|\.)(?:\s+(.*))?$/i.exec(limpio)
  if (!m) return { sitio: null, comida: false, extra: limpio }
  return { sitio: m[1].trim(), comida: /te hemos buscado la comida/i.test(limpio), extra: m[2]?.trim() || null }
}
