import { useEffect, useRef, useState } from 'react'
import type { BloqueDeSubida } from '../../../lib/subirReserva'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { PapeleraRoja } from './BotonesDeReserva'
import { BotonesDeDocumento, MiniaturaDeDocumento, VisorDeDocumento } from './DocumentoDeReserva'
import { tambienAlDeshacer } from '../../../store/useAddFlowStore'

/**
 * (V124a §3) EL PAPEL DE UNA RESERVA DENTRO DE SU HOJA (tren, autobús, ferry y «otra»): el mismo bloque de subir de toda la app (`BloqueSubirPapel`). El código se saca en el móvil, GRATIS y sin IA.
 * Nada se guarda hasta pulsar [Guardar] en la hoja. CONSULTAS A SUPABASE: ninguna.
 */
export function PapelDeLaReserva({ titulo, codigo, onPoner, datos, onArchivo, inicial = null }: { /** (V132h §1) El archivo ya elegido fuera (HOY): se lee al abrirse la hoja. */ inicial?: File | null; titulo: string; codigo: CodigoDelBillete | null; onPoner: (c: CodigoDelBillete | null) => void; datos: string; /** (V132e §1) El archivo subido, por si hay que repartir sus billetes por persona. */ onArchivo?: (f: File) => void }) {
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [viendo, setViendo] = useState(false)
  const foto = codigo?.tarjeta ?? codigo?.imagen ?? codigo?.dibujo ?? null
  const leer = async (f: File) => {
    setLeyendo(true)
    setAviso(null)
    const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const r = await leerTarjetaEnElMovil(f)
    setLeyendo(false)
    if (!r) return setAviso('No hemos podido abrir ese archivo. Prueba con una captura.')
    if (!r.conCodigo) setAviso('No hemos encontrado el código: se guarda el archivo entero.')
    onPoner({ ...r.codigo, archivo: f.name.slice(0, 80) })
    onArchivo?.(f)
  }
  const leido = useRef(false)
  useEffect(() => {
    if (!inicial || leido.current) return
    leido.current = true
    void leer(inicial)
  }, [inicial])
  const que = titulo === 'La reserva' ? 'la reserva' : titulo.charAt(0).toLowerCase() + titulo.slice(1)
  const quitar = () => {
    const antes = codigo
    onPoner(null)
    tambienAlDeshacer(() => onPoner(antes))
  }
  const atributos = { 'data-papel-quitar': '' }
  return (
    <div className="flex flex-col gap-2" data-papel-de-la-reserva={datos}>
      <BloqueSubirPapel
        titulo={titulo}
        seccion
        bloque={datos.replace('extra-', '') as BloqueDeSubida}
        datos={datos}
        leyendo={leyendo}
        textoLeyendo="Leyendo el código…"
        onArchivo={(f) => void leer(f)}
        atributosArchivo={{ 'data-papel-archivo': '' }}
        atributosAnadir={{ 'data-papel-anadir': '' }}
        puesto={codigo ? () => ({
          miniatura: foto ? <MiniaturaDeDocumento url={foto} titulo={que} onVer={() => setViendo(true)} /> : undefined,
          texto: <span className="truncate">{codigo.archivo || 'Guardado'}</span>,
          botones: foto ? <BotonesDeDocumento onVer={() => setViendo(true)} quitar={{ onQuitar: quitar, que, datos: 'papel', atributos }} /> : <PapeleraRoja onClick={quitar} etiqueta={`Quitar ${que}`} que={que} datos="papel" atributos={atributos} />,
        }) : null}
      >
        {aviso && <p role="status" className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      </BloqueSubirPapel>
      {viendo && foto && <VisorDeDocumento url={foto} titulo={titulo} onClose={() => setViendo(false)} />}
    </div>
  )
}
