import { lazy, Suspense, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { Chapa, Insignia, MedallaDeSiete, Sello, type GradoDeSello } from '../dibujos'
import type { EstadoLogros } from './api'
import { Centro, FONDO_NOCHE, Ojo, ORO, PantallaOscura, Rayos, Estrellas, Sub, Titulo, Vuelo, TonoMarmol } from './base'
import { FinalSieteMaravillas } from './FinalSieteMaravillas'
import { gradoAnterior, type Pantalla } from './plan'
import { PantallaColeccionDeDorados, PantallaDorado } from './PantallasDeDorados'
import { finSonoroDelPedazo } from '../../../lib/sonidos'
import { LoQueHasGanado } from './LoQueHasGanado'
import { ctaDeLosPedazos, RETRASO_DEL_PEDAZO, TIEMPOS_DE_COLECCION_PANTALLA, TIEMPOS_DE_MARAVILLA_NUEVA, TIEMPOS_DE_PEDAZO, TIEMPOS_DE_PEDAZO_REDUCIDO, TIEMPOS_SELLADO, TIEMPOS_SELLO } from '../../../lib/sonidos/tiempos'

const EscenaDeEmblema = lazy(() => import('./EscenaDeEmblema'))

export interface PropsDePantalla {
  pantalla: Pantalla
  estado: EstadoLogros | null
  onSeguir: () => void
  onSaltarTodo: (() => void) | null
  paso: { actual: number; total: number } | null
}

const s = (m: Momento, k: string): string => String(m[k] ?? '')
export const NOMBRES_SELLO: Record<string, { de: string; etiqueta: string }> = { roma: { de: 'de Roma', etiqueta: 'ROMA' }, vaticano: { de: 'del Vaticano', etiqueta: 'VATICANO' }, lanzarote: { de: 'de Lanzarote', etiqueta: 'LANZAROTE' } }

/* ── El sello que nace o sube de grado ── */
const COLORES_GRADO: Record<string, { rayo: string; halo: string; ojo: string; ojoM: string }> = {
  bronce: { rayo: 'rgba(226,180,140,.25)', halo: 'rgba(226,180,140,.5)', ojo: '#E2B48C', ojoM: '#8A5A33' },
  plata: { rayo: 'rgba(220,225,232,.22)', halo: 'rgba(220,225,232,.5)', ojo: '#D6DBE1', ojoM: '#6B7280' },
  oro: { rayo: 'rgba(255,225,160,.25)', halo: 'rgba(255,225,160,.55)', ojo: '#F3D59A', ojoM: '#8A6A2A' },
  diamante: { rayo: 'rgba(200,215,245,.26)', halo: 'rgba(200,215,245,.6)', ojo: '#C9D6F2', ojoM: '#4A5F8F' },
}
const FRASE_EVO: Record<string, string> = { plata: 'Algo está cambiando…', oro: '¿Lo notas?', diamante: 'Esto brilla mucho…' }

function PantallaSello({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const grado = s(m, 'grado') as GradoDeSello
  const antes = gradoAnterior(m) as GradoDeSello | null
  const c = COLORES_GRADO[grado] ?? COLORES_GRADO.oro
  const id = s(m, 'sello')
  const n = NOMBRES_SELLO[id] ?? { de: id, etiqueta: id.toUpperCase() }
  const t = antes ? 3.5 : 1.5
  return (
    <PantallaOscura etiqueta={`Tu medalla ${n.de}, ${grado}`} marmol onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn={`${t + 0.9}s`}>
      {grado === 'diamante' && <Estrellas n={26} />}
      {!antes && <Rayos color={c.rayo} halo={c.halo} />}
      <Centro>
        <Vuelo estilo={{ width: 210, height: 210, marginBottom: 14 }}>
          {antes ? (
            <>
              <span aria-hidden className="mo-con-mov" style={{ position: 'absolute', inset: -50, borderRadius: '50%', background: `radial-gradient(circle,${c.halo},transparent 68%)`, opacity: 0, animation: 'moGlow 2.2s .2s ease-in-out 2' }} />
              <div className="mo-con-mov" style={{ position: 'absolute', inset: 0, opacity: 0, animation: 'evoOld 3.3s .2s both' }}>
                <Sello id={id} grado={antes} tam={210} />
              </div>
              <span aria-hidden className="mo-con-mov" style={{ position: 'absolute', left: 5, top: 5, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle,#fff,rgba(255,240,200,.6) 35%,transparent 70%)', opacity: 0, animation: 'evoFlash 1s 3.3s ease-out both' }} />
              {Array.from({ length: 16 }, (_, i) => (
                <span key={i} aria-hidden className="mo-con-mov" style={{ position: 'absolute', left: 103, top: 103, width: i % 3 ? 7 : 11, height: i % 3 ? 7 : 11, borderRadius: '50%', background: i % 4 ? '#FFE9B0' : '#fff', ['--r' as string]: `${i * 22.5 + (i % 2) * 8}deg`, opacity: 0, animation: `evoBurst 1.1s ${3.3 + (i % 4) * 0.05}s ease-out both` } as React.CSSProperties} />
              ))}
              <div style={{ position: 'absolute', inset: 0, opacity: 0, animation: `evoNew ${TIEMPOS_SELLO.evolucion.nuevoDura}s ${TIEMPOS_SELLO.evolucion.nuevo}s both` }}>
                <Sello id={id} grado={grado} tam={210} />
              </div>
              <span className="mo-con-mov" style={{ position: 'absolute', left: 0, right: 0, top: -44, font: "italic 400 24px/1.2 'Instrument Serif',serif", color: '#8A6A2A', opacity: 0, animation: 'moFrase 3s .3s ease both' }}>{FRASE_EVO[grado] ?? 'Algo está cambiando…'}</span>
            </>
          ) : (
            <div style={{ opacity: 0, animation: `moDrop ${TIEMPOS_SELLO.caeDura}s ${TIEMPOS_SELLO.cae}s cubic-bezier(.2,.8,.2,1) both` }}>
              <Sello id={id} grado={grado} tam={210} />
            </div>
          )}
        </Vuelo>
        <Ojo color={c.ojo} colorMarmol={c.ojoM} en={`${t}s`}>{`Tu medalla ${n.de} · ${grado}`}</Ojo>
        <Titulo en={`${t + 0.2}s`}>{m.nombre}</Titulo>
        {m.linea && <Sub en={`${t + 0.4}s`}>{m.linea}</Sub>}
      </Centro>
    </PantallaOscura>
  )
}

/** Si en una misma ronda llegan dos pedazos de la misma colección (dos fotos seguidas), sale una sola fila, con la cuenta más alta (o la completa). */
export function unaPorColeccion<T extends { id: string; n: number; completa: boolean; vistos: string[] }>(filas: T[]): T[] {
  const por = new Map<string, T>()
  for (const f of filas) {
    const previa = por.get(f.id)
    if (!previa) por.set(f.id, f)
    else por.set(f.id, f.completa || f.n >= previa.n ? { ...f, vistos: [...new Set([...previa.vistos, ...f.vistos])] } : previa)
  }
  return [...por.values()]
}

/* ── Los pedazos nuevos (todos en una pantalla) y las colecciones completadas (una por colección) ── */
/**
 * (V13, Design `Pedazo Nuevo Lanza` M1 y M2) La insignia de una colección con su pedazo nuevo, con su tiempo (~2 s hasta que sale [Seguir]): 0 la insignia con lo que ya tenías; 1 el trozo nuevo llega volando con un brillo;
 * 2 encaja en su hueco; 3 se llena de color con un destello en el borde; 4 queda y el número sube («2 de 6 → 3 de 6»). Con «Reducir movimiento» del iPhone, sin vuelo: solo el color.
 */
export { TIEMPOS_DE_PEDAZO }
export function InsigniaEncendiendo({ coleccion, vistos, nuevos, completa = false, tam, retraso = 0.9, pie }: { coleccion: string; vistos: string[]; nuevos: string[]; completa?: boolean; tam: number; retraso?: number; pie?: { nombre: string; n: number; total: number; grande: boolean } }): ReactNode {
  const antes = vistos.filter((x) => !nuevos.includes(x))
  const [fase, setFase] = useState<0 | 1 | 2 | 3 | 4>(0)
  // (solo desarrollo) `window.__retrasoInsignia = 99` deja la insignia apagada para poder capturar el principio.
  const espera = import.meta.env.DEV ? ((window as unknown as { __retrasoInsignia?: number }).__retrasoInsignia ?? retraso) : retraso
  const sinMovimiento = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const t = TIEMPOS_DE_PEDAZO
    const r = TIEMPOS_DE_PEDAZO_REDUCIDO
    const pasos: [number, 0 | 1 | 2 | 3 | 4][] = sinMovimiento ? [[r.color, 3], [r.fin, 4]] : [[t.llega, 1], [t.encaja, 2], [t.color, 3], [t.fin, 4]]
    const hs = pasos.map(([seg, f]) => window.setTimeout(() => setFase(f), (espera + seg) * 1000))
    return () => hs.forEach((h) => window.clearTimeout(h))
  }, [espera, sinMovimiento])
  const hecho = fase >= 4
  const marmolPie = useContext(TonoMarmol)
  return (
    <>
      <span data-pedazo-fase={fase} style={{ position: 'relative', display: 'inline-flex', animation: fase >= 3 ? 'moLate2 .7s ease both' : 'none' }}>
        <Insignia coleccion={coleccion} ganados={antes} completa={completa && hecho} tam={tam} nuevos={nuevos} fase={fase} />
        <span aria-hidden className="mo-con-mov" style={{ position: 'absolute', inset: -tam * 0.1, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,236,190,.65),transparent 62%)', opacity: 0, animation: `moDestello 1s ${espera + TIEMPOS_DE_PEDAZO.color}s ease-out both` }} />
      </span>
      {pie && (
        <>
          <span style={{ font: `400 ${pie.grande ? 30 : 17}px/1.05 'Instrument Serif',serif`, textWrap: 'balance' }}>{pie.nombre}</span>
          {/* La cuenta de debajo dice lo mismo que la insignia: antes de encajarse, una menos por cada pedazo nuevo. */}
          <span data-cuenta-del-pedazo style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: marmolPie ? '#9A4A5E' : '#F3B7C4' }}>{`${hecho ? pie.n : Math.max(0, pie.n - nuevos.length)} DE ${pie.total}`}</span>
        </>
      )}
    </>
  )
}

