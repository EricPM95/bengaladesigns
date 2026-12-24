import { lazy, Suspense, useState, type CSSProperties, type KeyboardEvent as TeclaDeReact, type ReactNode } from 'react'
import { Sello, type GradoDeSello } from '../dibujos'
import { SimboloDorado } from '../dorados/Escudo'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_CLARO, BOTON_GRANATE, BOTON_ORO } from '../../ui/botonesOro'
import './momentos.css'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { Repeticion } from './Repeticion'

const EscenaDeEmblema = lazy(() => import('./EscenaDeEmblema'))

/** (V111h §9) Al tocar la maravilla (el Coliseo) se pone su película igual que al volver a verla: sin la espera ni los latidos (desde que estalla) y todo lo demás hasta el final. Se cierra con la cruz. */
function PeliculaDeLaMaravilla({ id, alCerrar }: { id: string; alCerrar: () => void }): ReactNode {
  return (
    <Repeticion alCerrar={alCerrar}>
      <Suspense fallback={null}>
        <EscenaDeEmblema id={id} primeraVez={false} onSeguir={alCerrar} />
      </Suspense>
    </Repeticion>
  )
}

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
  /** (V110c, Design Resúmenes A/C) La gema en la lista «Gemas»: su dibujo pequeño, el nombre de la colección y, en el día, «+2 hoy». */
  chico?: ReactNode
  titulo?: string
  hoy?: number
  /** «hoy» o «ayer» en «+2 hoy». */
  hoyEn?: string
  /** Con ficha que abrir (resumen del viaje): se pinta como botón. Sin ella, una tarjeta para mirar (nunca un botón que no hace nada). */
  alTocar?: () => void
  /** (V111h §9) El id de un emblema con película (el Coliseo): al tocarlo se pone su película, desde que estalla. */
  pelicula?: string
  datos?: Record<string, string>
}

export interface FilaDeResumen {
  /** El `data-fila-resumen` (`pedazo`, `emblema`, `pais`…). */
  clave: string
  n: number
  etiqueta: string
  items: Miniatura[]
  /** (V110c) La fila de los Dorados es UNA tarjeta («3 de 5 escudos», sus cinco rayitas y «+2 hoy»): el símbolo del destino con los escudos encendidos. */
  dorados?: { simbolo: string; ojo: string; n: number; total: number; hoy: string | null; falta: string }
}

export interface MedallaDelResumen {
  id: string
  /** (V110c) «Bronce», «Plata»…: el grado que se enseña grande en la tarjeta. */
  nombreGrado?: string | null
  /** (V110c) Cuánto lleva hacia el siguiente grado (0 a 1, su barra) y «A 3 gemas de la plata». */
  avance?: number | null
  linea?: string | null
  /** (V110c) «TU MEDALLA DE ROMA» / «MEDALLA DE ROMA». */
  etiqueta?: string
  /** (V110c) «NUEVA» o «HA SUBIDO» cuando la medalla se movió en lo que cuenta el resumen. */
  movimiento?: string | null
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
  /** (V110c, Design C) La foto grande de arriba del resumen del viaje (el título encima y las cifras sobre ella). `foto` null = el degradado. */
  portada?: { foto: string | null; cifras: { n: string; l: string }[] } | null
  /** (V110c, Design A/B) Las cifras del día, bajo las fotos. */
  cifras?: { n: string; l: string }[]
  /** (V110c) Lo que va encima de la lista («LO QUE HAS GANADO HOY», «TODO LO QUE TE LLEVAS»). */
  tituloDeFilas?: string | null
  /** (V110c, Design B) Un día flojo: la gema grande en el centro y la tarjeta «Mañana». */
  flojo?: { dibujo: ReactNode; texto: string; manana: string | null } | null
  compartir?: BotonDeResumen | null
  granate?: BotonDeResumen | null
  /** (V117b §2) En la secuencia del final del viaje: [Seguir] es el único dorado (compartir pasa a claro y no hay pasaporte). */
  seguir?: BotonDeResumen | null
  /** (V117b §2f) Lo que va justo debajo de las fotos («Tu viaje en el mapa»). */
  trasLasFotos?: ReactNode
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

/** Cuántas miniaturas caben en una fila de `ancho` px: todas si caben; si no, las que caben menos una, que es el «+N» (se conserva para las pruebas). */
export function cuantasCaben(total: number, ancho: number, lado = 56, hueco = 8): { ver: number; mas: number } {
  const caben = Math.max(1, Math.floor((ancho + hueco) / (lado + hueco)))
  if (total <= caben) return { ver: total, mas: 0 }
  const ver = Math.max(1, caben - 1)
  return { ver, mas: total - ver }
}

/** Una fila de miniaturas que se desliza hacia un lado (todas se ven, sin «+N» que esconda nada). */
function FilaDeMiniaturas({ items }: { items: Miniatura[] }): ReactNode {
  const [verPelicula, setVerPelicula] = useState<string | null>(null)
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
        const alTocar = m.alTocar ?? (m.pelicula ? () => setVerPelicula(m.pelicula ?? null) : undefined)
        return alTocar ? (
          <button key={m.clave} type="button" data-miniatura {...m.datos} onClick={alTocar} style={{ ...caja, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer', color: 'inherit', font: 'inherit' }}>
            {cuerpo}
          </button>
        ) : (
          <span key={m.clave} data-miniatura {...m.datos} style={caja}>
            {cuerpo}
          </span>
        )
      })}
      {verPelicula && <PeliculaDeLaMaravilla id={verPelicula} alCerrar={() => setVerPelicula(null)} />}
    </div>
  )
}

