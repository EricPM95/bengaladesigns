// (V130d) El último día: con pase se prepara solo al poner la vuelta; la tarjeta «a tu manera» con y sin pase; «Lo que te quedó por ver».
//   APP_URL=http://localhost:5173 [CAPTURAS=<carpeta>] [SOLO=1] node scripts/destino/pruebaV130d.mjs
import { abrirViaje, R } from './_montajeV84.mjs'
import { relojEn } from './_relojEn.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).replace(/\s+/g, ' ').slice(0, 320)}`)
}
const CAPTURAS = process.env.CAPTURAS
const RUTA = (version) => `/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=${version}`

for (const lanza of (process.env.SOLO ? [false] : [false, true])) for (const conPase of (process.env.SOLO ? [true] : [true, false])) {
  const { a, ev } = await abrirViaje(lanza, { rutaApp: RUTA(conPase ? 'pago' : 'gratis'), antes: relojEn(lanza ? '2026-11-01' : '2026-10-10') })
  const D = `${lanza ? 'Lanzarote' : 'Roma'}_${conPase ? 'conpase' : 'sinpase'}`
  const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${D}_${n}.jpg`, 80))
  const clic = async (sel) => { const ok = await a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetParent) ?? document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`); await a.esp(900); return ok }
  try {
    for (const manual of [false, true]) {
      console.log(` ${D} · ${manual ? 'la hago yo' : 'nuestra ruta'}`)
      // El viaje, con un último día de vuelta VACÍO y sin vuelo todavía.
      const info = await ev(`(async () => { const st = ${R}; const r = JSON.parse(window.__base); ${manual ? "r.planMode = 'manual';" : ''}
        let u = r.days.find((d) => d.isReturnLeg)
        if (!u) { u = r.days[r.days.length - 1]; u.isReturnLeg = true }
        u.stops = []; u.meals = []; u.spareStops = []; r.departureFlightTime = ''; r.planVuelta = null
        // Un sitio dejado en pendientes, para la hoja.
        const otro = r.days.find((d) => !d.isReturnLeg && d.stops.length > 3)
        const dejado = otro.stops.filter((s) => !s.isArrival && !s.isBreak && !s.isNightExperience && !s.passThrough).pop()
        otro.stops = otro.stops.filter((s) => s !== dejado); otro.spareStops = [{ ...dejado, puestaPorTi: true }]
        st.setState({ route: r, reservations: [], screen: 'route' })
        return { ultimo: u.id, numero: u.dayNumber, dejado: dejado.name, otros: JSON.stringify(r.days.filter((d) => d.id !== u.id).map((d) => d.stops.map((s) => s.name))) } })()`)
      await a.esp(1000)
      await ev(`(async () => { const st = ${R}; st.setState((s) => ({ route: { ...s.route, departureFlightTime: '18:05', departurePointId: s.route.departurePointId ?? null } })); await (await import('/src/lib/adaptarVuelos.ts')).alCambiarElVuelo({ que: 'hora', mitad: 'departure' }); return true })()`)
      await a.esp(2500)
      const despues = await ev(`(() => { const r = null; return true })()`) && await ev(`(async () => { const r = ${R}.getState().route; const u = r.days.find((d) => d.id === '${info.ultimo}'); return { paradas: u.stops.filter((s) => !s.isArrival && !s.isBreak).map((s) => s.name), otros: JSON.stringify(r.days.filter((d) => d.id !== u.id).map((d) => d.stops.map((s) => s.name))), aviso: document.body.innerText.includes('Hemos preparado tu último día'), pregunta: /¿Adaptamos tus días/.test(document.body.innerText) } })()`)
      if (conPase) {
        debe(despues.paradas.length > 0, `con pase el último día se prepara solo: ${despues.paradas.join(' · ')}`)
        debe(despues.aviso, 'aviso arriba «Hemos preparado tu último día»')
        debe(despues.paradas.every((n) => !despues.otros.includes(JSON.stringify(n))), 'no repite nada de otros días')
      } else {
        debe(despues.paradas.length === 0, `sin pase el último día se queda vacío: ${despues.paradas.join(' · ')}`)
        debe(!despues.aviso, 'sin aviso')
      }
      // La tarjeta, con el día vacío.
      await ev(`(async () => { const st = ${R}; st.setState((s) => ({ route: { ...s.route, days: s.route.days.map((d) => (d.id === '${info.ultimo}' && !${conPase} ? d : d)) } })); st.getState().setMode('days'); st.getState().setActiveDayId(null); return true })()`)
      await ev(`(async () => { (await import('/src/store/useReorganizarStore.ts')).useReorganizarStore.getState().cerrarVuelos(); [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => x.innerText.includes('Días'))?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(async () => { ${R}.getState().setActiveDayId('${info.ultimo}'); return true })()`)
      await a.esp(3500)
      await ev(`(() => { document.querySelector('[data-ultimo-dia-manera]')?.scrollIntoView({ block: 'center' }); return true })()`)
      await a.esp(500)
      const card = await ev(`(() => { const t = document.querySelector('[data-tarjeta-ultimo-dia]'); if (!t) return null; return { version: t.getAttribute('data-tarjeta-ultimo-dia'), texto: t.innerText.replace(/\\n+/g, ' | '), manera: Boolean(t.querySelector('[data-ultimo-dia-manera]')), bloque: Boolean(t.querySelector('[data-ultimo-dia-pase-bloque]')), explorar: Boolean(t.querySelector('[data-ultimo-dia=explorar]')) } })()`)
      debe(card?.manera && /¿Te queda algo por ver\?/.test(card.texto) && /Lo que te quedó por ver/.test(card.texto) && !card.explorar, `la tarjeta «a tu manera»: ${card?.texto}`)
      debe(card && /Para llegar con 2 horas de margen, el día es tuyo hasta las \d\d:\d\d\./.test(card.texto), 'la frase nueva con la hora del viaje')
      debe(card && card.bloque === !conPase, `el bloque azul del pase, ${conPase ? 'no sale' : 'sale'}`)
      await foto(manual ? 'tarjeta_amano' : 'tarjeta')
      // La hoja.
      const antes = await ev(`${R}.getState().route.days.find((d) => d.id === '${info.ultimo}').stops.length`)
      debe(await clic('[data-ultimo-dia="quedo"]'), 'se abre «Lo que te quedó por ver»')
      await a.esp(3000)
      const hoja = await ev(`(() => { const h = document.querySelector('[data-hoja="lo-que-quedo"]'); if (!h) return null; return { marmol: Boolean(h.querySelector('.hoja-marmol')), texto: h.innerText.replace(/\\n+/g, ' | '), filas: h.querySelectorAll('[data-lo-que-quedo-fila]').length } })()`)
      debe(hoja?.marmol && /Tienes hasta las \d\d:\d\d/.test(hoja.texto) && hoja.filas >= 1 && hoja.filas <= 5, `la hoja, ${hoja?.filas} sitios: ${hoja?.texto}`)
      debe(hoja?.texto.includes('Lo dejaste en pendientes'), `sale lo dejado en pendientes (${info.dejado})`)
      await foto(manual ? 'hoja_amano' : 'hoja')
      debe(await clic('[data-hoja="lo-que-quedo"] [data-lo-que-quedo-anadir]'), 'se toca [+]')
      const tras = await ev(`(() => ({ marca: Boolean(document.querySelector('[data-lo-que-quedo-anadido]')), filas: document.querySelectorAll('[data-lo-que-quedo-fila]').length }))()`)
      const ahora = await ev(`${R}.getState().route.days.find((d) => d.id === '${info.ultimo}').stops.length`)
      debe(tras.marca && tras.filas === hoja?.filas && ahora === antes + 1, `«✓ Añadido» y entra en el último día (${antes} → ${ahora})`)
      debe(await ev(`(() => { const r = null; return true })()`) && (await ev(`(async () => !${R}.getState().route.days.some((d) => (d.spareStops ?? []).some((s) => s.name === ${JSON.stringify(info.dejado)})))()`)), 'sale de pendientes')
      await clic('[data-hoja="lo-que-quedo"] [data-cruz-de-hoja]')
    }
    // Sin nada que enseñar: el check dorado (la cuenta, con datos a medida).
    const vacia = await ev(`(async () => { const m = await import('/src/lib/loQueQuedo.ts'); return m.loQueTeQuedo({ route: { days: [] }, pendientes: [], sitios: [], desdeDia: 0 }).length })()`)
    debe(vacia === 0, 'sin nada, la lista queda vacía (sale «Lo has visto todo»)')
  } catch (e) {
    debe(false, `navegador: ${e?.stack ?? e}`)
  } finally {
    a.cerrar()
  }
}
console.log(`pruebaV130d: ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
