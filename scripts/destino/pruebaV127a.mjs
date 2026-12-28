// (V127a) Cada papel en su sitio: la regla única de las tarjetas, el botón que dice lo que falta y los avisos. `app`: Chrome (Roma y Lanzarote).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. La regla, sin pantalla')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { asignarTarjetas, textoBotonTarjetas } = await v.ssrLoadModule('/src/lib/asignarTarjetas.ts')
  const { revisarTarjetaDelVuelo } = await v.ssrLoadModule('/src/lib/papelDelViaje.ts')
  const gente = [['yo', 'eric peña'], ['ali', 'alicia ruiz'], ['abu', 'abuelo']].map(([id, nombre]) => ({ id, nombre }))
  const t = (n, a = '14C') => ({ texto: `M1${n.padEnd(20)}E${'ABC123'.padEnd(7)}BCNFCOVY ${'6100'.padEnd(5)}290Y${a.padStart(4, '0')}0001 100` })
  const base = { gente, van: ['yo', 'ali', 'abu'], pedido: null, apodos: {}, conTarjeta: () => false, tripId: 'x' }
  let r = asignarTarjetas([t('PENA/ERIC'), t('RUIZ/ALICIA')], base)
  debe(r.puestas.map((p) => p.id).join() === 'yo,ali' && !r.ajenas.length, 'dos en un archivo: cada una a su persona')
  r = asignarTarjetas([t('RUIZ/ALICIA')], { ...base, pedido: 'abu' })
  debe(r.puestas[0].id === 'ali' && r.movidas[0]?.de === 'abu', 'la de ALI subida en la fila de ABUELO va a ALI, con su «movida»')
  r = asignarTarjetas([t('GOMEZ/LUCIA')], base)
  debe(!r.puestas.length && r.ajenas.length === 1, 'sin fila y de nadie: no se guarda')
  r = asignarTarjetas([t('RUIZ/ALICIA')], { ...base, van: ['yo'] })
  debe(!r.puestas.length && r.noVan[0]?.id === 'ali', 'quien no va en este vuelo')
  debe(textoBotonTarjetas(3, [1, 2, 3].map(() => ({ nombre: 'X', yo: false })), 'tarjeta').texto === 'Sube todas las tarjetas de embarque', '0 de 3')
  const una = textoBotonTarjetas(3, [{ nombre: 'ABUELO', yo: false }], 'tarjeta')
  debe(una.texto === 'Falta la tarjeta de embarque de ABUELO' && una.nota === 'Desde aquí puedes subirlas todas de golpe.', 'falta una')
  debe(textoBotonTarjetas(3, [{ nombre: 'A', yo: false }, { nombre: 'B', yo: false }], 'tarjeta').texto === 'Faltan 2 tarjetas de embarque', 'faltan dos')
  debe(textoBotonTarjetas(3, [], 'tarjeta') === null, 'todas: sin botón')
  const vuelo = { kind: 'arrival', fecha: '2026-10-17', numeros: ['ZZ0'], destino: { ciudad: 'Roma' }, ciudadFuera: 'Barcelona (Josep Tarradellas Barcelona-El Prat Airport)' }
  const mal = await revisarTarjetaDelVuelo(t('RUIZ/ALICIA').texto, vuelo)
  debe(mal?.soloNumero === 'VY6100' && !/Tarradellas/.test(mal.gris), `solo cambia el número: se pregunta, con la ciudad corta (${mal?.gris})`)
  const otra = await revisarTarjetaDelVuelo(t('RUIZ/ALICIA').texto, { ...vuelo, fecha: '2026-10-25' })
  debe(otra && !otra.soloNumero && otra.lineas[0].partes.some((p) => p.mal), 'otro día: es otro vuelo, con lo que no coincide marcado')
  const { revisarFechasDelPapel } = await v.ssrLoadModule('/src/lib/papelDelViaje.ts')
  const fuera = revisarFechasDelPapel(['2026-06-09'], '2026-10-17', '2026-10-20', 'Roma')
  debe(fuera?.titulo === 'Esta reserva no es de tu viaje' && fuera.lineas.length === 2, '§3: hotel, coche y entradas: otro día, no es de tu viaje')
  debe(revisarFechasDelPapel(['2026-10-16', '2026-10-21'], '2026-10-17', '2026-10-20', 'Roma') === null, '§3: un hotel que toca el viaje vale')
  debe(revisarFechasDelPapel([null], '2026-10-17', '2026-10-20', 'Roma') === null, '§3: sin fecha en el papel no se puede saber')
  const fsx = await import('node:fs')
  for (const [f, veces] of [['alojamiento/HojaTuAlojamiento', 1], ['reservas/ReservaDelAlojamiento', 1], ['reservas/ReservaDelCoche', 1], ['reservas/HojaReservaExtra', 1], ['reservas/AddReservationSheet', 2], ['reservas/AnadirReserva', 1]]) {
    const n = fsx.readFileSync(`src/components/route/${f}.tsx`, 'utf8').split('revisarFechasDelPapel(').length - 1
    debe(n >= veces, `§3: ${f} lo comprueba (${n})`)
  }
  debe(fsx.readFileSync('src/components/route/reservas/AddReservationSheet.tsx', 'utf8').includes('Esta entrada era de'), '§1: la entrada de otra persona se dice, con Deshacer')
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
    const hoja = () => texto('[data-hoja-papel-no-cuadra]')
    const t = (nombre, vuelo = '6100', julian = julianDe(HOY), asiento = '14D') => bcbp(nombre, 'BCN', DEST, vuelo, julian, asiento)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(900)
        debe(/Sube todas las tarjetas de embarque/.test(await texto(BOTON)), `el botón: ${await texto(BOTON)}`)
        await ver(BOTON)
        if (!aMano) await foto('1_cerrada')
        await subir(INPUT, 'https://reserva.example/ABC123')
        debe(/Esto es la reserva/.test(await hoja()) && !(await hay('[data-papel-secundario]')) && (await guardadas()) === '', `la reserva: ${await hoja()}`)
        await cerrarTodo()
        await subir(INPUT, t('SOL/PEPE', '6100', julianDe(HOY) + 9))
        debe(/no es de tu viaje/.test(await hoja()) && (await hay('[data-no-coincide]')) && (await guardadas()) === '', `otro día: ${await hoja()}`)
        if (!aMano) await foto('2_no_es')
        await cerrarTodo()
        await subir(INPUT, t('PENA/ERIC', '6100', julianDe(HOY), '14C'), t('RUIZ/ALI'))
        debe((await guardadas()) === 'ali,yo' && /2 tarjetas guardadas/.test(await toast()), `dos a la vez: ${await guardadas()} · ${await toast()}`)
        await a.esp(600)
        debe(/Falta la tarjeta de embarque de PEPE/.test(await texto(BOTON)), `falta una: ${await texto(BOTON)}`)
        if (!aMano) await foto('3_falta')
        await subir(INPUT, t('SOL/PEPE', '1802', julianDe(HOY), '14E'))
        debe(/¿Es este vuelo\?/.test(await hoja()) && /VY1802/.test(await hoja()), `solo el número: ${await hoja()}`)
        await clic('[data-papel-principal]')
        await a.esp(1500)
        const num = await ev(`${R}.getState().route.arrivalCodigo`)
        debe(num === 'VY1802' && (await guardadas()) === 'ali,pepe,yo', `número corregido (${num}) y guardada`)
        debe(!(await hay(BOTON)) && (await hay('[data-tarjetas-completas]')), 'todas: sin botón y con ✓')

        // (V129d, B3) La vuelta, sin tarjetas: «0 de 3» cerrado; al abrir el billete, la línea del check-in.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        // La línea del check-in mira la fecha de verdad (no la simulada): se pone la del viaje de prueba mientras dura.
        await ev(`(() => { const D = window.__Date ?? (window.__Date = Date); window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [HOY_PRUEBA])) } static now() { return new D(HOY_PRUEBA).getTime() } }; return true })()`.replaceAll('HOY_PRUEBA', JSON.stringify(HOY + 'T12:00:00')))
        await clic('[data-blk="llegada"] [data-mitad="departure"] [data-vuelo-abrir]')
        await a.esp(900)
        const vuelta = await texto('[data-blk="llegada"] [data-mitad="departure"]')
        debe(/0 de 3/.test(vuelta) && !(await hay('[data-blk="llegada"] [data-mitad="departure"] [data-tarjeta-fila]')), `B3: «0 de 3» y la lista cerrada: ${vuelta.slice(0, 220)}`)
        await clic('[data-blk="llegada"] [data-mitad="departure"] [data-tarjetas-grupo] > button')
        await a.esp(700)
        debe(/Súbelas al hacer el check-in/.test(await texto('[data-blk="llegada"] [data-mitad="departure"]')), 'B3: al abrir, «Súbelas al hacer el check-in…» (V129s)')
        await ev(`(() => { window.Date = window.__Date; return true })()`)

        // §1 · En la hoja: la de ALI subida en la fila de PEPE.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
        debe(await esperar('[data-tarjetas-de-embarque]'), 'la hoja del vuelo')
        // (V129d, A10) Desmarcar a alguien en «¿Quién va?» quita su fila; marcarlo la devuelve.
        const persona = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = [...d.querySelectorAll('[aria-pressed]')].find((x) => /PEPE/i.test(x.innerText)); if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('aria-pressed') })()`)
        const filas = () => ev(`[...document.querySelectorAll('[data-tarjeta-fila]')].map((e) => e.getAttribute('data-tarjeta-fila')).sort().join()`)
        const antes = await filas()
        await persona()
        await a.esp(700)
        const sin = await filas()
        debe(antes === 'ali,pepe,yo' && sin === 'ali,yo', `A10: sin PEPE en «¿Quién va?», su fila se va (${antes} → ${sin})`)
        await persona()
        await a.esp(700)
        debe((await filas()) === 'ali,pepe,yo', `A10: al marcarlo vuelve su fila (${await filas()})`)
        await ver('[data-tarjeta-fila="pepe"] [data-tarjeta-anadir]')
        await clic('[data-tarjeta-fila="pepe"] [data-tarjeta-anadir]')
        await subir('[data-tarjeta-archivo]', t('RUIZ/ALI'))
        debe(/era de ALI RUIZ|era de ALI/.test(await toast()), `el aviso: ${await toast()}`)
        debe(await tocable('[data-aviso-con-deshacer] button'), '[Deshacer] se ve y se toca, por encima de la hoja')
        if (!aMano) await foto('4_movida')
        await ev(`(() => { [...document.querySelectorAll('[data-aviso-con-deshacer] button')].find((b) => /Deshacer/.test(b.textContent))?.click(); return true })()`)
        await a.esp(700)
        debe((await hay('[data-tarjeta-fila="pepe"][data-tarjeta-puesta]')) && !(await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta]')), 'Deshacer la devuelve a la fila de PEPE')
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
