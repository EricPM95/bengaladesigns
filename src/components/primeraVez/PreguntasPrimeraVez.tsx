import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { paisDelAparato } from '../../lib/paisVive'
import { ponerMonedaDelPais } from '../../lib/monedaDelPais'
import { franjasDeEdad, guardarPrimeraVez, usePrimeraVezUi, destinosDelMapa, type Compania, type FranjaEdad, type Frecuencia } from '../../lib/primeraVez'
import type { Sueno } from '../../lib/suenos'
import { BuscadorSueno } from './BuscadorSueno'
import { marca } from '../../lib/marca'
import { useDestinosCurados } from '../../lib/destinosCurados'
import { precargarDestinos } from './LoQueTePuedesLlevar'
import { LogoJutripSvg } from '../ui/LogoJutripSvg'
import { BOTON_ORO } from '../ui/botonesOro'
import { ICONOS_COMPANIA } from '../../lib/iconosCompania'
import { MapaDeBienvenida } from './MapaDeBienvenida'
import { FranjaDeRuta } from './FranjaDeRuta'
import { ListaDePaises } from './ListaDePaises'
import { quitarCortina } from '../../lib/cortinaDeEntrada'
import { CLAVE_AVANCE } from '../../lib/arranquePrimeraVez'

/**
 * (V31; V102a, Design «Bienvenida con vida») LAS PREGUNTAS DE LA PRIMERA VEZ: la bienvenida con el mapa y una pregunta por pantalla, con la franja de la ruta arriba (el avión avanza), la flecha ‹ para volver y [Continuar].
 * Sin «Saltar»: ninguna es obligatoria, [Continuar] funciona sin contestar. Al acabar la última se cierra y sale el Perfil (se guarda por detrás).
 * Nada de esto espera al servidor. Lo contestado se recuerda en la pestaña por si la app se recarga a mitad (al pasar lo del móvil a la cuenta).
 */
const IC = {
  fl: 'M5 21V4M5 4h11l-2 4 2 4H5',
  mal: 'M5 8h14v11H5zM9 8V5h6v3',
  av: 'M10.5 21l1.8-7L4 11.5 21 3l-8.5 17z',
  pair: ICONOS_COMPANIA.pareja,
  // (V41) Los iconos de las seis franjas de edad (los de Design, Q4).
  int: 'M13 3L5 14h6l-1 7 8-11h-6z',
  calm: 'M3 12h4l3-6 4 12 3-6h4',
  bal: 'M5 16l4-8 3 5 3-3 4 6z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4',
} as const
const SERIE = "'Instrument Serif',serif"

const FRECUENCIAS: { id: Frecuencia; n: string; s: string; i: keyof typeof IC }[] = [
  { id: 'una_vez_al_anio', n: 'Una vez al año', s: 'Un viaje largo, bien elegido', i: 'fl' },
  { id: 'dos_o_tres', n: '2 o 3 veces', s: 'Escapadas y algún viaje grande', i: 'mal' },
  { id: 'cuatro_o_mas', n: '4 o más', s: 'Siempre con la maleta lista', i: 'av' },
]
const COMPANIAS: { id: Compania; n: string }[] = [
  { id: 'a_mi_aire', n: 'A mi aire' },
  { id: 'pareja', n: 'En pareja' },
  { id: 'familia', n: 'En familia' },
  { id: 'amigos', n: 'Con amigos' },
]
/** (V41) El icono de cada franja, en el orden de las seis. */
const ICONO_FRANJA: (keyof typeof IC)[] = ['int', 'calm', 'mal', 'bal', 'sun', 'pair']
type Pantalla = 'frecuencia' | 'compania' | 'sueno' | 'edad' | 'pais'
// (V113y §6, Eric) Fuera «¿Con quién sueles viajar?»: ya se pregunta al crear cada viaje («¿Con quién viajas?»). Quedan 4 (3 sin el sueño). La pantalla 'compania' se queda definida pero no sale; a quien ya la contestó se le deja lo guardado.
const PANTALLAS_CON_SUENO: Pantalla[] = ['frecuencia', 'sueno', 'edad', 'pais']
const PANTALLAS_SIN_SUENO: Pantalla[] = ['frecuencia', 'edad', 'pais']
const TITULOS: Record<Pantalla, string> = { frecuencia: '¿Cada cuánto viajas?', compania: '¿Con quién sueles viajar?', sueno: '¿Cuál es el viaje de tus sueños?', edad: '¿Cuántos años tienes?', pais: '¿En qué país vives?' }

