import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import type { Stop } from '../../../lib/types'
import { displayStopName } from '../../../lib/format'
import { lugarCon } from '../../../lib/articulos'
import { sonar, finSonoroDelPedazo } from '../../../lib/sonidos'
import { RETRASO_DEL_PEDAZO, finDeLaAnimacionDelPedazo, huecoEntrePedazos } from '../../../lib/sonidos/tiempos'
import { useRouteStore } from '../../../store/useRouteStore'
import { useFotoDeParada } from '../../route/hoy/v2/useFotoDeParada'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { BOTON_ORO } from '../../ui/botonesOro'
import { Chapa, Emblema, Insignia, MedallaDeSiete, Sello, type GradoDeSello } from '../dibujos'
import { filasDeGemas, textosDeGema, type FilaDeGema } from './GemaPequena'
import type { EstadoLogros } from './api'
import { InsigniaEncendiendo, NOMBRES_SELLO } from './pantallas'
import './momentos.css'

/**
 * (V112d, Design «Menos pantallas en HOY» capturas 01, 02 y 03) «LO QUE HAS GANADO EN…». Sustituye al resumen viejo del sitio («Lo que te ha dado…», V91). Solo sale en una parada CON PELÍCULA (con emblema oculto), SIEMPRE y el último de
 * sus pantallas grandes; lleva dentro lo que ya no tiene pantalla propia (las gemas con sus colecciones y el Patrimonio) y, quietos, lo que ya salió en grande (el emblema, la Maravilla, la medalla que sube).
 * Fondo de mármol; arriba la foto del sitio en círculo y «Lo que has ganado en *el Coliseo*»; los bloques entran DE UNO EN UNO; [Seguir] dorado, fijo abajo (si no cabe todo, se desliza).
 *   · QUIETO: el emblema, la Maravilla (la medalla de las 7 en pequeño, con las monedas que ya tienes y la nueva destacada), la medalla que sube y la colección que se completó (llena, con «✓ Completa»).
 *   · ANIMADO: cada colección de la gema con la animación del estudio «Gema que entra en su círculo» (`InsigniaEncendiendo`) y su sonido, una detrás de otra; y el Patrimonio, con su animación (cae) y su sonido.
 * (Las etiquetas «QUIETO · YA SALIÓ» y «ANIMADO» de las capturas son notas para Code: no salen en la app.)
 */
const GRADO_TXT: Record<string, string> = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', diamante: 'Diamante' }
const MONO = "600 10.5px 'Geist Mono',monospace"
const ROTULO: CSSProperties = { font: MONO, letterSpacing: '.18em', textTransform: 'uppercase', color: '#8A6A2A' }
const TITULO: CSSProperties = { font: "400 23px/1.08 'Instrument Serif',serif", color: '#1C2230', textWrap: 'balance' as never }
const LINEA: CSSProperties = { font: "400 13.5px/1.3 'Geist'", color: 'rgba(28,34,48,.62)' }

type Bloque = 'emblema' | 'gemas' | 'maravilla' | 'patrimonio' | 'medalla'
export interface TiemposDeLoGanado {
  /** Cuándo entra cada bloque (s desde que se monta la pantalla). */
  entra: Partial<Record<Bloque, number>>
  /** Cuándo empieza cada colección animada de la gema (una detrás de otra). */
  colecciones: number[]
}

/** Los tiempos de la pantalla, puros (para probarlos): los bloques entran de uno en uno; cada colección animada empieza cuando acaba la anterior (animación y sonido). Con «reducir movimiento», todo puesto a la vez. */
export function tiemposDeLoGanado(hay: Partial<Record<Bloque, boolean>>, animadas: number, finSonoro: number, reducido = false): TiemposDeLoGanado {
  const entra: Partial<Record<Bloque, number>> = {}
  const colecciones: number[] = []
  if (reducido) {
    for (const k of ['emblema', 'gemas', 'maravilla', 'patrimonio', 'medalla'] as Bloque[]) if (hay[k]) entra[k] = 0
    for (let i = 0; i < animadas; i++) colecciones.push(0)
    return { entra, colecciones }
  }
  let t = 0.25
  if (hay.emblema) {
    entra.emblema = t
    t += 0.6
  }
  if (hay.gemas) {
    entra.gemas = t
    const hueco = huecoEntrePedazos(finSonoro)
    // La primera insignia empieza cuando el bloque ya se ve (su fundido dura 0,6 s).
    for (let i = 0; i < animadas; i++) colecciones.push(t + 0.55 + i * hueco)
    t = animadas > 0 ? colecciones[animadas - 1] + finDeLaAnimacionDelPedazo() + 0.1 : t + 0.6
  }
  if (hay.maravilla) {
    entra.maravilla = t
    t += 0.6
  }
  if (hay.patrimonio) {
    entra.patrimonio = t
    t += 1.3
  }
  if (hay.medalla) entra.medalla = t
  return { entra, colecciones }
}

