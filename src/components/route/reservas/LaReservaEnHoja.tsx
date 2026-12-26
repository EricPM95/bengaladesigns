import { useState } from 'react'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { usePaseParaDocumentos } from '../../../lib/pago'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { useDocsDelViaje, verArchivo } from './CompartidoAlojCoche'
import type { TipoDeReservaComun } from '../../../lib/entradasPorPersona'

/**
 * (V123e §1) «La reserva» dentro de la hoja del hotel y del coche: el mismo bloque que «Las entradas». Leer la reserva es del pase (candado, como siempre); el archivo lo guarda la hoja al pulsar [Guardar].
 * Sin consultas propias: las filas de documentos del viaje, las de siempre.
 */
export function LaReservaEnHoja<T extends { leida: boolean; aviso?: string | null }>({ tipo, refId, leer, onLeida }: { tipo: TipoDeReservaComun; refId: string; leer: (archivo: File) => Promise<T>; onLeida: (leidos: T, archivo: File) => void }) {
  const sinPase = usePaseParaDocumentos() === 'sin'
  const docs = useDocsDelViaje()
  const guardado = docs.find((d) => d.tipo === tipo && d.refId === refId && d.clave === 'comun')?.datos?.archivo ?? null
  const [nuevo, setNuevo] = useState<string | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const nombre = nuevo ?? guardado?.nombre ?? null
  const alElegir = async (archivo: File) => {
    setLeyendo(true)
    setAviso(null)
    try {
      const leidos = await leer(archivo)
      // Límite del día, archivo grande o sin sesión: se enseña el texto del servidor y no se cambia nada.
      if (leidos.aviso && !leidos.leida) {
        setAviso(leidos.aviso)
        return
      }
      setNuevo(archivo.name.slice(0, 80) || 'Reserva')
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
        datos={`reserva-${tipo}`}
        accept="application/pdf,image/*"
        leyendo={leyendo}
        textoLeyendo="Leyendo tu reserva…"
        candado={sinPase}
        onPedir={() => {
          if (!sinPase) return true
          abrirAvisoPase(tipo === 'coche' ? 'documento_coche' : 'documento_alojamiento', {})
          return false
        }}
        onArchivo={(f: File) => void alElegir(f)}
        puesto={
          nombre
            ? (pedir: () => void) => ({
                texto: nombre,
                botones: (
                  <>
                    {!nuevo && guardado && (
                      <button type="button" data-ver-reserva onClick={() => verArchivo(guardado.url)} className="h-10 flex-none rounded-full px-4 text-[13.5px] font-bold" style={BOTON_CLARO}>
                        Ver
                      </button>
                    )}
                    <button type="button" data-cambiar-reserva onClick={pedir} className="h-10 flex-none rounded-full px-4 text-[13.5px] font-bold" style={BOTON_CLARO}>
                      Cambiar
                    </button>
                  </>
                ),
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
    </div>
  )
}
