import type { CSSProperties } from 'react'
import { nombreVisible } from '../../lib/nombrePersona'
import { inicialDe } from '../../store/useViajeCompartido'

/**
 * ELEGIR PERSONAS EN CUADRADOS (Tanda 10N10 §4; `Piezas/Vuelo Reservas` 05). Para ELEGIR a alguien («¿Para quién…?», «¿Quién lo ha pagado?», «Solo para algunos»): un cuadrado por persona con la inicial y el nombre;
 * azul oscuro con ✓ dorado si está marcada y blanco si no. Para ENSEÑAR quién es (sin elegir) se usa el redondo (`InicialDePersona`).
 *
 *   <PersonasCuadradas personas={[{id,nombre}]} marcados={ids} onAlternar={(id)=>…} grande datos="pagado" />
 *   `enLinea` (V116b, Design «Presupuesto» A): botones bajos con la inicial en un círculo y el nombre al lado.
 *   `grande`: cuadrados más altos (para «¿Quién lo ha pagado?»). `unica`: elegir uno solo (al tocar uno, se marca solo ese). `minimo`: cuántos tienen que quedar marcados (por defecto 1; 0 permite vaciar).
 */

const AZUL = '#1C2230'
const CLARO = '#FBF3E2'
const ORO = '#F3D88F'

/** La letra de las preguntas de las hojas: tinta azul de Design. */
export const ESTILO_PREGUNTA: CSSProperties = { font: "600 15px/1.25 'Geist'", color: AZUL }

export interface PersonaElegible {
  id: string
  nombre: string | null | undefined
  /** (V120b §3) «Niño» debajo del nombre. */
  nino?: boolean
  /** En gris y sin poder elegirlo (los niños en «¿Quién lo ha pagado?»). */
  desactivada?: boolean
  /** (V123d §2) Por qué no se puede marcar («Ya tiene su vuelo»): texto pequeño debajo del nombre, en gris. */
  nota?: string
}

export function PersonasCuadradas({
  personas,
  marcados,
  onAlternar,
  grande = false,
  enLinea = false,
  unica = false,
  minimo = 1,
  datos = 'personas',
  etiqueta,
}: {
  personas: PersonaElegible[]
  marcados: readonly string[]
  onAlternar: (id: string) => void
  grande?: boolean
  enLinea?: boolean
  unica?: boolean
  minimo?: number
  datos?: string
  etiqueta?: string
}) {
  const alto = enLinea ? 56 : grande ? 76 : 62
  const alternar = (id: string) => {
    if (unica) return onAlternar(id)
    // No se deja vacío más allá del mínimo.
    if (marcados.includes(id) && marcados.length <= minimo) return
    onAlternar(id)
  }
  return (
    <div role="group" aria-label={etiqueta} data-personas-cuadradas={datos} style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(Math.max(personas.length, 1), enLinea ? 2 : 3)}, minmax(0,1fr))`, gap: 8 }}>
      {personas.map((p) => {
        const marcada = marcados.includes(p.id)
        const nombre = nombreVisible(p.nombre ?? '') || 'Alguien'
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={marcada}
            data-persona-cuadrada={p.id}
            data-elegida={marcada ? '1' : '0'}
            disabled={p.desactivada || Boolean(p.nota)}
            data-con-nota={p.nota ? '1' : undefined}
            data-nino={p.nino ? '1' : undefined}
            onClick={() => alternar(p.id)}
            style={{
              opacity: p.desactivada || p.nota ? 0.45 : 1,
              position: 'relative',
              height: alto,
              minWidth: 0,
              borderRadius: 16,
              display: 'flex',
              flexDirection: enLinea ? 'row' : 'column',
              alignItems: 'center',
              justifyContent: enLinea ? 'flex-start' : 'center',
              gap: enLinea ? 8 : 4,
              padding: enLinea ? '0 10px' : undefined,
              background: marcada ? AZUL : '#FFFDF8',
              color: marcada ? CLARO : AZUL,
              border: `1px solid ${marcada ? AZUL : 'rgba(28,34,48,.14)'}`,
              cursor: p.desactivada || p.nota ? 'default' : 'pointer',
              transition: 'background .15s,color .15s',
            }}
          >
            {marcada && (
              <svg aria-hidden="true" data-persona-marca width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={ORO} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', top: 7, right: 8 }}>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
            <span aria-hidden="true" style={{ font: `400 ${enLinea ? 16 : grande ? 26 : 22}px/1 'Instrument Serif',serif`, color: marcada ? ORO : 'rgba(28,34,48,.7)', ...(enLinea ? { flex: 'none', width: 34, height: 34, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', border: marcada ? `1.5px solid ${CLARO}` : 'none', background: marcada ? 'transparent' : '#F1E8D6' } : null) }}>
              {inicialDe({ nombre, inicial: null })}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: enLinea ? 'flex-start' : 'center', gap: 2, minWidth: 0, maxWidth: '100%' }}>
              <span style={{ font: "600 13px/1.1 'Geist'", maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: enLinea ? 0 : '0 6px' }}>{nombre}</span>
              {p.nota && (
                <span data-nota-persona style={{ font: "600 9.5px/1.15 'Geist'", color: AZUL, textAlign: enLinea ? 'left' : 'center' }}>
                  {p.nota}
                </span>
              )}
              {p.nino && (
                <span data-etiqueta-nino style={{ font: "600 9.5px/1 'Geist'", color: marcada ? ORO : '#8A6420' }}>
                  Niño
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
