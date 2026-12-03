import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDestinosCurados, type DestinoCurado } from '../../../lib/destinosCurados'
import { destinosDelMapa, usePrimeraVezUi } from '../../../lib/primeraVez'
import { estadosDeLaBola } from '../../../lib/bolaDelMundo'
import { llamar } from '../../../lib/logros'
import { subirFoto } from '../../../lib/fotosViaje'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useLogrosPantallas } from '../pantallas/useLogrosPantallas'
import { FlagIcon } from '../../ui/FlagIcon'
import { BOTON_ORO } from '../../ui/botonesOro'
import { useSonidoAlSalir } from '../../../lib/useSonidoAlSalir'
import { Estrellas, FONDO_NOCHE, ORO } from './base'
import './momentos.css'
import { useMomentosUI } from './useMomentosUI'

/**
 * (V91 §7, Design «Nuevos Destinos» ND1 y ND2, y «Día de excursión en HOY» EX13b, EX13b2, EX13b1 y EX13c) LAS PANTALLAS DE UN DESTINO QUE LLEGA A LA APP. Una vez por destino y persona (el servidor las apunta al enseñarlas):
 *   · ND1 / ND2: un destino nuevo (o varios a la vez) que la persona NO ha visitado. Los textos, los números, las fotos y las banderas son los reales (el servidor da colecciones y secretos; la foto y la bandera salen de los destinos curados).
 *   · EX13b: ya estuvo allí en una excursión y hay fotos con ubicación de ese día: los círculos son SUS fotos (3 si tiene 3 o más; 2 o 1, centradas), con las gemas y la medalla que le dan.
 *   · EX13c: ya estuvo allí, sin fotos con ubicación en la app: [Subir mis fotos] abre la galería (cuentan las de ese día con fecha y lugar).
 *   Si ya estuvo allí, sale EX13b o EX13c y NUNCA ND. [Ver X] y cada tarjeta abren el mapa de destinos del Perfil (el de la bienvenida) en ese destino; [Verlos en el mapa], el mapa con todos.
 */
const GloboDeDestinos = lazy(() => import('../../primeraVez/GloboDeDestinos'))

