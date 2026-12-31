/**
 * V133c · Un QR para todos (tarjeta billete) y «no cuadra»: el papel dice para cuántas personas es.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV133a.mjs
 * Ninguna petición a Supabase de verdad. Todos los papeles son INVENTADOS.
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }

console.log('1. Lo que dice el papel (sin navegador)')
const { personasDelPapel } = await import('../../src/lib/personasDelPapel.ts')
for (const [t, q] of [['Entrada para 3 personas', 3], ['Personas: 4', 4], ['2 x Adulto 1 x Niño', 3], ['Adultos: 2 Niños: 2', 4], ['3 tickets 12,00 € per person', null], ['Entrada general 10:00', null], ['Biglietti: 2 persone', 2], ['Total 45,00 € Adulto', null], ['1 persona', 1]]) debe(personasDelPapel(t) === q, `«${t}» → ${personasDelPapel(t)} (esperado ${q})`)
const { textosDeLaEntradaEnGrupo } = await import('../../src/lib/entradaEnGrupo.ts')
debe(textosDeLaEntradaEnGrupo({ tipo: 'excursion', modo: 'porPersona', hayGrupo: true, quienes: [{ nombre: 'Eric', esYo: true, tiene: true }, { nombre: 'Ali', tiene: false }], conCodigo: 1, hayDocumento: true }).rotulo !== 'Entradas', 'en una excursión, «Reservas»')

const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const qr = async (t) => Buffer.from(await (await writeBarcode(t, { format: 'QRCode', scale: 6 })).image.arrayBuffer()).toString('base64')
const { jsPDF } = await import('jspdf')
async function unQr(frase, codigo) {
  const pdf = new jsPDF()
  pdf.setFontSize(16)
  pdf.text(['VISITA (reserva inventada para pruebas)', frase], 20, 25)
  pdf.addImage(await qr(codigo), 'PNG', 20, 60, 70, 70)
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
const TRES = await unQr('Entrada para 3 personas', 'UNO-3')
const CUATRO = await unQr('Entrada para 4 personas', 'UNO-4')
fs.writeFileSync('docs/pruebas/un_qr_3_personas_inventado.pdf', Buffer.from(TRES, 'base64'))
fs.writeFileSync('docs/pruebas/un_qr_4_personas_inventado.pdf', Buffer.from(CUATRO, 'base64'))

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
        const gente = [{ ...p('yo', 'eric', true), edad: 35 }, { ...p('bb', 'bebe', false), edad: 1 }, { ...p('leo', 'leo', false), edad: 8 }, { ...p('ali', 'ali', false), edad: 33 }, { ...p('mia', 'mia', false), edad: 30 }]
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
    const hoja = () => ev("(document.querySelector('[data-hoja-no-cuadra]')?.innerText ?? '').replace(/\\s+/g, ' ')")
    const boton = () => ev("(() => { const b = document.querySelector('[data-no-cuadra-listo]'); return b ? b.textContent + (b.disabled ? ' (apagado)' : '') : '' })()")
    const tarjeta = () => ev("(() => { const t = [...document.querySelectorAll('[data-fila-un-qr-tarjeta]')].pop(); return t ? t.getAttribute('data-fila-un-qr') + ' ' + t.innerText.replace(/\\s+/g, ' ') : '' })()")
    const desmarcar = (nombres) => ev(`(async () => { for (const n of ${JSON.stringify(nombres)}) { [...${HOJA}.querySelector('[data-para-quien]').querySelectorAll('button')].find((b) => new RegExp(n, 'i').test(b.textContent))?.click(); await new Promise((x) => setTimeout(x, 400)) } return true })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(` ${NOM} · ${aMano ? '«la hago yo»' : 'nuestra ruta'}`)
        await montar(aMano)
        debe(await abrirEntrada(), 'se abre la hoja de la entrada')
        await subir(TRES, 'tres.pdf', 'application/pdf')
        let h = await hoja()
        debe(/Esta entrada es para 3 personas/.test(h) && /Tienes marcadas 5\. Desmarca/.test(h) && /Quedan 5 · desmarca 2 \(apagado\)/.test(await boton()), `más marcadas: ${h.slice(0, 90)} · ${await boton()}`)
        if (!aMano) await foto('E6')
        await clic('[data-no-cuadra-persona="leo"]'); await a.esp(300); await clic('[data-no-cuadra-persona="bb"]'); await a.esp(400)
        debe((await boton()) === 'Listo · 3 de 3', `dorado: ${await boton()}`)
        await clic('[data-no-cuadra-listo]'); await a.esp(1500)
        let t = await tarjeta()
        debe(/^3 /.test(t) && /3 PLAZAS/i.test(t), `una tarjeta con las caras y 3 plazas: ${t}`)
        debe(await ev(`(() => { const h = ${HOJA}; return /tres\\.pdf/.test(h.innerText) && Boolean(h.querySelector('[data-documento-ojo]')) })()`), '«La reserva» con el nombre del archivo y el ojo')
        if (!aMano) await foto('E7')
        await cerrarTodo()

        for (const seguir of [false, true]) {
          await montar(aMano)
          await abrirEntrada()
          await desmarcar(['leo', 'bebe'])
          await subir(CUATRO, 'cuatro.pdf', 'application/pdf')
          h = await hoja()
          if (!h) console.log('    sin hoja:', await ev(`${HOJA}.querySelector('[data-para-quien]')?.innerText`))
          debe(/es para 4 personas/.test(h) && /Tienes marcadas 3\. Marca/.test(h) && /Quedan 3 · marca 1/.test(await boton()) && /Añadir a alguien al viaje/.test(h) && /Seguir con 3/.test(h), `menos marcadas: ${h.slice(0, 90)}`)
          if (!aMano && !seguir) await foto('E6C')
          if (seguir) {
            await clic('[data-no-cuadra-seguir]'); await a.esp(1200)
            t = await tarjeta()
            debe(!(await hay('[data-hoja-no-cuadra]')) && /^3 /.test(t), `«Seguir con 3»: ${t}`)
          } else {
            await clic('[data-no-cuadra-anadir]'); await a.esp(400)
            await ev(`(() => { const i = document.querySelector('[data-no-cuadra-nombre]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, 'PEPE'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
            await a.esp(400)
            if (!aMano) await foto('E6D')
            await clic('[data-no-cuadra-guardar]'); await a.esp(900)
            debe((await boton()) === 'Listo · 4 de 4', `añadido: ${await boton()}`)
            await clic('[data-no-cuadra-listo]'); await a.esp(1500)
            t = await tarjeta()
            debe(/^4 /.test(t) && (await ev(`(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().gente.some((p) => /pepe/i.test(p.nombre ?? ''))`)), `4 plazas y PEPE en el viaje: ${t}`)
          }
          await cerrarTodo()
        }

        // Un ferry con un QR para 3.
        await montar(aMano)
        await ev(`(async () => { (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('ferry'); return true })()`)
        await a.esp(2500)
        await ev(`(() => { const i = [...document.querySelectorAll('[data-hoja-reserva-extra] [data-papel-archivo], [data-hoja-reserva-extra] [data-tarjeta-archivo]')][0]; if (!i) return false; const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob('${TRES}'), (c) => c.charCodeAt(0))], 'ferry.pdf', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
        await a.esp(9000)
        h = await hoja()
        debe(/Este billete es para 3 personas/.test(h), `ferry: ${h.slice(0, 80) || 'sin hoja'}`)
        if (h) {
          await clic('[data-no-cuadra-persona="leo"]'); await a.esp(300); await clic('[data-no-cuadra-persona="bb"]'); await a.esp(400)
          await clic('[data-no-cuadra-listo]'); await a.esp(1500)
          debe(await ev(`Boolean(document.querySelector('[data-hoja-reserva-extra] [data-billete-de-todos]'))`), 'ferry: un billete para los tres')
        }
        await cerrarTodo()
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`\npruebaV133c: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
