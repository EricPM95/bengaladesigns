import { acompanantesDe, paginasDe } from '../../../lib/billeteLeer'
import { juntarPaginas } from '../../../lib/variosArchivos'
import { tonoDePersona } from '../../../lib/ninos'
import { quitarConDeshacer } from '../../../store/useAddFlowStore'
import { useEffect, useState } from 'react'
import { BotonesDeDocumento, MiniaturaDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'
import { create } from 'zustand'
import { useDocumentosDeEntrada, sincronizarDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido, type Persona } from '../../../store/useViajeCompartido'
import type { DocumentoGuardado, TipoDeReservaComun } from '../../../lib/entradasPorPersona'
import { cambiarConDeshacer } from '../../../store/useAddFlowStore'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { ESTILO_TARJETA, CirculoMarmol } from '../../ui/marmol'
import { Avatar } from '../../ajustes/Avatar'
import { HojaAbajo } from './HojaAbajo'
import { CarasPequenas } from './ReservaEnGrupo'

/**
 * (V120d) LAS PIEZAS QUE COMPARTEN EL ALOJAMIENTO Y EL COCHE: «La reserva (PDF) [Ver]», la línea «(P) Se aloja en otro sitio · …» y la hoja «¿Te fuiste antes?» / «¿Lo devolviste antes?».
 * CONSULTAS A SUPABASE: las filas de `documentos_de_entrada` de siempre (`sincronizarDocumentosDeEntrada`: al abrir el bloque y como mucho cada 5 minutos con la pantalla visible; sellos ≈ 3 KB
 * y solo los cuerpos que cambian). Guardar el archivo de una reserva: 1 `upsert` de 1 fila (≤ 700 KB, una vez). Sin la migración 0103, la nube lo rechaza y todo se queda en el móvil.
 */
const SIN_DOCS: DocumentoGuardado[] = []
/** Lo más grande que se guarda de un archivo (ya en texto). */
const TOPE_DE_ARCHIVO = 700_000

export function useDocsDelViaje(): DocumentoGuardado[] {
  const tripId = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : SIN_DOCS))
  useEffect(() => {
    useDocumentosDeEntrada.getState().cargar(tripId)
    sincronizarDocumentosDeEntrada(tripId)
  }, [tripId])
  return docs
}

export const filaDeReserva = (tipo: TipoDeReservaComun | 'vuelo', ref: string, clave: string): DocumentoGuardado | null => {
  const tripId = useSyncStore.getState().activeTripId
  const s = useDocumentosDeEntrada.getState()
  if (s.tripId !== tripId) s.cargar(tripId)
  return useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === ref && d.clave === clave) ?? null
}

/** Cambia una fila de alojamiento o coche y devuelve cómo dejarla como estaba. */
export function ponerFilaDeReserva(tipo: TipoDeReservaComun | 'vuelo', ref: string, clave: string, datos: DocumentoGuardado['datos']): () => void {
  const tripId = useSyncStore.getState().activeTripId
  const previo = filaDeReserva(tipo, ref, clave)
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? clave
  useDocumentosDeEntrada.getState().poner(tripId, {
    ...(previo ?? { tipo, refId: ref, clave, subidoPor: yoId, para: [], nombre: null, localizador: null, personas: null, codigo: null }),
    datos: { ...(previo?.datos ?? {}), ...datos },
  })
  return () => {
    if (previo) useDocumentosDeEntrada.getState().poner(tripId, previo)
    else useDocumentosDeEntrada.getState().quitar(tripId, { tipo, refId: ref, clave })
  }
}

const comoTexto = (archivo: Blob) =>
  new Promise<string>((ok, mal) => {
    const lector = new FileReader()
    lector.onload = () => ok(String(lector.result))
    lector.onerror = () => mal(lector.error)
    lector.readAsDataURL(archivo)
  })

