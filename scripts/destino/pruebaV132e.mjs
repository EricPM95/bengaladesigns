/**
 * V132e · El tren con una fila por persona. Con APP_URL (Chrome): la hoja del tren suelto, Roma y Lanzarote, «nuestra ruta» y «la hago yo», con un billete INVENTADO de 3 páginas (2 adultos y 1 bebé; el niño no sale).
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV132e.mjs
 * Ninguna petición a Supabase de verdad (el cliente va sustituido por uno vacío).
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }

const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const qr = async (t) => Buffer.from(await (await writeBarcode(t, { format: 'QRCode', scale: 6 })).image.arrayBuffer()).toString('base64')

const { jsPDF } = await import('jspdf')
const PERSONAS = [['Eric', 'Coche 7  Posto 26A'], ['Ali', 'Coche 7  Posto 26B'], ['Bebe', '0,00 EUR']]
const pdf = new jsPDF()
for (const [i, [nombre, sitio]] of PERSONAS.entries()) {
  if (i) pdf.addPage()
  pdf.setFontSize(16)
  pdf.text(['TRENITALIA (billete inventado para pruebas)', 'Roma Termini - Napoli Centrale', 'PNR: JUTRP1', `Passeggero: ${nombre}`, sitio], 20, 25)
  pdf.addImage(await qr(`JUTRIP-V132E-TREN-${i + 1}`), 'PNG', 20, 90, 70, 70)
}
const PDF = Buffer.from(pdf.output('arraybuffer')).toString('base64')
fs.writeFileSync('docs/pruebas/billete_tren_inventado.pdf', Buffer.from(PDF, 'base64'))

if (!process.env.APP_URL) console.log('  (sin APP_URL: solo se crea el billete inventado)')
else {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (nombre) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${nombre}.jpg`, 85))
    const HOJA = `document.querySelector('[data-hoja-reserva-extra]')`
    const enLaHoja = () => ev(`(() => { const h = ${HOJA}; return { texto: (h?.innerText ?? '').replace(/\\s+/g, ' '), filas: [...(h?.querySelectorAll('[data-tarjeta-fila]') ?? [])].map((f) => ({ id: f.getAttribute('data-tarjeta-fila'), texto: f.innerText.replace(/\\s+/g, ' '), puesta: f.hasAttribute('data-tarjeta-puesta'), subir: Boolean(f.querySelector('[data-tarjeta-anadir]')) })) } })()`)
    for (const aMano of [false, true]) {
      const COMO = aMano ? '«la hago yo»' : 'nuestra ruta'
      console.log(` ${NOM} · ${COMO}`)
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
      await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren'); return true })()`)
      await a.esp(2500)
      let h = await enLaHoja()
      debe(h.filas.length === 4 && h.filas.every((f) => !f.subir) && h.filas.every((f) => (f.id === "bb" ? /En brazos/ : /Sin asiento/).test(f.texto)) && !/Billetes · \d/.test(h.texto), `T1 · sin reserva: 4 filas «Sin asiento», sin [Subir] ni contador (${h.filas.length})`)
      if (!aMano) await foto('T1_sin_reserva')
      await ev(`(async () => { const i = [...document.querySelectorAll('[data-hoja-reserva-extra] [data-papel-archivo]')].pop(); const b = Uint8Array.from(atob('${PDF}'), (c) => c.charCodeAt(0)); const dt = new DataTransfer(); dt.items.add(new File([b], 'billete_trenitalia.pdf', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(9000)
      const pregunta = await ev("(document.querySelector('[data-hoja-no-sale]')?.innerText ?? '').replace(/\\s+/g, ' ')")
      debe(/leo no sale en la reserva/i.test(pregunta) && /¿Va en este tren\?/.test(pregunta), `T6 · se pregunta por quien no sale: ${pregunta}`)
      if (!aMano) await foto('T6_no_sale')
      await clic('[data-no-sale-si]')
      await a.esp(900)
      h = await enLaHoja()
      const fila = (id) => h.filas.find((f) => f.id === id) ?? { texto: '', puesta: false, subir: false }
      debe(fila('yo').puesta && fila('ali').puesta && fila('bb').puesta, 'cada QR a su persona')
      debe(/26A/.test(fila('yo').texto) && /26B/.test(fila('ali').texto) && /Coche 7/.test(fila('yo').texto), `T3 · coche y asiento: ${fila('yo').texto} | ${fila('ali').texto}`)
      debe(/En brazos/.test(fila('bb').texto), `el bebé, «En brazos»: ${fila('bb').texto}`)
      debe(fila('leo').subir && !fila('leo').puesta && /Billetes · 3 de 3|Billetes · 3 de 4/.test(h.texto), `con [Sí], su fila con [Subir]: ${h.texto.match(/Billetes · \d de \d/)?.[0]}`)
      if (!aMano) await foto('T5_subida')
      await clic('[data-hoja-reserva-extra] [data-tarjeta-fila="bb"] [data-tarjeta-flecha]')
      await a.esp(700)
      const dentro = await ev(`[...(${HOJA}.querySelector('[data-tarjeta-fila="bb"]').querySelectorAll('[data-va-en-brazos], [data-mas-datos-campo], [data-piso-de-arriba]'))].map((e) => e.hasAttribute('data-va-en-brazos') ? 'brazos' : e.hasAttribute('data-piso-de-arriba') ? 'piso' : e.getAttribute('data-mas-datos-campo'))`)
      debe(dentro[0] === 'brazos' && dentro[1] === 'coche' && dentro.includes('piso') && !dentro.includes('asiento'), `T4 · el bebé abierto: ${dentro.join(', ')}`)
      if (!aMano) await foto('T4_bebe_abierto')
    }
    await a.cerrar?.()
  }
}
console.log(`\npruebaV132e: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
