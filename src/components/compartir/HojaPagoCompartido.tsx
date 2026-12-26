import { useState } from 'react'
import { useRouteStore } from '../../store/useRouteStore'
import { inicialDe, nombreDe, type Persona } from '../../store/useViajeCompartido'
import { ponerPagoCompartido } from '../../lib/cuentaPersonal'
import { esNino } from '../../lib/quienVa'
import { BotonHoja } from '../ui/Hoja'
import { HojaOpciones } from '../ui/HojaOpciones'
import { ESTILO_PREGUNTA, PersonasCuadradas } from '../ui/PersonasCuadradas'

const nombre = (p: Persona) => nombreDe(p) || inicialDe(p)

/** (V124g §2; Design «Presupuesto», 2C) «¿Con quién compartes gastos?»: las caras (quien ya comparte con otros, apagado) y [Guardar]. */
export function HojaPagoCompartido({ persona, gente, grupos, onCerrar }: { persona: Persona; gente: Persona[]; grupos: string[][]; onCerrar: () => void }) {
  const suyo = grupos.find((g) => g.includes(persona.id)) ?? []
  const [marcados, setMarcados] = useState<string[]>(suyo.filter((id) => id !== persona.id))
  const personas = gente
    .filter((p) => p.id !== persona.id)
    .map((p) => ({ id: p.id, nombre: nombre(p), nino: esNino(p as { edad?: number | null }), desactivada: grupos.some((g) => g.includes(p.id) && !g.includes(persona.id)) }))
  const guardar = () => {
    useRouteStore.getState().setPagoCompartido(ponerPagoCompartido(grupos, persona.id, marcados))
    onCerrar()
  }
  return (
    <HojaOpciones
      onCerrar={onCerrar}
      etiqueta={nombre(persona)}
      titulo="Pago compartido"
      datos="pago-compartido"
      z={95}
      cabecera={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={ESTILO_PREGUNTA}>¿Con quién compartes gastos?</span>
        <PersonasCuadradas
          etiqueta="¿Con quién compartes gastos?"
          personas={personas}
          marcados={marcados}
          onAlternar={(id) => setMarcados((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))}
          minimo={0}
          datos="pago-compartido"
        />
        </div>
      }
    >
      <span className="text-[13px] leading-[1.45] text-text/55">Todos vuestros gastos serán compartidos. Podéis cambiar cualquiera desde el presupuesto.</span>
      <BotonHoja tipo="principal" onClick={guardar} datos="guardar-pago-compartido">
        Guardar
      </BotonHoja>
    </HojaOpciones>
  )
}
