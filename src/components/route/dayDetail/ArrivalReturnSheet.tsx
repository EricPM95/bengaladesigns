import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Route } from '../../../lib/types'
import { useDestinationExcursions } from '../../../lib/destinationExcursions'
import { construirFicha } from '../../../lib/fichaLlegada'
import { direccionDelAlojamiento } from '../../../lib/direccionAlojamiento'
import { esDiaDeLlegada, paradasParaElTitulo } from '../../../lib/tituloDelDia'
import { displayStopName } from '../../../lib/format'
import { FichaResumen } from './FichaResumen'
import {
  puntoDeLaMitad,
  puntoCorto,
  type ArrivalInfo,
  type ArrivalMedio,
  type ArrivalMode,
  type ArrivalOption,
  type ArrivalPoint,
  type ArrivalTip,
} from '../../../lib/arrivalReturn'
import { openTicketShop } from '../reservas/EntradaCard'
import { usePagoActivo } from '../../../lib/pago'
import { fraseLibreHacia, horaUtilDeBillete } from '../../../../shared/arrival/horaUtil.js'
import { useEnlaceDeTraslados } from '../../../lib/enlaceDeTraslados'
import { ModeIcon } from './ArrivalReturnBar'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { Icono } from '../../ui/Icono'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { AZUL_NOCHE, ORO_SOBRE_NOCHE } from '../../ui/marmol'
import { FichaConsejo, LineaDeMetro, TARJETA_DE_FICHA } from './FichaPiezas'
import { isCivitatisUrl } from '../../../../shared/affiliate/civitatis.js'

type Tab = 'resumen' | 'traslados' | 'tips'

const WEEKDAYS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB']
const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']

/** "MAR 29 SEP" */
function eyebrowDate(dateIso: string | null): string | null {
  if (!dateIso) return null
  const [year, month, day] = dateIso.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return `${WEEKDAYS[date.getUTCDay()]} ${day} ${MONTHS[month - 1]}`
}

const BOOKING_NAME: Record<ArrivalMode, string> = { avion: 'Vuelo', tren: 'Tren', bus: 'Autobús', ferry: 'Ferry', coche: 'En coche' }
const ADD_LABEL: Record<ArrivalMode, string> = { avion: 'Añadir vuelo', tren: 'Añadir tren', bus: 'Añadir autobús', ferry: 'Añadir ferry', coche: '' }
/** El traslado privado solo sale donde llegas lejos de la ciudad: aeropuerto y puerto (no en tren, autobús ni coche). */
const TRASLADO_EN: ArrivalMode[] = ['avion', 'ferry']

export interface ArrivalReturnSheetProps {
  open: boolean
  kind: 'llegada' | 'vuelta'
  /** El viaje: arriba va su mapa entero, el de la pestaña Ruta (PROMPT_UI_REPASO 9). */
  route: Route
  mode: ArrivalMode
  info: ArrivalInfo
  medio: ArrivalMedio | null
  origin: string
  dateIso: string | null
  /** La hora de la reserva (vuelo, tren, a bordo…) o null. */
  time: string | null
  /** El punto elegido en RESERVAS (de pago) o null: sin él se enseñan todos. */
  pointId: string | null
  onEditBooking: () => void
  onClose: () => void
  /** [Explorar restaurantes] de «la comida al llegar»: cierra la ficha y abre EXPLORAR › Restaurantes (con «Recomendados» y «Cerca de mí»). */
  onExplorarRestaurantes?: () => void
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h4 className="font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-text/55">{title}</h4>
      {children}
    </section>
  )
}

