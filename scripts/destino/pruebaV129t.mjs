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
debe(leer('BloqueSubirPapel').includes('Sube tu reserva') && leer('BloqueSubirPapel').includes('Foto o archivo'), '«Sube tu reserva · Foto o archivo»')
debe(!leer('BloqueSubirPapel').includes('La tendrás también sin conexión'), 'fuera el texto viejo')
debe(!leer('TarjetaBillete').includes('🔒'), 'sin el emoji del candado')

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
    const capturar = async (nombre) => { const r = await a.cdp('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); fs.writeFileSync(process.env.TEMP + '/v129t_' + nombre + '.jpg', Buffer.from((r.result ?? r).data, 'base64')) }
    const abrirBloque = async (blk) => {
      await ev(`(() => { const b = document.querySelector('[data-blk="${blk}"]'); if (b && !b.querySelector('[data-billete-marmol]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
    }
    const fuera = () => ev(`(() => { const h = [...document.querySelectorAll('.hoja-marmol')].pop(); if (!h) return 'sin hoja'; const w = h.getBoundingClientRect(); return [...h.querySelectorAll('[data-tarjeta-fila], [data-forma-de-fila]')].filter((f) => { const r = f.getBoundingClientRect(); return r.right > w.right + 1 || [...f.querySelectorAll('button, input, [data-entrada-nombre], [data-tarjeta-nombre]')].some((x) => x.getClientRects().length && (x.getBoundingClientRect().right > r.right + 1 || x.getBoundingClientRect().left < r.left - 1)) }).length })()`)
    try {
      for (const [aMano, sinPase, solo, ancho] of [[false, false, false, 390], [true, true, false, 360], [false, true, true, 390], [true, false, true, 360]]) {
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase') + ' · ' + (solo ? 'solo' : 'en grupo') + ' · ' + ancho)
        await a.cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: 844, deviceScaleFactor: 1, mobile: true })
        await montar(aMano, sinPase, solo)
        await abrirBloque('llegada')
        await clic('[data-lapiz="mitad-arrival"]')
        debe(await esperar('.hoja-marmol'), 'hoja del vuelo')
        await a.esp(800)
        const texto = await ev(`[...document.querySelectorAll('.hoja-marmol')].pop().innerText`)
        debe(/Sube tu reserva/.test(texto), 'vuelo: «Sube tu reserva»')
        if (!solo) {
          debe(/(^|\n)TÚ(\n|$)/.test(texto), 'tu fila dice TÚ')
          await clic('.hoja-marmol [data-tarjeta-flecha]')
          await a.esp(600)
          debe(await hay('.hoja-marmol [data-tarjeta-abierta] input, .hoja-marmol input[data-tarjeta-asiento]') || /Asiento/i.test(await ev(`[...document.querySelectorAll('.hoja-marmol')].pop().innerText`)), 'la flecha abre Asiento · Equipaje sin tarjeta')
          debe((await fuera()) === 0, 'nada se sale de las filas: ' + (await fuera()))
          await ev(`(() => { document.querySelector('.hoja-marmol [data-tarjetas-de-embarque]')?.scrollIntoView({ block: 'start' }); return true })()`)
          await a.esp(400)
          if (!aMano || ancho === 360) await capturar((lanza ? 'l' : 'r') + '_vuelo_' + ancho)
        }
        await cerrarTodo()
        await abrirBloque('entradas')
        await clic('[data-lapiz="entrada-arriba"]')
        debe(await esperar('.hoja-marmol'), 'hoja de la entrada')
        await a.esp(800)
        const hoja = await ev(`[...document.querySelectorAll('.hoja-marmol')].pop().innerText`)
        if (!solo) {
          const q = hoja.search(/Quién va|Para quién/i), e = hoja.search(/(^|\n)(Las entradas|Entradas ·)/i)
          debe(q >= 0 && e > q, '«Quién va» antes de «Las entradas» (' + q + ', ' + e + ')')
          debe(!(await hay('.hoja-marmol [data-tarjeta-flecha]')), 'las entradas, sin flecha')
          debe((await fuera()) === 0, 'nada se sale de las filas: ' + (await fuera()))
          await ev(`(() => { [...document.querySelectorAll('.hoja-marmol [data-forma-de-fila]')][0]?.scrollIntoView({ block: 'start' }); return true })()`)
          await a.esp(400)
          if (ancho === 360) await capturar((lanza ? 'l' : 'r') + '_entrada_' + ancho)
        }
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
