import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Sello, type GradoDeSello } from '../dibujos'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_GRANATE, BOTON_ORO } from '../../ui/botonesOro'
import './momentos.css'

/**
 * (V84; Design «Cierre del día», R1, R1b, R2 y R3) LA PIEZA DEL RESUMEN, UNA SOLA para el del DÍA (`ResumenDia`) y el del VIAJE (`ResumenViaje`): cambia lo que cuenta cada uno, no cómo se ve.
 * (V93c §1) Sale a PANTALLA COMPLETA (marfil) y se cierra SOLO con la cruz de arriba a la derecha (fija, con el título); de arriba abajo:
 *   · «TU DÍA EN ROMA» (o «TU VIAJE A ROMA · 6 DÍAS») y el título;
 *   · la tarjeta oscura de la medalla del destino («TU MEDALLA», con su luz y sus estrellas), en gris si aún no hay ninguna;
 *   · la tira de las fotos (hasta 4 y «+N»; si no hay, no sale);
 *   · una tarjeta por cada cosa ganada (solo las que tienen algo), con su número en el círculo y sus dibujos (pedazos con su colección y «4 de 7»);
 *   · «Roma aún esconde 9 secretos.» y, FIJOS abajo, el botón dorado de compartir, (en el viaje) el botón granate del pasaporte y los enlaces.
 * No pide nada a Supabase: quien la monta le pasa ya lo que enseña.
 */
const SERIF = "'Instrument Serif',serif"
const LADO = 96

export interface Miniatura {
  clave: string
  /** El dibujo, dentro de un cuadrado de `LADO` × `LADO`. */
  dibujo: ReactNode
  /** Lo de debajo, pequeño («Italia», «Los imprescindibles · 4 de 7», el nombre del emblema). */
  pie?: string
  /** (V79) Lo que va en la esquina del dibujo (la bandera redonda de un país nuevo). */
  esquina?: ReactNode
  /** (V84, resumen del viaje) La barrita de avance de una colección. */
  barra?: { n: number; total: number; completa: boolean }
  /** Con ficha que abrir (resumen del viaje): se pinta como botón. Sin ella, una tarjeta para mirar (nunca un botón que no hace nada). */
  alTocar?: () => void
  datos?: Record<string, string>
}

export interface FilaDeResumen {
  /** El `data-fila-resumen` (`pedazo`, `emblema`, `pais`…). */
  clave: string
  n: number
  etiqueta: string
  items: Miniatura[]
}

export interface MedallaDelResumen {
  id: string
  /** `null` = aún no hay ninguna: sale en gris. */
  grado: GradoDeSello | null
  /** «Tu medalla de Roma sube a oro» / «Has conseguido el oro en este viaje». */
  texto: string
  /** Una segunda línea más pequeña («Te quedan 2 para la plata.»). */
  texto2?: string | null
  alTocar?: () => void
}

export interface BotonDeResumen {
  texto: string
  alTocar: () => void
  datos?: Record<string, string>
}