/** (V104f, Design «Llegada a Roma» B) Una forma de ir al centro: su tarjeta con el nombre, el precio a la derecha, «★ EL MÁS CÓMODO» arriba, el tiempo y la frecuencia con su reloj y, debajo, la nota. Todo de los datos. */
function OptionRow({ option }: { option: ArrivalOption }) {
  const line = [option.tiempo, option.frecuencia].filter(Boolean).join(' · ')
  return (
    <div data-llegada-opcion={option.mas_comodo ? 'comodo' : 'otra'} className={`flex flex-col gap-1.5 px-4 py-3.5 ${TARJETA_DE_FICHA}`} style={option.mas_comodo ? { boxShadow: 'inset 0 0 0 1.5px rgba(181,138,46,.6),0 14px 26px -20px rgba(28,34,48,.45)' } : undefined}>
      {option.mas_comodo && <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[.14em]" style={{ color: '#8E6820' }}>★ EL MÁS CÓMODO</span>}
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-[15.5px] font-semibold leading-snug text-text">{option.nombre}</p>
        {option.precio && <p className="shrink-0 whitespace-nowrap text-[15.5px] font-bold text-text">{option.precio}</p>}
      </div>
      {line && (
        <p className="flex items-center gap-1.5 text-[13px] font-medium leading-snug text-[#5F6470]">
          <Icono nombre="reloj" size={14} className="flex-none" />
          {line}
        </p>
      )}
      {option.nota && <p className="text-[13px] leading-snug text-[#5F6470]/90">{option.nota}</p>}
    </div>
  )
}

function OptionList({ options }: { options: ArrivalOption[] }) {
  // La más cómoda, la primera.
  const sorted = [...options].sort((a, b) => Number(Boolean(b.mas_comodo)) - Number(Boolean(a.mas_comodo)))
  return <div className="flex flex-col gap-2.5">{sorted.map((option) => <OptionRow key={option.nombre} option={option} />)}</div>
}

/** (V104f) Un texto de los datos en sus frases (una por línea), sin cambiar ni una palabra. */
const frasesDe = (texto: string): string[] => texto.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/).map((f) => f.trim()).filter(Boolean)

/**
 * (V104f, Design «Llegada a Roma» B) «De Termini a tu alojamiento» y «Si aún no puedes entrar»: una tarjeta con su icono, el título de los datos y el texto de los datos en sus frases. Si el texto nombra las líneas de metro
 * («líneas A y B de metro»), salen sus cuadraditos con el color oficial del destino. Nunca se escribe nada que los datos no digan.
 */
function InfoBlock({ block, icono, colores }: { block?: { titulo?: string; texto: string }; icono: Parameters<typeof Icono>[0]['nombre']; colores?: Record<string, string> | null }) {
  if (!block) return null
  const lineas = /l[ií]neas?\s+([A-Z])(?:\s*(?:y|,)\s*([A-Z]))?\s+de metro/i.exec(block.texto)
  const siglas = lineas ? [lineas[1], lineas[2]].filter((x): x is string => Boolean(x)).map((x) => x.toUpperCase()) : []
  return (
    <section data-llegada-info={icono} className={`flex flex-col gap-2.5 px-4 py-4 ${TARJETA_DE_FICHA}`}>
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-[11px] bg-[#F3E6C8] text-[#6E5018]">
          <Icono nombre={icono} size={17} />
        </span>
        <h4 className="min-w-0 flex-1 font-display text-[22px] leading-[1.1] text-text [text-wrap:balance]">{block.titulo ?? ''}</h4>
        {siglas.length > 0 && <span className="flex gap-1">{siglas.map((sigla) => <LineaDeMetro key={sigla} sigla={sigla} colores={colores ?? null} />)}</span>}
      </div>
      <div className="flex flex-col gap-1.5">
        {frasesDe(block.texto).map((frase) => (
          <p key={frase} className="m-0 text-[14px] leading-[1.5] text-[#3A3F4A] [text-wrap:pretty]">
            {frase}
          </p>
        ))}
      </div>
    </section>
  )
}

/** La tarjeta de un traslado privado (Tanda 6t), con el estilo de la tarjeta de entrada de RESERVAS. Nunca el nombre del proveedor y sin precio (el enlace no lo da). */
function TrasladoCard({ title, href, principal = true, valoracion }: { title: string; href: string; principal?: boolean; valoracion?: string | null }) {
  const rosa = 'rgb(var(--accent))'
  return (
    <div className="relative flex min-h-[104px] w-full bg-white" style={{ borderRadius: 18, border: '1px solid rgba(28,34,48,.08)', boxShadow: '0 1px 2px rgba(28,34,48,.05),0 12px 26px -18px rgba(28,34,48,.4)' }}>
      <div className="relative w-[74px] shrink-0 overflow-hidden text-white" style={{ borderRadius: '17px 0 0 17px' }}>
        <span aria-hidden="true" className="absolute inset-0" style={{ clipPath: 'polygon(0 0,100% 0,calc(100% - 22px) 100%,0 100%)', background: rosa }} />
        <span aria-hidden="true" className="absolute bottom-0 left-0 top-0 flex w-[58px] items-center justify-center">
          <ModeIcon mode="coche" size={22} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-[5px] py-3 pl-2.5 pr-3.5">
        <span className="flex items-center gap-1.5 text-text/50" style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase' }}>
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: 'rgba(28,34,48,.35)' }} />
          Traslado privado
        </span>
        <span className="font-display text-text [overflow-wrap:anywhere]" style={{ fontSize: 18, lineHeight: 1.08 }}>
          {title}
        </span>
        <span className="text-text/60" style={{ font: "400 11.5px 'Geist'", lineHeight: 1.3 }}>
          Puerta a puerta · sin trasbordos
        </span>
        {valoracion && (
          <span data-traslado-valoracion className="text-text/70" style={{ font: "600 11.5px 'Geist'", lineHeight: 1.3 }}>
            ★ {valoracion}
          </span>
        )}
        <span className="mt-0.5 flex">
          <button
            type="button"
            onClick={() => openTicketShop(href, 'Abriendo la tienda de traslados…')}
            className={`zona-toque h-8 whitespace-nowrap rounded-full px-3.5 transition-transform active:scale-[.97] ${principal ? 'btn-champan' : ''}`}
            style={principal ? { font: "600 12.5px 'Geist'" } : { ...BOTON_CLARO, height: 32, padding: '0 14px', font: "600 12.5px 'Geist'" }}
          >
            Reservar traslado
          </button>
        </span>
      </div>
    </div>
  )
}

