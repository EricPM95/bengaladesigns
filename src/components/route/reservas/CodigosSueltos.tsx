import { useRef, useState } from 'react'
import type { TipoDeDocumento } from '../../../lib/entradasPorPersona'
import { refDeSueltos, claveDeSuelto, refDeSinEntrada, sinEntradaDe } from '../../../lib/archivosDeReserva'
import { tonoDePersona } from '../../../lib/ninos'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import { nombreVisible } from '../../../lib/nombrePersona'
import { anadirSoloNombre, type QuienEs } from '../../../lib/personasSinJutrip'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { inicialDe, type Persona } from '../../../store/useViajeCompartido'
import { Avatar } from '../../ajustes/Avatar'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { FilaTicket } from './FilaTicket'
import { CodigoPantallaCompleta, ImagenDelCodigo } from './TarjetaBillete'
import { useDocsDelViaje } from './CompartidoAlojCoche'
import { D_QR } from './BotonesDeReserva'

export interface CodigoSuelto {
  id: string
  codigo: CodigoDelBillete
  /** El nombre leído del papel, si lo hay y no es de nadie del viaje. */
  nombre: string | null
}

/**
 * (V133a §2) LOS CÓDIGOS SIN DUEÑO de una reserva. Se guardan como filas de `documentos_de_entrada` aparte (`ref_id` «suelto:<refId>»), así que nada de lo que mira quién tiene su
 * QR se entera. Lo nuevo se guarda con `guardar` (el [Guardar] de la hoja); lo ya guardado, al momento. Sin tabla ni columna nueva (sin migración).
 * CONSULTAS A SUPABASE: las de `documentos_de_entrada` de siempre; cada código suelto guardado, 1 `upsert` (≈ 5 KB) y cada uno colocado, 1 `delete`.
 */
export function useCodigosSueltos(tipo: TipoDeDocumento, refId: string) {
  const docs = useDocsDelViaje()
  const [pendientes, setPendientes] = useState<CodigoSuelto[]>([])
  const porGuardar = useRef(pendientes)
  porGuardar.current = pendientes
  const ref = refDeSueltos(refId)
  const guardados = refId ? docs.filter((d) => d.tipo === tipo && d.refId === ref && d.codigo) : []
  const lista: CodigoSuelto[] = [...guardados.map((d) => ({ id: d.clave, codigo: d.codigo!, nombre: d.nombre })), ...pendientes]
  const cambiar = (l: CodigoSuelto[]) => {
    porGuardar.current = l
    setPendientes(l)
  }
  const anadir = (nuevos: readonly { codigo: CodigoDelBillete; nombre: string | null }[]) => {
    const ya = new Set(lista.map((s) => s.codigo.texto ?? s.codigo.imagen))
    cambiar([...porGuardar.current, ...nuevos.filter((n) => !ya.has(n.codigo.texto ?? n.codigo.imagen)).map((n) => ({ ...n, id: claveDeSuelto() }))])
  }
  const quitar = (id: string) => {
    if (porGuardar.current.some((p) => p.id === id)) return cambiar(porGuardar.current.filter((p) => p.id !== id))
    useDocumentosDeEntrada.getState().quitar(useSyncStore.getState().activeTripId, { tipo, refId: ref, clave: id })
  }
  const guardar = ({ yoId, para, refDeLaReserva = refId }: { yoId: string; para: string[]; refDeLaReserva?: string }) => {
    const tripId = useSyncStore.getState().activeTripId
    const almacen = useDocumentosDeEntrada.getState()
    for (const p of porGuardar.current) almacen.poner(tripId, { tipo, refId: refDeSueltos(refDeLaReserva), clave: p.id, subidoPor: yoId, para, nombre: p.nombre, localizador: null, personas: null, codigo: p.codigo })
    cambiar([])
  }
  return { lista, anadir, quitar, guardar }
}

export type UsoDeCodigosSueltos = ReturnType<typeof useCodigosSueltos>

