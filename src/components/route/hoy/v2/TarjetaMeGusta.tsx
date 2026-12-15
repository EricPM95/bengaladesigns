import { useEffect, useRef, useState } from 'react'
import type { DayPlan, Route } from '../../../../lib/types'
import { contraer, elSitio, sitioEnPlural } from '../../../../lib/articulos'
import { displayStopName } from '../../../../lib/format'
import { ahoraDeOpinion, apuntarPreguntada, EVENTO_OPINION, opinionDeHoy, opinionPendiente, opinionYaVista, quitarOpinion, ventanaDeOpinion, type Opinion } from '../../../../lib/opinionDeHoy'
import { sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { elegirVariante, ME_GUSTA } from '../../../../lib/textosCompanero'
import { useMeGusta } from '../../../../lib/useMeGusta'
import { useVoz } from '../../../../lib/useVoz'
import { AvisoDelCompanero, CruzDeAviso } from './AvisosHoy'

/** Lo que dura el latido antes de que la tarjeta se vaya (con «reducir movimiento», nada: se va al momento). */
const LATIDO_MS = 420
/** Cada cuánto se mira si ya toca (solo con la pantalla visible; todo en el móvil, sin red). */
const MIRAR_CADA_MS = 15000

const sinMovimiento = (): boolean => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

/** ¿Hay una hoja o pantalla encima (gemas, emblemas, «Guarda un recuerdo»…)? Entonces la pregunta espera. */
const hayAlgoEncima = (): boolean => typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"]') != null

/**
 * (V94b §3; guía §3.11; Design «HOY Tres Piezas», G1 y G3) «¿Qué te ha parecido {sitio}?» después de [He terminado] (o de una comida): la tarjeta del corazón, en la zona de avisos.
 * (V104e §2, Eric) Sale LA ÚLTIMA: unos 10 minutos después de [He terminado], cuando ya no tiene que salir nada más (gemas, emblemas, «Guarda un recuerdo»: `hayAlgoEncima` y `ocupado`); si en ese momento
 * el viajero ya está en la siguiente parada, o está saliendo otra cosa, espera; pasados 30 minutos ya no sale. No sale si el corazón ya está lleno. Tope de 3 al día. Una sola línea gris:
 * «Tu corazón ayuda a otros viajeros a elegir». Al tocar el corazón, late, se llena de rojo y la tarjeta se va. Todo en el móvil: ni Supabase ni red aparte del «me gusta» de siempre.
 */
export function TarjetaMeGusta({ route, day, dateIso, llegadoA = null, ocupado = false }: { route: Route; day: DayPlan; dateIso: string; /** La parada en la que está ahora el viajero (null: en ninguna). */ llegadoA?: string | null; /** Algo más está saliendo ahora (p. ej. [Añadir foto] de «Guarda un recuerdo»). */ ocupado?: boolean }) {
  const [, repintar] = useState(0)
  useEffect(() => {
    const cambia = () => repintar((n) => n + 1)
    window.addEventListener(EVENTO_OPINION, cambia)
    return () => window.removeEventListener(EVENTO_OPINION, cambia)
  }, [])
  const pendiente = sugerenciasDelCompanero() ? opinionPendiente(route.id, dateIso) : null
  // Mientras no toca (o hay algo encima), se vuelve a mirar cada 15 s y justo al llegar la hora; solo con la pantalla visible.
  const nombrePendiente = pendiente?.nombre
  const horaDe = pendiente ? ventanaDeOpinion(pendiente) : null
  useEffect(() => {
    if (!pendiente || !horaDe || opinionYaVista(route.id, pendiente.nombre, dateIso)) return undefined
    const mirar = () => document.visibilityState === 'visible' && repintar((n) => n + 1)
    const id = window.setInterval(mirar, MIRAR_CADA_MS)
    const falta = horaDe.desde - ahoraDeOpinion()
    const t = falta > 0 && falta < 2147483647 ? window.setTimeout(mirar, falta + 50) : 0
    return () => {
      window.clearInterval(id)
      if (t) window.clearTimeout(t)
    }
  }, [nombrePendiente, route.id, dateIso]) // eslint-disable-line react-hooks/exhaustive-deps
  const opinion = pendiente ? opinionDeHoy(route.id, dateIso) : null
  if (!opinion) return null
  // Si el Visto se ha deshecho, ya no hay nada terminado por lo que preguntar.
  if (opinion.tipo === 'sitio' && day.stops.some((s) => s.name === opinion.nombre && !s.checkedInAt)) return null
  // Ya está en la siguiente parada, o hay algo más saliendo: espera (si aún no se ha visto).
  if (!opinionYaVista(route.id, opinion.nombre, dateIso)) {
    const enOtraParada = llegadoA != null && day.stops.some((s) => s.id === llegadoA && s.name !== opinion.nombre)
    if (enOtraParada || ocupado || hayAlgoEncima()) return null
  }
  return <Pregunta key={`${opinion.tipo}:${opinion.nombre}`} route={route} dateIso={dateIso} opinion={opinion} />
}

function Pregunta({ route, dateIso, opinion }: { route: Route; dateIso: string; opinion: Opinion }) {
  const voz = useVoz()
  const gusta = useMeGusta(route.destination, opinion.nombre)
  const [apuntado, setApuntado] = useState(false)
  const limpio = displayStopName(opinion.nombre)
  const sitio = opinion.tipo === 'sitio' ? elSitio(limpio) : limpio
  const variantes = opinion.tipo === 'sitio' ? ME_GUSTA.sitio(voz, sitio, sitioEnPlural(limpio)) : ME_GUSTA.restaurante(voz, sitio)
  // La variante se elige una vez (no cambia al repintar).
  const frase = useRef<string | null>(null)
  if (frase.current == null) frase.current = contraer(elegirVariante(route.id, `gusta:${dateIso}:${opinion.nombre}`, variantes)?.texto ?? variantes[0].texto)
  // Al tocar el corazón: late y la tarjeta se va (con «reducir movimiento», al momento).
  useEffect(() => {
    if (!apuntado) return undefined
    const t = window.setTimeout(() => quitarOpinion(route.id, opinion.nombre), sinMovimiento() ? 0 : LATIDO_MS)
    return () => window.clearTimeout(t)
  }, [apuntado, route.id, opinion.nombre])
  // Si el corazón ya está lleno (lo dio en la parada o en la ficha), la pregunta no sale.
  if (!apuntado && (!gusta.enCatalogo || gusta.marcado)) return null
  return (
    <AvisoDelCompanero id={`gusta:${opinion.nombre}`} tipo="gusta" viaje={route.id} dateIso={dateIso}>
      <Apunta viaje={route.id} opinion={opinion} />
      <FilaMeGusta
        frase={frase.current}
        lleno={apuntado}
        onCorazon={() => {
          if (!gusta.marcado) gusta.alternar()
          setApuntado(true)
        }}
        onCerrar={() => quitarOpinion(route.id, opinion.nombre)}
        datos={{ 'data-hoy-gusta': apuntado ? 'apuntado' : opinion.tipo, 'data-sitio': opinion.nombre }}
      />
    </AvisoDelCompanero>
  )
}

/** La tarjeta (también la usa el estudio de sonidos). Con `lleno`, el corazón está lleno de rojo y late. */
export function FilaMeGusta({ frase, lleno = false, onCorazon, onCerrar, datos }: { frase: string; lleno?: boolean; onCorazon: () => void; onCerrar: () => void; datos?: Record<string, string> }) {
  return (
    <div {...datos} className="flex flex-none items-center gap-3 rounded-[22px] py-3 pl-3 pr-2" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.45)', boxShadow: '0 12px 22px -18px rgba(28,34,48,.5)', color: '#1C2230' }}>
      <button type="button" disabled={lleno} aria-label={lleno ? 'Me gusta apuntado' : 'Me gusta'} data-gusta-corazon aria-pressed={lleno} onClick={onCorazon} className="flex h-12 w-12 flex-none items-center justify-center rounded-full" style={{ background: lleno ? '#FBE3EA' : '#FFFDF8', border: `1px solid ${lleno ? '#C2325A' : '#B58A2E'}`, color: lleno ? '#C2325A' : '#8E6820' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill={lleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={lleno ? 'corazon-latido' : undefined}>
          <path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.5a4.1 4.1 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20z" />
        </svg>
      </button>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b data-gusta-frase className="text-[14.5px] leading-[1.3]">{frase}</b>
        <span data-gusta-ayuda className="text-[12.5px] font-medium leading-[1.3]" style={{ color: 'rgba(28,34,48,.6)' }}>{ME_GUSTA.ayuda}</span>
      </span>
      <CruzDeAviso onClick={onCerrar} />
    </div>
  )
}

/** Cuenta para el tope de 3 cuando se ve de verdad. */
function Apunta({ viaje, opinion }: { viaje: string; opinion: Opinion }) {
  useEffect(() => apuntarPreguntada(viaje, opinion), [viaje, opinion.nombre]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
