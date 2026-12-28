// (V129w) Viaje compartido: lo que hace una persona lo ven todas.
//   node scripts/destino/pruebaV129w.mjs       → las cuentas (sin Chrome)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129w.mjs app   → además, en la app: Roma y Lanzarote, «nuestra ruta» y «la hago yo»
import fs from 'node:fs'
import { createServer } from 'vite'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. Lo común de un vuelo sale de las filas de quienes van')
{
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
  const { loDelVueloEnLasFilas } = await vite.ssrLoadModule('/src/lib/billetesDelGrupo.ts')
  const c = loDelVueloEnLasFilas([{ actualizado: '2026-01-02T00:00:00Z', localizador: 'ZX81QW', datos: { codigoFuera: 'BCN', terminal: '1' } }])
  debe(c.localizador === 'ZX81QW' && c.codigoFuera === 'BCN' && c.terminal === '1', 'localizador, aeropuerto de fuera y terminal · ' + JSON.stringify(c))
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
    try {
      for (const [aMano, sinPase] of [[false, false], [true, true]]) {
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase'))
        // 1 y 2. Coche: ERIC quita a ALI, ALI dice que sí, ERIC la vuelve a quitar.
        await montar(aMano, sinPase, 'yo')
        await iniciar()
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.getState().setRentalVehicleBooking({ provider: 'Cicar', startDate: r.answers.dateRange.start, endDate: r.answers.dateRange.end, horaRecogida: '10:00', horaDevolucion: '18:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Aeropuerto', precio: { amount: 100, currency: 'EUR' }, puestoPor: 'yo' }); st.setState((q) => ({ route: { ...q.route, answers: { ...q.route.answers, coche: 'alquiler' }, cuentasEntre: { ...(q.route.cuentasEntre ?? {}), coche: ['yo', 'ali', 'abu'] } } }))
          ;${d}.getState().poner(r.id, { tipo: 'coche', refId: 'coche', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { respuesta: { va: true, en: new Date(Date.now() - 60000).toISOString() } } }); return true })()`)
        await a.esp(900)
        await abrirBloque('coche')
        const hayLapiz = await clic('[data-lapiz="coche-1-arriba"]')
        debe(hayLapiz && (await esperar('[data-reserva-coche-guardar]')), 'se abre el lápiz del coche')
        debe(await chip('ALI'), 'se toca a ALI en «¿Quién va?»')
        await a.esp(300)
        await clic('[data-reserva-coche-guardar]')
        await a.esp(1500)
        const l = JSON.parse(await lista('coche'))
        debe(Array.isArray(l) && !l.includes('ali') && l.includes('yo'), 'ALI fuera del coche y del reparto, aunque antes dijo que sí · ' + JSON.stringify(l))
        const fuera = await ev(`(async () => { const q = await import('/src/lib/reservaCompartida.ts'); const fila = ${d}.getState().docs.find((x) => x.tipo === 'coche' && x.clave === 'ali'); return q.vaEnLaClave(${R}.getState().route, 'coche', 'ali', fila?.datos) })()`)
        debe(fuera === false, 'y la tarjeta ya no la enseña')
        await cerrarTodo()

        // 4. La entrada que ERIC compró solo para sí: a ALI le sale en «Tu grupo ya las tiene».
        await montar(aMano, sinPase, 'ali')
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ reservations: [] }); (await import('/src/store/useLoSuyo.ts')).useLoSuyo.getState().ponerGrupo({ entradas: [], otrasHoras: [{ userId: 'yo', reservas: [{ id: 'solo-yo', kind: 'entrada', refId: ${JSON.stringify(ref)}, name: ${JSON.stringify(ref)}, placeNames: [${JSON.stringify(ref)}], time: '10:00', dateIso: r.answers.dateRange.start, dayNumber: 1, paraQuien: ['yo'] }] }] }); return true })()`)
        await a.esp(900)
        await abrirBloque('entradas')
        if (!(await hay('[data-seccion-del-grupo], [data-seccion-por-reservar]'))) { await clic('[data-cabecera-entradas] button, [data-cabecera-entradas] [role=button]'); await a.esp(900) }
        const ent = await texto('[data-blk="entradas"]')
        debe(/Tu grupo ya las tiene/i.test(ent) && /10:00/.test(ent), '«Tu grupo ya las tiene» · ' + ent.replace(/\n/g, ' ').slice(0, 300))

        // 5. Hotel: ALI se quitó y vuelve a subir la reserva: sale marcada y vuelve.
        await montar(aMano, sinPase, 'ali')
        await iniciar()
        const seg = await ev(`(async () => { const st = ${R}; const r = st.getState().route; const s = r.days[0].id; st.setState((q) => ({ route: { ...q.route, cuentasEntre: { ...(q.route.cuentasEntre ?? {}), ['aloj-' + s]: ['yo', 'abu'] } } })); ${d}.getState().poner(r.id, { tipo: 'alojamiento', refId: s, clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { respuesta: { va: false, en: new Date(Date.now() - 60000).toISOString() } } }); (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(s, null, true, { leida: true, nombre: 'Hotel Nerva', direccion: null, entrada: null, salida: null, horaEntrada: null, horaSalida: null, telefono: null, localizador: 'HPR-55120', total: null }); return s })()`)
        await a.esp(1800)
        const guardo = await ev(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /Guardar el alojamiento/.test(x.textContent)); b?.click(); return Boolean(b) })()`)
        await a.esp(1500)
        const hl = JSON.parse(await lista('aloj-' + seg))
        debe(guardo && Array.isArray(hl) && hl.includes('ali'), 'ALI vuelve al hotel · ' + JSON.stringify(hl))
        const nombre = await ev(`${R}.getState().accommodationSelections[${JSON.stringify(seg)}]?.name ?? null`)
        debe(nombre === 'Hotel Nerva', 'el hotel conserva su nombre · ' + nombre)
        await cerrarTodo()

        // 6. Se borra la ida y ALI vuelve a subir la reserva: ERIC, que viene en el papel, sale marcado.
        if (!sinPase) {
          await montar(aMano, sinPase, 'ali')
          await iniciar()
          await ev(`(async () => { const st = ${R}; st.setState((q) => ({ route: { ...q.route, arrivalFlightTime: null, arrivalCodigo: null, arrivalCompania: null, departureFlightTime: null, departureCodigo: null, cuentasEntre: {} } })); const r = st.getState().route
            for (const kind of ['arrival', 'departure']) ${d}.getState().poner(r.id, { tipo: 'vuelo', refId: kind, clave: 'yo', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { respuesta: { va: false, en: new Date(Date.now() - 60000).toISOString() } } }); return true })()`)
          await a.esp(900)
          await abrirBloque('llegada')
          await ev(`(() => { [...document.querySelectorAll('[data-blk=llegada] button')].find((x) => /Añadir mi vuelo/.test(x.textContent))?.click(); return true })()`)
          await a.esp(1200)
          const subio = await ev(`(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'reserva.png', { type: 'image/png' })); const i = [...document.querySelectorAll('[data-subir-reserva-archivo], [data-subir-en-hoja-archivo]')].pop(); if (!i) return false; i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
          await a.esp(4000)
          const guardado = await ev(`(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Guardar/.test(x.textContent.trim())); b?.click(); return b ? b.textContent.trim() + (b.disabled ? ' (apagado)' : '') : 'sin botón' })()`)
          await a.esp(2000)
          const ida = JSON.parse(await lista('llegada'))
          const va = await ev(`(async () => { const q = await import('/src/lib/vuelosDelGrupo.ts'); const fila = ${d}.getState().docs.find((x) => x.tipo === 'vuelo' && x.refId === 'arrival' && x.clave === 'yo'); return q.esDelVuelo(${R}.getState().route, 'arrival', 'yo', fila?.datos) })()`)
          debe(subio && va === true && (ida === null || ida.includes('yo')), 'ERIC vuelve a la ida · ' + JSON.stringify({ subio, guardado, ida, va }))
          await cerrarTodo()
        }
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