/**
 * (V133b §1) «No necesita entrada», por persona. Lo marcado se guarda con `guardar` (el [Guardar] de la hoja).
 * CONSULTAS A SUPABASE: las de `documentos_de_entrada` de siempre; 1 `upsert` o 1 `delete` por persona cambiada.
 */
export function useSinEntrada(tipo: TipoDeDocumento, refId: string) {
  const docs = useDocsDelViaje()
  const guardadas = refId ? sinEntradaDe(docs, tipo, refId) : []
  const [cambios, setCambios] = useState<Record<string, boolean>>({})
  const porGuardar = useRef(cambios)
  porGuardar.current = cambios
  const es = (id: string) => cambios[id] ?? guardadas.includes(id)
  const poner = (id: string, si: boolean) => setCambios((antes) => ({ ...antes, [id]: si }))
  const guardar = ({ yoId, para, refDeLaReserva = refId }: { yoId: string; para: string[]; refDeLaReserva?: string }) => {
    const tripId = useSyncStore.getState().activeTripId
    const almacen = useDocumentosDeEntrada.getState()
    const ref = refDeSinEntrada(refDeLaReserva)
    for (const [id, si] of Object.entries(porGuardar.current)) {
      if (si) almacen.poner(tripId, { tipo, refId: ref, clave: id, subidoPor: yoId, para, nombre: null, localizador: null, personas: null, codigo: null })
      else almacen.quitar(tripId, { tipo, refId: ref, clave: id })
    }
    porGuardar.current = {}
    setCambios({})
  }
  return { es, poner, guardar }
}

export type UsoDeSinEntrada = ReturnType<typeof useSinEntrada>

function IconoQr({ tam }: { tam: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={D_QR} />
    </svg>
  )
}

const CUADRO = { color: '#1C2230', boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' } as const

/** (S1) «1 billete sin dueño» con su QR y [¿De quién es?], debajo de las filas. Sin candado ni nada del pase. */
export function FilasSinDueno({ sueltos, que, forma, onAbrir }: { sueltos: readonly CodigoSuelto[]; que: 'billete' | 'entrada'; forma: 'entrada' | 'embarque'; onAbrir: (id: string) => void }) {
  return (
    <>
      {sueltos.map((s) => (
        <FilaTicket
          key={s.id}
          forma={forma}
          propia={false}
          data-sin-dueno={s.id}
          fila={
            <div className="flex min-w-0 flex-1 items-center gap-2 px-3.5 py-1.5">
              <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ border: '1.5px dashed rgba(181,138,46,.7)', font: "600 15px 'Geist'", color: '#8A6418' }}>?</span>
              <span className="min-w-0 flex-1 truncate" style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>1 {que} sin dueño</span>
              <button type="button" onClick={() => onAbrir(s.id)} aria-label={`Ampliar ${que}`} className="zona-toque flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-[8px] border-none bg-white p-[2px]" style={CUADRO}>
                {s.codigo.dibujo || s.codigo.imagen ? <ImagenDelCodigo codigo={s.codigo} tam={36} /> : <IconoQr tam={32} />}
              </button>
              <button type="button" data-de-quien-es onClick={() => onAbrir(s.id)} className="zona-toque h-9 flex-none rounded-full px-3 text-[12.5px] font-bold" style={BOTON_CLARO}>
                ¿De quién es?
              </button>
            </div>
          }
        />
      ))}
    </>
  )
}

const EDAD: Record<QuienEs, number | undefined> = { adulto: undefined, nino: 10, bebe: 1 }
const NUEVA = '+'

/**
 * (S2, S3 y S4) «¿De quién es este billete?»: el QR (al tocarlo se ve en grande), la gente del viaje (quien ya tiene, en gris; se puede elegir y se intercambian) y «Otra persona»,
 * que entra en el viaje. Con un nombre leído que no es de nadie, primero «¿Lo añadimos?».
 */