export const sitiosVistos = (estado: EstadoLogros | null, id: string, respaldo: string[]): string[] => {
  const col = estado?.colecciones.find((x) => x.id === id)
  return col ? col.sitios.filter((x) => x.visto).map((x) => x.sitio) : respaldo
}

function PantallaPedazos({ pantalla, estado, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const nuevosDe = (id: string) => pantalla.momentos.filter((m) => s(m, 'coleccion') === id).flatMap((m) => (m.sitios as string[] | undefined) ?? [])
  // (V91 §2, Design M1 y M2) TODAS las insignias a la vez, cada una con su colección (también la MISMA gema que suma en varias colecciones, y la que completa su colección: la colección completa sale después, con su pantalla).
  // (Esto cambia la V86f: vuelve a salir una insignia por colección; «También suma en…» se queda solo en la tarjeta de la parada.)
  const filas = unaPorColeccion(
    pantalla.momentos.map((m) => {
      const nuevos = (m.sitios as string[] | undefined) ?? []
      return { id: s(m, 'coleccion'), nombre: s(m, 'nombre'), completa: false, nuevos, vistos: sitiosVistos(estado, s(m, 'coleccion'), nuevos), n: Number(m.n ?? 0), total: Number(m.total ?? 0) }
    }),
  ).map((f) => ({ ...f, nuevos: nuevosDe(f.id) }))
  const solo = filas.length === 1
  // M1: una gema = la insignia grande. M2: varias = filas de 2 columnas, más grandes que antes (150); con más de 4, algo menores para que quepan.
  const tam = solo ? 220 : filas.length > 4 ? 118 : 150
  const ojo = solo ? 'Una gema nueva' : 'Gemas nuevas'
  // Todas entran en el MISMO momento y con UN solo sonido (el de la primera, que ya suena al ganarla o al entrar la pantalla): dura lo mismo que una sola.
  const reducido = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const [finSonoro] = useState(() => finSonoroDelPedazo())
  return (
    <PantallaOscura marmol etiqueta={ojo} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn={`${ctaDeLosPedazos(1, finSonoro, reducido).toFixed(1)}s`}>
      <Rayos color="rgba(255,225,170,.16)" halo="rgba(255,215,160,.32)" />
      <Centro estilo={{ gap: solo ? 10 : 14 }}>
        <Ojo en=".3s">{ojo}</Ojo>
        <Vuelo estilo={{ display: solo ? 'flex' : 'grid', gridTemplateColumns: solo ? undefined : 'repeat(2, 172px)', flexDirection: 'column', gap: solo ? 8 : '14px 8px', justifyContent: 'center', justifyItems: 'center', maxWidth: 360, padding: '0 14px' }}>
          {filas.map((f) => (
            <div key={f.id} data-gema-insignia={f.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, opacity: 0, animation: 'moIn .8s .2s cubic-bezier(.3,1.3,.5,1) both' }}>
              <InsigniaEncendiendo coleccion={f.id} vistos={f.vistos} nuevos={f.nuevos} tam={tam} retraso={RETRASO_DEL_PEDAZO} pie={{ nombre: f.nombre, n: f.n, total: f.total, grande: solo }} />
            </div>
          ))}
        </Vuelo>
      </Centro>
    </PantallaOscura>
  )
}

