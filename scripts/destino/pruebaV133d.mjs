/**
 * V133d · Una hoja por tipo, se abra desde donde se abra, y cada papel a su sitio.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV133d.mjs
 * Ninguna petición a Supabase de verdad. Todos los papeles son INVENTADOS.
 */
import fs from 'node:fs'
import path from 'node:path'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }

console.log('1. En el código (sin navegador)')
const todos = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? todos(path.join(d, f.name)) : /\.tsx?$/.test(f.name) ? [path.join(d, f.name)] : []))
const fuentes = todos('src').map((f) => ({ f: path.basename(f), t: fs.readFileSync(f, 'utf8') }))
debe(!fuentes.some((x) => x.f === 'HojaEntradasDeCadaUno.tsx' || /data-hoja-entradas-de-cada-uno/.test(x.t)), 'la hoja vieja «Las entradas de cada uno» ya no existe')
const conSubir = fuentes.filter((x) => /<SubirEnHoja /.test(x.t))
debe(conSubir.length >= 6 && conSubir.every((x) => (x.t.match(/<SubirEnHoja [^\n]*bloque=/g) ?? []).length === (x.t.match(/<SubirEnHoja /g) ?? []).length), `todo botón de subir de una hoja dice de qué es (${conSubir.map((x) => x.f).join(', ')})`)


