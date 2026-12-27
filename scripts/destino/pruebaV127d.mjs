// (V127d) Tu tarjeta de embarque subida por otra persona también te sale a ti. `app`: Chrome, dos cuentas simuladas, sin Supabase.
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
    const subir = async (selector, ...contenidos) => {
      const svgs = []
      for (const x of contenidos) svgs.push((await writeBarcode(x, { format: 'QRCode', withQuietZones: true, scale: 8 })).svg)
      await ev(`(async () => {
        const c = document.createElement('canvas'); c.width = 600; c.height = 60 + 460 * ${svgs.length}
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false
        let y = 50
        for (const svg of ${JSON.stringify(svgs)}) { const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode(); g.drawImage(img, 100, y, 400, 400); y += 460 }
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
        const input = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); if (!input) return false; input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
        return true })()`)
      await a.esp(2500)
    }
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
    const BOTON = '[data-blk="llegada"] [data-mitad="arrival"] [data-boton-tarjetas]'
    const INPUT = '[data-blk="llegada"] [data-subir-tarjetas="arrival"]'
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) })()`)
    const guardadas = () => ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival' && d.codigo).map((d) => d.clave).sort().join())()`)
    const toast = () => ev(`(async () => (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? '')()`)
    const t = (nombre, vuelo = '6100', julian = julianDe(HOY), asiento = '14D') => bcbp(nombre, 'BCN', DEST, vuelo, julian, asiento)
    // El lector del servidor, simulado.
    const simular = (datos) => ev(`(async () => { if (!window.__real) window.__real = window.fetch; window.__lecturas = []; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { window.__lecturas.push(JSON.parse(o.body)); return new Response(JSON.stringify(${JSON.stringify(datos)}), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return window.__real(u, o) }; return true })()`)
    
    const punto = (codigo, ciudad, terminal = null) => ({ ciudad, codigo, nombre: ciudad, terminal, puerta: null })
    const tramo = (numero, fecha, salida, llegada, a, b) => ({ numero, compania: 'Vueling', fecha, fecha_llegada: null, hora_salida: salida, hora_llegada: llegada, origen: a, destino: b, asiento: null })
    const abrirHoja = async () => { await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`); return esperar('[data-tarjetas-de-embarque]') }
    const EN_LA_X = '[data-subir-en-hoja-archivo]'
    const hoja = () => texto('[data-hoja-papel-no-cuadra]')
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const ida = tramo('VY 6100', HOY, '08:30', '10:35', punto('BCN', 'Barcelona', '1'), punto(DEST, NOM))
        const vuelta = tramo('VY 6101', lanza ? '2026-11-13' : '2026-10-20', '19:35', '21:30', punto(DEST, NOM), punto('BCN', 'Barcelona'))
        const reserva = { modo: 'avion', ...ida, localizador: 'ZZT123', hora_embarque: '07:50', equipaje: '1 maleta 23 kg', total: { amount: 187.40, currency: 'EUR' }, pasajeros: [{ nombre: 'Eric Peña Soler', bebe: false }, { nombre: 'Noelia Alicia Ruiz Campos', bebe: false }, { nombre: null, bebe: true }], tramos: [ida, vuelta], codigo_caja: null, parece: 'vuelo' }

        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        const tarjeta = (quien, asiento) => bcbp(quien, 'BCN', DEST, '6100', julianDe(HOY), asiento)
        const filas = (lista) => ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; const t = new Date(Date.now() + 1000).toISOString()
          d.setState({ tripId: d.getState().tripId, docs: ${JSON.stringify(lista)}.map((x) => ({ tipo: 'vuelo', refId: 'arrival', para: [], nombre: null, localizador: null, personas: null, actualizado: t, ...x })) }); return true })()`)
        const fila = (clave, subidoPor, asiento, texto) => ({ clave, subidoPor, codigo: texto ? { texto, formato: 'qr', imagen: null, dibujo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>' } : null, datos: { asiento } })
        const mio = () => ev(`(async () => { const b = (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().datos.arrival; return JSON.stringify({ a: b?.asiento ?? null, c: b?.codigo?.texto ?? null }) })()`).then(JSON.parse)
        // Mi billete ya tenía algo guardado, más reciente que nada (el localizador): no debe tapar lo que me suben.
        await ev(`(async () => { const st = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const id = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId
          st.getState().poner(id, 'arrival', { horaRoma: null, localizador: 'ZZZ999', terminal: null, asiento: null, coche: null, codigo: null, codigoFuera: null, dueno: 'yo' }, { sinEspejo: true }); return true })()`)
        const T1 = tarjeta('PENA/ERIC', '14C'), T2 = tarjeta('RUIZ/ALI', '14E')
        await filas([fila('yo', 'ali', '14C', T1), fila('ali', 'ali', '14E', T2)])
        await a.esp(800)
        let m = await mio()
        debe(m.a === '14C' && m.c === T1, 'lo que sube ALI a mi nombre llega a mi billete: ' + m.a)
        if (!(await hay('[data-blk="llegada"] [data-billete-marmol]'))) { await clic('[data-llegada-cabecera]'); await a.esp(1200) }
        await a.esp(1200)
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(600)
        await clic('[data-blk="llegada"] [data-tarjetas-grupo] button')
        await a.esp(800)
        const card = await texto('[data-blk="llegada"] [data-mitad="arrival"]')
        debe(/14C/.test(card) && /14E/.test(card), 'en la tarjeta del vuelo salen las dos: ' + card.slice(0, 260))
        debe(/2 de 3/.test(card), 'y cuenta 2 de 3')
        if (!aMano) await foto('tarjeta')
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-lapiz]')
        await a.esp(1500)
        const hoja = await ev(`(() => { const d = ${D}; return d ? d.innerText.replace(/\\s+/g, ' ') + ' ' + [...d.querySelectorAll('input')].map((i) => i.value).join(' ') : '' })()`)
        debe(/14C/.test(hoja), 'en la hoja del lápiz, mi 14C')
        if (!aMano) await foto('hoja')
        await cerrarTodo()
        // Otra persona con permiso la quita: también se va de mi móvil.
        await filas([fila('ali', 'ali', '14E', T2)])
        await a.esp(800)
        m = await mio()
        debe(m.c === null, 'si la quitan, desaparece de mi móvil: ' + JSON.stringify(m).slice(0, 80))
        // La subo yo: sigue como antes.
        await ev(`(async () => { const st = (await import('/src/store/useBilleteStore.ts')).useBilleteStore; const id = (await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId
          st.getState().poner(id, 'arrival', { horaRoma: null, localizador: null, terminal: null, asiento: '9A', coche: null, codigo: { texto: ${JSON.stringify(T1)}, formato: 'qr', imagen: null }, codigoFuera: null, dueno: 'yo' }); return true })()`)
        await a.esp(800)
        const f = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((d) => d.clave === 'yo' && d.refId === 'arrival')?.datos?.asiento ?? null)()`)
        debe(f === '9A' && (await mio()).a === '9A', 'la que subo yo sigue yendo a mi fila')
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
