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
    const { a, ev, hay } = await abrirViaje(lanza)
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