const sinMovimiento = (): boolean => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
const enElVisor = (): boolean => Boolean((window as unknown as { __estudioVisor?: unknown }).__estudioVisor)

const quitarTildes = (t: string): string => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** La parada del viaje que es este sitio (por su nombre), para su foto. Sin ella, una parada «de mentira» con solo el nombre: la foto se pide al servidor como siempre. */
function useParadaDelSitio(sitio: string): { parada: Stop | null; ciudad: string } {
  const route = useRouteStore((s) => s.route)
  const parada = useMemo(() => {
    if (!route || !sitio) return null
    const buscado = quitarTildes(sitio)
    const todas = route.days.flatMap((d) => d.stops).filter((s) => !s.isBreak && !s.isArrival)
    return todas.find((s) => quitarTildes(displayStopName(s.name)) === buscado || quitarTildes(s.name) === buscado) ?? todas.find((s) => quitarTildes(displayStopName(s.name)).startsWith(buscado) || buscado.startsWith(quitarTildes(displayStopName(s.name)))) ?? null
  }, [route, sitio])
  const falsa = useMemo(() => (sitio ? ({ id: `sitio:${sitio}`, name: sitio, photoUrl: '' } as unknown as Stop) : null), [sitio])
  return { parada: parada ?? falsa, ciudad: route?.destination ?? '' }
}

function FotoDelSitio({ sitio }: { sitio: string }): ReactNode {
  const { parada, ciudad } = useParadaDelSitio(sitio)
  const foto = useFotoDeParada(parada, ciudad, null)
  return (
    <span data-lo-ganado-foto className="relative block flex-none overflow-hidden rounded-full" style={{ width: 76, height: 76, boxShadow: '0 0 0 2.5px #fff, 0 0 0 4px #C9A24C, 0 10px 22px -10px rgba(90,62,16,.55)', background: foto ? '#EADFC8' : 'linear-gradient(135deg,#E9D9AE,#B58A2E)' }}>
      {foto && <img src={foto} alt="" className="h-full w-full object-cover" draggable={false} />}
    </span>
  )
}

const entrada = (t: number | undefined): CSSProperties => ({ opacity: 0, animation: `moUp .6s ${t ?? 0}s ease both` })

function Fila({ dibujo, rotulo, titulo, linea, datos, estilo }: { dibujo: ReactNode; rotulo: string; titulo: string; linea?: string; datos: Record<string, string>; estilo: CSSProperties }): ReactNode {
  return (
    <div {...datos} className="flex w-full items-center" style={{ ...ESTILO_TARJETA, borderRadius: 26, padding: '14px 16px', gap: 14, ...estilo }}>
      <span className="flex flex-none items-center justify-center" style={{ width: 80, minHeight: 80 }}>{dibujo}</span>
      <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 3, textAlign: 'left' }}>
        <span style={ROTULO}>{rotulo}</span>
        <span style={TITULO}>{titulo}</span>
        {linea && <span style={LINEA}>{linea}</span>}
      </span>
    </div>
  )
}

