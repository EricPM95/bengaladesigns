import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { supabase } from '../../lib/supabaseClient'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { useViajeCompartido } from '../../store/useViajeCompartido'
import { useDocumentosDeEntrada } from '../../store/useDocumentosDeEntrada'
import { usePrimeraVezUi } from '../../lib/primeraVez'
import { usePedirNombre } from '../../store/usePedirNombre'
import { tocanPreguntasTrasInvitacion } from '../../lib/arranquePrimeraVez'
import { sinJutripDe } from '../../lib/personasSinJutrip'
import { nombreVisible } from '../../../shared/nombres/nombreVisible.js'
import { esInvitable, NINGUNO, seUneSola, tieneAlgoSuyo } from '../../lib/quienOcupa'
import { lugarCon } from '../../lib/articulos'
import { formatHeaderDateRangeShortEs } from '../../lib/dateRange'
import { avisarFallo } from '../../lib/avisoDeFallo'
import type { DocumentoGuardado } from '../../lib/entradasPorPersona'
import { BOTON_ORO } from '../ui/botonesOro'
import { ESTILO_TARJETA } from '../ui/marmol'

const PIEZA: Record<string, string> = { vuelo: 'Vuelo', tren: 'Tren', bus: 'Autobús', ferry: 'Ferry' }

/** Lo que ya tiene puesto esa persona («Vuelo VY500 · asiento 14C», «Entrada del Coliseo»), para reconocerse. */
export function loQueTiene(docs: readonly DocumentoGuardado[]): string[] {
  return docs.map((d) => {
    if (PIEZA[d.tipo]) return [`${PIEZA[d.tipo]}${d.datos?.numero ? ` ${d.datos.numero}` : ''}`, d.datos?.asiento ? `asiento ${d.datos.asiento}` : null].filter(Boolean).join(' · ')
    if (d.tipo === 'excursion') return 'Excursión'
    return `Entrada ${lugarCon('de', d.refId)}`
  })
}

/**
 * (V115b §1) «¿QUIÉN ERES EN ESTE VIAJE?» Sale en el móvil de quien ha entrado con el código o el enlace general, si el administrador puso nombres «por completar».
 * Si todos son genéricos y sin nada suyo, se une solo, sin preguntar. Lo contestado queda en la base de datos (migración 0100): no se vuelve a preguntar. Sin la migración, no sale.
 */
