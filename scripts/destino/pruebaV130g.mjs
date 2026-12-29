// (V130g) node scripts/destino/pruebaV130g.mjs — colores, aerolíneas, «Paga solo» fuera y «Solo por fuera» con su botón. Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase. Necesita APP_URL. Nada toca Supabase.
//   Los colores entre dos cuentas y N1/N2, en pruebaV130b. El último día a las 15:00, en pruebaTanda10S7c_Y. Teguise y el Castillo, en pruebaV125g.
import { createServer } from 'vite'
import { abrirViaje, R } from './_montajeV84.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).replace(/\s+/g, ' ').slice(0, 300)}`)
}
const CAPTURAS = process.env.CAPTURAS

console.log('Aerolíneas')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const aero = await vite.ssrLoadModule('/src/lib/aerolineas.ts')
const lista = JSON.stringify(Object.values(aero))
for (const codigo of ['NT', 'YW', 'LS', 'W4', 'W9', 'PC', 'DE', 'X3', 'BY', '3O', 'AT']) debe(lista.includes(`"${codigo}"`), `está ${codigo}`)
await vite.close()

for (const lanza of [false, true]) {
  for (const sinPase of [false, true]) {
    const { a, ev } = await abrirViaje(lanza, sinPase ? { rutaApp: '/?cuentas=off&logros=on&logrosDemo=1&apertura=0&hoy2=on&version=gratis' } : {})
    const nom = `${lanza ? 'Lanzarote' : 'Roma'}_${sinPase ? 'sin-pase' : 'con-pase'}`
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${nom}_${n}.jpg`, 80))
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.click(); return true })()`)
    const fondo = (id) => ev(`(() => { const e = document.querySelector('[data-cara-persona="${id}"]'); return e ? getComputedStyle(e).backgroundColor : null })()`)
    try {
      const soloDentro = await ev(`(async () => (await (await fetch('/api/destination-excursions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: ${R}.getState().route?.destination ?? JSON.parse(window.__base).destination }) })).json()).por_fuera?.solo_dentro ?? [])()`)
      for (const manual of [false, true]) {
        console.log(` ${lanza ? 'Lanzarote' : 'Roma'} · ${manual ? 'la hago yo' : 'nuestra ruta'} · ${sinPase ? 'sin' : 'con'} pase`)
        // 1. Personas del viaje con amigos: sin «Paga solo», cada adulto con su color.
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const uno = (id, nombre, mas) => ({ id, nombre, inicial: nombre[0], foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null, ...mas })
          v.getState().poner({ tripId: r.id, gente: [uno('yo', 'Eric', { esAdmin: true, permiso: 'admin', esYo: true }), uno('ali', 'Ali'), uno('bea', 'Bea'), uno('leo', 'Leo')] })
          st.setState({ route: { ...r, answers: { ...r.answers, companion: 'friends' }, ${manual ? "planMode: 'manual'," : ''} miembrosColocados: [], cuentasEntre: {}, personasSinJutrip: [] }, reservations: [], screen: 'route' })
          ;(await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: true })
          return true })()`)
        for (let i = 0; i < 40 && !(await ev(`Boolean(document.querySelector('[data-persona-fila]'))`)); i++) await a.esp(500)
        await a.esp(900)
        const t = await ev(`document.querySelector('[role=dialog][aria-label="Personas del viaje"]')?.innerText ?? ''`)
        debe(!/Paga solo/.test(t) && /ALI/.test(t), `sin «Paga solo»: ${t}`)
        const colores = [await fondo('yo'), await fondo('ali'), await fondo('bea'), await fondo('leo')]
        debe(colores.join('|') === 'rgb(28, 34, 48)|rgb(220, 211, 234)|rgb(250, 211, 172)|rgb(246, 201, 214)', `azul noche, lila, naranja, rosa: ${colores.join(' ')}`)
        await foto(manual ? 'personas_amano' : 'personas')
        await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: false }); return true })()`)
        await a.esp(700)

        // 2. «Solo por fuera» conserva su botón.
        const sitio = await ev(`(async () => {
          const st = ${R}; const dentro = ${JSON.stringify(soloDentro)}
          const info = await (await fetch('/api/destination-excursions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: st.getState().route.destination }) })).json()
          st.getState().setMode('days'); await new Promise((r) => setTimeout(r, 900))
          for (const d of st.getState().route.days) for (const p of d.stops) {
            if (p.isFreeTour || p.visitMode === 'fuera' || dentro.includes(p.name) || !info.entradas_por_sitio?.[p.name]?.length) continue
            st.getState().setActiveDayId(d.id); return { dia: d.id, id: p.id, nombre: p.name }
          }
          return null })()`)
        if (!sitio) { debe(lanza, 'no hay en la ruta un sitio con entrada que se pueda ver por fuera'); continue }
        const parada = () => ev(`(async () => { const p = ${R}.getState().route.days.flatMap((d) => d.stops).find((s) => s.id === ${JSON.stringify(sitio.id)}); return { fuera: Boolean(p?.antesDeIrPorFuera), modo: p?.visitMode ?? null } })()`)
        const ponerFuera = async () => { await ev(`(${R}.getState().ponerPorFuera([${JSON.stringify(sitio.nombre)}], true), ${R}.getState().setActiveDayId(${JSON.stringify(sitio.dia)}), true)`); await a.esp(1300) }
        const tocarBoton = async () => {
          const ok = await ev(`(() => { const n = ${JSON.stringify(sitio.nombre)}; for (const b of document.querySelectorAll('[data-boton-entrada="falta"]')) { let e = b.parentElement; while (e && e.querySelectorAll('[data-boton-entrada]').length === 1 && !e.innerText.includes(n)) e = e.parentElement; if (e && e.innerText.includes(n) && e.querySelectorAll('[data-boton-entrada]').length === 1) { b.click(); return true } } return false })()`)
          await a.esp(900)
          return ok
        }
        await ponerFuera()
        debe((await parada()).fuera, `${sitio.nombre}: por fuera`)
        debe(await ev(`[...document.querySelectorAll('[data-etiquetas-tarjeta] span')].some((e) => e.textContent.trim() === 'Por fuera')`), 'etiqueta «Por fuera»')
        await foto(manual ? 'porfuera_amano' : 'porfuera')
        debe(await tocarBoton(), 'conserva el botón de la entrada')
        const hoja = await ev(`(document.querySelector('[data-hoja-opciones="tu-entrada-de-la-parada"]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
        debe(/Reservar entrada/.test(hoja) && /Ya la tengo/.test(hoja) && /Quiero entrar/.test(hoja) && !/Solo lo veré por fuera/.test(hoja), `la hoja: ${hoja}`)
        await foto(manual ? 'hoja_amano' : 'hoja')
        await clic('[data-hoja-opciones] [data-opcion="quiero-entrar"], [data-hoja-opciones] [data-quiero-entrar]')
        await a.evaluar(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Quiero entrar/.test(b.textContent))?.click(); return true })()`)
        await a.esp(1100)
        debe(!(await parada()).fuera, '«Quiero entrar» la devuelve por dentro')
        await ponerFuera()
        await tocarBoton()
        await a.evaluar(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => /Ya la tengo/.test(b.textContent))?.click(); return true })()`)
        await a.esp(1500)
        debe(!(await parada()).fuera, '«Ya la tengo» la devuelve por dentro')
        await ev(`(() => { for (const c of document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')) c.click(); return true })()`)
        await a.esp(600)
      }
    } finally {
      await a.cerrar()
    }
  }
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