const ENLACE: CSSProperties = { flex: 'none', border: 'none', background: 'transparent', textAlign: 'center', font: "600 13px 'Geist'", color: '#8E6820', textDecoration: 'underline', cursor: 'pointer', minHeight: 44 }

const TINTA_BARRA = 'rgba(28,34,48,.1)'
const ORO_BARRA = 'linear-gradient(90deg,#E8C27A,#B58A2E)'
const TARJETA_BLANCA: CSSProperties = { flex: 'none', borderRadius: 22, ...ESTILO_TARJETA }
const MONO: CSSProperties = { font: "600 9.5px 'Geist Mono',monospace", letterSpacing: '.16em', textTransform: 'uppercase' }

function Barra({ valor, color = ORO_BARRA }: { valor: number; color?: string }): ReactNode {
  return (
    <span aria-hidden="true" style={{ display: 'block', height: 4, borderRadius: 4, background: TINTA_BARRA, overflow: 'hidden' }}>
      <span style={{ display: 'block', height: '100%', width: `${Math.round(Math.max(0, Math.min(1, valor)) * 100)}%`, borderRadius: 4, background: color }} />
    </span>
  )
}

/** (V110c, Design A y C) La tarjeta clara de la medalla del destino: el dibujo, «TU MEDALLA DE ROMA», el grado grande, su barra y «A 3 gemas de la plata». En gris si aún no hay ninguna. */
function TarjetaDeMedalla({ m }: { m: MedallaDelResumen }): ReactNode {
  const gris = m.grado === null
  const nombre = gris ? 'Aún sin medalla' : (m.nombreGrado ?? m.grado!.charAt(0).toUpperCase() + m.grado!.slice(1))
  const cuerpo = (
    <>
      <span style={{ flex: 'none', display: 'block', width: 60, height: 60, filter: 'drop-shadow(0 6px 8px rgba(28,34,48,.3))' }}>
        <Sello id={m.id} grado={(m.grado ?? 'bronce') as GradoDeSello} tam={60} apagado={gris} animado={false} etiqueta={false} />
      </span>
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3, textAlign: 'left' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ ...MONO, color: '#8A6A2C' }}>{m.etiqueta ?? 'Tu medalla'}</span>
          {m.movimiento && <span data-resumen-movimiento-medalla style={{ ...MONO, fontSize: 8.5, color: '#4A3510', background: 'linear-gradient(135deg,#F3D88F,#D4A94A)', borderRadius: 999, padding: '2px 7px' }}>{m.movimiento}</span>}
        </span>
        <span data-resumen-frase-medalla style={{ font: `400 26px/1.05 ${SERIF}`, color: gris ? 'rgba(28,34,48,.55)' : '#1C2230' }}>{nombre}</span>
        {m.avance != null && !gris && <Barra valor={m.avance} />}
        {m.linea && <span data-resumen-frase2-medalla style={{ font: "500 12px/1.3 'Geist'", color: 'rgba(28,34,48,.62)' }}>{m.linea}</span>}
      </span>
    </>
  )
  const caja: CSSProperties = { ...TARJETA_BLANCA, display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', animation: 'moIn .7s .1s both' }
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

/** (V110c, Design A y C) El mosaico de las fotos: una grande y cuatro pequeñas, la última con «+N» si hay más; con menos fotos, se reparte el hueco. Si toca, abre el álbum. */
function MosaicoDeFotos({ urls, total, alTocar }: { urls: string[]; total: number; alTocar?: () => void }): ReactNode {
  const hay = Math.max(total, urls.length)
  const n = Math.min(urls.length, 5)
  const hueco = (extra: CSSProperties): CSSProperties => ({ borderRadius: 16, boxShadow: '0 8px 14px -10px rgba(28,34,48,.55)', border: '2px solid #FFFDF8', boxSizing: 'border-box', minWidth: 0, minHeight: 0, ...extra })
  const celda = (i: number, extra: CSSProperties) => <span key={i} style={hueco({ background: `center/cover url(${urls[i]}) #E6DCC8`, ...extra })} />
  // Si hay más fotos que huecos, la última celda es el «+N» (tapa una foto): las que no se ven son todas menos las n-1 visibles.
  const mas = hay > n ? hay - (n - 1) : 0
  const masCelda = (i: number, extra: CSSProperties) => (
    <span key={i} data-resumen-fotos-mas style={hueco({ background: `linear-gradient(rgba(28,34,48,.62),rgba(28,34,48,.62)), center/cover url(${urls[i]}) #1C2230`, color: '#F3D88F', display: 'flex', alignItems: 'center', justifyContent: 'center', font: `400 24px/1 ${SERIF}`, ...extra })}>{`+${mas}`}</span>
  )
  const celdas: ReactNode[] = []
  let filas = '1fr 1fr'
  let columnas = 'repeat(4,1fr)'
  let alto = 'auto'
  if (n === 1) {
    columnas = '1fr'
    filas = '1fr'
    alto = '150px'
    celdas.push(celda(0, {}))
  } else if (n === 2) {
    columnas = '1fr 1fr'
    filas = '1fr'
    alto = '130px'
    celdas.push(celda(0, {}), celda(1, {}))
  } else if (n === 3) {
    celdas.push(celda(0, { gridColumn: 'span 2', gridRow: 'span 2' }), celda(1, { gridColumn: 'span 2' }), celda(2, { gridColumn: 'span 2' }))
  } else if (n === 4) {
    celdas.push(celda(0, { gridColumn: 'span 2', gridRow: 'span 2' }), celda(1, { gridColumn: 'span 2' }), celda(2, {}), mas > 0 ? masCelda(3, {}) : celda(3, {}))
  } else {
    celdas.push(celda(0, { gridColumn: 'span 2', gridRow: 'span 2' }), celda(1, {}), celda(2, {}), celda(3, {}), mas > 0 ? masCelda(4, {}) : celda(4, {}))
  }
  const estilo: CSSProperties = { flex: 'none', display: 'grid', gridTemplateColumns: columnas, gridTemplateRows: filas, gap: 6, width: '100%', ...(alto === 'auto' ? { aspectRatio: '2 / 1' } : { height: alto }) }
  return alTocar ? (
    <button type="button" data-resumen-fotos data-abrir-album-del-viaje aria-label="Abrir el álbum del viaje" onClick={alTocar} style={{ ...estilo, border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}>
      {celdas}
    </button>
  ) : (
    <div data-resumen-fotos style={estilo}>
      {celdas}
    </div>
  )
}

/** (V110c) Las cifras: tarjetitas claras con el número grande y su nombre en mayúsculas. En la portada del viaje (`sobre`), con sombra para que floten sobre la foto. */
function CifrasDelResumen({ cifras, sobre = false }: { cifras: { n: string; l: string }[]; sobre?: boolean }): ReactNode {
  return (
    <div data-cifras-del-viaje data-cifras-del-resumen style={{ flex: 'none', display: 'flex', gap: 8 }}>
      {cifras.map((c) => (
        <div key={c.l} style={{ flex: 1, minWidth: 0, borderRadius: 20, background: '#FFFDF8', border: '1px solid rgba(28,34,48,.08)', boxShadow: sobre ? '0 12px 18px -12px rgba(28,34,48,.6)' : '0 8px 14px -12px rgba(28,34,48,.4)', padding: '9px 2px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
          <span style={{ font: `400 28px/1 ${SERIF}` }}>{c.n}</span>
          <span style={{ ...MONO, fontSize: 8.5, color: '#8A6A2C', letterSpacing: '.12em' }}>{c.l}</span>
        </div>
      ))}
    </div>
  )
}

function Titulo({ texto }: { texto: string }): ReactNode {
  return <span style={{ font: "700 14.5px/1.2 'Geist'", padding: '0 2px' }}>{texto}</span>
}

/** (V110c) Una fila de la lista de lo ganado, con la forma de su tipo (Design A y C). */
function BloqueDeFila({ f, i }: { f: FilaDeResumen; i: number }): ReactNode {
  const [verPelicula, setVerPelicula] = useState<string | null>(null)
  const aparece: CSSProperties = { animation: `moUp .5s ${(0.2 + i * 0.08).toFixed(2)}s ease both` }
  if (f.clave === 'maravilla') {
    return (
      <div data-fila-resumen={f.clave} style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 'none', ...aparece }}>
        {f.items.map((m) => (
          <div key={m.clave} data-miniatura data-bloque-maravilla {...m.datos} {...(m.pelicula ? { role: 'button', tabIndex: 0, 'data-abre-pelicula': m.pelicula, onClick: () => setVerPelicula(m.pelicula ?? null), onKeyDown: (e: TeclaDeReact) => { if (e.key === 'Enter' || e.key === ' ') setVerPelicula(m.pelicula ?? null) } } : {})} style={{ cursor: m.pelicula ? 'pointer' : undefined, position: 'relative', overflow: 'hidden', borderRadius: 28, background: 'radial-gradient(120% 90% at 50% 0%,#2A3150 0%,#161B30 60%,#0E1222 100%)', boxShadow: '0 20px 30px -22px rgba(14,18,34,.95), inset 0 0 0 1.5px rgba(243,213,154,.32)', padding: '16px 16px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            {[[14, 20], [84, 14], [24, 64], [80, 60], [8, 42], [92, 40]].map(([x, y], k) => (
              <span key={k} aria-hidden="true" style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: k % 2 ? 3 : 2, height: k % 2 ? 3 : 2, borderRadius: '50%', background: '#FFF1C8', boxShadow: '0 0 6px 1px rgba(255,241,200,.7)', opacity: 0.7 }} />
            ))}
            <span style={{ position: 'relative', ...MONO, fontSize: 10, color: '#F3D59A', letterSpacing: '.22em' }}>Maravilla del mundo</span>
            <span style={{ position: 'relative', display: 'flex', justifyContent: 'center', padding: '6px 0' }}>{m.dibujo}</span>
            <span style={{ position: 'relative', font: `400 30px/1 ${SERIF}`, color: '#FFFDF8' }}>{m.pie}</span>
          </div>
        ))}
        {verPelicula && <PeliculaDeLaMaravilla id={verPelicula} alCerrar={() => setVerPelicula(null)} />}
      </div>
    )
  }
  if (f.dorados) {
    const d = f.dorados
    return (
      <div data-fila-resumen={f.clave} data-tarjeta-dorados style={{ ...TARJETA_BLANCA, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', ...aparece }}>
        <SimboloDorado simbolo={d.simbolo} tam={76} encendidos={d.n} />
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ ...MONO, color: '#8A6A2C' }}>{d.ojo}</span>
            {d.hoy && <span data-dorados-hoy style={{ font: "700 10.5px 'Geist'", color: '#4A3510', background: 'linear-gradient(135deg,#F3D88F,#D4A94A)', borderRadius: 999, padding: '3px 9px' }}>{d.hoy}</span>}
          </span>
          <span style={{ font: `400 26px/1.05 ${SERIF}` }}>{`${d.n} de ${d.total} escudos`}</span>
          <span aria-hidden="true" style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: d.total }, (_, k) => <span key={k} style={{ flex: 1, height: 4, borderRadius: 4, background: k < d.n ? ORO_BARRA : TINTA_BARRA }} />)}
          </span>
          <span style={{ font: "500 11.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{d.falta}</span>
        </span>
      </div>
    )
  }
  if (f.clave === 'pedazo') {
    return (
      <div data-fila-resumen={f.clave} style={{ ...TARJETA_BLANCA, display: 'flex', flexDirection: 'column', gap: 12, padding: '12px 14px 14px', ...aparece }}>
        <Titulo texto="Gemas" />
        {f.items.map((m) => (
          <span key={m.clave} data-miniatura {...m.datos} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ flex: 'none', display: 'flex', width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>{m.chico ?? m.dibujo}</span>
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ font: "700 14px/1.2 'Geist'" }}>{m.titulo ?? m.pie}</span>
                {m.hoy != null && m.hoy > 0 && <span data-gemas-hoy style={{ font: "700 10.5px 'Geist'", color: '#fff', background: 'oklch(0.52 0.12 155)', borderRadius: 999, padding: '3px 8px', whiteSpace: 'nowrap' }}>{`+${m.hoy} ${m.hoyEn ?? 'hoy'}`}</span>}
                {m.barra && <span style={{ marginLeft: 'auto', font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)', whiteSpace: 'nowrap' }}>{`${m.barra.n} de ${m.barra.total}`}</span>}
              </span>
              {m.barra && <Barra valor={m.barra.total ? m.barra.n / m.barra.total : 0} color={m.barra.completa ? 'oklch(0.55 0.1 150)' : ORO_BARRA} />}
            </span>
          </span>
        ))}
      </div>
    )
  }
  if (f.clave === 'emblema') {
    return (
      <div data-fila-resumen={f.clave} style={{ ...TARJETA_BLANCA, display: 'flex', flexDirection: 'column', gap: 10, padding: '12px 12px 12px', ...aparece }}>
        <Titulo texto={f.etiqueta} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {f.items.map((m) => {
            const cuerpo = (
              <>
                <span style={{ display: 'flex', width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' }}>{m.dibujo}</span>
                {m.pie && <span style={{ font: "600 11.5px/1.2 'Geist'", textAlign: 'center' }}>{m.pie}</span>}
              </>
            )
            const caja: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '12px 6px 10px', borderRadius: 18, background: '#FBF3E2', border: 'none', color: 'inherit', font: 'inherit' }
            return m.alTocar ? <button key={m.clave} type="button" data-miniatura {...m.datos} onClick={m.alTocar} style={{ ...caja, cursor: 'pointer' }}>{cuerpo}</button> : <span key={m.clave} data-miniatura {...m.datos} style={caja}>{cuerpo}</span>
          })}
        </div>
      </div>
    )
  }
  return (
    <div data-fila-resumen={f.clave} style={{ ...TARJETA_BLANCA, display: 'flex', flexDirection: 'column', gap: 4, padding: '12px 12px 14px', ...aparece }}>
      <Titulo texto={f.etiqueta} />
      {f.items.length > 0 && <FilaDeMiniaturas items={f.items} />}
    </div>
  )
}


