import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { displayStopName } from '../../../lib/format'
import { TarjetaDeAbajo, useIrseSola, useTurnoDeTarjeta } from '../../ui/TarjetaDeAbajo'
import type { EstadoLogros } from './api'
import { InsigniaEncendiendo, sitiosVistos, unaPorColeccion } from './pantallas'
import { RETRASO_DEL_PEDAZO, TIEMPOS_DE_PEDAZO } from '../../../lib/sonidos/tiempos'
import { Trazo } from '../visto/trazos'
import { apuntarGemasDeSitio } from './gemasDeSitio'

/**
 * (V112c §2, Design «Menos pantallas en HOY» A, A2, A3 y la captura 08) LA GEMA EN PEQUEÑO. En una parada SIN emblema oculto, la gema nueva sale en esta tarjeta de abajo (`TarjetaDeAbajo`) en vez de la pantalla grande.
 * Dentro, LA MISMA animación de siempre —la del estudio de sonidos «Gema que entra en su círculo» (`InsigniaEncendiendo`: llega, encaja, se llena de color y destella)—, en pequeño y con su mismo sonido
 * (lo pone quien la usa: el `Reproductor` o el aviso del Visto). Nada de la D1/D2 de Design (esa NO va).
 *   · Como mucho DOS insignias, una detrás de otra; si la gema suma en más colecciones, al lado un círculo «+1» / «+2» que brilla al final.
 *   · Texto: «+1 gema · La Roma de Miguel Ángel · 2 de 4» o «En 3 colecciones · Imprescindibles, Bernini y 1 más».
 *   · Con `visto` (el nombre de la parada): «Has visto Plaza Venecia · Deshacer» dentro de la misma tarjeta (así no salen dos cosas a la vez).
 *   · Se va sola a los 4,5 s (5,5 con dos insignias). Al tocarla (`onAbrir`) se abre la pantalla grande de siempre y la animación se vuelve a ver entera.
 */
const HUECO_ENTRE_INSIGNIAS = 1.0
const TAM_INSIGNIA = 56
const CAJA = 68

export interface FilaDeGema {
  id: string
  nombre: string
  n: number
  total: number
  nuevos: string[]
  vistos: string[]
}

/** Las colecciones que suman en estos momentos (una fila por colección) con lo que ya llevan. */
export function filasDeGemas(momentos: Momento[], estado: EstadoLogros | null): FilaDeGema[] {
  const texto = (m: Momento, k: string) => String(m[k] ?? '')
  const nuevosDe = (id: string) => momentos.filter((m) => texto(m, 'coleccion') === id).flatMap((m) => (m.sitios as string[] | undefined) ?? [])
  return unaPorColeccion(
    momentos
      .filter((m) => m.tipo === 'suma')
      .map((m) => {
        const nuevos = (m.sitios as string[] | undefined) ?? []
        return { id: texto(m, 'coleccion'), nombre: texto(m, 'nombre'), completa: false, nuevos, vistos: sitiosVistos(estado, texto(m, 'coleccion'), nuevos), n: Number(m.n ?? 0), total: Number(m.total ?? 0) }
      }),
  ).map((f) => ({ id: f.id, nombre: f.nombre, n: f.n, total: f.total, nuevos: nuevosDe(f.id), vistos: f.vistos }))
}

/** Los textos de la tarjeta (puros, para poder probarlos). */
export function textosDeGema(filas: FilaDeGema[]): { gemas: number; titulo: string; sub: string } {
  const gemas = Math.max(1, new Set(filas.flatMap((f) => f.nuevos)).size)
  const etiqueta = gemas === 1 ? '+1 gema' : `+${gemas} gemas`
  if (filas.length <= 1) {
    const f = filas[0]
    return { gemas, titulo: etiqueta, sub: f ? `${f.nombre}|${f.n} de ${f.total}` : '' }
  }
  const nombres = filas.map((f) => f.nombre)
  const resto = nombres.length - 2
  const lista = nombres.length === 2 ? `${nombres[0]} y ${nombres[1]}` : `${nombres[0]}, ${nombres[1]} y ${resto} más`
  return { gemas, titulo: etiqueta, sub: `En ${filas.length} colecciones|${lista}` }
}

/** Cuánto dura la tarjeta antes de irse sola (ms): 4,5 s con una insignia, 5,5 con dos. */
export const duracionDeLaGemaPequena = (colecciones: number): number => (colecciones >= 2 ? 5500 : 4500)

