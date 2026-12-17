/**
 * (V106d, solo desarrollo) `window.__avisosNoCuadra.abrir('b' | 'c' | 'hora' | 'guardada')` pone la hoja «Revisa las horas» con datos de ejemplo (Design «Avisos al añadir una reserva» B y C) para verla y probarla sin tener que
 * escribir las horas en la rueda. No toca ninguna base de datos ni la ruta; `cerrar()` la quita.
 */
import { createRoot, type Root } from 'react-dom/client'
import { HojaRevisaLasHoras } from '../components/route/reservas/HojaRevisaLasHoras'
import type { RevisionDeHoras } from '../lib/revisarLasHoras'

const RESUMEN = { titulo: 'Tu tren a Florencia', cuando: 'Martes 22 · 19:30 → 18:15' }
const CASOS: Record<string, { revision: RevisionDeHoras; guardada?: boolean }> = {
  b: {
    revision: { caso: 'parada', texto: 'Tu tren a Florencia (19:30 a 21:15) coincide con tu visita a Trastevere (19:20).', otro: { tipo: 'dia', dayId: 'd', etiqueta: 'Ver el día' }, esta: 'Revisar el tren', resumen: { titulo: 'Tu tren a Florencia', cuando: 'Martes 22 · 19:30 → 21:15' }, cosas: [{ titulo: 'Coincide con Trastevere', detalle: 'Tu visita de las 19:20' }] },
  },
  c: {
    revision: {
      caso: 'parada',
      texto: 'Tu tren a Florencia: sale a las 19:30 y llega a las 18:15. Coincide con Trastevere. Coincide con la cena.',
      otro: { tipo: 'dia', dayId: 'd', etiqueta: 'Ver el día' },
      esta: 'Revisar el tren',
      resumen: RESUMEN,
      cosas: [
        { titulo: 'Llegas antes de salir', detalle: 'Sale a las 19:30 y llega a las 18:15' },
        { titulo: 'Coincide con Trastevere', detalle: 'Tu visita de las 19:20' },
        { titulo: 'Coincide con la cena', detalle: 'Tu cena de las 20:30' },
      ],
    },
  },
  hora: {
    revision: { caso: 'hora', texto: 'Tu tren a Florencia: sale a las 19:30 y llega a las 18:15.', otro: { tipo: 'hora', etiqueta: 'Revisar el tren' }, esta: 'Revisar el tren', resumen: RESUMEN, cosas: [{ titulo: 'Llegas antes de salir', detalle: 'Sale a las 19:30 y llega a las 18:15' }] },
  },
  guardada: {
    guardada: true,
    revision: { caso: 'reservas', texto: 'Tu Free Tour y tu entrada a los Museos coinciden. Revisa una de las dos reservas.', otro: { tipo: 'hora', etiqueta: 'Ver mis reservas' }, esta: 'Ver mis reservas', cosas: [{ titulo: 'Dos reservas a la vez', detalle: 'Tu Free Tour y tu entrada a los Museos coinciden. Revisa una de las dos reservas.' }] },
  },
}

let raiz: Root | null = null
let contenedor: HTMLDivElement | null = null
const cerrar = () => {
  raiz?.unmount()
  contenedor?.remove()
  raiz = null
  contenedor = null
}
;(window as unknown as { __avisosNoCuadra: unknown }).__avisosNoCuadra = {
  ids: Object.keys(CASOS),
  abrir: (id: string) => {
    cerrar()
    const caso = CASOS[id]
    if (!caso) return
    contenedor = document.createElement('div')
    document.body.appendChild(contenedor)
    raiz = createRoot(contenedor)
    raiz.render(<HojaRevisaLasHoras z={400} guardada={caso.guardada} revision={caso.revision} onCerrar={cerrar} onOtro={cerrar} onEsta={cerrar} onGuardarIgualmente={cerrar} />)
  },
  cerrar,
}
