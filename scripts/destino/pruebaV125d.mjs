// (V125d) Borrar un vuelo «para todos» y «solo el mío» sin que quede nada guardado; «Puede editar» como el administrador; «Recomendar», solo lo suyo. `app`: Chrome (Roma y Lanzarote).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. El código')
const sql = fs.readFileSync('supabase/migrations/0111_editar_borra_reservas.sql', 'utf8')
debe(/for delete to authenticated[\s\S]*puede_editar/.test(sql), 'la migración deja borrar a quien puede editar')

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
        if (!window.__base || window.__base === 'null') throw new Error('sin base ' + window.__base)
        const st = ${R}; const r = JSON.parse(window.__base)
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [] })
        try {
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
        } catch (e) { throw new Error(e.stack) }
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
        const DOCS = "(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada"
        const BIL = "(await import('/src/store/useBilleteStore.ts')).useBilleteStore"
        const sembrar = async () => ev(`(async () => {
          const d = ${DOCS}.getState(); const id = ${R}.getState().route.id
          const q = { texto: 'M1X', formato: 'QRCode', imagen: null, dibujo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><rect width="1" height="1"/></svg>' }
          ;${BIL}.getState().poner(id, 'arrival', { horaRoma: null, localizador: 'ABC123', terminal: null, asiento: '14C', coche: null, codigo: q, dueno: 'yo' })
          d.poner(id, { tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: 'ABC123', personas: null, codigo: q, datos: { asiento: '14D' } })
          d.poner(id, { tipo: 'vuelo', refId: 'arrival', clave: 'pepe', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { asiento: '9A', precio: { valor: 112.5, moneda: 'EUR' }, pagadoPor: ['pepe'], para: ['pepe'] } })
          return true })()`)
        const estado = () => ev(`(async () => { const r = ${R}.getState().route; const d = ${DOCS}.getState().docs.filter((x) => x.refId === 'arrival'); const b = ${BIL}.getState().datos.arrival
          return { hora: r.arrivalFlightTime ?? null, entre: (r.cuentasEntre?.llegada ?? []).join(), vuelta: r.departureFlightTime ?? null, docs: d.map((x) => x.clave + (x.codigo ? '+qr' : '') + (x.datos?.asiento ? '+' + x.datos.asiento : '') + (x.datos?.precio ? '+dinero' : '') + (x.datos?.respuesta?.va === false ? '+no' : '')).sort().join(), mio: b ? (b.asiento ?? '') : null } })()`)
        const papelera = '[data-blk="llegada"] [data-papelera="mitad-arrival"]'
        const abrirPapelera = async () => { await ver(papelera); await clic(papelera); await a.esp(900) }
        const paraTodos = async () => { await ev(`(() => { const b = [...${D}.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Para todos'); b?.click(); return true })()`); await a.esp(1200) }
        const soloMio = async () => { await ev(`(() => { const b = [...${D}.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Solo el mío'); b?.click(); return true })()`); await a.esp(1200) }
        const deshacer = async () => { await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Deshacer'); b?.click(); return true })()`); await a.esp(1500) }
        const base = "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] }, tramosBorrados: undefined,"

        // 1 · PARA TODOS.
        await montar(aMano, 3, base)
        await sembrar()
        await a.esp(900)
        const antes = await estado()
        await abrirPapelera()
        debe(/Para todos/.test(await texto('[role=dialog]')), `pregunta solo el mío o para todos: ${await texto('[role=dialog]')}`)
        await paraTodos()
        let e = await estado()
        debe(!e.hora && e.docs === '' && e.mio === null && e.entre === '' && e.vuelta === '19:35', `no queda nada de la ida y la vuelta sigue: ${JSON.stringify(e)}`)
        debe(await ev(`[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer')`), 'con [Deshacer]')
        await deshacer()
        e = await estado()
        debe(e.hora === antes.hora && e.docs === antes.docs && e.mio === antes.mio && e.entre === antes.entre, `Deshacer lo devuelve todo: ${JSON.stringify(e)} / ${JSON.stringify(antes)}`)
        // Se vuelve a borrar y se pone el vuelo otra vez: nada de antes.
        await abrirPapelera()
        await paraTodos()
        await a.esp(6500)
        await ev(`(async () => { ${R}.getState().guardarVueloDelAdmin({ arrival: { time: '10:35' } }); return true })()`)
        await a.esp(1500)
        e = await estado()
        debe(e.hora === '10:35' && e.docs === '' && e.mio === null, `vuelo nuevo, sin 14C: ${JSON.stringify(e)}`)
        // Un billete viejo que aparece en otro móvil, tras el borrado, se tira solo.
        await ev(`(async () => { const id = ${R}.getState().route.id; ;${DOCS}.setState((s) => ({ docs: [...s.docs, { tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: 'VIEJO', personas: null, codigo: null, datos: { asiento: '14D' }, actualizado: '2000-01-01T00:00:00.000Z' }] })); return Boolean(id) })()`)
        await a.esp(1500)
        e = await estado()
        debe(e.docs === '', `lo viejo se limpia: ${e.docs}`)

        // 2 · SOLO EL MÍO.
        await montar(aMano, 3, base)
        await sembrar()
        await a.esp(900)
        await abrirPapelera()
        await soloMio()
        e = await estado()
        debe(e.hora === '10:35' && e.mio === null && e.entre === 'ali,pepe' && /yo\+no/.test(e.docs) && !/yo\+qr|14C/.test(e.docs) && /ali\+qr\+14D/.test(e.docs), `salgo yo y nadie más: ${JSON.stringify(e)}`)
        if (!aMano) await foto('d_salido')
        await deshacer()
        e = await estado()
        debe(e.mio === '14C' && e.entre === 'yo,ali,pepe' && !/\+no/.test(e.docs), `Deshacer: ${JSON.stringify(e)}`)

        // 3 · «PUEDE EDITAR» (sin ser administrador) y «RECOMENDAR».
        for (const rol of ['editar', 'recomendar']) {
          await montar(aMano, 3, base)
          await sembrar()
          await ev(`(async () => { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', '${rol}'); const g = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; g.setState({ gente: g.getState().gente.map((p) => ({ ...p, esAdmin: p.id === 'ali', permiso: p.id === 'ali' ? 'admin' : p.id === 'yo' ? '${rol}' : 'editar' })) }); ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
          await a.esp(1200)
          await abrirPapelera()
          const t = await texto('[role=dialog]')
          if (rol === 'editar') debe(/Para todos/.test(t), `con «Puede editar», como el administrador: ${t}`)
          else {
            // (V129h) Sin preguntar: se va lo suyo y nada más.
            const q = await estado()
            debe(!/Para todos/.test(t) && q.hora === '10:35' && q.mio === null && /ali\+qr\+14D/.test(q.docs), `con «Recomendar», solo lo suyo: ${JSON.stringify(q)}`)
            if (!aMano) await foto('d_recomendar')
          }
          await cerrarTodo()
          await ev(`(() => { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso'); return true })()`)
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
