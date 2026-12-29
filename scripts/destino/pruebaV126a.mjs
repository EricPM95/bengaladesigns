// (V126a) La regla nueva del pase al añadir, el botón redondo junto a la X y el tope de lecturas por viaje. `app`: Chrome (Roma y Lanzarote, con y sin pase).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. El código')
{
  const lee = (f) => fs.readFileSync(f, 'utf8')
  const R2 = 'src/components/route/reservas/'
  debe(!/Con pase\n/.test(lee(R2 + 'HojaAnadirDocumento.tsx')) && /te rellenamos todos los datos/.test(lee(R2 + 'HojaAnadirDocumento.tsx')), 'la ventanita: textos nuevos')
  debe(!/data-hoja-subir-reserva-enlace/.test(lee(R2 + 'HojaDelVuelo.tsx')), 'sin el enlace «Subir reserva» dentro de la hoja')
  // El tope de 30 por viaje, con un servidor de mentira (sin Supabase).
  const express = (await import('express')).default
  const { registrarLeerBillete, MAX_LECTURAS_POR_VIAJE, TEXTO_LIMITE_VIAJE } = await import('../../server/billete/lectura.js')
  debe(MAX_LECTURAS_POR_VIAJE === 30, 'el tope es 30')
  const app = express()
  let llamadas = 0
  registrarLeerBillete(app, { express, anthropic: { messages: { create: async () => { llamadas++; return { content: [{ type: 'text', text: '{"asiento":"14E"}' }] } } } }, MODEL: 'x', logCallCost: () => {}, extractJsonText: (t) => t, logAnthropicError: () => {},
    admin: { rpc: async (n) => (n === 'pases_de' ? { data: [], error: null } : { data: null, error: { message: 'sin tabla' } }) }, quienEs: async (_a, t) => ({ id: t }), tokenDe: (q) => q.headers['x-u'], cobroPara: async () => false })
  const s = await new Promise((ok) => { const x = app.listen(0, () => ok(x)) })
  const aviso = console.warn
  console.warn = () => {}
  const pedir = async (u, trip) => { const r = await fetch(`http://127.0.0.1:${s.address().port}/api/read-ticket`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-u': u }, body: JSON.stringify({ file: { media_type: 'image/png', data: 'AAAA' }, trip_id: trip }) }); return { s: r.status, j: await r.json() } }
  const T = '11111111-2222-3333-4444-555555555555'
  let bien = 0
  for (let i = 0; i < 30; i++) if ((await pedir(`u${i % 5}`, T)).s === 200) bien++
  const otra = await pedir('u9', T)
  debe(bien === 30 && otra.s === 429 && otra.j.codigo === 'limite_viaje' && otra.j.error === TEXTO_LIMITE_VIAJE && llamadas === 30, `30 leídas entre cinco; la 31, no: ${bien} · ${otra.s} · ${llamadas}`)
  debe((await pedir('u9', '99999999-2222-3333-4444-555555555555')).s === 200, 'otro viaje sí lee')
  console.warn = aviso
  s.close()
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
      await ev(`(() => { const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { const b = JSON.parse(o.body); await new Promise((x) => setTimeout(x, 300)); const j = b.tipo === 'alojamiento' ? { total: { amount: 640, currency: 'EUR' }, nombre: 'Hotel de Prueba', direccion: 'Via Nazionale 22', entrada: null, salida: null, hora_entrada: '15:00', hora_salida: '11:00', telefono: null, localizador: 'HTL123', parece: 'alojamiento' } : { modo: 'avion', numero: 'VY 6200', compania: 'Vueling', localizador: 'ZX81QW', fecha: '${HOY}', origen: { ciudad: 'Barcelona', codigo: 'BCN', nombre: null, terminal: '2', puerta: null }, destino: { ciudad: null, codigo: '${DEST}', nombre: null, terminal: null, puerta: null }, hora_salida: '09:00', hora_llegada: '11:05', asiento: null, coche: null, hora_embarque: null, equipaje: null, parece: 'vuelo', tramos: null }; return new Response(JSON.stringify(j), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      const archivoEn = (sel) => ev(`(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'reserva.png', { type: 'image/png' })); const i = [...document.querySelectorAll('${sel}')].pop(); if (!i) return false; i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      for (const [aMano, version] of [[false, 'completa'], [false, 'gratis'], [true, 'completa'], [true, 'gratis']]) {
        const conPase = version === 'completa'
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${conPase ? 'con pase' : 'sin pase'}`)
        await ev(`(() => { window.__version = '${version}'; window.__sinAnadirAMano = true; return true })()`)
        await montar(aMano, 2, "departureFlightTime: undefined, departureCodigo: null, departureCompania: null,")
        // §1 · La ventanita.
        const falta = '[data-blk="llegada"] [data-falta-anadir="departure"]'
        await ver(falta)
        await clic(falta)
        await a.esp(1200)
        if (conPase) {
          const t = await texto('[role=dialog]')
          debe((await hay('[data-subir-reserva]')) && /Te rellenamos todos los datos\./.test(t) && /Escribir los datos a mano/.test(t) && !(await hay('[data-anadir-bloque-pase]')), `con pase, dos botones: ${t}`)
        } else {
          const t = await texto('[role=dialog]')
          debe(!(await hay('[data-subir-reserva]')) && /Añadir mi vuelo/.test(t) && /Con el Pase \S+, te rellenamos todos los datos\./.test(t) && !(await hay('[data-con-candado="1"]:is([data-subir-reserva])')), `sin pase, un botón y el bloque del pase: ${t}`)
          if (!aMano) await foto('a_ventanita_sin')
          await clic('[data-anadir-sin-pase]')
          await a.esp(1500)
          debe(await hay('[data-tarjetas-de-embarque], [data-mi-vuelo-lados]'), 'abre la hoja para escribir')
        }
        await cerrarTodo()
        // §2 · El botón redondo del vuelo.
        await abrirHoja()
        debe((await hay('[data-subir-en-hoja]')) === conPase, `el botón junto a la X, solo con pase (${conPase})`)
        if (!aMano) await foto(`a_hoja_${conPase ? 'con' : 'sin'}`)
        if (conPase) {
          await clic('[data-subir-en-hoja]')
          await a.esp(700)
          const v = await texto('[data-ventana-subir]')
          debe(/Subir reserva/.test(v) && /Te rellenamos todos los datos/.test(v) && !/a mano/.test(v), `la ventanita, solo con subir: ${v}`)
          await clic('[data-ventana-subir-boton]')
          await a.esp(500)
          await archivoEn('[data-subir-en-hoja-archivo]')
          // (V131b §2) Si la hora leída no es la escrita, sale la alerta: se contesta [Sí].
          for (let i = 0; i < 12 && !(await hay('[data-papel-dice-si]')); i++) await a.esp(250)
          if (await hay('[data-papel-dice-si]')) await clic('[data-papel-dice-si]')
          for (let i = 0; i < 24 && !/Actualizado con (la reserva|la entrada|la tarjeta de embarque)/.test(await texto('[data-actualizado-en-hoja]')); i++) await a.esp(500)
          await a.esp(600)
          const l = await texto('[data-actualizado-en-hoja]')
          debe(/Actualizado con (la reserva|la entrada|la tarjeta de embarque):/.test(l), `la línea: ${l}`)
          debe((await ev(`[...document.querySelectorAll('[data-vuelo-codigo="principal"]')].pop()?.value`)) === 'VY 6200' && (await ev(`document.querySelectorAll('.campo-del-papel').length`)) >= 1, 'rellena y marca en dorado, sin cerrar la hoja')
          if (!aMano) await foto('a_actualizada')
        }
        await cerrarTodo()
        // §2 · El hotel.
        await ev(`(async () => { const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(${R}.getState().route)[0]; (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(seg.segmentDayId, null); return true })()`)
        await a.esp(1800)
        debe((await hay('[data-subir-en-hoja="documento_alojamiento"]')) === conPase, 'en el hotel, igual')
        if (conPase) {
          await clic('[data-subir-en-hoja]')
          await a.esp(700)
          await clic('[data-ventana-subir-boton]')
          await archivoEn('[data-subir-en-hoja-archivo="documento_alojamiento"]')
          await a.esp(2500)
          if (await hay('[data-papel-dice-si]')) await clic('[data-papel-dice-si]')
          debe((await ev(`document.querySelector('[data-alojamiento-nombre]')?.value`)) === 'Hotel de Prueba' && /Actualizado con (la reserva|la entrada|la tarjeta de embarque):/.test(await texto('[data-actualizado-en-hoja]')), `el hotel se rellena: ${await texto('[data-actualizado-en-hoja]')}`)
          debe((await ev("[...document.querySelectorAll('input')].some((x) => x.value === '640')")) === true, 'V129c: el precio leído (640) llega al campo del precio')
          if (!aMano) await foto('a_hotel')
        }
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
