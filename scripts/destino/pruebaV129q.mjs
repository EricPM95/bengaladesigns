// (V129q) Volver a una reserva que ya existe (nunca dos) y una entrada subida en otro sitio.
//   node scripts/destino/pruebaV129q.mjs       → las reglas
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129q.mjs app   → además, las pantallas (Chrome, sin Supabase ni IA): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
import { createServer } from 'vite'
import { limpiarEntradaDeOtroBloque } from '../../server/billete/lectura.js'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('A. Las reglas')
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
const { comoSeCompro } = await vite.ssrLoadModule('/src/lib/mismaReserva.ts')
debe(comoSeCompro({ mio: 'AB 12-3', suyo: 'ab123' }) === 'juntos', 'el mismo nº de reserva: juntos')
debe(comoSeCompro({ mio: 'AB123', suyo: 'ZZ999' }) === 'aparte', 'otro nº: aparte')
debe(comoSeCompro({ mio: null, suyo: 'ZZ999' }) === 'preguntar' && comoSeCompro({}) === 'preguntar', 'sin nº ni nombres: se pregunta')
debe(comoSeCompro({ mio: 'A', suyo: 'B', meNombra: true }) === 'juntos', 'el papel me nombra: juntos')
await vite.close()
const e = limpiarEntradaDeOtroBloque({ tipo_documento: 'entrada', entrada_leida: { sitio: 'Castel Sant Angelo', fecha: '2027-01-19', hora: '9:30', personas: 3, localizador: 'X1' } })
debe(e?.hora === '09:30' && e.personas === 3, `lo de la entrada en un papel de otro bloque: ${JSON.stringify(e)}`)
debe(limpiarEntradaDeOtroBloque({ tipo_documento: 'vuelo', entrada_leida: { sitio: 'x' } }) === null && limpiarEntradaDeOtroBloque({ tipo_documento: 'entrada' }) === null, 'si no es una entrada, nada')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const sitio = lanza ? 'Cueva de los Verdes' : 'Coliseo, Foro y Palatino'
    const dicho = lanza ? 'Cueva de los Verdes' : 'Coliseo'
    const { a, ev } = await abrirViaje(lanza)
    try {
      for (const aMano of [false, true]) {
        console.log(`B. ${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · soy ALI («Puede editar»)`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          ;(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(false)
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [] }, screen: 'route', reservations: [], accommodationSelections: {} })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; docs.setState({ docs: [] })
          ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [['eric', 'eric peña'], ['ali', 'ali ruiz']].map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: i === 1, personaId: null })) })
          const seg = r.days[0].id
          st.getState().setAccommodationHotel(seg, { name: 'Hotel Nerva', precio: { amount: 200, currency: 'EUR' }, estancia: { entrada: r.answers.dateRange.start, salida: r.answers.dateRange.end }, reserva: { localizador: 'H-1', noches: null } })
          st.getState().setCuentasEntre('aloj-' + seg, ['eric'])
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(900)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(900)
        await ev(`(async () => { const u = (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState(); const r = ${R}.getState().route; u.abrirTuAlojamiento('extra:ali', { entrada: r.answers.dateRange.start, salida: r.answers.dateRange.end }); return true })()`)
        await a.esp(1200)
        await ev(`(() => { const i = document.querySelector('[data-alojamiento-nombre]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'hotel nerva'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(600)
        await ev(`(() => { document.querySelector('[data-guardar-alojamiento]')?.click(); return true })()`)
        await a.esp(1500)
        const h = await ev(`(async () => { const s = ${R}.getState(); const seg = s.route.days[0].id; return JSON.stringify({ n: Object.values(s.accommodationSelections).filter(Boolean).length, van: s.route.cuentasEntre?.['aloj-' + seg], aviso: document.querySelector('[data-aviso-de-otro]')?.innerText ?? '' }) })()`)
        const x = JSON.parse(h)
        debe(x.n === 1 && x.van?.includes('ali') && /Ya estás en el alojamiento de ERIC/.test(x.aviso), `el mismo hotel no se repite y ALI vuelve: ${h}`)

        await ev(`(async () => {
          const sub = (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore
          await import('/src/lib/billeteLeer.ts')
          const f = new File([new Uint8Array([1, 2, 3])], 'entrada.png', { type: 'image/png' })
          const r = ${R}.getState().route
          window.__entradaLeida(f, { sitio: ${JSON.stringify(dicho)}, fecha: r.answers.dateRange.start, hora: '09:30', personas: 1, localizador: 'E-9' })
          ;(await import('/src/lib/mandarAOtroBloque.ts')).mandarAOtroBloque('entrada', f)
          return true })()`)
        await a.esp(3500)
        const hoja = await ev(`[...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText + ' ' + [...d.querySelectorAll('input')].map((i) => i.value).join(' ')).join(' | ').replace(/\\s+/g, ' ')`)
        debe(hoja.toLowerCase().includes(sitio.split(',')[0].toLowerCase()) && /09:30/.test(hoja), `la hoja de esa entrada, ya rellena: ${hoja.slice(0, 260)}`)
        await ev(`(() => { for (const d of document.querySelectorAll('[role=dialog]')) d.querySelector('[data-cruz], button[aria-label="Cerrar"]')?.click(); return true })()`)
        await a.esp(600)
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
