// (V130p §3) Las notas de trabajo de los datos («Precio sin confirmar», «Coordenadas…», la fuente de un horario, el teléfono metido en la dirección) nunca llegan a la app.
// Se quita la FRASE entera que la lleva; lo demás se queda igual.
const DE_TRABAJO = /sin confirmar|sin comprobar|wanderlog|lanzarote3|restaurant guru|coordenadas|tel[eé]fono|reseña/i

export function sinNotasDeTrabajo(texto) {
  const t = String(texto ?? '').trim()
  if (!t) return null
  // Una frase acaba en punto y espacio y mayúscula (así «Av. Marítima» o «Ctra. Teguise» solo se separan y se vuelven a juntar igual).
  const limpio = t.split(/(?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ0-9])/).filter((frase) => !DE_TRABAJO.test(frase)).join(' ').trim()
  return limpio || null
}
