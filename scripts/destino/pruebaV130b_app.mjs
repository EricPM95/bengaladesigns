// (V130b) En la app (Chrome, sin Supabase): la familia, el código general, los colores, los textos y «Nombre y apellidos». Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase.
//   APP_URL=http://localhost:5173 [CAPTURAS=<carpeta>] node scripts/destino/pruebaV130b_app.mjs
import { abrirViaje, R } from './_montajeV84.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).replace(/\s+/g, ' ').slice(0, 300)}`)
}
const CAPTURAS = process.env.CAPTURAS
const VERDE = 'rgb(191, 227, 198)'

for (const lanza of [false, true]) {
  const { a, ev } = await abrirViaje(lanza, process.env.SIN_PASE ? { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis' } : {})
  const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${lanza ? 'Lanzarote' : 'Roma'}_${n}.jpg`, 85))
  const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.click(); return true })()`)
  const escribe = (sel, v) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(v)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
  const hoja = () => ev(`[...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.trim()).filter(Boolean).pop() ?? ''`)
  const fondo = (id) => ev(`(() => { const e = document.querySelector('[data-cara-persona="${id}"]'); return e ? getComputedStyle(e).backgroundColor : null })()`)
  const cerrarTodo = async () => { for (let i = 0; i < 3; i++) { await ev(`(() => { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); c?.click(); return true })()`); await a.esp(500) } }
  try {
    for (const manual of [false, true]) {
      console.log(` ${lanza ? 'Lanzarote' : 'Roma'} · ${manual ? 'la hago yo' : 'nuestra ruta'}`)
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { personasPorCompletar } = await import('/src/lib/personasSinJutrip.ts')
        const lista = personasPorCompletar({ companion: 'family', companionAdults: 2, companionChildrenAges: [4, 5] })
        lista[0].id = 'ad2'; lista[1].id = 'nino'; lista[2].id = 'nina'; lista[2].nombre = 'Niña (5 años)'
        const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'Eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }] })
        st.setState({ route: { ...r, ${manual ? "planMode: 'manual'," : ''} miembrosColocados: [], cuentasEntre: {}, personasSinJutrip: lista }, reservations: [], screen: 'route' })
        ;(await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: true })
        return true })()`)
      await a.esp(1500)
      for (let i = 0; i < 40 && !(await ev(`Boolean(document.querySelector('[data-persona-fila]'))`)); i++) await a.esp(500)
      let t = await hoja()
      debe(/CON JUTRIP/i.test(t) && /POR COMPLETAR/i.test(t) && !/SIN JUTRIP/i.test(t), `dos partes: ${t}`)
      debe(!/Niño · 4 años|Niño · 5 años/.test(t) && /Va sin la app/.test(t) && /Sus billetes los lleváis vosotros/.test(t), `fila de niño sin el gris repetido: ${t}`)
      debe((await fondo('nino')) === VERDE && (await fondo('nina')) === VERDE, `niños en verde: ${await fondo('nino')} / ${await fondo('nina')}`)
      debe(!(await ev(`Boolean(document.querySelector('[data-invitar-persona="nino"], [data-invitar-persona="nina"]'))`)) && (await ev(`Boolean(document.querySelector('[data-invitar-persona="ad2"]'))`)), '[Invitar] en el adulto, no en los niños')
      await foto(manual ? 'personas_amano' : 'personas')

      // Ali entra con el código general.
      await ev(`(async () => {
        const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
        v.getState().poner({ tripId: ${R}.getState().route.id, gente: [...v.getState().gentePura, { id: 'ali', nombre: 'Ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
        return true })()`)
      await a.esp(2500)
      const quedan = await ev(`${R}.getState().route.personasSinJutrip.map((p) => p.id).join()`)
      debe(quedan === 'nino,nina', `ocupa «Adulto 2» y los niños siguen: ${quedan}`)
      debe((await fondo('nino')) === VERDE && (await fondo('nina')) === VERDE, 'sin «Adulto 2», los niños no cambian de color')

      const letras = await ev(`['nino', 'nina'].map((id) => document.querySelector('[data-cara-persona="' + id + '"]')?.innerText).join()`)
      debe(letras === 'N1,N2', `dos niños sin nombre: ${letras}`)

      // «Nombre y apellidos».
      await clic('[data-abrir-persona="nina"]')
      await a.esp(900)
      t = await hoja()
      debe(/Nombre y apellidos/.test(t) && /Quitar del viaje/.test(t) && !/Renombrar|Invitar/.test(t), `el menú de una niña: ${t}`)
      await clic('[data-completo-sin-jutrip]')
      await a.esp(900)
      t = await hoja()
      debe(/VA SIN LA APP · NIÑA/i.test(t) && /Cómo lo llamáis/.test(t) && /El nombre que se ve en la app/.test(t) && /El de su DNI o pasaporte/.test(t) && /Para reconocer sus billetes y entradas\./.test(t), `la hoja: ${t}`)
      await escribe('[data-campo-como-lo-llamais]', 'Marta')
      await escribe('[data-campo-nombre-completo]', 'Marta López')
      await a.esp(300)
      await foto(manual ? 'hoja_amano' : 'hoja')
      await clic('[data-boton-hoja="guardar-nombre-persona"]')
      await a.esp(1200)
      const marta = await ev(`${R}.getState().route.personasSinJutrip.find((p) => p.id === 'nina')`)
      debe(marta?.nombre === 'MARTA' && marta?.completo === 'Marta López' && marta?.genero === 'f', `mismos datos de siempre: ${JSON.stringify(marta)}`)
      debe((await fondo('nina')) === VERDE, 'con su nombre sigue verde')
      await cerrarTodo()
      await a.esp(600)

      // Un adulto (el abuelo) por completar: cuatro filas, con «Va sin la app».
      await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ route: { ...r, personasSinJutrip: [...r.personasSinJutrip, { id: 'ad3', nombre: 'Adulto 3', porCompletar: true, generica: true }] } }); (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: true }); return true })()`)
      await a.esp(1200)
      await clic('[data-abrir-persona="ad3"]')
      await a.esp(900)
      t = await hoja()
      const filas = await ev(`[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('[data-invitar-sin-jutrip], [data-va-sin-la-app], [data-completo-sin-jutrip], [data-quitar-sin-jutrip]').length`)
      debe(filas === 4 && /Invitar a la app/.test(t) && /Va sin la app/.test(t) && !/Renombrar/.test(t), `las cuatro filas: ${t}`)
      await foto(manual ? 'menu_amano' : 'menu')
      await clic('[data-va-sin-la-app]')
      await a.esp(900)
      const abuelo = await ev(`(async () => { const p = ${R}.getState().route.personasSinJutrip.find((x) => x.id === 'ad3'); const f = document.querySelector('[data-persona-fila="ad3"]'); return { sinApp: p?.sinApp, texto: f?.innerText ?? '', invitar: Boolean(f?.querySelector('[data-invitar-persona]')) } })()`)
      debe(abuelo.sinApp === true && /Va sin la app/.test(abuelo.texto) && !abuelo.invitar, `el abuelo va sin la app: ${JSON.stringify(abuelo)}`)
      await foto(manual ? 'abuelo_amano' : 'abuelo')
      // La otra cuenta no puede ocupar su sitio.
      await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.getState().poner({ tripId: ${R}.getState().route.id, gente: [...v.getState().gentePura, { id: 'bea', nombre: 'Bea', inicial: 'B', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] }); return true })()`)
      await a.esp(2500)
      debe(await ev(`${R}.getState().route.personasSinJutrip.some((p) => p.id === 'ad3')`), 'quien entra no ocupa el sitio de quien va sin la app')
      await cerrarTodo()
      await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: false }); return true })()`)
      await a.esp(600)
    }
  } finally {
    await a.cerrar()
  }
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