async function imagenPequena(archivo: File): Promise<string> {
  const mapa = await createImageBitmap(archivo)
  const e = Math.min(1, 1600 / Math.max(mapa.width, mapa.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(mapa.width * e)
  lienzo.height = Math.round(mapa.height * e)
  lienzo.getContext('2d')?.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
  return lienzo.toDataURL('image/jpeg', 0.75)
}

/** (V120e) El archivo listo para guardar (foto reducida o el documento tal cual). `null`: demasiado grande o no se puede leer. Nunca lanza. */
/** El documento tal como se guarda. (V131b §1) Con varios archivos elegidos a la vez, uno solo con todas sus páginas. */
async function comoDocumento(archivo: File): Promise<string> {
  const demas = acompanantesDe(archivo)
  if (demas.length === 0) return archivo.type.startsWith('image/') ? imagenPequena(archivo) : comoTexto(archivo)
  const paginas: HTMLCanvasElement[] = []
  for (const f of [archivo, ...demas]) paginas.push(...(await paginasDe(f)))
  const url = juntarPaginas(paginas.slice(0, 20), TOPE_DE_ARCHIVO)
  if (!url) throw new Error('demasiado grande')
  return url
}

export async function archivoParaGuardar(archivo: File): Promise<{ nombre: string; url: string } | null> {
  try {
    const url = await comoDocumento(archivo)
    return url.length > TOPE_DE_ARCHIVO ? null : { nombre: archivo.name.slice(0, 80) || 'Reserva', url }
  } catch {
    return null
  }
}

/** (V129o ampliación §2) UNA sola reserva guardada por reserva: si ya había otra, la nueva la sustituye y abajo sale [Deshacer]. */
export function ponerLaReservaSola(tipo: TipoDeReservaComun | 'vuelo', ref: string, archivo: { nombre: string; url: string }): void {
  const previa = filaDeReserva(tipo, ref, 'comun')?.datos?.archivo
  if (previa && previa.url !== archivo.url) quitarConDeshacer('Reserva cambiada', () => void ponerFilaDeReserva(tipo, ref, 'comun', { archivo }))
  else ponerFilaDeReserva(tipo, ref, 'comun', { archivo })
}

/**
 * (V131a §1) La reserva de ida y vuelta es UN solo archivo y sale en los dos billetes: al quitarlo de uno se quita también del otro (el MISMO archivo; dos subidas distintas se quedan aparte).
 * Devuelve cómo volver a ponerlo. Sin consultas.
 */
export function quitarLaGemela(ref: string): () => void {
  const mia = filaDeReserva('vuelo', ref, 'comun')?.datos?.archivo
  const otra = ref === 'arrival' ? 'departure' : 'arrival'
  const suya = filaDeReserva('vuelo', otra, 'comun')?.datos?.archivo
  if (!mia || !suya || suya.url !== mia.url) return () => undefined
  useDocumentosDeEntrada.getState().quitar(useSyncStore.getState().activeTripId, { tipo: 'vuelo', refId: otra, clave: 'comun' })
  return () => void ponerFilaDeReserva('vuelo', otra, 'comun', { archivo: suya })
}

/** Guarda «La reserva» (el archivo que se ha subido). Nunca lanza; si es demasiado grande, no se guarda (los datos leídos sí). */
export async function guardarArchivoDeReserva(tipo: TipoDeReservaComun, ref: string, archivo: File): Promise<void> {
  try {
    const url = await comoDocumento(archivo)
    if (url.length > TOPE_DE_ARCHIVO) return
    ponerLaReservaSola(tipo, ref, { nombre: archivo.name.slice(0, 80) || 'Reserva', url })
  } catch {
    // Sin archivo: la reserva queda con sus datos.
  }
}

/** Abre el archivo guardado en otra pestaña (en el mismo toque: el iPhone no deja abrirla después de esperar). */
export function verArchivo(url: string) {
  const [cabecera, cuerpo] = url.split(',')
  const binario = atob(cuerpo ?? '')
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
  const enlace = URL.createObjectURL(new Blob([bytes], { type: /data:([^;]+)/.exec(cabecera)?.[1] ?? 'application/pdf' }))
  window.open(enlace, '_blank')
  window.setTimeout(() => URL.revokeObjectURL(enlace), 60_000)
}

/** La caja «La reserva · Reserva-Hotel-Nerva.pdf» del desplegable (V129o §1): miniatura, ojito y papelera. Sin archivo, no sale. */
export function FilaDeArchivo({ docs, tipo, refId }: { docs: readonly DocumentoGuardado[]; tipo: TipoDeReservaComun | 'vuelo'; refId: string }) {
  const [viendo, setViendo] = useState(false)
  const fila = docs.find((d) => d.tipo === tipo && d.refId === refId && d.clave === 'comun')
  const archivo = fila?.datos?.archivo
  if (!fila || !archivo) return null
  return (
    <div className="my-2 flex items-center gap-2.5 px-3 py-2.5" data-reserva-archivo={tipo} style={{ ...ESTILO_TARJETA, borderRadius: 16 }}>
      <MiniaturaDeDocumento url={archivo.url} titulo="la reserva" onVer={() => setViendo(true)} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>La reserva</span>
        <span className="truncate" style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>
          {archivo.nombre}
        </span>
      </span>
      {/* (V129s §3) Fuera, solo para ver: el ojito. La papelera está dentro, en el lápiz. */}
      <BotonesDeDocumento onVer={() => setViendo(true)} />
      {viendo && <VisorDeDocumento url={archivo.url} titulo="La reserva" onClose={() => setViendo(false)} />}
    </div>
  )
}

/** «(P) Se aloja en otro sitio · Hotel Roma»: solo la cara y el nombre del otro sitio. */
export function LineaDeOtroSitio({ gente, sitio }: { gente: Persona[]; sitio: string }) {
  if (gente.length === 0) return null
  return (
    <div data-linea-otro-sitio className="flex items-center gap-2 px-3 py-2" style={{ ...ESTILO_TARJETA, borderRadius: 14 }}>
      <CarasPequenas gente={gente} tam={24} />
      <span className="min-w-0 text-[13px] text-text/70">
        {gente.length > 1 ? 'Se alojan' : 'Se aloja'} en otro sitio · {sitio}
      </span>
    </div>
  )
}

export const CaraDe = ({ p, tam = 36 }: { p: Persona; tam?: number }) => <Avatar foto={p.foto ?? null} inicial={(p.inicial ?? p.nombre ?? '·').slice(0, 1)} tam={tam} fondo={tonoDePersona(p).fondo} color={tonoDePersona(p).texto} />

export interface PreguntaDeAcortar {
  titulo: '¿Te fuiste antes?' | '¿Lo devolviste antes?'
  /** «el Hotel Nerva» / «el coche de Cicar». */
  cosa: string
  noches: 'esas noches' | 'esos días'
  /** «Sí, salí el 25» / «Sí, el 16». */
  si: string
  aviso: string
  hacer: () => void
  icono: string
}

export const useAcortar = create<{ pregunta: PreguntaDeAcortar | null; pedir: (p: PreguntaDeAcortar) => void; cerrar: () => void }>((set) => ({
  pregunta: null,
  pedir: (pregunta) => set({ pregunta }),
  cerrar: () => set({ pregunta: null }),
}))

/** Una sola para toda la app (la monta `AlojamientoHost`): sobrevive a la hoja que acaba de guardar. */
export function HojaAcortarHost() {
  const p = useAcortar((s) => s.pregunta)
  const cerrar = useAcortar((s) => s.cerrar)
  if (!p) return null
  return (
    <HojaAbajo titleId="hoja-acortar" onClose={cerrar} capa={122}>
      <CirculoMarmol>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={p.icono} />
        </svg>
      </CirculoMarmol>
      <h2 id="hoja-acortar" data-titulo-de-hoja="1" className="mt-2 titulo-de-hoja text-[25px] leading-[1.05] text-text">
        {p.titulo}
      </h2>
      <p className="mt-2 text-[14.5px] text-text/70" data-acortar-texto>
        Ya tienes <strong>{p.cosa}</strong> {p.noches}.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          data-acortar-si
          onClick={() => {
            cerrar()
            cambiarConDeshacer(p.aviso, p.hacer)
          }}
          className="min-h-[54px] rounded-[16px] border-none px-3 text-[14.5px] font-bold"
          style={{ background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}
        >
          {p.si}
        </button>
        <button type="button" data-acortar-no onClick={cerrar} className="min-h-[54px] rounded-[16px] px-3 text-[14.5px] font-bold" style={BOTON_CLARO}>
          No, tengo los dos
        </button>
      </div>
    </HojaAbajo>
  )
}
