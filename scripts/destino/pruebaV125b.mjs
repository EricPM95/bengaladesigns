// (V125b) «¿Quién es?» de una tarjeta: salen TODAS las personas del viaje, con su cara.
//   node scripts/destino/pruebaV125b.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV125b.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. El código')
const c = fs.readFileSync('src/components/route/reservas/ComprobarTarjeta.tsx', 'utf8')
debe(/Elegir a alguien del viaje/.test(c) && !/Es de otra persona del viaje: elegir/.test(c), 'el botón nuevo')
debe(/<CaraDePersona/.test(c) && !/ICONOS_OPCION/.test(c), 'cada persona con su cara, sin la llave')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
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
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        // MARTA no va en este vuelo.
        await montar(aMano, 4, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        debe(await abrirHoja(), 'la hoja del vuelo')
        // Un nombre distinto en cada vuelta: la app recuerda el de la anterior.
        const apodado = aMano ? 'BRUNO' : 'ROBERTO'
        const elegir = async () => {
          await clic('[data-tarjeta-fila="ali"] [data-tarjeta-anadir]')
          await subir(bcbp(`LOPEZ/${apodado}`, 'BCN', DEST, '6100', julianDe(HOY), '12B'))
          await esperar('[data-hoja-papel-no-cuadra="otra-persona"]')
          await a.esp(500)
          const t = await texto('[data-hoja-papel-no-cuadra="otra-persona"]')
          debe(/Esta tarjeta es de .*, no de ALI/i.test(t) && /Subir otra/.test(t) && /Elegir a alguien del viaje/.test(t), `el aviso: ${t}`)
          await ev(`(() => { [...document.querySelectorAll('[data-hoja-papel-no-cuadra="otra-persona"] button')].find((b) => /Elegir a alguien del viaje/.test(b.textContent))?.click(); return true })()`)
          await a.esp(800)
        }
        await elegir()
        const lista = await ev(`[...document.querySelectorAll('[data-tarjeta-de-quien]')].map((b) => ({ id: b.getAttribute('data-tarjeta-de-quien'), cara: Boolean(b.querySelector('[data-cara-persona]')) }))`)
        debe(lista.length === 4 && lista.map((x) => x.id).join() === 'yo,ali,pepe,marta', `salen todas, quien no va al final: ${lista.map((x) => x.id)}`)
        debe(lista.every((x) => x.cara), 'todas con su cara')
        if (!aMano) await foto('1_quien_es')
        // La del recuadro: es suya.
        await clic('[data-tarjeta-de-quien="ali"]')
        await a.esp(300)
        await clic('[data-hoja="tarjeta-de-quien"] [data-boton-hoja="tarjeta-de-quien-confirmar"]')
        await a.esp(800)
        debe(await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta]'), 'se guarda en su recuadro')
        // Y lo aprende: la siguiente vez no pregunta.
        const apodo = await ev(`(async () => { const { leerApodos } = await import('/src/lib/billetesDelGrupo.ts'); return JSON.stringify(leerApodos((await import('/src/store/useSyncStore.ts')).useSyncStore.getState().activeTripId)) })()`)
        debe(/ali/i.test(apodo) && apodo.toLowerCase().includes(apodado.toLowerCase()), `aprendido: ${apodo}`)
        // Alguien que no va: «¿Va en este vuelo?».
        await ev(`(async () => { localStorage.clear(); return true })()`)
        await clic('[data-tarjeta-fila="ali"] [data-papelera="tarjeta-hoja"]')
        await a.esp(600)
        await clic('[data-hoja="eliminar-tarjeta-hoja"] [data-eliminar-confirmar]')
        await a.esp(700)
        await elegir()
        await clic('[data-tarjeta-de-quien="marta"]')
        await a.esp(300)
        await clic('[data-hoja="tarjeta-de-quien"] [data-boton-hoja="tarjeta-de-quien-confirmar"]')
        await a.esp(800)
        const t = await texto('[data-tarjeta-de-otro]')
        debe(/MARTA/.test(t) && /¿Va en este vuelo\?/.test(t), `quien no va: ${t}`)
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
