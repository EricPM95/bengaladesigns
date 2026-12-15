import { tituloDeHoja } from '../../../ui/tituloDeHoja'
import { useState, type ReactNode } from 'react'
import type { Coordinates, DayPlan, Route } from '../../../../lib/types'
import { lugarCon } from '../../../../lib/articulos'
import { displayStopName } from '../../../../lib/format'
import { aplicarPropuesta } from '../../../../lib/hoyCambiarPlanAplicar'
import { urlComoLlegar } from '../../../../lib/hoyParada'
import { ideasDeNoche, proponerNoche, type IdeaDeNoche } from '../../../../lib/ideasDeNoche'
import { elegirVariante, NOCHE } from '../../../../lib/textosCompanero'
import { useNombreDelDestino } from '../../../../lib/nombreDelDestino'
import { useCompaneroDelDestino } from '../../../../lib/useCompaneroDelDestino'
import { useDestinationPool } from '../../../../lib/useDestinationPool'
import { useVoz } from '../../../../lib/useVoz'
import { BOTON_CLARO } from '../../../ui/botonesOro'
import { Icono } from '../../../ui/Icono'
import { CorazonDeLista } from '../../../ui/CorazonDeLista'
import { ImagenComida } from '../../../ui/ImagenComida'
import { Cruz, HojaV2 } from './HojasV2'
import { FotoDeSitio } from './RetoDelDia'

/**
 * (V93b §2; Design «Hoy Al Acabar») Con el día acabado, «¿Qué hago ahora?» pasa a ser «¿Te quedan ganas? Ideas para esta noche» (botón claro), SOLO si hay algo real y antes de las 23:00;
 * si no, no sale nada (queda [Volver al alojamiento]). La hoja: la frase del compañero (guía §4.2) y una fila por idea, con su foto, los minutos y [Ir]; un paseo de varias paradas lleva
 * [Añadir a esta noche] (entran al final del día, con [Deshacer], y HOY las guía una a una). Lo que se propone, en `src/lib/ideasDeNoche.ts`.
 */
const LUNA = 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'

const sinNocheVisible = (nombre: string): string => displayStopName(nombre).replace(/\s*\(noche\)\s*$/i, '')
const aHora = (min: number): string => `${Math.floor(min / 60) % 24}:${String(min % 60).padStart(2, '0')}`

