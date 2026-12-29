import type { CSSProperties } from 'react'
import { nombreVisible } from '../../lib/nombrePersona'
import { inicialDe, useViajeCompartido } from '../../store/useViajeCompartido'
import { tonoDePersona } from '../../lib/ninos'

/**
 * ELEGIR PERSONAS (Tanda 10N10 §4; (V124a §4, Design «Las caras · estilo nuevo») tres estados). Para ELEGIR a alguien («¿Quién va?», «¿Quién lo ha pagado?», «¿A quién cubre?», «Solo para algunos»):
 * una tarjeta por persona con su inicial y su nombre, SIEMPRE de dos en dos. Marcada: blanca, borde dorado y ✓ dorado. Sin marcar: blanca, borde fino y círculo vacío. Bloqueada: gris, no se puede elegir.
 * Para ENSEÑAR quién es (sin elegir) se usa el redondo (`InicialDePersona`).
 *
 *   <PersonasCuadradas personas={[{id,nombre}]} marcados={ids} onAlternar={(id)=>…} datos="pagado" />
 *   `grande`: tarjetas algo más altas. `unica`: elegir uno solo. `minimo`: cuántos tienen que quedar marcados (por defecto 1; 0 permite vaciar).
 *   (`enLinea` ya no cambia nada: todas van en línea; se deja para no tocar a quien la usa.)
 */

const AZUL = '#1C2230'
const BORDE_ORO = '#B58A2E'
const GRIS = 'rgba(28,34,48,.45)'

/** La letra de las preguntas de las hojas: tinta azul de Design. */
export const ESTILO_PREGUNTA: CSSProperties = { font: "600 15px/1.25 'Geist'", color: AZUL }

export interface PersonaElegible {
  id: string
  nombre: string | null | undefined
  /** (V130h) La inicial de la cara, si el nombre que se enseña no es el suyo («TÚ»). */
  inicial?: string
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
  const gente = useViajeCompartido((s) => s.gente)
  const alternar = (id: string) => {
    if (unica) return onAlternar(id)
    // No se deja vacío más allá del mínimo.
    if (marcados.includes(id) && marcados.length <= minimo) return
    onAlternar(id)
  }
  return (
    <div role="group" aria-label={etiqueta} data-personas-cuadradas={datos} style={{ display: 'grid', gridTemplateColumns: `repeat(${personas.length > 1 ? 2 : 1}, minmax(0,1fr))`, gap: 8 }}>
      {personas.map((p) => {
        const bloqueada = Boolean(p.desactivada || p.nota)
        const marcada = marcados.includes(p.id)
        const nombre = nombreVisible(p.nombre ?? '') || 'Alguien'
        const conOro = marcada && !bloqueada
        // (V130g §1) Cada persona con SU color, el mismo que en toda la app.
        const quien = gente.find((g) => g.id === p.id) ?? { id: p.id, nombre: p.nombre ?? nombre }
        const tono = tonoDePersona(quien)
        const esBebe = 'edad' in quien && quien.edad != null && quien.edad < 2
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={marcada}
            data-persona-cuadrada={p.id}
            data-elegida={marcada ? '1' : '0'}
            disabled={bloqueada}
            data-bloqueada={bloqueada ? '1' : undefined}
            data-con-nota={p.nota ? '1' : undefined}
            data-nino={p.nino ? '1' : undefined}
            onClick={() => alternar(p.id)}
            style={{
              position: 'relative',
              minHeight: grande ? 64 : 58,
              minWidth: 0,
              borderRadius: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              // El hueco de la derecha es el de la marca redonda de arriba: el nombre nunca queda debajo.
              padding: bloqueada ? '7px 10px' : '7px 22px 7px 10px',
              textAlign: 'left',
              background: bloqueada ? '#ECE9E2' : '#FFFDF8',
              color: bloqueada ? GRIS : AZUL,
              border: conOro ? `1.5px solid ${BORDE_ORO}` : '1px solid rgba(28,34,48,.14)',
              cursor: bloqueada ? 'default' : 'pointer',
              transition: 'border-color .15s',
            }}
          >
            {!bloqueada && (
              <span aria-hidden="true" data-persona-marca={marcada ? '' : undefined} data-persona-circulo={marcada ? undefined : ''} style={{ position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: marcada ? 'linear-gradient(145deg,#E9C77A,#B58A2E)' : 'transparent', border: marcada ? 'none' : '1.5px solid rgba(28,34,48,.25)' }}>
                {marcada && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#FFFDF8" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                )}
              </span>
            )}
            <span aria-hidden="true" style={{ flex: 'none', width: 32, height: 32, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', font: "400 16px/1 'Instrument Serif',serif", border: conOro ? `1.5px solid ${BORDE_ORO}` : '1.5px solid transparent', background: bloqueada ? '#DEDAD1' : tono.fondo, color: bloqueada ? GRIS : tono.texto }}>
              {p.inicial ?? inicialDe({ id: p.id, nombre, inicial: null })}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, minWidth: 0 }}>
              <span style={{ font: "600 13px/1.15 'Geist'", overflowWrap: 'anywhere' }}>{nombre}</span>
              {p.nota && (
                <span data-nota-persona style={{ font: "600 9.5px/1.15 'Geist'" }}>
                  {p.nota}
                </span>
              )}
              {p.nino && (
                <span data-etiqueta-nino style={{ font: "600 9.5px/1 'Geist'", color: bloqueada ? GRIS : '#8A6420' }}>
                  {esBebe ? 'Bebé' : 'Niño'}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
