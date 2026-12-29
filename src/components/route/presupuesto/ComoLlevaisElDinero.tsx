import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRouteStore } from '../../../store/useRouteStore'
import { inicialDe, nombreDe, useViajeCompartido, type Persona } from '../../../store/useViajeCompartido'
import { nombreVisible } from '../../../lib/nombrePersona'
import { esNino } from '../../../lib/quienVa'
import { LINEA_MODO, TEXTO_MODO, filasDeParejas, modoDelDinero, ponerPareja, type ModoDinero } from '../../../lib/modoDinero'
import { CaraDePersona } from '../../compartir/CarasDelViaje'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { TiradorDeHoja } from '../../ui/TiradorDeHoja'
import { FONDO_DE_HOJA } from '../../ui/fondoDeHoja'
import { BOTON_ORO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { Icono } from '../../ui/Icono'

/**
 * (V130i; Design «Todo junto · sin deudas», 7, 11 y 12 a 12E) «¿CÓMO LLEVÁIS EL DINERO?»: UNA sola hoja, que se abre sola la primera vez (hay que contestar) y desde la pastilla del Presupuesto
 * y la fila «El dinero» de Personas del viaje. «Por parejas» abre su hoja y, al tocar una cara, «¿Con quién va…?». Los niños no entran.
 */
const nombreDePersona = (p: Persona) => nombreVisible(nombreDe(p)) || inicialDe(p)
const comoSeLlama = (p: Persona) => (p.esYo ? 'TÚ' : nombreDePersona(p))

/** Los adultos del viaje (quien mira, primero): los niños no pagan. */
export function useAdultos(): Persona[] {
  const gente = useViajeCompartido((s) => s.gente)
  return gente.filter((p) => !esNino(p as { edad?: number | null })).sort((a, b) => Number(b.esYo === true) - Number(a.esYo === true))
}

/** «Por parejas · TÚ y ALI, PEPE y MARTA» (V130h: a quien mira no se le nombra). */
export function resumenDelModo(modo: ModoDinero, grupos: readonly (readonly string[])[] | undefined, adultos: readonly Persona[]): string {
  if (modo !== 'parejas') return TEXTO_MODO[modo]
  const parejas = filasDeParejas(grupos, adultos.map((p) => p.id))
    .filter((f) => f.length > 1)
    // Quien mira va delante, él y su pareja.
    .map((f) => adultos.filter((p) => f.includes(p.id)))
    .sort((a, b) => Number(b.some((p) => p.esYo)) - Number(a.some((p) => p.esYo)))
    .map((f) => f.map(comoSeLlama).join(' y '))
  return parejas.length > 0 ? `${TEXTO_MODO[modo]} · ${parejas.join(', ')}` : TEXTO_MODO[modo]
}

/** Las caras montadas (como mucho 3 y «+N»). */
export function CarasMontadas({ personas, tam = 34, borde = '#fff', max = 3 }: { personas: readonly Persona[]; tam?: number; borde?: string; max?: number }) {
  const vistas = personas.slice(0, max)
  return (
    <span aria-hidden="true" data-caras-montadas={personas.length} className="flex flex-none items-center">
      {vistas.map((p, i) => (
        <span key={p.id} className="flex" style={{ marginLeft: i ? -Math.round(tam * 0.3) : 0 }}>
          <CaraDePersona persona={p} tam={tam} borde={borde} />
        </span>
      ))}
      {personas.length > vistas.length && (
        <span className="flex flex-none items-center justify-center rounded-full font-semibold" style={{ width: tam, height: tam, marginLeft: -Math.round(tam * 0.3), background: '#EDE8DE', color: '#1C2230', boxShadow: `0 0 0 2px ${borde}`, fontSize: Math.round(tam * 0.34) }}>
          +{personas.length - vistas.length}
        </span>
      )}
    </span>
  )
}

/** La hoja de abajo de estas tres. `onCerrar` ausente = hay que contestar (sin rayita, sin cruz y sin cerrarse al tocar fuera). */
function Hoja({ titulo, etiqueta, cara, onCerrar, capa = 120, datos, pie, children }: { titulo: string; etiqueta: string; cara?: ReactNode; onCerrar?: () => void; capa?: number; datos: string; pie?: ReactNode; children: ReactNode }) {
  useEffect(() => {
    if (!onCerrar) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCerrar])
  return createPortal(
    <div className="fixed inset-0 flex items-end justify-center md:items-center" style={{ zIndex: capa }} role="dialog" aria-modal="true" aria-label={etiqueta} data-hoja-dinero={datos} data-obligada={onCerrar ? undefined : '1'}>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={onCerrar} />
      <div className="hoja-marmol trazo-notice-panel relative flex max-h-[92dvh] w-full flex-col rounded-t-[32px] bg-bg-card shadow-[0_-8px_40px_-12px_rgba(28,34,48,.35)] md:w-[440px] md:rounded-[28px]">
        {onCerrar ? <TiradorDeHoja /> : <span className="h-3 flex-none" />}
        {onCerrar && <CruzDeHoja onCerrar={onCerrar} estilo={{ right: 12, top: 12 }} />}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3 pt-2">
          <div className="flex items-center gap-2.5" style={{ paddingRight: onCerrar ? 44 : 0 }}>
            {cara}
            <h2 data-titulo-de-hoja="1" className="titulo-de-hoja min-w-0 text-[25px] leading-[1.08] text-text">
              {titulo}
            </h2>
          </div>
          <div className="mt-3.5 flex flex-col gap-2.5">{children}</div>
        </div>
        {pie ? <div className="flex-none px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-1">{pie}</div> : <span className="flex-none pb-[max(1.25rem,env(safe-area-inset-bottom))]" />}
      </div>
    </div>,
    document.body,
  )
}

function Pregunta({ adultos, actual, onElegir, onCerrar }: { adultos: Persona[]; actual: ModoDinero | null; onElegir: (m: ModoDinero) => void; onCerrar?: () => void }) {
  // Con dos adultos no hay parejas que hacer.
  const modos: ModoDinero[] = adultos.length > 2 ? ['junto', 'suyo', 'parejas'] : ['junto', 'suyo']
  return (
    <Hoja titulo="¿Cómo lleváis el dinero en este viaje?" etiqueta="¿Cómo lleváis el dinero en este viaje?" onCerrar={onCerrar} datos="modo">
      {modos.map((m) => (
        <button key={m} type="button" data-modo-dinero={m} data-elegido={actual === m ? '1' : '0'} onClick={() => onElegir(m)} className="flex w-full items-center gap-3 rounded-[20px] bg-[#FFFDF8] px-3.5 py-3.5 text-left text-text" style={{ ...ESTILO_TARJETA, ...(actual === m ? { border: '1.5px solid #B58A2E' } : null) }}>
          <span className="flex w-[78px] flex-none items-center">
            {m === 'suyo' && adultos.length === 2 ? (
              <span aria-hidden="true" className="flex items-center gap-1">
                <CaraDePersona persona={adultos[0]} tam={30} />
                <span className="text-[13px] font-semibold" style={{ color: '#B58A2E' }}>⇄</span>
                <CaraDePersona persona={adultos[1]} tam={30} />
              </span>
            ) : (
              <CarasMontadas personas={adultos} tam={adultos.length > 2 ? 26 : 34} />
            )}
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span style={{ font: "400 20px/1.1 'Instrument Serif',serif" }}>{TEXTO_MODO[m]}</span>
            <span className="text-[12px] leading-[1.3] text-text/55">{LINEA_MODO[m]}</span>
          </span>
          <span aria-hidden="true" className="flex-none text-[18px] text-text/40">›</span>
        </button>
      ))}
    </Hoja>
  )
}

function Casilla({ persona, onClick }: { persona: Persona; onClick: () => void }) {
  return (
    <button type="button" data-pareja-persona={persona.id} onClick={onClick} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2 rounded-[16px] bg-[#FFFDF8] px-2.5 text-left text-text" style={{ border: '1.5px solid rgba(181,138,46,.55)' }}>
      <CaraDePersona persona={persona} tam={30} />
      <span className="min-w-0 truncate text-[13px] font-semibold">{comoSeLlama(persona)}</span>
    </button>
  )
}

function PorParejas({ adultos, inicial, onGuardar, onCerrar }: { adultos: Persona[]; inicial: string[][]; onGuardar: (filas: string[][]) => void; onCerrar: () => void }) {
  const [filas, setFilas] = useState(inicial)
  const [eligiendo, setEligiendo] = useState<string | null>(null)
  const persona = (id: string) => adultos.find((p) => p.id === id)
  const parejaDe = (id: string) => (filas.find((f) => f.includes(id)) ?? []).filter((x) => x !== id)
  const solos = filas.filter((f) => f.length === 1).flatMap((f) => persona(f[0]) ?? [])
  const quien = eligiendo ? persona(eligiendo) : null
  const elegida = eligiendo ? (parejaDe(eligiendo)[0] ?? null) : null
  return (
    <>
      <Hoja
        titulo="Por parejas"
        etiqueta="Por parejas"
        datos="parejas"
        onCerrar={onCerrar}
        pie={
          <button type="button" onClick={() => onGuardar(filas)} data-guardar-parejas className="h-[54px] w-full rounded-full text-[15px] font-semibold" style={BOTON_ORO}>
            Guardar
          </button>
        }
      >
        <span className="text-[12.5px] text-text/55">Toca una cara para cambiar la pareja.</span>
        {filas.map((f, i) => (
          <div key={f.join(' ')} data-fila-pareja={f.join(' ')} className="flex items-center gap-2">
            <span className="w-3 flex-none text-[11px] font-semibold" style={{ color: '#8A6420' }}>{i + 1}</span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {f.map((id, n) => {
                const p = persona(id)
                return p ? (
                  <span key={id} className="flex min-w-[42%] flex-1 items-center gap-2">
                    {n > 0 && <span aria-hidden="true" className="flex-none font-semibold" style={{ color: '#B58A2E' }}>+</span>}
                    <Casilla persona={p} onClick={() => setEligiendo(id)} />
                  </span>
                ) : null
              })}
              {f.length === 1 && (
                <span className="flex min-w-[42%] flex-1 items-center gap-2">
                  <span aria-hidden="true" className="flex-none font-semibold text-text/30">+</span>
                  <span data-sin-pareja className="flex min-h-[52px] min-w-0 flex-1 items-center justify-center rounded-[16px] text-[13px] text-text/45" style={{ border: '1.5px dashed rgba(28,34,48,.2)' }}>
                    Sin pareja
                  </span>
                </span>
              )}
            </div>
          </div>
        ))}
        {solos.map((p) => (
          <span key={p.id} data-va-solo className="text-[12.5px] text-text/55">
            {p.esYo ? 'Vas sin pareja: pagas solo lo tuyo.' : `${nombreDePersona(p)} va sin pareja: paga solo lo suyo.`}
          </span>
        ))}
      </Hoja>
      {quien && (
        <Hoja
          titulo={quien.esYo ? '¿Con quién vas?' : `¿Con quién va ${nombreDePersona(quien)}?`}
          etiqueta="¿Con quién va?"
          cara={<CaraDePersona persona={quien} tam={34} />}
          datos="con-quien"
          capa={130}
          onCerrar={() => setEligiendo(null)}
          pie={
            <button type="button" onClick={() => setEligiendo(null)} data-con-quien-listo className="h-[54px] w-full rounded-full text-[15px] font-semibold" style={BOTON_ORO}>
              Listo
            </button>
          }
        >
          {[null, ...adultos.filter((p) => p.id !== quien.id)].map((p) => {
            const marcada = (p?.id ?? null) === elegida
            const suya = p ? parejaDe(p.id).flatMap((id) => persona(id) ?? []) : []
            const conQuien = suya.length === 0 ? 'sin pareja' : suya.map((x) => (x.esYo ? 'contigo' : `con ${nombreDePersona(x)}`)).join(' y ')
            return (
              <button key={p?.id ?? 'nadie'} type="button" data-con-quien={p?.id ?? ''} aria-pressed={marcada} onClick={() => setFilas(ponerPareja(filas, quien.id, p?.id ?? null))} className="flex min-h-[54px] w-full flex-none items-center gap-2.5 rounded-[16px] bg-[#FFFDF8] px-3 py-2 text-left text-text" style={{ border: marcada ? '1.5px solid #B58A2E' : '1px solid rgba(28,34,48,.12)' }}>
                {p ? <CaraDePersona persona={p} tam={32} /> : <span aria-hidden="true" className="h-8 w-8 flex-none rounded-full" style={{ border: '1.5px dashed rgba(28,34,48,.25)' }} />}
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[14px] font-semibold">{p ? comoSeLlama(p) : 'Sin pareja'}</span>
                  {p && <span className="text-[11.5px] text-text/55">{conQuien}</span>}
                </span>
                <span aria-hidden="true" className="flex h-[18px] w-[18px] flex-none items-center justify-center rounded-full text-[11px] text-[#FFFDF8]" style={marcada ? { background: 'linear-gradient(145deg,#E9C77A,#B58A2E)' } : { border: '1.5px solid rgba(28,34,48,.25)' }}>
                  {marcada ? '✓' : ''}
                </span>
              </button>
            )
          })}
          <span className="text-[12.5px] text-text/55">Si eliges a alguien con pareja, su pareja se queda sin pareja.</span>
        </Hoja>
      )}
    </>
  )
}

/** (V130k §1) La línea gris del bloque de «Personas del viaje». */
const LINEA_DEL_BLOQUE: Record<ModoDinero, string> = { junto: 'Todo lo pagáis entre todos.', suyo: 'Te decimos quién debe a quién.', parejas: 'Cada pareja paga lo suyo.' }

/**
 * (V130k §1; Design «15F · El dinero · Opción C») «El dinero» en «Personas del viaje»: un bloque con una tarjeta de caras por modo. Se toca y se cambia ahí mismo; «Por parejas» abre su hoja.
 * Es el MISMO dato que la pastilla del Presupuesto (`route.modoDinero`). Con menos de dos adultos no sale.
 */
export function BloqueElDinero({ bloqueado = false }: { bloqueado?: boolean }) {
  const route = useRouteStore((s) => s.route)
  const adultos = useAdultos()
  const [parejas, setParejas] = useState(false)
  if (!route || adultos.length < 2) return null
  const actual = modoDelDinero(route)
  const modos: ModoDinero[] = adultos.length > 2 ? ['junto', 'suyo', 'parejas'] : ['junto', 'suyo']
  const ids = adultos.map((p) => p.id)
  const caras = (m: ModoDinero) =>
    m === 'suyo' && adultos.length === 2 ? (
      <span aria-hidden="true" className="flex items-center gap-2">
        {adultos.map((p) => (
          <CaraDePersona key={p.id} persona={p} tam={32} />
        ))}
      </span>
    ) : (
      <CarasMontadas personas={adultos} tam={modos.length > 2 ? 28 : 32} />
    )
  return (
    <div data-fila-dinero={actual} style={{ marginTop: 6, padding: 12, borderRadius: 20, background: '#F3E9D6', color: '#1C2230' }}>
      <span className="flex items-center gap-2">
        <span style={{ color: '#8E6820' }} className="flex">
          <Icono nombre="presupuesto" size={17} />
        </span>
        <span style={{ font: "400 20px/1.1 'Instrument Serif',serif" }}>El dinero</span>
      </span>
      <div role="radiogroup" aria-label="El dinero" className="mt-2.5 grid gap-2" style={{ gridTemplateColumns: `repeat(${modos.length}, minmax(0,1fr))` }}>
        {modos.map((m) => {
          const marcada = m === actual
          return (
            <button key={m} type="button" role="radio" aria-checked={marcada} disabled={bloqueado} data-tarjeta-dinero={m} onClick={() => (m === 'parejas' ? setParejas(true) : useRouteStore.getState().setModoDinero(m))} className="relative flex min-w-0 flex-col items-center gap-2 rounded-[16px] px-1.5 pb-2.5 pt-3 text-text" style={{ background: marcada ? '#FFFDF8' : 'rgba(255,253,248,.55)', border: marcada ? '1.5px solid #B58A2E' : '1px solid rgba(181,138,46,.25)', boxShadow: marcada ? '0 4px 12px -8px rgba(120,90,30,.5)' : undefined, cursor: bloqueado ? 'default' : 'pointer' }}>
              {marcada && (
                <span aria-hidden="true" className="absolute flex h-[17px] w-[17px] items-center justify-center rounded-full text-[10px] font-bold text-[#FFFDF8]" style={{ top: 5, right: 5, background: 'linear-gradient(145deg,#E9C77A,#B58A2E)' }}>
                  ✓
                </span>
              )}
              <span className="flex h-8 items-center">{caras(m)}</span>
              <span className="text-center text-[12.5px] font-bold leading-[1.2]" style={{ color: marcada ? '#1C2230' : 'rgba(28,34,48,.65)' }}>{TEXTO_MODO[m]}</span>
            </button>
          )
        })}
      </div>
      <p data-fila-dinero-modo className="mt-2 text-[12px] leading-[1.35] text-text/55">
        {LINEA_DEL_BLOQUE[actual]}
      </p>
      {parejas && <PorParejas adultos={adultos} inicial={filasDeParejas(route.pagoCompartido, ids)} onGuardar={(filas) => { useRouteStore.getState().setModoDinero('parejas', filas.filter((f) => f.length > 1)); setParejas(false) }} onCerrar={() => setParejas(false)} />}
    </div>
  )
}

/** La hoja entera. `obligada`: la primera vez, hay que contestar. */
export function ComoLlevaisElDinero({ obligada = false, onCerrar }: { obligada?: boolean; onCerrar: () => void }) {
  const route = useRouteStore((s) => s.route)
  const adultos = useAdultos()
  const [parejas, setParejas] = useState(false)
  if (!route || adultos.length < 2) return null
  const ids = adultos.map((p) => p.id)
  const poner = (modo: ModoDinero, grupos?: string[][]) => {
    useRouteStore.getState().setModoDinero(modo, grupos)
    onCerrar()
  }
  if (parejas)
    return <PorParejas adultos={adultos} inicial={filasDeParejas(route.pagoCompartido, ids)} onGuardar={(filas) => poner('parejas', filas.filter((f) => f.length > 1))} onCerrar={() => setParejas(false)} />
  return <Pregunta adultos={adultos} actual={obligada ? null : modoDelDinero(route)} onElegir={(m) => (m === 'parejas' ? setParejas(true) : poner(m))} onCerrar={obligada ? undefined : onCerrar} />
}
