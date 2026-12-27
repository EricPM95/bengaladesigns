// (V125e) Tarjetas de embarque en desplegable, aerolínea por el número, menos obligatorios y la tarjeta leída entera con pase. `app`: Chrome (Roma y Lanzarote).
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
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { companiaDeCodigoDeVuelo, sugerirAerolineas, aerolineaDe } = await v.ssrLoadModule('/src/lib/aerolineas.ts')
  debe(companiaDeCodigoDeVuelo('vy1802') === 'Vueling' && companiaDeCodigoDeVuelo('FR 12') === 'Ryanair' && companiaDeCodigoDeVuelo('ZZ1802') === 'Aerolínea de Prueba' && companiaDeCodigoDeVuelo('Termini') === null, 'la aerolínea por el número')
  debe(sugerirAerolineas('Vuel').join() === 'Vueling' && sugerirAerolineas('Vueling').length === 0, 'sugerencias')
  debe(aerolineaDe('Vuelin', 'VY1802') === 'Vueling' && aerolineaDe('La mía', '') === 'La mía', 'corregida al guardar')
  const { limpiarLecturaBillete } = await v.ssrLoadModule('/server/billete/lectura.js')
  const l = limpiarLecturaBillete({ hora_embarque: '09:55', equipaje: '1 maleta' })
  debe(l.hora_embarque === '09:55' && l.equipaje === '1 maleta', 'el servidor deja pasar embarque y equipaje')
  await v.close()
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
    /** El orden en pantalla de las piezas de la hoja. */
    const ordenEnPantalla = () => ev(`(() => { const d = ${D}; return ['[data-mi-vuelo-lados]', '[data-mi-vuelo-quien]', '[data-tarjetas-de-embarque]', '[data-mas-datos]', '[data-mi-vuelo-extra]'].map((s) => d.querySelector(s)?.getBoundingClientRect().top ?? null) })()`)
    /** ¿Se VE y se puede tocar ese botón? (lo que hay en su centro es él). */
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && getComputedStyle(e).visibility === 'visible' && (x === e || e.contains(x)) })()`)
  try {
      // El lector del servidor, simulado: lo que traería una tarjeta leída entera. (Aquí ninguna petición sale a ningún sitio.)
      await ev(`(() => { const f = window.fetch; window.__lecturas = 0; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { window.__lecturas++; await new Promise((x) => setTimeout(x, 600)); return new Response(JSON.stringify({ modo: 'avion', numero: 'VY 6100', compania: 'Vueling', localizador: 'K7Q2XM', fecha: null, origen: { ciudad: null, codigo: 'BCN', nombre: null, terminal: '1', puerta: null }, destino: { ciudad: null, codigo: '${DEST}', nombre: null, terminal: null, puerta: null }, asiento: '14C', coche: null, hora_embarque: '09:55', equipaje: '1 maleta', parece: 'vuelo', tramos: null }), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        const T = '[data-blk="llegada"] [data-mitad="arrival"]'
        await abrirHoja()
        // §4 · Obligatorio: ni número ni aerolínea.
        await escribir('[data-vuelo-codigo="principal"]', '')
        await ev(`(() => { const d = ${D}; d.querySelector('[data-mas-datos-boton]').click(); return true })()`)
        await a.esp(400)
        await escribir('[data-mas-datos-campo="aerolinea"] input', '')
        await a.esp(300)
        debe(!(await ev(`[...document.querySelectorAll('[data-mi-vuelo-guardar]')].pop()?.disabled`)), 'sin número ni aerolínea se puede guardar')
        // §3 · Sugerencia y aerolínea sola por el número.
        await escribir('[data-mas-datos-campo="aerolinea"] input', 'Vuel')
        await a.esp(300)
        debe(await hay('[data-aerolinea-sugerida="Vueling"]'), '«Vuel» sugiere Vueling')
        await clic('[data-aerolinea-sugerida="Vueling"]')
        await escribir('[data-vuelo-codigo="principal"]', 'zz1802')
        await a.esp(400)
        debe(/Aerolínea de Prueba/.test(await texto('[data-aerolinea-sola]')), `ZZ → ${await texto('[data-aerolinea-sola]')}`)
        debe((await ev(`[...document.querySelectorAll('[data-vuelo-codigo="principal"]')].pop().value`)) === 'ZZ1802', 'el número, en mayúsculas')
        if (!aMano) await foto('e_hoja')
        await escribir('[data-vuelo-codigo="principal"]', 'vy6100')
        await a.esp(300)
        // §5 · Con pase, la tarjeta se lee entera.
        await ver('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]')
        if (!(await clic('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]'))) { await clic('[data-tarjeta-fila="yo"] button'); await a.esp(300); await clic('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]') }
        await subir(bcbp('PENA/ERIC', 'BCN', DEST, '6100', julianDe(HOY), '14C'))
        await a.esp(2500)
        const campo = (c) => ev(`(() => { const e = [...document.querySelectorAll('[data-mas-datos-campo="${c}"]')].pop(); if (!e) return null; return e.value ?? e.querySelector('input')?.value ?? e.innerText })()`)
        debe((await ev('window.__lecturas')) >= 1, 'se llama al lector')
        debe((await campo('terminal')) === '1' && (await campo('localizador')) === 'ABC123' && (await ev(`[...document.querySelectorAll('[data-campo-de-hora="embarque"] [data-campo-de-hora-texto]')].pop()?.textContent`)) === '09:55', `terminal, localizador y embarque: ${await campo('terminal')} · ${await campo('localizador')} `)
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1800)
        await cerrarTodo()
        // §1 · La tarjeta: «Billetes» y el desplegable cerrado.
        await ver(T)
        await clic(`${T} [data-billete-datos-fila]`)
        await a.esp(700)
        const t = await texto(T)
        debe(/Billetes/.test(t) && !/Billetes · /.test(t), 'arriba, solo «Billetes»')
        debe((await hay(`${T} [data-tarjetas-grupo="cerrado"]`)) && /Tarjetas de embarque · 1 de 3/.test(t), `el desplegable, cerrado: ${await texto(`${T} [data-tarjetas-grupo]`)}`)
        const abajo = () => ev(`(() => { const d = document.querySelector('${T.replace(/'/g, "\\'")}'); const b = [...d.querySelectorAll('button')].filter((x) => /Añade tu tarjeta de embarque/.test(x.textContent)); return b.length })()`)
        await clic(`${T} [data-tarjetas-grupo-fila]`)
        await a.esp(500)
        const abierto = await texto(`${T} [data-tarjetas-grupo]`)
        debe(/14C/.test(abierto) && (abierto.match(/Subir/g) ?? []).length === 2, `las tres personas: ${abierto}`)
        if (!aMano) await foto('e_tarjeta')
        // Cerrado cada vez que se vuelve a abrir la tarjeta.
        await clic(`${T} [data-billete-datos-fila]`)
        await a.esp(500)
        await clic(`${T} [data-billete-datos-fila]`)
        await a.esp(700)
        debe((await hay(`${T} [data-tarjetas-grupo="cerrado"]`)) && !(await hay(`${T} [data-mas-datos-plegable="abierto"]`)), 'al volver a abrir, todo cerrado')
        // La vuelta, sin mi tarjeta: el botón de abajo está fuera del desplegable.
        const V = '[data-blk="llegada"] [data-mitad="departure"]'
        await ver(V)
        await clic(`${V} [data-billete-datos-fila]`)
        await a.esp(700)
        debe((await hay(`${V} [data-tarjetas-grupo="cerrado"]`)) && /Sube todas las tarjetas de embarque|Falta la tarjeta de embarque|Faltan \d+ tarjetas de embarque/.test(await texto(V)), `el botón de abajo, a la vista (V127a: dice lo que falta): ${await texto(V)}`)
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