interface Avance {
  bienvenida: boolean
  paso: number
  frecuencia: Frecuencia | null
  compania: Compania | null
  edad: FranjaEdad | null
  pais: string | null
  sueno: Sueno | null
}
function leerAvance(): Partial<Avance> {
  try {
    return (JSON.parse(window.sessionStorage.getItem(CLAVE_AVANCE) ?? 'null') as Partial<Avance> | null) ?? {}
  } catch {
    return {}
  }
}

/* En los móviles bajos las tarjetas se hacen horizontales y encogen: respuestas y [Continuar] siempre a la vista. */
const CSS = `.pv-rejilla{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(0,132px);gap:12px;min-height:0;flex:1;align-content:start}
.pv-tarjeta{position:relative;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;gap:6px;padding:16px;border-radius:24px;text-align:left;min-height:0}
.pv-icono{flex:none;display:flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:15px}
.pv-titulo{margin:0;font:400 36px/1.05 'Instrument Serif',serif;text-wrap:balance}
@media (max-height:780px){.pv-tarjeta{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:10px 12px;border-radius:20px}.pv-icono{width:38px;height:38px;border-radius:12px}.pv-titulo{font-size:30px}.pv-rejilla{grid-auto-rows:minmax(0,84px);gap:10px}}
@media (max-height:680px){.pv-titulo{font-size:27px}}`

