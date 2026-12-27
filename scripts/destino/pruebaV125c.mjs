// (V125c) La tarjeta va sola a su recuadro; la tarjeta grande con todas las personas (subir desde ella, QR en blanco); «Subir reserva» con la ida puesta.
//   `app`: Chrome (Roma y Lanzarote). `safari`: el motor de Safari con un iPhone emulado (Roma).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. El código')
const flujo = fs.readFileSync('src/components/route/reservas/LlegadaYVuelta.tsx', 'utf8')
debe(/!leg\.done && leg\.mode !== 'coche'\) flujo\.abrirPuerta/.test(flujo), 'en DÍAS, añadir lo que falta pasa por «Subir reserva»')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { duenoDeLaTarjeta } = await v.ssrLoadModule('/src/lib/papelDelViaje.ts')
  const p = [['ali', 'ali'], ['abuelo', 'abuelo'], ['marta', 'marta ruiz'], ['mar', 'maria sol']].map(([id, nombre]) => ({ id, nombre }))
  const de = (n) => duenoDeLaTarjeta(n, p)?.id ?? null
  debe(de('Alicia Garcia') === 'ali', `ALICIA GARCIA es ALI (${de('Alicia Garcia')})`)
  debe(de('Lucia Martin') === null, 'LUCIA MARTIN no es de nadie')
  debe(de('Pepe Lopez') === null, 'PEPE LOPEZ, sin aprender, no es de nadie')
  debe(duenoDeLaTarjeta('Pepe Lopez', p, { 'pepe lopez': 'abuelo' })?.id === 'abuelo', 'aprendido en este viaje, ABUELO')
  debe(de('Pedro Ruiz') === null, 'el apellido solo no basta')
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
    const abrirHoja = async () => {
      await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
      return esperar('[data-tarjetas-de-embarque]')
    }
    /** El orden en pantalla de las piezas de la hoja. */
    const ordenEnPantalla = () => ev(`(() => { const d = ${D}; return ['[data-mi-vuelo-lados]', '[data-mi-vuelo-quien]', '[data-tarjetas-de-embarque]', '[data-mas-datos]', '[data-mi-vuelo-extra]'].map((s) => d.querySelector(s)?.getBoundingClientRect().top ?? null) })()`)
    /** ¿Se VE y se puede tocar ese botón? (lo que hay en su centro es él). */
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && getComputedStyle(e).visibility === 'visible' && (x === e || e.contains(x)) })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        // §3 · La tarjeta de ALICIA subida en el recuadro de PEPE va al de ALI.
        await montar(aMano, 4, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        debe(await abrirHoja(), 'la hoja del vuelo')
        const subirEn = async (fila, contenido) => {
          await ver(`[data-tarjeta-fila="${fila}"] [data-tarjeta-anadir]`)
          await clic(`[data-tarjeta-fila="${fila}"] [data-tarjeta-anadir]`)
          await subir(contenido)
        }
        await subirEn('pepe', bcbp('GARCIA/ALICIA', 'BCN', DEST, '6100', julianDe(HOY), '14D'))
        debe(await esperar('[data-aviso-con-deshacer]'), '(V127a) el aviso de abajo, con Deshacer')
        debe((await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta], [data-tarjeta-fila="ali"] [data-tarjeta-puesta]')) && !(await hay('[data-tarjeta-fila="pepe"] [data-tarjeta-puesta]')) && !(await hay('[data-hoja-papel-no-cuadra]')), 'en la de ALI, sin preguntar')
        await ev(`(() => { [...document.querySelectorAll('[data-aviso-con-deshacer] button')].find((b) => /Deshacer/.test(b.textContent))?.click(); return true })()`)
        await a.esp(600)
        debe((await hay('[data-tarjeta-fila="pepe"][data-tarjeta-puesta], [data-tarjeta-fila="pepe"] [data-tarjeta-puesta]')) && !(await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta], [data-tarjeta-fila="ali"] [data-tarjeta-puesta]')), '(V127a) Deshacer la devuelve a la fila de PEPE')
        await subirEn('pepe', bcbp('MARTIN/LUCIA', 'BCN', DEST, '6100', julianDe(HOY), '14E'))
        debe(await esperar('[data-hoja-papel-no-cuadra="otra-persona"]'), 'de nadie del viaje: pregunta')
        await cerrarTodo()

        // §4 · La tarjeta grande: todos los que van, la mía primero.
        await abrirHoja()
        await subirEn('yo', bcbp('PENA/ERIC', 'BCN', DEST, '6100', julianDe(HOY), '14C'))
        await a.esp(1200)
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1800)
        await cerrarTodo()
        const icono = '[data-blk="llegada"] [data-mitad="arrival"] [data-icono-documento]'
        await ver(icono)
        await clic(icono)
        await a.esp(1500)
        const grande = () => ev(`(() => { const d = document.querySelector('[data-billete-pantalla-completa]'); if (!d) return null
          return { paginas: d.querySelectorAll('[data-codigo-pagina]').length, sin: [...d.querySelectorAll('[data-codigo-sin-tarjeta]')].map((e) => e.getAttribute('data-codigo-sin-tarjeta')), subir: d.querySelectorAll('[data-codigo-subir]:not(:disabled)').length, texto: d.innerText.replace(/\\s+/g, ' ') } })()`)
        let g = await grande()
        debe(g?.paginas === 3 && g.sin.join() === 'ali,pepe' && g.subir === 2, `tres, sin tarjeta ALI y PEPE: ${JSON.stringify(g)}`)
        debe(/VY6100/.test(g?.texto ?? '') && /Aún sin tarjeta de embarque/.test(g?.texto ?? ''), 'el vuelo y «Aún sin tarjeta»')
        if (!aMano) await foto(`c_${safari ? 'safari_' : ''}grande`)
        await clic('[data-codigo-ampliar]')
        await a.esp(700)
        debe(await tocable('[data-codigo-en-blanco]'), 'el QR en blanco, por encima')
        if (!aMano) await foto(`c_${safari ? 'safari_' : ''}blanco`)
        await clic('[data-codigo-en-blanco]')
        await a.esp(500)
        debe(!(await hay('[data-codigo-en-blanco]')) && (await hay('[data-billete-pantalla-completa]')), 'un toque y se vuelve')
        // Subir desde la tarjeta de ALI.
        await ev(`(() => { document.querySelector('[data-codigo-sin-tarjeta="ali"] [data-codigo-subir]').click(); return true })()`)
        await a.esp(500)
        const q = await writeBarcode(bcbp('GARCIA/ALICIA', 'BCN', DEST, '6100', julianDe(HOY), '14D'), { format: 'QRCode', withQuietZones: true, scale: 8 })
        await ev(`(async () => {
          const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(${JSON.stringify(q.svg)}); await img.decode()
          const c = document.createElement('canvas'); c.width = 600; c.height = 900
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.imageSmoothingEnabled = false; g.drawImage(img, 100, 300, 400, 400)
          const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
          const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
          const input = document.querySelector('[data-blk="llegada"] [data-subir-tarjetas="arrival"]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
          return true })()`)
        await a.esp(2500)
        const de = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival' && d.codigo).map((d) => d.clave).sort().join())()`)
        debe(de === 'ali,yo', `guardada la de ALI (${de})`)
        await cerrarTodo()

        // §4 · Con «Recomendar»: el botón de otro, apagado.
        await ev(`(() => { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar'); return true })()`)
        await ev(`(async () => { ${R}.setState({ route: { ...${R}.getState().route } }); const g = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; g.setState({ gente: [...g.getState().gente] }); return true })()`)
        await a.esp(800)
        await clic(icono)
        await a.esp(1500)
        debe((await hay('[data-codigo-subir]:disabled')) && (await hay('[data-codigo-sin-permiso]')), `apagado y «Necesitas permiso para editar»: ${await texto('[data-billete-pantalla-completa]')}`)
        await clic('[data-billete-cerrar]')
        await ev(`(() => { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso'); return true })()`)
        await cerrarTodo()

        // §1 · Con la ida puesta, la vuelta también pregunta primero por la reserva.
        await montar(aMano, 2, "departureFlightTime: undefined, departureCodigo: null, departureCompania: null,")
        const falta = '[data-blk="llegada"] [data-falta-anadir="departure"]'
        debe(await esperar(falta), 'la línea de la vuelta que falta')
        await ver(falta)
        await ev(`(() => { window.__sinAnadirAMano = true; return true })()`)
        await clic(falta)
        await a.esp(1200)
        debe((await hay('[data-hoja-subir-reserva]')) && (await hay('[data-subir-reserva]')) && (await hay('[data-subir-reserva-mano]')), `la puerta: ${await texto('[role=dialog]')}`)
        debe(await abrirHoja(), 'el lápiz de la ida')
        // (V126a) El enlace de dentro de la hoja es ahora el botón redondo junto a la X.
        debe((await hay('[data-subir-en-hoja]')) && !(await hay('[data-hoja-subir-reserva-enlace]')), 'con el botón de subir junto a la X')
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
