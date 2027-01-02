import { useRef, useState } from 'react'
import { avisarArriba } from '../../../lib/avisoDeFallo'
import type { TipoDeDocumento } from '../../../lib/entradasPorPersona'
import { nuevaClaveDeArchivo, refDeArchivos, yaEstaElArchivo } from '../../../lib/archivosDeReserva'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { ESTILO_TARJETA } from '../../ui/marmol'
import { archivoParaGuardar, useDocsDelViaje } from './CompartidoAlojCoche'
import { BotonesDeDocumento, MiniaturaDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'
import { PapeleraRoja } from './BotonesDeReserva'
import { TituloDeSeccionDeHoja } from './MasDatosDeHoja'

export interface ReservaSubida {
  id: string
  nombre: string
  url: string
  /** Elegido en la hoja y todavía sin guardar. */
  pendiente: boolean
  puedoQuitar: boolean
}

/**
 * (V132g §1) LOS ARCHIVOS DE UNA RESERVA, VARIOS: cada uno con su ojo y su papelera. Lo elegido no se guarda hasta llamar a `guardar` (el [Guardar] de la hoja); lo ya guardado
 * se quita al momento (la papelera pregunta antes y no hay [Deshacer]).
 * CONSULTAS A SUPABASE: las de `documentos_de_entrada` de siempre (al abrir, como mucho cada 5 minutos); cada archivo guardado, 1 `upsert` (hasta el tope de `archivoParaGuardar`) y cada quitado, 1 `delete`.
 */
/** Cada archivo, el suyo: si venía «con acompañantes» (elegidos a la vez), se copia suelto para que no salga además junto con los otros. */
async function deUnoEnUno(archivos: readonly File[]): Promise<File[]> {
  const { acompanantesDe } = await import('../../../lib/billeteLeer')
  return archivos.flatMap((x) => {
    const demas = acompanantesDe(x)
    return demas.length > 0 ? [new File([x], x.name, { type: x.type }), ...demas] : [x]
  })
}

/**
 * (V133e §2) SUBIDA DESDE LA TARJETA GUARDADA (sin abrir su hoja): el ARCHIVO también se guarda, no solo el código. Una fila por archivo, las mismas que en «La reserva» de la hoja.
 * Sin consultas propias: las filas de documentos del viaje, las de siempre.
 */
export async function guardarArchivosDeReserva(tipo: TipoDeDocumento, refId: string, archivos: readonly File[], { yoId, para }: { yoId: string; para: string[] }): Promise<number> {
  let guardados = 0
  const tripId = useSyncStore.getState().activeTripId
  const ref = refDeArchivos(refId)
  for (const f of await deUnoEnUno(archivos)) {
    const a = await archivoParaGuardar(f)
    if (!a) continue
    const almacen = useDocumentosDeEntrada.getState()
    const ya = almacen.docs.flatMap((d) => (d.tipo === tipo && d.refId === ref && d.datos?.archivo ? [d.datos.archivo] : []))
    if (yaEstaElArchivo(ya, a.url)) {
      guardados += 1
      continue
    }
    guardados += 1
    almacen.poner(tripId, { tipo, refId: ref, clave: nuevaClaveDeArchivo(), subidoPor: yoId, para, nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { nombre: a.nombre, url: a.url } } })
  }
  return guardados
}

/**
 * (V136b §2, Eric) LA LECTURA HA FALLADO al subir un papel desde una tarjeta guardada (sin cuenta, el servidor no contesta o avisa): el ARCHIVO se guarda igualmente en «La reserva», con su ojo.
 * No rellena ni borra nada (V123e); arriba, «Guardado. No hemos podido leer los datos». La comprobación de «es de este viaje» va antes, como siempre. false = no se ha podido guardar (pesa demasiado).
 * Sin consultas propias: las filas de documentos del viaje, las de siempre.
 */
export async function guardarSinLeer(tipo: TipoDeDocumento, refId: string, archivos: readonly File[], paraQuien?: readonly string[] | null): Promise<boolean> {
  const yoId = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id ?? 'yo'
  const guardados = await guardarArchivosDeReserva(tipo, refId, archivos, { yoId, para: paraQuien?.length ? [...paraQuien] : [yoId] })
  if (guardados > 0) avisarArriba(GUARDADO_SIN_LEER)
  return guardados > 0
}
export const GUARDADO_SIN_LEER = 'Guardado. No hemos podido leer los datos'

