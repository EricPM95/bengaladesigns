// (V131c) Las hojas de reserva sin la etiqueta de la cuenta ni la línea del reparto. `app`: Chrome; Roma y Lanzarote, nuestra ruta y «la hago yo», tres modos, con niño y de amigos.
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

if (process.argv[2] === 'app') {
  const chrome = await import('./_montajeV84.mjs')
  const { R } = chrome
  const abrirViaje = chrome.abrirViaje
  const { writeBarcode } = await import('zxing-wasm/writer')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  const bcbp = (nombre, de, a, vuelo, julian, asiento) => `M1${nombre.padEnd(20).slice(0, 20)}E${'ABC123'.padEnd(7)}${de}${a}VY ${vuelo.padEnd(5)}${String(julian).padStart(3, '0')}Y${asiento.padStart(4, '0')}0001 100`
  const julianDe = (iso) => Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${iso.slice(0, 4)}-01-01T12:00:00Z`)) / 86_400_000) + 1
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const DEST = lanza ? 'ACE' : 'FCO'
    const HOY = lanza ? '2026-11-08' : '2026-10-17'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const D = `[...document.querySelectorAll('[role=dialog]')].pop()`
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const ver = async (sel) => { await ev(`(() => { [...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(400) }
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 30 && !(await hay(sel)); i++) await a.esp(500); return hay(sel) }
    const escribir = (sel, valor) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const subir = async (contenido) => {
      const q = await writeBarcode(contenido, { format: 'QRCode', withQuietZones: true, scale: 8 })
      await ev(`(async () => {
        const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(${JSON.stringify(q.svg)}); await img.decode()
        const c = document.createElement('canvas'); c.width = 600; c.height = 900
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.imageSmoothingEnabled = false; g.drawImage(img, 100, 300, 400, 400)
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
        const input = [...document.querySelectorAll('[data-tarjeta-archivo]')].pop(); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
        return true })()`)
    }
    const montar = async (aMano, personas, extra = '') => {
      await cerrarTodo()
      await ev(`(async () => {
        sessionStorage.setItem('trazo:version', 'completa'); const st = ${R}; const r = JSON.parse(window.__base)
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
    const abrirHoja = async () => {
      await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
      return esperar('[data-tarjetas-de-embarque]')
    }

    try {
      // (V131c) Ni la caja ni la línea del reparto en ninguna hoja de reserva.
      const poner = (modo, grupo) => ev(`(async () => { const st = ${R}; st.setState({ route: { ...st.getState().route, modoDinero: '${modo}', answers: { ...st.getState().route.answers, companion: '${grupo === 'amigos' ? 'friends' : 'family'}' } } }); return true })()`)
      const mirar = async (que) => {
        await ev(`(() => { const i = [...document.querySelectorAll('[data-bloque-dinero] input[inputmode=decimal]')].pop(); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '150'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(500)
        const r = await ev(`(() => { const b = [...document.querySelectorAll('[data-bloque-dinero]')]; const hoja = b[0]?.closest('[role=dialog]'); return { hay: b.length, precio: Boolean(document.querySelector('[data-bloque-dinero] input[inputmode=decimal]')), mal: Boolean(hoja?.querySelector('[data-linea-destino]')) || /cada (uno|adulto)|Va a (la cuenta|Mi cuenta)|Solo entre los que van/.test(hoja?.innerText ?? '') } })()`)
        debe(r.hay > 0 && r.precio && !r.mal, `${que}: precio sin etiqueta ni reparto (${JSON.stringify(r)})`)
      }
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        for (const [modo, grupo] of [['junto', 'niño'], ['suyo', 'niño'], ['parejas', 'niño'], ['junto', 'amigos'], ['suyo', 'amigos'], ['parejas', 'amigos']]) {
          await montar(aMano, grupo === 'niño' ? 3 : 4, "cuentasEntre: {},")
          if (grupo === 'niño') await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p, i) => (i === 2 ? { ...p, nino: true } : p)) }); return true })()`)
          await poner(modo, grupo)
          await a.esp(500)
          await abrirHoja().catch(() => {})
          await a.esp(600)
          await mirar(`vuelo · ${modo} · ${grupo}`)
          if (modo === 'suyo' && grupo === 'niño' && !aMano) await foto('vuelo')
          await cerrarTodo()
          await ev(`(async () => { const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(${R}.getState().route)[0]; (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(seg.segmentDayId, null); return true })()`)
          await a.esp(1500)
          await mirar(`hotel · ${modo} · ${grupo}`)
          await cerrarTodo()
          const ref = NOM.startsWith('Lanza') ? 'Cueva de los Verdes' : 'Coliseo, Foro y Palatino'
          await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.getState().addReservation({ id: 'res-e', kind: 'entrada', refId: ${JSON.stringify(ref)}, placeNames: [${JSON.stringify(ref)}], name: ${JSON.stringify(ref)}, dayId: r.days[0].id, dayNumber: 1, dateIso: r.answers.dateRange.start, time: '09:00', paraQuien: ['yo'] }, null, null); return true })()`)
          await a.esp(900)
          await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (b && !b.querySelector('[data-lapiz]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
          await a.esp(900)
          await clic('[data-blk="entradas"] [data-lapiz]')
          await a.esp(1500)
          await mirar(`entrada · ${modo} · ${grupo}`)
          await cerrarTodo()
        }
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