export function IdeasDeNoche({ route, day, dateIso, ahoraMin, origen, ubicacion, enCoche }: { route: Route; day: DayPlan; dateIso: string; ahoraMin: number; /** Desde dónde se cuentan los minutos: tu ubicación si estás en la ruta; si no, lo último visto o el alojamiento. */ origen: Coordinates | null; ubicacion: Coordinates | null; enCoche: boolean }): ReactNode {
  const voz = useVoz()
  const companero = useCompaneroDelDestino(route.destination)
  const { places, resolved } = useDestinationPool(route.destination, true)
  const destino = useNombreDelDestino()
  const [abierta, setAbierta] = useState(false)
  const ideas = resolved ? ideasDeNoche({ route, day, dateIso, ahoraMin, origen, enCoche, lugares: places, companero }) : []
  if (ideas.length === 0) return null
  // (V94a, guía §4.2) Una de las dos frases de la hoja, sin repetir en el viaje.
  const intro = elegirVariante(route.id, `noche:${dateIso}`, NOCHE.intros(voz, destino)).texto

  const aTantos = (minutos: number | null): string | null => (minutos == null ? null : `${minutos} min ${enCoche ? 'en coche' : 'a pie'}`)
  const anadir = (paseo: Extract<IdeaDeNoche, { tipo: 'paseo' }>) => {
    setAbierta(false)
    aplicarPropuesta(route.id, dateIso, proponerNoche({ day, paseo, ahoraMin, origen, enCoche }))
  }
  const ir = (destino: Coordinates) => (
    <a href={urlComoLlegar(destino, ubicacion, enCoche)} target="_blank" rel="noopener noreferrer" data-noche-ir className="flex h-11 flex-none items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-bold no-underline" style={BOTON_CLARO}>
      <Icono nombre="comoIr" size={14} grosor={2} />
      Ir
    </a>
  )

  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} data-hoy-ideas-noche className="flex min-h-[54px] w-full flex-none items-center gap-3 rounded-[18px] px-4 py-2.5 text-left" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.5)', color: '#1C2230', boxShadow: '0 4px 10px -8px rgba(110,80,24,.4)' }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#8E6820" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none">
          <path d={LUNA} />
        </svg>
        <span className="min-w-0 flex-1 text-[14.5px] font-bold leading-[1.3]">{NOCHE.boton(voz)}</span>
        <span aria-hidden="true" className="flex-none text-[18px]" style={{ color: '#8E6820' }}>›</span>
      </button>
      {abierta && (
        <HojaV2 onCerrar={() => setAbierta(false)} etiqueta="Ideas para esta noche" fondo="#FBF3E2">
          <div data-noche-hoja className="flex flex-col gap-3">
            {/* (V93d §1b, Eric) Sin la etiqueta «TU COMPAÑERO» (es fría): la frase ya habla. La etiqueta solo sale en la pantalla principal de HOY. */}
            <span className="flex items-start justify-between gap-3">
              <span data-noche-intro className="min-w-0 flex-1" data-titulo-de-hoja="1" style={{ ...tituloDeHoja(24), textWrap: 'balance' as never }}>{intro}</span>
              <Cruz onClick={() => setAbierta(false)} />
            </span>
            {ideas.map((idea) => {
              if (idea.tipo === 'tu_cena')
                return (
                  <Fila key="cena" tipo="tu_cena" foto={<ImagenComida tipo="cenar" tam={58} />} clase="TU CENA" nombre={displayStopName(idea.nombre)} linea={aTantos(idea.minutos)} corazon={idea.nombre} destino={route.destination}>
                    {ir(idea.coordinates)}
                  </Fila>
                )
              if (idea.tipo === 'cenar_cerca') {
                const r = idea.restaurante
                return (
                  <Fila key="cenar" tipo="cenar_cerca" foto={<ImagenComida tipo="cenar" tam={58} />} clase="CENAR CERCA" nombre={r.nombre} linea={[aTantos(r.minutos), r.cierraMin != null ? `abierto hasta las ${aHora(r.cierraMin)}` : null].filter(Boolean).join(' · ')} corazon={r.nombre} destino={route.destination}>
                    {ir(r.coordinates)}
                  </Fila>
                )
              }
              if (idea.tipo === 'paseo') {
                const primera = idea.paradas[0]
                return (
                  <div key="paseo" data-noche-fila="paseo" className="flex flex-col gap-2.5 rounded-[18px] p-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)' }}>
                    <span className="flex items-center gap-3">
                      <FotoDeSitio nombre={primera.lugar} ciudad={route.destination} alto={58} ancho={58} radio={14} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>EXPERIENCIA NOCTURNA</span>
                        <b className="text-[14.5px] leading-[1.2]">{idea.nombre}</b>
                        <span data-noche-paseo-linea className="text-[12.5px] font-medium leading-[1.35] text-[#1C2230]/65">{NOCHE.paseo(idea.paradas.length, idea.minutos, lugarCon('en', sinNocheVisible(primera.lugar)), enCoche)}</span>
                      </span>
                      <CorazonDeLista destino={route.destination} nombre={primera.lugar} />
                    </span>
                    <button type="button" onClick={() => anadir(idea)} data-noche-anadir className="flex h-11 items-center justify-center gap-1.5 rounded-xl text-[13.5px] font-bold" style={BOTON_CLARO}>
                      <Icono nombre="anadir" size={15} grosor={2} />
                      {NOCHE.anadir}
                    </button>
                  </div>
                )
              }
              const e = idea.experiencia
              return (
                <Fila key={idea.tipo} tipo={idea.tipo} foto={<FotoDeSitio nombre={e.lugar} ciudad={route.destination} alto={58} ancho={58} radio={14} />} clase={idea.tipo === 'mirador' ? 'MIRADOR' : 'EXPERIENCIA NOCTURNA'} nombre={sinNocheVisible(e.nombre)} linea={aTantos(idea.minutos)} corazon={e.lugar} destino={route.destination}>
                  {ir(e.coordinates)}
                </Fila>
              )
            })}
          </div>
        </HojaV2>
      )}
    </>
  )
}

function Fila({ tipo, foto, clase, nombre, linea, corazon, destino, children }: { tipo: string; foto: ReactNode; clase: string; nombre: string; linea: string | null; /** (V104e §1) El sitio cuyo «me gusta» se enseña (el nombre del catálogo). */ corazon: string; destino: string; children: ReactNode }) {
  return (
    <div data-noche-fila={tipo} className="flex flex-none items-center gap-3 rounded-[18px] p-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)' }}>
      {foto}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8E6820' }}>{clase}</span>
        <b className="text-[14.5px] leading-[1.2]">{nombre}</b>
        {linea && <span className="text-[12.5px] font-medium leading-[1.35] text-[#1C2230]/65">{linea}</span>}
      </span>
      <CorazonDeLista destino={destino} nombre={corazon} />
      {children}
    </div>
  )
}
