import { yaLlegoACasa } from '../../../lib/finDelViaje'
import { BloqueDorados } from '../dorados/BloqueDorados'
import { useEffect, useState, type ReactNode } from 'react'
import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { useSyncStore } from '../../../store/useSyncStore'
import { Emblema, Insignia, Sello, type GradoDeSello } from '../dibujos'
import { CUERPO_PX, tamDeEmblemaEnLista, tamDeInsigniaEnLista, tamDeSelloEnLista } from '../dibujos/cuerpos'
import { lineaDeSecretos } from '../momentos/textosResumen'
import { pedirDestino, type ColeccionDePagina, type PaginaDeDestinoDatos, type SelloDePagina } from './destino/api'
import { useFotoDeDestino } from './destino/useFotoDeDestino'
import { COLOR_DE_GRADO, FONDO_DE_DESTINO, FONDO_POR_DEFECTO, conDe } from './destino/formato'
import { FONDO_PAPEL, useCarga } from './destino/piezas'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import './destino/destino.css'
import { Capa } from './Capa'
import { useGanados } from './todos/api'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'
import { HojasDeLogros } from './todos/HojasDeLogros'
import { useHojasDeLogros } from './todos/api'
import './todos/todos.css'
import { useRouteStore } from '../../../store/useRouteStore'
import { getTodayTripContext } from '../../../lib/todayMode'
import { useViajeCerrado } from '../../../lib/cierreDelViaje'
import { BotonDelMapa } from '../mapa/BotonDelMapa'
import { useMapaDeLogros } from '../mapa/useMapaDeLogros'

/**
 * LA PÁGINA DE UN DESTINO (8C2; G1, G2 y T3 de «Mi vitrina»): su cabecera con el sello principal, sus sellos de ciudad, sus colecciones y sus emblemas secretos.
 * Los emblemas que faltan salen como «?», nunca cuáles son. El Vaticano vive dentro de Roma: si se llega desde él (`resaltar: 'vaticano'`, o `destino: 'vaticano'`),
 * su sello sale marcado con «Estás aquí». Tocar una medalla o una colección sube su ficha en grande (V72, `todos/FichaGrande.tsx`; hasta la V71 la colección abría una lista al final de la página y la medalla no abría nada).
 * Lo hecho sale del servidor (GET /api/logros/destino); nada de números escritos a mano.
 */
type Pagina = PantallaDe<'destino'> & { resaltar?: string }
/** El Vaticano no es un destino aparte: es un sello de Roma. */
const DESTINO_DE: Record<string, { destino: string; resaltar: string }> = { vaticano: { destino: 'roma', resaltar: 'vaticano' } }

export default function PaginaDeDestino({ pantalla }: { pantalla: Pagina }): ReactNode {
  const alias = DESTINO_DE[pantalla.destino]
  const destino = alias?.destino ?? pantalla.destino
  const resaltar = pantalla.resaltar ?? alias?.resaltar ?? null
  const tripId = useSyncStore((s) => s.activeTripId) ?? null
  const [intento, setIntento] = useState(0)
  const datos = useCarga(() => pedirDestino(destino, tripId), [destino, tripId, intento], `pantalla:destino:${destino}:${tripId ?? ''}`)
  const volver = () => useLogrosPantallas.getState().volver()
  // (V102b §4) Mientras carga, solo la pantalla de carga.
  if (!datos) {
    return (
      <Capa etiqueta="Página de un destino" fondo={FONDO_PAPEL}>
        <EsperaCompleta onCerrar={volver} onReintentar={datos === false ? () => setIntento((n) => n + 1) : undefined} />
      </Capa>
    )
  }
  return (
    <Capa etiqueta="Página de un destino" fondo={FONDO_PAPEL}>
      <div className="dst" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        {/* (V93c §1) La página de un destino se cierra con la X de arriba a la derecha, siempre a la vista (sin flecha de volver). */}
        <CruzDeHoja onCerrar={volver} sobreFoto datos={{ 'data-cerrar-destino': '' }} estilo={{ right: 8, top: 4 }} />
        <Contenido datos={datos} resaltar={resaltar} />
      </div>
    </Capa>
  )
}

