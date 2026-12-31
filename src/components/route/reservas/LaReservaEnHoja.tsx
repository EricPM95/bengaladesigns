import { quitarLaGemela } from './CompartidoAlojCoche'
import { useState } from 'react'
import type { BloqueDeSubida } from '../../../lib/subirReserva'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { archivoParaGuardar, useDocsDelViaje } from './CompartidoAlojCoche'
import { BotonesDeDocumento, MiniaturaDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'
import { PapeleraRoja } from './BotonesDeReserva'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { tambienAlDeshacer } from '../../../store/useAddFlowStore'
import type { TipoDeReservaComun } from '../../../lib/entradasPorPersona'

/**
 * (V123e §1) «La reserva» dentro de la hoja del hotel y del coche: el mismo bloque que «Las entradas». Leer la reserva es del pase (candado, como siempre); el archivo lo guarda la hoja al pulsar [Guardar].
 * Sin consultas propias: las filas de documentos del viaje, las de siempre.
 */
export function LaReservaEnHoja<T extends { leida: boolean; aviso?: string | null }>({ tipo, refId, leer, onLeida, onQuitar, subirYa, bloque }: { /** (V133d §2) El bloque de esta puerta, si no es el del tipo (un tren dentro de «Llegada y vuelta»). */ bloque?: BloqueDeSubida; /** (V129o ampliación) El vuelo, tren, bus y ferry: se encarga de guardar (y, con pase, de rellenar la hoja) en el momento; sin archivo pendiente. */ subirYa?: (archivo: File) => void; tipo: TipoDeReservaComun | 'vuelo'; refId: string; leer: (archivo: File) => Promise<T>; onLeida: (leidos: T, archivo: File) => void; /** (V129o) Olvida el archivo pendiente de guardar; devuelve cómo recuperarlo. */ onQuitar?: () => () => void }) {
  const sinPase = usePaseParaDocumentos() !== 'con'
  const docs = useDocsDelViaje()
  const guardado = docs.find((d) => d.tipo === tipo && d.refId === refId && d.clave === 'comun')?.datos?.archivo ?? null
  const [nuevo, setNuevo] = useState<{ nombre: string; url: string | null } | null>(null)
  const [viendo, setViendo] = useState(false)
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const nombre = nuevo?.nombre ?? guardado?.nombre ?? null
  const url = nuevo ? nuevo.url : (guardado?.url ?? null)
  /** La papelera quita lo que se ve: el archivo recién elegido y el guardado. [Deshacer] los devuelve. */
  const quitar = () => {
    const antes = nuevo
    const volver = onQuitar?.()
    const volverLaGemela = tipo === 'vuelo' ? quitarLaGemela(refId) : null
    setNuevo(null)
    if (guardado) useDocumentosDeEntrada.getState().quitar(useSyncStore.getState().activeTripId, { tipo, refId, clave: 'comun' })
    tambienAlDeshacer(() => {
      setNuevo(antes)
      volver?.()
      volverLaGemela?.()
    })
  }
  const alElegir = async (archivo: File) => {
    if (subirYa) return subirYa(archivo)
    setLeyendo(true)
    setAviso(null)
    try {
      // (V125f §1) Guardar el papel es gratis: sin pase no se lee (eso es [Subir reserva]), solo se guarda.
      const leidos = sinPase ? ({ leida: false } as T) : await leer(archivo)
      // Límite del día, archivo grande o sin sesión: se enseña el texto del servidor y no se cambia nada.
      if (leidos.aviso && !leidos.leida) {
        setAviso(leidos.aviso)
        return
      }
      setNuevo({ nombre: archivo.name.slice(0, 80) || 'Reserva', url: (await archivoParaGuardar(archivo))?.url ?? null })
      onLeida(leidos, archivo)
    } finally {
      setLeyendo(false)
    }
  }
  return (
    <div className="mt-4" data-la-reserva={tipo}>
      <BloqueSubirPapel
        titulo="La reserva"
        seccion
        bloque={bloque ?? (tipo as BloqueDeSubida)}
        varios
        datos={`reserva-${tipo}`}
        accept="application/pdf,image/*"
        leyendo={leyendo}
        textoLeyendo={sinPase ? 'Guardando…' : 'Leyendo tu reserva…'}
        onArchivo={(f: File) => void alElegir(f)}
        puesto={
          nombre
            ? () => ({
                miniatura: url ? <MiniaturaDeDocumento url={url} titulo="la reserva" onVer={() => setViendo(true)} /> : undefined,
                texto: nombre,
                botones: url ? <BotonesDeDocumento onVer={() => setViendo(true)} quitar={{ onQuitar: quitar, que: 'la reserva', datos: 'archivo-de-reserva', atributos: { 'data-quitar-reserva': '' } }} /> : <PapeleraRoja onClick={quitar} etiqueta="Quitar la reserva" que="la reserva" datos="archivo-de-reserva" atributos={{ 'data-quitar-reserva': '' }} />,
              })
            : null
        }
      >
        {aviso && (
          <p role="status" data-la-reserva-error className="px-1 text-center text-[12.5px] leading-snug text-accent-red">
            {aviso}
          </p>
        )}
      </BloqueSubirPapel>
      {viendo && url && <VisorDeDocumento url={url} titulo="La reserva" onClose={() => setViendo(false)} />}
    </div>
  )
}