const { jsPDF } = await import('jspdf')
const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const codigo = async (t, format = 'QRCode') => Buffer.from(await (await writeBarcode(t, { format, scale: 5 })).image.arrayBuffer()).toString('base64')
async function papel(lineas, qr) {
  const pdf = new jsPDF()
  pdf.setFontSize(14)
  pdf.text(lineas, 20, 25)
  if (qr) pdf.addImage(await codigo(qr), 'PNG', 20, 90, 60, 60)
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
const PAPELES = {
  entradaRoma: await papel(['MUSEI VATICANI (inventado para pruebas)', 'Biglietto d\'ingresso - Entrada - Admission ticket', 'Museos Vaticanos · 2 entradas'], 'VATI-INVENTADA'),
  entradaLanza: await papel(['Jameos del Agua (inventado para pruebas)', 'Entradas - Admission - Museum', 'Jameos del Agua · 2 entradas'], 'JAME-INVENTADA'),
  tren: await papel(['BIGLIETTO TRENO (inventado para pruebas)', 'Treno 9510 - Carrozza 3 Posto 14C']),
  vuelo: await papel(['TARJETA DE EMBARQUE (inventada para pruebas)', 'Boarding pass · Vuelo VY6105 · Aeropuerto']),
  hotel: await papel(['Reserva de hotel (inventada para pruebas)', 'Check-in 08/11 · Check-out 11/11 · 3 noches', 'Habitacion doble']),
}
fs.mkdirSync('docs/pruebas', { recursive: true })
for (const [k, v] of Object.entries(PAPELES)) fs.writeFileSync(`docs/pruebas/v133d_${k}_inventado.pdf`, Buffer.from(v, 'base64'))

if (process.env.APP_URL) {
  console.log('2. Las pantallas (Chrome)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const viaje = await abrirViaje(lanza)
    const { a, ev, hay } = viaje
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 8; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 400)) } (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().cerrar?.(); (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.setState({ puertaPedida: null }); return true })()`)
    const montar = async (aMano, { medio = 'plane', sinPase = false } = {}) => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
        ;(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: ${sinPase}, leido: true })
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], arrivalMode: 'plane', departureMode: 'plane', transportContext: { ...r.transportContext, transport_option: { ...r.transportContext.transport_option, id: '${medio}' } }, returnTransportOptionId: null, autocaravana: undefined, arrivalOrigin: 'Barcelona', departureOrigin: 'Barcelona', arrivalCompania: null, arrivalCodigo: null, arrivalFlightTime: undefined, departureFlightTime: undefined, departureCodigo: null, origin: 'Barcelona', answers: { ...r.answers, companion: 'friends' } }, screen: 'route', reservations: [], rentalVehicleBooking: null, otrosCoches: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'editar', esYo: admin, personaId: null, edad: 30 })
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [p('yo', 'eric', true), p('ali', 'ali', false)] })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1200)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
    }
    /** Los bloques de la última hoja abierta, en orden. */
    const bloques = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); if (!d) return ''; return [...d.querySelectorAll('[data-seccion], [data-mas-datos-boton], [data-la-reserva], [data-mi-vuelo-quien], [data-extra-dinero], [data-mi-vuelo-dinero]')].map((e) => e.getAttribute('data-seccion') ?? (e.hasAttribute('data-mas-datos-boton') ? 'mas' : e.hasAttribute('data-mi-vuelo-quien') ? 'quien' : '')).map((s) => s.replace(/^papel-.*/, 'la-reserva')).filter(Boolean).join('|') })()`)
    const titulo = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ').slice(0, 160)`)
    const escribir = () => ev(`(async () => { const b = () => [...document.querySelectorAll('button')].filter((x) => /a mano|Escribir los datos/i.test(x.textContent)).pop(); if (!b()) return false; b().click(); await new Promise((x) => setTimeout(x, 1500)); return true })()`)
    const subirEn = async (selector, b64, nombre) => {
      const ok = await ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); if (!i) return false; const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob('${b64}'), (c) => c.charCodeAt(0))], '${nombre}', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(7000)
      return ok
    }
    const docs = () => ev(`(async () => { const d = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs; return d.map((x) => x.tipo + ':' + x.refId).join() })()`)
    const reservas = () => ev(`${R}.getState().reservations.length`)
    const ladoGuardado = () => ev(`((r) => Boolean(r.arrivalFlightTime || r.arrivalCodigo))(${R}.getState().route)`)
    const abrirEntrada = async () => {
      await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
      await a.esp(2500)
      return hay('[data-las-entradas-archivo]')
    }
    try {
      for (const aMano of [false, true]) {
        const MODO = aMano ? '«la hago yo»' : 'nuestra ruta'
        console.log(` ${NOM} · ${MODO}`)
        for (const sinPase of [false, true]) {
          const P = sinPase ? 'sin pase' : 'con pase'
          // El tren, desde «Llegada y vuelta» y suelto: la misma hoja.
          await montar(aMano, { medio: 'train', sinPase })
          await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada', 'arrival'); return true })()`)
          await a.esp(2500)
          if (!(await hay('[data-mi-vuelo-campo-hora]'))) await escribir()
          const deLlegada = await bloques()
          if (!aMano) await foto(`tren_llegada_${sinPase ? 'sin' : 'con'}`)
          const enLlegada = await hay('[data-mi-vuelo-campo-hora]')
          await cerrarTodo()
          await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren'); return true })()`)
          await a.esp(2500)
          if (!(await hay('[data-hoja-reserva-extra]'))) await escribir()
          const suelto = await bloques()
          if (!aMano) await foto(`tren_suelto_${sinPase ? 'sin' : 'con'}`)
          debe(enLlegada && (await hay('[data-hoja-reserva-extra="tren"] [data-mi-vuelo-campo-hora], [data-hoja-reserva-extra="tren"] [data-extra-hora]')) && suelto === deLlegada && suelto.length > 0, `${P}: tren suelto = «Llegada y vuelta» (${deLlegada} / ${suelto})`)
          await cerrarTodo()
          await montar(aMano, { sinPase })
          debe(await abrirEntrada(), `${P}: la entrada abre la hoja de siempre`)
          await cerrarTodo()
        }

        // (§3) Cada opción de «+ Añadir una reserva», DÍAS y la ficha.
        const queHoja = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); if (!d) return 'ninguna'; const q = (s) => d.matches(s) || d.querySelector(s); const x = q('[data-hoja-reserva-extra]'); if (x) return 'suelta:' + (d.matches('[data-hoja-reserva-extra]') ? d : d.querySelector('[data-hoja-reserva-extra]')).getAttribute('data-hoja-reserva-extra'); if (q('[data-mi-vuelo-campo-hora]')) return 'vuelo'; if (q('[data-alojamiento-nombre]')) return 'alojamiento'; if (q('#hoja-reserva-coche')) return 'coche'; if (q('#add-reservation-heading')) return 'entrada'; return d.innerText.replace(/\\s+/g, ' ').slice(0, 90) })()`)
        const CASILLAS = { vuelo: 'vuelo', tren: 'suelta:tren', bus: 'suelta:bus', ferry: 'suelta:ferry', otra: 'suelta:otra', aloj: 'alojamiento', coche: 'coche', entrada: 'entrada', excursion: 'entrada' }
        await montar(aMano)
        const casillas = await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirMenu(); await new Promise((x) => setTimeout(x, 1500)); return [...document.querySelectorAll('[data-casilla-anadir]')].map((e) => e.dataset.casillaAnadir) })()`)
        console.log('  casillas de «+ Añadir»: ' + casillas.join(', '))
        for (const c of casillas) {
          await montar(aMano)
          await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirMenu(); return true })()`)
          await a.esp(1500)
          await clic(`[data-casilla-anadir="${c}"]`)
          await a.esp(2500)
          if (!(await queHoja()).match(/^(suelta|vuelo|alojamiento|coche|entrada)/)) await escribir()
          // Excursión: primero «¿Qué excursión tienes?» y, elegida una, la hoja de siempre.
          if (c === 'excursion') { await ev(`(() => { const b = document.querySelector('h2#hoja-que-excursion')?.nextElementSibling?.querySelector('button'); b?.click(); return true })()`); await a.esp(2500) }
          // Entradas: la hoja sale al elegir el sitio de la lista.
          if ((c === 'entrada' || c === 'excursion') && (await queHoja()) !== 'entrada') { await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /Añádela/.test(x.textContent)); b?.click(); return true })()`); await a.esp(2500) }
          const q = await queHoja()
          debe(q === CASILLAS[c], `«+ Añadir › ${c}» abre ${CASILLAS[c] ?? '?'} · ${q}`)
        }
        await montar(aMano)
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; const d = r.days.find((x) => x.stops.some((s) => /Vaticanos|Jameos/.test(s.name))); st.getState().setActiveDayId(d?.id ?? r.days[0].id); return true })()`)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Días/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(2500)
        const rojo = await clic('[data-boton-entrada="falta"]')
        await a.esp(1500)
        if (rojo) {
          await clic('[data-opcion-hoja="ya-la-tengo"]')
          await a.esp(2500)
          debe((await queHoja()) === 'entrada', `DÍAS › botón de la entrada › «Ya la tengo» abre la hoja de siempre · ${await queHoja()}`)
          await cerrarTodo()
          await clic('[data-boton-entrada="falta"]')
          await a.esp(1500)
          await clic('[data-opcion-hoja="reservar-entrada"]')
          await a.esp(3000)
          const deFicha = await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => /Ya la tienes|Ya la tengo|Añádela|Subir (tu )?entrada|Añadir (tu )?entrada|Rellenar a mano/i.test(x.textContent)).pop(); if (!b) return ''; b.scrollIntoView({ block: 'center' }); b.click(); return b.textContent.trim() })()`)
          await a.esp(2500)
          debe(Boolean(deFicha) && (await queHoja()) === 'entrada', `ficha › Entradas › «${deFicha}» abre la hoja de siempre · ${await queHoja()}`)
        } else console.log('  (DÍAS: no hay botón rojo de entrada en este viaje)')

        /* (§4, V133e) LAS PUERTAS QUE FALTABAN: el lápiz de cada tarjeta guardada («Otras reservas» incluidas), DÍAS (excursión y reserva suelta), HOY y EXPLORAR. */
        const EXC = lanza ? 'la_graciosa' : 'pompeya_sorrento'
        const NOMBRE_EXC = lanza ? 'La Graciosa' : 'Pompeya y Sorrento'
        const HOTEL = lanza ? 'The Colors House' : 'Hotel Quirinale'
        /** El viaje con un poco de todo guardado: tren y «otra» sueltos, hotel, coche y el día 2 de excursión (reservada o no). */
        const guardado = (conExcursion) => ev(`(async () => {
          const st = ${R}; const { construirReservaExtra } = await import('/src/lib/reservasExtra.ts')
          const r = structuredClone(st.getState().route)
          const d = r.days.find((x) => x.dayNumber === 2); d.dayType = 'excursion'; d.title = '${NOMBRE_EXC} (excursión)'; d.curatedTitle = d.title; d.selectedExcursionId = '${EXC}'; d.stops = []
          const base = { compania: '', origen: '', destino: '', nombre: '', lugar: '', dateIso: '', hora: '10:00', llegada: '', localizador: 'ABC123', numero: '', coche: '', asiento: '' }
          const tres = r.days.find((x) => x.dayNumber === 3)
          const tren = construirReservaExtra({ ...base, tipo: 'tren', compania: 'Renfe', origen: 'Atocha', destino: 'Toledo', numero: '123', dayNumber: '3' }, { id: 'tren-v133d', precio: null }, false, tres.dayNumber)
          const otra = construirReservaExtra({ ...base, tipo: 'otra', nombre: 'Cata de vinos', lugar: 'Bodega', hora: '19:00', dayNumber: '3' }, { id: 'otra-v133d', precio: null }, false, tres.dayNumber)
          const exc = { id: 'exc-v133d', kind: 'excursion', refId: '${EXC}', excursionId: '${EXC}', name: '${NOMBRE_EXC}', time: '07:30', dateIso: null, dayNumber: 2, placeNames: [] }
          st.setState({ route: { ...r, arrivalFlightTime: '10:00', arrivalCodigo: 'VY6105', arrivalCompania: 'Vueling' }, reservations: [tren, otra, ...(${conExcursion} ? [exc] : [])], rentalVehicleBooking: { company: 'Hertz', vehicleType: 'compacto', pickupLocation: 'Aeropuerto', pickupTime: '10:00', returnLocation: 'Aeropuerto', returnTime: '18:00', horaRecogida: '10:00', horaDevolucion: '18:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Aeropuerto' }, accommodationSelections: { [r.days[0].id]: { name: '${HOTEL}', precio: null } } })
          return true })()`)
        const lapices = () => ev(`[...document.querySelectorAll('[data-lapiz]')].map((e) => e.getAttribute('data-lapiz')).join()`)
        const abrirBloques = async () => {
          await ev(`(async () => { for (const c of [...document.querySelectorAll('[data-cabecera-bloque]')]) { const caja = c.closest('[data-blk]') ?? c.parentElement; if (!caja.querySelector('[data-lapiz]')) { c.click(); await new Promise((x) => setTimeout(x, 350)) } } return true })()`)
          await a.esp(1200)
        }
        await montar(aMano)
        await guardado(true)
        await a.esp(1200)
        await abrirBloques()
        const hayLapices = (await lapices()).split(',').filter(Boolean)
        console.log('  lápices en RESERVAS: ' + hayLapices.join(', '))
        const ESPERADO = [[/^extra-tren$/, 'suelta:tren', 'Otras reservas › lápiz del tren'], [/^extra-otra$/, 'suelta:otra', 'Otras reservas › lápiz de «otra»'], [/^excursion-arriba$/, 'entrada', 'lápiz de la excursión guardada'], [/^aloj-arriba$/, 'alojamiento', 'lápiz del alojamiento'], [/^coche-1-arriba$/, 'coche', 'lápiz del coche'], [/^mitad-arrival$/, 'vuelo', 'lápiz del vuelo de ida']]
        for (const [re, hoja, nombre] of ESPERADO) {
          const l = hayLapices.find((x) => re.test(x))
          if (!l) { debe(false, `${nombre}: la tarjeta guardada lleva su lápiz`); continue }
          await clic(`[data-lapiz="${l}"]`)
          await a.esp(2500)
          debe((await queHoja()) === hoja, `${nombre} abre la hoja de siempre · ${await queHoja()}`)
          if (hoja === 'suelta:tren') debe((await bloques()).includes('mas'), `el lápiz del tren enseña «Más datos» · ${await bloques()}`)
          await cerrarTodo()
          await abrirBloques()
        }
        // DÍAS: la reserva suelta (su lápiz) y la excursión (su confirmación).
        const irADias = async (dia) => {
          await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Días/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(2000)
          await ev(`(async () => { const st = ${R}; st.getState().setActiveDayId(st.getState().route.days.find((x) => x.dayNumber === ${dia}).id); return true })()`)
          await a.esp(2500)
        }
        for (const [id, hoja] of [['tren-v133d', 'suelta:tren'], ['otra-v133d', 'suelta:otra']]) {
          await montar(aMano)
          await guardado(false)
          await irADias(3)
          const hayL = await clic(`[data-hoy-reserva-extra-id="${id}"] [data-lapiz]`)
          await a.esp(2500)
          debe(hayL && (await queHoja()) === hoja, `DÍAS › reserva suelta (${hoja.split(':')[1]}) › lápiz abre la hoja de siempre · ${await queHoja()}`)
          await cerrarTodo()
        }
        await montar(aMano)
        await guardado(false)
        await irADias(2)
        const conf = await clic('[data-anadir-confirmacion], [data-excursion-cambiar]')
        await a.esp(2500)
        debe(conf && (await queHoja()) === 'entrada', `DÍAS › excursión › «Añade tu confirmación» abre la hoja de siempre · ${conf} ${await queHoja()}`)
        await cerrarTodo()

        // HOY: la excursión organizada (su hoja) y «por tu cuenta» (el billete: se elige el archivo y sale la hoja de siempre del transporte).
        {
          const hoyMontar = () => viaje.montar({ iso: viaje.dia(2), min: 9 * 60, setup: `const d = r.days.find((x) => x.dayNumber === 2); d.dayType = 'excursion'; d.title = '${NOMBRE_EXC} (excursión)'; d.curatedTitle = d.title; d.selectedExcursionId = '${EXC}'; d.stops = []; st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} }, reservations: [] })` })
          await cerrarTodo()
          await hoyMontar()
          const formas = await ev("[...document.querySelectorAll('[data-hoy-forma]')].map((b) => b.getAttribute('data-hoy-forma')).join()")
          console.log('  HOY, formas de ir: ' + formas)
          if (formas.includes('excursion')) { await clic('[data-hoy-forma="excursion"]'); await a.esp(1500) }
          const org = await clic('[data-hoy-anadir-reserva]')
          await a.esp(3000)
          debe(org && (await queHoja()) === 'entrada', `HOY › excursión organizada › añadir la reserva abre la hoja de siempre · ${org} ${await queHoja()}`)
          await cerrarTodo()
          const medio = ['tren', 'barco', 'ferry', 'autobus'].find((m) => formas.includes(m))
          if (medio) {
            await clic(`[data-hoy-forma="${medio}"]`)
            await a.esp(1500)
            const puesto = await subirEn('[data-hoy-billete-archivo]', PAPELES.tren, 'billete.pdf')
            const enHoy = await queHoja()
            const tipo = medio === 'autobus' ? 'bus' : medio === 'barco' ? 'ferry' : medio
            debe(puesto && enHoy === 'suelta:' + tipo, `HOY › «Añadir tu billete» (${tipo}) abre la hoja de siempre con el papel · ${puesto} ${enHoy}`)
            debe(await hay('[data-hoja-reserva-extra] [data-mi-vuelo-campo-hora]'), 'es la misma hoja que «Llegada y vuelta»')
          } else debe(false, `HOY › la excursión por tu cuenta ofrece su transporte · ${formas}`)
          await cerrarTodo()
          await ev(`(async () => { (await import('/src/store/useRouteStore.ts')).useRouteStore.getState().setDevSimulatedTodayIso(null); return true })()`)
        }

        // EXPLORAR: el «+» del Free Tour y la ficha de un sitio con entrada.
        {
          await montar(aMano)
          await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Explorar/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(3000)
          await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Entradas|César Manrique)/.test(x.textContent.trim())); b?.click(); return true })()`)
          await a.esp(2000)
          const mas = await ev(`(() => { const b = [...document.querySelectorAll('button[aria-label^="Añadir "]')].find((x) => /tour/i.test(x.getAttribute('aria-label'))); if (!b) return ''; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('aria-label') })()`)
          await a.esp(2500)
          const q = mas ? await queHoja() : ''
          if (!mas) console.log('  (EXPLORAR: este destino no tiene «+» de Free Tour)')
          else if (aMano) debe(q === 'entrada', `EXPLORAR › «+» del Free Tour abre la hoja de siempre · ${q}`)
          else debe(q !== 'ninguna', `EXPLORAR › «+» del Free Tour, con nuestra ruta, pregunta el día (no hay datos que escribir) · ${q}`)
          await cerrarTodo()
          const sitio = lanza ? 'Jameos del Agua' : 'Museos Vaticanos'
          const abierta = await ev(`(() => { const t = [...document.querySelectorAll('h3, h4, p, span, div')].find((x) => x.children.length === 0 && x.textContent.trim().startsWith('${sitio}')); if (!t) return false; t.scrollIntoView({ block: 'center' }); t.click(); return true })()`)
          await a.esp(2500)
          await ev(`(() => { [...document.querySelectorAll('button')].filter((x) => /^Entradas\\s*\\d*$/.test(x.textContent.trim())).pop()?.click(); return true })()`)
          await a.esp(3500)
          const boton = await ev(`(() => { const b = [...document.querySelectorAll('[data-anadir-entrada-ficha]')].pop(); if (!b) return ''; b.scrollIntoView({ block: 'center' }); b.click(); return b.textContent.trim() })()`)
          await a.esp(1500)
          // Si hay entrada y Free Tour, antes pregunta cuál.
          await clic('[data-opcion-hoja="cual-entrada"]')
          await a.esp(2500)
          debe(abierta && Boolean(boton) && (await queHoja()) === 'entrada', `EXPLORAR › ficha de ${sitio} › Entradas › «${boton}» abre la hoja de siempre · ${abierta} ${await queHoja()}`)
          await cerrarTodo()
        }
        // Cada papel a su sitio (con pase).
        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada', 'arrival'); return true })()`)
        await a.esp(2500)
        if (!(await hay('[data-mi-vuelo-campo-hora]'))) await escribir()
        debe(await subirEn('[data-subir-en-hoja-archivo="documento_vuelo"]', lanza ? PAPELES.entradaLanza : PAPELES.entradaRoma, 'entradas.pdf'), 'el botón de subir de la hoja del vuelo')
        debe(!(await hay('[data-mi-vuelo-campo-hora]')) && !(await ladoGuardado()) && (await hay('[data-las-entradas-archivo], [data-hoja-opciones="de-que-entrada"]')), `una ENTRADA por la puerta del vuelo no se guarda como vuelo y abre la entrada · ahora: ${await titulo()}`)
        if (!aMano) await foto('E8_entrada_por_vuelo')

        await montar(aMano)
        await abrirEntrada()
        await subirEn('[data-subir-en-hoja-archivo="documento_entrada"]', PAPELES.vuelo, 'tarjeta.pdf')
        debe((await docs()) === '' && (await reservas()) === 0 && !(await hay('[data-las-entradas-archivo]')), `un VUELO por la puerta de entradas va a su sitio · ${await titulo()}`)
        if (!aMano) await foto('E8_vuelo_por_entrada')
        await montar(aMano)
        await abrirEntrada()
        await subirEn('[data-las-entradas-archivo]', PAPELES.vuelo, 'tarjeta.pdf')
        debe((await docs()) === '' && !(await hay('[data-las-entradas-archivo]')), `un VUELO por «La reserva» de la entrada tampoco se guarda · ${await titulo()}`)

        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState().pedirPuerta('coche'); return true })()`)
        await a.esp(2500)
        const enPuerta = await subirEn('[data-subir-en-hoja-archivo="documento_coche"]', PAPELES.hotel, 'hotel.pdf')
        debe(enPuerta && !(await ev(`Boolean(${R}.getState().rentalVehicleBooking)`)) && /hotel|alojamiento/i.test(await titulo()), `un HOTEL por la puerta del coche va a alojamiento · ${await titulo()}`)
        if (!aMano) await foto('E8_hotel_por_coche')
        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useSubirReservaStore.ts')).useSubirReservaStore.getState().pedirPuerta('coche'); return true })()`)
        await a.esp(2500)
        const enBloque = await subirEn('[data-la-reserva="coche"] input[type=file]', PAPELES.hotel, 'hotel.pdf')
        debe(enBloque && !(await ev(`Boolean(${R}.getState().rentalVehicleBooking)`)) && /hotel|alojamiento/i.test(await titulo()), `un HOTEL por «La reserva» del coche va a alojamiento · ${await titulo()}`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`\npruebaV133d: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