function Contenido({ datos, resaltar }: { datos: PaginaDeDestinoDatos; resaltar: string | null }): ReactNode {
  const foto = useFotoDeDestino(datos.destino, datos.ciudad)
  // (V72) Tocar una colección o una medalla sube su ficha en grande (la misma pieza de «Todos mis logros»).
  // (V112d) Si lo ganado guardado es de ANTES (acabas de encontrar un Dorado) y esa ficha aún no está, se vuelve a pedir lo ganado: antes tocar el Dorado no abría nada.
  // Consulta: solo al tocar una pieza que falta en lo guardado (rara vez), baja /api/logros/ganados (~15-40 KB, 1 petición).
  const abrirFicha = (clave: string) => {
    const g = useGanados.getState()
    if (g.datos && !g.datos.items.some((i) => i.clave === clave)) void g.cargar(true)
    useHojasDeLogros.getState().abrirFicha(clave)
  }
  useEffect(() => () => useHojasDeLogros.getState().limpiar(), [])
  const principal = datos.sellos.find((s) => s.principal) ?? datos.sellos[0] ?? null
  const grado = principal?.grado ?? null
  const color = grado ? COLOR_DE_GRADO[grado] : 'rgba(28,34,48,.45)'
  const n = datos.numeros
  const ganados = useGanados((s) => s.datos)
  const vitrina = ganados?.vitrina
  useEffect(() => void useGanados.getState().cargar(), [])
  const enVitrina = (clave: string): boolean | null => (vitrina ? [...(vitrina.pedestal ?? []), ...(vitrina.exclusivos ?? []), ...Object.values(vitrina.baldas ?? {}).flatMap((b) => b.huecos)].includes(clave) : null)
  const lineaSecretos = lineaDeSecretos(datos.ciudad, datos.emblemas.total, datos.emblemas.encontrados, !grado)
  return (
    <>
    <main className="sin-encoger" style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', paddingBottom: 'calc(env(safe-area-inset-bottom,0px) + 40px)', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* La cabecera: el color del destino y el sello principal en una tarjeta que sube sobre él. */}
      <div data-foto-de-destino={foto ? '1' : '0'} style={{ position: 'relative', flex: 'none', height: 170, background: foto ? `center/cover url(${foto})` : (FONDO_DE_DESTINO[datos.destino] ?? FONDO_POR_DEFECTO) }} />
      <div style={{ margin: '-56px 16px 0', position: 'relative', borderRadius: 24, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.07)', padding: '12px 14px 14px', display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 18px 30px -22px rgba(28,34,48,.6)' }}>
        {principal && <Sello id={principal.id} grado={(grado ?? 'bronce') as GradoDeSello} tam={84} apagado={!grado} animado={false} />}
        <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
          <span style={{ font: "400 30px/1 'Instrument Serif',serif" }}>{datos.ciudad}</span>
          <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.08em', color, textTransform: 'uppercase' }}>{grado ? `${grado} · ${principal?.nombre_grado ?? ''}` : 'Por conseguir'}</span>
          <span style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.62)' }}>{`${n.colecciones_completas} de ${n.colecciones_total} colecciones${lineaSecretos ? ` · ${lineaSecretos}` : ''}`}</span>
          <div style={{ height: 5, borderRadius: 5, background: 'rgba(28,34,48,.08)', overflow: 'hidden' }}><div style={{ height: '100%', width: `${Math.round(n.avance * 100)}%`, borderRadius: 5, background: grado ? color : 'rgba(28,34,48,.25)' }} /></div>
        </span>
      </div>

      <EntradaAlMapa datos={datos} />

      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Titulo>Medallas de ciudad</Titulo>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {datos.sellos.map((s) => <TarjetaDeSello pin={s.grado ? enVitrina(`${datos.destino}|sello|${s.id}:${s.grado}`) : undefined} key={s.id} s={s} aqui={resaltar === s.id} abrir={() => abrirFicha(`sello:${datos.destino}:${s.id}`)} />)}
        </div>

        <Titulo cuenta={`${n.colecciones_completas} de ${n.colecciones_total}`}>Colecciones</Titulo>
        <div data-colecciones-del-destino style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {datos.colecciones.map((c) => <TarjetaDeColeccion key={c.id} c={c} abrir={() => abrirFicha(`coleccion:${datos.destino}:${c.id}`)} pin={c.completa ? enVitrina(`${datos.destino}|coleccion|${c.id}`) : undefined} />)}
        </div>

        <Titulo>Emblemas secretos</Titulo>
        <div style={{ borderRadius: 24, background: '#1C2230', color: '#FFFDF8', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div role="list" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, justifyItems: 'center' }}>
            {datos.emblemas.lista.map((e) => (
              <span key={e.id} role="listitem" aria-label={e.nombre} style={{ position: 'relative', width: 96, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ flex: 'none', display: 'flex' }}><Emblema id={e.id} tam={tamDeEmblemaEnLista(e.id)} /></span>
                <PinDeVitrina puesto={enVitrina(`${datos.destino}|emblema|${e.id}`) === null ? null : Boolean(enVitrina(`${datos.destino}|emblema|${e.id}`) || (e.id === 'coliseo' && enVitrina('*|maravilla|coliseo')))} arriba={-4} derecha={-4} />
              </span>
            ))}
            {Array.from({ length: datos.emblemas.faltan }, (_, i) => (
              <span key={`f${i}`} role="listitem" aria-label="Un secreto por encontrar" style={{ width: 96, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span data-secreto-por-encontrar style={{ flex: 'none', width: CUERPO_PX, height: CUERPO_PX, borderRadius: '50%', background: 'rgba(255,253,248,.06)', border: '1.5px dashed rgba(243,213,154,.38)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: "400 22px/1 'Instrument Serif',serif", color: 'rgba(243,213,154,.6)' }}>?</span>
              </span>
            ))}
          </div>
          {lineaSecretos && <span style={{ font: "italic 400 16px 'Instrument Serif',serif", color: 'rgba(255,253,248,.72)', textAlign: 'center' }}>{lineaSecretos}</span>}
        </div>
        {/* (V96e) Oculto hasta encontrar el primero: hasta entonces nadie sabe que existen. */}
        {datos.dorados && datos.dorados.encontrados > 0 && <BloqueDorados bloque={datos.dorados} forma="rejilla" abrir={abrirFicha} />}
      </div>
    </main>
    {ganados && <HojasDeLogros g={ganados} />}
    </>
  )
}

/**
 * (V95b §1) [Lo que te falta en Roma], debajo de la tarjeta de la medalla: el mapa de logros DESPUÉS del viaje. Sale en un destino donde ya tienes algo ganado; mientras haces un viaje allí, no
 * (entonces se entra por [Ver en el mapa], desde «Tus logros en…»). Sin consultas: mira la ruta abierta en el móvil.
 */
function EntradaAlMapa({ datos }: { datos: PaginaDeDestinoDatos }): ReactNode {
  const ruta = useRouteStore((s) => s.route)
  const simulado = useRouteStore((s) => s.dev_simulated_today_iso)
  const tripId = useSyncStore((s) => s.activeTripId) ?? null
  const cerrado = useViajeCerrado(tripId ?? '')
  const normal = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
  const enViaje = Boolean(ruta && !cerrado && !yaLlegoACasa(ruta, simulado) && normal(ruta.destination ?? '') === normal(datos.ciudad) && getTodayTripContext(ruta, simulado ?? undefined))
  const algo = datos.sellos.some((s) => s.n > 0) || datos.colecciones.some((c) => c.n > 0) || datos.emblemas.encontrados > 0
  if (enViaje || !algo) return null
  return (
    <div data-entrada-al-mapa style={{ flex: 'none', padding: '0 16px' }}>
      <BotonDelMapa entrada="destino" texto={`Lo que te falta en ${datos.ciudad}`} onClick={() => useMapaDeLogros.getState().abrir({ modo: 'despues', destino: datos.destino, ciudad: datos.ciudad, tripId: null })} />
    </div>
  )
}

function Titulo({ children, cuenta }: { children: string; cuenta?: string }): ReactNode {
  return (
    <span style={{ padding: '6px 4px 0', font: "400 24px/1 'Instrument Serif',serif" }}>
      {children}
      {cuenta && <span style={{ marginLeft: 8, font: "500 13px 'Geist Mono',monospace", color: 'rgba(28,34,48,.55)' }}>{cuenta}</span>}
    </span>
  )
}

/**
 * El pin de la vitrina (de «Mi vitrina», Piezas/Mi Vitrina.dc.html): solo sale en lo que ya está ganado. Verde con ✓ si está en tu vitrina; dorado con «+» si aún no. Solo se ve (no se toca).
 * `puesto`: true (en la vitrina), false (ganado, fuera de ella), null/undefined (aún no se sabe o no está ganado: sin pin).
 */
function PinDeVitrina({ puesto, arriba = 6, derecha = 6 }: { puesto: boolean | null | undefined; arriba?: number; derecha?: number }): ReactNode {
  if (puesto == null) return null
  return (
    <span data-pin-de-vitrina={puesto ? 'puesto' : 'libre'} title={puesto ? 'En tu vitrina' : 'Añadir a tu vitrina'} style={{ position: 'absolute', top: arriba, right: derecha, width: 26, height: 26, borderRadius: '50%', background: puesto ? 'oklch(0.55 0.11 150)' : 'oklch(0.8 0.14 70)', color: puesto ? '#FFFFFF' : '#17120A', boxShadow: '0 0 0 2px #FFFDF8,0 4px 10px -4px rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3, pointerEvents: 'none' }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={puesto ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 5v14M5 12h14'} />
      </svg>
    </span>
  )
}

function TarjetaDeSello({ s, aqui, pin, abrir }: { s: SelloDePagina; aqui: boolean; pin?: boolean | null; abrir: () => void }): ReactNode {
  const color = s.grado ? COLOR_DE_GRADO[s.grado] : 'rgba(28,34,48,.45)'
  return (
    <button type="button" data-medalla-de-ciudad={s.id} onClick={abrir} style={{ position: 'relative', minHeight: 44, cursor: 'pointer', color: 'inherit', font: 'inherit', borderRadius: 20, background: '#FFFDF8', border: `1px solid ${aqui ? 'oklch(0.8 0.14 70)' : 'rgba(28,34,48,.07)'}`, boxShadow: aqui ? '0 0 0 3px oklch(0.8 0.14 70 / .35)' : 'none', padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
      {/* (V86 §7, D1/D2) La medalla de ciudad ocupa la mitad de la tarjeta, como el dibujo de las colecciones. */}
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 100 }}><Sello id={s.id} grado={(s.grado ?? 'bronce') as GradoDeSello} tam={tamDeSelloEnLista()} apagado={!s.grado} animado={false} /></span>
      <span style={{ font: "400 15px/1.1 'Instrument Serif',serif" }}>{`Medalla ${conDe(s.nombre)}`}</span>
      <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.08em', color, textTransform: 'uppercase' }}>{s.grado ?? 'Por conseguir'}</span>
      {aqui && <span style={{ height: 22, padding: '0 9px', borderRadius: 999, background: '#F1E3BF', color: '#6F4E37', font: "700 10.5px/22px 'Geist'" }}>Estás aquí</span>}
      <PinDeVitrina puesto={pin} arriba={8} derecha={8} />
    </button>
  )
}

function TarjetaDeColeccion({ c, abrir, pin }: { c: ColeccionDePagina; abrir: () => void; pin?: boolean | null }): ReactNode {
  const hay = c.n > 0
  return (
    <button
      type="button"
      onClick={abrir}
      data-coleccion-de-pagina={c.id}
      style={{ position: 'relative', minHeight: 44, borderRadius: 22, background: c.completa ? '#FFFDF8' : '#F8F3EA', border: '1px solid rgba(28,34,48,.07)', padding: '14px 8px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center', cursor: 'pointer', color: 'inherit' }}
    >
      <span style={{ filter: hay ? 'none' : 'grayscale(1)', opacity: hay ? 1 : 0.45, display: 'flex', alignItems: 'center', justifyContent: 'center', height: 100 }}>
        <Insignia coleccion={c.id} ganados={c.sitios.filter((x) => x.visto).map((x) => x.sitio)} completa={c.completa} tam={tamDeInsigniaEnLista(c.id)} />
      </span>
      <span style={{ font: "400 18px/1.08 'Instrument Serif',serif", textWrap: 'balance' }}>{c.nombre}</span>
      <span style={{ font: "600 11px 'Geist Mono',monospace", color: c.completa ? 'oklch(0.42 0.09 150)' : hay ? 'oklch(0.48 0.17 5)' : 'rgba(28,34,48,.45)' }}>{c.completa ? '✓ Completa' : hay ? `${c.n} de ${c.total}` : 'Sin empezar'}</span>
      <span data-avance-de-coleccion aria-hidden="true" style={{ width: '80%', height: 3, borderRadius: 3, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
        <span style={{ display: 'block', height: '100%', width: `${c.total ? Math.round((c.n / c.total) * 100) : 0}%`, borderRadius: 3, background: c.completa ? 'oklch(0.5 0.1 150)' : 'oklch(0.48 0.17 5)' }} />
      </span>
      <PinDeVitrina puesto={pin} />
    </button>
  )
}
