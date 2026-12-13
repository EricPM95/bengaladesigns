import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ponerTituloYa, type FilaDeViajero, type Ganados, type ItemGanado } from './api'
import { ChapaDeFila, DibujoDeItem } from './dibujo'
import { cuandoDe, cuentaDeFila, etiquetaDe, fechaCorta, GRUPO, MAYUS, NOMBRE_DE_GRUPO, textoSiguiente } from './formato'
import { HojaGrande, PieDeFicha, useVitrinaDe } from './FichaGrande'
import { Chapa } from '../../dibujos'
import { FlagIcon } from '../../../ui/FlagIcon'
import { textoDeKm } from '../../../../../shared/logros/kilometros.js'
import './todos.css'

/**
 * LA FICHA DE UN LOGRO DE VIAJERO (V99, Design «Ficha de logro de viajero»: A conseguido, B por conseguir de una vez, C por conseguir con niveles). La pieza muy grande; el nivel y su barra; el camino de niveles;
 * «Tu historia» (una fila por cada cosa que cuenta); y, por conseguir, «Lo que hace falta», «Consejo» (solo los aprobados) y «Lo que ganas», sin botón: se cierra con la cruz. Todo sale de los datos (la fila que manda el
 * servidor desde `viajero.json` y `exp.json`); no pide nada más. `clave` es la de lo ganado, o `pendiente:<id del logro>`. Colecciones y medallas de ciudad: `FichaGrande`; maravillas, emblemas y exclusivos: `FichaAzul`.
 */
const SERIF = "'Instrument Serif',serif"
const MONO = "'Geist Mono',monospace"
const FONDO = '#FBF3E2'
const TINTA = '#1C2230'
const GRIS = '#5F6470'
const ORO_TEXTO = '#8E6820'
const COLOR_DE_OJO: Record<string, string> = { mundo: '#A2472F', tiempo: ORO_TEXTO }
const TARJETA = { alignSelf: 'stretch', borderRadius: 20, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.1)', textAlign: 'left' } as const

type Nivel = NonNullable<FilaDeViajero['niveles']>[number]

const numero = (n: number, unidad: [string, string]): string => (unidad[1] === 'km' ? textoDeKm(n) : String(n))
const conUnidad = (n: number, unidad: [string, string]): string => `${numero(n, unidad)} ${n === 1 ? unidad[0] : unidad[1]}`

const Rotulo = ({ children, color = GRIS }: { children: string; color?: string }): ReactNode => (
  <span style={{ alignSelf: 'stretch', textAlign: 'left', font: `600 10px ${MONO}`, letterSpacing: '.18em', textTransform: 'uppercase', color }}>{children}</span>
)
const Bloque = ({ children, datos }: { children: ReactNode; datos?: Record<string, string> }): ReactNode => (
  <div {...datos} style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
)

const Estrella = ({ tam, color }: { tam: number; color: string }): ReactNode => (
  <svg width={tam} height={tam} viewBox="0 0 24 24" fill={color} aria-hidden="true">
    <path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3L2.9 9.4l6.3-.9z" />
  </svg>
)

