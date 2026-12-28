// (V123e) Subir papeles: comprobar que son del viaje.
//   node scripts/destino/pruebaV123e.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV123e.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const R_ = (f) => leer(`src/components/route/reservas/${f}.tsx`)

console.log('A. El código')
debe(['LasEntradas', 'HojaDelVuelo', 'HojaSeguro', 'LaReservaEnHoja'].every((f) => R_(f).includes('<BloqueSubirPapel')), '§1: un solo bloque en entradas, billete de tren, póliza y «La reserva»')
debe(!['LasEntradas', 'HojaDelVuelo', 'HojaSeguro', 'HojaAnadirDocumento', 'HojaNombresDelBillete'].some((f) => /data-chip-gratis|>Gratis</.test(R_(f))), '§1: sin la etiqueta «Gratis»')
debe(/LaReservaEnHoja/.test(leer('src/components/route/alojamiento/HojaTuAlojamiento.tsx')) && /LaReservaEnHoja/.test(R_('ReservaDelCoche')), '§1: «La reserva» en las hojas del hotel y del coche')
debe(/¿Quién va en este billete\?/.test(R_('HojaNombresDelBillete')) && !/Este billete es de/.test(R_('HojaNombresDelBillete')) && !/titulo=.Este billete es de/.test(R_('SubirBilleteDeOtro')), '§2: el título nuevo')
// (V129a) El billete de OTRA persona ya no se lee en su hoja: va por `useSubirTarjetas`, la misma puerta (y la misma comprobación) que subir varias.
debe(['FlujoDelBillete', 'SubirTarjetas', 'BilleteDelInvitado', 'HojaLosBilletes'].every((f) => R_(f).includes('revisarBilleteDelViaje(')) && /useSubirTarjetas\(leg\.kind\)/.test(R_('SubirBilleteDeOtro')) && !/leerBillete|type="file"/.test(R_('SubirBilleteDeOtro')), '§3: se comprueba en todas las puertas de subir billete')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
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
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 30 && !(await hay(sel)); i++) await a.esp(500); return hay(sel) }
    /** Un QR de verdad con ese texto, metido en el selector de archivos. */
    const subir = async (selector, contenido) => {
      const qr = await writeBarcode(contenido, { format: 'QRCode', withQuietZones: true, scale: 8 })
      await ev(`(async () => {
        const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(${JSON.stringify(qr.svg)}); await img.decode()
        const c = document.createElement('canvas'); c.width = 600; c.height = 900
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.imageSmoothingEnabled = false; g.drawImage(img, 100, 300, 400, 400)
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
        const input = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
        return true })()`)
    }
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona', origin: 'Barcelona' }, screen: 'route', reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric peña', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }] })
          const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
          bil.getState().cargar(r.id)
          bil.getState().quitar(r.id, 'arrival')
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1500)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }

        // §3: la tarjeta de internet (Málaga → Barcelona, 15 de junio).
        await subir('[data-billete-archivo]', bcbp('GUINDO/MIGUEL', 'AGP', 'BCN', '2118', 166, '31A'))
        debe(await esperar('[data-hoja-papel-no-cuadra="viaje"]'), '§3: sale la hoja')
        const h3 = await texto('[data-hoja-papel-no-cuadra="viaje"]')
        debe(/Esta (reserva|entrada|tarjeta de embarque) no es de tu viaje/.test(h3) && /Tu viaje: Barcelona → /.test(h3) && /(Este billete|Este papel): .*15 jun/.test(h3) && /Entendido/.test(h3), `§3 (V127a): ${h3}`)
        if (!aMano) await foto('3_no_es_del_viaje')
        debe((await ev(`${R}.getState().route.arrivalCodigo`)) === 'VY6100', '§3: no se ha rellenado nada')
        await cerrarTodo()

        // §4: desde la hoja del vuelo. Otro vuelo, otra persona y la buena.
        await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
        debe(await esperar('[data-tarjeta-archivo]'), 'la hoja del vuelo')
        const antes = await ev(`(async () => (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().datos.arrival?.codigo ?? null)()`)
        await subir('[data-tarjeta-archivo]', bcbp('PENA/ERIC', 'BCN', DEST, '9999', julianDe(HOY), '12A'))
        debe(await esperar('[data-hoja-papel-no-cuadra="numero"]'), '§4 (V127a): solo cambia el número, se pregunta')
        const h4 = await texto('[data-hoja-papel-no-cuadra="numero"]')
        debe(/¿Es este vuelo\?/.test(h4) && /Sí, poner VY9999/.test(h4) && /No, subir otra/.test(h4), `§4: ${h4}`)
        if (!aMano) await foto('4_otro_vuelo')
        await clic('[data-hoja-papel-no-cuadra] [data-papel-secundario]')
        await a.esp(900)
        debe(!(await hay('[data-tarjeta-puesta]')) && antes === null, '§4: no se guarda')
        await subir('[data-tarjeta-archivo]', bcbp('GUINDO/MIGUEL', 'BCN', DEST, '6100', julianDe(HOY), '31A'))
        debe(await esperar('[data-hoja-papel-no-cuadra="otra-persona"]'), '§4: otra persona')
        const hp = await texto('[data-hoja-papel-no-cuadra="otra-persona"]')
        debe(/Esta tarjeta es de MIGUEL GUINDO, no de ERIC/.test(hp) && /Subir otra/.test(hp), `§4: ${hp}`)
        if (!aMano) await foto('4_otra_persona')
        await clic('[data-hoja-papel-no-cuadra] [data-papel-principal]')
        await a.esp(600)
        await subir('[data-tarjeta-archivo]', bcbp('PENA/ERIC', 'BCN', DEST, '6100', julianDe(HOY), '14C'))
        debe(await esperar('[data-tarjeta-puesta]'), '§4: la buena se guarda')
        await a.esp(500)
        debe((await ev(`[...document.querySelectorAll('[role=dialog]')].pop().querySelector('input[data-mas-datos-campo="asiento"], [data-mas-datos-campo="asiento"] input')?.value ?? [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('input')].map((i) => i.value).join('|')`)).includes('14C'), '§4: rellena el asiento')
        if (!aMano) await foto('4_buena')
        await cerrarTodo()

        // §1: «La reserva» en la hoja del hotel.
        await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(${R}.getState().route.days[0].id); return true })()`)
        await a.esp(1500)
        const bloque = await texto('[data-bloque-papel="reserva-alojamiento"]')
        debe(/la reserva/i.test(bloque) && /Foto o archivo/.test(bloque) && /La tendrás también sin conexión/.test(bloque) && !/Gratis/.test(bloque), `§1: ${bloque}`)
        if (!aMano) { await ev(`(() => { document.querySelector('[data-bloque-papel]')?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(500); await foto('1_la_reserva') }
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
