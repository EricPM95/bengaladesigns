/**
 * (V106d, solo desarrollo) `window.__avisosNoCuadra.abrir('b' | 'c' | 'hora' | 'guardada')` pone la hoja «Revisa las horas» con datos de ejemplo (Design «Avisos al añadir una reserva» B y C) para verla y probarla sin tener que
 * escribir las horas en la rueda. No toca ninguna base de datos ni la ruta; `cerrar()` la quita.
 */
import { createRoot, type Root } from 'react-dom/client'
import { HojaRevisaLasHoras } from '../components/route/reservas/HojaRevisaLasHoras'
import type { LineaDeTiempo, RevisionDeHoras } from '../lib/revisarLasHoras'

const RESUMEN = { titulo: 'Tu tren a Florencia', cuando: 'Martes 22 · 19:30 → 18:15' }
const LINEA_T: LineaDeTiempo = { dia: 'LUNES 21', estado: 'No cuadra', desde: 480, hasta: 720, marcas: [{ min: 555, hora: '09:15', tipo: 'entrada', oscura: true }, { min: 675, hora: '11:15', tipo: 'vuelo', oscura: false }], tramos: [{ desde: 555, hasta: 675, tono: 'naranja', texto: '2 h antes de aterrizar' }], leyenda: ['Entrada del Coliseo', 'Aterrizas'], pregunta: '¿Qué quieres cambiar?', botones: ['El vuelo', 'La entrada'] }
const LINEA_T2: LineaDeTiempo = { dia: 'LUNES 21', estado: 'Coinciden', desde: 660, hasta: 900, marcas: [{ min: 735, hora: '12:15', tipo: 'entrada', oscura: true }, { min: 825, hora: '13:45', tipo: 'entrada', oscura: false }], tramos: [{ desde: 735, hasta: 810, tono: 'noche', texto: 'Visita ~1 h 15' }, { desde: 810, hasta: 850, tono: 'naranja', texto: '+ 40 min de trayecto' }], leyenda: ['Coliseo', 'Museos Vaticanos'], pregunta: '¿Qué entrada quieres cambiar?', botones: ['Los Museos', 'El Coliseo'] }
const CASOS: Record<string, { revision: RevisionDeHoras; guardada?: boolean }> = {
  t: { revision: { caso: 'vuelo', texto: 'Tu vuelo aterriza a las 11:15 y tu entrada del Coliseo es a las 09:15 del mismo día.', otro: { tipo: 'hora', etiqueta: 'Revisar el vuelo' }, esta: 'Revisar la entrada', cosas: [{ titulo: 'Es antes de tu llegada', detalle: 'Aterrizas a las 11:15 y es a las 09:15' }], linea: LINEA_T } },
  t2: { revision: { caso: 'reservas', texto: 'Tu entrada de los Museos coincide con tu entrada del Coliseo.', otro: { tipo: 'hora', etiqueta: 'Revisar la otra entrada' }, esta: 'Revisar esta entrada', cosas: [{ titulo: 'Coincide con tu entrada del Coliseo', detalle: 'Tu entrada del Coliseo es a las 12:15' }], linea: LINEA_T2 } },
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
  /** (V111d) Pone la hoja con una revisión que ya viene calculada (la de `revisarLasHoras` con la ruta y las reservas de verdad). */
  abrirRevision: (revision: RevisionDeHoras, guardada = false) => {
    cerrar()
    contenedor = document.createElement('div')
    document.body.appendChild(contenedor)
    raiz = createRoot(contenedor)
    raiz.render(<HojaRevisaLasHoras z={400} guardada={guardada} revision={revision} onCerrar={cerrar} onOtro={cerrar} onEsta={cerrar} onGuardarIgualmente={cerrar} />)
  },
  cerrar,
}
