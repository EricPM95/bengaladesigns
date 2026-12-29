// (V129a) Un botón que dice lo que falta, varios archivos de golpe, [↥ Subir] sin hoja y el equipaje de la reserva. `app`: Chrome (Roma y Lanzarote).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. Los textos, sin pantalla')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { textoBotonTarjetas, LINEA_DE_GOLPE } = await v.ssrLoadModule('/src/lib/asignarTarjetas.ts')
  const f = (...x) => x.map((nombre) => ({ nombre, yo: false }))
  const G = LINEA_DE_GOLPE
  debe(G === 'Desde aquí puedes subirlas todas de golpe.', 'la línea gris')
  debe(textoBotonTarjetas(3, f('A', 'B', 'C'), 'tarjeta').texto === 'Sube todas las tarjetas de embarque', 'ninguna subida')
  debe(textoBotonTarjetas(3, f('A', 'B'), 'tarjeta').texto === 'Faltan 2 tarjetas de embarque', 'faltan 2')
  debe(textoBotonTarjetas(3, f('ABUELO'), 'tarjeta').texto === 'Falta la tarjeta de embarque de ABUELO', 'falta 1')
  debe(textoBotonTarjetas(3, f('A', 'B', 'C'), 'entrada').texto === 'Sube todas las entradas' && textoBotonTarjetas(3, f('A', 'B'), 'entrada').texto === 'Faltan 2 entradas' && textoBotonTarjetas(3, f('ABUELO'), 'entrada').texto === 'Falta la entrada de ABUELO', 'entradas')
  debe(textoBotonTarjetas(3, f('A', 'B', 'C'), 'billete').texto === 'Sube todos los billetes' && textoBotonTarjetas(3, f('ABUELO'), 'billete').texto === 'Falta el billete de ABUELO', 'billetes de tren, autobús y ferry')
  debe(textoBotonTarjetas(1, f('A'), 'tarjeta').nota === undefined && textoBotonTarjetas(2, f('A', 'B'), 'tarjeta').nota === G, 'con 1 persona, sin línea')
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
    const svgDe = async (x) => (await writeBarcode(x, { format: 'QRCode', withQuietZones: true, scale: 8 })).svg
    /** Varios archivos de golpe en un selector: una foto por código. */
    const subirVarios = async (selector, ...codigos) => {
      const svgs = []
      for (const x of codigos) svgs.push(await svgDe(x))
      await ev(`(async () => {
        const dt = new DataTransfer(); let i = 0
        for (const svg of ${JSON.stringify(svgs)}) {
          const c = document.createElement('canvas'); c.width = 600; c.height = 520
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 520); g.imageSmoothingEnabled = false
          const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode(); g.drawImage(img, 100, 60, 400, 400)
          dt.items.add(new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], 'papel' + (i++) + '.png', { type: 'image/png' }))
        }
        const inputs = [...document.querySelectorAll(${JSON.stringify(selector)})]; if (!inputs.length) return false
        for (const input of (${JSON.stringify(selector)}.includes('directo') ? inputs : [inputs.pop()])) { input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })) }
        return true })()`)
      await a.esp(2000)
      return ev(`Boolean([...document.querySelectorAll(${JSON.stringify(selector)})].pop()?.multiple)`)
    }
    const TRES = "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },"
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar(aMano, 3, TRES)
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(900)
        debe(/Sube todas las tarjetas de embarque/.test(await texto(BOTON)) && (await hay('[data-subir-de-golpe]')), `botón y línea gris: ${await texto(BOTON)}`)
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-tarjetas-grupo] button')
        await a.esp(800)
        debe((await hay(BOTON)) && (await hay('[data-blk="llegada"] [data-anadir-el-de="ali"]')), 'con el desplegable abierto, el botón sigue')
        await ver(BOTON)
        if (!aMano) await foto('1_abierto')
        // [↥ Subir] de la fila: directo al archivo, sin la hoja «Tu billete».
        await clic('[data-blk="llegada"] [data-anadir-el-de="ali"]')
        await a.esp(700)
        debe(!(await hay('[data-mas-datos-campo="asiento"]')) && !(await hay('[role=dialog]')), '[↥ Subir] no abre ninguna hoja')
        const multiple = await subirVarios(INPUT, t('PENA/ERIC', '6100', julianDe(HOY), '14C'), t('RUIZ/ALI'))
        debe(multiple && (await guardadas()) === 'ali,yo' && /2 tarjetas guardadas/.test(await toast()), `dos archivos desde la fila: ${await guardadas()} · ${await toast()}`)
        debe(/Falta la tarjeta de embarque de PEPE/.test(await texto(BOTON)), `falta una: ${await texto(BOTON)}`)

        // La hoja del vuelo: varios a la vez. (V129y §1) El equipaje va en la fila de cada persona, nunca en «Más datos».
        await montar(aMano, 3, TRES + " arrivalEquipaje: '1 maleta de 23 kg por persona',")
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-vuelo-abrir]')
        await a.esp(900)
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-tarjetas-grupo] button')
        await a.esp(600)
        debe(/1 maleta de 23 kg/.test(await texto('[data-blk="llegada"] [data-mitad="arrival"] [data-de-cada-uno="pepe"]')), '(V129y) el equipaje sale bajo el nombre de cada persona en la tarjeta')
        await ev(`(() => { document.querySelector('[data-blk="llegada"] [data-cambiar-mitad]')?.click(); return true })()`)
        debe(await esperar('[data-tarjetas-de-embarque]'), 'la hoja del vuelo')
        if (!(await hay('[data-mas-datos="abierto"]'))) await clic('[data-mas-datos-boton]')
        await a.esp(700)
        debe(!(await hay('[data-mas-datos-campo="equipaje-reserva"]')), '(V129y) «Más datos» sin casilla «Equipaje»')
        debe(/1 maleta de 23 kg/.test(await texto('[data-tarjeta-fila="pepe"]')), `(V129y) el equipaje en la fila de la hoja: ${await texto('[data-tarjeta-fila="pepe"]')}`)
        await clic('[data-tarjeta-fila="ali"] [data-tarjeta-anadir]')
        await subirVarios('[data-tarjeta-archivo]', t('PENA/ERIC', '6100', julianDe(HOY), '14C'), t('RUIZ/ALI'), t('SOL/PEPE', '6100', julianDe(HOY), '14E'))
        const puestas = await ev(`document.querySelectorAll('[data-tarjeta-fila][data-tarjeta-puesta]').length`)
        debe(puestas === 3 && /3 tarjetas puestas/.test(await toast()), `tres a la vez en la hoja: ${puestas} · ${await toast()}`)
        await ver('[data-tarjetas-de-embarque]')
        if (!aMano) await foto('2_hoja')
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1800)
        const eq = await ev(`${R}.getState().route.arrivalEquipaje`)
        debe(eq === '1 maleta de 23 kg por persona' && (await guardadas()) === 'ali,pepe,yo', `guardado: equipaje ${eq}, tarjetas ${await guardadas()}`)
        await cerrarTodo()

        // Entradas: el botón de abajo y varios archivos de golpe.
        await montar(aMano, 3, TRES)
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          const d = r.days.find((x) => x.stops.length > 0); const s = d.stops.find((x) => !x.isBreak)
          window.__sitio = s.name
          st.setState({ reservations: [{ id: 'res-v129a', kind: 'entrada', refId: s.name, paraQuien: ['yo', 'ali', 'pepe'], name: s.name, time: '09:30', dayNumber: d.dayNumber, dateIso: '${lanza ? '2026-11-09' : '2026-10-19'}', placeNames: [s.name] }] })
          return true })()`)
        await a.esp(1500)
        if (!(await hay('[data-blk="entradas"] [data-billete-marmol]'))) { await ev(`(() => { document.querySelector('[data-blk="entradas"] [data-cabecera-clara]')?.click(); return true })()`); await a.esp(1200) }
        if (!(await hay('[data-blk="entradas"] [data-reserva-abierta]'))) { await clic('[data-blk="entradas"] [data-fila-despliega]'); await a.esp(900) }
        const BE = '[data-blk="entradas"] [data-billete-anadir="entrada-grupo"]'
        debe(/Sube todas las entradas/.test(await texto(BE)), `entradas: ${await texto(BE)}`)
        await ver(BE)
        if (!aMano) await foto('3_entradas')
        await clic(BE)
        await subirVarios('[data-entradas-directo="entrada"]', 'https://entrada.example/AAA111', 'https://entrada.example/BBB222')
        const docs = () => ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((x) => x.tipo === 'entrada' && x.codigo).map((x) => x.clave).sort().join())()`)
        debe((await docs()).split(',').length === 2 && !(await hay('[data-hoja-entradas-de-cada-uno]')) && /2 entradas guardadas/.test(await toast()), `dos entradas, sin hoja: ${await docs()} · ${await toast()}`)
        await a.esp(600)
        debe(/Falta (la entrada de|tu entrada)/.test(await texto(BE)), `falta una: ${await texto(BE)}`)
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
