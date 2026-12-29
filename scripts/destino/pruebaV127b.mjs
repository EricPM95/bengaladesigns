// (V127b) Con pase: la tarjeta entera, la reserva (nombres, bebé, precio, escalas), varias capturas y el botón de junto a la X. `app`: Chrome (Roma y Lanzarote), con el lector del servidor simulado.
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
  const { quienesDelPapel } = await v.ssrLoadModule('/src/lib/pasajerosDelPapel.ts')
  const gente = [{ id: 'yo', nombre: 'eric peña' }, { id: 'ali', nombre: 'ali ruiz' }, { id: 'abu', nombre: 'abuelo' }]
  const papel = [{ nombre: 'Eric Peña Soler', bebe: false }, { nombre: 'Noelia Alicia Ruiz Campos', bebe: false }, { nombre: null, bebe: true }]
  let q = quienesDelPapel(papel, gente)
  debe(q.ids.join() === 'yo,ali' && q.todos && q.hayBebe && q.bebeId === null, `§2: «Noelia Alicia…» es ALI, sin preguntar; el bebé no está (${JSON.stringify(q)})`)
  q = quienesDelPapel(papel, [...gente, { id: 'ju', nombre: 'juliette', edad: 0 }])
  debe(q.bebeId === 'ju', '§4: el bebé del viaje se marca solo')
  const { grupoDelTramo } = await v.ssrLoadModule('/src/lib/billetesDelGrupo.ts')
  const g = grupoDelTramo([{ tipo: 'vuelo', refId: 'arrival', clave: 'ju', datos: { enBrazos: true } }], [...gente, { id: 'ju', nombre: 'juliette', edad: 0 }], 'yo', null)
  debe(g.total === 3, `§4: en brazos no cuenta en «N de M» (${g.total})`)
  await v.close()
  const { limpiarLecturaBillete } = await import('../../server/billete/lectura.js')
  const l = limpiarLecturaBillete({ precio_total: 187.40, moneda: 'eur', pasajeros: [{ nombre: 'Eric', bebe: false, dni: '00000000X' }, { bebe: true }], hora_embarque: '07:50', equipaje: '1 maleta 23 kg' })
  debe(l.total?.amount === 187.40 && l.total.currency === 'EUR' && l.pasajeros.length === 2 && !('dni' in l.pasajeros[0]) && l.hora_embarque === '07:50' && l.equipaje === '1 maleta 23 kg', `el servidor: precio, pasajeros sin documento, embarque y equipaje ${JSON.stringify(l.pasajeros)}`)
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

        // §1 · Con pase, la tarjeta se lee entera desde el botón de abajo.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await simular({ ...reserva, tramos: null, pasajeros: null, total: null, localizador: null })
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(900)
        await subir(INPUT, t('PENA/ERIC', '6100', julianDe(HOY), '14C'))
        await a.esp(2000)
        const bil = await ev(`(async () => (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().datos.arrival ?? null)()`)
        debe(bil?.terminal === '1' && bil?.embarque === '07:50' && bil?.equipaje === '1 maleta 23 kg', `§1: terminal, embarque y equipaje leídos (${bil?.terminal}, ${bil?.embarque}, ${bil?.equipaje})`)
        debe(!/Actualizado con/.test(await texto('[data-blk="llegada"]')), '§1: (V129x) rellenar huecos no saca la línea')
        await subir(INPUT, t('RUIZ/ALI').replace('ABC123', 'ALI777'))
        await a.esp(1500)
        debe((await guardadas()) === 'ali,yo', 'las dos guardadas')
        await clic('[data-blk="llegada"] [data-tarjetas-grupo] button')
        await a.esp(700)
        const loc = '[data-blk="llegada"] [data-de-cada-uno-localizador="ali"]'
        debe(await hay(loc), `§1: su localizador, por ser otro: ${await texto(loc)}`)
        debe(!(await hay('[data-blk="llegada"] [data-de-cada-uno-localizador="yo"]')), '§1: el que es igual no se repite')
        await ver(loc)
        await clic(loc)
        await a.esp(400)
        debe(/Localizador copiado/.test(await toast()), '§1: tocarlo lo copia')
        if (!aMano) await foto('1_localizador')

        // §4 de la V127a · La tarjeta por el botón de junto a la X: aviso y nada.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        debe(await abrirHoja(), 'la hoja del vuelo')
        await simular(reserva)
        await subir(EN_LA_X, t('PENA/ERIC'))
        debe(/Esto es una tarjeta de embarque/.test(await hoja()) && (await guardadas()) === '', `junto a la X, una tarjeta: ${await hoja()}`)
        await cerrarTodo()
        await abrirHoja()
        await simular({ ...reserva, tramos: null, origen: punto('AGP', 'Málaga'), destino: punto('BCN', 'Barcelona'), fecha: '2026-06-09' })
        await subir(EN_LA_X, 'https://reserva.example/X')
        debe(/no es de tu viaje/.test(await hoja()), `junto a la X, otra reserva: ${await hoja()}`)
        await cerrarTodo()

        // §2 y §4 · La reserva de ida y vuelta: quién va, el bebé y el precio.
        await montar(aMano, 3)
        await abrirHoja()
        await simular(reserva)
        await subir(EN_LA_X, 'https://reserva.example/ABC123')
        await a.esp(1500)
        debe(await esperar('[data-bloque-bebe]'), '§4: «La reserva incluye un bebé»')
        debe(/0 de 2/.test(await texto('[data-tarjetas-contador]')), `§2: van los que dice la reserva: ${await texto('[data-tarjetas-contador]')}`)
        const precio = await ev(`[...document.querySelectorAll('[role=dialog]')].pop().querySelector('[data-mi-vuelo-extra] input')?.value ?? ''`)
        debe(/187,4|187\.4/.test(precio), `§4: el precio, también junto a la X (${precio})`)
        await ver('[data-bloque-bebe]')
        if (!aMano) await foto('4_bebe')
        await clic('[data-bebe-anadir]')
        await a.esp(700)
        await escribir('[data-bebe-nombre]', 'Juliette')
        await a.esp(300)
        await clic('[data-bebe-guardar]')
        await a.esp(1200)
        debe(!(await hay('[data-bloque-bebe]')) && /JULIETTE/i.test(await texto('[data-mi-vuelo-quien]')), '§4: añadido y en «¿Quién va?»')
        debe(/BEBÉ/i.test(await texto('[data-mi-vuelo-extra]')), '§4: en «¿Quién lo ha pagado?», BEBÉ (V130j)')
        if (!aMano) await foto('4_anadido')
        // (V130j) «Va en brazos» ya marcada en la hoja del vuelo, y se puede quitar.
        await ev(`(() => { const f = [...document.querySelectorAll('[data-tarjeta-fila]')].find((x) => /JULIETTE/i.test(x.textContent)); f?.scrollIntoView({ block: 'center' }); f?.querySelector('[data-tarjeta-abrir]')?.click(); return true })()`)
        await a.esp(900)
        const sw = () => ev(`document.querySelector('[data-tarjeta-abierta=\\"1\\"] [data-va-en-brazos]')?.getAttribute('data-va-en-brazos') ?? 'NO ESTA'`)
        debe((await sw()) === '1', `V130j: «Va en brazos» marcada de partida (${await sw()})`)
        if (!aMano) await foto('4_brazos')
        await clic('[data-va-en-brazos]')
        await a.esp(600)
        debe((await sw()) === '0', `V130j: y se puede quitar (${await sw()})`)
        await cerrarTodo()
        await ev(`(() => { window.fetch = window.__real; return true })()`)
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
