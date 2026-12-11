import { tituloDeHoja } from '../../../ui/tituloDeHoja'
import { useEffect, useState } from 'react'
import type { Coordinates, DayPlan, Route } from '../../../../lib/types'
import { hasRealCoordinates } from '../../../../lib/distanceMock'
import { displayStopName } from '../../../../lib/format'
import { aplicarPropuesta, volverALaRutaOriginal } from '../../../../lib/hoyCambiarPlanAplicar'
import { responderCansados, tocaComoVais, type RespuestaCansados } from '../../../../lib/hoyComoVais'
import { urlComoLlegar } from '../../../../lib/hoyParada'
import { useDestinationPool } from '../../../../lib/useDestinationPool'
import { alCambiarSugerencias, sugerenciasDelCompanero } from '../../../../lib/sugerenciasCompanero'
import { AvisoDelCompanero, CruzDeAviso } from './AvisosHoy'
import { useVoz } from '../../../../lib/useVoz'
import { COMO_VAIS, preguntaDeComoVais } from '../../../../lib/textosCompanero'
import { esFamilia } from '../../../../lib/cuentaDelViaje'
import { numberedStopsOf } from '../../../../lib/stopKind'
import { minutosDe } from '../../../../lib/hoyParada'
import { contraer, elSitio } from '../../../../lib/articulos'
import { avisarAbajo } from '../../../../store/useAvisoDeAbajo'
import { HojaPropuesta, Titulo, useContexto } from './CambiarPlan'
import { HojaV2 } from './HojasV2'
import { DescansoDesdeHoy } from '../../../descanso/DescansoDesdeHoy'
import { BOTON_CLARO, BOTON_ORO } from '../../../ui/botonesOro'

import { Icono } from '../../../ui/Icono'

/**
 * (HOY2b, E, apartado 2) «¿CÓMO VAIS?» (16) Y «CANSADOS» (16b). UNA vez al día, después de comer, si quedan 2 paradas o más: [Con fuerzas] / [Cansados]. Se apaga con «Sugerencias del compañero».
 * Cansados nunca se queda sin respuesta (la cuenta, en `src/lib/hoyComoVais.ts`): «Vamos con calma» (quitar algo flexible u opcional y una pausa cerca), «Aguantad un poco» (una reserva cerca),
 * «¿Y si por hoy lo dejáis aquí?» (solo queda lo opcional) o «un respiro» (V93a: solo la hoja «Un descanso», que lo pone ahora). Todo es una propuesta con vista previa: nada se mueve sin [Aplicar] y después sale «Plan actualizado · Deshacer».
 */
const MARFIL = '#FBF3E2'
const BOTON_BLANCO = { background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)', color: '#1C2230', boxShadow: '0 4px 10px -6px rgba(110,80,24,.4)' }

const clave = (rutaId: string, diaId: string) => `trazo:hoy2b:como-vais:${rutaId}:${diaId}`
const leer = (k: string): string | null => {
  try {
    return window.localStorage.getItem(k)
  } catch {
    return null
  }
}

