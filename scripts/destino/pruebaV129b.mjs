// (V129b) Quitarse de una reserva = quitarse todo lo suyo (también con «Recomendar») y el bloque JUBOOK. Sin argumento: código y permisos en PGlite; `app`: además en Chrome.
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('A. El código')
{
  debe(!/anotarLibroVisto|anotarResumenVisto/.test(leer('src/components/libro/BloqueJubook.tsx')) && /if \(!viaje\) return/.test(leer('src/components/libro/VentanaDelLibro.tsx')), '§2: desde la página del destino no se apunta como visto')
}

console.log('B. Los permisos: «Recomendar» puede guardar su «ya no voy»')
{
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0064|0067|0095|0099|0103|0104|0111)_/, alFallar: (m) => debe(false, m) })
  const q = async (sql, p = []) => (await bd.db.query(sql, p)).rows
  await bd.db.exec('reset role')
  const eric = '00000000-0000-4000-8000-000000000001'
  const ali = '00000000-0000-4000-8000-000000000002'
  const trip = '00000000-0000-4000-8000-0000000000aa'
  for (const [u, nom] of [[eric, 'Eric'], [ali, 'Ali']]) {
    await q('insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing', [u, nom + '@prueba.test'])
    await q('insert into public.travelers (id, nombre) values ($1, $2) on conflict (id) do update set nombre = excluded.nombre', [u, nom])
  }
  await q('insert into public.trips (id, traveler_id, route) values ($1, $2, $3::jsonb)', [trip, eric, JSON.stringify({ destination: 'Roma' })])
  await q('insert into public.trip_members (trip_id, user_id) values ($1, $2)', [trip, ali])
  const como = async (uid, sql, p = []) => {
    await bd.db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: 'authenticated' })])
    await bd.db.exec('set role authenticated')
    try {
      return (await bd.db.query(sql, p)).rows
    } finally {
      await bd.db.exec('reset role')
    }
  }
  const upsert = 'insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, persona_id, subido_por, para, datos) values ($1, $2, $3, $4::text, $4::uuid, $4::uuid, $5, $6::jsonb) on conflict (trip_id, tipo, ref_id, clave) do update set subido_por = excluded.subido_por, para = excluded.para, datos = excluded.datos'
  const no = JSON.stringify({ respuesta: { va: false, en: new Date().toISOString() } })
  for (const [tipo, ref] of [['entrada', 'Coliseo'], ['excursion', 'pompeya'], ['alojamiento', 'd1'], ['coche', 'coche']]) {
    try {
      await como(eric, 'insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, persona_id, subido_por, para) values ($1, $2, $3, $4::text, $4::text::uuid, $5, $6)', [trip, tipo, ref, ali, eric, [eric, ali]])
      await como(ali, upsert, [trip, tipo, ref, ali, [eric, ali], no])
      const v = await como(eric, 'select datos from public.documentos_de_entrada where trip_id = $1 and tipo = $2 and clave = $3', [trip, tipo, ali])
      debe(v.length === 1 && v[0].datos?.respuesta?.va === false, '«Recomendar» guarda su «ya no voy» y el dueño lo lee: ' + tipo)
    } catch (e) {
      debe(false, tipo + ': ' + e.message)
    }
  }
}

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
    const subir = async (selector, ...contenidos) => {
      const svgs = []
      for (const x of contenidos) svgs.push((await writeBarcode(x, { format: 'QRCode', withQuietZones: true, scale: 8 })).svg)
      await ev(`(async () => {
        const c = document.createElement('canvas'); c.width = 600; c.height = 60 + 460 * ${svgs.length}
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false
        let y = 50
        for (const svg of ${JSON.stringify(svgs)}) { const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode(); g.drawImage(img, 100, y, 400, 400); y += 460 }
        const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
        const dt = new DataTransfer(); dt.items.add(new File([blob], 'tarjeta.png', { type: 'image/png' }))
        const input = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); if (!input) return false; input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }))
        return true })()`)
      await a.esp(2500)
    }
    const montar = async (aMano, personas, extra = '', quien = 'yo') => {
      await cerrarTodo()
      await ev(`(() => { if ('${quien}' === 'yo') { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') } return true })()`)
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', departureMode: 'plane', departureCompania: 'Vueling', departureCodigo: 'VY6101', departureFlightTime: '19:35', departureOrigin: 'Barcelona', origin: 'Barcelona', arrivalOtraHora: '08:30', departureOtraHora: '21:30', arrivalOtroPunto: 'Barcelona (El Prat)', departureOtroPunto: 'Barcelona (El Prat)', arrivalPrecio: null, departurePrecio: null, ${extra} }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const todos = [['yo', 'eric peña'], ['ali', 'ali ruiz'], ['pepe', 'pepe sol'], ['marta', 'marta gil']].slice(0, ${personas})
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: todos.map(([id, nombre], i) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: i === 0, permiso: i === 0 ? 'admin' : 'editar', esYo: id === '${quien}', personaId: null })) })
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
    const BOTON = '[data-blk="llegada"] [data-mitad="arrival"] [data-boton-tarjetas]'
    const INPUT = '[data-blk="llegada"] [data-subir-tarjetas="arrival"]'
    const tocable = (sel) => ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) })()`)
    const guardadas = () => ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.refId === 'arrival' && d.codigo).map((d) => d.clave).sort().join())()`)
    const toast = () => ev(`(async () => (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? '')()`)
    const hoja = () => texto('[data-hoja-papel-no-cuadra]')
    const t = (nombre, vuelo = '6100', julian = julianDe(HOY), asiento = '14D') => bcbp(nombre, 'BCN', DEST, vuelo, julian, asiento)
    const svgDe = async (x) => (await writeBarcode(x, { format: 'QRCode', withQuietZones: true, scale: 8 })).svg
    /** Varios archivos de golpe en un selector: una foto por código. */
    const subirVarios = async (selector, ...codigos) => {
      const svgs = []
      for (const x of codigos) svgs.push(await svgDe(x))
      await ev(`(async () => {
        const dt = new DataTransfer(); let i = 0
        for (const svg of ${JSON.stringify(svgs)}) {
          const c = document.createElement('canvas'); c.width = 600; c.height = 520
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 520); g.imageSmoothingEnabled = false
          const img = new Image(); img.src = 'data:image/svg+xml;base64,' + btoa(svg); await img.decode(); g.drawImage(img, 100, 60, 400, 400)
          dt.items.add(new File([await new Promise((ok) => c.toBlob(ok, 'image/png'))], 'papel' + (i++) + '.png', { type: 'image/png' }))
        }
        const inputs = [...document.querySelectorAll(${JSON.stringify(selector)})]; if (!inputs.length) return false
        for (const input of (${JSON.stringify(selector)}.includes('directo') ? inputs : [inputs.pop()])) { input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })) }
        return true })()`)
      await a.esp(2000)
      return ev(`Boolean([...document.querySelectorAll(${JSON.stringify(selector)})].pop()?.multiple)`)
    }
    const TRES = "cuentasEntre: { llegada: ['yo', 'ali', 'pepe'], vuelta: ['yo', 'ali', 'pepe'] },"
    const reserva = () => ev(`${R}.getState().reservations.find((r) => r.id === 'res-v129b')`)
    const docsDe = (tipo) => ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.tipo === '${tipo}').map((d) => d.clave + ':' + (d.datos?.respuesta?.va === false ? 'no' : d.codigo ? 'qr' : '-')).sort().join())()`)
    const boton = (re) => ev(`(() => { const e = [...document.querySelectorAll('button')].filter((b) => ${re}.test(b.textContent.trim())).pop(); if (!e) return false; e.click(); return true })()`)
    const dialogo = () => texto('[role=dialog]')
    const ponerEntrada = async (lanza) => {
      await ev(`(async () => {
        const st = ${R}; const r = st.getState().route
        const d = r.days.find((x) => x.stops.length > 0); const s = d.stops.find((x) => !x.isBreak)
        window.__sitio = s.name
        st.setState({ reservations: [{ id: 'res-v129b', kind: 'entrada', refId: s.name, paraQuien: ['yo', 'ali', 'pepe'], name: s.name, time: '09:30', dayNumber: d.dayNumber, dateIso: '${lanza ? '2026-11-09' : '2026-10-19'}', placeNames: [s.name], precio: { amount: 30, currency: 'EUR' } }] })
        const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
        docs.setState({ docs: ['yo', 'ali'].map((c) => ({ tipo: 'entrada', refId: s.name, clave: c, subidoPor: 'yo', para: ['yo', 'ali', 'pepe'], nombre: null, localizador: null, personas: null, codigo: { texto: 'QR-' + c, formato: 'QRCode', dibujo: null, imagen: null }, actualizado: new Date().toISOString() })) })
        return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="entradas"] [data-billete-marmol]'))) { await ev(`(() => { document.querySelector('[data-blk="entradas"] [data-cabecera-clara]')?.click(); return true })()`); await a.esp(1200) }
    }
    const paradas = () => ev(`${R}.getState().route.days.some((d) => d.stops.some((s) => s.name === window.__sitio))`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        // ALI, con «Recomendar», se quita de su entrada.
        await montar(aMano, 3, TRES, 'ali')
        await ponerEntrada(lanza)
        await ver('[data-blk="entradas"] [data-papelera="entrada"]')
        await clic('[data-blk="entradas"] [data-papelera="entrada"]')
        await a.esp(700)
        const pregunta = await dialogo()
        debe(/Seguro que quieres quitar/.test(pregunta) && !/Para todos/.test(pregunta), `Recomendar: solo lo suyo: ${pregunta}`)
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(1200)
        const r1 = await reserva()
        debe(r1?.paraQuien.join() === 'yo,pepe' && r1.precio.amount === 30, `sale de la visita y el precio se reparte: ${r1?.paraQuien.join()} ${r1?.precio?.amount}`)
        debe((await docsDe('entrada')) === 'ali:no,yo:qr' && !(await hay('[data-blk="entradas"] [data-papelera="entrada"]')) && (await paradas()), `su entrada fuera y la parada sigue: ${await docsDe('entrada')}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) quitarme de la entrada: sin [Deshacer] después')

        // Quien administra: «Solo la mía / Para todos».
        await montar(aMano, 3, TRES, 'yo')
        await ponerEntrada(lanza)
        await ver('[data-blk="entradas"] [data-papelera="entrada"]')
        await clic('[data-blk="entradas"] [data-papelera="entrada"]')
        await a.esp(700)
        debe(/Para todos/.test(await dialogo()) && /Solo la mía/.test(await dialogo()), `administrador: las dos: ${await dialogo()}`)
        await clic('[data-boton-hoja="eliminar-solo-lo-mio"]')
        await a.esp(1200)
        const r3 = await reserva()
        debe(r3?.paraQuien.join() === 'ali,pepe' && r3.precio.amount === 30, `«Solo la mía»: ${r3?.paraQuien.join()}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) solo la mía: sin [Deshacer] después')
        await montar(aMano, 3, TRES, 'yo')
        await ponerEntrada(lanza)
        await ver('[data-blk="entradas"] [data-papelera="entrada"]')
        await clic('[data-blk="entradas"] [data-papelera="entrada"]')
        await a.esp(700)
        await clic('[data-boton-hoja="eliminar-para-todos"]')
        await a.esp(1200)
        debe(!(await reserva()) && (await docsDe('entrada')) === '' && (await paradas()), `«Para todos»: sin reserva ni QR, la parada sigue: ${await docsDe('entrada')}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) para todos: sin [Deshacer] después')

        // El hotel, con «Recomendar».
        await montar(aMano, 3, TRES, 'ali')
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route; const d1 = r.days[0].id
          window.__d1 = d1
          st.setState({ route: { ...r, cuentasEntre: { ...r.cuentasEntre, ['aloj-' + d1]: ['yo', 'ali', 'pepe'] } }, accommodationSelections: { [d1]: { name: 'Hotel Prueba', precio: { amount: 300, currency: 'EUR' }, puestoPor: 'yo', reserva: { direccion: 'Calle 1' } } } })
          return true })()`)
        await a.esp(1500)
        const BLOQUE = '[data-blk="aloj"] [data-papelera="alojamiento"]'
        if (!(await hay(BLOQUE))) { await ev(`(() => { document.querySelector('[data-blk="aloj"] [data-cabecera-bloque]')?.click(); return true })()`); await a.esp(1500) }
        await ver(BLOQUE)
        await clic(BLOQUE)
        await a.esp(700)
        debe(/quitar tu alojamiento/.test(await dialogo()) && !/Para todos/.test(await dialogo()), `hotel con Recomendar: solo lo suyo: ${await dialogo()}`)
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(1500)
        debe(/ali:no/.test(await docsDe('alojamiento')) && !(await hay(BLOQUE)) && (await ev(`Object.keys(${R}.getState().accommodationSelections).length`)) === 1, `fuera del hotel, que sigue para los demás: ${await docsDe('alojamiento')}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) el hotel: sin [Deshacer] después')

        // El vuelo, con «Recomendar».
        await montar(aMano, 3, TRES, 'ali')
        await ver('[data-blk="llegada"] [data-mitad="arrival"] [data-papelera]')
        await clic('[data-blk="llegada"] [data-mitad="arrival"] [data-papelera]')
        await a.esp(700)
        debe(/Seguro|Quitar/.test(await dialogo()) && !/Para todos/.test(await dialogo()), `vuelo con Recomendar: solo lo suyo: ${await dialogo()}`)
        await clic('[data-boton-hoja="eliminar-confirmar"]')
        await a.esp(1500)
        debe(/ali:no/.test(await docsDe('vuelo')), `fuera del vuelo: ${await docsDe('vuelo')}`)
        debe(!(await ev("[...document.querySelectorAll('button')].some((x) => x.textContent.trim() === 'Deshacer' && x.offsetParent !== null)")), '(V129x) el vuelo: sin [Deshacer] después')

        // El JUBOOK al final de la página del destino.
        await montar(aMano, 3, TRES)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Ruta/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        await clic('[data-tarjeta-destino]')
        await esperar('[data-pagina-destino]')
        const visto = () => ev(`Object.keys(localStorage).filter((k) => k.startsWith('trazo:libro:visto')).length`)
        const antes = await visto()
        await esperar('[data-bloque-jubook]')
        await ver('[data-bloque-jubook]')
        if (!aMano) await foto('jubook_bloque')
        const bloque = await texto('[data-bloque-jubook]')
        debe(/JUBOOK/.test(bloque) && /PRÓXIMAMENTE/i.test(bloque) && /tu viaje se convierte en un libro/.test(bloque), `el bloque: ${bloque}`)
        await clic('[data-bloque-jubook]')
        debe(await esperar('[data-ventana-del-libro]'), 'abre la ventana del libro')
        await a.esp(900)
        if (!aMano) await foto('jubook_ventana')
        const imagen = await ev(`document.querySelector('[data-imagen-del-libro]')?.getAttribute('src') ?? ''`)
        debe(imagen.includes(NOM.toLowerCase()) && (await visto()) === antes, `el libro de ${NOM}, sin apuntarlo como visto: ${imagen}`)
        await ev(`(() => { document.querySelector('[data-ventana-del-libro] [aria-label=Cerrar]')?.click(); return true })()`)
        await ev(`(() => { document.querySelector('[data-pagina-destino] [aria-label=Cerrar]')?.click(); return true })()`)
        await a.esp(700)
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
