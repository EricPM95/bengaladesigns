// (V128b) Reenviar el correo, Mis correos, tu nombre y apellidos y casar nombres. `app`: Chrome, sin Supabase.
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

        await montar(aMano, 2)
        // §1 · La ventanita con pase
        await ev(`(async () => { const { createRoot } = await import('/node_modules/.vite/deps/react-dom_client.js').catch(() => ({})); return true })()`)
        await ev(`(async () => {
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const q = { select: () => q, eq: () => q, order: () => Promise.resolve({ data: [{ id: 'm1', correo: 'trabajo@ejemplo.example', confirmado_en: null, enviado_en: new Date().toISOString() }, { id: 'm2', correo: 'viejo@ejemplo.example', confirmado_en: null, enviado_en: '2020-01-01T00:00:00Z' }], error: null }), maybeSingle: () => Promise.resolve({ data: null, error: null }), delete: () => ({ eq: () => Promise.resolve({ error: null }) }), upsert: () => Promise.resolve({ error: null }) }
          const antes = supabase.from
          supabase.from = (t) => (t === 'mis_correos' || t === 'nombres_completos' ? q : antes(t))
          ;(await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState().pedirPuerta('alojamiento')
          return true })()`)
        await a.esp(1500)
        await clic('[data-subir-en-hoja]')
        debe(await esperar('[data-reenviar-el-correo]'), 'sale [Reenviar el correo] en la ventanita con pase')
        if (!aMano) await foto('ventanita')
        await clic('[data-reenviar-el-correo]')
        await a.esp(700)
        debe(/reservas@jutrip\.app/.test(await texto('[data-hoja-reenviar-correo]')), 'la hoja «Reenvía el correo» con la dirección')
        if (!aMano) await foto('reenviar')
        await clic('[data-reenviar-entendido]')
        await a.esp(500)
        await cerrarTodo()
        // §2 y §4 · Ajustes
        await ev(`(async () => { (await import('/src/store/useAjustesUi.ts')).useAjustesUi.getState().abrir(); return true })()`)
        debe(await esperar('[data-ajustes-pantalla]'), 'Ajustes abierto')
        await clic('[data-ajustes-pantalla] [data-fila="mis-correos"], [data-ajustes-pantalla] [data-ajuste="mis-correos"]')
        if (!(await hay('[data-hoja-mis-correos]'))) await ev(`(() => { [...document.querySelectorAll('[data-ajustes-pantalla] button, [data-ajustes-pantalla] [role=button]')].find((b) => /Mis correos/.test(b.innerText))?.click(); return true })()`)
        debe(await esperar('[data-otro-correo]'), 'Mis correos: ' + (await texto('[data-hoja-mis-correos]')))
        debe(await hay('[data-otro-correo="pendiente"]') && (await hay('[data-otro-correo="caducado"] [data-reenviar-enlace]')), 'uno pendiente y otro caducado con [Reenviar enlace]')
        if (!aMano) await foto('mis_correos')
        await cerrarTodo()
        await ev(`(async () => { (await import('/src/store/usePedirNombre.ts')).usePedirNombre.setState({ abierta: true }); return true })()`)
        debe(await esperar('[data-nombre-completo]'), 'la pantalla del nombre y apellidos')
        if (!aMano) await foto('nombre')
        await ev(`(async () => { (await import('/src/store/usePedirNombre.ts')).usePedirNombre.getState().cerrar(); (await import('/src/store/useAjustesUi.ts')).useAjustesUi.setState({ pantalla: null }); return true })()`)
        // §4 · casar nombres con el nombre completo
        const casa = await ev(`(async () => { const b = await import('/src/lib/billetesDelGrupo.ts'); const p = [{ id: 'a', nombre: 'Ali', completo: 'Alicia Prueba Ejemplo' }, { id: 'b', nombre: 'Leo' }]; return [b.acertarPersona('EJEMPLO ALICIA', p).persona?.id ?? null, b.nombreNoCuadra('Alicia Prueba', p[0]), b.acertarPersona('OTRA GENTE', p).persona?.id ?? null] })()`)
        debe(casa[0] === 'a' && casa[1] === false && casa[2] === null, 'los nombres casan con cualquiera de sus apellidos: ' + JSON.stringify(casa))
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