export function ComoVais({ route, day, dateIso, ubicacion, enCoche, ahoraMin, conPase, comidaPendiente = false, onAcabarDia, llegadoA = null, calor = false, yaHayDescansoDeCalor = false }: { /** (V94b) Hoy ya ha salido el bloque del calor: en familia no se propone otro descanso. */ yaHayDescansoDeCalor?: boolean; llegadoA?: string | null; route: Route; onAcabarDia?: () => void; day: DayPlan; dateIso: string; comidaPendiente?: boolean; ubicacion: Coordinates | null; enCoche: boolean; ahoraMin: number; conPase: boolean; /** (V94a) La previsión de hoy marca 30 °C o más. */ calor?: boolean }) {
  // (V56, 10) «¿Cómo vas?» si viaja solo; «¿Cómo vais?» si hay más personas UNIDAS al viaje (`useVoz`, no lo que dijo en el formulario).
  const grupo = useVoz().grupo
  const [sugerencias, setSugerencias] = useState(sugerenciasDelCompanero())
  useEffect(() => alCambiarSugerencias(() => setSugerencias(sugerenciasDelCompanero())), [])
  const k = clave(route.id, day.id)
  const [respondido, setRespondido] = useState<string | null>(() => leer(k))
  useEffect(() => setRespondido(leer(k)), [k])
  const [hoja, setHoja] = useState<RespuestaCansados | null>(null)
  const [indice, setIndice] = useState(0)
  const ctx = useContexto(route, enCoche)
  const { places } = useDestinationPool(route.destination, true)
  const responder = (v: 'fuerzas' | 'cansados' | 'cerrado') => {
    try {
      window.localStorage.setItem(k, v)
    } catch {
      /* sin almacenamiento: vale hasta cerrar la pantalla */
    }
    setRespondido(v)
  }
  // (V66, 22) [Sin fuerzas] primero pregunta «¿Acabamos aquí el día y descansas?»: [Sí, acabar el día] sigue con «Por hoy ya está» (H2) y el resumen del día (lo monta HoyDuranteV2 con `onAcabarDia`); [Seguir] sigue con lo de siempre (`cansados`).
  const [preguntaFin, setPreguntaFin] = useState(false)
  const preguntarFin = () => {
    if (!onAcabarDia) return cansados()
    responder('cansados')
    setPreguntaFin(true)
  }
  const cansados = () => {
    responder('cansados')
    setHoja(responderCansados({ route, day, ctx, ahoraMin, ubicacion, enCoche, dateIso, lugares: places }))
    setIndice(0)
  }
  const cerrarHoja = () => {
    setHoja(null)
  }
  const toca = conPase && sugerencias && respondido == null && tocaComoVais({ day, ahoraMin, comidaPendiente })
  const pausa = hoja?.pausa ?? null
  // (V94a, guía §3.4) La pregunta cambia según con quién se viaja y lo que se lleva hecho; en familia, con 4 paradas o más antes de comer, la propuesta de descansar sustituye a la pregunta.
  const voz = useVoz()
  const paradas = numberedStopsOf(day).filter((s) => !s.saltada)
  const hechas = paradas.filter((s) => s.checkedInAt)
  const siguiente = paradas.find((s) => !s.checkedInAt) ?? null
  const primeraHecha = hechas.map((s) => Date.parse(s.checkedInAt as string)).filter((t) => Number.isFinite(t))
  const horas = primeraHecha.length > 0 ? Math.floor((Date.now() - Math.min(...primeraHecha)) / 3600000) : null
  const comidaMin = minutosDe(day.meals.find((m) => m.mealTime === 'lunch')?.time ?? null)
  const antesDeComer = comidaMin == null ? 0 : hechas.filter((s) => (minutosDe(s.time ?? null) ?? 24 * 60) < comidaMin).length
  const familiaDescansa = esFamilia(route) && antesDeComer >= 4 && !yaHayDescansoDeCalor
  const pregunta = preguntaDeComoVais(voz, { con: route.answers.companion, horas, hechas: hechas.length, quedan: paradas.length - hechas.length, calor })
  const [descansoFamilia, setDescansoFamilia] = useState(false)
  const conFuerzas = () => {
    responder('fuerzas')
    avisarAbajo({ id: `como-vais:${dateIso}`, texto: contraer(COMO_VAIS.asiMeGusta(siguiente ? elSitio(displayStopName(siguiente.name)) : null)) })
  }

  return (
    <>
      {toca && (
        <AvisoDelCompanero id="comoVais" tipo="comoVais" viaje={route.id} dateIso={dateIso}>
          <div data-hoy-como-vais={familiaDescansa ? 'familia' : 'pregunta'} className="flex flex-none flex-col gap-3 rounded-[22px] p-4" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.45)' }}>
            <span className="flex items-start justify-between gap-2">
              <b data-titulo-de-hoja="1" style={{ ...tituloDeHoja(26) }}>{familiaDescansa ? COMO_VAIS.familiaTitulo : COMO_VAIS.titulo(voz)}</b>
              <CruzDeAviso onClick={() => responder('cerrado')} />
            </span>
            <span data-como-vais-frase className="text-[14px] font-medium leading-[1.45]">{familiaDescansa ? COMO_VAIS.familia(antesDeComer) : pregunta}</span>
            <div className="flex gap-2">
              {/* (V94a, guía §5.6) Botones del compañero: claros con borde (el dorado es uno por pantalla). */}
              <button type="button" onClick={familiaDescansa ? () => { responder('cerrado'); setDescansoFamilia(true) } : conFuerzas} data-como-vais={familiaDescansa ? 'descanso' : 'fuerzas'} className="flex h-[50px] min-w-0 flex-1 items-center justify-center rounded-2xl px-2.5 text-[13.5px] font-bold" style={BOTON_CLARO}>
                {familiaDescansa ? COMO_VAIS.siDescanso : COMO_VAIS.conFuerzas}
              </button>
              <button type="button" onClick={familiaDescansa ? conFuerzas : preguntarFin} data-como-vais={familiaDescansa ? 'seguimos' : 'cansados'} className="flex h-[50px] min-w-0 flex-1 items-center justify-center rounded-2xl px-2.5 text-[13.5px] font-bold" style={BOTON_CLARO}>
                {familiaDescansa ? COMO_VAIS.seguimos : COMO_VAIS.cansados(voz)}
              </button>
            </div>
          </div>
        </AvisoDelCompanero>
      )}
      {preguntaFin && (
        <HojaV2 onCerrar={() => setPreguntaFin(false)} etiqueta="¿Acabamos aquí el día?" fondo={MARFIL}>
          <div data-cansados-pregunta-fin className="flex flex-col gap-3">
            <Titulo texto={grupo ? '¿Acabamos aquí el día y descansáis?' : '¿Acabamos aquí el día y descansas?'} onCerrar={() => setPreguntaFin(false)} />
            <div data-dos-botones className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-cansados-acabar
                onClick={() => {
                  setPreguntaFin(false)
                  onAcabarDia?.()
                }}
                className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold"
                style={BOTON_ORO}
              >
                Sí, acabar el día
              </button>
              <button
                type="button"
                data-cansados-seguir
                onClick={() => {
                  setPreguntaFin(false)
                  cansados()
                }}
                className="flex min-h-[52px] items-center justify-center rounded-2xl px-3 text-center text-[15px] font-bold"
                style={BOTON_CLARO}
              >
                Seguir
              </button>
            </div>
          </div>
        </HojaV2>
      )}
      {hoja && (hoja.caso === 'calma' || hoja.caso === 'reserva' || hoja.caso === 'opcional') && hoja.propuesta && (
        <HojaPropuesta
          titulo={hoja.caso === 'opcional' ? 'Por hoy' : 'Cambiar plan'}
          propuestas={[hoja.propuesta]}
          indice={indice}
          etiquetaAplicar={hoja.caso === 'reserva' ? 'Pasar a otro día' : hoja.caso === 'opcional' ? 'Terminar el día' : 'Hacerlo así'}
          extra={
            pausa && hoja.caso === 'calma' ? (
              <div data-cansados-pausa={pausa.tipo} className="flex items-center gap-3 rounded-[18px] p-3" style={{ background: '#FFFDF8', border: '1px solid rgba(28,34,48,.12)' }}>
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full" style={{ background: '#F3E3B2' }}>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3" />
                  </svg>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b style={{ font: "700 14px 'Geist'" }}>Una pausa cerca</b>
                  <span className="text-[12.5px] leading-[1.35] text-[#1C2230]/65">{displayStopName(pausa.nombre)} · a {pausa.minutos} min {pausa.modo === 'coche' ? 'en coche' : 'a pie'}</span>
                </span>
                {hasRealCoordinates(pausa.coordinates) && (
                  <a href={urlComoLlegar(pausa.coordinates, ubicacion, enCoche)} target="_blank" rel="noopener noreferrer" data-cansados-pausa-como-llegar className="flex h-11 flex-none items-center gap-1.5 rounded-full px-3 text-[12px] font-bold no-underline" style={BOTON_BLANCO}>
                    <Icono nombre="comoIr" size={13} grosor={2} />
                    Cómo llegar
                  </a>
                )}
              </div>
            ) : null
          }
          onOtra={() => undefined}
          onAplicar={(pr) => {
            aplicarPropuesta(route.id, dateIso, pr)
            cerrarHoja()
          }}
          onOriginal={() => {
            volverALaRutaOriginal()
            cerrarHoja()
          }}
          onCerrar={cerrarHoja}
        />
      )}
      {/* (V93a) «Un respiro»: solo la hoja «Un descanso», que lo pone ahora. */}
      {descansoFamilia && <DescansoDesdeHoy route={route} day={day} dateIso={dateIso} ahoraMin={ahoraMin} ubicacion={ubicacion} llegadoA={llegadoA} onCerrar={() => setDescansoFamilia(false)} />}
      {hoja && hoja.caso === 'respiro' && <DescansoDesdeHoy route={route} day={day} dateIso={dateIso} ahoraMin={ahoraMin} ubicacion={ubicacion} llegadoA={llegadoA} onCerrar={cerrarHoja} />}
    </>
  )
}

