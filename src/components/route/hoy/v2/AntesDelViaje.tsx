import { useLayoutEffect, type CSSProperties, type ReactNode, type RefObject } from 'react'
import type { DayPlan, Route, Stop } from '../../../../lib/types'
import { useRouteStore } from '../../../../store/useRouteStore'
import { useReservasFocusStore } from '../../../../store/useReservasFocusStore'
import { useNombreDeDias } from '../../../../lib/tituloDelDia'
import { displayStopName } from '../../../../lib/format'
import { horaCorta } from '../../../../lib/hoyParada'
import { addDaysToIso, todayIso } from '../../../../lib/dateRange'
import { diasEntre } from '../../../../lib/diaDePrueba'
import { cifrasDeUnDia, diaCorto, duracionTexto, horasTexto, kmTexto, listaDeNombres, primerasParadas, rangoCortoDelViaje } from '../../../../lib/diaUnoDeAntes'
import { useLoQueQuedaPorPreparar } from '../../../../hooks/useLoQueQuedaPorPreparar'
import { BOTON_ORO } from '../../../ui/botonesOro'
import { CuadradoFecha } from '../../../ui/CuadradoFecha'
import { ImagenConFundido } from '../../../ui/ImagenConFundido'
import { ESTILO_TARJETA } from '../../../ui/marmol'
import { Icono } from '../../../ui/Icono'
import { Etiqueta } from '../piezas'
import { useFotoDeParada } from './useFotoDeParada'

/**
 * (V113h, Design «HOY antes del viaje», A y B) Las piezas de HOY ANTES del viaje.
 *   · A, sin pase (`HoySinPase`): el fondo azul noche con rayos y lucecitas, «Adelanto · Tu día 1» con las primeras paradas reales y el botón dorado FIJO abajo.
 *   · B, con pase (`HoyConPaseAntes`): la cuenta atrás, «Tu día 1 está preparado» y «Lo que te queda por preparar»; sin candados.
 * Todo sale del viaje abierto y de los datos del destino (nada escrito para Roma o Lanzarote). Ninguna consulta nueva: la ruta ya está en el móvil y lo de RESERVAS lo calculan las mismas cuentas de siempre.
 */

/** Los rayos que giran y las lucecitas del fondo azul noche (decoración: no recibe toques; el contenedor recorta con las esquinas redondas). */
const LUCES: Array<[number, number, number, number]> = [
  [10, 10, 3, 0], [81, 63, 2, 0.3], [152, 116, 2, 0.6], [223, 169, 3, 0.9], [294, 222, 2, 1.2], [40, 260, 2, 1.5], [330, 40, 3, 0.4], [250, 20, 2, 1.1],
]
export function FondoDeNoche({ arriba = '30px 30px 0 0' }: { arriba?: string }): ReactNode {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{ borderRadius: arriba }}>
      {LUCES.map(([x, y, t, d]) => (
        <span key={`${x}-${y}`} className="hoy-noche-brillo absolute rounded-full" style={{ left: x, top: y, width: t, height: t, background: '#F3D88F', opacity: 0.7, animationDelay: `${d}s` }} />
      ))}
      <span className="hoy-noche-giro absolute" style={{ left: '50%', top: -80, marginLeft: -190, width: 380, height: 380, opacity: 0.35, background: 'repeating-conic-gradient(from 0deg,rgba(243,216,143,.38) 0 4deg,transparent 4deg 15deg)', WebkitMaskImage: 'radial-gradient(circle,#000 8%,transparent 62%)', maskImage: 'radial-gradient(circle,#000 8%,transparent 62%)' }} />
    </span>
  )
}

/**
 * El botón de abajo FIJO sobre un desvanecido (el de la captura: el contenido se funde detrás). Es el último hijo de lo que se desliza y se queda pegado abajo mientras se baja; al llegar al final queda en su sitio.
 * Deja sitio al menú que flota (`--alto-menu`). `suelto`: sin quedarse fijo (en A, tras «Ahora no»).
 */