export function GemaPequena({ momentos, estado, visto, onDeshacer, onAbrir, onFin }: { momentos: Momento[]; estado: EstadoLogros | null; /** El nombre de la parada: con él sale «Has visto X · Deshacer» dentro de la tarjeta. */ visto?: string; onDeshacer?: () => void; onAbrir: () => void; onFin: () => void }): ReactNode {
  const filas = useMemo(() => filasDeGemas(momentos, estado), [momentos, estado])
  useEffect(() => apuntarGemasDeSitio(momentos), [momentos])
  const { titulo, sub } = textosDeGema(filas)
  const [linea1, linea2] = sub.split('|')
  const dos = filas.slice(0, 2)
  const mas = filas.length - 2
  const toca = useTurnoDeTarjeta()
  const [tocada, setTocada] = useState(false)
  const ms = duracionDeLaGemaPequena(filas.length)
  const { saliendo } = useIrseSola(ms, onFin, tocada || !toca)
  const abrir = () => {
    setTocada(true)
    onAbrir()
  }
  const deshacer = () => {
    setTocada(true)
    onDeshacer?.()
  }
  // Cuándo brilla el «+N»: después de la última insignia.
  const brillaEn = RETRASO_DEL_PEDAZO + dos.length * HUECO_ENTRE_INSIGNIAS + TIEMPOS_DE_PEDAZO.color - 0.5
  return (
    <TarjetaDeAbajo toca={toca} etiqueta={`${titulo}. ${linea1}`} datos={{ 'data-gema-pequena': String(filas.length) }} saliendo={saliendo} lineaMs={ms}>
      <button type="button" data-gema-abrir onClick={abrir} className="flex w-full items-center border-0 bg-transparent p-0 text-left" style={{ gap: 10, padding: '10px 12px 10px 10px', minHeight: 84 }}>
        <span data-gema-insignias className="flex flex-none items-center" style={{ gap: 4 }}>
          {dos.map((f, i) => (
            <span key={f.id} data-gema-insignia={f.id} className="relative flex flex-none flex-col items-center justify-center" style={{ width: CAJA, height: CAJA + 12, overflow: 'hidden' }}>
              <span className="relative flex items-center justify-center" style={{ width: CAJA, height: CAJA }}>
                <InsigniaEncendiendo coleccion={f.id} vistos={f.vistos} nuevos={f.nuevos} tam={TAM_INSIGNIA} retraso={RETRASO_DEL_PEDAZO + i * HUECO_ENTRE_INSIGNIAS} />
              </span>
              <span data-gema-cuenta style={{ font: "700 10.5px/1 'Geist Mono',monospace", color: '#8A6A2A', marginTop: 1 }}>{f.n}/{f.total}</span>
            </span>
          ))}
          {mas > 0 && (
            <span data-gema-mas className="flex flex-none items-center justify-center rounded-full" style={{ width: 34, height: 34, background: 'var(--azul-noche-degradado)', color: 'var(--oro-sobre-noche)', font: "700 12px 'Geist'", boxShadow: '0 0 0 1.5px rgba(255,255,255,.9)', animation: `gemaMas 1s ${brillaEn}s ease-out both` }}>
              +{mas}
            </span>
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col" style={{ gap: 2 }}>
          <span data-gema-titulo style={{ font: "700 13.5px/1.1 'Geist'", color: '#A9782A' }}>{titulo}</span>
          <span data-gema-linea1 style={{ font: "400 19px/1.12 'Instrument Serif',serif", color: '#1C2230', textWrap: 'balance' as never }}>{linea1}</span>
          {linea2 && <span data-gema-linea2 style={{ font: "500 11.5px/1.3 'Geist'", color: 'rgba(28,34,48,.62)' }}>{linea2}</span>}
        </span>
        <span aria-hidden="true" className="flex flex-none items-center justify-center" style={{ width: 28, height: 28, color: '#A9782A' }}>
          <Trazo d={'M9 6l6 6-6 6'} tam={18} grosor={2.2} />
        </span>
      </button>
      {visto && onDeshacer && (
        <div data-gema-visto className="flex items-center" style={{ borderTop: '1px solid rgba(181,138,46,.2)', padding: '0 6px 0 16px', minHeight: 40 }}>
          <span className="flex-1" style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.72)' }}>Has visto {displayStopName(visto)}</span>
          <button type="button" data-gema-deshacer onClick={deshacer} className="flex h-10 items-center rounded-full border-0 bg-transparent px-3" style={{ font: "700 12.5px 'Geist'", color: '#A9782A' }}>
            Deshacer
          </button>
        </div>
      )}
      <style>{'@keyframes gemaMas{0%{box-shadow:0 0 0 1.5px rgba(255,255,255,.9)}40%{box-shadow:0 0 0 1.5px rgba(255,255,255,.9),0 0 16px 4px rgba(243,213,154,.95)}100%{box-shadow:0 0 0 1.5px rgba(255,255,255,.9),0 0 6px 1px rgba(243,213,154,.5)}}'}</style>
    </TarjetaDeAbajo>
  )
}

/**
 * (V112c §2) Los momentos de gemas que se tienen que enseñar en GRANDE aunque no haya emblema: la persona tocó la tarjeta pequeña y se vuelven a meter en la fila para ver la pantalla de siempre.
 * El `Reproductor` los mira antes de decidir entre la tarjeta y la pantalla grande.
 */
export const momentosEnGrande = new WeakSet<object>()

/** ¿Se enseña la pantalla de gemas de esta ronda como tarjeta pequeña? Solo en una parada SIN emblema oculto, sin maravilla y sin resumen del sitio (esas llevan sus pantallas grandes). */
export function gemaVaEnPequeno(pantallas: { tipo: string; momentos: object[] }[], i: number): boolean {
  const p = pantallas[i]
  if (!p || p.tipo !== 'pedazos') return false
  if (pantallas.some((x) => x.tipo === 'emblema' || x.tipo === 'maravilla_nueva' || x.tipo === 'final7' || x.tipo === 'resumen_sitio')) return false
  return !p.momentos.some((m) => momentosEnGrande.has(m))
}