export function HojaDeQuienEsEste({ codigo, que, gente, duenoId, nombreLeido = null, tiene, titulo, cuando = '', onGuardar, onClose, onVerGrande }: {
  /** La tarjeta grande de todos, abierta en la de esta persona. Sin esto (un suelto), se ve solo este código. */
  onVerGrande?: () => void
  codigo: CodigoDelBillete
  que: 'billete' | 'entrada'
  gente: readonly Persona[]
  /** De quién es ahora (null: sin dueño). */
  duenoId: string | null
  nombreLeido?: string | null
  tiene: (id: string) => boolean
  titulo: string
  cuando?: string
  /** `nueva`: la persona acaba de entrar en el viaje. */
  onGuardar: (personaId: string, nueva: boolean) => void
  onClose: () => void
}) {
  const [elegida, setElegida] = useState<string | null>(duenoId)
  const [nombre, setNombre] = useState(nombreLeido ?? '')
  const [quien, setQuien] = useState<QuienEs>('adulto')
  const [preguntando, setPreguntando] = useState(Boolean(nombreLeido) && !duenoId)
  const [grande, setGrande] = useState(false)
  const nueva = elegida === NUEVA
  const listo = nueva ? nombre.trim().length > 0 : Boolean(elegida) && elegida !== duenoId
  const este = que === 'entrada' ? 'esta entrada' : 'este billete'
  const guardar = (comoNombre = nombre, edad = EDAD[quien]) => {
    if (!nueva && !preguntando) return elegida ? onGuardar(elegida, false) : undefined
    const p = anadirSoloNombre(comoNombre, edad)
    if (p) onGuardar(p.id, true)
  }
  const qr = (
    <button type="button" onClick={() => (onVerGrande ? onVerGrande() : setGrande(true))} data-de-quien-qr aria-label={`Ampliar ${que}`} className="mx-auto flex h-[96px] w-[96px] flex-none items-center justify-center overflow-hidden rounded-[18px] border-none bg-white p-2" style={{ color: '#1C2230', boxShadow: '0 12px 28px -18px rgba(28,34,48,.45)' }}>
      {codigo.dibujo || codigo.imagen ? <ImagenDelCodigo codigo={codigo} tam={80} /> : <IconoQr tam={52} />}
    </button>
  )
  const tituloDeHoja = (t: string) => (
    <h2 id="hoja-de-quien-es-este" data-titulo-de-hoja="1" className="m-0 max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
      {t}
    </h2>
  )
  const marca = (si: boolean) => (
    <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full" style={si ? { background: 'linear-gradient(145deg,#E9C77A,#B58A2E)', color: '#FFFDF8', font: "700 12px 'Geist'" } : { border: '1.5px solid rgba(28,34,48,.25)' }}>
      {si ? '✓' : ''}
    </span>
  )
  const FILA = 'flex min-h-[56px] w-full items-center gap-3 rounded-[16px] px-3 py-2 text-left'
  if (grande) return <CodigoPantallaCompleta rotulo={que === 'entrada' ? 'Entrada' : 'Billete'} titulo={titulo} cuando={cuando} codigo={codigo} nombreDelPrimero="" quienId={null} pie="" otros={[]} inicial={0} onClose={() => setGrande(false)} />
  if (preguntando)
    return (
      <HojaAbajo titleId="hoja-de-quien-es-este" onClose={onClose} capa={124}>
        <div data-hoja-no-esta-en-el-viaje className="flex flex-col gap-3 text-center">
          {qr}
          {tituloDeHoja(`${nombreLeido} no está en el viaje`)}
          <p className="m-0 text-[14.5px] text-text/65">¿Lo añadimos?</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" data-anadir-no onClick={() => setPreguntando(false)} className="min-h-[54px] rounded-[16px] text-[15px] font-bold" style={BOTON_CLARO}>No</button>
            <button type="button" data-anadir-si onClick={() => guardar(nombreLeido ?? '', undefined)} className="min-h-[54px] rounded-[16px] border-none text-[15px] font-bold" style={BOTON_ORO}>Sí</button>
          </div>
        </div>
      </HojaAbajo>
    )
  return (
    <HojaAbajo
      titleId="hoja-de-quien-es-este"
      onClose={onClose}
      capa={124}
      pie={
        <button type="button" data-de-quien-este-guardar disabled={!listo} onClick={() => guardar()} className="h-[54px] w-full rounded-2xl border-none text-[16px] font-bold disabled:opacity-40" style={BOTON_ORO}>
          {nueva ? 'Guardar · entra en el viaje' : 'Guardar'}
        </button>
      }
    >
      <div data-hoja-de-quien-es-este className="flex flex-col gap-2.5">
        {tituloDeHoja(`¿De quién es ${este}?`)}
        {qr}
        {gente.map((p) => {
          const tono = tonoDePersona(p)
          const suyo = p.id === elegida
          const conEl = p.id !== duenoId && tiene(p.id)
          return (
            <button key={p.id} type="button" data-de-quien-persona={p.id} data-ya-tiene={conEl ? '1' : '0'} aria-pressed={suyo} onClick={() => setElegida(p.id)} className={FILA} style={{ background: '#FFFDF8', border: suyo ? '1.5px solid #B58A2E' : '1px solid rgba(28,34,48,.12)', opacity: conEl && !suyo ? 0.5 : 1 }}>
              <Avatar foto={p.foto ?? null} inicial={inicialDe(p) || '·'} tam={32} encuadre={p.encuadre ?? null} fondo={tono.fondo} color={tono.texto} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate" style={{ font: "700 14px 'Geist'", color: '#1C2230' }}>{p.esYo ? 'TÚ' : nombreVisible(nombreDePila(p))}</span>
                {conEl && <span style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.6)' }}>Ya tiene {que === 'entrada' ? 'entrada' : 'billete'}</span>}
              </span>
              {!(conEl && !suyo) && marca(suyo)}
            </button>
          )
        })}
        <button type="button" data-de-quien-otra aria-pressed={nueva} onClick={() => setElegida(NUEVA)} className={FILA} style={{ background: 'transparent', border: nueva ? '1.5px solid #B58A2E' : '1px dashed rgba(181,138,46,.6)' }}>
          <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full" style={{ background: 'rgba(181,138,46,.14)', color: '#8A6418', font: "600 18px 'Geist'" }}>+</span>
          <span className="flex-1" style={{ font: "700 14px 'Geist'", color: '#6E4E14' }}>Otra persona</span>
          {nueva && marca(true)}
        </button>
        {nueva && (
          <div className="flex flex-col gap-2.5 rounded-[16px] p-2.5" style={{ background: '#FFFDF8', border: '1.5px solid rgba(181,138,46,.6)' }}>
            <label className="campo-marmol flex h-[60px] flex-col justify-center gap-0.5 rounded-[14px] px-3.5">
              <span style={{ font: "600 10px 'Geist Mono',monospace", letterSpacing: '.14em', color: 'rgba(28,34,48,.5)' }}>NOMBRE</span>
              <input data-de-quien-nombre value={nombre} maxLength={40} autoCapitalize="characters" autoComplete="off" onChange={(e) => setNombre(e.target.value)} placeholder="p. ej. PEPE LÓPEZ" className="w-full bg-transparent text-[15.5px] font-medium text-text outline-none placeholder:text-text/35" />
            </label>
            <div role="radiogroup" aria-label="¿Quién es?" className="grid grid-cols-3 gap-2">
              {(['adulto', 'nino', 'bebe'] as const).map((q) => (
                <button key={q} type="button" role="radio" aria-checked={quien === q} data-de-quien-tipo={q} onClick={() => setQuien(q)} className="h-10 rounded-full text-[13px] font-bold" style={quien === q ? { background: 'rgba(233,150,80,.18)', border: '1.5px solid #9C5A22', color: '#8A4A18' } : { background: '#fff', border: '1px solid rgba(28,34,48,.14)', color: 'rgba(28,34,48,.7)' }}>
                  {q === 'adulto' ? 'Adulto' : q === 'nino' ? 'Niño' : 'Bebé'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </HojaAbajo>
  )
}