function TarjetaDeGemas({ filas, completas, tiempo, inicios, tam }: { filas: FilaDeGema[]; completas: Set<string>; tiempo: number | undefined; inicios: number[]; tam: number }): ReactNode {
  const { gemas } = textosDeGema(filas)
  const cabecera = `+${gemas} ${gemas === 1 ? 'gema' : 'gemas'}${filas.length > 1 ? ` · ${filas.length} colecciones` : ''}`
  const columnas = Math.min(3, filas.length)
  let siguiente = 0
  return (
    <div data-lo-ganado-gemas={filas.length} className="w-full" style={{ ...ESTILO_TARJETA, borderRadius: 26, padding: '14px 10px 16px', ...entrada(tiempo) }}>
      <div style={{ ...ROTULO, textAlign: 'center', marginBottom: 6 }}>{cabecera}</div>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))`, gap: '10px 4px', justifyItems: 'center', alignItems: 'start' }}>
        {filas.map((f) => {
          const completa = completas.has(f.id)
          const ini = completa ? 0 : inicios[siguiente++] ?? 0
          return (
            <div key={f.id} data-lo-ganado-coleccion={f.id} data-completa={completa ? '1' : undefined} className="flex flex-col items-center" style={{ gap: 3, textAlign: 'center', minWidth: 0 }}>
              <span className="flex items-center justify-center" style={{ width: tam, height: tam }}>
                {completa ? <Insignia coleccion={f.id} ganados={f.vistos} completa tam={tam} /> : <InsigniaEncendiendo coleccion={f.id} vistos={f.vistos} nuevos={f.nuevos} tam={tam} retraso={ini} />}
              </span>
              <span style={{ font: "400 17px/1.05 'Instrument Serif',serif", color: '#1C2230', textWrap: 'balance' as never, maxWidth: 118 }}>{f.nombre}</span>
              {completa ? (
                <span data-lo-ganado-completa className="inline-flex items-center rounded-full" style={{ gap: 4, height: 22, padding: '0 10px', background: 'rgba(201,162,76,.2)', color: '#7A5A1C', font: "700 11.5px 'Geist'" }}>
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg>
                  Completa
                </span>
              ) : (
                <span style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{`${f.n} de ${f.total}`}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function LoQueHasGanado({ momentos, estado, onSeguir }: { momentos: Momento[]; estado: EstadoLogros | null; onSeguir: () => void }): ReactNode {
  const texto = (m: Momento | undefined, k: string): string => String(m?.[k] ?? '')
  const emblema = momentos.find((m) => m.tipo === 'emblema')
  const maravilla = momentos.find((m) => m.tipo === 'maravilla')
  const patrimonio = momentos.find((m) => m.tipo === 'patrimonio')
  const sello = momentos.find((m) => m.tipo === 'sello')
  const completas = useMemo(() => new Set(momentos.filter((m) => m.tipo === 'coleccion').map((m) => texto(m, 'id'))), [momentos])
  const filas = useMemo(() => filasDeGemas(momentos, estado), [momentos, estado])
  const sitio = texto(emblema, 'sitio_nombre') || texto(emblema, 'lugar') || (momentos.map((m) => texto(m, 'sitio_nombre')).find(Boolean) ?? '')
  const reducido = sinMovimiento()
  const [finSonoro] = useMemo(() => [finSonoroDelPedazo()], [])
  const animadas = filas.filter((f) => !completas.has(f.id)).length
  const t = useMemo(
    () => tiemposDeLoGanado({ emblema: Boolean(emblema), gemas: filas.length > 0, maravilla: Boolean(maravilla), patrimonio: Boolean(patrimonio), medalla: Boolean(sello) }, animadas, finSonoro, reducido),
    [emblema, filas.length, maravilla, patrimonio, sello, animadas, finSonoro, reducido],
  )
  // Los sonidos: cada colección con SU sonido («Gema que entra en su círculo», una detrás de otra) y el Patrimonio con el suyo. La partitura de la gema ya lleva dentro lo que tarda en empezar la insignia.
  const sonidos = useRef(false)
  useEffect(() => {
    if (sonidos.current || enElVisor() || reducido) return undefined
    sonidos.current = true
    const hs = t.colecciones.map((ini) => window.setTimeout(() => void sonar('pedazo', { animacion: 'pedazo' }), Math.max(0, ini - RETRASO_DEL_PEDAZO) * 1000))
    if (patrimonio && t.entra.patrimonio != null) hs.push(window.setTimeout(() => void sonar('patrimonio', { animacion: 'patrimonio' }), t.entra.patrimonio * 1000))
    return () => hs.forEach((h) => window.clearTimeout(h))
  }, [t, patrimonio, reducido])

  // Si lo último que entra queda por debajo de [Seguir], la lista baja sola hasta ello (la persona puede deslizar cuando quiera).
  const lista = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reducido) return undefined
    const tardios = [t.entra.maravilla, t.entra.patrimonio, t.entra.medalla].filter((x): x is number => x != null)
    const hs = tardios.map((x) => window.setTimeout(() => {
      const e = lista.current
      if (e && e.scrollHeight > e.clientHeight + 4) e.scrollTo({ top: e.scrollHeight, behavior: 'smooth' })
    }, (x + 0.7) * 1000))
    return () => hs.forEach((h) => window.clearTimeout(h))
  }, [t, reducido])

  const tituloDelSitio = sitio ? lugarCon('en', sitio) : 'en este sitio'
  const resto = /^en\s+(.*)$/i.exec(tituloDelSitio)?.[1] ?? tituloDelSitio
  const marav = (maravilla?.maravillas as string[] | undefined) ?? (maravilla ? [texto(maravilla, 'id')] : [])
  const idMarav = texto(maravilla, 'id')
  const grado = texto(sello, 'grado') as GradoDeSello
  const idSello = texto(sello, 'sello')
  const nombreSello = NOMBRES_SELLO[idSello] ?? { de: `de ${idSello}`, etiqueta: idSello.toUpperCase() }
  const n = Number(patrimonio?.n ?? 1)
  const tam = filas.length >= 3 ? 84 : filas.length === 2 ? 104 : 120

  return (
    <div data-lo-que-has-ganado role="dialog" aria-label={`Lo que has ganado ${tituloDelSitio}`} aria-modal="true" className="bg-marmol fixed inset-0 flex flex-col" style={{ zIndex: 9000, color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif", animation: 'moFade .35s ease both' }}>
      <div ref={lista} data-lo-ganado-scroll className="flex w-full flex-1 flex-col items-center overflow-y-auto" style={{ padding: 'calc(env(safe-area-inset-top,0px) + 30px) 18px 150px', gap: 12 }}>
        <FotoDelSitio sitio={sitio} />
        <h2 data-lo-ganado-titulo className="m-0 text-center" style={{ font: "400 34px/1.04 'Instrument Serif',serif", textWrap: 'balance' as never, margin: '2px 0 8px' }}>
          Lo que has ganado
          <br />
          en <em style={{ color: '#B58A2E' }}>{resto}</em>
        </h2>
        {emblema && (
          <Fila
            datos={{ 'data-lo-ganado-emblema': texto(emblema, 'id') }}
            estilo={entrada(t.entra.emblema)}
            dibujo={<Emblema id={texto(emblema, 'id')} tam={72} />}
            rotulo="Emblema"
            titulo={texto(emblema, 'sitio_nombre') ? texto(emblema, 'sitio_nombre') : texto(emblema, 'lugar') || texto(emblema, 'nombre')}
            linea={texto(emblema, 'sitio_nombre') ? texto(emblema, 'nombre') : texto(emblema, 'linea')}
          />
        )}
        {filas.length > 0 && <TarjetaDeGemas filas={filas} completas={completas} tiempo={t.entra.gemas} inicios={t.colecciones} tam={tam} />}
        {maravilla && (
          <Fila
            datos={{ 'data-lo-ganado-maravilla': idMarav }}
            estilo={entrada(t.entra.maravilla)}
            dibujo={<MedallaDeSiete encendidas={marav.includes(idMarav) ? marav : [...marav, idMarav]} destacada={idMarav} tam={78} />}
            rotulo="Maravilla del mundo"
            titulo={texto(maravilla, 'nombre')}
            linea={`${Number(maravilla.n ?? marav.length)} de 7`}
          />
        )}
        {patrimonio && (
          <div data-lo-ganado-patrimonio className="w-full" style={entrada(t.entra.patrimonio)}>
            <Fila
              datos={{ 'data-lo-ganado-patrimonio-fila': '1' }}
              estilo={{}}
              dibujo={<span style={{ display: 'inline-flex', opacity: 0, animation: `moDrop .9s ${(t.entra.patrimonio ?? 0) + 0.25}s cubic-bezier(.2,.8,.2,1) both` }}><Chapa logro="patrimonios" escalon={n} tam={72} /></span>}
              rotulo="Patrimonio de la Humanidad"
              titulo={texto(patrimonio, 'nombre')}
              linea={n === 1 ? 'Tu primer patrimonio' : `Tu patrimonio número ${n}`}
            />
          </div>
        )}
        {sello && (
          <Fila
            datos={{ 'data-lo-ganado-medalla': grado }}
            estilo={entrada(t.entra.medalla)}
            dibujo={<Sello id={idSello} grado={grado} tam={76} animado={false} etiqueta={false} />}
            rotulo={`Tu medalla ${nombreSello.de}`}
            titulo={`Sube a ${GRADO_TXT[grado] ?? grado}`}
            linea={nombreSello.de.replace(/^del?\s+/i, '')}
          />
        )}
      </div>
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0" style={{ height: 130, background: 'linear-gradient(to top,rgba(247,243,235,.96) 35%,rgba(247,243,235,0))' }} />
      <button type="button" data-lo-ganado-seguir onClick={onSeguir} className="absolute flex items-center justify-center border-0" style={{ left: 26, right: 26, bottom: 'calc(env(safe-area-inset-bottom,0px) + 40px)', height: 54, borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer', zIndex: 5 }}>
        Seguir
      </button>
    </div>
  )
}
