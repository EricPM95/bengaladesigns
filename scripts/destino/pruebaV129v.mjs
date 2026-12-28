// (V129v) [Solo el mío] no llega al grupo.
//   node scripts/destino/pruebaV129v.mjs       → el orden de las escrituras (sin Chrome)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV129v.mjs app   → además, dos cuentas en pantalla: Roma y Lanzarote, «nuestra ruta» y «la hago yo»
import fs from 'node:fs'
import { createServer } from 'vite'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('A. Borrar y escribir la misma fila llega a la nube en orden')
{
  const mem = new Map()
  globalThis.window = { localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) }, addEventListener: () => undefined }
  globalThis.__nube = new Map()
  const falso = `const clave = (f) => [f.trip_id, f.tipo, f.ref_id, f.clave].join('|')
    const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
    export const usuarioLocal = async () => ({ data: { user: { id: 'ali' } } })
    export const supabase = { from: () => ({
      upsert: async (f) => { await esperar(5); globalThis.__nube.set(clave(f), f); return { error: null } },
      delete: () => { const q = {}; const x = { eq: (k, v) => { q[k] = v; return x }, then: (ok) => esperar(60).then(() => { globalThis.__nube.delete(clave(q)); ok({ error: null }) }) }; return x },
    }) }`
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error', plugins: [{ name: 'falso', enforce: 'pre', resolveId: (id) => (id.endsWith('/supabaseClient') ? '\0falso' : null), load: (id) => (id === '\0falso' ? falso : null) }] })
  const { useDocumentosDeEntrada: d } = await vite.ssrLoadModule('/src/store/useDocumentosDeEntrada.ts')
  const fila = { tipo: 'vuelo', refId: 'arrival', clave: 'ali', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: {} }
  d.getState().poner('v1', fila)
  await new Promise((r) => setTimeout(r, 100))
  d.getState().quitar('v1', fila)
  d.getState().poner('v1', { ...fila, datos: { respuesta: { va: false, en: new Date().toISOString() } } })
  await new Promise((r) => setTimeout(r, 250))
  debe(globalThis.__nube.get('v1|vuelo|arrival|ali')?.datos?.respuesta?.va === false, 'el «ya no voy» se queda en la nube aunque el borrado tarde más')
  await vite.close()
  delete globalThis.window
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
    try {
      await ev(`(() => { const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { return new Response(JSON.stringify({ modo: 'avion', numero: 'VY 6100', compania: 'Vueling', localizador: 'ZX81QW', fecha: null, origen: { ciudad: 'Barcelona', codigo: 'BCN', nombre: null, terminal: null, puerta: null }, destino: { ciudad: null, codigo: null, nombre: null, terminal: null, puerta: null }, hora_salida: '08:00', hora_llegada: '10:00', asiento: null, coche: null, hora_embarque: null, equipaje: null, parece: 'vuelo', tramos: null }), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      for (const [aMano, sinPase] of [[false, false], [true, true]]) {
        console.log(NOM + ' · ' + (aMano ? 'la hago yo' : 'nuestra ruta') + ' · ' + (sinPase ? 'sin pase' : 'con pase'))
        // 1. ALI (con «Puede editar»): papelera de la ida › [Solo el mío].
        await montar(aMano, sinPase, 'ali')
        const delAdmin = await ev(`(async () => JSON.stringify(${R}.getState().route))()`)
        await abrirBloque('llegada')
        await clic('[data-blk="llegada"] [data-papelera="vuelo-arrival"], [data-blk="llegada"] [data-billete-marmol] [data-papelera]')
        await a.esp(900)
        await ev(`(() => { [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Solo el mío').pop()?.click(); return true })()`)
        await a.esp(1500)
        const filaAli = await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; return JSON.stringify(d.getState().docs) })()`)
        debe(JSON.parse(filaAli).some((x) => x.clave === 'ali' && x.refId === 'arrival' && x.datos?.respuesta?.va === false), 'ALI: su fila dice «no voy»')
        debe(await hay('[data-blk="llegada"] [data-falta-anadir="arrival"]'), 'ALI: «Falta añadir la ida»')

        // 2. El móvil de ERIC: su viaje de antes (el cambio de ruta de ALI no le ha llegado) y las filas nuevas.
        await montar(aMano, sinPase, 'yo')
        await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; d.setState({ docs: ${filaAli} }); (await import('/src/lib/quienSeFue.ts')).iniciarQuienSeFue(); ${R}.setState((q) => ({ route: { ...q.route, cuentasEntre: {} } })); return true })()`)
        await a.esp(1200)
        const [ida, vuelta] = JSON.parse(await yaVa())
        debe(Array.isArray(ida) && !ida.includes('ali') && ida.length === 2, 'ERIC: ALI fuera del reparto de la ida · ' + JSON.stringify(ida))
        debe(Array.isArray(vuelta) && vuelta.includes('ali'), 'ERIC: en la vuelta sigue · ' + JSON.stringify(vuelta))
        await abrirBloque('llegada')
        await ev(`(() => { for (const f of document.querySelectorAll('[data-blk="llegada"] [data-billete-datos-fila], [data-blk="llegada"] [data-vuelo-abrir]')) { if (f.getAttribute('aria-expanded') !== 'true') f.click() } return true })()`)
        await a.esp(900)
        const bloque = await texto('[data-blk="llegada"]')
        debe(/ de 2/.test(bloque) && !/ de 3/.test(bloque.split('VUELTA')[0]), 'ERIC: las tarjetas cuentan 2 · ' + bloque.slice(0, 250).replace(/\n/g, ' '))

        // 3. ALI vuelve a subir la reserva: entra otra vez.
        await montar(aMano, sinPase, 'ali')
        await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; d.setState({ docs: ${filaAli} }); ${R}.setState((q) => ({ route: { ...q.route, cuentasEntre: { llegada: ['yo', 'abu'], vuelta: ['yo', 'ali', 'abu'] } } })); return true })()`)
        await a.esp(900)
        const subirSinAbrir = () => ev(`(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'reserva.png', { type: 'image/png' })); const i = [...document.querySelectorAll('[data-subir-en-hoja-archivo]')].pop(); if (!i) return false; i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
        const subir = async () => {
          await abrirBloque('llegada')
          await clic('[data-blk="llegada"] [data-falta-anadir="arrival"], [data-blk="llegada"] [data-lapiz="mitad-arrival"]')
          await a.esp(1200)
          return ev(`(async () => { const c = document.createElement('canvas'); c.width = 300; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 300); const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'reserva.png', { type: 'image/png' })); const i = [...document.querySelectorAll('[data-subir-reserva-archivo="vuelo"], [data-subir-en-hoja-archivo]')].pop(); if (!i) return false; i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
        }
        if (!sinPase) {
          debe(await subir(), 'ALI: sube la reserva')
          await a.esp(3500)
          debe(/Ya vas en el vuelo de ERIC/.test(await avisos()), '«Ya vas en el vuelo de ERIC»')
          const [ida2] = JSON.parse(await yaVa())
          debe(ida2?.includes('ali'), 'vuelve al reparto · ' + JSON.stringify(ida2))
          debe(!(await hay('[data-blk="llegada"] [data-falta-anadir="arrival"]')), 'y ve su ida')
          // La misma reserva, ya dentro: se dice, y nada más.
          await cerrarTodo()
          await a.esp(6500)
          await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; const r = ${R}.getState().route; d.getState().poner(r.id, { tipo: 'vuelo', refId: 'arrival', clave: 'comun', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { nombre: 'reserva.png', url: 'data:image/png;base64,AAAA', tipo: 'image/png' } } }); return true })()`)
          await abrirBloque('llegada')
          await clic('[data-blk="llegada"] [data-lapiz="mitad-arrival"]')
          await a.esp(1200)
          await clic('[data-subir-en-hoja]')
          await a.esp(700)
          await clic('[data-ventana-subir-boton]')
          await a.esp(500)
          debe(await subirSinAbrir(), 'ALI: la sube otra vez')
          await a.esp(3000)
          const tx = await avisos()
          debe(/Esta reserva ya estaba en tu viaje/.test(tx) && !/Ya hemos añadido|Ya vas en el vuelo/.test(tx), '«Esta reserva ya estaba en tu viaje» · ' + (tx.match(/(Esta reserva|Ya hemos|Ya vas)[^\n]*/g) ?? []).join(' | '))
        }
        await cerrarTodo()

        // 4. La pregunta nombra solo a quien compró.
        await montar(aMano, sinPase, 'ali')
        await ev(`(async () => { ${R}.setState((q) => ({ route: { ...q.route, cuentasEntre: { llegada: ['yo', 'abu'], vuelta: ['yo', 'abu'] }, departureFlightTime: '18:00', departureCodigo: 'VY 6101' } })); return true })()`)
        await a.esp(900)
        await abrirBloque('llegada')
        const t = await texto('[data-blk="llegada"]')
        debe(/¿Vas en los mismos vuelos que ERIC/.test(t) && !/que ERIC( PEÑA)? y/.test(t), 'pregunta: solo ERIC · ' + (t.split('\n').find((x) => x.startsWith('¿Vas')) ?? 'sin pregunta'))

        // 5. Hotel y entrada: ALI dice «solo el mío» y ERIC deja de verla dentro.
        await montar(aMano, sinPase, 'yo')
        const hotel = await ev(`(async () => { const st = ${R}; const r = st.getState().route; const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; const q = (await import('/src/lib/quienSeFue.ts')); q.iniciarQuienSeFue(); const en = new Date().toISOString(); const fila = (tipo, refId) => ({ tipo, refId, clave: 'ali', subidoPor: 'ali', para: ['yo', 'ali', 'abu'], nombre: null, localizador: null, personas: null, codigo: null, datos: { respuesta: { va: false, en } } }); d.getState().poner(r.id, fila('alojamiento', r.days[0].id)); d.getState().poner(r.id, fila('entrada', ${JSON.stringify(ref)})); await new Promise((x) => setTimeout(x, 300)); return JSON.stringify({ h: st.getState().route.cuentasEntre?.['aloj-' + r.days[0].id] ?? null, e: st.getState().reservations.find((x) => x.id === 'res-e')?.paraQuien ?? null }) })()`)
        const { h: deHotel, e: deEntrada } = JSON.parse(hotel)
        debe(Array.isArray(deHotel) && !deHotel.includes('ali') && deHotel.length === 2, 'hotel: ALI fuera del reparto · ' + hotel)
        debe(Array.isArray(deEntrada) && !deEntrada.includes('ali') && deEntrada.length === 2, 'entrada: ALI fuera · ' + hotel)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log('\n' + n + ' comprobaciones, ' + fallos + ' fallos')
process.exit(fallos ? 1 : 0)
