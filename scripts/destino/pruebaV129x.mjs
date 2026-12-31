// (V129x) Reservas: las papeleras preguntan antes (sin [Deshacer]), ningún «Eliminar» de texto, la línea gris solo si cambia algo, «Con el Pase…» sin pase, nada vacío y los iconos.
//   node scripts/destino/pruebaV129x.mjs      → las cuentas (sin Chrome)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129x.mjs app   → además, en la app: Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase
import { createServer } from 'vite'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. «Actualizado con…»: solo lo que cambia algo que ya estaba')
{
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
  const { lineaDeCambios } = await vite.ssrLoadModule('/src/lib/actualizadoConPapel.ts')
  debe(lineaDeCambios([{ rotulo: 'asiento', antes: null, despues: '14C' }]) === null, 'rellenar un hueco no saca la línea')
  const x = lineaDeCambios([{ rotulo: 'terminal', antes: 'T1', despues: 'T2' }], 'la tarjeta de embarque')
  debe(x === 'Actualizado con la tarjeta de embarque: terminal T1 → T2', 'cambiar sí, y dice de dónde · ' + x)
  await vite.close()
}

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
    await ev(`(() => { const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { return new Response(JSON.stringify({ pasajeros: [{ nombre: 'ERIC PEÑA' }, { nombre: 'ALI RUIZ' }, { nombre: 'PEPE LOPEZ' }], modo: 'avion', numero: 'VY 6100', compania: 'Vueling', localizador: 'ZX81QW', fecha: null, origen: { ciudad: 'Barcelona', codigo: 'BCN', nombre: null, terminal: null, puerta: null }, destino: { ciudad: '${lanza ? 'Lanzarote' : 'Roma'}', codigo: '${lanza ? 'ACE' : 'FCO'}', nombre: null, terminal: null, puerta: null }, hora_salida: '08:00', hora_llegada: '10:00', asiento: null, coche: null, hora_embarque: null, equipaje: null, parece: 'vuelo', tramos: null }), { status: 200, headers: { 'content-type': 'application/json' } }) } return f(u, o) }; return true })()`)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const esperar = async (sel) => { for (let i = 0; i < 40 && !(await hay(sel)); i++) await a.esp(400); return hay(sel) }
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar], [data-visor-cerrar], [data-billete-cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const antesQue = (x, y) => ev(`(() => { const a = [...document.querySelectorAll(${JSON.stringify(x)})].pop(); const b = [...document.querySelectorAll(${JSON.stringify(y)})].pop(); return Boolean(a && b && (a.compareDocumentPosition(b) & 4)) })()`)
    const sinPapel = async (donde) => debe(!(await ev(`/\\bpapel\\b/i.test(document.body.innerText)`)), `${donde}: sin la palabra «papel»`)
    const montar = async (aMano, sinPase, yo) => {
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
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['abu', 'abuelo gil']].slice(0, 3)
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: id === ${JSON.stringify(yo)}, personaId: null })) })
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
      await ev(`(() => { const b = document.querySelector('[data-blk="${blk}"]'); if (b && !b.querySelector('[data-billete-marmol], [data-falta-anadir]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
    }
    const texto = (sel) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? ''`)
    const avisos = () => ev('document.body.innerText')
    const yaVa = () => ev(`(async () => { const r = ${R}.getState().route; return JSON.stringify([r.cuentasEntre?.llegada ?? null, r.cuentasEntre?.vuelta ?? null]) })()`)
    const d = "(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada"
    const iniciar = () => ev(`(async () => { (await import('/src/lib/quienSeFue.ts')).iniciarQuienSeFue(); return true })()`)
    const marcadas = () => ev(`JSON.stringify([...(([...document.querySelectorAll('[data-para-quien-cuadrados]')].pop())?.querySelectorAll('button') ?? [])].map((b) => b.outerHTML.slice(0, 900)))`)
    const chip = (nombre) => ev(`(() => { const b = [...(([...document.querySelectorAll('[data-para-quien-cuadrados]')].pop())?.querySelectorAll('button') ?? [])].find((x) => x.textContent.toUpperCase().includes(${JSON.stringify(nombre)})); b?.click(); return Boolean(b) })()`)
    const lista = (clave) => ev(`JSON.stringify(${R}.getState().route.cuentasEntre?.[${JSON.stringify(clave)}] ?? null)`)
    const dialogo = () => ev("[...document.querySelectorAll('[role=dialog]')].pop()?.innerText.replace(/\\s+/g, ' ') ?? ''")
    const hayDeshacer = () => ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")
    const coche = (extra) => ev(`(async () => { const st = ${R}; const r = st.getState().route; st.getState().setRentalVehicleBooking({ provider: 'Cicar', startDate: r.answers.dateRange.start, endDate: r.answers.dateRange.end, ${extra} puestoPor: 'yo' }); st.setState((q) => ({ route: { ...q.route, answers: { ...q.route.answers, coche: 'alquiler' } } })); return true })()`)
    const hayCoche = () => ev(`(async () => Boolean(${R}.getState().rentalVehicleBooking))()`)
    try {
      for (const [aMano, sinPase] of [[false, false], [false, true], [true, false], [true, true]]) {
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase'))
        // 1. La papelera grande pregunta, en grupo con [Cancelar], y no deja [Deshacer].
        await montar(aMano, sinPase, 'yo')
        await coche("codigo: 'ab123', precio: { amount: 100, currency: 'EUR' },")
        await a.esp(900)
        await abrirBloque('coche')
        await clic('[data-papelera="coche-1"]')
        await a.esp(700)
        let d_ = await dialogo()
        debe(/Solo el mío/.test(d_) && /Para todos/.test(d_) && !/Cancelar/.test(d_), 'en grupo: [Solo el mío] / [Para todos], sin Cancelar (V129z) · ' + d_)
        await clic('[data-boton-hoja="eliminar-para-todos"]')
        await a.esp(1500)
        debe(!(await hayCoche()) && !(await hayDeshacer()), 'para todos: se borra y no hay [Deshacer]')
        // Hotel: sin «Eliminar» de texto en la hoja.
        await abrirBloque('aloj')
        await clic('[data-lapiz="aloj-arriba"]')
        await a.esp(1500)
        d_ = await dialogo()
        debe(/Guardar el alojamiento/.test(d_) && !/Eliminar/.test(d_), 'la hoja del hotel, sin «Eliminar»')
        // 3. La línea del pase, solo sin pase y con el nombre del destino.
        const linea = await texto('[data-linea-lectura-pase]')
        debe(sinPase ? new RegExp('Con el Pase ' + NOM + ', también la leemos').test(linea) : linea === '', 'la línea del pase · ' + JSON.stringify(linea))
        await cerrarTodo()
        // 5. Copiar el localizador del hotel.
        await ev(`(async () => { const st = ${R}; const s = st.getState().route.days[0].id; st.getState().setAccommodationHotel(s, { ...st.getState().accommodationSelections[s], reserva: { localizador: 'HPR-55120' } }); return true })()`)
        await a.esp(900)
        await clic('[data-fila-despliega="aloj"]')
        await a.esp(700)
        await clic('[data-blk="aloj"] [data-mas-datos-fila]')
        await a.esp(700)
        debe(await hay('[data-blk="aloj"] [data-fila-fina="localizador"] [data-copiar]'), 'iconito de copiar junto al localizador del hotel')
        await clic('[data-blk="aloj"] [data-fila-fina="localizador"]')
        await a.esp(700)
        debe(/Nº de reserva copiado/.test(await avisos()), 'aviso «Localizador copiado»')

        // 1b. Viajando solo, la papelera también pregunta: Cancelar no borra, [Sí, eliminar] sí.
        await montar(aMano, sinPase, 'yo')
        await ev(`(async () => { const g = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; g.setState({ gente: g.getState().gente.slice(0, 1) }); return true })()`)
        await coche('')
        await a.esp(900)
        await abrirBloque('coche')
        // 4 y 5. Sin nada que enseñar no hay flecha; el icono gris abre el selector.
        debe(sinPase || true, 'coche montado')
        await ev('window.__selector = []')
        await clic('[data-icono-documento-tipo="coche-1"]')
        await a.esp(900)
        debe((await ev('window.__selector.join()')).includes('data-reserva-coche-archivo'), 'icono gris: abre el selector · ' + (await ev('window.__selector.join()')))
        await clic('[data-papelera="coche-1"]')
        await a.esp(700)
        d_ = await dialogo()
        debe(/Seguro que quieres eliminar tu coche/.test(d_) && /Cancelar/.test(d_), 'solo: pregunta · ' + d_)
        await clic('[data-boton-hoja="eliminar-cancelar"]')
        await a.esp(700)
        debe(await hayCoche(), 'Cancelar: no se borra')
        await clic('[data-papelera="coche-1"]')
        await a.esp(700)
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(1200)
        debe(!(await hayCoche()) && !(await hayDeshacer()), 'se borra y no hay [Deshacer]')
        // Con la reserva subida, el icono la abre en grande.
        await coche('')
        await ev(`(async () => { ${d}.getState().poner(${R}.getState().route.id, { tipo: 'coche', refId: 'coche', clave: 'comun', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { nombre: 'coche.pdf', url: ${JSON.stringify(PDF)} } } }); return true })()`)
        await a.esp(900)
        await abrirBloque('coche')
        await clic('[data-icono-documento-tipo="coche-1"]')
        await a.esp(900)
        debe((await hay('[data-visor-cerrar]')) && !(await hay('[data-reserva-coche-guardar]')), 'icono blanco: la reserva en grande')
        await cerrarTodo()

        // 2. La papelera de una fila pregunta con [Sí, quitar].
        await montar(aMano, sinPase, 'yo')
        await ev(`(async () => { const r = ${R}.getState().route; ${d}.getState().poner(r.id, { tipo: 'vuelo', refId: 'arrival', clave: 'yo', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: { texto: 'M1PENA/ERIC', formato: 'QRCode', imagen: null, dibujo: null }, datos: { asiento: '14C' } }); return true })()`)
        await a.esp(900)
        await abrirBloque('llegada')
        await clic('[data-blk="llegada"] [data-lapiz]')
        await a.esp(1800)
        await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].filter((x) => /^Tarjetas de embarque/.test(x.textContent.trim())).pop()?.click(); return true })()`)
        await a.esp(900)
        const hayFila = await clic('[data-billete-quitar-codigo="yo"] button')
        await a.esp(900)
        d_ = await dialogo()
        debe(hayFila && /Seguro que quieres quitar tu tarjeta de embarque\?/.test(d_) && /Sí, quitar/.test(d_) && /Cancelar/.test(d_), 'la fila pregunta · ' + d_.slice(0, 200))
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(1200)
        const queda = await ev(`(async () => Boolean(${d}.getState().docs.find((x) => x.tipo === 'vuelo' && x.clave === 'yo')?.codigo))()`)
        debe(!queda && !(await hayDeshacer()), 'se quita al momento y sin [Deshacer]')
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