export interface DatosDelCuerpo {
  tipo: 'dia' | 'viaje'
  /** «TU DÍA EN ROMA» / «TU VIAJE A ROMA · 6 DÍAS». */
  ojo: string
  titulo: string
  etiquetaDelDialogo: string
  /** La primera es la del destino; las demás (otra medalla que se movió ese día) van como tarjetas pequeñas debajo. */
  medallas: MedallaDelResumen[]
  fotos: string[]
  /** Cuántas fotos hay en total si son más que las que se ven (resumen del viaje: «+43»). */
  fotosTotal?: number
  alTocarFotos?: () => void
  filas: FilaDeResumen[]
  /** Un día sin nada ganado (R3): «Hoy no has ganado nada nuevo, pero mañana…». */
  sinNada?: string | null
  /** Lo que el viaje añade entre las filas y la línea de secretos (las cifras del viaje, «Te quedan N sorpresas por reclamar»). */
  extra?: ReactNode
  /** Una línea en rosa (el aviso de «lo que te queda por reclamar»). */
  pendiente?: string | null
  secretos?: string | null
  compartir?: BotonDeResumen | null
  granate?: BotonDeResumen | null
  enlaces: BotonDeResumen[]
  alCerrar: () => void
  /** Lo que sube de 0 a su valor (0 a 1); 1 = ya puesto. */
  progreso: number
  datosRaiz: Record<string, string>
  /**
   * (V97d §1, Design «La vuelta en HOY», VL7c) El resumen de un viaje en el que NO se ha ganado nada: la misma pieza, con otra forma (foto del destino arriba, medalla esperando, cifras, sorpresas,
   * «Los logros se ganan estando allí…», frase final y los dos botones; sin huecos). Si se ha ganado algo, no se pasa y sale la de siempre (VL7a/VL7b).
   */
  vacio?: {
    /** La foto del destino (null mientras llega o si no hay: el degradado). */
    foto: string | null
    ciudad: string
    /** La medalla del destino (su `id`), en gris. */
    medalla: string
    /** El grado que ya tiene de otros viajes (null = ninguno: la medalla sale en gris, esperando). */
    grado?: GradoDeSello | null
    cifras: { n: string; l: string }[]
    /** «Te quedan 4 sorpresas por reclamar» + «Hasta el 13 de diciembre»; sin sorpresas, null. */
    sorpresas: { titulo: string; detalle: string | null; alTocar: () => void } | null
  } | null
}

/** El ancho de un elemento (para llenar el ancho de la tira). */
function useAncho(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null)
  const [ancho, setAncho] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    setAncho(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setAncho(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, ancho]
}

/** Cuántas miniaturas caben en una fila de `ancho` px: todas si caben; si no, las que caben menos una, que es el «+N» (se conserva para las pruebas). */
export function cuantasCaben(total: number, ancho: number, lado = 56, hueco = 8): { ver: number; mas: number } {
  const caben = Math.max(1, Math.floor((ancho + hueco) / (lado + hueco)))
  if (total <= caben) return { ver: total, mas: 0 }
  const ver = Math.max(1, caben - 1)
  return { ver, mas: total - ver }
}