export function BarraFijaDeAbajo({ children, fondo, suelto = false, lado = 16, barraRef, datos }: { children: ReactNode; fondo: 'noche' | 'crema'; suelto?: boolean; /** El relleno de los lados de lo que se desliza: el botón sangra hasta el borde para que el desvanecido llegue de lado a lado. */ lado?: number; barraRef?: RefObject<HTMLDivElement | null>; datos?: Record<string, string> }): ReactNode {
  const color = fondo === 'noche' ? '18,22,42' : '246,240,229'
  return (
    <div
      ref={barraRef}
      {...datos}
      className="z-[5] mt-auto flex flex-none flex-col items-stretch gap-2"
      style={{
        position: suelto ? 'relative' : 'sticky',
        bottom: 0,
        padding: `${suelto ? 16 : DESVANECIDO}px ${lado}px calc(var(--alto-menu) + 8px)`,
        marginLeft: -lado,
        marginRight: -lado,
        background: suelto ? 'transparent' : `linear-gradient(180deg,rgba(${color},0),rgb(${color}) ${DESVANECIDO}px)`,
      }}
    >
      {children}
    </div>
  )
}

/** Lo que mide el desvanecido que hay encima del botón de abajo (px): un trozo del contenido que cae ahí se ve a medias, así que cuenta como «cortado». */
const DESVANECIDO = 48

/**
 * Que en lo primero que se ve al abrir ninguna tarjeta quede CORTADA o a medias detrás del botón de abajo (Eric, V113h). Se mide con el scroll arriba del todo, con la línea donde empieza el desvanecido del botón:
 *   · «Adelanto · Tu día 1» enseña las paradas que caben (al menos una) en vez de quedar cortado;
 *   · la primera fila de tarjetas (o el título) que caería en el desvanecido se baja, con un hueco delante, hasta quedar debajo del botón: la primera vista acaba antes y las tarjetas salen enteras al deslizar.
 * Si la primera fila es la de «Todo lo que hace HOY», baja con su título. Con el botón suelto no hace nada.
 */
export function useQueNoSeCorte(raiz: RefObject<HTMLElement | null>, barra: RefObject<HTMLElement | null>, activo: boolean): void {
  useLayoutEffect(() => {
    const el = raiz.current
    const bar = barra.current
    const scroller = el?.closest<HTMLElement>('[data-hoy="sin-pase"]') ?? null
    if (!el || !scroller) return undefined
    const tarjetas = Array.from(el.querySelectorAll<HTMLElement>('[data-corte-tarjeta]'))
    const titulos = Array.from(el.querySelectorAll<HTMLElement>('[data-corte-titulo]'))
    const adelanto = el.querySelector<HTMLElement>('[data-hoy-adelanto]')
    const filasAdelanto = adelanto ? Array.from(adelanto.querySelectorAll<HTMLElement>('[data-hoy-adelanto-parada]')) : []
    const limpiar = () => {
      for (const t of [...tarjetas, ...titulos]) t.style.marginTop = ''
      if (adelanto) adelanto.style.marginTop = ''
      for (const f of filasAdelanto) f.style.display = 'flex'
    }
    let marco = 0
    const medir = () => {
      limpiar()
      if (!activo || !bar || scroller.scrollTop > 2) return
      const linea = bar.getBoundingClientRect().top
      const solida = linea + DESVANECIDO
      // «Adelanto»: si no cabe entero, menos paradas (siempre una al menos).
      if (adelanto) for (let i = filasAdelanto.length - 1; i > 0 && filasAdelanto[i].getBoundingClientRect().bottom > linea; i--) filasAdelanto[i].style.display = 'none'
      // (V113s) Con el regalo arriba (más alto) ni la primera parada cabe encima del botón: todo «Adelanto» baja, entero, hasta quedar debajo del botón (en vez de enseñar una parada a medias).
      if (adelanto && filasAdelanto[0] && filasAdelanto[0].getBoundingClientRect().bottom > linea) {
        for (const f of filasAdelanto) f.style.display = 'flex'
        adelanto.style.marginTop = `${Math.ceil(solida - adelanto.getBoundingClientRect().top + 2)}px`
        return
      }
      const todos = [...titulos, ...tarjetas].sort((x, y) => (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      const afectado = todos.find((e) => {
        const r = e.getBoundingClientRect()
        return r.bottom > linea + 1 && r.top < solida - 1
      })
      if (!afectado) return
      const poner = (e: HTMLElement, hueco: number) => {
        e.style.marginTop = `${hueco}px`
      }
      const hueco = (e: HTMLElement) => Math.ceil(solida - e.getBoundingClientRect().top + 2)
      // Si es el título, o una tarjeta de la primera fila de su cuadrícula, baja el título (y con él todo lo de debajo).
      const titulo = titulos.find((t) => t === afectado || t.nextElementSibling?.contains(afectado)) ?? null
      const primeraFila = titulo && titulo !== afectado ? Math.abs((titulo.nextElementSibling?.firstElementChild?.getBoundingClientRect().top ?? -999) - afectado.getBoundingClientRect().top) < 3 : false
      if (titulo && (titulo === afectado || primeraFila)) {
        poner(titulo, hueco(titulo))
        return
      }
      const arriba = afectado.getBoundingClientRect().top
      const h = hueco(afectado)
      for (const t of tarjetas) if (Math.abs(t.getBoundingClientRect().top - arriba) < 3) poner(t, h)
    }
    const programar = () => {
      cancelAnimationFrame(marco)
      marco = requestAnimationFrame(medir)
    }
    medir()
    const o = new ResizeObserver(programar)
    o.observe(scroller)
    scroller.addEventListener('scroll', programar, { passive: true })
    o.observe(el)
    if (bar) o.observe(bar)
    return () => {
      cancelAnimationFrame(marco)
      scroller.removeEventListener('scroll', programar)
      o.disconnect()
      limpiar()
    }
  }, [raiz, barra, activo])
}

function FilaDeAdelanto({ parada, ciudad, fecha, candado = true }: { parada: Stop; ciudad: string; fecha: string | null; candado?: boolean }): ReactNode {
  const foto = useFotoDeParada(parada, ciudad, fecha)
  const dura = duracionTexto(parada.durationMinutes || 0)
  const linea = [parada.time ? horaCorta(parada.time) : '', dura].filter(Boolean).join(' · ')
  return (
    <div data-hoy-adelanto-parada style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: 0.85 }}>
      <span style={{ position: 'relative', width: 52, height: 52, flex: 'none', borderRadius: 14, overflow: 'hidden', background: 'linear-gradient(150deg,#3A4258,#1C2230)', filter: 'saturate(.7)' }}>{foto ? <ImagenConFundido src={foto} fondo="transparent" /> : null}</span>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ font: "400 17px/1.05 'Instrument Serif',serif", color: '#FFFDF8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayStopName(parada.name)}</span>
        {linea && <span style={{ font: "500 11px 'Geist',system-ui,sans-serif", color: 'rgba(255,253,248,.55)' }}>{linea}</span>}
      </span>
      {candado && <Icono nombre="candado" size={13} grosor={2} style={{ color: 'rgba(233,199,122,.7)', flex: 'none' }} />}
    </div>
  )
}

