/**
 * V132f · Autobús y ferry, varias reservas y «¿De quién es cada uno?». Con APP_URL (Chrome): Roma y Lanzarote, «nuestra ruta» y «la hago yo», con billetes INVENTADOS.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV132f.mjs
 * Ninguna petición a Supabase de verdad.
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }

const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const qr = async (t) => Buffer.from(await (await writeBarcode(t, { format: 'QRCode', scale: 6 })).image.arrayBuffer()).toString('base64')

const { jsPDF } = await import('jspdf')
/** Un PDF inventado: una página por [nombre o null, sitio, código]. */
async function billete(paginas, titulo) {
  const pdf = new jsPDF()
  for (const [i, [nombre, sitio, codigo]] of paginas.entries()) {
    if (i) pdf.addPage()
    pdf.setFontSize(16)
    pdf.text([titulo + ' (billete inventado para pruebas)', nombre ? 'Pasajero: ' + nombre : 'Billete', sitio || ' '], 20, 25)
    pdf.addImage(await qr(codigo), 'PNG', 20, 80, 70, 70)
  }
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
const BUS = await billete([[null, '', 'JUTRIP-V132F-BUS']], 'AUTOBUS')
const UNO = await billete([['Eric', 'Coche 7  Posto 26A', 'F-ERIC'], ['Ali', 'Coche 7  Posto 26B', 'F-ALI']], 'TREN')
const DOS = await billete([['Leo', 'Coche 7  Posto 30A', 'F-LEO'], ['Bebe', '', 'F-BEBE']], 'TREN')
const SIN = await billete([[null, 'Coche 2  Posto 1A', 'F-SIN-1'], [null, 'Coche 2  Posto 1B', 'F-SIN-2']], 'TREN')
fs.writeFileSync('docs/pruebas/billete_autobus_inventado.pdf', Buffer.from(BUS, 'base64'))

if (!process.env.APP_URL) console.log('  (sin APP_URL: solo se crean los billetes inventados)')
else {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (nombre) => CAPTURAS && (await ev(`(() => { document.querySelector('[data-reservas-subidas], [data-billete-de-todos]')?.scrollIntoView({ block: 'start' }); return true })()`), await a.esp(500), await a.captura(`${CAPTURAS}/${NOM}_${nombre}.jpg`, 85))
    const HOJA = `document.querySelector('[data-hoja-reserva-extra]')`
    const estado = () => ev(`(() => { const h = ${HOJA}; return { texto: (h?.innerText ?? '').replace(/\\s+/g, ' '), filas: h?.querySelectorAll('[data-tarjeta-fila]').length ?? 0, puestas: h?.querySelectorAll('[data-tarjeta-fila][data-tarjeta-puesta]').length ?? 0, todos: h?.querySelector('[data-billete-de-todos]')?.innerText.replace(/\\s+/g, ' ') ?? null, papeleraDeTodos: Boolean(h?.querySelector('[data-billete-de-todos] [data-papelera]')), archivos: h?.querySelectorAll('[data-reserva-subida]').length ?? 0 } })()`)
    const subir = async (sel, b64, nombre) => {
      await ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false; const b = Uint8Array.from(atob('${b64}'), (c) => c.charCodeAt(0)); const dt = new DataTransfer(); dt.items.add(new File([b], '${nombre}', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(9000)
    }
    const abrir = async (tipo, aMano) => {
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        for (let i = 0; i < 6; i++) { [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()?.click(); await new Promise((x) => setTimeout(x, 300)) }
        ;(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().cerrar()
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], answers: { ...r.answers, companion: 'family' } }, screen: 'route', reservations: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const p = (id, nombre, edad, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'editar', esYo: admin, personaId: null, edad })
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [p('yo', 'eric', 35, true), p('ali', 'ali', 33, false), p('leo', 'leo', 8, false), p('bb', 'bebe', 1, false)] })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        st.getState().setActiveDayId(null); st.getState().setMode('bookings')
        return true })()`)
      await a.esp(1200)
      await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('${tipo}'); return true })()`)
      await a.esp(2500)
    }
    const quitarArchivo = async (nombre) => {
      await ev(`(() => { const f = [...${HOJA}.querySelectorAll('[data-reserva-subida]')].find((x) => x.innerText.includes('${nombre}')); const p = f?.querySelector('[data-papelera]'); p?.scrollIntoView({ block: 'center' }); (p?.matches('button') ? p : p?.querySelector('button'))?.click(); return true })()`)
      await a.esp(900)
      const pregunta = await ev("[...document.querySelectorAll('[role=dialog]')].pop()?.innerText.replace(/\\s+/g, ' ') ?? ''")
      await ev("(() => { [...document.querySelectorAll('[role=dialog] button')].filter((b) => /^Sí, quitar/.test(b.textContent.trim())).pop()?.click(); return true })()")
      await a.esp(1500)
      return pregunta
    }
    for (const aMano of [false, true]) {
      console.log(` ${NOM} · ${aMano ? '«la hago yo»' : 'nuestra ruta'}`)
      await abrir('bus', aMano)
      let h = await estado()
      debe(h.filas === 0 && h.todos === null, `B1 · autobús sin reserva: sin filas (${h.filas})`)
      await subir('[data-hoja-reserva-extra] [data-papel-archivo]', BUS, 'bus.pdf')
      h = await estado()
      debe(/4 plazas/.test(h.todos ?? '') && !h.papeleraDeTodos && h.filas === 0 && h.archivos === 1, `B3 · un papel para todos: una fila «4 plazas», sin papelera (${h.todos} · filas ${h.filas} · archivos ${h.archivos})`)
      if (!aMano) await foto('B3_una_fila')
      const p1 = await quitarArchivo('bus.pdf')
      h = await estado()
      debe(/¿Quitar bus\.pdf\?/.test(p1) && h.todos === null && h.filas === 0 && h.archivos === 0, `V3 · al quitar la reserva se va su billete: «${p1.slice(0, 110)}»`)

      await abrir('tren', aMano)
      await subir('[data-hoja-reserva-extra] [data-papel-archivo]', UNO, 'billete_eric.pdf')
      await clic('[data-no-sale-si]')
      await a.esp(700)
      await clic('[data-no-sale-si]')
      await a.esp(900)
      h = await estado()
      debe(h.archivos === 1 && h.puestas === 2 && /\+ Subir otra reserva/.test(h.texto) && /Billetes · 2 de 3/.test(h.texto), `V1 · una reserva: 2 de 3 (el bebé en brazos no cuenta) y «+ Subir otra reserva» (${h.puestas}, archivos ${h.archivos}) ${h.texto.match(/Billetes · \d+ de \d+/)?.[0]} ${/Subir otra/.test(h.texto)}`)
      await subir('[data-hoja-reserva-extra] [data-subir-otra-archivo]', DOS, 'billete_ali.pdf')
      await clic('[data-no-sale-si]')
      await a.esp(700)
      await clic('[data-no-sale-si]')
      await a.esp(900)
      h = await estado()
      debe(h.archivos === 2 && h.puestas === 4 && /Billetes · 4 de 4/.test(h.texto), `V2 · la segunda reserva: 4 de 4, dos archivos (${h.puestas}, ${h.archivos})`)
      if (!aMano) await foto('V2_dos_reservas')
      const p2 = await quitarArchivo('billete_ali.pdf')
      h = await estado()
      debe(/Se quitarán los billetes de/.test(p2) && /LEO/i.test(p2) && h.archivos === 1 && h.puestas === 2, `V3 · quitar el segundo quita solo sus billetes: «${p2.slice(0, 130)}» (${h.puestas})`)

      await abrir('tren', aMano)
      await subir('[data-hoja-reserva-extra] [data-papel-archivo]', SIN, 'captura.pdf')
      // (V133a) Ya no se pregunta todo de golpe: sin nombres en un PDF con texto van por orden; el dueño se cambia tocando su QR.
      const n1 = await estado()
      debe(n1.puestas === 2 && /Billetes · 2 de/.test(n1.texto), `N1 · un PDF sin nombres se reparte por orden (${n1.puestas})`)
      if (!aMano) await foto('N1_por_orden')
      await clic('[data-tarjeta-fila][data-tarjeta-puesta] [data-tarjeta-ver]')
      await a.esp(900)
      const q = await ev("(document.querySelector('[data-hoja-de-quien-es-este]')?.innerText ?? '').replace(/\\s+/g, ' ')")
      debe(/¿De quién es este billete\?/.test(q) && /Otra persona/.test(q), `N1 · tocando el QR: «¿De quién es?» ${q.slice(0, 80)}`)
      await ev("(() => { [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()?.click(); return true })()")
      await a.esp(900)

      await abrir('ferry', aMano)
      await clic('[data-hoja-reserva-extra] [data-mas-datos] button')
      await a.esp(600)
      debe(await ev(`Boolean(${HOJA}.querySelector('[data-extra-campo="matricula"]'))`), 'ferry · «Vehículo a bordo» en «Más datos»')
    }
    await a.cerrar?.()
  }
}
console.log(`\npruebaV132f: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
