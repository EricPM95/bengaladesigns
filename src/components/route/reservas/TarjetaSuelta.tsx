import { HojaOpciones, OpcionTarjeta } from '../../ui/HojaOpciones'
import { nombreVisible } from '../../../lib/nombrePersona'
import { nombreDePila } from '../../../lib/billetesDelGrupo'
import type { Persona } from '../../../store/useViajeCompartido'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { CaraDePersona } from '../../compartir/CarasDelViaje'
import { useFotosDePerfil } from '../../../hooks/useFotosDePerfil'

/** (V129y §3) Las palabras de una tarjeta que no es de nadie del viaje, entre las varias de un archivo. `fuera`: cuántas no cuadraban; `nombre`, el de la que se pregunta ahora. */
export function textoDeTarjetaSuelta(total: number, fuera: number, nombre: string | null): { titulo: string; gris: string } {
  const de = nombre ? `de ${nombre.toLocaleUpperCase('es-ES')}` : 'sin nombre'
  if (fuera === 1) return { titulo: `De las ${total} tarjetas, una es ${de}${nombre ? ', que no está en el viaje.' : '.'}`, gris: '¿De quién es?' }
  return { titulo: `De las ${total} tarjetas, ${fuera} no son de nadie del viaje`, gris: `Esta es ${de}. ¿De quién es?` }
}

/** (V129y §3) Una pregunta por cada tarjeta suelta: [Elegir a alguien del viaje] › la lista, o [Subir otra]. Sin consultas. */
export function HojaTarjetaSuelta({ total, fuera, nombre, eligiendo, gente, onElegir, onPersona, onSubirOtra, onClose }: {
  total: number
  fuera: number
  nombre: string | null
  eligiendo: boolean
  gente: readonly Persona[]
  onElegir: () => void
  onPersona: (id: string) => void
  onSubirOtra: () => void
  onClose: () => void
}) {
  const t = textoDeTarjetaSuelta(total, fuera, nombre)
  // Las fotos de las caras: solo con la lista abierta (una firma por persona con foto, ≈ 1 KB).
  const fotos = useFotosDePerfil(eligiendo ? gente.map((p) => p.foto) : [])
  if (!eligiendo) return <HojaPapelNoCuadra datos="tarjeta-suelta" titulo={t.titulo} gris={t.gris} principal={{ texto: 'Elegir a alguien del viaje', onClick: onElegir }} secundario={{ texto: 'Subir otra', onClick: onSubirOtra }} onClose={onClose} />
  return (
    <HojaOpciones titulo="¿De quién es?" onCerrar={onClose} z={126} datos="tarjeta-de-quien">
      {gente.map((p) => (
        <OpcionTarjeta key={p.id} sinCirculo icono={<CaraDePersona persona={p} tam={40} foto={p.foto ? (fotos[p.foto] ?? null) : null} />} titulo={p.esYo ? 'TÚ' : nombreVisible(nombreDePila(p)) || 'Alguien'} onClick={() => onPersona(p.id)} atributos={{ 'data-tarjeta-para': p.id }} />
      ))}
    </HojaOpciones>
  )
}