/** Una fila de miniaturas que se desliza hacia un lado (todas se ven, sin «+N» que esconda nada). */
function FilaDeMiniaturas({ items }: { items: Miniatura[] }): ReactNode {
  return (
    <div data-miniaturas-fila style={{ display: 'flex', alignItems: 'flex-start', gap: 10, overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none', minHeight: LADO, paddingTop: 6, margin: '0 -12px 0 0', paddingRight: 12 }}>
      {items.map((m) => {
        const cuerpo = (
          <>
            <span style={{ position: 'relative', display: 'flex', width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' }}>
              {m.dibujo}
              {m.esquina}
            </span>
            {m.pie && <span style={{ font: "600 10.5px/1.2 'Geist'", textAlign: 'center', color: 'rgba(28,34,48,.72)', maxWidth: 108, textWrap: 'balance' as never }}>{m.pie}</span>}
            {m.barra && (
              <span aria-hidden="true" data-avance-de-coleccion style={{ width: '70%', height: 3, borderRadius: 3, background: 'rgba(28,34,48,.1)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: '100%', width: `${m.barra.total ? Math.round((m.barra.n / m.barra.total) * 100) : 0}%`, borderRadius: 3, background: m.barra.completa ? 'oklch(0.5 0.1 150)' : 'oklch(0.48 0.17 5)' }} />
              </span>
            )}
          </>
        )
        const caja: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: LADO, maxWidth: 112, flex: 'none' }
        return m.alTocar ? (
          <button key={m.clave} type="button" data-miniatura {...m.datos} onClick={m.alTocar} style={{ ...caja, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
            {cuerpo}
          </button>
        ) : (
          <span key={m.clave} data-miniatura {...m.datos} style={caja}>
            {cuerpo}
          </span>
        )
      })}
    </div>
  )
}

/** La tira de las fotos: cinco huecos iguales; si hay más de cinco, cuatro fotos y el «+N». */
function TiraDeFotos({ urls, total, alTocar }: { urls: string[]; total: number; alTocar?: () => void }): ReactNode {
  const [ref] = useAncho()
  const hay = Math.max(total, urls.length)
  const ver = hay <= 5 ? urls.length : Math.min(4, urls.length)
  const mas = hay - ver
  const hueco: CSSProperties = { flex: 1, minWidth: 0, aspectRatio: '1 / 1', borderRadius: 16, boxShadow: '0 8px 14px -8px rgba(28,34,48,.55)', border: '2px solid #FFFDF8', boxSizing: 'border-box' }
  const contenido = (
    <>
      {urls.slice(0, ver).map((u, i) => (
        <span key={i} style={{ ...hueco, background: `center/cover url(${u}) #E6DCC8` }} />
      ))}
      {mas > 0 && <span data-resumen-fotos-mas style={{ ...hueco, background: '#1C2230', color: '#F3D88F', boxShadow: '0 8px 14px -8px rgba(28,34,48,.55), inset 0 0 0 1.5px rgba(243,213,154,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 24px/1 ${SERIF}` }}>{`+${mas}`}</span>}
    </>
  )
  const estilo: CSSProperties = { flex: 'none', display: 'flex', alignItems: 'center', gap: 8, width: '100%' }
  return alTocar ? (
    <div ref={ref} style={{ flex: 'none', width: '100%' }}>
      <button type="button" data-resumen-fotos data-abrir-album-del-viaje aria-label="Abrir el álbum del viaje" onClick={alTocar} style={{ ...estilo, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
        {contenido}
      </button>
    </div>
  ) : (
    <div ref={ref} data-resumen-fotos style={estilo}>
      {contenido}
    </div>
  )
}

/** La tarjeta oscura de la medalla (Design R1): «TU MEDALLA», la medalla grande con su luz, y su frase en oro. */
function TarjetaDeMedalla({ m, grande }: { m: MedallaDelResumen; grande: boolean }): ReactNode {
  const gris = m.grado === null
  const tam = grande ? 150 : 72
  const cuerpo = (
    <>
      {grande && (
        <>
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -30, marginLeft: -170, width: 340, height: 340, borderRadius: '50%', background: 'conic-gradient(from 0deg,rgba(243,213,154,0),rgba(243,213,154,.22),rgba(243,213,154,0) 16%,rgba(243,213,154,.18) 34%,rgba(243,213,154,0) 50%,rgba(243,213,154,.22) 66%,rgba(243,213,154,0) 84%,rgba(243,213,154,.18))', WebkitMask: 'radial-gradient(circle,transparent 22%,#000 23%,transparent 70%)', mask: 'radial-gradient(circle,transparent 22%,#000 23%,transparent 70%)', animation: 'moRays 50s linear infinite' }} />
          {[[12, 18], [86, 14], [22, 62], [78, 58], [8, 40], [92, 38], [34, 10], [66, 8]].map(([x, y], i) => (
            <span key={i} aria-hidden="true" style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: i % 2 ? 3 : 2, height: i % 2 ? 3 : 2, borderRadius: '50%', background: '#FFF1C8', boxShadow: '0 0 6px 1px rgba(255,241,200,.8)', animation: `moTw 2.8s ease-in-out ${(i * 0.4).toFixed(1)}s infinite` }} />
          ))}
          <span style={{ position: 'relative', font: "600 10px 'Geist Mono',monospace", letterSpacing: '.22em', color: '#F3D59A' }}>TU MEDALLA</span>
        </>
      )}
      <span style={{ position: 'relative', display: 'block', width: tam, height: tam, margin: grande ? '-2px 0 -4px' : 0, flex: 'none' }}>
        {grande && !gris && <span aria-hidden="true" style={{ position: 'absolute', inset: -10, borderRadius: '50%', background: 'radial-gradient(circle,rgba(243,213,154,.55),rgba(243,213,154,0) 66%)', animation: 'moGlow 3.4s ease-in-out infinite' }} />}
        <span style={{ position: 'relative', display: 'block', filter: 'drop-shadow(0 12px 16px rgba(0,0,0,.55))' }}>
          <Sello id={m.id} grado={(m.grado ?? 'bronce') as GradoDeSello} tam={tam} apagado={gris} animado={false} etiqueta={false} />
        </span>
      </span>
      <span style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 3, alignItems: grande ? 'center' : 'flex-start', textAlign: grande ? 'center' : 'left', minWidth: 0 }}>
        <span data-resumen-frase-medalla style={{ font: `400 ${grande ? 27 : 20}px/1.1 ${SERIF}`, textWrap: 'balance' as never, ...(gris ? { color: 'rgba(243,213,154,.7)' } : { background: 'linear-gradient(180deg,#FFF6D8,#E8C27A 70%,#C99A44)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }) }}>{m.texto}</span>
        {m.texto2 && <span data-resumen-frase2-medalla style={{ font: "500 12.5px/1.35 'Geist'", color: 'rgba(243,213,154,.8)' }}>{m.texto2}</span>}
      </span>
    </>
  )
  const caja: CSSProperties = grande
    ? { flex: 'none', position: 'relative', overflow: 'hidden', borderRadius: 30, background: 'radial-gradient(120% 110% at 50% 0%,#3A3F66 0%,#232846 48%,#14182A 100%)', padding: '16px 16px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, boxShadow: '0 22px 32px -22px rgba(20,24,42,.9),inset 0 0 0 1.5px rgba(243,213,154,.4)', animation: 'moIn .7s .1s both', textAlign: 'center' }
    : { flex: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 22, background: 'linear-gradient(135deg,#232A3C,#1C2230)', boxShadow: '0 14px 22px -16px rgba(28,34,48,.8)', animation: 'moIn .7s .1s both' }
  return m.alTocar ? (
    <button type="button" data-resumen-medalla onClick={m.alTocar} style={{ ...caja, border: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', width: '100%' }}>
      {cuerpo}
    </button>
  ) : (
    <div data-resumen-medalla style={caja}>
      {cuerpo}
    </div>
  )
}

const ENLACE: CSSProperties = { flex: 'none', border: 'none', background: 'transparent', textAlign: 'center', font: "600 13px 'Geist'", color: '#8E6820', textDecoration: 'underline', cursor: 'pointer', minHeight: 44 }

const AVISO_DE_UBICACION = 'Los logros se ganan estando allí: activa la ubicación o haz una foto en cada sitio.'

/** (V97d §1) VL7c: el resumen del viaje en el que no se ha ganado nada. Sin huecos: lo de en medio se reparte; en una pantalla baja se desliza. */
function ResumenSinLogros(d: DatosDelCuerpo & { vacio: NonNullable<DatosDelCuerpo['vacio']> }): ReactNode {
  const v = d.vacio
  const ciudad = v.ciudad || 'tu destino'
  return (
    <div className="mo" role="dialog" aria-modal="true" aria-label={d.etiquetaDelDialogo} {...d.datosRaiz} data-resumen-sin-logros style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', background: '#F5EFE4', fontFamily: "'Geist',system-ui,sans-serif" }}>
      <div data-resumen-hoja style={{ position: 'absolute', inset: 0, margin: '0 auto', maxWidth: 520, background: '#F5EFE4', display: 'flex', flexDirection: 'column', overflowY: 'auto', scrollbarWidth: 'none' }}>
        <div data-foto-del-resumen={v.foto ? '1' : '0'} style={{ position: 'relative', flex: 'none', height: 230, background: v.foto ? `center/cover url(${v.foto})` : 'linear-gradient(160deg,#D8C09A,#7A5A3A)' }}>
          <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(0,0,0,.28),rgba(0,0,0,0) 38%,rgba(0,0,0,.55))' }} />
          <CruzDeHoja onCerrar={d.alCerrar} sobreFoto estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)' }} />
          <span style={{ position: 'absolute', left: 18, right: 18, bottom: 58, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span data-resumen-ojo style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#F3D88F', textTransform: 'uppercase' }}>{d.ojo}</span>
            <span data-resumen-titulo style={{ font: `400 32px/1.02 ${SERIF}`, color: '#FFFDF8', textWrap: 'balance' as never }}>{d.titulo}</span>
          </span>
        </div>
        <div data-resumen-medalla style={{ position: 'relative', flex: 'none', margin: '-44px 14px 0', borderRadius: 26, background: '#FFFDF8', boxShadow: '0 18px 30px -18px rgba(28,34,48,.45)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ flex: 'none', display: 'block', width: 84, height: 84 }}>
            <Sello id={v.medalla} grado={v.grado ?? 'bronce'} tam={84} apagado={!v.grado} animado={false} etiqueta={false} />
          </span>
          <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ font: `400 28px/1 ${SERIF}` }}>{ciudad}</span>
            <span data-resumen-frase-medalla style={{ font: "500 13px/1.35 'Geist'", color: 'rgba(28,34,48,.7)', textWrap: 'pretty' as never }}>{v.grado ? `Tu medalla de ${ciudad} sigue en ${v.grado}: crece en tu próximo viaje.` : `Tu medalla de ${ciudad} te espera en tu próximo viaje.`}</span>
          </span>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', gap: 14, padding: '14px 14px calc(env(safe-area-inset-bottom,0px) + 22px)' }}>
          {v.cifras.length > 0 && (
            <div data-cifras-del-viaje style={{ display: 'flex', gap: 8 }}>
              {v.cifras.map((c) => (
                <div key={c.l} style={{ flex: 1, minWidth: 0, borderRadius: 18, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.08)', padding: '10px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <span style={{ font: `400 30px/1 ${SERIF}` }}>{c.n}</span>
                  <span style={{ font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#8A6A2C' }}>{c.l}</span>
                </div>
              ))}
            </div>
          )}
          {v.sorpresas && (
            <button type="button" data-sorpresas-por-reclamar onClick={v.sorpresas.alTocar} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px 12px 14px', borderRadius: 22, background: '#FFFDF8', border: '1.5px solid #E6A9BA', boxShadow: '0 10px 18px -14px rgba(160,48,76,.55)', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
              <span style={{ flex: 'none', width: 50, height: 50, borderRadius: '50%', background: '#F6E1E6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#A0304C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5a1.2 1.2 0 1 0 0-.01" /></svg>
              </span>
              <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ font: "700 15px/1.25 'Geist'", color: '#1C2230' }}>{v.sorpresas.titulo}</span>
                {v.sorpresas.detalle && <span style={{ font: "500 13px 'Geist'", color: 'rgba(28,34,48,.55)' }}>{v.sorpresas.detalle}</span>}
              </span>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#A0304C" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          )}
          <div data-resumen-aviso-ubicacion style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 22, background: '#EFE4CC' }}>
            <span style={{ flex: 'none', width: 38, height: 38, borderRadius: '50%', background: '#FFFDF8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#6E5018" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z" /></svg>
            </span>
            <span style={{ flex: 1, font: "500 13px/1.4 'Geist'", color: '#3E2A0C', textWrap: 'pretty' as never }}>{AVISO_DE_UBICACION}</span>
          </div>
          {d.secretos && <span data-secretos="" data-resumen-secretos style={{ textAlign: 'center', font: `italic 400 19px/1.3 ${SERIF}`, color: '#6F4E37', textWrap: 'balance' as never, padding: '0 6px' }}>{d.secretos}</span>}
          <div data-resumen-pie style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {d.compartir && (
              <button type="button" {...d.compartir.datos} onClick={d.compartir.alTocar} style={{ ...BOTON_ORO, height: 54, border: 'none', borderRadius: 17, font: "700 15.5px 'Geist'", cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
                {d.compartir.texto}
              </button>
            )}
            {d.granate && (
              <button type="button" {...d.granate.datos} onClick={d.granate.alTocar} style={{ ...BOTON_GRANATE, height: 54, border: 'none', borderRadius: 17, font: "700 15.5px 'Geist'", cursor: 'pointer' }}>
                {d.granate.texto}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export function CuerpoDeResumen(d: DatosDelCuerpo): ReactNode {
  if (d.vacio) return <ResumenSinLogros {...d} vacio={d.vacio} />
  const cuenta = (n: number) => Math.max(1, Math.round(n * d.progreso))
  return (
    <div className="mo" role="dialog" aria-modal="true" aria-label={d.etiquetaDelDialogo} {...d.datosRaiz} style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', background: '#FBF3E2', fontFamily: "'Geist',system-ui,sans-serif" }}>
      <div data-resumen-hoja style={{ position: 'absolute', inset: 0, margin: '0 auto', maxWidth: 520, paddingTop: 'env(safe-area-inset-top,0px)', background: '#FBF3E2', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, padding: '14px 18px 6px' }}>
          <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span data-resumen-ojo style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.14em', color: '#6F4E37', textTransform: 'uppercase' }}>{d.ojo}</span>
            <span data-resumen-titulo style={{ font: `400 30px/1.05 ${SERIF}`, textWrap: 'balance' as never }}>{d.titulo}</span>
          </span>
          <CruzDeHoja onCerrar={d.alCerrar} enLinea />
        </div>
        {/* (V86d) Lo de en medio se desliza; el pie (los botones) va FUERA de lo que se desliza, pegado al borde de abajo: ya no tapa ninguna tarjeta. */}
        <div data-resumen-cuerpo style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: '6px 18px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {d.medallas.map((m, i) => (
          <TarjetaDeMedalla key={`${m.id}-${i}`} m={m} grande={i === 0} />
        ))}
        {d.fotos.length > 0 && <TiraDeFotos urls={d.fotos} total={d.fotosTotal ?? d.fotos.length} alTocar={d.alTocarFotos} />}
        {d.sinNada && <span data-resumen-sin-nada style={{ flex: 'none', textAlign: 'center', font: "500 14px/1.4 'Geist'", color: 'rgba(28,34,48,.6)' }}>{d.sinNada}</span>}
        {d.extra}
        {d.filas.length > 0 && (
          <div data-resumen-filas style={{ flex: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {d.filas.map((f, i) => (
              <div key={f.clave} data-fila-resumen={f.clave} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 12px 14px', borderRadius: 24, background: '#FFFDF8', border: '1px solid rgba(181,138,46,.35)', boxShadow: '0 14px 22px -18px rgba(28,34,48,.45)', animation: `moUp .5s ${(0.2 + i * 0.08).toFixed(2)}s ease both` }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span data-fila-numero style={{ minWidth: 34, height: 34, borderRadius: '50%', background: '#1C2230', color: '#F3D88F', boxShadow: '0 0 0 2px #FBF3E2, 0 0 0 3.5px #B58A2E', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 20px/1 ${SERIF}`, padding: '0 6px', boxSizing: 'border-box' }}>{cuenta(f.n)}</span>
                  <span style={{ font: "700 14.5px/1.2 'Geist'" }}>{f.etiqueta}</span>
                </span>
                {f.items.length > 0 && <FilaDeMiniaturas items={f.items} />}
              </div>
            ))}
          </div>
        )}
        <div style={{ flex: 1 }} />
        {d.pendiente && <span style={{ flex: 'none', textAlign: 'center', font: "600 13.5px 'Geist'", color: 'oklch(0.55 0.17 5)' }}>{d.pendiente}</span>}
        {d.secretos && <span data-secretos="" data-resumen-secretos style={{ flex: 'none', textAlign: 'center', font: `italic 400 18px/1.3 ${SERIF}`, color: '#6F4E37', paddingBottom: 6, textWrap: 'balance' as never }}>{d.secretos}</span>}
        </div>
        <div data-resumen-pie style={{ flex: 'none', padding: '8px 18px calc(env(safe-area-inset-bottom,0px) + 8px)', background: '#FBF3E2', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {d.compartir && (
            <button type="button" {...d.compartir.datos} onClick={d.compartir.alTocar} style={{ ...BOTON_ORO, height: 48, border: 'none', borderRadius: 16, font: "700 15px 'Geist'", cursor: 'pointer' }}>
              {d.compartir.texto}
            </button>
          )}
          {d.granate && (
            <button type="button" {...d.granate.datos} onClick={d.granate.alTocar} style={{ ...BOTON_GRANATE, height: 48, border: 'none', borderRadius: 16, font: "700 15px 'Geist'", cursor: 'pointer' }}>
              {d.granate.texto}
            </button>
          )}
          {d.enlaces.map((e) => (
            <button key={e.texto} type="button" {...e.datos} onClick={e.alTocar} className="zona-toque" style={ENLACE}>
              {e.texto}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
