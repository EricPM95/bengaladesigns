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
debe(!leer('CompartidoAlojCoche').match(/function FilaDeArchivo[\s\S]*?quitar=[\s\S]*?function LineaDeOtroSitio/), '«La reserva» de fuera, sin papelera')
debe(/\[data-billete-marmol\] \[data-anadir-doc-envoltorio\]/.test(fs.readFileSync('src/index.css', 'utf8')), 'sin botón grande en las tarjetas de fuera')
debe(/onSubir && pase !== 'pendiente' && \(/.test(leer('TarjetasEntradas')), '[Subir entrada] de «Ya las tienes», también sin pase') // (V133b) botón propio, con candado sin pase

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
    const abrirBloque = async (blk) => {
      await ev(`(() => { const b = document.querySelector('[data-blk="${blk}"]'); if (b && !b.querySelector('[data-billete-marmol]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { for (const f of document.querySelectorAll('[data-blk="${blk}"] [data-billete-datos-fila], [data-blk="${blk}"] [data-vuelo-abrir], [data-blk="${blk}"] [data-alojamiento-fila] button')) { if (f.getAttribute('aria-expanded') !== 'true') f.click() } return true })()`)
      await a.esp(900)
    }
    const bigVisibles = () => ev(`[...document.querySelectorAll('[data-billete-marmol] [data-anadir-doc-envoltorio] button, [data-billete-marmol] [data-boton-tarjetas]')].filter((b) => b.getClientRects().length).length`)
    const iconos = () => ev(`[...document.querySelectorAll('[data-billete-marmol] [data-icono-documento]')].map((b) => b.getAttribute('data-icono-documento-tipo') + ':' + b.getAttribute('data-icono-documento')).join(' ')`)
    try {
      for (const [aMano, sinPase, solo] of [[false, false, false], [false, true, false], [true, false, true], [true, true, true]]) {
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase') + ' · ' + (solo ? 'solo' : 'en grupo'))
        await montar(aMano, sinPase, solo)
        const vistos = {}
        for (const blk of ['llegada', 'aloj', 'entradas']) {
          await abrirBloque(blk)
          console.log(' ' + blk)
        debe(await hay('[data-billete-marmol]'), 'hay tarjetas · ' + (await ev(`[...document.querySelectorAll('[data-blk]')].map((b) => b.getAttribute('data-blk') + ':' + b.querySelectorAll('[data-billete-marmol]').length).join(' ')`)))
        debe((await bigVisibles()) === 0, 'ningún botón grande a la vista')
        debe(!(await ev(`/subirlas todas de golpe$|Desde aquí puedes|Sube todas las/m.test(document.body.innerText)`)), 'sin el texto del botón grande')
        debe((await ev(`document.querySelectorAll('[data-reserva-archivo] [data-quitar-reserva]').length`)) === 0, '«La reserva» sin papelera')
        debe((await ev(`document.querySelectorAll('[data-los-de-cada-uno] [data-quitar-reserva], [data-los-de-cada-uno] [data-eliminar]').length`)) === 0, 'las filas, sin papelera')
        debe(await ev(`(() => [...document.querySelectorAll('[data-billete-marmol] .bloques-del-billete')].every((b) => { const h = [...b.children].filter((x) => x.getClientRects().length); const i = h.findIndex((x) => x.querySelector('[data-mas-datos-grupo]') || x.matches('[data-mas-datos-grupo]')); const r = h.findIndex((x) => x.querySelector('[data-reserva-archivo]') || x.matches('[data-reserva-archivo]')); return (i < 0 || i === h.length - 1) && (r < 0 || r <= 1) }))()`), '«La reserva» arriba y «Más datos» el último')
        debe(await ev(`[...document.querySelectorAll('[data-billete-marmol] [data-mas-datos-grupo]')].every((m) => m.closest('.bloques-del-billete')?.getClientRects().length)`), 'sin bloques vacíos')
          vistos[blk] = await iconos()
        }
        debe(/vuelo-arrival:falta/.test(vistos.llegada), 'vuelo sin mi tarjeta: gris · ' + vistos.llegada)
        debe(/aloj:si/.test(vistos.aloj), 'hotel con su papel: blanco · ' + vistos.aloj)
        debe(/entrada:si/.test(vistos.entradas), 'mi entrada subida: blanco · ' + vistos.entradas)
        if (!solo) {
          await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; const s = v.getState(); v.setState({ gente: s.gente.map((p) => ({ ...p, esYo: p.id === 'abu' })) }); return true })()`)
          await a.esp(1500)
          await abrirBloque('entradas')
          const otro = await iconos()
          debe(/entrada:falta/.test(otro), 'quien no tiene su entrada la ve en gris · ' + otro)
        }
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
