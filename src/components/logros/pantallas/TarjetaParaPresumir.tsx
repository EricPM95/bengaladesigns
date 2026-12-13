import { EsperaCompleta } from '../../ui/EsperaCompleta'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMiNombreYFoto } from '../../../store/useMiPerfil'
import { useLaVuelta, textoKm } from '../../../lib/vueltaAlMundo'
import { BOTON_ORO } from '../../ui/botonesOro'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { Capa } from './Capa'
import { RejillaDeCifras } from './todos/Escaparates'
import { numerosDeColeccion } from './todos/numeros'
import { ponerPresumirYa, useGanados, type Ganados, type ItemGanado } from './todos/api'
import { DibujoDeItem } from './todos/dibujo'
import { etiquetaDe } from './todos/formato'
import { elementoAImagen } from './todos/imagenDeColeccion'
import './todos/todos.css'
import { useLogrosPantallas, type PantallaDe } from './useLogrosPantallas'

/**
 * (V96e, P3 / P3b / P3c) «PRESUMIR DE MI COLECCIÓN»: pantalla completa y vertical (9:16), con la cruz arriba a la derecha. Arriba «NOMBRE · TÍTULO», «N logros» grande, hasta 4 emblemas de 2 en 2 y grandes, los meses
 * en JUTRIP, «viajes · países · km» (los km, de `shared/logros/kilometros.js` vía `useLaVuelta`), las mismas cifras que «Mis logros» (`RejillaDeCifras`, V103f) y «JUTRIP». Los 4 huecos se editan (− quita, + abre la hoja de ELEGIR con
 * lo conseguido) y se guardan en el JSON de la vitrina (`vitrina.presumir`, sin migración). La imagen que se comparte es OTRA copia, limpia (sin −, +, huecos, cruz ni botón; con 1, 2 o 3 emblemas, centrados).
 * Consultas (V36): una sola, al abrir (`useGanados.cargar`, ya cargado por «Todos mis logros»); guardar es un PUT de ~200 bytes solo cuando la persona quita o añade uno.
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const MAX = 4

/** (V99) Las pastillas de «Elige un logro» (como las de EXPLORAR): solo las que tengan algo que elegir. */
const PASTILLAS: [ItemGanado['tipo'], string][] = [['sello', 'Medallas'], ['coleccion', 'Colecciones'], ['viajero', 'Viajero'], ['emblema', 'Emblemas secretos'], ['maravilla', 'Maravillas'], ['sitio_unico', 'Sitios únicos'], ['exclusivo', 'Exclusivos'], ['dorado', 'Dorados']]

