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
const lib = (f) => fs.readFileSync(f, 'utf8')
debe(!/unaSola/.test(leer('TarjetasDeEmbarque')), 'viajando solo, la misma fila')
debe(!/OjoDeDocumento/.test(leer('LasEntradas')), 'entradas sin ojito')
debe(/archivo: f\.name/.test(leer('PapelDeLaReserva')), 'se guarda el nombre del archivo')
debe(/loDelVueloEnLasFilas/.test(lib('src/lib/espejoDeBilletes.ts')), 'terminal, embarque y puerta, del vuelo')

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
    const montar = async (aMano, sinPase, solo = false) => {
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
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['abu', 'abuelo gil']].slice(0, ${solo ? 1 : 3})
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: id === (${JSON.stringify('yo')}) && i === 0, personaId: null })) })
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
    const capturar = async (nombre) => { const r = await a.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); fs.writeFileSync(process.env.TEMP + '/v129u_' + nombre + '.jpg', Buffer.from((r.result ?? r).data, 'base64')) }
    const abrirBloque = async (blk) => {
      await ev(`(() => { const b = document.querySelector('[data-blk="${blk}"]'); if (b && !b.querySelector('[data-billete-marmol]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { for (const f of document.querySelectorAll('[data-blk="${blk}"] [data-billete-datos-fila], [data-blk="${blk}"] [data-vuelo-abrir], [data-blk="${blk}"] [data-alojamiento-fila] button')) { if (f.getAttribute('aria-expanded') !== 'true') f.click() } return true })()`)
      await a.esp(900)
    }
    const hoja = () => ev(`[...document.querySelectorAll('.hoja-marmol')].pop()?.innerText ?? ''`)
    const ver = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})][0]; e?.scrollIntoView({ block: 'center' }); return Boolean(e) })()`)
    try {
      for (const [aMano, sinPase, ancho] of [[false, false, 390], [true, true, 360]]) {
        const pre = (lanza ? 'l' : 'r') + '_' + ancho + '_'
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase') + ' · ' + ancho)
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 844, deviceScaleFactor: 1, mobile: true })

        // 1. Viajando solo: la fila, la flecha y el asiento en la pastilla.
        await montar(aMano, sinPase, true)
        await abrirBloque('llegada')
        await clic('[data-lapiz="mitad-arrival"]')
        debe(await esperar('.hoja-marmol [data-tarjeta-fila]'), 'solo: la tarjeta es una fila')
        await a.esp(700)
        debe(/(^|\n)TÚ(\n|$)/.test(await hoja()) && !/Subir tarjeta de embarque/.test(await hoja()), 'solo: «TÚ» y sin el botón grande')
        await clic('.hoja-marmol [data-tarjeta-flecha]')
        await a.esp(500)
        debe(await hay('.hoja-marmol input[aria-label="Asiento"]'), 'solo: la flecha abre Asiento · Equipaje')
        await ev(`(() => { const i = document.querySelector('.hoja-marmol input[aria-label="Asiento"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '14C'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(500)
        debe(await ev(`document.querySelector('.hoja-marmol [data-tarjeta-asiento]')?.textContent === '14C'`), 'el asiento sale en la pastilla')
        await ver('.hoja-marmol [data-tarjetas-de-embarque]'); await a.esp(400); await capturar(pre + 'solo')
        await cerrarTodo()

        // 2. Hotel: «Más datos» plegado, el último; sin datos, no sale.
        await abrirBloque('aloj')
        const hotel = () => ev(`(() => { const t = document.querySelector('[data-blk="aloj"] [data-billete-marmol]'); const m = t?.querySelector('[data-mas-datos-grupo]'); return { m: m?.getAttribute('data-mas-datos-grupo') ?? null, lista: Boolean(t?.querySelector('[data-rejilla-datos="aloj"]')) } })()`)
        const poner = (hotel) => ev(`(async () => { const st = ${R}; const r = st.getState().route; st.getState().setAccommodationHotel(r.days[0].id, ${JSON.stringify(hotel)}); return true })()`)
        await poner({ name: 'Hotel Nerva', address: 'Via Nazionale 7', direccion: 'Via Nazionale 7', reserva: { telefono: '+39 06 4782 1234' } })
        await a.esp(900)
        let h = await hotel()
        debe(h.m === 'cerrado' && !h.lista, 'hotel: «Más datos» plegado · ' + JSON.stringify(h))
        await ver('[data-blk="aloj"] [data-billete-marmol] [data-mas-datos-fila]'); await a.esp(400); await capturar(pre + 'hotel')
        await poner({ name: 'Hotel Nerva' })
        await a.esp(900)
        h = await hotel()
        // En Lanzarote el viaje trae la zona del alojamiento: ese es un dato, y «Más datos» sale solo con él.
        if (h.m !== null) {
          await clic('[data-blk="aloj"] [data-billete-marmol] [data-mas-datos-fila]')
          await a.esp(500)
          const dentro = await ev(`document.querySelector('[data-blk="aloj"] [data-rejilla-datos="aloj"]')?.innerText ?? ''`)
          debe(/Zona/i.test(dentro) && !/Teléfono|Dirección/i.test(dentro), 'hotel con solo la zona: «Más datos» con ella · ' + dentro)
        } else debe(true, 'hotel sin datos: no sale «Más datos»')

        // 3. En grupo: entradas sin ojito; el embarque y la puerta de otra persona me llegan.
        await montar(aMano, sinPase, false)
        await abrirBloque('entradas')
        await clic('[data-lapiz="entrada-arriba"]')
        await esperar('.hoja-marmol [data-entrada-fila]')
        await a.esp(700)
        debe((await ev(`document.querySelectorAll('.hoja-marmol [data-entrada-fila] [data-documento-ojo]').length`)) === 0, 'filas de entradas sin ojito')
        await ver('.hoja-marmol [data-entrada-fila]'); await a.esp(400); await capturar(pre + 'entrada')
        await cerrarTodo()
        await ev(`(async () => { const r = ${R}.getState().route; const { iniciarEspejoDeBilletes } = await import('/src/lib/espejoDeBilletes.ts'); const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; d.getState().poner(r.id, { tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { embarque: '07:50', puerta: 'B12', terminal: 'T1', asiento: '9F' } }); return true })()`)
        await a.esp(1200)
        await abrirBloque('llegada')
        const mio = await ev(`(async () => { const b = (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().datos.arrival; return b ? [b.embarque, b.puerta, b.terminal, b.asiento ?? null] : null })()`)
        debe(JSON.stringify(mio) === JSON.stringify(['07:50', 'B12', 'T1', null]), 'embarque, puerta y terminal del vuelo me llegan; el asiento no · ' + JSON.stringify(mio))
        await clic('[data-blk="llegada"] [data-mas-datos-fila]')
        await a.esp(600)
        const t = await ev(`document.querySelector('[data-blk="llegada"] [data-billete-marmol]')?.innerText ?? ''`)
        debe(/07:50/.test(t) && /B12/.test(t), 'y salen en «Más datos»')
        await ver('[data-blk="llegada"] [data-mas-datos-fila]'); await a.esp(400); await capturar(pre + 'vuelo_fuera')

        // 4. Quitar una escala y [Deshacer].
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ route: { ...r, arrivalEscalas: [{ compania: 'Vueling', codigo: 'VY 1', salida: '07:00', llegada: '08:00', de: 'Florencia', a: 'Roma' }] } }); return true })()`)
        await a.esp(900)
        await clic('[data-blk="llegada"] [data-lapiz="mitad-arrival"], [data-blk="llegada"] [data-cambiar-mitad]')
        debe(await esperar('.hoja-marmol [data-escala-quitar] button'), 'la hoja enseña la escala')
        await a.esp(700)
        const nEsc = () => ev(`document.querySelectorAll('.hoja-marmol [data-escala-quitar]').length`)
        const antes = await nEsc()
        await ver('.hoja-marmol [data-escala-quitar]'); await clic('.hoja-marmol [data-escala-quitar] button')
        await a.esp(900)
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(900)
        debe((await nEsc()) < antes, 'la escala se quita')
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) sin [Deshacer] tras quitar la escala')
        await capturar(pre + 'escala')
        await ev(`(() => { [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Deshacer').pop()?.click(); return true })()`)
        await a.esp(900)
        await cerrarTodo()

        // 6. DÍAS: una reserva suelta, solo para ver (icono gris arriba, sin botón de añadir).
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.getState().addReservation({ id: 'res-f', kind: 'ferry', refId: 'res-f', name: 'Ferry de prueba', placeNames: [], dayId: r.days[0].id, dayNumber: 1, dateIso: r.answers.dateRange.start, time: '12:00', origen: 'Puerto' }); st.getState().setMode('explore'); st.getState().setActiveDayId(r.days[0].id); return true })()`)
        await a.esp(700)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Días/i.test(x.textContent))?.click(); return true })()`)
        debe(await esperar('[data-hoy-reserva-extra="ferry"]'), 'DÍAS: está la tarjeta del ferry')
        await a.esp(700)
        await clic('[data-hoy-reserva-extra="ferry"] [data-fila-despliega], [data-hoy-reserva-extra="ferry"] [aria-label^="Abrir los datos"]')
        await a.esp(700)
        debe((await hay('[data-hoy-reserva-extra="ferry"] [data-icono-documento="falta"]')) && !(await hay('[data-hoy-reserva-extra="ferry"] [data-anadir-doc]')), 'DÍAS: icono gris arriba y sin botón de añadir')
        await ver('[data-hoy-reserva-extra="ferry"]'); await a.esp(400); await capturar(pre + 'dias')

        // 5. Tren: la hoja de la llegada.
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ route: { ...r, arrivalMode: 'tren', arrivalEscalas: [] } }); return true })()`)
        await a.esp(900)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(900)
        await abrirBloque('llegada')
        await clic('[data-blk="llegada"] [data-lapiz="mitad-arrival"], [data-blk="llegada"] [data-cambiar-mitad]')
        debe(await esperar('.hoja-marmol [data-tarjeta-fila]'), 'tren: filas de billete')
        await a.esp(600); await ver('.hoja-marmol [data-tarjetas-de-embarque]'); await a.esp(400); await capturar(pre + 'tren')
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