const AVISO_DE_UBICACION = 'Los logros se ganan estando allí: activa la ubicación o haz una foto en cada sitio.'

/** (V97d §1) VL7c: el resumen del viaje en el que no se ha ganado nada. Sin huecos: lo de en medio se reparte; en una pantalla baja se desliza. */
function ResumenSinLogros(d: DatosDelCuerpo & { vacio: NonNullable<DatosDelCuerpo['vacio']> }): ReactNode {
  const v = d.vacio
  const ciudad = v.ciudad || 'tu destino'
  return (
    <div className="mo bg-marmol" role="dialog" aria-modal="true" aria-label={d.etiquetaDelDialogo} {...d.datosRaiz} data-resumen-sin-logros style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif" }}>
      <div data-resumen-hoja style={{ position: 'absolute', inset: 0, margin: '0 auto', maxWidth: 520, display: 'flex', flexDirection: 'column', overflowY: 'auto', scrollbarWidth: 'none' }}>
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
          {d.trasLasFotos}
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
            {d.seguir && (
              <button type="button" {...d.seguir.datos} onClick={d.seguir.alTocar} style={{ ...BOTON_ORO, height: 54, border: 'none', borderRadius: 17, font: "700 15.5px 'Geist'", cursor: 'pointer' }}>
                {d.seguir.texto}
              </button>
            )}
            {d.compartir && (
              <button type="button" {...d.compartir.datos} onClick={d.compartir.alTocar} style={{ ...(d.seguir ? BOTON_CLARO : BOTON_ORO), height: 54, border: d.seguir ? BOTON_CLARO.border : 'none', borderRadius: 17, font: "700 15.5px 'Geist'", cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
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
  const portada = d.portada ?? null
  const hayFotos = d.fotos.length > 0
  return (
    <div className="mo bg-marmol" role="dialog" aria-modal="true" aria-label={d.etiquetaDelDialogo} {...d.datosRaiz} style={{ position: 'fixed', inset: 0, zIndex: 9000, color: '#1C2230', fontFamily: "'Geist',system-ui,sans-serif" }}>
      <div data-resumen-hoja style={{ position: 'absolute', inset: 0, margin: '0 auto', maxWidth: 520, paddingTop: portada ? 0 : 'env(safe-area-inset-top,0px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {!portada && (
          <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, padding: '14px 18px 6px' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span data-resumen-titulo style={{ font: `400 32px/1.05 ${SERIF}`, textWrap: 'balance' as never }}>{d.titulo}</span>
              <span data-resumen-ojo style={{ font: "600 12.5px 'Geist'", color: '#9A7228' }}>{d.ojo}</span>
            </span>
            <CruzDeHoja onCerrar={d.alCerrar} enLinea />
          </div>
        )}
        {/* (V86d) Lo de en medio se desliza; el pie (los botones) va FUERA de lo que se desliza, pegado al borde de abajo: ya no tapa ninguna tarjeta. */}
        <div data-resumen-cuerpo style={{ position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', padding: portada ? '0 0 12px' : '6px 18px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {portada && (
            <div data-resumen-portada={portada.foto ? '1' : '0'} style={{ position: 'relative', flex: 'none', height: 236, background: portada.foto ? `center/cover url(${portada.foto})` : 'linear-gradient(160deg,#D8C09A,#7A5A3A)', marginBottom: 34 }}>
              <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,0) 36%,rgba(0,0,0,.6))' }} />
              <span style={{ position: 'absolute', left: 18, right: 18, bottom: 54, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span data-resumen-ojo style={{ font: "600 10.5px 'Geist Mono',monospace", letterSpacing: '.16em', color: '#F3D88F', textTransform: 'uppercase' }}>{d.ojo}</span>
                <span data-resumen-titulo style={{ font: `400 34px/1.02 ${SERIF}`, color: '#FFFDF8', textWrap: 'balance' as never }}>{d.titulo}</span>
              </span>
              {portada.cifras.length > 0 && (
                <span style={{ position: 'absolute', left: 14, right: 14, bottom: -34 }}>
                  <CifrasDelResumen cifras={portada.cifras} sobre />
                </span>
              )}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: portada ? '0 18px' : 0 }}>
            {!d.flojo && !portada && d.medallas.map((m, i) => <TarjetaDeMedalla key={`${m.id}-${i}`} m={m} />)}
            {hayFotos && <MosaicoDeFotos urls={d.fotos} total={d.fotosTotal ?? d.fotos.length} alTocar={d.alTocarFotos} />}
            {d.trasLasFotos}
            {d.flojo && (
              <div data-resumen-flojo style={{ ...TARJETA_BLANCA, flex: 'none', minHeight: 250, borderRadius: 28, background: 'radial-gradient(90% 80% at 50% 38%,#FFF6DA,#F2E2B8 70%,#EBD9A6)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: '18px 10px 14px' }}>
                {d.flojo.dibujo}
                <span data-resumen-gema-grande style={{ ...MONO, color: '#8A6A2C', letterSpacing: '.18em' }}>{d.flojo.texto}</span>
              </div>
            )}
            {d.cifras && d.cifras.length > 0 && <CifrasDelResumen cifras={d.cifras} />}
            {d.flojo && d.flojo.manana && (
              <div data-resumen-manana style={{ ...TARJETA_BLANCA, padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
                <span style={{ ...MONO, color: '#8A6A2C' }}>Mañana</span>
                <span style={{ font: `italic 400 24px/1.2 ${SERIF}`, textWrap: 'balance' as never }}>{d.flojo.manana}</span>
              </div>
            )}
            {portada && d.medallas.map((m, i) => <TarjetaDeMedalla key={`${m.id}-${i}`} m={m} />)}
            {d.sinNada && <span data-resumen-sin-nada style={{ flex: 'none', textAlign: 'center', font: "500 14px/1.4 'Geist'", color: 'rgba(28,34,48,.6)' }}>{d.sinNada}</span>}
            {d.extra}
            {d.filas.length > 0 && !d.flojo && (
              <div data-resumen-filas style={{ flex: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                {d.tituloDeFilas && <span data-resumen-titulo-de-filas style={{ ...MONO, color: '#9A7228', padding: '6px 2px 0' }}>{d.tituloDeFilas}</span>}
                {d.filas.map((f, i) => <BloqueDeFila key={f.clave} f={f} i={i} />)}
              </div>
            )}
            <div style={{ flex: 1 }} />
            {d.pendiente && <span style={{ flex: 'none', textAlign: 'center', font: "600 13.5px 'Geist'", color: 'oklch(0.55 0.17 5)' }}>{d.pendiente}</span>}
            {d.secretos && <span data-secretos="" data-resumen-secretos style={{ flex: 'none', textAlign: 'center', font: `italic 400 19px/1.3 ${SERIF}`, color: '#6F4E37', paddingBottom: 6, textWrap: 'balance' as never }}>{d.secretos}</span>}
          </div>
        </div>
        {portada && <CruzDeHoja onCerrar={d.alCerrar} sobreFoto estilo={{ top: 'calc(env(safe-area-inset-top,0px) + 6px)' }} />}
        <div data-resumen-pie style={{ flex: 'none', padding: '8px 18px calc(env(safe-area-inset-bottom,0px) + 8px)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {d.seguir && (
            <button type="button" {...d.seguir.datos} onClick={d.seguir.alTocar} style={{ ...BOTON_ORO, height: 48, border: 'none', borderRadius: 16, font: "700 15px 'Geist'", cursor: 'pointer' }}>
              {d.seguir.texto}
            </button>
          )}
          {d.compartir && (
            <button type="button" {...d.compartir.datos} onClick={d.compartir.alTocar} style={{ ...(d.seguir ? BOTON_CLARO : BOTON_ORO), height: 48, border: d.seguir ? BOTON_CLARO.border : 'none', borderRadius: 16, font: "700 15px 'Geist'", cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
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
