// (V129y) Reservas: equipaje, asiento, localizador y lo que se lee. Sin pantalla y `app` (Chrome, Roma y Lanzarote, con el lector del servidor simulado).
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
  const q = quienesDelPapel([{ nombre: 'Eric Peña', bebe: false, equipaje: 'equipaje de mano' }, { nombre: 'Ali Ruiz', bebe: false, equipaje: '1 maleta de 23 kg' }], gente)
  debe(q.equipajes.yo === 'equipaje de mano' && q.equipajes.ali === '1 maleta de 23 kg', `§2: cada equipaje a su persona (${JSON.stringify(q.equipajes)})`)
  const { asignarTarjetas } = await v.ssrLoadModule('/src/lib/asignarTarjetas.ts')
  const c = (nombre) => ({ texto: `M1${nombre.padEnd(20).slice(0, 20)}EABC123 BCNFCOVY 6100 290Y014C0001 100` })
  const r = asignarTarjetas([c('PENA/ERIC'), c('RUIZ/ALI'), c('LOPEZ/PEPE')], { gente, van: ['yo', 'ali'], pedido: 'yo', apodos: {}, conTarjeta: () => false, tripId: null })
  debe(r.puestas.length === 2 && r.sueltas.length === 1 && /LOPEZ/i.test(r.sueltas[0].nombre ?? ''), `§3: dos puestas y una suelta (${r.puestas.length}, ${JSON.stringify(r.sueltas.map((x) => x.nombre))})`)
  const { textoDeTarjetaSuelta } = await v.ssrLoadModule('/src/components/route/reservas/TarjetaSuelta.tsx')
  debe(textoDeTarjetaSuelta(3, 1, 'PEPE LOPEZ').titulo === 'De las 3 tarjetas, una es de PEPE LOPEZ, que no está en el viaje.', '§3: el texto de una')
  debe(textoDeTarjetaSuelta(3, 2, 'PEPE LOPEZ').titulo === 'De las 3 tarjetas, 2 no son de nadie del viaje', '§3: el texto de varias')
  await v.close()
  const { limpiarLecturaBillete } = await import('../../server/billete/lectura.js')
  const l = limpiarLecturaBillete({ pasajeros: [{ nombre: 'Eric', bebe: false, equipaje: '1 maleta de 23 kg', dni: 'X' }] })
  debe(l.pasajeros[0].equipaje === '1 maleta de 23 kg' && !('dni' in l.pasajeros[0]), 'el servidor: el equipaje de cada pasajero')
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

        const dentro = () => texto('[data-mi-vuelo-extra]')
        const masDatos = () => ev(`(() => { const m = [...document.querySelectorAll('[data-mas-datos=cerrado] [data-mas-datos-boton]')].pop(); m?.click(); return true })()`)
        const campo = (x) => ev(`[...document.querySelectorAll('[role=dialog] [data-mas-datos-campo="${x}"] input, [role=dialog] input[data-mas-datos-campo="${x}"]')].pop()?.value ?? null`)

        // §2 · La reserva de ida y vuelta desde «Añadir mi vuelo»: precio y equipaje de cada uno.
        await montar(aMano, 3)
        await ev(`(async () => { const st = ${R}; st.setState((q) => ({ route: { ...q.route, arrivalFlightTime: null, arrivalCodigo: null, arrivalCompania: null, arrivalOtraHora: null, departureFlightTime: null, departureCodigo: null, departureCompania: null, departureOtraHora: null, cuentasEntre: {} } })); return true })()`)
        await a.esp(900)
        await simular({ ...reserva, asiento: null, equipaje: null, tramos: [ida, vuelta], pasajeros: [{ nombre: 'Eric Peña', bebe: false, equipaje: 'equipaje de mano' }, { nombre: 'Ali Ruiz', bebe: false, equipaje: 'equipaje de mano' }, { nombre: 'Pepe Sol', bebe: false, equipaje: '1 maleta de 23 kg' }] })
        await subir('[data-billete-archivo]', 'https://reserva.example/ABC123')
        debe(await esperar('[data-ida-y-vuelta]'), '§2: la ida y la vuelta juntas')
        await a.esp(1200)
        const precio = await ev(`[...document.querySelectorAll('[role=dialog]')].pop().querySelector('[data-mi-vuelo-extra] input')?.value ?? ''`)
        debe(/187,4|187\.4/.test(precio), `§2: el precio se lee (${precio})`)
        for (const id of ['yo', 'ali', 'pepe']) {
          const fila = await texto(`[role=dialog] [data-tarjeta-fila="${id}"]`)
          debe(id === 'pepe' ? /1 maleta de 23 kg/.test(fila) : /equipaje de mano/.test(fila), `§1 y §2: ${id}, sin tarjeta: ${fila}`)
        }
        await masDatos()
        await a.esp(400)
        debe(!(await hay('[role=dialog] [data-mas-datos] [data-mas-datos-campo="equipaje"]:not([data-tarjetas-de-embarque] *)')), '§1: el equipaje ya no está en «Más datos»')
        await ver('[data-tarjeta-fila="pepe"]')
        if (!aMano) await foto('1_sin_tarjeta')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(2000)
        await cerrarTodo()
        const eq = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival' && d.datos?.equipaje).map((d) => d.clave + ':' + d.datos.equipaje).sort().join(' | '))()`)
        debe(/ali:equipaje de mano/.test(eq) && /pepe:1 maleta de 23 kg/.test(eq), `§2: guardado en su fila (${eq})`)
        if (!(await hay('[data-mitad="arrival"]'))) { await clic('[data-llegada-cabecera]'); await a.esp(900) }
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(900)
        await clic('[data-blk="llegada"] [data-tarjetas-grupo] button')
        await a.esp(700)
        debe(/1 maleta de 23 kg/.test(await texto('[data-blk="llegada"] [data-de-cada-uno="pepe"]')), `§1: fuera, bajo su nombre: ${await texto('[data-blk="llegada"] [data-de-cada-uno="pepe"]')}`)
        debe(!/→/.test(await texto('[data-blk="llegada"] [data-de-cada-uno="pepe"] [data-de-cada-uno-equipaje]')), '§1: fuera, sin la ruta')
        debe(!(await hay('[data-blk="llegada"] [data-mitad="arrival"] [data-fila-fina="equipaje"], [data-blk="llegada"] [data-mitad="arrival"] [data-fila-fina="equipaje-reserva"]')), '§1: fuera tampoco en «Más datos»')
        await ver('[data-blk="llegada"] [data-de-cada-uno="pepe"]')
        if (!aMano) await foto('1_fuera')

        // §1 · Mayúsculas · §5 · El localizador · §6 · Colores.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await simular({ ...reserva, tramos: null, pasajeros: null, total: null, localizador: null, equipaje: null, asiento: null })
        debe(await abrirHoja(), 'la hoja del vuelo')
        const caraDentro = await ev(`(() => { const e = [...document.querySelectorAll('[role=dialog] [data-tarjeta-fila="ali"]')].pop()?.firstElementChild; const c = [...(e?.querySelectorAll('span') ?? [])].find((x) => /rounded-full/.test(x.className)); return c ? getComputedStyle(c).backgroundColor : null })()`)
        await clic('[role=dialog] [data-tarjeta-fila="ali"] [data-tarjeta-abrir]')
        await a.esp(600)
        await escribir('[role=dialog] [data-mas-datos-campo="asiento"]', '14e')
        await a.esp(400)
        debe((await campo('asiento')) === '14E', `§1: en mayúscula (${await campo('asiento')})`)
        await masDatos()
        await a.esp(400)
        await escribir('[role=dialog] [data-mas-datos-campo="terminal"]', 't1')
        await escribir('[role=dialog] [data-mas-datos-campo="puerta"]', 'b12')
        await a.esp(400)
        debe((await campo('terminal')) === 'T1' && (await campo('puerta')) === 'B12', `§1: terminal y puerta (${await campo('terminal')}, ${await campo('puerta')})`)

        // §4 · Sin pase, una tarjeta en el bloque de la reserva: aviso y no se guarda.
        await cerrarTodo()
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await ev(`(async () => { (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: true, leido: true }); return true })()`)
        await a.esp(700)
        await abrirHoja()
        await subir('[role=dialog] [data-la-reserva] input[type=file]', t('PENA/ERIC'))
        debe(/Esto es una tarjeta de embarque, no la reserva/.test(await hoja()), `§4: ${await hoja()}`)
        const comun = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.clave === 'comun').length)()`)
        debe(comun === 0, `§4: no se guarda como reserva (${comun})`)
        if (!aMano) await foto('4_tarjeta_en_la_reserva')
        await ev(`(async () => { (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: false }); return true })()`)

        // §3 · Tres tarjetas y una no es de nadie · §5 · El localizador de la primera.
        await cerrarTodo()
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali'], vuelta: ['yo', 'ali'] },")
        await simular({ ...reserva, tramos: null, pasajeros: null, total: null, localizador: null, equipaje: null, asiento: null })
        await abrirHoja()
        await subir('[role=dialog] [data-tarjeta-archivo]', t('PENA/ERIC'), t('RUIZ/ALI').replace('ABC123', 'ALI777'), t('LOPEZ/JUAN'))
        debe(await esperar('[data-hoja-papel-no-cuadra="tarjeta-suelta"]'), '§3: pregunta por la que no cuadra')
        debe(/De las 3 tarjetas, una es de JUAN LOPEZ, que no está en el viaje\./.test(await hoja()) && /¿De quién es\?/.test(await hoja()), `§3: ${await hoja()}`)
        if (!aMano) await foto('3_suelta')
        await clic('[data-hoja-papel-no-cuadra="tarjeta-suelta"] [data-papel-principal]')
        await a.esp(700)
        debe(await hay('[data-tarjeta-para="pepe"]'), '§3: la lista de la gente del viaje')
        await clic('[data-tarjeta-para="pepe"]')
        await a.esp(1500)
        for (const id of ['yo', 'ali', 'pepe']) debe(await hay(`[role=dialog] [data-tarjeta-fila="${id}"][data-tarjeta-puesta]`), `§3: ${id} con su tarjeta`)
        await masDatos()
        await a.esp(400)
        const loc = await campo('localizador')
        debe(loc === 'ABC123', `§5: el de la primera tarjeta, en «Más datos» (${loc})`)
        const filaLoc = () => hay('[role=dialog] [data-tarjeta-localizador="ali"]')
        debe(await filaLoc(), '§5: el distinto, en su fila')
        debe(!(await hay('[role=dialog] [data-tarjeta-localizador="yo"]')), '§5: el igual no se repite')
        await escribir('[role=dialog] [data-mas-datos-campo="localizador"]', '')
        await a.esp(500)
        debe(!(await filaLoc()) && !(await hay('[role=dialog] [data-tarjeta-localizador="yo"]')), '§5: al borrar el de la reserva no salta a la fila')
        await ev(`(() => { window.fetch = window.__real; return true })()`)
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