function PantallaColeccion({ pantalla, estado, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const id = s(m, 'id')
  const col = estado?.colecciones.find((x) => x.id === id)
  const vistos = sitiosVistos(estado, id, [])
  const total = col?.total ?? vistos.length
  // Antes de cerrarse el círculo, falta solo el último pedazo.
  const ultimo = vistos.length > 0 ? [vistos[vistos.length - 1]] : []
  return (
    <PantallaOscura marmol etiqueta="Colección completa" onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="4.2s">
      <Rayos color="rgba(159,224,180,.16)" halo="rgba(159,224,180,.4)" />
      <Centro>
        <Ojo en=".3s" color="#9FE0B4" colorMarmol="#2F7A4B">¡Colección completa!</Ojo>
        <Vuelo>
          <InsigniaEncendiendo coleccion={id} vistos={vistos} nuevos={ultimo} completa tam={230} retraso={TIEMPOS_DE_COLECCION_PANTALLA.retraso} />
        </Vuelo>
        <Titulo en={`${TIEMPOS_DE_COLECCION_PANTALLA.titulo}s`}>{m.nombre}</Titulo>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#2F7A4B', opacity: 0, animation: 'moUp .7s 2.6s ease both' }}>{total || vistos.length ? `${total || vistos.length} DE ${total || vistos.length} · COMPLETA` : 'COMPLETA'}</span>
        {m.linea && <Sub en="2.9s">{m.linea}</Sub>}
      </Centro>
    </PantallaOscura>
  )
}

/* ── (V112d) «Lo que has ganado en…» (el resumen del sitio de una parada con película): `LoQueHasGanado.tsx`. Sustituye al resumen quieto de la V91 («Lo que te ha dado…»). ── */
function PantallaResumenSitio({ pantalla, estado, onSeguir }: PropsDePantalla): ReactNode {
  return <LoQueHasGanado momentos={pantalla.momentos} estado={estado} onSeguir={onSeguir} />
}

/* ── El emblema secreto, en cine ── */
function PantallaEmblema({ pantalla, onSeguir, onSaltarTodo }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  return (
    <Suspense fallback={<div style={{ position: 'fixed', inset: 0, zIndex: 9000, background: '#0C0A08' }} />}>
      <EscenaDeEmblema id={s(m, 'id')} nombre={s(m, 'nombre') || null} linea={s(m, 'linea') || null} primeraVez={Boolean(m.primera_vez)} frase={typeof m.frase === 'string' ? m.frase : null} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} />
    </Suspense>
  )
}