export function useReservasSubidas(tipo: TipoDeDocumento, refId: string) {
  const docs = useDocsDelViaje()
  const yo = useViajeCompartido((s) => s.gente.find((p) => p.esYo))
  const [pendientes, setPendientes] = useState<{ id: string; nombre: string; url: string }[]>([])
  const porGuardar = useRef(pendientes)
  porGuardar.current = pendientes
  const [aviso, setAviso] = useState<string | null>(null)
  const ref = refDeArchivos(refId)
  const guardados = refId ? docs.filter((d) => d.tipo === tipo && d.refId === ref && d.datos?.archivo) : []
  const lista: ReservaSubida[] = [
    ...guardados.map((d) => ({ id: d.clave, nombre: d.datos!.archivo!.nombre, url: d.datos!.archivo!.url, pendiente: false, puedoQuitar: !yo || d.subidoPor === yo.id || Boolean(yo.esAdmin) })),
    ...pendientes.filter((p) => !yaEstaElArchivo(guardados.map((d) => d.datos!.archivo!), p.url)).map((p) => ({ ...p, pendiente: true, puedoQuitar: true })),
  ]
  const anadir = async (archivos: readonly File[]) => {
    setAviso(null)
    // Lo elegido de golpe llega a veces como «el primero y sus acompañantes» (conCapturas).
    for (const f of await deUnoEnUno(archivos)) {
      const a = await archivoParaGuardar(f)
      if (!a) setAviso('Ese archivo pesa demasiado y no se guarda. Prueba con una captura.')
      else setPendientes((antes) => (yaEstaElArchivo(antes, a.url) ? antes : [...antes, { id: nuevaClaveDeArchivo(), ...a }]))
    }
  }
  const quitar = (id: string) => {
    if (porGuardar.current.some((p) => p.id === id)) return setPendientes((antes) => antes.filter((p) => p.id !== id))
    useDocumentosDeEntrada.getState().quitar(useSyncStore.getState().activeTripId, { tipo, refId: ref, clave: id })
  }
  /** `refDeLaReserva`: cuando la reserva es nueva y su id no se sabe hasta guardar. */
  const guardar = ({ yoId, para, refDeLaReserva = refId }: { yoId: string; para: string[]; refDeLaReserva?: string }) => {
    const tripId = useSyncStore.getState().activeTripId
    const destino = refDeArchivos(refDeLaReserva)
    const almacen = useDocumentosDeEntrada.getState()
    for (const p of porGuardar.current) almacen.poner(tripId, { tipo, refId: destino, clave: p.id, subidoPor: yoId, para, nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { nombre: p.nombre, url: p.url } } })
    almacen.cambiarPara(tripId, tipo, destino, para)
    porGuardar.current = []
    setPendientes([])
  }
  return { lista, aviso, anadir, quitar, guardar }
}

export type UsoDeReservasSubidas = ReturnType<typeof useReservasSubidas>

/**
 * La sección «La reserva»: una fila por archivo (miniatura, nombre, ojo y papelera) y «+ Subir otra reserva». `onElegir` recibe lo elegido (quien la usa lee los códigos y llama a `uso.anadir`);
 * sin él, solo se guardan. Sin archivos, pinta solo el botón.
 */
export function ReservasSubidas({ uso, onElegir, puedeAnadir = true, alQuitar, pregunta, leyendo = false }: { /** (V132f §2) La pregunta de la papelera de cada archivo. */ pregunta?: (a: ReservaSubida) => string; uso: UsoDeReservasSubidas; onElegir?: (archivos: File[]) => void; puedeAnadir?: boolean; /** En vez de quitar solo ese archivo (p. ej. el único, con un QR para todos). */ alQuitar?: (id: string) => void; leyendo?: boolean }) {
  const archivo = useRef<HTMLInputElement>(null)
  const [viendo, setViendo] = useState<string | null>(null)
  const visto = uso.lista.find((a) => a.id === viendo) ?? null
  return (
    <div className="flex flex-col gap-2.5" data-reservas-subidas={uso.lista.length}>
      {uso.lista.length > 0 && <TituloDeSeccionDeHoja datos="papel-reservas-subidas">La reserva</TituloDeSeccionDeHoja>}
      {uso.lista.map((a) => (
        <div key={a.id} className="flex items-center gap-2.5 px-3 py-2.5" data-reserva-subida={a.id} style={{ ...ESTILO_TARJETA, borderRadius: 16 }}>
          <MiniaturaDeDocumento url={a.url} titulo="la reserva" onVer={() => setViendo(a.id)} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>La reserva</span>
            <span className="truncate" style={{ font: "500 12.5px 'Geist'", color: 'rgba(28,34,48,.6)' }}>{a.nombre}</span>
          </span>
          <BotonesDeDocumento onVer={() => setViendo(a.id)} />
          {a.puedoQuitar && <PapeleraRoja onClick={() => (alQuitar ?? uso.quitar)(a.id)} pregunta={pregunta?.(a) ?? '¿Seguro que quieres quitar la reserva?'} boton="Sí, quitar" etiqueta="Quitar la reserva" que="la reserva" datos="archivo-de-reserva" atributos={{ 'data-quitar-reserva': '' }} />}
        </div>
      ))}
      {puedeAnadir && (
        <>
          <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" data-subir-otra-archivo="" onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void (onElegir ? onElegir(fs) : uso.anadir(fs)) }} />
          <button type="button" data-subir-otra-reserva disabled={leyendo} onClick={() => archivo.current?.click()} className="h-11 w-full rounded-full text-[13.5px] font-bold" style={BOTON_CLARO}>
            {leyendo ? 'Leyendo…' : '+ Subir otra reserva'}
          </button>
        </>
      )}
      {uso.aviso && <p role="status" className="m-0 text-[12.5px] leading-[1.4] text-text/65">{uso.aviso}</p>}
      {visto && <VisorDeDocumento url={visto.url} titulo="La reserva" onClose={() => setViendo(null)} />}
    </div>
  )
}