export function QuienEres() {
  const route = useRouteStore((s) => s.route)
  const tripId = useViajeCompartido((s) => s.tripId)
  const gentePura = useViajeCompartido((s) => s.gentePura)
  const activo = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => s.docs)
  const preguntas = usePrimeraVezUi((s) => s.preguntas)
  const pidiendoNombre = usePedirNombre((s) => s.abierta)
  const [elegida, setElegida] = useState<string | null>(null)
  const [hecho, setHecho] = useState<string | null>(null)
  const [listoDocs, setListoDocs] = useState<string | null>(null)

  const yo = gentePura.find((p) => p.esYo)
  // `personaId === null`: la base de datos ya lo guarda (migración 0100) y aún no ha contestado.
  const toca = Boolean(route && tripId && tripId === activo && yo && !yo.esAdmin && yo.personaId === null && hecho !== tripId)
  const ocupadas = gentePura.filter((p) => !p.esYo).map((p) => p.personaId)
  const libres = toca && route && yo && !(route.miembrosColocados ?? []).includes(yo.id) ? sinJutripDe(route).filter((p) => esInvitable(p) && !ocupadas.includes(p.id)) : []
  const hayLibres = libres.length > 0

  // Antes de decidir, los billetes del viaje (para saber si algún sitio tiene algo). CADA CUÁNTO: una vez al entrar con una pregunta pendiente; CUÁNTO BAJA: solo los sellos y lo nuevo (≈ 3 KB).
  useEffect(() => {
    if (!hayLibres || !tripId) return
    useDocumentosDeEntrada.getState().cargar(tripId)
    void useDocumentosDeEntrada
      .getState()
      .sincronizar(tripId)
      .catch(() => undefined)
      .then(() => setListoDocs(tripId))
  }, [hayLibres, tripId])

  const reservas = useRouteStore((s) => s.reservations)
  const cosas = { route, reservas, docs, todos: [...gentePura.map((p) => p.id), ...sinJutripDe(route).map((p) => p.id)] }
  const sola = hayLibres && listoDocs === tripId ? seUneSola(libres, (id) => tieneAlgoSuyo(id, cosas)) : null

  const responder = async (persona: string) => {
    if (!tripId || !supabase) return
    setHecho(tripId)
    // CADA CUÁNTO: una vez por persona y viaje; CUÁNTO BAJA: un sí o no.
    const { data, error } = await supabase.rpc('ocupar_persona', { p_trip: tripId, p_persona: persona })
    if (error || data !== true) {
      setHecho(null)
      setElegida(null)
      if (error) avisarFallo('No se ha podido guardar. Vuelve a probar.')
    }
    void useViajeCompartido.getState().cargar(tripId)
  }
  useEffect(() => {
    if (sola) void responder(sola.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sola?.id])

  const esperando = preguntas || pidiendoNombre || tocanPreguntasTrasInvitacion(yo?.id ?? null)
  if (!hayLibres || listoDocs !== tripId || sola || esperando || !route) return null
  const administrador = gentePura.find((p) => p.esAdmin)?.nombre
  const rango = route.answers?.dateRange
  const nombreElegida = libres.find((p) => p.id === elegida)?.nombre
  const opciones = [...libres.map((p) => ({ id: p.id, nombre: p.nombre, tiene: loQueTiene(docs.filter((d) => d.clave === p.id)) })), { id: NINGUNO, nombre: 'Ninguno de estos', tiene: [] as string[] }]

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="¿Quién eres en este viaje?" data-quien-eres className="bg-marmol fixed inset-0 z-[96] flex flex-col items-center overflow-y-auto px-6 text-center" style={{ paddingTop: 'max(72px, 10vh)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom))', color: '#2A2318' }}>
      <p className="m-0 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: '#9A7228' }}>
        {[route.destination, rango?.start && rango?.end ? formatHeaderDateRangeShortEs(rango.start, rango.end) : null].filter(Boolean).join(' · ')}
      </p>
      <h1 className="m-0 mt-2 font-serif text-[32px] font-normal leading-tight">¿Quién eres en este viaje?</h1>
      <p className="m-0 mt-2 text-[14px] text-text/65">{administrador ? `${administrador} ha puesto estos nombres.` : 'Estos son los nombres del viaje.'}</p>
      <div role="radiogroup" className="mt-6 flex w-full max-w-[420px] flex-col gap-2.5 text-left">
        {opciones.map((o) => {
          const marcada = elegida === o.id
          return (
            <button key={o.id} type="button" role="radio" aria-checked={marcada} data-quien={o.nombre} onClick={() => setElegida(o.id)} className="flex min-h-[56px] items-center gap-3 rounded-[18px] px-4 py-2.5" style={{ ...ESTILO_TARJETA, border: marcada ? '1.5px solid #C9A24B' : ESTILO_TARJETA.border }}>
              <span aria-hidden="true" className="flex h-5 w-5 flex-none items-center justify-center rounded-full border" style={{ borderColor: '#C9A24B' }}>
                {marcada && <span className="h-3 w-3 rounded-full" style={{ background: '#C9A24B' }} />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="text-[16px] font-semibold">{nombreVisible(o.nombre)}</span>
                {o.tiene.map((t) => (
                  <span key={t} className="text-[12.5px] text-text/60">{t}</span>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <span className="min-h-[20px] flex-1" />
      <button type="button" disabled={!elegida} onClick={() => elegida && void responder(elegida)} data-soy className="h-[54px] w-full max-w-[420px] flex-none rounded-[16px] text-[16px] font-bold disabled:opacity-50" style={BOTON_ORO}>
        {elegida === NINGUNO || !nombreElegida ? 'Seguir' : `Soy ${nombreVisible(nombreElegida)}`}
      </button>
    </div>,
    document.body,
  )
}