/** La tarjeta del nivel: la medalla en pequeño, el nombre, «3 / 5», la barra y lo que falta. */
function TarjetaDeNivel({ id, niveles, n, unidad }: { id: string; niveles: Nivel[]; n: number; unidad: [string, string] }): ReactNode {
  const actual = niveles.reduce((x, v, i) => (n >= v.n ? i : x), -1)
  const sig = niveles[actual + 1] ?? null
  const faltan = sig ? Math.max(0, sig.n - n) : 0
  const ancho = sig ? Math.min(100, (n / sig.n) * 100) : 100
  return (
    <div data-tarjeta-de-nivel style={{ ...TARJETA, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 40, height: 40, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', filter: actual < 0 ? 'grayscale(1)' : undefined, opacity: actual < 0 ? 0.55 : 1 }}>
          <Chapa logro={id} escalon={niveles[Math.max(0, actual)].n} tam={40} />
        </span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
          <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', textTransform: 'uppercase', color: GRIS }}>Nivel</span>
          <span data-nombre-del-nivel style={{ font: `400 22px/1.05 ${SERIF}` }}>{actual < 0 ? 'Sin empezar' : niveles[actual].nombre}</span>
        </span>
        <span data-cuenta-del-nivel style={{ flex: 'none', font: "700 15px 'Geist'" }}>
          {numero(n, unidad)}
          {sig && <span style={{ fontWeight: 500, color: GRIS }}> / {numero(sig.n, unidad)}</span>}
        </span>
      </div>
      <span aria-hidden="true" style={{ height: 8, borderRadius: 8, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
        <span style={{ display: 'block', width: `${ancho}%`, height: '100%', borderRadius: 8, background: 'linear-gradient(90deg,#D2B67A,#B58A2E)' }} />
      </span>
      <span data-lo-que-falta style={{ font: "500 13px 'Geist'", color: GRIS }}>
        {!sig ? (
          'Has llegado al último nivel'
        ) : (
          <>
            {actual < 0 ? (faltan === 1 ? 'Te falta ' : 'Te faltan ') : faltan === 1 ? 'Falta ' : 'Faltan '}
            <b style={{ color: TINTA }}>{conUnidad(faltan, unidad)}</b> para {sig.nombre}
          </>
        )}
      </span>
    </div>
  )
}

/** El camino de niveles: medallas pequeñas unidas por una línea; al tocar una, su nombre y lo que pide. Empieza centrado en el nivel actual. */
function CaminoDeNiveles({ id, niveles, n, unidad }: { id: string; niveles: Nivel[]; n: number; unidad: [string, string] }): ReactNode {
  const actual = niveles.reduce((x, v, i) => (n >= v.n ? i : x), -1)
  const [tocado, setTocado] = useState<number | null>(null)
  const fila = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = fila.current
    const e = f?.querySelector<HTMLElement>(`[data-nivel-i="${Math.max(0, actual)}"]`)
    if (!f || !e) return
    const a = e.getBoundingClientRect()
    const b = f.getBoundingClientRect()
    f.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2)
  }, [actual])
  const hecho = Math.max(actual, 0) / Math.max(1, niveles.length - 1)
  const elegido = tocado == null ? null : niveles[tocado]
  return (
    <div data-camino-de-niveles style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, minWidth: 0 }}>
      <div ref={fila} className="fl-fila" style={{ alignSelf: 'stretch', overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', padding: '2px 0' }}>
        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', gap: 12, minWidth: 'max-content', width: '100%', padding: '0 4px', boxSizing: 'border-box' }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: 19, right: 19, top: 20, height: 1.5, background: `linear-gradient(90deg,#B58A2E ${hecho * 100}%,rgba(28,34,48,.16) ${hecho * 100}%)` }} />
          {niveles.map((v, i) => {
            const conseguido = i <= actual
            const siguiente = i === actual + 1
            return (
              <button key={v.n} type="button" data-nivel-i={i} data-nivel={v.n} data-estado-de-nivel={i === actual ? 'actual' : conseguido ? 'conseguido' : siguiente ? 'siguiente' : 'lejos'} aria-label={`${v.nombre}, ${conUnidad(v.n, unidad)}`} aria-pressed={tocado === i} onClick={() => setTocado(tocado === i ? null : i)} className="zona-toque" style={{ position: 'relative', flex: 'none', width: 30, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 30, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ width: i === actual ? 36 : 28, height: i === actual ? 36 : 28, borderRadius: '50%', background: FONDO, border: `2px solid ${siguiente ? '#C9A04A' : 'transparent'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ display: 'flex', filter: conseguido ? undefined : 'grayscale(1)', opacity: conseguido ? 1 : siguiente ? 0.8 : 0.45 }}>
                      <Chapa logro={id} escalon={v.n} tam={i === actual ? 32 : 24} />
                    </span>
                  </span>
                </span>
                <span style={{ font: `${i === actual || tocado === i ? 700 : 500} 11px 'Geist'`, color: conseguido ? TINTA : siguiente ? ORO_TEXTO : GRIS, borderBottom: `2px solid ${tocado === i ? '#B58A2E' : 'transparent'}`, whiteSpace: 'nowrap' }}>{numero(v.n, unidad)}</span>
              </button>
            )
          })}
        </div>
      </div>
      {elegido && (
        <span data-nombre-de-nivel-tocado style={{ borderRadius: 999, background: TINTA, color: '#F3D88F', padding: '7px 14px', font: "600 13px 'Geist'" }}>
          {elegido.nombre} · {conUnidad(elegido.n, unidad)}
        </span>
      )}
    </div>
  )
}

/** «Tu historia»: una fila por cada cosa que cuenta, con su bandera, su línea y su fecha. */
function TuHistoria({ filas }: { filas: { titulo: string; linea: string; codigo_pais: string | null }[] }): ReactNode {
  return (
    <Bloque datos={{ 'data-conseguido-de-ficha': '' }}>
      <Rotulo color="#2F6B43">Tu historia</Rotulo>
      {filas.map((h, i) => (
        <span key={`${h.titulo}-${i}`} data-fila-de-historia style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 18, background: '#FFFDF8', border: '1px solid rgba(43,127,69,.3)', textAlign: 'left' }}>
          {h.codigo_pais && (
            <span style={{ flex: 'none', width: 36, height: 26, borderRadius: 5, overflow: 'hidden', fontSize: 27, lineHeight: '26px', display: 'flex' }}>
              <FlagIcon countryCode={h.codigo_pais} />
            </span>
          )}
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ font: `400 19px/1.1 ${SERIF}` }}>{h.titulo}</span>
            {h.linea && <span style={{ font: "500 12px 'Geist'", color: GRIS }}>{h.linea}</span>}
          </span>
        </span>
      ))}
    </Bloque>
  )
}

function LoQueHaceFalta({ cosas }: { cosas: { texto: string; hecho: boolean }[] }): ReactNode {
  return (
    <Bloque datos={{ 'data-lo-que-hace-falta': '' }}>
      <Rotulo>Lo que hace falta</Rotulo>
      <div style={{ ...TARJETA, padding: '4px 16px' }}>
        {cosas.map((c, i) => (
          <span key={c.texto} data-cosa={c.hecho ? 'hecha' : 'falta'} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: i === cosas.length - 1 ? 'none' : '1px solid rgba(28,34,48,.08)' }}>
            <span aria-hidden="true" style={{ flex: 'none', width: 26, height: 26, borderRadius: '50%', boxSizing: 'border-box', background: c.hecho ? '#2B7F45' : 'transparent', border: c.hecho ? 'none' : '1.5px dashed rgba(28,34,48,.35)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {c.hecho && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              )}
            </span>
            <span style={{ flex: 1, minWidth: 0, font: `400 19px/1.15 ${SERIF}` }}>{c.texto}</span>
            <span style={{ flex: 'none', font: "600 12px 'Geist'", color: c.hecho ? '#2F6B43' : GRIS }}>{c.hecho ? 'Ya lo tienes' : 'Te falta'}</span>
          </span>
        ))}
      </div>
    </Bloque>
  )
}

const Consejo = ({ texto }: { texto: string }): ReactNode => (
  <div data-consejo style={{ alignSelf: 'stretch', display: 'flex', alignItems: 'flex-start', gap: 12, padding: '14px 16px', borderRadius: 20, background: '#F4ECDC', border: '1px solid rgba(181,138,46,.3)', textAlign: 'left' }}>
    <span aria-hidden="true" style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', background: '#FFFDF8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={ORO_TEXTO} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
      </svg>
    </span>
    <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={{ font: `600 10px ${MONO}`, letterSpacing: '.14em', textTransform: 'uppercase', color: '#6F4E37' }}>Consejo</span>
      <span style={{ font: "500 14px/1.4 'Geist'" }}>{texto}</span>
    </span>
  </div>
)

function LoQueGanas({ exp, nivel }: { exp: number; nivel: string | null }): ReactNode {
  return (
    <Bloque datos={{ 'data-lo-que-ganas': '' }}>
      <Rotulo>Lo que ganas</Rotulo>
      <div style={{ position: 'relative', minHeight: 104, borderRadius: 22, overflow: 'hidden', background: 'radial-gradient(circle at 30% 30%,#FFF7E2,#F6E6BC 55%,#E9D29A)', border: '1px solid rgba(181,138,46,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '12px 16px' }}>
        <span aria-hidden="true" className="fl-shine" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '22%', background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)' }} />
        <span aria-hidden="true" style={{ position: 'relative', flex: 'none', width: 58, height: 58, borderRadius: '50%', background: 'linear-gradient(150deg,#F8E5A8,#C99A3E)', boxShadow: '0 0 22px rgba(201,154,62,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Estrella tam={30} color="#FFFDF8" />
          <span className="fl-tw" style={{ position: 'absolute', right: -6, top: -4, display: 'flex' }}><Estrella tam={13} color="#B58A2E" /></span>
          <span className="fl-tw" style={{ position: 'absolute', left: -8, bottom: 2, display: 'flex', animationDelay: '1.1s' }}><Estrella tam={10} color="#B58A2E" /></span>
        </span>
        <span style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, color: '#4A3510', textAlign: 'left', minWidth: 0 }}>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span data-exp-que-ganas style={{ font: `400 48px/1 ${SERIF}` }}>+{exp}</span>
            <span style={{ font: `700 13px ${MONO}` }}>EXP</span>
          </span>
          {nivel && <span data-nivel-que-ganas style={{ font: "600 13px 'Geist'" }}>Nivel «{nivel}»</span>}
        </span>
      </div>
    </Bloque>
  )
}

export function FichaHoja({ g, clave, cerrar }: { g: Ganados; clave: string; cerrar: () => void }): ReactNode {
  const pendienteId = clave.startsWith('pendiente:') ? clave.slice('pendiente:'.length) : null
  const item: ItemGanado | null = pendienteId ? null : (g.items.find((i) => i.clave === clave) ?? null)
  const filas = g.viajero.flatMap((x) => x.filas)
  const fila: FilaDeViajero | null = pendienteId ? (filas.find((f) => f.id === pendienteId) ?? null) : item?.tipo === 'viajero' ? (filas.find((f) => f.id === item.def) ?? null) : null
  const vitrina = useVitrinaDe(g, item)
  if (!item && !fila) return null

  const ganado = Boolean(item)
  const grupo = item?.grupo ?? fila?.grupo ?? ''
  const color = COLOR_DE_OJO[grupo] ?? GRUPO[grupo]?.color ?? ORO_TEXTO
  const eye = fila && grupo ? `${NOMBRE_DE_GRUPO[grupo] ?? ''} · ${fila.familia}` : item ? etiquetaDe(item) : ''
  const nombre = item?.nombre ?? fila?.nombre ?? ''
  const niveles = fila?.niveles?.length ? fila.niveles : null
  const unidad: [string, string] = fila?.unidad ?? [fila?.cuenta?.unidad_uno ?? '', fila?.cuenta?.unidad_varios ?? '']
  const n = fila?.cuenta?.n ?? 0
  const actual = niveles ? niveles.reduce((x, v, i) => (n >= v.n ? i : x), -1) : -1
  const siguiente = niveles ? (niveles[actual + 1] ?? null) : null
  // La EXP de arriba (lo ganado): la del nivel de esta pieza o la del logro de una vez.
  const expGanada = !ganado ? null : niveles ? (niveles.find((v) => v.n === Number(item?.escalon))?.exp ?? null) : (fila?.exp ?? null)
  const expPorGanar = ganado ? null : niveles ? (siguiente?.exp ?? null) : (fila?.exp ?? null)
  const esTitulo = Boolean(item && g.titulo?.clave === item.clave)
  const momento = item?.momento ?? null
  // «Tu historia»: cada cosa que cuenta. Un logro de una vez, dónde y cuándo se ganó.
  const historia = (fila?.historia ?? []).map((h) => ({ titulo: h.titulo, linea: [h.linea, fechaCorta(h.fecha)].filter(Boolean).join(' · '), codigo_pais: h.codigo_pais }))
  if (!historia.length && item) historia.push({ titulo: item.lugar || nombre, linea: fechaCorta(item.fecha), codigo_pais: fila?.codigo_pais ?? null })
  const cuenta = fila?.cuenta ? cuentaDeFila(fila) : (item?.linea ?? '')
  const comoSeGana = niveles ? (fila?.como ?? '') : (fila?.linea ?? fila?.como ?? '')

  return (
    <HojaGrande etiqueta={nombre} clave={clave} cerrar={cerrar} fondo={FONDO} cuerpo={{ gap: 22, padding: ganado ? '20px 18px 24px' : '12px 18px 32px' }} vitrina={item?.balda ? vitrina : null} pie={ganado ? <PieDeFicha momento={momento} titulo={item?.titulable ? { es: esTitulo, ocupado: false, alternar: () => void ponerTituloYa(esTitulo ? null : { clave: item.clave, nombre: item.nombre }) } : null} /> : null}>
      <span data-pieza-de-la-ficha style={{ position: 'relative', flex: 'none', width: 300, height: 290, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {ganado && <span aria-hidden="true" className="fl-glow" style={{ position: 'absolute', inset: -6, borderRadius: '50%', background: 'radial-gradient(circle,rgba(243,216,143,.7),rgba(243,216,143,0) 66%)' }} />}
        <span style={{ position: 'relative', display: 'flex', filter: ganado ? undefined : 'grayscale(1)', opacity: ganado ? 1 : 0.5 }}>{item ? <DibujoDeItem item={item} tam={270} vivo /> : fila ? <ChapaDeFila fila={{ ...fila, ganado: true }} tam={250} /> : null}</span>
      </span>
      <span style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, marginTop: -8 }}>
        <span style={{ font: `600 10.5px ${MONO}`, letterSpacing: '.16em', textTransform: 'uppercase', color }}>{eye}</span>
        <span style={{ font: `400 40px/1 ${SERIF}`, textWrap: 'balance' as never }}>{nombre}</span>
        {ganado ? (
          <>
            <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <span data-cuenta-de-ficha style={{ font: "600 14px 'Geist'" }}>{cuenta}</span>
              {expGanada != null && (
                <span data-exp-de-ficha style={{ height: 26, padding: '0 11px', borderRadius: 999, background: 'linear-gradient(135deg,#F3E2B0,#D2B67A)', color: '#4A3510', display: 'inline-flex', alignItems: 'center', gap: 5, font: "700 12px 'Geist'" }}>
                  <Estrella tam={11} color="#4A3510" />+{expGanada} EXP
                </span>
              )}
            </span>
            {item && <span data-cuando-de-ficha style={{ font: "500 12px 'Geist'", color: GRIS }}>{cuandoDe(item)}</span>}
          </>
        ) : (
          comoSeGana && <span data-como-se-gana style={{ font: "500 14px/1.4 'Geist'", color: GRIS }}>{MAYUS(comoSeGana)}</span>
        )}
      </span>
      {ganado ? (
        <>
          {niveles && fila && <TarjetaDeNivel id={fila.id} niveles={niveles} n={n} unidad={unidad} />}
          {niveles && fila && <CaminoDeNiveles id={fila.id} niveles={niveles} n={n} unidad={unidad} />}
          <TuHistoria filas={historia} />
        </>
      ) : (
        <div data-por-conseguir-de-ficha style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
          {niveles && fila && <TarjetaDeNivel id={fila.id} niveles={niveles} n={n} unidad={unidad} />}
          {niveles && fila && <CaminoDeNiveles id={fila.id} niveles={niveles} n={n} unidad={unidad} />}
          {fila?.hace_falta?.length ? <LoQueHaceFalta cosas={fila.hace_falta} /> : null}
          {/* Datos guardados en el móvil de antes de la V99 (sin niveles todavía): lo que falta, como antes. */}
          {!niveles && fila && textoSiguiente(fila) && <span style={{ font: "600 14px/1.3 'Geist'" }}>{MAYUS(textoSiguiente(fila) ?? '')}</span>}
          {historia.length > 0 && <TuHistoria filas={historia} />}
          {fila?.consejo && <Consejo texto={fila.consejo} />}
          {expPorGanar != null && <LoQueGanas exp={expPorGanar} nivel={siguiente?.nombre ?? null} />}
        </div>
      )}
    </HojaGrande>
  )
}