/** (V113s) El regalo (la cajita con lazo) de la tarjeta del día de prueba y de su pastilla. */
export function IconoRegalo({ size = 20 }: { size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5V20h14v-7.5M12 8.5V20" />
      <path d="M12 8.5C10 8.5 7.5 8 7.5 6A2 2 0 0 1 9.5 4c1.7 0 2.5 2.2 2.5 4.5zM12 8.5c2 0 4.5-.5 4.5-2.5a2 2 0 0 0-2-2C12.8 4 12 6.2 12 8.5z" />
    </svg>
  )
}

/** «ADELANTO · TU DÍA 1»: las primeras paradas reales del primer día, con su candado (sin pase no se abre HOY hasta su día). Sin paradas (un viaje «la hago yo» aún en blanco), no sale. */
export function AdelantoDelDia1({ route, startIso, esDePrueba = false }: { route: Route; startIso: string | null; /** (V113s) El día 1 ES el día de prueba: sin candados y con «Este día lo tienes gratis». */ esDePrueba?: boolean }): ReactNode {
  const dia: DayPlan | undefined = route.days[0]
  const nombreDe = useNombreDeDias(route)
  const paradas = primerasParadas(dia, 3)
  if (!dia || paradas.length === 0) return null
  // (V113s) Solo las 3 primeras; si hay más, «+ N paradas más · Ver el día entero ›» (lleva a ese día en DÍAS).
  const mas = primerasParadas(dia, 999).length - paradas.length
  const verElDia = () => {
    useRouteStore.getState().setActiveDayId(dia.id)
    useRouteStore.getState().setMode('days')
  }
  const titulo = nombreDe(dia).titulo
  const fecha = startIso ? diaCorto(startIso) : ''
  const derecha = [fecha, titulo].filter(Boolean).join(' · ')
  return (
    <div data-hoy-adelanto style={{ position: 'relative', borderRadius: 20, padding: 14, background: 'rgba(255,255,255,.06)', boxShadow: 'inset 0 0 0 1px rgba(233,199,122,.22)', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#E9C77A', whiteSpace: 'nowrap' }}>ADELANTO · TU DÍA 1</span>
        <span style={{ font: "600 11px 'Geist',system-ui,sans-serif", color: 'rgba(255,253,248,.6)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{derecha}</span>
      </span>
      {esDePrueba && (
        <span data-hoy-adelanto-gratis className="flex items-center gap-2" style={{ height: 34, padding: '0 12px', borderRadius: 999, background: 'rgba(255,255,255,.07)', boxShadow: 'inset 0 0 0 1px rgba(233,199,122,.4)', color: '#F3D88F', font: "600 12px 'Geist',system-ui,sans-serif" }}>
          <IconoRegalo size={15} />
          Este día lo tienes gratis
        </span>
      )}
      {paradas.map((p) => (
        <FilaDeAdelanto key={p.id} parada={p} ciudad={route.destination} fecha={startIso} candado={!esDePrueba} />
      ))}
      {mas > 0 && (
        <span data-hoy-adelanto-mas className="flex items-center justify-between gap-2" style={{ borderTop: '1px solid rgba(233,199,122,.18)', paddingTop: 10, font: "500 12px 'Geist',system-ui,sans-serif", color: 'rgba(255,253,248,.62)' }}>
          <span>{`+ ${mas} ${mas === 1 ? 'parada más' : 'paradas más'}`}</span>
          <button type="button" data-hoy-adelanto-ver-dia onClick={verElDia} className="flex min-h-11 items-center gap-1" style={{ color: '#F3D88F', font: "700 12px 'Geist',system-ui,sans-serif" }}>
            Ver el día entero
            <Icono nombre="adelante" size={12} grosor={2.2} />
          </button>
        </span>
      )}
    </div>
  )
}

/* ───────────────────────────── B · HOY con pase, antes del viaje ───────────────────────────── */

const ROTULO: CSSProperties = { font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#8E6820' }

function irA(modo: 'days' | 'bookings'): void {
  useRouteStore.getState().setMode(modo)
}

function FilaDePreparar({ hecha, titulo, linea, accion, onClick, datos }: { hecha: boolean; titulo: string; linea: string; accion: string; onClick: () => void; datos: string }): ReactNode {
  return (
    <button type="button" onClick={onClick} data-hoy-preparar={datos} data-hecha={hecha ? '1' : '0'} className="flex w-full items-center gap-[11px] text-left" style={{ padding: '9px 18px 9px 2px', minHeight: 44 }}>
      <span className="flex flex-none items-center justify-center rounded-full" style={{ width: 26, height: 26, ...(hecha ? { background: 'var(--dorado-pestana)', color: '#fff' } : { border: '1.5px dashed #C9B48A' }) }}>
        {hecha && <Icono nombre="hecho" size={14} grosor={2.6} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 1 }}>
        <span style={{ font: "600 13.5px 'Geist',system-ui,sans-serif", color: '#2A2418' }}>{titulo}</span>
        <span style={{ font: "500 11px 'Geist',system-ui,sans-serif", color: '#7E7462' }}>{linea}</span>
      </span>
      {!hecha && <span style={{ font: "700 12.5px 'Geist',system-ui,sans-serif", color: '#8E6820', flex: 'none' }}>{accion}</span>}
    </button>
  )
}

/**
 * HOY CON EL PASE, ANTES DEL VIAJE (Design «HOY antes del viaje», B): la cuenta atrás, «Tu día 1 está preparado» (paradas, km y horas reales y la primera parada con su entrada), «Lo que te queda por preparar»
 * (entradas, alojamiento y vuelos, con su ✓ si ya está; cada fila lleva a su bloque de RESERVAS) y [Ver tu día 1] (abre DÍAS en el primer día). Sin candados.
 */
export function HoyConPaseAntes({ route, startIso, simulada }: { route: Route; startIso: string; simulada: string | null }): ReactNode {
  const hoyIso = simulada ?? todayIso()
  const faltan = Math.max(0, diasEntre(hoyIso, startIso))
  const finIso = route.answers.dateRange?.end ?? addDaysToIso(startIso, Math.max(1, route.days.length) - 1)
  const dia: DayPlan | undefined = route.days[0]
  const nombreDe = useNombreDeDias(route)
  const cifras = dia ? cifrasDeUnDia(dia) : null
  const primera = primerasParadas(dia, 1)[0] ?? null
  const foto = useFotoDeParada(primera, route.destination, startIso)
  const queda = useLoQueQuedaPorPreparar()
  const semana = new Intl.DateTimeFormat('es', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${startIso}T12:00:00Z`)).replace('.', '')
  const conParadas = Boolean(cifras && cifras.paradas > 0)
  const verDia1 = () => {
    useRouteStore.getState().setActiveDayId(dia?.id ?? null)
    irA('days')
  }
  const aReservas = (pedir: () => void) => () => {
    pedir()
    irA('bookings')
  }
  const reservas = useReservasFocusStore.getState
  return (
    <div data-hoy-antes-con-pase className="flex flex-1 flex-col gap-3.5">
      <div data-hoy-cuenta-atras={faltan === 1 ? 'manana' : faltan} className="relative flex flex-none items-center gap-4 overflow-hidden" style={{ borderRadius: 24, padding: '16px 18px', background: 'radial-gradient(120% 140% at 0% 0%,#2E3A5E 0%,#1C2230 55%,#12162A 100%)', color: '#FFFDF8', boxShadow: '0 18px 30px -18px rgba(28,34,48,.7)' }}>
        <span aria-hidden="true" className="absolute" style={{ right: 18, top: 10, color: '#E2C27A', opacity: 0.8 }}>
          <svg width="10" height="10" viewBox="0 0 24 24"><path d="M12 1l2 8.5 8.5 2.5-8.5 2.5L12 23l-2-8.5L1.5 12 10 9.5z" fill="currentColor" /></svg>
        </span>
        <span className="flex flex-col" style={{ lineHeight: 1 }}>
          <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#E9C77A' }}>{faltan === 1 ? 'EMPIEZA' : 'FALTAN'}</span>
          {faltan === 1 ? (
            <span data-hoy-faltan="1" style={{ font: "400 44px/1.05 'Instrument Serif',serif", color: '#F3D88F' }}>Mañana</span>
          ) : (
            <span style={{ font: "400 30px/1.05 'Instrument Serif',serif" }}>
              <span data-hoy-faltan={faltan} style={{ fontSize: 52, color: '#F3D88F' }}>{faltan}</span> días
            </span>
          )}
        </span>
        <span aria-hidden="true" style={{ width: 1, alignSelf: 'stretch', background: 'linear-gradient(180deg,transparent,rgba(233,199,122,.5),transparent)' }} />
        <span className="flex min-w-0 flex-col" style={{ gap: 4 }}>
          <span style={{ font: "700 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#E9C77A', textTransform: 'uppercase' }}>{route.destination}</span>
          <span style={{ font: "400 20px/1.1 'Instrument Serif',serif" }}>{rangoCortoDelViaje(startIso, finIso)}</span>
        </span>
      </div>

      <div data-hoy-dia1 className="flex flex-none flex-col" style={{ ...ESTILO_TARJETA, borderRadius: 22, padding: 12, gap: 10 }}>
        <div className="flex items-center gap-3">
          <CuadradoFecha semana={semana} numero={Number(startIso.slice(8, 10))} datos={{ 'data-hoy-dia1-fecha': startIso }} />
          <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 2 }}>
            <span className="flex items-center gap-[5px]" style={ROTULO}>
              {conParadas && <Icono nombre="hecho" size={12} grosor={2.6} />}
              {conParadas ? 'TU DÍA 1 ESTÁ PREPARADO' : 'TU DÍA 1'}
            </span>
            <span style={{ font: "400 22px/1.05 'Instrument Serif',serif", color: '#2A2418' }}>{dia ? nombreDe(dia).titulo : ''}</span>
          </span>
        </div>
        {conParadas && cifras ? (
          <>
            <div data-hoy-dia1-cifras className="flex">
              {[
                { v: String(cifras.paradas), e: cifras.paradas === 1 ? 'PARADA' : 'PARADAS' },
                ...(cifras.km > 0 ? [{ v: kmTexto(cifras.km), e: cifras.enCoche ? 'KM EN COCHE' : 'KM A PIE' }] : []),
                { v: horasTexto(cifras.minutos), e: 'DE ACTIVIDAD' },
              ].map((c, i) => (
                <span key={c.e} className="flex flex-1 flex-col items-center" style={{ gap: 2, ...(i > 0 ? { borderLeft: '1px solid rgba(181,138,46,.25)' } : {}) }}>
                  <span style={{ font: "400 22px/1 'Instrument Serif',serif", color: '#2A2418' }}>{c.v}</span>
                  <span style={{ font: "700 9px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>{c.e}</span>
                </span>
              ))}
            </div>
            {primera && (
              <div data-hoy-primera-parada className="flex items-center gap-2.5" style={{ padding: 8, borderRadius: 14, background: '#FBF6EC' }}>
                <span style={{ position: 'relative', width: 46, height: 46, flex: 'none', borderRadius: 12, overflow: 'hidden', background: 'linear-gradient(150deg,#C9B68E,#8C7A56)' }}>{foto ? <ImagenConFundido src={foto} fondo="transparent" /> : null}</span>
                <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 3 }}>
                  <span style={{ font: "700 9px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>PRIMERA PARADA</span>
                  <span style={{ font: "400 18px/1 'Instrument Serif',serif", color: '#2A2418', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayStopName(primera.name)}{primera.time ? ` · ${horaCorta(primera.time)}` : ''}</span>
                </span>
                {primera.reservedId ? <Etiqueta tono="rojo" datos={{ 'data-hoy-primera-entrada': '1' }}>Entrada</Etiqueta> : null}
              </div>
            )}
          </>
        ) : (
          <span data-hoy-dia1-vacio style={{ font: "500 13px/1.4 'Geist',system-ui,sans-serif", color: '#7E7462' }}>Aún no hay paradas en este día. Cuando las añadas, aquí verás cómo queda.</span>
        )}
      </div>

      {queda && (
        <div data-hoy-por-preparar className="flex flex-none flex-col" style={{ ...ESTILO_TARJETA, borderRadius: 22, padding: '6px 14px' }}>
          <span style={{ ...ROTULO, padding: '6px 2px 2px' }}>LO QUE TE QUEDA POR PREPARAR</span>
          {queda.entradas && (
            <FilaDePreparar
              datos="entradas"
              hecha={queda.entradas.faltan.length === 0}
              titulo="Entradas"
              linea={queda.entradas.faltan.length === 0 ? listaDeNombres(queda.entradas.nombres) : queda.entradas.faltan.length === 1 ? `${queda.entradas.hechas} de ${queda.entradas.total} reservadas · falta ${queda.entradas.faltan[0]}` : `${queda.entradas.hechas} de ${queda.entradas.total} reservadas`}
              accion="Reservar"
              onClick={aReservas(() => reservas().pedir('entradas'))}
            />
          )}
          {queda.entradas && <span aria-hidden="true" style={{ height: 1, background: 'rgba(181,138,46,.15)' }} />}
          <FilaDePreparar
            datos="alojamiento"
            hecha={queda.alojamiento.hecho}
            titulo="Alojamiento"
            linea={queda.alojamiento.hecho ? (queda.alojamiento.conHotel ? `${route.days.length > 1 ? `${route.days.length - 1} noche${route.days.length - 1 === 1 ? '' : 's'}` : 'Tu estancia'} · del ${Number(startIso.slice(8, 10))} al ${Number(finIso.slice(8, 10))}` : 'Zona elegida') : 'Aún no lo has añadido'}
            accion="Añadir"
            onClick={aReservas(() => reservas().pedir('aloj'))}
          />
          {queda.vuelos && <span aria-hidden="true" style={{ height: 1, background: 'rgba(181,138,46,.15)' }} />}
          {queda.vuelos && (
            <FilaDePreparar
              datos="vuelos"
              hecha={queda.vuelos.ida && queda.vuelos.vuelta}
              titulo={queda.vuelos.palabra}
              linea={queda.vuelos.ida && queda.vuelos.vuelta ? 'La ida y la vuelta, guardadas' : !queda.vuelos.ida && !queda.vuelos.vuelta ? 'Aún no los has añadido' : queda.vuelos.ida ? 'Falta la vuelta' : 'Falta la ida'}
              accion="Añadir"
              onClick={aReservas(() => reservas().pedir('llegada', queda.vuelos && queda.vuelos.ida ? 'departure' : 'arrival'))}
            />
          )}
        </div>
      )}

      <BarraFijaDeAbajo fondo="crema" lado={18} datos={{ 'data-hoy-barra-abajo': 'con-pase' }}>
        <button type="button" onClick={verDia1} data-hoy-ver-dia1 className="flex h-[52px] items-center justify-center text-[16px] font-bold" style={{ ...BOTON_ORO, borderRadius: 18 }}>
          Ver tu día 1
        </button>
      </BarraFijaDeAbajo>
    </div>
  )
}

/** Para las pruebas y el cuadro de HOY sin pase: los días que faltan hasta el primer día. */
export const diasQueFaltan = (startIso: string, hoyIso: string): number => Math.max(0, diasEntre(hoyIso, startIso))