/* ── País, destino y continente nuevos: se estampa el pasaporte ── */
const OJO_SELLADO: Record<string, string> = { pais: 'País nuevo', destino_nuevo: 'Destino nuevo', continente: 'Nuevo continente' }
function fechaCorta(iso: string): string {
  const d = iso ? new Date(iso) : new Date()
  const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
  return `${d.getDate()} ${meses[d.getMonth()]} ${d.getFullYear()}`
}
function PantallaSellado({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const color = '#EE6A55'
  const nombreLugar = s(m, 'pais') || s(m, 'continente') || s(m, 'destino')
  return (
    <PantallaOscura etiqueta={m.nombre} fondo="radial-gradient(circle at 50% 36%,#46302A 0%,#1C1210 70%)" onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="3s">
      <Rayos color="rgba(240,170,140,.2)" halo="rgba(240,170,140,.42)" />
      <Centro>
        <Vuelo estilo={{ width: 250, height: 170 }}>
          <svg aria-hidden width="250" height="170" viewBox="0 0 250 170" style={{ position: 'absolute', inset: 0 }} className="mo-con-mov">
            {Array.from({ length: 14 }, (_, k) => {
              const a = (k / 14) * Math.PI * 2 + (k % 3) * 0.2
              return <circle key={k} cx={125 + Math.cos(a) * (84 + (k % 4) * 9)} cy={85 + Math.sin(a) * (54 + (k % 3) * 8)} r={1.4 + (k % 4) * 0.9} fill={color} style={{ opacity: 0, animation: `moInk 1.2s ${1.0 + k * 0.02}s ease-out both` }} />
            })}
          </svg>
          <div style={{ position: 'relative', border: `3px solid ${color}`, color, borderRadius: 14, padding: '14px 18px', transform: 'rotate(-8deg)', opacity: 0, animation: `moStamp ${TIEMPOS_SELLADO.dura}s ${TIEMPOS_SELLADO.empieza}s cubic-bezier(.2,.8,.2,1) both`, font: "700 20px/1.1 'Geist Mono',monospace", letterSpacing: '.08em', textTransform: 'uppercase', background: 'rgba(255,246,234,.06)' }}>
            <div style={{ fontSize: 10, letterSpacing: '.3em', opacity: 0.8, marginBottom: 6 }}>PASAPORTE</div>
            <div>{nombreLugar}</div>
            <div style={{ fontSize: 11, marginTop: 6, letterSpacing: '.2em' }}>{fechaCorta(s(m, 'en'))}</div>
          </div>
        </Vuelo>
        <Ojo color="#F2C2A8" en="2.1s">{OJO_SELLADO[m.tipo] ?? 'Nuevo'}</Ojo>
        <Titulo en="2.3s">{m.nombre}</Titulo>
      </Centro>
    </PantallaOscura>
  )
}

/* ── «El final de las 7 maravillas» (8B4): la ÚNICA animación de la medalla; sale solo con la séptima ── */
function PantallaFinal7({ onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  return (
    <PantallaOscura etiqueta="El final de las 7 maravillas" fondo={FONDO_NOCHE} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="9s">
      <Estrellas n={30} />
      <Centro estilo={{ gap: 6 }}>
        <Vuelo estilo={{ marginBottom: 6 }}>
          <FinalSieteMaravillas tam={300} />
        </Vuelo>
        <Ojo en="9.4s">Las 7 maravillas del mundo</Ojo>
        <Titulo en="9.6s">¡Las has visto todas!</Titulo>
      </Centro>
    </PantallaOscura>
  )
}

/* ── (V39B) «Una maravilla nueva»: la 1.ª a la 6.ª maravilla (Design `Maravilla Nueva`, M1 y M2). La medalla de las 7 con las ya conseguidas en oro y las demás en plata; a los 0,8 s la moneda nueva baja girando, encaja y se enciende (con la etiqueta de su nombre), y el número del centro cuenta una más. Debajo, «El Coliseo · 1 de 7» y su línea. ── */
function PantallaUnaMaravillaNueva({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const id = s(m, 'id')
  const lista = Array.isArray(m.maravillas) ? (m.maravillas as string[]) : [id]
  const encendidas = lista.includes(id) ? lista : [...lista, id]
  // La medalla (alto = 1,18 × ancho) tiene que caber con sus textos y el botón también en un móvil bajo: 330 de ancho como en Design, menos si no hay sitio.
  const alto = typeof window !== 'undefined' ? window.innerHeight : 844
  const tam = Math.max(200, Math.min(330, Math.round((alto - 236) / 1.18)))
  const t = TIEMPOS_DE_MARAVILLA_NUEVA
  return (
    <PantallaOscura etiqueta="Una maravilla nueva" fondo="radial-gradient(circle at 50% 30%,#1E2744 0%,#0C1020 72%)" onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn={`${t.cta}s`}>
      <Centro estilo={{ gap: 10 }}>
        <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em', color: ORO, opacity: 0, animation: 'moFade .8s both', marginBottom: 12 }}>UNA MARAVILLA NUEVA</span>
        <Vuelo>
          <MedallaDeSiete encendidas={encendidas} gana={id} tam={tam} />
        </Vuelo>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '0 32px', marginTop: 12 }}>
          <span data-maravilla-nombre="" style={{ font: "400 34px/1.05 'Instrument Serif',serif", color: '#FFFDF8', opacity: 0, animation: `moUp .7s ${t.nombre}s both` }}>
            {s(m, 'nombre')} · <em style={{ color: ORO }}>{`${Number(m.n ?? lista.length)} de 7`}</em>
          </span>
          {m.linea && <span data-maravilla-linea="" style={{ font: "400 15.5px/1.4 'Geist'", color: 'rgba(255,253,248,.72)', textWrap: 'balance', maxWidth: 330, opacity: 0, animation: `moUp .7s ${t.linea}s both` }}>{m.linea}</span>}
        </div>
      </Centro>
    </PantallaOscura>
  )
}

/* ── Patrimonio y logro de viajero: la chapa ── */
export const TITULO_CHAPA: Record<string, string> = { patrimonio: 'Patrimonio de la Humanidad', viajero: 'Logro de viajero', maravilla: 'Maravilla del mundo', destino_nuevo: 'Destino nuevo', pais: 'País nuevo', continente: 'Nuevo continente' }
const ORDINAL_MARAVILLA = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima']
/** (8B5) El título de la tarjeta, que se lee igual en las cuatro: «Tu país número 1: Italia», «Tu destino número 1: Roma», «Tu primera maravilla», «Tu Patrimonio número 1: Centro histórico de Roma». */
export function tituloDeMomento(m: Momento): string {
  if (m.tipo === 'maravilla') return `Tu ${ORDINAL_MARAVILLA[Math.min(7, Math.max(1, Number(m.n ?? 1)))]} maravilla`
  if (m.tipo === 'patrimonio' && m.n != null) return `Tu Patrimonio número ${Number(m.n)}: ${m.nombre}`
  return m.nombre
}
export function chapaDe(m: Momento): { logro: string; escalon: string | number | null } {
  if (m.tipo === 'viajero') return { logro: s(m, 'logro'), escalon: s(m, 'escalon') || null }
  if (m.tipo === 'maravilla') return { logro: 'maravillas', escalon: Number(m.n ?? 1) }
  if (m.tipo === 'patrimonio') return { logro: 'patrimonios', escalon: Number(m.n ?? 1) } // (V79) el total que lleva, no siempre el 1
  if (m.tipo === 'destino_nuevo') return { logro: 'destinos', escalon: Number(m.n ?? 1) }
  if (m.tipo === 'pais') return { logro: 'paises', escalon: Number(m.n ?? 1) }
  return { logro: 'continentes', escalon: null }
}
/** (V96e) Los cuatro exclusivos (Viajero fundador, Edición Cero, Primeras huellas, la edición del año): su pantalla es la de su ficha, en azul noche. */
const EXCLUSIVOS_DE_VIAJERO = new Set(['fundador', 'probador', 'pionero', 'edicion_anio'])
export const esMomentoExclusivo = (m: Momento): boolean => m.tipo === 'viajero' && EXCLUSIVOS_DE_VIAJERO.has(s(m, 'logro'))
/** El fondo azul noche de la ficha en grande de un exclusivo (el mismo de `FichaAzul`). */
const FONDO_EXCLUSIVO = 'radial-gradient(ellipse 120% 70% at 50% 0%,#232B52 0%,#10142A 55%,#0A0D1C 100%)'

/**
 * (V96e, Design «Emblemas Exclusivos») EL EXCLUSIVO, al ganarlo y en [Volver a ver]: la pieza se construye parte a parte («Se forman por partes», ~7,5 s) y sigue viva (balanceo, brillo y luces); la etiqueta dice «EXCLUSIVO» y el fondo
 * es el azul noche de su ficha (nunca el marrón de los logros de viajero). Los textos entran cuando la pieza ya casi está formada; con «reducir movimiento», enseguida y sin construirse.
 */
function PantallaExclusivo({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  const ch = chapaDe(m)
  const reducido = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const t = reducido ? 0.6 : 6.4
  return (
    <PantallaOscura etiqueta={m.nombre} fondo={FONDO_EXCLUSIVO} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn={`${t + 1}s`}>
      <Estrellas n={18} />
      <Centro>
        <Vuelo estilo={{ marginBottom: 10 }}>
          <span aria-hidden className="mo-con-mov" style={{ position: 'absolute', inset: -30, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,226,170,.28),transparent 66%)', animation: 'moGlow 3.4s ease-in-out infinite' }} />
          <div data-pieza-exclusivo={ch.logro} style={{ position: 'relative', opacity: 0, animation: 'moFade .5s .15s both' }}>
            <Chapa logro={ch.logro} escalon={ch.escalon} destino={typeof m.destino === 'string' ? m.destino : undefined} numero={m.numero as number | undefined} de={m.de as number | undefined} formar tam={250} igual />
          </div>
        </Vuelo>
        <Ojo en={`${t}s`}>Exclusivo</Ojo>
        <Titulo en={`${t + 0.2}s`}>{tituloDeMomento(m)}</Titulo>
        {m.linea && <Sub en={`${t + 0.4}s`}>{m.linea}</Sub>}
        {/* (V113r, V113k §2) La EXP del exclusivo, pequeña junto a él (al apartarlo no se enseñó en la parada). */}
        {typeof m.exp === 'number' && m.exp > 0 && (
          <span data-exp-de-exclusivo style={{ marginTop: 10, padding: '4px 12px', borderRadius: 999, font: "700 12px 'Geist Mono',monospace", letterSpacing: '.12em', color: '#E9CF8F', background: 'rgba(255,226,170,.12)', boxShadow: 'inset 0 0 0 1px rgba(233,207,143,.35)', opacity: 0, animation: `moFade .5s ${t + 0.7}s both` }}>{`+${m.exp} EXP`}</span>
        )}
      </Centro>
    </PantallaOscura>
  )
}

function PantallaChapa({ pantalla, onSeguir, onSaltarTodo, paso }: PropsDePantalla): ReactNode {
  const m = pantalla.momentos[0]
  if (esMomentoExclusivo(m)) return <PantallaExclusivo pantalla={pantalla} estado={null} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} />
  const ch = chapaDe(m)
  return (
    <PantallaOscura marmol etiqueta={m.nombre} onSeguir={onSeguir} onSaltarTodo={onSaltarTodo} paso={paso} ctaEn="2.6s">
      <Rayos />
      <Centro>
        <Vuelo estilo={{ marginBottom: 10 }}>
          <div style={{ opacity: 0, animation: 'moDrop .9s .3s cubic-bezier(.2,.8,.2,1) both' }}>
            {/* (V96) Los exclusivos se forman por partes al ganarlos y en [Volver a ver] (`formar`; los demás logros lo ignoran). */}
            <Chapa logro={ch.logro} escalon={ch.escalon} destino={typeof m.destino === 'string' ? m.destino : undefined} numero={m.numero as number | undefined} de={m.de as number | undefined} formar tam={220} igual />
          </div>
        </Vuelo>
        <Ojo en="1.5s">{TITULO_CHAPA[m.tipo] ?? 'Logro'}</Ojo>
        <Titulo en="1.7s">{tituloDeMomento(m)}</Titulo>
        {m.linea && <Sub en="1.9s">{m.linea}</Sub>}
      </Centro>
    </PantallaOscura>
  )
}

/** (V112e) ¿Esta pantalla de logro va sobre mármol? (Se usa en [Volver a ver] para el fondo y la cruz.) */
export function pantallaEsMarmol(p: { tipo: string; momentos: Momento[] }): boolean {
  if (['sello', 'pedazos', 'coleccion'].includes(p.tipo)) return true
  if (['dorado', 'coleccion_dorados', 'resumen_sitio', 'emblema', 'pais', 'destino_nuevo', 'continente', 'final7', 'maravilla_nueva'].includes(p.tipo)) return false
  return !esMomentoExclusivo(p.momentos[0])
}

export function PantallaDeMomento(p: PropsDePantalla): ReactNode {
  switch (p.pantalla.tipo) {
    case 'dorado':
      return <PantallaDorado {...p} />
    case 'coleccion_dorados':
      return <PantallaColeccionDeDorados {...p} />
    case 'sello':
      return <PantallaSello {...p} />
    case 'pedazos':
      return <PantallaPedazos {...p} />
    case 'resumen_sitio':
      return <PantallaResumenSitio {...p} />
    case 'coleccion':
      return <PantallaColeccion {...p} />
    case 'emblema':
      return <PantallaEmblema {...p} />
    case 'pais':
    case 'destino_nuevo':
    case 'continente':
      return <PantallaSellado {...p} />
    case 'final7':
      return <PantallaFinal7 {...p} />
    case 'maravilla_nueva':
      return <PantallaUnaMaravillaNueva {...p} />
    default:
      return <PantallaChapa {...p} />
  }
}
