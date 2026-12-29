// (V125a) La papelera de las tarjetas de embarque (y las demás que viven dentro de una hoja): la pregunta se ve por encima de la hoja.
//   node scripts/destino/pruebaV125a.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV125a.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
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
const botones = fs.readFileSync('src/components/route/reservas/BotonesDeReserva.tsx', 'utf8')
const z = Number(botones.match(/Z_DE_CONFIRMAR = (\d+)/)?.[1] ?? 0)
debe(z > 320 && (botones.match(/z=\{Z_DE_CONFIRMAR\}/g) ?? []).length === 2, `las dos preguntas de borrar van por encima de todo (${z})`)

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
    /** ¿Se VE y se puede tocar ese botón? (lo que hay en su centro es él). */
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width > 0 && getComputedStyle(e).visibility === 'visible' && (x === e || e.contains(x)) })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar(aMano, 4, "cuentasEntre: { llegada: ['yo', 'ali'], vuelta: ['yo', 'ali'] },")
        debe(await abrirHoja(), 'la hoja del vuelo')
        for (const [fila, nombre, asiento] of [['ali', 'RUIZ/ALI', '14D'], ['yo', 'PENA/ERIC', '14C']]) {
          await clic(`[data-tarjeta-fila="${fila}"] [data-tarjeta-anadir]`)
          await subir(bcbp(nombre, 'BCN', DEST, '6100', julianDe(HOY), asiento))
          debe(await esperar(`[data-tarjeta-fila="${fila}"][data-tarjeta-puesta]`), `tarjeta de ${fila} subida`)
          await a.esp(500)
        }
        const papel = '[data-tarjeta-fila="ali"] [data-papelera="tarjeta-hoja"]'
        await ver(papel)
        await clic(papel)
        await a.esp(700)
        let t = await texto('[data-hoja="eliminar-tarjeta-hoja"]')
        debe(/¿Seguro que quieres quitar la tarjeta de ALI\?/.test(t) && /Sí, quitar/.test(t) && /Cancelar/.test(t), `la pregunta: ${t}`)
        debe((await tocable('[data-hoja="eliminar-tarjeta-hoja"] [data-eliminar-confirmar]')) && (await tocable('[data-hoja="eliminar-tarjeta-hoja"] [data-boton-hoja="eliminar-cancelar"]')), 'se ve y se puede tocar, por encima de la hoja')
        if (!aMano) await foto('1_pregunta')
        await clic('[data-boton-hoja="eliminar-cancelar"]')
        await a.esp(600)
        debe((await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta]')) && (await tocable(papel)), 'con Cancelar no se quita nada y la hoja vuelve')
        await clic(papel)
        await a.esp(600)
        await clic('[data-hoja="eliminar-tarjeta-hoja"] [data-eliminar-confirmar]')
        await a.esp(800)
        t = await texto('[data-tarjeta-fila="ali"]')
        debe(!(await hay('[data-tarjeta-fila="ali"][data-tarjeta-puesta]')) && /Aún sin tarjeta/.test(t) && /Subir/.test(t), `solo la de ALI: ${t}`)
        debe(await hay('[data-tarjeta-fila="yo"][data-tarjeta-puesta]'), 'la mía sigue')
        await clic('[data-tarjeta-fila="yo"] [data-papelera="tarjeta-hoja"]')
        await a.esp(600)
        t = await texto('[data-hoja="eliminar-tarjeta-hoja"]')
        debe(/¿Seguro que quieres quitar tu tarjeta de embarque\?/.test(t), `la mía: ${t}`)
        await clic('[data-hoja="eliminar-tarjeta-hoja"] [data-boton-hoja="eliminar-cancelar"]')
        await a.esp(500)
        // Guardar: en la base queda sin la de ALI.
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(1500)
        const filas = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival' && d.codigo).map((d) => d.clave))()`)
        debe(!filas.includes('ali'), `guardado sin la de ALI ${JSON.stringify(filas)}`)
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