function Icono({ d, color }: { d: string; color: string }): ReactNode {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
function Tilde({ t = 13 }: { t?: number }): ReactNode {
  return (
    <svg width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}
const tarjeta = (on: boolean) => ({ background: on ? '#1C2230' : '#FFFFFF', border: `1.5px solid ${on ? '#1C2230' : 'rgba(28,34,48,.1)'}`, boxShadow: on ? '0 14px 24px -16px rgba(28,34,48,.8)' : '0 8px 18px -16px rgba(28,34,48,.35)' })

function Casilla({ id, icono, nombre, on, onClick }: { id: string; icono: string; nombre: string; on: boolean; onClick: () => void }): ReactNode {
  return (
    <button type="button" data-opcion={id} aria-pressed={on} onClick={onClick} className="pv-tarjeta" style={tarjeta(on)}>
      <span className="pv-icono" style={{ background: on ? 'rgba(243,216,143,.15)' : '#F7F1E4' }}>
        <Icono d={icono} color={on ? '#F3D88F' : '#8A6A2C'} />
      </span>
      <span style={{ font: "600 16px 'Geist'", color: on ? '#FFFDF8' : '#1C2230' }}>{nombre}</span>
      {on && <span className="absolute flex items-center justify-center" style={{ right: 10, top: 10, width: 22, height: 22, borderRadius: '50%', background: '#F3D88F', color: '#1C2230' }}><Tilde t={12} /></span>}
    </button>
  )
}

export function PreguntasPrimeraVez({ onTerminar }: { onTerminar: () => void }): ReactNode {
  // (V102a) La cortina del arranque se quita cuando las preguntas ya están pintadas debajo.
  useLayoutEffect(() => quitarCortina(), [])
  const inicial = useMemo(leerAvance, [])
  const delMovil = useMemo(() => paisDelAparato(), [])
  const [bienvenida, setBienvenida] = useState(inicial.bienvenida ?? true)
  const [paso, setPaso] = useState(inicial.paso ?? 0)
  const [frecuencia, setFrecuencia] = useState<Frecuencia | null>(inicial.frecuencia ?? null)
  const [compania, setCompania] = useState<Compania | null>(inicial.compania ?? null)
  const [edad, setEdad] = useState<FranjaEdad | null>(inicial.edad ?? null)
  const [pais, setPais] = useState<string | null>(inicial.pais !== undefined ? inicial.pais : delMovil)
  const [sueno, setSueno] = useState<Sueno | null>(inicial.sueno ?? null)
  const conSuenos = usePrimeraVezUi((u) => u.suenos)
  const pantallas = conSuenos ? PANTALLAS_CON_SUENO : PANTALLAS_SIN_SUENO
  const ultimo = pantallas.length - 1
  const actual = Math.min(paso, ultimo)
  const id = pantallas[actual]

  useEffect(() => {
    try {
      window.sessionStorage.setItem(CLAVE_AVANCE, JSON.stringify({ bienvenida, paso, frecuencia, compania, edad, pais, sueno } satisfies Avance))
    } catch {
      /* sin almacenamiento */
    }
  }, [bienvenida, paso, frecuencia, compania, edad, pais, sueno])

  // (V34) Mientras la persona contesta, se piden ya los números de «Lo que te puedes llevar» de cada destino.
  const curados = useDestinosCurados()
  useEffect(() => {
    precargarDestinos(destinosDelMapa(curados).filter((d) => d.listo).map((d) => d.clave))
  }, [curados])

  const terminar = () => {
    try {
      window.sessionStorage.removeItem(CLAVE_AVANCE)
    } catch {
      /* nada que quitar */
    }
    // (V99) El toque responde al momento; se guarda por detrás. Si no llega a guardarse, las preguntas volverán a salir otro día.
    void guardarPrimeraVez({ frecuencia, compania, franja_edad: edad, pais_vive: pais, sueno: conSuenos ? sueno : null }).catch(() => false)
    if (pais) void ponerMonedaDelPais(pais)
    onTerminar()
  }
  const siguiente = () => (actual >= ultimo ? terminar() : setPaso(actual + 1))
  const atras = () => (actual === 0 ? setBienvenida(true) : setPaso(actual - 1))

  const pie = (texto: string, onClick: () => void, dato: Record<string, boolean>) => (
    <div className="flex-none px-[22px] pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom,0px) + clamp(14px, 3.5dvh, 28px))' }}>
      <button type="button" {...dato} onClick={onClick} className="zona-toque flex w-full items-center justify-center" style={{ height: 56, borderRadius: 18, border: 'none', ...BOTON_ORO, font: "700 16px 'Geist'" }}>
        {texto}
      </button>
    </div>
  )

  if (bienvenida) {
    const ancho = Math.min(typeof window !== 'undefined' ? window.innerWidth + 20 : 410, 440)
    return createPortal(
      <div data-bienvenida-primera-vez role="dialog" aria-modal="true" aria-label="Bienvenido a JUTRIP" className="fixed inset-0 z-[90] flex flex-col overflow-hidden" style={{ background: 'radial-gradient(ellipse 90% 60% at 50% 35%,#FBF4E4 0%,#F5EFE4 70%)', color: '#1C2230', fontFamily: "'Geist',sans-serif" }}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-end overflow-hidden" style={{ paddingTop: 'env(safe-area-inset-top,0px)' }}>
          <MapaDeBienvenida ancho={ancho} />
        </div>
        <div className="flex flex-none flex-col items-center px-7 text-center" style={{ gap: 'clamp(9px, 1.8dvh, 16px)', paddingTop: 'clamp(16px, 7dvh, 60px)', paddingBottom: 'clamp(8px, 4dvh, 44px)' }}>
          <LogoJutripSvg tam={46} />
          <h1 style={{ margin: 0, font: `400 clamp(32px, 5dvh, 40px)/1.05 ${SERIE}`, textWrap: 'balance' }}>Bienvenido a JUTRIP</h1>
          <span style={{ font: "600 11px 'Geist Mono',monospace", letterSpacing: '.2em', textTransform: 'uppercase', color: '#8E6820' }}>{marca.lema}</span>
          <p style={{ margin: 0, maxWidth: 300, font: "400 16px/1.45 'Geist'", color: '#5F6470' }}>{conSuenos ? 'Cuatro' : 'Tres'} preguntas rápidas para conocerte y empezamos</p>
          <span aria-hidden="true" className="flex" style={{ gap: 9 }}>
            {pantallas.map((p, i) => (
              <span key={p} style={{ width: 8, height: 8, borderRadius: '50%', border: '1.5px solid #C9A04A', background: i === 0 ? '#C9A04A' : 'transparent' }} />
            ))}
          </span>
        </div>
        {pie('Empezar', () => setBienvenida(false), { 'data-empezar': true })}
      </div>,
      document.body,
    )
  }

  const subtitulo = (texto: string, dato: Record<string, boolean>) => (
    <span {...dato} style={{ marginTop: -6, font: "400 14.5px/1.35 'Geist'", color: 'rgba(28,34,48,.6)' }}>{texto}</span>
  )

  return createPortal(
    <div data-preguntas-primera-vez data-pregunta={actual + 1} role="dialog" aria-modal="true" aria-label="Preguntas rápidas" className="fixed inset-0 z-[90] flex flex-col overflow-hidden" style={{ background: '#F5EFE4', color: '#1C2230', fontFamily: "'Geist',sans-serif" }}>
      <style>{CSS}</style>
      <FranjaDeRuta paso={actual} total={pantallas.length} cinta={id !== 'pais'} />
      <button type="button" data-atras aria-label="Atrás" onClick={atras} className="zona-toque absolute z-10 flex items-center justify-center" style={{ top: 'calc(env(safe-area-inset-top,0px) + 12px)', left: 16, width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(28,34,48,.1)', background: 'rgba(255,253,248,.85)', boxShadow: '0 6px 14px -10px rgba(28,34,48,.5)' }}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1C2230" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>
      <div data-cuerpo-pregunta className="flex min-h-0 flex-1 flex-col px-[22px]" style={{ gap: 'clamp(10px, 2dvh, 20px)', paddingTop: 4 }}>
        <h1 className="pv-titulo">{TITULOS[id]}</h1>

        {id === 'frecuencia' && (
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            {FRECUENCIAS.map((o) => {
              const on = frecuencia === o.id
              return (
                <button key={o.id} type="button" data-opcion={o.id} aria-pressed={on} onClick={() => setFrecuencia(on ? null : o.id)} className="flex min-h-0 items-center gap-3.5 text-left" style={{ flex: '0 1 86px', padding: '0 18px', borderRadius: 24, ...tarjeta(on) }}>
                  <span className="pv-icono" style={{ background: on ? 'rgba(243,216,143,.15)' : '#F7F1E4' }}>
                    <Icono d={IC[o.i]} color={on ? '#F3D88F' : '#8A6A2C'} />
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span style={{ font: "600 17px 'Geist'", color: on ? '#FFFDF8' : '#1C2230' }}>{o.n}</span>
                    <span style={{ font: "400 13px 'Geist'", color: on ? 'rgba(255,253,248,.7)' : '#5F6470' }}>{o.s}</span>
                  </span>
                  {on && <span className="flex flex-none items-center justify-center" style={{ width: 26, height: 26, borderRadius: '50%', background: '#F3D88F', color: '#1C2230' }}><Tilde /></span>}
                </button>
              )
            })}
          </div>
        )}

        {id === 'compania' && (
          <div className="pv-rejilla">
            {COMPANIAS.map((o) => (
              <Casilla key={o.id} id={o.id} icono={ICONOS_COMPANIA[o.id]} nombre={o.n} on={compania === o.id} onClick={() => setCompania(compania === o.id ? null : o.id)} />
            ))}
          </div>
        )}

        {id === 'sueno' && (
          <>
            {subtitulo('Un país o una ciudad que te encantaría visitar.', { 'data-sueno-subtitulo': true })}
            <div className="min-h-0 flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
              <BuscadorSueno valor={sueno} onElegir={setSueno} />
            </div>
          </>
        )}

        {id === 'edad' && (
          <>
            {subtitulo('Solo para conocer mejor a quien viaja con Jutrip.', { 'data-edad-subtitulo': true })}
            <div data-franjas className="pv-rejilla">
              {franjasDeEdad.map((o, i) => (
                <Casilla key={o.id} id={o.id} icono={IC[ICONO_FRANJA[i]]} nombre={o.n} on={edad === o.id} onClick={() => setEdad(edad === o.id ? null : o.id)} />
              ))}
            </div>
          </>
        )}

        {id === 'pais' && (
          <>
            <ListaDePaises valor={pais} onElegir={setPais} delMovil={delMovil} />
            <span data-pais-nota className="flex-none" style={{ textAlign: 'center', font: "400 12.5px/1.35 'Geist'", color: 'rgba(28,34,48,.5)' }}>Opcional. Nos ayuda a saber desde dónde viaja la gente; nunca lo enseñamos. Lo puedes cambiar en Ajustes</span>
          </>
        )}
      </div>
      {pie('Continuar', siguiente, { 'data-continuar': true })}
    </div>,
    document.body,
  )
}
