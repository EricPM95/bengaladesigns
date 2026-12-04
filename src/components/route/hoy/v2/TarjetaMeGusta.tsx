import { useEffect, useRef, useState } from 'react'
import type { DayPlan, Route } from '../../../../lib/types'
import { contraer, elSitio, sitioEnPlural } from '../../../../lib/articulos'
import { displayStopName } from '../../../../lib/format'
import { apuntarPreguntada, EVENTO_OPINION, opinionDeHoy, quitarOpinion, type Opinion } from '../../../../lib/opinionDeHoy'
import { sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { elegirVariante, ME_GUSTA } from '../../../../lib/textosCompanero'
import { useMeGusta } from '../../../../lib/useMeGusta'
import { useVoz } from '../../../../lib/useVoz'
import { AvisoDelCompanero, CruzDeAviso } from './AvisosHoy'

/** Lo que tarda en irse el «¡Apuntado!». */
const SE_VA_EN_MS = 3500

/**
 * (V94b §3; guía §3.11; Design «HOY Tres Piezas», G1 y G2) «¿Te ha gustado {sitio}?» después de [He terminado] (o de una comida): la tarjeta del corazón, en la zona de avisos. Pregunta SIEMPRE por lo que se acaba
 * de terminar. Al tocar el corazón, «¡Apuntado!» y se va sola. Solo en sitios del catálogo que aún no tienen su «me gusta».
 */
export function TarjetaMeGusta({ route, day, dateIso }: { route: Route; day: DayPlan; dateIso: string }) {
  const [, repintar] = useState(0)
  useEffect(() => {
    const cambia = () => repintar((n) => n + 1)
    window.addEventListener(EVENTO_OPINION, cambia)
    return () => window.removeEventListener(EVENTO_OPINION, cambia)
  }, [])
  const opinion = sugerenciasDelCompanero() ? opinionDeHoy(route.id, dateIso) : null
  if (!opinion) return null
  // Si el Visto se ha deshecho, ya no hay nada terminado por lo que preguntar.
  if (opinion.tipo === 'sitio' && day.stops.some((s) => s.name === opinion.nombre && !s.checkedInAt)) return null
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
  useEffect(() => {
    if (!apuntado) return
    const t = window.setTimeout(() => quitarOpinion(route.id, opinion.nombre), SE_VA_EN_MS)
    return () => window.clearTimeout(t)
  }, [apuntado, route.id, opinion.nombre])
  if (!apuntado && (!gusta.enCatalogo || gusta.marcado)) return null
  const [titulo, ...resto] = ME_GUSTA.apuntado(voz).split('! ')
  return (
    <AvisoDelCompanero id={`gusta:${opinion.nombre}`} tipo="gusta" viaje={route.id} dateIso={dateIso}>
      <Apunta viaje={route.id} opinion={opinion} />
      <FilaMeGusta
        frase={apuntado ? `${titulo}!` : frase.current}
        gracias={apuntado ? resto.join('! ') : null}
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

/** La tarjeta (también la usa el estudio de sonidos). Con `gracias`, ya está apuntado. */
export function FilaMeGusta({ frase, gracias, onCorazon, onCerrar, datos }: { frase: string; gracias: string | null; onCorazon: () => void; onCerrar: () => void; datos?: Record<string, string> }) {
  const apuntado = gracias != null
  return (
    <div {...datos} className="flex flex-none items-center gap-3 rounded-[22px] py-3 pl-3 pr-2" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.45)', boxShadow: '0 12px 22px -18px rgba(28,34,48,.5)', color: '#1C2230' }}>
      <button type="button" disabled={apuntado} aria-label={apuntado ? 'Me gusta apuntado' : 'Me gusta'} data-gusta-corazon onClick={onCorazon} className="flex h-12 w-12 flex-none items-center justify-center rounded-full" style={{ background: apuntado ? '#F3E3B2' : '#FFFDF8', border: '1px solid #B58A2E', color: '#8E6820' }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill={apuntado ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20s-7.5-4.6-7.5-10.2A4.1 4.1 0 0 1 12 7.5a4.1 4.1 0 0 1 7.5 2.3C19.5 15.4 12 20 12 20z" />
        </svg>
      </button>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b data-gusta-frase className="text-[14.5px] leading-[1.3]">{frase}</b>
        {apuntado && <span data-gusta-gracias className="text-[12.5px] font-medium leading-[1.3]" style={{ color: 'rgba(28,34,48,.6)' }}>{gracias}</span>}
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