export interface PantallaDeDestino {
  tipo: 'nd' | 'ex_fotos' | 'ex_sin_fotos'
  destino: string
  ciudad: string
  pais: string | null
  colecciones?: number
  secretos?: number
  fecha?: string
  gemas?: number
  medalla?: string | null
  fotos?: string[]
  total_fotos?: number
  trip_id?: string
  dia_id?: string | null
  dia_numero?: number | null
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** «2026-03-12» → «12 de marzo». */
export const fechaEnPalabras = (iso: string): string => {
  const [, m, d] = iso.split('-').map(Number)
  return `${d} de ${MESES[(m ?? 1) - 1]}`
}
const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`

/** El texto grande de EX13b: «Tus fotos del 12 de marzo te dan 3 gemas y la medalla de bronce». */
export function textoDeLasFotos(p: Pick<PantallaDeDestino, 'fecha' | 'gemas' | 'medalla'>): string {
  const g = Number(p.gemas ?? 0)
  const partes = [...(g > 0 ? [plural(g, 'gema', 'gemas')] : []), ...(p.medalla ? [`la medalla de ${p.medalla}`] : [])]
  return `Tus fotos del ${fechaEnPalabras(p.fecha ?? '')} te dan ${partes.join(' y ')}`
}

/** Qué pantallas salen y en qué orden: primero las de excursión (una por destino) y, al final, los destinos nuevos que no ha visitado juntos en una (ND1 con uno, ND2 con varios). */
export function repartirDestinos(lista: PantallaDeDestino[]): PantallaDeDestino[][] {
  const ex = lista.filter((p) => p.tipo !== 'nd').map((p) => [p])
  const nd = lista.filter((p) => p.tipo === 'nd')
  return [...ex, ...(nd.length > 0 ? [nd] : [])]
}

const FONDO_DE_LA_FOTO = 'linear-gradient(180deg,#8FA3B8 0%,#E6B896 38%,#2A3350 72%,#0F1220 100%)'
const FOTO_FALLO = 'radial-gradient(circle at 50% 30%,#EBB892,#7A8FB4 62%,#2A3A62)'

function Cruz({ onCerrar }: { onCerrar: () => void }): ReactNode {
  return (
    <button type="button" aria-label="Cerrar" onClick={(e) => { e.stopPropagation(); onCerrar() }} style={{ position: 'absolute', left: 14, top: 'calc(env(safe-area-inset-top,0px) + 14px)', width: 44, height: 44, borderRadius: '50%', border: 'none', background: 'rgba(20,24,38,.55)', color: '#FFFDF8', cursor: 'pointer', zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
    </button>
  )
}

const ICONOS_ND = {
  rejilla: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  duda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01',
  copa: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8',
  flecha: 'M9 6l6 6-6 6',
}
function Trazo({ d, tam = 20 }: { d: string; tam?: number }): ReactNode {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}
function Fila({ icono, titulo, sub }: { icono: string; titulo: string; sub: string }): ReactNode {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 14px', borderRadius: 16, background: 'rgba(255,253,248,.07)', border: '1px solid rgba(243,213,154,.2)', textAlign: 'left' }}>
      <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, background: 'rgba(255,253,248,.1)', color: '#F3E3B8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Trazo d={icono} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <b style={{ font: "700 14.5px/1.2 'Geist'" }}>{titulo}</b>
        <span style={{ font: "500 12.5px/1.3 'Geist'", color: 'rgba(255,253,248,.7)' }}>{sub}</span>
      </span>
    </div>
  )
}

/** El mapa de destinos del Perfil (el de la bienvenida), a pantalla completa y, con `destino`, ya en ese destino. */
function MapaDesdeElAviso({ destino, alCerrar }: { destino: string | null; alCerrar: () => void }): ReactNode {
  const curados = useDestinosCurados()
  const destinos = useMemo(() => destinosDelMapa(curados), [curados])
  const estados = useMemo(() => estadosDeLaBola(destinos, [], null), [destinos])
  useEffect(() => {
    usePrimeraVezUi.getState().abrirTarjeta(destino)
    return () => usePrimeraVezUi.getState().abrirTarjeta(null)
  }, [destino])
  return (
    <Suspense fallback={null}>
      <GloboDeDestinos destinos={destinos} estados={estados} onCerrar={alCerrar} onMas={() => { alCerrar(); window.setTimeout(() => document.querySelector<HTMLButtonElement>('[data-anadir-viaje]')?.click(), 50) }} />
    </Suspense>
  )
}

const MARCO: CSSProperties = { position: 'fixed', inset: 0, zIndex: 9000, color: '#FFFDF8', fontFamily: "'Geist',system-ui,sans-serif", display: 'flex', flexDirection: 'column', alignItems: 'center', overflow: 'hidden' }
const PASTILLA: CSSProperties = { display: 'inline-block', padding: '6px 12px', borderRadius: 999, background: 'linear-gradient(135deg,#F3E3B8,#D8BD7C)', color: '#4A3612', font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.16em' }

/** ND1: un destino nuevo. La foto a toda pantalla, su nombre, «Lo que te espera» y [Ver Venecia]. */
function PantallaND1({ p, curado, alCerrar, alVer }: { p: PantallaDeDestino; curado: DestinoCurado | null; alCerrar: () => void; alVer: () => void }): ReactNode {
  const colecciones = Number(p.colecciones ?? 0)
  const secretos = Number(p.secretos ?? 0)
  const iso = curado?.iso ?? null
  return (
    <div role="dialog" aria-modal="true" aria-label={`${p.ciudad}, nuevo en Jutrip`} data-destino-nuevo="nd1" style={{ ...MARCO, background: '#0F1220' }}>
      <div aria-hidden style={{ position: 'absolute', inset: 0, background: curado?.portada ? `url(${curado.portada}) center/cover` : FONDO_DE_LA_FOTO }} />
      <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(15,18,32,0) 0%,rgba(15,18,32,.05) 30%,rgba(15,18,32,.88) 58%,#0F1220 80%)' }} />
      <Cruz onCerrar={alCerrar} />
      <div style={{ position: 'relative', marginTop: 'auto', width: '100%', maxWidth: 420, padding: '0 22px calc(env(safe-area-inset-bottom,0px) + 30px)', display: 'flex', flexDirection: 'column', gap: 10, textAlign: 'left' }}>
        <span style={{ ...PASTILLA, alignSelf: 'flex-start' }}>NUEVO EN JUTRIP</span>
        <span data-destino-nombre style={{ font: "400 54px/1 'Instrument Serif',serif" }}>{p.ciudad}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, font: "500 15px 'Geist'", color: 'rgba(255,253,248,.9)' }}>
          {iso && <FlagIcon countryCode={iso} className="fis !rounded-[4px]" />}
          {p.pais ? `${p.pais} · ` : ''}Ya puedes crear tu viaje
        </span>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.18em', color: ORO, margin: '22px 0 2px' }}>LO QUE TE ESPERA</span>
        <Fila icono={ICONOS_ND.rejilla} titulo={plural(colecciones, 'colección', 'colecciones')} sub={colecciones === 1 ? 'Cada sitio que ves la llena' : 'Cada sitio que ves llena una'} />
        <Fila icono={ICONOS_ND.duda} titulo={plural(secretos, 'secreto escondido', 'secretos escondidos')} sub="Los descubres con tu cámara" />
        <Fila icono={ICONOS_ND.copa} titulo={`Una medalla de ${p.ciudad}`} sub="De bronce a diamante" />
        <button type="button" onClick={alVer} style={{ marginTop: 22, height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>{`Ver ${p.ciudad}`}</button>
      </div>
    </div>
  )
}

/** ND2: varios destinos nuevos a la vez, una tarjeta con foto por cada uno. */
function PantallaND2({ lista, curados, alCerrar, alVerUno, alVerTodos }: { lista: PantallaDeDestino[]; curados: DestinoCurado[]; alCerrar: () => void; alVerUno: (clave: string) => void; alVerTodos: () => void }): ReactNode {
  return (
    <div role="dialog" aria-modal="true" aria-label={`${lista.length} destinos nuevos en Jutrip`} data-destino-nuevo="nd2" style={{ ...MARCO, background: FONDO_NOCHE }}>
      <Estrellas n={20} />
      <Cruz onCerrar={alCerrar} />
      <div style={{ position: 'relative', flex: 1, width: '100%', maxWidth: 420, overflowY: 'auto', padding: 'calc(env(safe-area-inset-top,0px) + 76px) 20px 120px', display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
        <span style={{ ...PASTILLA, alignSelf: 'flex-start' }}>NOVEDADES</span>
        <span style={{ font: "400 44px/1.02 'Instrument Serif',serif", textWrap: 'balance' }}>{lista.length} destinos nuevos en Jutrip</span>
        <span style={{ font: "500 15px/1.35 'Geist'", color: 'rgba(255,253,248,.78)', marginBottom: 6 }}>Ya puedes crear tu viaje a cualquiera de ellos.</span>
        {lista.map((p) => {
          const c = curados.find((x) => x.clave === p.destino) ?? null
          const colecciones = Number(p.colecciones ?? 0)
          const secretos = Number(p.secretos ?? 0)
          return (
            <button key={p.destino} type="button" data-destino-tarjeta={p.destino} onClick={() => alVerUno(p.destino)} style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, minHeight: 110, padding: '14px 16px', borderRadius: 22, border: '1px solid rgba(243,213,154,.45)', background: c?.portada_pequena || c?.portada ? `linear-gradient(90deg,rgba(15,18,32,.78),rgba(15,18,32,.2)),url(${c.portada_pequena ?? c.portada}) center/cover` : 'linear-gradient(135deg,#3A4A78,#1C2238)', color: '#FFFDF8', textAlign: 'left', cursor: 'pointer' }}>
              <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, font: "700 10.5px 'Geist Mono',monospace", letterSpacing: '.14em', textTransform: 'uppercase', color: '#F3E3B8' }}>
                  {c?.iso && <FlagIcon countryCode={c.iso} className="fis !rounded-[3px]" />}
                  {p.pais ?? ''}
                </span>
                <span style={{ font: "400 32px/1.02 'Instrument Serif',serif" }}>{p.ciudad}</span>
                <span style={{ font: "500 12.5px 'Geist'", color: 'rgba(255,253,248,.82)' }}>{`${plural(colecciones, 'colección', 'colecciones')} · ${plural(secretos, 'secreto', 'secretos')}`}</span>
              </span>
              <span style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,253,248,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Trazo d={ICONOS_ND.flecha} tam={16} />
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" onClick={alVerTodos} style={{ position: 'absolute', left: 22, right: 22, bottom: 'calc(env(safe-area-inset-bottom,0px) + 30px)', height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>Verlos en el mapa</button>
    </div>
  )
}

/** El círculo grande del destino: su foto con un aro dorado (sin foto, un atardecer sobre el agua). */
function CirculoDelDestino({ curado }: { curado: DestinoCurado | null }): ReactNode {
  return (
    <div aria-hidden style={{ width: 210, height: 210, borderRadius: '50%', border: '4px solid #D8BD7C', boxShadow: '0 0 60px rgba(243,213,154,.28)', background: curado?.portada ? `url(${curado.portada}) center/cover` : 'linear-gradient(180deg,#F1BE98 0%,#E6A98A 34%,#6B7FA6 56%,#2D4B78 58%,#1F3558 100%)' }} />
  )
}

/** EX13b y EX13c: «Nuevo destino · Venecia ya está en Jutrip» con las fotos del viajero (EX13b) o la invitación a subirlas (EX13c). */
function PantallaExcursion({ p, curado, alCerrar, alVerGemas, alSubidas }: { p: PantallaDeDestino; curado: DestinoCurado | null; alCerrar: () => void; alVerGemas: () => void; alSubidas: (mensaje: string | null) => void }): ReactNode {
  const conFotos = p.tipo === 'ex_fotos'
  const fotos = (p.fotos ?? []).slice(0, 3)
  const input = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const sePuedeSubir = Boolean(p.trip_id && p.dia_id && p.dia_numero)
  const elegidas = async (archivos: FileList | null) => {
    if (!archivos || archivos.length === 0 || !p.trip_id || !p.dia_id || !p.dia_numero) return
    setSubiendo(true)
    setAviso(null)
    // Cada foto de la galería se guarda en el álbum del día de la excursión (con la fecha y el lugar que lleve dentro); después el servidor mira cuáles dan gemas.
    for (const f of Array.from(archivos)) await subirFoto({ tripId: p.trip_id, dayId: p.dia_id, dayNumber: p.dia_numero, stopName: null, file: f }).catch(() => null)
    // Consulta: una petición al acabar de subir (el servidor lee las fotos de ese viaje y reparte lo que den; baja ~1 KB).
    const r = await llamar<{ ok: boolean; hechos: number; nuevos: unknown[]; exp: unknown }>('/api/logros/destinos-nuevos/fotos', { metodo: 'POST', cuerpo: { destino: p.destino } })
    setSubiendo(false)
    if (r?.ok && r.nuevos?.length) {
      useLogrosStore.getState().recibir({ ok: true, valida: true, cuenta: true, nuevos: r.nuevos, exp: r.exp } as never)
      alSubidas(null)
    } else setAviso('No hemos encontrado fotos de ese día con su lugar. Prueba con otras.')
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={`${p.ciudad} ya está en Jutrip`} data-destino-nuevo={conFotos ? 'ex13b' : 'ex13c'} style={{ ...MARCO, background: FONDO_NOCHE, justifyContent: 'flex-start' }}>
      <Estrellas n={18} />
      <div style={{ position: 'relative', flex: 1, width: '100%', maxWidth: 420, overflowY: 'auto', padding: 'calc(env(safe-area-inset-top,0px) + 56px) 24px 150px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
        <span style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.2em', color: ORO }}>NUEVO DESTINO</span>
        <div style={{ margin: '14px 0 10px' }}>
          <CirculoDelDestino curado={curado} />
        </div>
        <span style={{ font: "400 52px/1 'Instrument Serif',serif" }}>{p.ciudad}</span>
        <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.18em', color: '#F3E3B8' }}>YA ESTÁ EN JUTRIP</span>
        {conFotos ? (
          <>
            <div data-fotos-del-viajero={fotos.length} style={{ display: 'flex', justifyContent: 'center', gap: 14, margin: '18px 0 8px' }}>
              {fotos.map((u, i) => (
                <span key={i} style={{ width: 92, height: 92, borderRadius: '50%', border: '2px solid #D8BD7C', background: `url(${u}) center/cover, ${FOTO_FALLO}` }} />
              ))}
            </div>
            <span data-ex-titulo style={{ font: "700 20px/1.25 'Geist'", textWrap: 'balance' }}>{textoDeLasFotos(p)}</span>
            <span style={{ font: "500 14px/1.35 'Geist'", color: 'rgba(255,253,248,.72)', textWrap: 'balance' }}>Las hiciste cuando {p.ciudad} aún no estaba. Ahora cuentan.</span>
          </>
        ) : (
          <>
            <span data-ex-titulo style={{ font: "700 20px/1.25 'Geist'", marginTop: 26 }}>Ya estuviste en {p.ciudad}</span>
            <span style={{ font: "500 14.5px/1.4 'Geist'", color: 'rgba(255,253,248,.78)', textWrap: 'balance' }}>¿Hiciste fotos con tu cámara? Súbelas y gana sus gemas.</span>
            {aviso && <span role="alert" style={{ font: "500 13px/1.35 'Geist'", color: '#F2C2A8' }}>{aviso}</span>}
          </>
        )}
      </div>
      <div style={{ position: 'absolute', left: 22, right: 22, bottom: 'calc(env(safe-area-inset-bottom,0px) + 22px)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {conFotos ? (
          <button type="button" onClick={alVerGemas} style={{ width: '100%', height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer' }}>Ver mis gemas</button>
        ) : (
          sePuedeSubir && (
            <>
              <button type="button" disabled={subiendo} onClick={() => input.current?.click()} style={{ width: '100%', height: 54, border: 'none', borderRadius: 999, ...BOTON_ORO, font: "700 15px 'Geist'", cursor: 'pointer', opacity: subiendo ? 0.7 : 1 }}>{subiendo ? 'Subiendo…' : 'Subir mis fotos'}</button>
              <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => void elegidas(e.target.files)} />
            </>
          )
        )}
        <button type="button" onClick={alCerrar} style={{ height: 44, padding: '0 16px', border: 'none', background: 'none', color: 'rgba(255,253,248,.7)', font: "600 13.5px 'Geist'", cursor: 'pointer' }}>Más tarde</button>
      </div>
    </div>
  )
}

/** El anfitrión: enseña, de una en una, las pantallas de destinos nuevos que lleguen. Cada una se apunta en el servidor al enseñarse (una vez por destino). */
export default function DestinoNuevo({ lista: listaDada, alAcabar }: { lista?: PantallaDeDestino[]; alAcabar?: () => void } = {}): ReactNode {
  const dela = useMomentosUI((s) => s.destinosNuevos)
  const lista = listaDada ?? dela ?? []
  const grupos = useMemo(() => repartirDestinos(lista), [lista])
  const curadosOnull = useDestinosCurados()
  const curados = useMemo(() => curadosOnull ?? [], [curadosOnull])
  const [i, setI] = useState(0)
  const [mapa, setMapa] = useState<{ destino: string | null } | null>(null)
  const grupo = grupos[i]
  useSonidoAlSalir('llega_destino', Boolean(grupo), i)
  // Se apunta que se enseñó (solo en la app de verdad: no en el estudio de sonidos ni en las pruebas con lista dada).
  useEffect(() => {
    if (!grupo || listaDada) return
    for (const p of grupo) void llamar('/api/logros/destinos-nuevos/visto', { metodo: 'POST', cuerpo: { destino: p.destino } })
  }, [grupo, listaDada])
  const siguiente = () => {
    setMapa(null)
    if (i + 1 < grupos.length) setI(i + 1)
    else (alAcabar ?? (() => useMomentosUI.getState().cerrarDestinosNuevos()))()
  }
  if (!grupo) return null
  const curado = (clave: string) => curados.find((x) => x.clave === clave) ?? null
  const primero = grupo[0]!
  return createPortal(
    <>
      {primero.tipo === 'nd' && grupo.length === 1 && <PantallaND1 p={primero} curado={curado(primero.destino)} alCerrar={siguiente} alVer={() => setMapa({ destino: primero.destino })} />}
      {primero.tipo === 'nd' && grupo.length > 1 && <PantallaND2 lista={grupo} curados={curados} alCerrar={siguiente} alVerUno={(c) => setMapa({ destino: c })} alVerTodos={() => setMapa({ destino: null })} />}
      {primero.tipo !== 'nd' && (
        <PantallaExcursion
          p={primero}
          curado={curado(primero.destino)}
          alCerrar={siguiente}
          alVerGemas={() => {
            useLogrosPantallas.getState().abrir({ t: 'destino', destino: primero.destino })
            siguiente()
          }}
          alSubidas={siguiente}
        />
      )}
      {mapa && <MapaDesdeElAviso destino={mapa.destino} alCerrar={() => setMapa(null)} />}
    </>,
    document.body,
  )
}
