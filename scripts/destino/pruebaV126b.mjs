// (V126b) En pantalla: entradas (precio y bono), la reserva subida donde va la tarjeta, la línea de «un solo archivo» y la dirección en el mapa. `app`: Chrome (Roma y Lanzarote). La parte de código está en pruebaV126b_mapa y pruebaV126b_tarjetas.
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

if (process.argv[2] === 'app' || process.argv[2] === 'safari') {
  const safari = process.argv[2] === 'safari'
  const chrome = safari ? null : await import('./_montajeV84.mjs')
  const R = safari ? "(await import('/src/store/useRouteStore.ts')).useRouteStore" : chrome.R
  const abrirViaje = safari
    ? async () => {
        const { abrirEnSafari } = await import('./_webkit.mjs')
        const s = await abrirEnSafari({ base: process.env.APP_URL })
        const imp = (js) => js.replace(/import\('\/src\//g, "__imp('/src/")
        const evaluar = (js) => s.ev(imp(js))
        await evaluar(`(async () => { window.__base = JSON.stringify(${R}.getState().route); return true })()`)
        return { a: { evaluar, esp: s.esp, cerrar: s.cerrar, captura: (f) => s.pagina.screenshot({ path: f }) }, ev: (e) => evaluar('(async () => (' + e + '))()'), hay: (sel) => evaluar(`Boolean(document.querySelector(${JSON.stringify(sel)}))`) }
      }
    : chrome.abrirViaje
  const { writeBarcode } = await import('zxing-wasm/writer')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  const bcbp = (nombre, de, a, vuelo, julian, asiento) => `M1${nombre.padEnd(20).slice(0, 20)}E${'ABC123'.padEnd(7)}${de}${a}VY ${vuelo.padEnd(5)}${String(julian).padStart(3, '0')}Y${asiento.padStart(4, '0')}0001 100`
  const julianDe = (iso) => Math.round((Date.parse(`${iso}T12:00:00Z`) - Date.parse(`${iso.slice(0, 4)}-01-01T12:00:00Z`)) / 86_400_000) + 1
  for (const lanza of safari ? [false] : [false, true]) {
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
        sessionStorage.setItem('trazo:version', window.__version ?? 'completa'); const st = ${R}; const r = JSON.parse(window.__base)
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
    /** El orden en pantalla de las piezas de la hoja. */
    const ordenEnPantalla = () => ev(`(() => { const d = ${D}; return ['[data-mi-vuelo-lados]', '[data-mi-vuelo-quien]', '[data-tarjetas-de-embarque]', '[data-mas-datos]', '[data-mi-vuelo-extra]'].map((s) => d.querySelector(s)?.getBoundingClientRect().top ?? null) })()`)
    /** ¿Se VE y se puede tocar ese botón? (lo que hay en su centro es él). */
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && getComputedStyle(e).visibility === 'visible' && (x === e || e.contains(x)) })()`)
  try {
      await ev(`(() => { const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { const b = JSON.parse(o.body); await new Promise((x) => setTimeout(x, 300)); const j = b.tipo === 'entrada' ? { fecha: '${HOY}', hora: '10:30', personas: 2, localizador: 'ENT777', codigo_caja: null, total: { amount: 34, currency: 'EUR' }, es_bono: true, parece: 'entrada' } : b.tipo === 'alojamiento' ? { nombre: 'Hotel de Prueba', direccion: 'Via Nazionale 22', entrada: null, salida: null, hora_entrada: '15:00', hora_salida: '11:00', telefono: null, localizador: 'HTL123', parece: 'alojamiento' } : { modo: 'avion', numero: 'VY 6200', compania: 'Vueling', localizador: 'ZX81QW', fecha: '${HOY}', origen: { ciudad: 'Barcelona', codigo: 'BCN', nombre: null, terminal: '2', puerta: null }, destino: { ciudad: null, codigo: '${DEST}', nombre: null, terminal: null, puerta: null }, hora_salida: '09:00', hora_llegada: '11:05', asiento: null, coche: null, hora_embarque: null, equipaje: null, parece: 'vuelo', tramos: null }; return new Response(JSON.stringify(j), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      const archivoEn = (sel) => ev(`(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'reserva.png', { type: 'image/png' })); const i = [...document.querySelectorAll('${sel}')].pop(); if (!i) return false; i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await ev(`(() => { window.__version = 'completa'; window.__sinAnadirAMano = true; return true })()`)
        await montar(aMano, 2, "departureFlightTime: undefined, departureCodigo: null, departureCompania: null,")
        // §2 · La compra subida en la hoja de una entrada: precio y bono.
        await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) (b.querySelector('[data-cabecera-clara], [data-llegada-cabecera], button'))?.click(); return true })()`)
        await a.esp(1200)
        await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
        await a.esp(2000)
        if (!(await hay('[data-subir-en-hoja="documento_entrada"]'))) { await clic('[data-escribir-a-mano], [data-anadir-a-mano], [data-anadir-sin-pase]'); await ev(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Escribir los datos a mano/.test(x.textContent)); b?.click(); return true })()`); await a.esp(2000) }
        const abierta = await hay('[data-subir-en-hoja="documento_entrada"]')
        if (abierta) {
          await clic('[data-subir-en-hoja="documento_entrada"]')
          await a.esp(700)
          await clic('[data-ventana-subir-boton]')
          await archivoEn('[data-subir-en-hoja-archivo="documento_entrada"]')
          await a.esp(2800)
          const t = await texto('[role=dialog]')
          debe(/Este bono se canjea por la entrada en taquilla/.test(t), `el bono: ${await texto('[data-actualizado-en-hoja]')}`)
          debe(await ev(`[...document.querySelectorAll('[data-precio-de-la-hoja] input')].some((i) => i.value.replace(',', '.').startsWith('34'))`), 'el precio del papel queda puesto')
          if (!aMano) await foto('b_entrada')
        } else debe(false, `no se abre la hoja de la entrada: ${await texto('[role=dialog], [data-blk="entradas"]')}`)
        await cerrarTodo()
        // §3 · La línea de «un solo archivo».
        await abrirHoja()
        debe(/súbelas todas en un archivo y las repartimos/.test(await texto('[role=dialog]')) && (await hay('[data-un-solo-archivo]')), 'la línea de un solo archivo (2 personas)')
        // §1 · Una reserva (sin código de tarjeta) donde va la tarjeta.
        debe(await archivoEn('[data-tarjeta-archivo], [data-tarjetas-archivo], [role=dialog] input[type=file]:not([data-subir-en-hoja-archivo])'), 'hay dónde subir la tarjeta')
        await a.esp(3000)
        const av = await texto('[data-hoja-papel-no-cuadra="es-la-reserva"]')
        debe(/Esto es la reserva, no la tarjeta de embarque/.test(av) && /Entendido/.test(av) && !/Guardarla como|Usarla para rellenar/.test(av), `(V127a) el aviso, solo con Entendido: ${av || (await texto('[role=dialog]'))}`)
        if (!aMano) await foto('b_es_la_reserva')
        await cerrarTodo()
        // §4 · La dirección se pone sola (el buscador, simulado).
        await ev(`(async () => { if (!window.__photon) { window.__photon = 1; const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('photon')) { const p = window.__punto; return new Response(JSON.stringify({ features: [{ geometry: { coordinates: [p.lng, p.lat] }, properties: { name: 'Via Nazionale', street: 'Via Nazionale', housenumber: '22', city: 'Roma', countrycode: 'IT' } }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) } } window.__punto = ${lanza ? '{ lat: 28.963, lng: -13.548 }' : '{ lat: 41.901, lng: 12.495 }'}; return true })()`)
        await ev(`(async () => { const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(${R}.getState().route)[0]; (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(seg.segmentDayId, null); return true })()`)
        await a.esp(1800)
        await clic('[data-subir-en-hoja="documento_alojamiento"]')
        await a.esp(700)
        await clic('[data-ventana-subir-boton]')
        await archivoEn('[data-subir-en-hoja-archivo="documento_alojamiento"]')
        await a.esp(4000)
        const h = await texto('[role=dialog]')
        debe(/Puesto en el mapa/.test(h) && /Mover/.test(h), `la chincheta sola: ${h.slice(0, 500)}`)
        if (!aMano) await foto('b_mapa')
        await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().cerrarHoja(); return true })()`)
        await a.esp(600)
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
