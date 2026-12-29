// (V131a) Reservas: lo del repaso del 29-dic. Sin pantalla y `app` (Chrome; Roma y Lanzarote, nuestra ruta y «la hago yo»).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. Sin pantalla')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { companiaDelPrefijo, companiasQueEmpiezan, companiaAlEscribirElNumero } = await v.ssrLoadModule('/src/lib/aerolineas.ts')
  debe(companiaDelPrefijo('VY') === 'Vueling' && companiaDelPrefijo('v7') === 'Volotea' && companiaDelPrefijo('NT 123') === 'Binter' && companiaDelPrefijo('V') === null && companiaDelPrefijo('') === null, '§11: sale con 2 caracteres')
  debe(companiasQueEmpiezan('V').some((c) => c.codigo === 'VY') && companiasQueEmpiezan('V').length <= 5 && companiasQueEmpiezan('VY').length === 0, '§11: con uno, una lista corta')
  debe(companiaAlEscribirElNumero({ compania: 'Vueling', codigo: 'VY' }, 'V') === '' && companiaAlEscribirElNumero({ compania: 'Vueling', codigo: 'VY100' }, '') === '' && companiaAlEscribirElNumero({ compania: 'Mi aerolínea', codigo: '' }, 'QQ') === 'Mi aerolínea', '§11: se quita al momento; lo escrito a mano se queda')
  await v.close()
  const lee = (f) => fs.readFileSync(f, 'utf8')
  debe(/\(quienVaEn\?\.\[clave\]\?\.\[d\.clave\] \?\? ''\) > \(d\.datos\.respuesta\.en/.test(lee('src/lib/reservaCompartida.ts')), '§10: desmarcar DESPUÉS del «sí» manda')
  debe(!/fijarServidorDiceSinPase\(false, tripId\)\s*\n\s*setReal\(ABIERTO\)\s*\n\s*return/.test(lee('src/lib/paseEstado.ts')), '§9: sin respuesta del servidor no se abre el pase')
  debe(/reservas_privadas_admin/.test(lee('supabase/migrations/0119_horas_del_grupo_completas.sql')), '§7: la migración 0119 mira lo privado de quien administra')
}

