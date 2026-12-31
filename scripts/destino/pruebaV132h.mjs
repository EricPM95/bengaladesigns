/**
 * V132h · Retoques: códigos de aeropuerto y precio al cambiar de medio.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV132h.mjs [app]
 * Ninguna petición a Supabase de verdad.
 */
import fs from 'node:fs'
import { createServer } from 'vite'
let n = 0, mal = 0
const debe = (ok, que) => { n++; if (ok) console.log('  bien ' + que); else { mal++; console.log('  MAL  ' + que) } }

const v = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const { codigoDeLado, nombreDeAeropuerto } = await v.ssrLoadModule('/src/lib/codigosDeAeropuerto.ts')
const { ladoCortoDeBillete, aeropuertosDeCiudad } = await v.ssrLoadModule('/src/lib/aeropuertosCiudad.ts')
debe((await codigoDeLado('Barcelona (El Prat)')) === 'BCN', '«Barcelona (El Prat)» es BCN')
debe((await codigoDeLado('Roma (Fiumicino)')) === 'FCO' && (await codigoDeLado('Fiumicino', 'Roma')) === 'FCO', 'Fiumicino es FCO')
debe((await codigoDeLado('Roma')) === null && (await codigoDeLado('Lanzarote')) === 'ACE', 'Roma (dos aeropuertos) sin código; Lanzarote, ACE')
const roma = await aeropuertosDeCiudad('Roma')
debe(nombreDeAeropuerto(roma.find((a) => a.iata === 'CIA'), true) === 'Aeropuerto de Ciampino', 'nombre pequeño: «Aeropuerto de Ciampino»')
debe(nombreDeAeropuerto((await aeropuertosDeCiudad('Lanzarote'))[0], false) === 'Aeropuerto César Manrique-Lanzarote', 'Lanzarote: su nombre oficial')
debe(ladoCortoDeBillete('Lanzarote', true) === 'Lanzarote · ACE' && ladoCortoDeBillete('Lanzarote') === 'Lanzarote', 'con un solo aeropuerto el código se pone solo (solo en avión)')
await v.close()

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const DEST = lanza ? 'ACE' : 'FCO'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const montar = async (aMano, personas, extra = '') => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona', origin: 'Barcelona', arrivalOtraHora: '08:30', departureOtraHora: '21:30', arrivalOtroPunto: 'Barcelona (El Prat)', departureOtroPunto: 'Barcelona (El Prat)', arrivalPrecio: null, departurePrecio: null, ${extra} }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['pepe', 'pepe sol'], ['marta', 'marta gil']].slice(0, ${personas})
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: i === 0, personaId: null })) })
        const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
        bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure')
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1500)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
    }
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, arrivalPrecio: { amount: 120, currency: 'EUR' }, ...(st.getState().route.destination.startsWith('Roma') ? { arrivalPointId: 'fco' } : {}) } }); return true })()`)
        await a.esp(600)
        await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
        await a.esp(2500)
        const filas = await texto('[data-tarjetas-de-embarque]')
        debe(filas.includes('BCN → ' + DEST) || (lanza && filas.includes('BCN → ACE')), `las filas dicen «BCN → ${DEST}» sin tarjeta: ${filas.slice(0, 120)}`)
        const botones = await texto('[data-mi-vuelo-punto-lista]')
        if (!lanza) debe(/Roma \(FCO\)/.test(botones) && /Aeropuerto de Ciampino/.test(botones), `botones de aeropuerto con código y nombre: ${botones}`)
        if (CAPTURAS && !aMano) { await ev("(() => { document.querySelector('[data-mi-vuelo-punto-lista], [data-tarjetas-de-embarque]')?.scrollIntoView({ block: 'start' }); return true })()"); await a.esp(500); await a.captura(`${CAPTURAS}/${NOM}_hoja.jpg`, 85) }
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}
console.log(`\npruebaV132h: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
