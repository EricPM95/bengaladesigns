// (V131b) Varios archivos en «Sube tu reserva» y la alerta «tu papel dice otra cosa». Sin pantalla y `app` (Chrome; Roma y Lanzarote, nuestra ruta y «la hago yo»).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. Sin pantalla')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { cambioSi, preguntaDelPapel } = await v.ssrLoadModule('/src/lib/papelDiceOtra.ts')
  const h = preguntaDelPapel('entrada', cambioSi('hora', 'Hora', '10:00', '09:00'))
  debe(h.titulo === 'Tu entrada dice otra hora' && h.si === 'Sí, a las 09:00' && h.no === 'No, dejar las 10:00', `§2: una hora (${h.titulo} · ${h.si} · ${h.no})`)
  const d = preguntaDelPapel('entrada', cambioSi('dia', 'Día', '2027-01-21', '2027-01-20'))
  debe(d.titulo === 'Tu entrada es de otro día' && d.si === 'Sí, al miércoles 20' && d.no === 'No, dejarla el jueves', `§2: otro día (${d.si} · ${d.no})`)
  const v2 = preguntaDelPapel('reserva', [...cambioSi('hora', 'Hora', '10:00', '09:00'), ...cambioSi('reserva', 'Nº de reserva', 'ABC123', 'XYZ789')])
  debe(v2.titulo === 'Tu reserva dice otra cosa' && v2.lineas.length === 2 && v2.si === 'Sí, cambiarlo' && v2.no === 'No, dejar lo mío', '§2: varios, una sola alerta')
  debe(cambioSi('reserva', 'x', 'abc 123', 'ABC123').length === 0 && cambioSi('hora', 'x', '9:00', '09:00').length === 0 && cambioSi('hora', 'x', '', '09:00').length === 0, '§2: lo mismo escrito de otra forma, o nada escrito, no pregunta')
  await v.close()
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
      // El lector del servidor, simulado (ninguna petición sale a ningún sitio).
      await ev(`(() => { const f = window.fetch; window.__enviados = []; window.__hora = '11:00'; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { const b = JSON.parse(o.body); window.__enviados.push(b.files ? b.files.length : 1); await new Promise((x) => setTimeout(x, 400)); return new Response(JSON.stringify({ modo: 'avion', tipo: 'reserva', numero: 'VY 6100', compania: 'Vueling', localizador: null, fecha: null, fecha_llegada: null, hora_salida: null, hora_llegada: window.__hora, hora_embarque: null, asiento: null, coche: null, origen: { ciudad: 'Barcelona', codigo: 'BCN', terminal: null, puerta: null }, destino: { ciudad: JSON.parse(window.__base).destination, codigo: null, terminal: null, puerta: null }, tramos: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      const elegir = async (selector, cuantos) => {
        await ev(`(async () => {
          const dt = new DataTransfer()
          for (let i = 0; i < ${cuantos}; i++) {
            const c = document.createElement('canvas'); c.width = 600; c.height = 900
            const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 900); g.fillStyle = '#111'; g.font = '40px sans-serif'; g.fillText('Captura ' + (i + 1), 80, 120)
            const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
            dt.items.add(new File([blob], 'captura' + i + '.png', { type: 'image/png' }))
          }
          const input = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); if (!input) return false; input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
          return true })()`)
        await a.esp(2800)
      }
      const horaGuardada = async () => { await clic('[data-mi-vuelo-guardar]'); await a.esp(1500); await cerrarTodo(); await a.esp(400); return ev(`${R}.getState().route.arrivalFlightTime`) }
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const uno = "cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] },"
        await ev(`(() => { window.__hora = '11:00'; return true })()`)
        // §2 · La hora del papel no cuadra: se pregunta. [No] deja lo escrito; [Sí] lo cambia.
        await montar(aMano, 1, uno)
        await abrirHoja().catch(() => {})
        await esperar('[data-subir-en-hoja-archivo]')
        await elegir('[data-subir-en-hoja-archivo]', 1)
        const alerta = await ev(`document.querySelector('[data-papel-dice-otra]')?.innerText.replace(/\\s+/g, ' ') ?? ''`)
        debe(/Tu reserva dice otra hora/.test(alerta) && /Sí, a las 11:00/.test(alerta) && /No, dejar las 10:35/.test(alerta), `§2: sale la alerta (${alerta.slice(0, 160)})`)
        debe(!(await hay('[data-papel-dice-otra] [aria-label=Cerrar]')), '§2: sin X')
        await foto(`${aMano ? 'mano' : 'ruta'}_alerta`)
        await clic('[data-papel-dice-no]')
        await a.esp(700)
        debe(!(await hay('[data-papel-dice-otra]')), '§2: con [No], se va')
        debe((await horaGuardada()) === '10:35', '§2: con [No], se queda lo escrito')
        await montar(aMano, 1, uno)
        await abrirHoja().catch(() => {})
        await esperar('[data-subir-en-hoja-archivo]')
        await elegir('[data-subir-en-hoja-archivo]', 1)
        await clic('[data-papel-dice-si]')
        await a.esp(700)
        debe((await horaGuardada()) === '11:00', '§2: con [Sí], se cambia')
        debe(!(await hay('[data-linea-naranja], [data-aviso-de-documento]')), '§2: sin línea naranja')
        // §1 · Tres capturas a la vez: una lectura, un solo documento con las tres.
        await montar(aMano, 1, uno)
        await ev(`(() => { window.__enviados = []; window.__hora = '10:35'; return true })()`)
        await abrirHoja().catch(() => {})
        await esperar('[data-la-reserva="vuelo"] input[type=file]')
        debe(await ev(`[...document.querySelectorAll('[data-la-reserva="vuelo"] input[type=file]')].pop().multiple`), '§1: el selector deja elegir varios')
        await elegir('[data-la-reserva="vuelo"] input[type=file]', 3)
        await a.esp(1500)
        debe((await ev(`JSON.stringify(window.__enviados)`)) === '[3]', `§1: una sola lectura con las tres (${await ev('JSON.stringify(window.__enviados)')})`)
        const doc = await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((x) => x.clave === 'comun' && x.datos?.archivo); const v = await import('/src/lib/variosArchivos.ts'); return d && v.esVarias(d.datos.archivo.url) ? v.paginasDeVarias(d.datos.archivo.url).length : 0 })()`)
        debe(doc === 3, `§1: un documento con las 3 páginas (${doc})`)
        await ev(`(() => { [...document.querySelectorAll('[data-la-reserva="vuelo"] [data-documento-miniatura]')].pop()?.click(); return true })()`)
        await a.esp(900)
        debe((await ev(`document.querySelectorAll('[data-visor-pagina]').length`)) === 3, '§1: al abrirlo, las tres seguidas')
        await foto(`${aMano ? 'mano' : 'ruta'}_visor`)
        await clic('[data-visor-cerrar]')
        await a.esp(400)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