if (process.argv[2] === 'app') {
  const chrome = await import('./_montajeV84.mjs')
  const { R } = chrome
  const abrirViaje = chrome.abrirViaje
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
        sessionStorage.setItem('trazo:version', 'completa'); const st = ${R}; const r = JSON.parse(window.__base)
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

    try {
      await ev(`(() => { const f = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('/api/read-ticket')) { await new Promise((x) => setTimeout(x, 2500)); return new Response(JSON.stringify({ leida: true, modo: 'avion', tipo: 'tarjeta', numero: 'VY 6100', compania: 'Vueling', localizador: 'ABC123', hora_embarque: '09:55', horaSalida: null, horaLlegada: null, origen: { ciudad: 'Barcelona', codigo: 'BCN', terminal: '1', puerta: null }, destino: { ciudad: 'Destino', codigo: null, terminal: null, puerta: null } }), { status: 200, headers: { 'Content-Type': 'application/json' } }) } return f(u, o) }; return true })()`)
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const T = '[data-blk="llegada"] [data-mitad="arrival"]'
        const V = '[data-blk="llegada"] [data-mitad="departure"]'
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        // §3 · «Billetes» con las caras; el ✓ solo con todas.
        await ver(T)
        debe((await ev(`document.querySelector('${T} [data-billetes-n] [data-caras-pequenas]')?.getAttribute('data-caras-pequenas') ?? '0'`)) === '3', '§3: las 3 caras en la fila')
        debe(!(await hay(`${T} [data-billetes-n] [data-fila-check]`)), '§3: sin ✓ si falta alguna')
        const ponerDocs = (codigos, archivo) => ev(`(async () => { const s = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada; const r = ${R}.getState().route; const base = { subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString() }
          const docs = ${codigos} ? ['yo', 'ali', 'pepe'].map((id) => ({ ...base, tipo: 'vuelo', refId: 'arrival', clave: id, codigo: { formato: 'qr', texto: 'X' + id, dibujo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><path d="M0 0h2v2H0z"/></svg>' }, datos: {} })) : []
          if (${archivo}) for (const k of ['arrival', 'departure']) docs.push({ ...base, tipo: 'vuelo', refId: k, clave: 'comun', datos: { archivo: { nombre: 'reserva.pdf', url: 'data:application/pdf;base64,JVBERi0xLjQK' } } })
          s.setState({ tripId: r.id, docs }); return true })()`)
        await ponerDocs(true, false)
        await a.esp(700)
        debe(await hay(`${T} [data-billetes-n] [data-fila-check]`), '§3: con todas, el ✓ (' + (await ev(`document.querySelector('${T} [data-billetes-n]')?.getAttribute('data-billetes-n')`)) + ')')
        await foto(`${aMano ? 'mano' : 'ruta'}_billetes`)
        // §1 · El mismo archivo en los dos billetes; al quitarlo de uno, fuera de los dos.
        await ponerDocs(false, true)
        await a.esp(600)
        await abrirHoja()
        const enHoja = () => ev(`Boolean([...document.querySelectorAll('[data-la-reserva="vuelo"]')].pop()?.querySelector('[data-quitar-reserva]'))`)
        debe(await enHoja(), '§1: en la pestaña Ida está la reserva')
        await clic('[data-mi-vuelo-lado="vuelta"]')
        await a.esp(700)
        debe(await enHoja(), '§1: en la pestaña Vuelta, la misma')
        await clic('[data-la-reserva="vuelo"] [data-quitar-reserva]')
        await a.esp(600)
        await ev(`(() => { [...${D}.querySelectorAll('button')].find((b) => /^Sí/.test(b.textContent.trim()))?.click(); return true })()`)
        await a.esp(800)
        debe((await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.clave === 'comun').length)()`)) === 0, '§1: quitada de los dos')
        // §11 · La aerolínea, al momento.
        await clic('[data-mi-vuelo-lado="ida"]')
        await a.esp(500)
        const num = (v) => escribir('[data-vuelo-codigo="principal"]', v).then(() => a.esp(300))
        const sola = () => ev(`[...document.querySelectorAll('[data-aerolinea-sola]')].pop()?.textContent?.trim() ?? ''`)
        await num('V7')
        debe((await sola()) === 'Volotea', `§11: «V7» → Volotea (${await sola()})`)
        await num('V')
        debe((await sola()) === '' && (await hay('[data-aerolinea-por-letra="VY"]')), '§11: «V» → sin aerolínea y la lista')
        await clic('[data-aerolinea-por-letra="VY"]')
        await a.esp(300)
        debe((await sola()) === 'Vueling', '§11: al tocar, Vueling')
        await num('')
        debe((await sola()) === '', '§11: borrado, desaparece')
        await cerrarTodo()
        await a.esp(600)
        // §4 y §5 · La tarjeta subida: pantalla grande y lo del vuelo en mi fila.
        await montar(aMano, 3, "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },")
        await abrirHoja()
        await ver('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]')
        await clic('[data-tarjeta-fila="yo"] [data-tarjeta-anadir]')
        await subir(bcbp('PENA/ERIC', 'BCN', DEST, '6100', julianDe(HOY), '14C'))
        await a.esp(1200)
        const titulo = await ev(`document.querySelector('[data-leyendo-reserva-titulo]')?.textContent ?? ''`)
        debe(/^Leyendo tu tarjeta de embarque/.test(titulo) && (await hay('[data-leyendo-qr]')), `§5: en grande, con el QR (${titulo})`)
        await foto(`${aMano ? 'mano' : 'ruta'}_leyendo`)
        await a.esp(4500)
        await clic('[data-mi-vuelo-guardar]')
        await a.esp(2000)
        await cerrarTodo()
        const mia = await ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.find((x) => x.refId === 'arrival' && x.clave === 'yo'); return JSON.stringify(d?.datos ?? null) })()`)
        debe(/"terminal":"1"/.test(mia) && /09:55/.test(mia), `§4: terminal y embarque, en mi fila compartida (${String(mia).slice(0, 200)})`)
        // §6 · Otra persona borra el hotel «Para todos»: en este aparato no queda nada suyo.
        await montar(aMano, 3)
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; const k = r.days[0].id
          st.setState({ accommodationSelections: { [k]: { name: 'Hotel Prueba', precio: null, reserva: null } } })
          ;(await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState().ponerAlojamiento(r.id, k, { localizador: 'HPR-55120' })
          const s = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
          s.setState({ tripId: r.id, docs: [{ tipo: 'alojamiento', refId: k, clave: 'comun', subidoPor: 'ali', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { archivo: { nombre: 'h.pdf', url: 'data:application/pdf;base64,JVBERi0xLjQK' } } }] })
          return true })()`)
        await a.esp(800)
        const A = '[data-blk="aloj"]'
        await ev(`(() => { document.querySelector('[data-cabecera-clara="alojamiento"]')?.click(); return true })()`)
        await a.esp(900)
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; st.setState({ accommodationSelections: {}, route: { ...r, accommodationZone: null, accommodationAddress: null, accommodationPoint: null } }); return true })()`)
        await a.esp(1500)
        debe(!(/Hotel Prueba|Tu reserva|HPR-55120/.test(await texto(A))), `§6: en el otro aparato no queda nada del hotel (${(await texto(A)).slice(0, 120)})`)
        debe((await ev(`(async () => JSON.stringify((await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState()).includes('HPR-55120'))()`)) === false, '§6: tampoco el localizador guardado en el móvil')
        // §12 · Encender «Sin pase (prueba)» cambia la pastilla al momento.
        await ev(`(async () => { (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: true }); return true })()`)
        await a.esp(900)
        debe((await ev(`(async () => (await import('/src/lib/pago.ts')).estadoDelPaseParaPintar())()`)) === 'sin', '§12: sin pase manda')
        await ev(`(async () => { (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: false }); return true })()`)
        await a.esp(600)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
