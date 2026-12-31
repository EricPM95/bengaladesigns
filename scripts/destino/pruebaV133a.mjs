/**
 * V133a · Cada QR a su persona, gratis: por el nombre del papel; sin nombres, por orden; en una foto, «¿De quién es?». Con APP_URL (Chrome): Roma y Lanzarote, las dos rutas.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV133a.mjs
 * Ninguna petición a Supabase de verdad. Todos los papeles son INVENTADOS.
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }

console.log('1. La regla (sin navegador)')
const { repartirPorElPapel } = await import('../../src/lib/duenosDeCodigos.ts')
const G = [{ id: 'yo', nombre: 'eric', edad: 35 }, { id: 'bb', nombre: 'bebe', edad: 1 }, { id: 'leo', nombre: 'leo', edad: 8 }, { id: 'ali', nombre: 'ali', edad: 33, completo: 'Alicia García' }]
let r = repartirPorElPapel(['Entrada Nombre: ALICIA GARCIA', 'Entrada Nombre: ERIC', 'Entrada Nombre: PEPE LOPEZ'], G)
debe(r.puestos.ali === 0 && r.puestos.yo === 1 && r.sueltos.length === 1 && r.sueltos[0].nombre === 'PEPE LOPEZ', `por el nombre (también el completo); el de fuera, sin dueño: ${JSON.stringify(r)}`)
r = repartirPorElPapel(['Entrada 1', 'Entrada 2', 'Entrada 3'], G, { primero: 'bb' })
debe(r.puestos.yo === 0 && r.puestos.ali === 1 && r.puestos.leo === 2 && !('bb' in r.puestos), `sin nombres: adultos, niños y el bebé el último: ${JSON.stringify(r.puestos)}`)
r = repartirPorElPapel(['', '', ''], G)
debe(Object.keys(r.puestos).length === 0 && r.sueltos.length === 3, 'una foto (sin texto): todos sin dueño')

const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const qr = async (t) => Buffer.from(await (await writeBarcode(t, { format: 'QRCode', scale: 6 })).image.arrayBuffer()).toString('base64')
const { jsPDF } = await import('jspdf')
/** Un PDF inventado: una página por [nombre o null, código]. */
async function papel(paginas) {
  const pdf = new jsPDF()
  for (const [i, [nombre, codigo]] of paginas.entries()) {
    if (i) pdf.addPage()
    pdf.setFontSize(16)
    pdf.text(['MUSEOS VATICANOS (entrada inventada para pruebas)', nombre ? 'Nombre: ' + nombre : 'Entrada general'], 20, 25)
    pdf.addImage(await qr(codigo), 'PNG', 20, 80, 70, 70)
  }
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
/** Tres códigos en UNA página, cada nombre encima del suyo. */
async function unaPagina(filas) {
  const pdf = new jsPDF()
  pdf.setFontSize(14)
  for (const [i, [nombre, codigo]] of filas.entries()) {
    pdf.text('Nombre: ' + nombre, 20, 20 + i * 90)
    pdf.addImage(await qr(codigo), 'PNG', 20, 25 + i * 90, 55, 55)
  }
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
const NOMBRES = await papel([['ALICIA GARCIA', 'F-ALI'], ['ERIC', 'F-ERIC'], ['PEPE LOPEZ', 'F-PEPE']])
const JUNTOS = await unaPagina([['LEO', 'J-LEO'], ['ALICIA GARCIA', 'J-ALI'], ['ERIC', 'J-ERIC']])
const SIN = await papel([[null, 'S-1'], [null, 'S-2'], [null, 'S-3']])
const FOTOS = await Promise.all(['I-1', 'I-2', 'I-3'].map(qr))
fs.writeFileSync('docs/pruebas/entradas_con_nombres_inventadas.pdf', Buffer.from(NOMBRES, 'base64'))

if (process.env.APP_URL) {
  console.log('2. Las pantallas (Chrome)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const montar = async (aMano, solo = false, extra = '') => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], arrivalMode: 'plane', departureMode: 'plane', arrivalOrigin: 'Barcelona', departureOrigin: 'Barcelona', arrivalCompania: null, arrivalCodigo: null, arrivalFlightTime: undefined, departureFlightTime: undefined, departureCodigo: null, origin: 'Barcelona', answers: { ...r.answers, companion: 'friends' } }, screen: 'route', reservations: [], rentalVehicleBooking: null, otrosCoches: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'recomendar', esYo: admin, personaId: null })
        const gente = [{ ...p('yo', 'eric', true), edad: 35 }, { ...p('bb', 'bebe', false), edad: 1 }, { ...p('leo', 'leo', false), edad: 8 }, { ...p('ali', 'ali', false), edad: 33, completo: 'Alicia García' }]
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: ${solo ? 'gente.slice(0, 1)' : 'gente'} })
        ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
        const bil = (await import('/src/store/useBilleteStore.ts')).useBilleteStore
        bil.getState().cargar(r.id); bil.getState().quitar(r.id, 'arrival'); bil.getState().quitar(r.id, 'departure'); for (const k of Object.keys(bil.getState().datos.entradas ?? {})) bil.getState().quitarEntrada(r.id, k)
        ${extra}
        st.getState().setActiveDayId(null); st.getState().setMode('explore')
        return true })()`)
      await a.esp(1200)
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
    }
    const HOJA = 'document.querySelector(\'[data-las-entradas-archivo]\')?.closest(\'[role=dialog]\')'
    const abrirEntrada = async () => {
      await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
      await a.esp(2500)
      return hay('[data-las-entradas-archivo]')
    }
    const subir = async (b64, nombre, tipo) => {
      await ev(`(() => { const i = document.querySelector('[data-las-entradas-archivo]'); const dt = new DataTransfer(); for (const x of ${JSON.stringify(Array.isArray(b64) ? b64 : [b64])}) dt.items.add(new File([Uint8Array.from(atob(x), (c) => c.charCodeAt(0))], '${nombre}', { type: '${tipo}' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(8000)
      await clic('[data-no-sale-si]'); await a.esp(600); await clic('[data-no-sale-si]'); await a.esp(600)
    }
    const estado = () => ev(`(() => { const h = ${HOJA}; return { filas: [...h.querySelectorAll('[data-entrada-fila]')].map((f) => f.getAttribute('data-entrada-fila') + (f.hasAttribute('data-entrada-codigo-leido') ? '+' : '')).join(), sueltos: h.querySelectorAll('[data-sin-dueno]').length, texto: h.innerText.replace(/\\s+/g, ' ') } })()`)
    const hojaDeQuien = () => ev("(document.querySelector('[data-hoja-de-quien-es-este], [data-hoja-no-esta-en-el-viaje]')?.innerText ?? '').replace(/\\s+/g, ' ')")
    try {
      for (const aMano of [false, true]) {
        console.log(` ${NOM} · ${aMano ? '«la hago yo»' : 'nuestra ruta'}`)
        await montar(aMano)
        debe(await abrirEntrada(), 'se abre la hoja de la entrada')
        await subir(NOMBRES, 'vaticanos.pdf', 'application/pdf')
        let e = await estado()
        debe(/yo\+/.test(e.filas) && /ali\+/.test(e.filas) && !/leo\+/.test(e.filas) && !/bb\+/.test(e.filas) && e.sueltos === 1 && /1 entrada sin dueño/.test(e.texto) && /¿De quién es\?/.test(e.texto), `cada QR a su persona y el de fuera sin dueño: ${e.filas} · sueltos ${e.sueltos}`)
        if (!aMano) await foto('S1_sin_dueno')
        await clic('[data-de-quien-es]'); await a.esp(900)
        debe(/no está en el viaje|¿De quién es esta entrada\?/.test(await hojaDeQuien()), 'se abre «¿De quién es?»')
        await clic('[data-anadir-no]'); await a.esp(600)
        let h = await hojaDeQuien()
        debe(/Ya tiene entrada/.test(h) && /Otra persona/.test(h), `la gente, quien ya tiene en gris y «Otra persona»: ${h.slice(0, 90)}`)
        if (!aMano) await foto('S2_de_quien')
        await clic('[data-de-quien-persona="leo"]'); await a.esp(300)
        await clic('[data-de-quien-este-guardar]'); await a.esp(900)
        e = await estado()
        debe(/leo\+/.test(e.filas) && e.sueltos === 0, `el suelto pasa a Leo: ${e.filas}`)
        // Intercambiar: la mía a Ali.
        const antes = await ev(`[...${HOJA}.querySelectorAll('[data-entrada-fila]')].map((f) => f.getAttribute('data-entrada-fila') + ':' + (f.querySelector('[data-las-entradas-ver] img')?.src.slice(-60) ?? '')).join('|')`)
        await clic('[data-entrada-fila="yo"] [data-las-entradas-ver]'); await a.esp(900)
        await clic('[data-de-quien-persona="ali"]'); await a.esp(300)
        await clic('[data-de-quien-este-guardar]'); await a.esp(900)
        const despues = await ev(`[...${HOJA}.querySelectorAll('[data-entrada-fila]')].map((f) => f.getAttribute('data-entrada-fila') + ':' + (f.querySelector('[data-las-entradas-ver] img')?.src.slice(-60) ?? '')).join('|')`)
        const mapa = (t) => Object.fromEntries(t.split('|').map((x) => x.split(':')))
        debe(mapa(antes).yo === mapa(despues).ali && mapa(antes).ali === mapa(despues).yo && mapa(antes).yo !== mapa(antes).ali, 'al pasarlo a quien ya tiene, se intercambian')
        await cerrarTodo()

        await montar(aMano)
        await abrirEntrada()
        await subir(JUNTOS, 'juntos.pdf', 'application/pdf')
        e = await estado()
        debe(/yo\+/.test(e.filas) && /ali\+/.test(e.filas) && /leo\+/.test(e.filas) && !/bb\+/.test(e.filas), `tres en una página, cada uno con su nombre: ${e.filas}`)
        await cerrarTodo()

        await montar(aMano)
        await abrirEntrada()
        await subir(SIN, 'sin.pdf', 'application/pdf')
        e = await estado()
        debe(/yo\+/.test(e.filas) && /ali\+/.test(e.filas) && /leo\+/.test(e.filas) && !/bb\+/.test(e.filas), `sin nombres: adultos y niño antes que el bebé: ${e.filas}`)
        await cerrarTodo()

        await montar(aMano)
        await abrirEntrada()
        await subir(FOTOS, 'captura.png', 'image/png')
        e = await estado()
        debe(!/\+/.test(e.filas) && e.sueltos === 3, `una foto: los 3 a «¿De quién es?»: ${e.filas} · sueltos ${e.sueltos}`)
        await clic('[data-de-quien-es]'); await a.esp(900)
        await clic('[data-de-quien-otra]'); await a.esp(400)
        await ev(`(() => { const i = document.querySelector('[data-de-quien-nombre]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'PEPE LOPEZ'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(400)
        h = await hojaDeQuien()
        debe(/Guardar · entra en el viaje/.test(await ev("document.querySelector('[data-de-quien-este-guardar]')?.innerText ?? ''")) && /Adulto\s*Niño\s*Bebé/.test(h), 'S3 · nombre, Adulto/Niño/Bebé y «Guardar · entra en el viaje»')
        if (!aMano) await foto('S3_otra_persona')
        await clic('[data-de-quien-este-guardar]'); await a.esp(1500)
        const dentro = await ev(`(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().gente.some((p) => /pepe/i.test(p.nombre ?? ''))`)
        e = await estado()
        debe(dentro && e.sueltos === 2 && /pepe/i.test(e.texto), `«Otra persona» entra en el viaje con su entrada: sueltos ${e.sueltos}`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`\npruebaV133a: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
