// Prueba pura de lo que decide el texto tras el Visto (Tanda 8B3): nunca un texto que luego cambia, y sin respuesta, nada.
import { faltaDe, hojaSegunRespuesta, tiraDeParada } from '../../src/components/logros/visto/decidir.ts'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`${ok ? 'ok   ' : 'FALLA'} ${que}`)
}

// 1. Sin respuesta (el servidor tarda o no hay cobertura): ninguna hoja, ninguna falta, ningún texto.
debe(hojaSegunRespuesta(null, 'Coliseo') === null, 'sin respuesta no hay hoja («Guarda un recuerdo» no sale nunca antes de saber)')
debe(tiraDeParada(undefined, undefined) === undefined, 'sin respuesta ni servidor no hay tira de parada')

// 2. El Coliseo (con emblema): desde la PRIMERA respuesta es «Te espera una sorpresa», nunca «Guarda un recuerdo».
const coliseo = hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', hay_emblema: true, hay_pedazo: false, nuevos: [{ tipo: 'suma' }] }, 'Coliseo')
debe(coliseo?.tipo === 'oculto', 'Coliseo: la hoja es la del Emblema Oculto (aunque el Visto también gane un pedazo)')
// (V93d) Ya no hay tira debajo de la parada: lo que falta se apunta igual y se reclama desde la ficha o el resumen.
debe(faltaDe(coliseo.tipo) === 'sorpresa', 'Coliseo: lo que queda apuntado es la sorpresa, desde el primer momento')

// 3. La tira sale de la misma decisión que la hoja: nunca se contradicen.
for (const [r, tipo, falta] of [
  [{ cuenta: true, ubic: 'sin', hay_pedazo: true }, 'sin_ubicacion', 'pedazo'],
  // (V88, al día con la V66-6) «Guarda un recuerdo» solo en los sitios importantes (`es_importante`); en el resto, ninguna hoja.
  [{ cuenta: true, ubic: 'cerca', es_importante: true }, 'recuerdo', 'recuerdo'],
  [{ cuenta: false, motivo: 'lejos', hay_pedazo: true }, 'lejos', null],
]) {
  const h = hojaSegunRespuesta(r, 'Panteón')
  debe(h?.tipo === tipo && faltaDe(h.tipo) === falta, `${tipo}: hoja y tira coinciden (${falta ?? 'sin tira'})`)
}

// (V91 §5) Tras ganar una gema normal no sale ninguna hoja (ni la franja «Nueva gema»): directo a las pantallas grandes; tampoco la tira «Guarda un recuerdo» (V86h).
debe(hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', nuevos: [{ tipo: 'suma' }] }, 'Panteón') === null, 'ganado: con una gema normal no sale hoja (V91)')

// 4. Los textos llevan el nombre de LA parada marcada.
debe(hojaSegunRespuesta({ cuenta: false, motivo: 'lejos', hay_pedazo: true }, 'Panteón').mensaje === '¿Ya has estado hoy en el Panteón? Sube una foto que hiciste allí y gana tu gema.', 'lejos: «Parece que no estás en Panteón…»')
debe(hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', es_importante: true }, 'Coliseo (noche)').nombreSitio === 'Coliseo', 'el «(noche)» no sale en el nombre')
debe(hojaSegunRespuesta({ cuenta: true, ubic: 'cerca' }, 'Panteón') === null, 'un sitio que no es importante no enseña «Guarda un recuerdo» (V66-6)')

// 5. Si el servidor repite lo suyo, manda el servidor; el móvil no inventa.
debe(tiraDeParada('local', 'servidor') === 'servidor' && tiraDeParada('local', undefined) === 'local', 'manda el servidor; si no hay, lo decidido con el Visto')

// 6. El móvil no tiene catálogo de emblemas: sin hay_emblema en la respuesta, nunca sale la hoja oscura.
debe(hojaSegunRespuesta({ cuenta: true, ubic: 'cerca', es_importante: true }, 'Coliseo').tipo !== 'oculto', 'sin hay_emblema del servidor no se adivina el emblema')

console.log(fallos === 0 ? '\nVisto 8B3: 0 fallos' : `\nVisto 8B3: ${fallos} fallos`)
process.exit(fallos === 0 ? 0 : 1)