function Pastillas({ candidatos, elegida, onElegir }: { candidatos: ItemGanado[]; elegida: string; onElegir: (id: string) => void }): ReactNode {
  const lista: [string, string, number][] = [['todos', 'Todos', candidatos.length], ...PASTILLAS.map(([t, n]): [string, string, number] => [t, n, candidatos.filter((i) => i.tipo === t).length]).filter((x) => x[2] > 0)]
  return (
    <div data-pastillas-de-logros style={{ display: 'flex', gap: 6, overflowX: 'auto', overflowY: 'hidden', overscrollBehaviorX: 'contain', scrollbarWidth: 'none', margin: '0 -18px', padding: '0 18px' }}>
      {lista.map(([id, nombre, n]) => {
        const activa = elegida === id
        return (
          <button key={id} type="button" data-pastilla-de-logro={id} aria-pressed={activa} onClick={() => onElegir(id)} className="zona-toque" style={{ flex: 'none', height: 38, padding: '0 14px', borderRadius: 999, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', whiteSpace: 'nowrap', border: `1px solid ${activa ? '#1C2230' : 'rgba(28,34,48,.12)'}`, background: activa ? '#1C2230' : '#FFFDF8', color: activa ? '#FFFDF8' : '#1C2230', font: "500 14px 'Geist'" }}>
            {nombre}
            <span style={{ font: `500 11px ${MONO}`, opacity: 0.6 }}>{n}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Filas de 3 o 4: hasta 4, todos en una fila; 5 o 6, de 3; 7 o más, de 4. (Se conserva para quien la use.) */
export const columnasDeExclusivos = (n: number): number => (n <= 4 ? Math.max(1, n) : n <= 6 ? 3 : 4)

const GRADO: Record<string, number> = { diamante: 4, oro: 3, plata: 2, bronce: 1 }
const puntosDe = (i: ItemGanado): number => (i.tipo === 'exclusivo' ? 1000 : i.tipo === 'maravilla' ? 900 : i.tipo === 'sello' ? 500 + (GRADO[i.grado ?? ''] ?? 0) * 10 : i.tipo === 'sitio_unico' ? 400 : 100)

/** Lo que se ve al abrir por primera vez: los 4 primeros de la vitrina (pedestal, exclusivos y las baldas) o, si está vacía, lo más especial. */
export function emblemasPorDefecto(g: Ganados): string[] {
  const vivos = new Map(g.items.filter((i) => !i.superado).map((i) => [i.clave, i]))
  const v = g.vitrina
  const vitrina = [...v.pedestal, ...v.exclusivos, ...(['viajero', 'sellos', 'colecciones', 'emblemas'] as const).flatMap((b) => v.baldas[b]?.huecos ?? [])].filter((k, n, t) => vivos.has(k) && t.indexOf(k) === n)
  if (vitrina.length) return vitrina.slice(0, MAX)
  return [...vivos.values()].sort((a, b) => puntosDe(b) - puntosDe(a)).slice(0, MAX).map((i) => i.clave)
}

/** Los emblemas que de verdad se enseñan: lo guardado (solo lo que sigue ganado) o, si aún no se eligió, lo de por defecto. */
export function emblemasElegidos(g: Ganados): string[] {
  const vivos = new Set(g.items.filter((i) => !i.superado).map((i) => i.clave))
  const guardado = g.vitrina.presumir
  return (guardado ? guardado.filter((k) => vivos.has(k)) : emblemasPorDefecto(g)).slice(0, MAX)
}

/** «7 meses en JUTRIP», «2 años y 3 meses en JUTRIP»; con menos de un mes, «Acabas de llegar a JUTRIP». */
export function textoDeMeses(alta: string | null | undefined, hoy: Date = new Date()): string | null {
  if (!alta) return null
  const [a, m, d] = alta.slice(0, 10).split('-').map(Number)
  if (!a || !m) return null
  let meses = (hoy.getFullYear() - a) * 12 + (hoy.getMonth() + 1 - m)
  if (hoy.getDate() < (d || 1)) meses -= 1
  if (meses < 1) return 'Acabas de llegar a JUTRIP'
  if (meses < 12) return `${meses} ${meses === 1 ? 'mes' : 'meses'} en JUTRIP`
  const años = Math.floor(meses / 12)
  const resto = meses % 12
  const a1 = `${años} ${años === 1 ? 'año' : 'años'}`
  return `${resto ? `${a1} y ${resto} ${resto === 1 ? 'mes' : 'meses'}` : a1} en JUTRIP`
}

function Lamina({ g, items, quien, editable, onQuitar, onAnadir }: { g: Ganados; items: ItemGanado[]; quien: string; editable: boolean; onQuitar?: (clave: string) => void; onAnadir?: () => void }): ReactNode {
  const vuelta = useLaVuelta()
  // (V103a) El mismo total que la cabecera de «Todos mis logros».
  const { total } = numerosDeColeccion(g)
  const meses = textoDeMeses(g.alta)
  const viajes = vuelta.viajes.length
  const paises = g.paises.length
  const linea = [`${viajes} ${viajes === 1 ? 'viaje' : 'viajes'}`, `${paises} ${paises === 1 ? 'país' : 'países'}`, `${textoKm(vuelta.km)} km recorridos`].join(' · ')
  const huecos = editable ? Array.from({ length: MAX }, (_, n) => items[n] ?? null) : items
  return (
    <div style={{ width: '100%', height: editable ? undefined : '100%', justifyContent: editable ? undefined : 'center', borderRadius: editable ? 32 : 0, background: 'radial-gradient(circle at 80% 8%,#2E3668 0%,#171C3D 42%,#0F1329 100%)', border: editable ? '1px solid rgba(243,213,154,.2)' : 'none', color: '#FFFDF8', padding: '24px 18px 20px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      {quien && <span data-quien style={{ font: `600 11px ${MONO}`, letterSpacing: '.18em', color: '#F3D59A', textAlign: 'center' }}>{quien}</span>}
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <span data-total-de-coleccion style={{ font: `400 84px/0.9 ${SERIF}`, color: '#F3D59A' }}>{total}</span>
        <span style={{ font: `italic 400 28px/1 ${SERIF}` }}>{total === 1 ? 'logro' : 'logros'}</span>
      </span>
      <div data-emblemas-de-tarjeta={items.length} style={{ alignSelf: 'stretch', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 14px', minHeight: editable ? undefined : 0 }}>
        {huecos.map((x, n) =>
          x ? (
            <span key={x.clave} data-emblema-de-tarjeta={x.clave} style={{ position: 'relative', flex: 'none', width: 'calc(50% - 7px)', display: 'flex', justifyContent: 'center' }}>
              <DibujoDeItem item={x} tam={124} vivo />
              {editable && (
                <button type="button" data-quitar-emblema={x.clave} aria-label={`Quitar ${x.nombre}`} onClick={() => onQuitar?.(x.clave)} style={{ position: 'absolute', top: 0, right: 8, width: 32, height: 32, borderRadius: 16, border: '1px solid rgba(243,213,154,.5)', background: 'rgba(15,19,41,.85)', color: '#F3D59A', font: "600 18px/1 'Geist'", cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  −
                </button>
              )}
            </span>
          ) : (
            <button key={`v${n}`} type="button" data-anadir-emblema onClick={onAnadir} aria-label="Añadir un logro" style={{ flex: 'none', width: 'calc(50% - 7px)', height: 124, borderRadius: 24, border: '1.5px dashed rgba(243,213,154,.5)', background: 'transparent', color: '#F3D59A', font: `300 40px/1 ${SERIF}`, cursor: 'pointer' }}>
              +
            </button>
          ),
        )}
      </div>
      {meses && <span data-meses style={{ font: `italic 400 22px/1.1 ${SERIF}`, textAlign: 'center' }}>{meses}</span>}
      <span data-linea-de-viajes style={{ font: `600 11px ${MONO}`, letterSpacing: '.06em', color: 'rgba(243,213,154,.9)', textAlign: 'center' }}>{linea}</span>
      <div style={{ alignSelf: 'stretch' }}>
        <RejillaDeCifras g={g} />
      </div>
      <span style={{ marginTop: 4, font: `600 12px ${MONO}`, letterSpacing: '.3em', color: '#F3D59A' }}>JUTRIP</span>
    </div>
  )
}

export default function TarjetaParaPresumir(_: { pantalla: PantallaDe<'presumir'> }): ReactNode {
  const g = useGanados((s) => s.datos)
  const cargar = useGanados((s) => s.cargar)
  const estado = useGanados((s) => s.estado)
  const { nombre, tieneNombre } = useMiNombreYFoto()
  const limpia = useRef<HTMLDivElement>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [eligiendo, setEligiendo] = useState(false)
  const [pastilla, setPastilla] = useState('todos')
  const [claves, setClaves] = useState<string[] | null>(null)
  useEffect(() => void cargar(true), [cargar])
  useEffect(() => {
    if (g && claves === null) setClaves(emblemasElegidos(g))
  }, [g, claves])
  const porClave = useMemo(() => new Map((g?.items ?? []).map((i) => [i.clave, i])), [g])
  const items = (claves ?? []).map((k) => porClave.get(k)).filter((x): x is ItemGanado => Boolean(x))
  // (V99) Se ve en el toque; si no se puede guardar, vuelve a como estaba (con el aviso de arriba).
  const guardar = (nuevas: string[]) => {
    const antes = claves
    setClaves(nuevas)
    void ponerPresumirYa(nuevas).then((ok) => {
      if (!ok) setClaves(antes)
    })
  }
  const compartir = async () => {
    if (!limpia.current || ocupado) return
    setOcupado(true)
    const blob = await elementoAImagen(limpia.current)
    setOcupado(false)
    if (!blob) return setAviso('No hemos podido preparar la imagen. Vuelve a probar.')
    const archivo = new File([blob], 'mi-coleccion.png', { type: 'image/png' })
    try {
      if (navigator.canShare?.({ files: [archivo] })) await navigator.share({ files: [archivo] })
      else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = 'mi-coleccion.png'
        document.body.appendChild(a)
        a.click()
        a.remove()
      }
    } catch {
      /* la persona cerró el menú de compartir */
    }
  }
  const quien = [tieneNombre ? nombre.toUpperCase() : '', 'TODOS A BORDO'].filter(Boolean).join(' · ')
  const candidatos = g ? g.items.filter((i) => !i.superado && !(claves ?? []).includes(i.clave)).sort((a, b) => puntosDe(b) - puntosDe(a)) : []
  if (!g || claves === null) {
    return (
      <Capa etiqueta="Tarjeta para presumir" fondo="#1C2230">
        <EsperaCompleta tono="marino" onCerrar={() => useLogrosPantallas.getState().volver()} onReintentar={estado === 'error' ? () => void cargar(true) : undefined} />
      </Capa>
    )
  }
  return (
    <Capa etiqueta="Tarjeta para presumir" fondo="#0F1329">
      <div className="vt" data-tarjeta-para-presumir style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', position: 'relative' }}>
        <CruzDeHoja oscura onCerrar={() => useLogrosPantallas.getState().volver()} estilo={{ position: 'absolute', top: 'calc(env(safe-area-inset-top,0px) + 12px)', right: 16, zIndex: 3 }} />
        <main className="vt-oculto" style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: 'calc(env(safe-area-inset-top,0px) + 60px) 16px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ width: '100%', maxWidth: 380 }}>
            <Lamina g={g} items={items} quien={quien} editable onQuitar={(k) => guardar((claves ?? []).filter((x) => x !== k))} onAnadir={() => { setPastilla('todos'); setEligiendo(true) }} />
          </div>
          {aviso && <span role="status" style={{ marginTop: 10, font: "500 13px 'Geist'", color: '#F3B0B0', textAlign: 'center' }}>{aviso}</span>}
        </main>
        <div style={{ flex: 'none', padding: '8px 20px calc(env(safe-area-inset-bottom,0px) + 18px)' }}>
          <button type="button" data-compartir-coleccion disabled={ocupado} onClick={() => void compartir()} style={{ ...BOTON_ORO, width: '100%', height: 56, border: 'none', borderRadius: 20, font: "700 16px 'Geist'", cursor: 'pointer', opacity: ocupado ? 0.6 : 1 }}>
            Compartir mi colección
          </button>
        </div>
        {/* La imagen que se comparte: otra copia, fuera de la pantalla, 9:16 y limpia (sin −, +, huecos, cruz ni botón). */}
        <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
          <div ref={limpia} data-imagen-para-presumir style={{ width: 360, height: 640, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F1329' }}>
            <Lamina g={g} items={items} quien={quien} editable={false} />
          </div>
        </div>
      </div>
      {eligiendo && g && (
        <HojaOpciones etiqueta="Presumir de mi colección" titulo="Elige un logro" datos="elegir-emblema" z={9100} onCerrar={() => setEligiendo(false)} cabecera={candidatos.length > 0 ? <Pastillas candidatos={candidatos} elegida={pastilla} onElegir={setPastilla} /> : null}>
          {candidatos.length === 0 && <span style={{ font: "400 13.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>No tienes más logros conseguidos para añadir.</span>}
          {candidatos.filter((i) => pastilla === 'todos' || i.tipo === pastilla).map((i) => (
            <OpcionTarjeta
              key={i.clave}
              elegida={false}
              sinCirculo
              icono={<DibujoDeItem item={i} tam={46} />}
              titulo={i.nombre}
              linea={etiquetaDe(i)}
              datos="elegir-emblema-fila"
              atributos={{ 'data-clave': i.clave }}
              onClick={() => {
                setEligiendo(false)
                guardar([...(claves ?? []), i.clave].slice(0, MAX))
              }}
            />
          ))}
        </HojaOpciones>
      )}
    </Capa>
  )
}
