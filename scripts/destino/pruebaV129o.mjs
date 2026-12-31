// (V129o) «La reserva» igual en todas partes (miniatura, ojito, papelera, también sin internet) y los QR de las entradas en la tarjeta grande.
//   node scripts/destino/pruebaV129o.mjs        → código
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129o.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const leer = (f) => fs.readFileSync(`src/components/route/reservas/${f}.tsx`, 'utf8')

console.log('A. El código')
for (const f of ['CompartidoAlojCoche', 'LaReservaEnHoja', 'PapelDeLaReserva', 'HojaSeguro', 'TarjetaDeSeguro']) debe(leer(f).includes("from './DocumentoDeReserva'"), `${f}: usa la pieza del documento`)
for (const f of ['CompartidoAlojCoche', 'LaReservaEnHoja', 'PapelDeLaReserva', 'HojaSeguro', 'TarjetaDeSeguro']) debe(!/>\s*(Ver|Cambiar|Quitar)\s*<\/button>/.test(leer(f).replace(/data-cambiar-reserva-zona/g, '')) || f === 'CompartidoAlojCoche', `${f}: sin [Ver], [Cambiar] ni «Quitar»`)
debe(!/Cambiar el archivo/.test(leer('LasEntradas')) && /menor && !exento && \(/.test(leer('LasEntradas')), 'las filas de entradas, sin flecha') // (V133b) la flecha, solo en niños y bebés

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  // Un PDF mínimo de una página.
  const PDF = (() => {
    const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]/Contents 4 0 R>>', '<</Length 33>>stream\n0 0 0 rg 40 300 120 40 re f\nendstream']
    let s = '%PDF-1.4\n'
    const pos = []
    objs.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj${o}endobj\n` })
    const x = s.length
    s += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`
    return 'data:application/pdf;base64,' + Buffer.from(s).toString('base64')
  })()
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const ref = lanza ? 'Cueva de los Verdes' : 'Coliseo, Foro y Palatino'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 40 && !(await hay(sel)); i++) await a.esp(400); return hay(sel) }
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar], [data-visor-cerrar], [data-billete-cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const antesQue = (x, y) => ev(`(() => { const a = [...document.querySelectorAll(${JSON.stringify(x)})].pop(); const b = [...document.querySelectorAll(${JSON.stringify(y)})].pop(); return Boolean(a && b && (a.compareDocumentPosition(b) & 4)) })()`)
    const sinPapel = async (donde) => debe(!(await ev(`/\\bpapel\\b/i.test(document.body.innerText)`)), `${donde}: sin la palabra «papel»`)
    const montar = async (aMano, sinPase) => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        ;(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.getState().poner(${sinPase})
        window.__selector = window.__selector ?? []
        if (!window.__espiado) { window.__espiado = true; const antes = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__selector.push(this.getAttributeNames().join(' ')); return } return antes.call(this) } }
        st.setState({ route: { ...r, arrivalMode: 'avion', arrivalFlightTime: '10:00', arrivalCompania: 'Vueling', arrivalCodigo: 'VY 6100', ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [] }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['abu', 'abuelo gil']]
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: i === 0, personaId: null })) })
        st.getState().addReservation({ id: 'res-e', kind: 'entrada', refId: ${JSON.stringify(ref)}, placeNames: [${JSON.stringify(ref)}], name: ${JSON.stringify(ref)}, dayId: r.days[0].id, dayNumber: 1, dateIso: r.answers.dateRange.start, time: '09:00', paraQuien: ['yo', 'ali', 'abu'] }, null, null)
        st.getState().setAccommodationHotel(r.days[0].id, { name: 'Hotel Nerva', address: 'Via Nazionale 7', lat: 41.9, lng: 12.5 })
        const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
        d.setState({ docs: [], tripId: r.id })
        const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); g.fillStyle = '#000'; g.fillRect(60, 60, 90, 90)
        const img = c.toDataURL('image/png')
        for (const id of ['yo', 'ali']) d.getState().poner(r.id, { tipo: 'entrada', refId: ${JSON.stringify(ref)}, clave: id, subidoPor: 'yo', para: ['yo', 'ali', 'abu'], nombre: null, localizador: null, personas: 1, codigo: { texto: 'JUTRIP-' + id, formato: 'QRCode', imagen: img, dibujo: null } })
        d.getState().poner(r.id, { tipo: 'alojamiento', refId: r.days[0].id, clave: 'comun', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { nombre: 'Reserva-Hotel-Nerva.pdf', url: ${JSON.stringify(PDF)} } } })
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1200)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
    }
    try {
      for (const [aMano, sinPase] of [[false, false], [false, true], [true, false], [true, true]]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${sinPase ? 'sin pase' : 'con pase'}`)
        await montar(aMano, sinPase)
        // El papel del hotel en la tarjeta.
        if (!(await hay('[data-reserva-archivo="alojamiento"]'))) {
          await ev(`(() => { const b = document.querySelector('[data-blk="aloj"]'); b?.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
          await a.esp(900)
          await clic('[data-alojamiento-fila] button, [data-alojamiento-fila]')
          await a.esp(900)
        }
        debe(await esperar('[data-reserva-archivo="alojamiento"] [data-documento-miniatura] img'), 'la miniatura del PDF del hotel')
        debe(await ev(`(() => { const c = document.querySelector('[data-reserva-archivo="alojamiento"]'); return Boolean(c?.querySelector('[data-documento-ojo]') && !c.querySelector('[data-quitar-reserva]') && !/\\bVer\\b|Cambiar|Quitar$/.test(c.innerText)) })()`), 'fuera: ojito, sin papelera (V129s) y sin [Ver]')
        await a.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
        await clic('[data-reserva-archivo="alojamiento"] [data-documento-ojo]')
        debe(await esperar('[data-visor-de-documento] [data-visor-pagina]'), 'se ve en grande sin internet')
        await ev(`(() => { document.querySelector('[data-visor-zoom]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); return true })()`)
        await a.esp(400)
        debe((await ev(`document.querySelector('[data-visor-zoom]')?.getAttribute('data-visor-zoom')`)) === '2.50', 'con zoom')
        await cerrarTodo()
        await a.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
        // La hoja de la entrada: QR, ojito y papelera; y la tarjeta grande.
        await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (b && !b.querySelector('[data-lapiz]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
        await a.esp(900)
        // (Ampliación 4b) En la tarjeta de fuera, el QR pequeño de cada uno en vez del ✓.
        await ev(`(() => { document.querySelectorAll('[data-blk="entradas"] [data-reserva-flecha], [data-blk="entradas"] [data-billete-datos-fila]').forEach((x) => (x.closest('button') ?? x.querySelector('button') ?? x).click()); return true })()`)
        await a.esp(900)
        debe(await ev(`Boolean(document.querySelector('[data-blk="entradas"] [data-de-cada-uno="ali"] [data-qr-de-cada-uno]'))`), 'fuera, el QR pequeño de ALI en vez del ✓')
        await clic('[data-blk="entradas"] [data-lapiz]')
        debe(await esperar('[data-las-entradas]'), 'la hoja de la entrada')
        debe(await antesQue('[data-para-quien]', '[data-las-entradas]'), '(V129t §3) orden en la entrada: «Quién va», antes de las entradas')
        await sinPapel('la hoja de la entrada')
        debe(await ev(`(() => { const f = document.querySelector('[data-entrada-fila="ali"]'); return Boolean(f?.querySelector('[data-las-entradas-ver]') && !f.querySelector('[data-documento-ojo]') && f.querySelector('[data-entrada-quitar-codigo="ali"]') && !f.querySelector('[data-entrada-flecha]')) })()`), 'fila: QR y papelera, sin ojito (V129u) ni flecha')
        await clic('[data-entrada-fila="ali"] [data-las-entradas-ver]')
        // (V133a) Primero «¿De quién es?»; tocando ahí el QR, la tarjeta grande.
        debe(await esperar('[data-de-quien-qr]'), '(V133a) al tocar el QR, «¿De quién es?»')
        await clic('[data-de-quien-qr]')
        debe(await esperar('[data-codigo-varios="3"]'), 'la tarjeta grande con las 3 personas')
        const nombres = await ev(`[...document.querySelectorAll('[data-codigo-tarjeta]')].map((x) => x.innerText.replace(/\\s+/g, ' ')).join(' | ')`)
        debe(/Aún sin entrada/.test(nombres) && /Subir entrada/.test(nombres), `a quien le falta, «Aún sin entrada» con [Subir entrada]: ${nombres}`)
        debe(await ev(`(() => { const c = document.querySelector('[data-codigo-varios] > div'); if (!c) return false; const antes = c.scrollLeft; c.scrollLeft = 0; const a = c.scrollLeft; c.scrollLeft = 9999; return c.scrollLeft > a })()`), 'se desliza')
        await cerrarTodo()
        // (Ampliación §4) El QR gris del billete cerrado abre el selector de archivos.
        await montar(aMano, sinPase)
        await ev(`(() => { const b = document.querySelector('[data-blk="llegada"]'); if (b && !b.querySelector('[data-icono-documento]')) b.querySelector('[data-cabecera-bloque], button')?.click(); window.__selector = []; return true })()`)
        await a.esp(900)
        debe(await esperar('[data-blk="llegada"] [data-icono-documento="falta"]'), 'el QR gris del vuelo')
        await clic('[data-mitad="arrival"] [data-icono-documento="falta"]')
        await a.esp(600)
        debe((await ev(`window.__selector.length`)) === 1, 'el QR gris abre el selector')
        await clic('[data-cambiar-mitad]')
        debe(await esperar('[data-la-reserva="vuelo"]'), 'la hoja del vuelo lleva «La reserva»')
        debe(await antesQue('[data-la-reserva="vuelo"]', '[data-mi-vuelo-quien]'), 'orden en el vuelo: la reserva, antes de «Quién va»')
        await sinPapel('la hoja del vuelo')
        await cerrarTodo()
        // (Ampliación §3) «+ Sube tu reserva» del hotel abre el selector, sin formulario.
        await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; d.setState({ docs: d.getState().docs.filter((x) => x.tipo !== 'alojamiento') }); const b = document.querySelector('[data-blk="aloj"]'); if (b && !b.querySelector('[data-alojamiento-fila]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
        await a.esp(900)
        // (V129x) Sin nada que enseñar el desplegable no se abre: se sube con el icono gris de arriba.
        await ev(`(window.__selector = [], true)`)
        debe(await esperar('[data-icono-documento-tipo="aloj"]'), '«+ Sube tu reserva» del hotel')
        await clic('[data-icono-documento-tipo="aloj"]')
        await a.esp(700)
        debe((await ev(`window.__selector.length === 1 && !document.querySelector('[data-la-reserva]') && ![...document.querySelectorAll('[role=dialog]')].some((d) => /Mi alojamiento|Tu alojamiento/i.test(d.innerText))`)) === true, 'abre el selector, sin el formulario del alojamiento')
        await clic('[data-blk="aloj"] [data-lapiz]')
        debe(await esperar('[data-la-reserva="alojamiento"]'), 'la hoja del hotel')
        debe(await antesQue('[data-la-reserva="alojamiento"]', '[data-alojamiento-quien]'), 'orden en el hotel: la reserva, antes de «Quién se aloja»')
        await sinPapel('la hoja del hotel')
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
