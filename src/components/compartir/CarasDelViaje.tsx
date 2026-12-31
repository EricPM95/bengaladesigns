import { useFotosDePerfil } from '../../hooks/useFotosDePerfil'
import { FotoEncuadrada } from '../ui/FotoEncuadrada'
import { inicialDe, type Persona } from '../../store/useViajeCompartido'
import { tonoDePersona } from '../../lib/ninos'

/** El círculo de una persona: su foto, o su inicial (Tanda 10N §4a: «E A L M»). */
// (V130g §1) El color sale de la persona (`tonoDePersona`), no de `tono` (su posición en la lista), que ya no se usa.
export function CaraDePersona({ persona, tam = 28, foto = null, borde = '#FFFDF8' }: { persona: Persona; tam?: number; tono?: number; foto?: string | null; borde?: string }) {
  const t = tonoDePersona(persona)
  return (
    <span
      data-cara-persona={persona.id}
      aria-hidden="true"
      style={{
        width: tam,
        height: tam,
        borderRadius: '50%',
        flex: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        background: t.fondo,
        color: t.texto,
        font: `600 ${Math.round(tam * 0.43)}px/1 'Geist'`,
        boxShadow: `0 0 0 2px ${borde}`,
      }}
    >
      {/* (V132d §3) La inicial está siempre; la foto la tapa cuando llega (nunca un círculo en blanco esperando). */}
      {inicialDe(persona)}
      {foto && <FotoEncuadrada src={foto} encuadre={persona.encuadre ?? null} datos="cara" />}
    </span>
  )
}

/** Las caras del viaje, solapadas: las iniciales en círculo («E A L M»). Si hay más de `max`, solo salen las primeras. */
export function CarasDelViaje({ personas, max = 4, tam = 28, borde }: { personas: Persona[]; max?: number; tam?: number; borde?: string }) {
  const visibles = personas.slice(0, max)
  const fotos = useFotosDePerfil(visibles.map((p) => p.foto))
  return (
    <span data-caras-del-viaje style={{ display: 'inline-flex', alignItems: 'center' }}>
      {visibles.map((p, i) => (
        <span key={p.id} style={{ marginLeft: i === 0 ? 0 : -tam * 0.28, zIndex: visibles.length - i, display: 'inline-flex' }}>
          <CaraDePersona persona={p} tam={tam} tono={i} foto={p.foto ? (fotos[p.foto] ?? null) : null} borde={borde} />
        </span>
      ))}
    </span>
  )
}