function TipList({ tips }: { tips: ArrivalTip[] }) {
  return (
    <div className="space-y-3">
      {tips.map((tip) => (
        <div key={tip.titulo} className="rounded-2xl border border-text/[.10] bg-bg-card px-3.5 py-3">
          <p className="text-[14px] font-semibold text-text">{tip.titulo}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-text/70">{tip.texto}</p>
        </div>
      ))}
    </div>
  )
}

/**
 * La llegada o la vuelta abiertas (PROMPT_UI, Parte 3): el mapa del viaje arriba (PROMPT_UI_REPASO 9: antes, una foto), X, «LLEGADA · MAR 29 SEP», el título y la reserva
 * con «Editar». Pestañas Resumen / Traslados / Tips, con el contenido del medio (data/dias/<destino>/_llegada.json):
 * a la llegada, todas las formas de ir al centro (la más cómoda primero), la estación y la consigna;
 * a la vuelta, la última tarde (solo su texto), las formas de ir al aeropuerto o la estación, la maleta y la última hora. Sin fuentes y sin
 * ninguna hora que calcule la app (Tanda 6t). Traslados, solo en aeropuerto y puerto, con el enlace del punto.
 */
export function ArrivalReturnSheet(props: ArrivalReturnSheetProps) {
  const { open, kind, route, mode, info, medio, origin, dateIso, time, pointId, onEditBooking, onClose, onExplorarRestaurantes } = props
  const [tab, setTab] = useState<Tab>('resumen')

  const pago = usePagoActivo()
  const [verOtro, setVerOtro] = useState(false)
  const points = medio?.puntos ?? []
  // (Tanda 7: con la hora puesta y sin punto elegido —un viaje de antes—, el del traslado más largo de ese medio.)
  const chosen: ArrivalPoint | null = puntoDeLaMitad(medio, pointId, Boolean(time)).point
  const otro: ArrivalPoint | null = chosen ? (points.find((point) => point.id !== chosen.id) ?? null) : null
  // De pago y con el punto elegido, solo ese punto (o el otro, si el viajero lo quiere mirar); sin elegir, o en la versión gratis, todos.
  const shownPoints: ArrivalPoint[] = pago && chosen ? [verOtro && otro ? otro : chosen] : points

  useEffect(() => {
    if (open) {
      setTab('resumen')
      setVerOtro(false)
    }
  }, [open, kind])

  // LA FICHA (Tanda 7, de pago y con la hora puesta): el resumen del diseño, con «Para tu zona». Sin hora, o en la gratis, la información general de siempre.
  const destino = useDestinationExcursions(route.destination)
  const puntoDeLaFicha: ArrivalPoint | null = shownPoints.length === 1 ? shownPoints[0] : null
  // El día que lleva la llegada (el primero, o el que el motor marca como día 1) y lo que dice de su comida y de su primera parada.
  const diaLlegada = route.days.find((day) => esDiaDeLlegada(route, day)) ?? route.days[0] ?? null
  const comidaAlLlegar = Boolean(diaLlegada?.meals.some((meal) => meal.noRestaurant)) || Boolean(diaLlegada?.arrivalDay?.comida_al_llegar)
  const primeraParada = diaLlegada && !diaLlegada.arrivalDay?.sin_paradas ? (paradasParaElTitulo(diaLlegada)[0]?.name ?? null) : null
  const fraseLibre = useMemo(() => {
    if (!time || mode !== 'avion') return null
    const r = horaUtilDeBillete({ info, medio: 'avion', puntoId: chosen?.id ?? null, zona: null, hora: time }) as { min: number } | null
    return r ? fraseLibreHacia(r.min) : null
  }, [info, time, mode, chosen?.id])
  const ficha = useMemo(() => {
    if (!pago || !time || !medio || !puntoDeLaFicha || mode === 'coche') return null
    return construirFicha({
      kind,
      mode,
      info,
      medio,
      point: puntoDeLaFicha,
      hora: time,
      dateIso,
      mes: route.answers.month ?? null,
      zonaId: route.accommodationZone ?? null,
      zonas: destino.zonasAlojamiento,
      comidaAlLlegar,
      primeraParada: primeraParada ? displayStopName(primeraParada) : null,
    })
  }, [pago, time, medio, puntoDeLaFicha, mode, kind, info, dateIso, route.answers.month, route.accommodationZone, destino.zonasAlojamiento, comidaAlLlegar, primeraParada])
  // (10S2) Un hook va SIEMPRE antes de cualquier `return`: con `medio` aún sin datos, el de abajo se saltaba y, al llegar `medio`, React lanzaba «Rendered more hooks…» («Algo ha ido mal»).
  const enlaceDeTraslados = useEnlaceDeTraslados(route.destination)
  if (!medio) return null
  const arrival = kind === 'llegada'
  const title = arrival ? medio.textos.llegada_titulo : medio.textos.vuelta_titulo.replace('{origen}', origin)
  // Con un solo punto a la vista, su propio texto (Tiburtina no es Termini); con varios, el del medio.
  const onePoint = shownPoints.length === 1 ? shownPoints[0] : null
  const why = (arrival ? onePoint?.por_que_llegada : onePoint?.por_que_vuelta) ?? (arrival ? medio.textos.llegada_por_que : medio.textos.vuelta_por_que)
  // La pestaña «Traslados» (Tanda 6t): solo en aeropuerto y puerto, y solo con el punto que tenga enlace de traslado en los datos. Con el punto elegido en RESERVAS, el de ese punto; sin elegir, los de todos.
  // (Parte 1 de la API de consulta, con el interruptor encendido: el enlace de traslados del destino; si la API no lo da, el de los datos de siempre.)
  // (V104f, regla de Eric) El traslado que se ofrece es SIEMPRE el de Civitatis, con nuestro enlace de afiliado: la pestaña solo sale si Civitatis tiene traslado privado en ese destino (el bloque `traslado_privado` de sus datos de llegada, o el enlace de la API de consulta) y el punto lo lleva marcado.
  const enlaceCivitatis = enlaceDeTraslados ?? (info.traslado_privado?.url && isCivitatisUrl(info.traslado_privado.url) ? info.traslado_privado.url : null)
  const privatePoints = TRASLADO_EN.includes(mode) && enlaceCivitatis ? shownPoints.filter((point) => point.traslado_civitatis) : []
  const valoracionDeTraslados = info.traslado_privado?.nota != null && info.traslado_privado.opiniones != null ? `${String(info.traslado_privado.nota).replace('.', ',')} · ${info.traslado_privado.opiniones.toLocaleString('es-ES')} opiniones` : null
  // Un tip de un punto (`solo_en`) sale solo si ese punto está a la vista (con reserva, el elegido; sin ella, todos); uno con fecha de fin (`hasta`), solo hasta
  // esa fecha (la del viaje o, sin ella, la de hoy).
  const tipDate = dateIso ?? new Date().toISOString().slice(0, 10)
  const tips = (arrival ? medio.tips_llegada : medio.tips_vuelta).filter(
    (tip) => (!tip.solo_en || shownPoints.some((point) => tip.solo_en!.includes(point.id))) && (!tip.hasta || tipDate <= tip.hasta),
  )
  const tabs: Tab[] = ['resumen', ...(privatePoints.length > 0 ? (['traslados'] as const) : []), ...(tips.length > 0 ? (['tips'] as const) : [])]
  const activeTab = tabs.includes(tab) ? tab : 'resumen'
  const eyebrow = [arrival ? 'LLEGADA' : 'VUELTA', eyebrowDate(dateIso)].filter(Boolean).join(' · ')
  const bookingLine = time ? `${BOOKING_NAME[mode]} ${time}${chosen ? ` · ${chosen.nombre}` : ''}` : null
  // La estación, la consigna, la maleta y «Tu última hora» hablan de Termini: solo si lo que se ve pasa por Termini.
  const viaTermini = mode !== 'coche' && shownPoints.every((point) => point.termini !== false)

  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={title} data-llegada-pantalla={kind} data-cmp="ficha" data-fecha-reserva={dateIso ?? undefined} className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-marmol">
          {/* (V104c §1, Design «Llegada a Roma» B y C) PANTALLA COMPLETA y SIN mapa: la cabecera con la cruz a la derecha, la reserva en su cuadro de rayas y las pestañas. */}
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-lg space-y-5 px-4 pb-10" style={{ paddingTop: 'max(18px, env(safe-area-inset-top))' }}>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[.16em]" style={{ color: '#6F4E37' }} data-llegada-eyebrow>{eyebrow}</p>
                  <CruzDeHoja onCerrar={onClose} enLinea />
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: '#1C5A96' }}>
                    <ModeIcon mode={mode} size={24} />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <h1 data-titulo-de-hoja="1" className="titulo-de-hoja text-[28px] leading-[1.1] text-text">{title}</h1>
                    <p className="text-[13px] text-text/60">{arrival ? medio.textos.llegada_sub : medio.textos.vuelta_sub}</p>
                    {/* (LL parte 2) Sin pase la tarjeta de llegada solo INFORMA, sin mover nada: «Con tu vuelo estarás libre hacia las 17:30». */}
                    {arrival && !pago && time && mode === 'avion' && fraseLibre && <p className="text-[13px] text-text/70" data-libre-hacia>{fraseLibre}</p>}
                  </div>
                </div>
                {/* (Tanda 10G: guardar el vuelo o el tren es GRATIS: la fila «+ Añadir vuelo» / «Editar» sale en las dos versiones.) */}
                {mode !== 'coche' && (
                  <div className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5" style={{ border: '1.5px dashed rgba(181,138,46,.5)', background: '#FFFFFF' }} data-llegada-reserva>
                    {/* Los datos se cortan si no caben; la hora clave, nunca. */}
                    <p className="flex min-w-0 items-center gap-1.5 font-mono text-[11.5px] font-medium uppercase tracking-[.1em] text-text/65 max-[479px]:text-[11px] max-[479px]:tracking-[.04em]">
                      <span className="min-w-0 truncate">{bookingLine ?? `Sin ${BOOKING_NAME[mode].toLowerCase()} añadido`}</span>
                    </p>
                    <button type="button" onClick={onEditBooking} data-llegada-editar className="zona-toque h-9 shrink-0 whitespace-nowrap rounded-full border-0 px-4 text-[13.5px] font-bold" style={{ background: AZUL_NOCHE, color: ORO_SOBRE_NOCHE }}>
                      {time ? 'Editar' : `+ ${ADD_LABEL[mode]}`}
                    </button>
                  </div>
                )}
              </div>

              {tabs.length > 1 && (
                <div className="flex gap-1 rounded-full p-1" style={{ background: 'rgba(255,253,248,.7)' }} data-llegada-pestanas>
                  {tabs.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTab(item)}
                      className={`flex-1 rounded-full py-2 text-[13.5px] font-semibold transition-colors ${activeTab === item ? 'text-text' : 'text-text/55 hover:text-text'}`}
                      style={activeTab === item ? { background: '#F6EBCF', border: '1.5px solid #B58A2E' } : { border: '1.5px solid transparent' }}
                    >
                      {item === 'resumen' ? 'Resumen' : item === 'traslados' ? 'Traslados' : 'Tips'}
                    </button>
                  ))}
                </div>
              )}

              {activeTab === 'resumen' && ficha && (
                <FichaResumen
                  ficha={ficha}
                  direccion={direccionDelAlojamiento(route)}
                  onReservarTraslado={privatePoints.length > 0 && tabs.includes('traslados') ? () => setTab('traslados') : undefined}
                  onExplorarRestaurantes={() => onExplorarRestaurantes?.()}
                />
              )}

              {activeTab === 'resumen' && !ficha && (
                <div className="space-y-6">
                  {why && <FichaConsejo etiqueta="Nuestro consejo" texto={why} />}

                  {!arrival && info.ultima_tarde && mode !== 'coche' && (
                    <Section title="Tu última tarde, sin prisas">
                      <p className="text-[13.5px] leading-relaxed text-text/75">{info.ultima_tarde.texto}</p>
                    </Section>
                  )}

                  {shownPoints.map((point) => {
                    const options = arrival ? point.al_centro : point.a_la_salida && point.a_la_salida.length > 0 ? point.a_la_salida : point.al_centro
                    const heading =
                      mode === 'coche'
                        ? 'La ZTL y dónde aparcar'
                        : arrival
                          ? `Desde ${point.nombre}`
                          : `De tu alojamiento a ${point.nombre}`
                    return (
                      <section key={point.id} data-llegada-punto={point.id} className="space-y-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <h4 className="min-w-0 font-display text-[24px] leading-[1.1] text-text">{heading}</h4>
                          {point.distancia && <span className="shrink-0 font-mono text-[11px] font-semibold uppercase tracking-[.08em] text-text/55">{point.distancia}</span>}
                        </div>
                        <OptionList options={options} />
                      </section>
                    )
                  })}

                  {arrival && viaTermini && <InfoBlock block={info.estacion_alojamiento} icono="metro" colores={destino.coloresDeMetro} />}
                  {arrival && viaTermini && <InfoBlock block={info.consigna} icono="maleta" />}
                  {!arrival && viaTermini && <InfoBlock block={info.maleta} icono="maleta" />}

                  {!arrival && viaTermini && info.ultima_hora && info.ultima_hora.length > 0 && (
                    <Section title="Tu última hora">
                      <div className="space-y-2">
                        {info.ultima_hora.map((place) => (
                          <div key={place.nombre} className="rounded-2xl border border-text/[.10] bg-bg-card px-3.5 py-3">
                            <p className="text-[14px] font-medium text-text">{place.nombre}</p>
                            <p className="text-[12.5px] leading-snug text-text/60">{place.texto}</p>
                          </div>
                        ))}
                      </div>
                    </Section>
                  )}
                </div>
              )}

              {activeTab === 'traslados' && (
                <div className="space-y-3" data-llegada-traslados>
                  {/* (V104f, Design «Llegada a Roma» C) La tarjeta destacada, tres líneas con su ✓ y una tarjeta por aeropuerto o puerto. Los textos son los de siempre. */}
                  <div className="relative overflow-hidden rounded-[24px] px-[18px] py-5 text-text" style={{ background: 'linear-gradient(160deg,#FFFDF8,#FBF3E2)', boxShadow: 'inset 0 0 0 1.5px rgba(181,138,46,.6),0 16px 28px -20px rgba(110,80,24,.55)' }}>
                    <span data-traslado-etiqueta className="font-mono text-[10px] font-semibold uppercase tracking-[.16em]" style={{ color: '#8E6820' }}>Traslado privado</span>
                    <p className="relative m-0 mt-2 font-display text-[24px] leading-[1.15]">{arrival ? 'Te esperan a la salida con tu nombre' : 'Te recogen en tu alojamiento'}</p>
                    <p className="relative m-0 mt-1.5 text-[14px] leading-[1.5] text-[#3A3F4A]">Ideal en familia, en grupo o en pareja.</p>
                    <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                      {['Sin colas ni trasbordos', 'Sin cargar con las maletas', arrival ? 'Hasta la puerta de tu alojamiento' : 'Directo hasta el aeropuerto'].map((linea) => (
                        <li key={linea} className="flex items-center gap-2 text-[14px] font-medium text-text">
                          <span aria-hidden="true" className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-[#E3F1E6] text-[#1F6B3A]">
                            <Icono nombre="hecho" size={12} grosor={2.6} />
                          </span>
                          {linea}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {privatePoints.map((point, indice) => (
                    <TrasladoCard key={point.id} principal={indice === 0} valoracion={valoracionDeTraslados} title={arrival ? `Traslado privado de ${puntoCorto(point)} a tu alojamiento` : `Traslado privado de tu alojamiento a ${puntoCorto(point)}`} href={enlaceCivitatis!} />
                  ))}
                </div>
              )}

              {activeTab === 'tips' && <TipList tips={tips} />}
              {pago && chosen && otro && mode !== 'coche' && (
                <p className="pt-1 text-center text-[12px] text-text/60">
                  {verOtro ? '¿Prefieres el tuyo?' : '¿Llegas por otro sitio?'}{' '}
                  <button type="button" onClick={() => setVerOtro((value) => !value)} className="font-semibold text-text underline underline-offset-2">
                    Ver {puntoCorto(verOtro ? chosen : otro)}
                  </button>
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
