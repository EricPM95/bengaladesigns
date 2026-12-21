// V111c: desde esta tanda, en el formulario del vuelo todos los campos con * son obligatorios (menos el precio). Las pruebas viejas que guardaban un vuelo solo con la hora
// llaman aquí antes de pulsar [Guardar el vuelo]: rellena, en cada lado que se pide, aerolínea, número de vuelo, «de dónde» y la hora del otro lado (solo lo que esté vacío).
//   await rellenarVuelo(ev, esp, ['ida', 'vuelta'])   // ev(js) evalúa en la página; esp(ms) espera
export async function rellenarVuelo(ev, esp, lados = [null]) {
  for (const lado of lados) {
    if (lado) {
      await ev(`(() => { document.querySelector('[data-mi-vuelo-lado="${lado}"]')?.click(); return true })()`)
      await esp(500)
    }
    await ev(`(() => {
      const poner = (sel, valor) => { const e = document.querySelector(sel); if (!e || (e.value ?? '').trim()) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, valor); e.dispatchEvent(new Event('input', { bubbles: true })); return true }
      for (const e of document.querySelectorAll('[role=dialog] input[data-vuelo-compania]')) if (!(e.value ?? '').trim()) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, 'Vueling'); e.dispatchEvent(new Event('input', { bubbles: true })) }
      for (const e of document.querySelectorAll('[role=dialog] input[data-vuelo-codigo]')) if (!(e.value ?? '').trim()) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, 'VY 6100'); e.dispatchEvent(new Event('input', { bubbles: true })) }
      poner('[data-mi-vuelo-otro-punto]', 'Barcelona (El Prat)')
      return true })()`)
    await esp(300)
    // Las horas que sigan vacías (menos «roma», que decide cada prueba): se abre la rueda y se toca el ✓ (guarda la hora que se ve).
    for (let k = 0; k < 6; k++) {
      const clave = await ev("(() => { const c = [...document.querySelectorAll('[role=dialog] [data-campo-de-hora][data-vacia=\"1\"]')].find((x) => x.getAttribute('data-campo-de-hora') !== 'roma'); return c ? c.getAttribute('data-campo-de-hora') : null })()")
      if (!clave) break
      await ev(`(() => { document.querySelector('[role=dialog] [data-campo-de-hora="${clave}"]')?.click(); return true })()`)
      await esp(600)
      await ev("(() => { document.querySelector('[data-hoja-de-hora-guardar]')?.click(); return true })()")
      await esp(500)
    }
  }
}
// Quita los asteriscos de los rótulos (las pruebas viejas comparan el texto sin «*»).
export const sinAsterisco = (t) => String(t ?? '').replace(/\s*\*/g, '')
