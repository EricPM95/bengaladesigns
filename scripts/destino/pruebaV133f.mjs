/**
 * V133f · Al conseguir el pase, lo ya subido se relee solo: sin pantallas, la campana con «1 cosa por revisar», «!» en Reservas y la pregunta S4 al tocarla.
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV133f.mjs
 * Ninguna petición a Supabase de verdad ni lectura de pago: /api/read-ticket es de mentira. Papeles INVENTADOS (`docs/pruebas/v133f_*`).
 */
import fs from 'node:fs'
import { archivosPorLeer, colocarSueltos, siguenPendientes, soloLoVacio, tituloDePorRevisar } from '../../src/lib/releerConElPase.ts'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }
const lee = (f) => fs.readFileSync(f, 'utf8')

console.log('1. Las reglas (sin navegador)')
const gente = [{ id: 'yo', nombre: 'eric' }, { id: 'ali', nombre: 'ali', completo: 'Alicia García' }]
debe(JSON.stringify(soloLoVacio({ a: 'escrito', b: '', c: null }, { a: 'otro', b: 'B', c: 'C', d: null })) === '{"b":"B","c":"C"}', 'solo rellena lo vacío: lo escrito a mano no se pisa')
const r = colocarSueltos([{ clave: 's1', nombre: 'ALICIA GARCIA' }, { clave: 's2', nombre: 'PEPE LOPEZ' }, { clave: 's3', nombre: null }], gente, () => false)
debe(r.colocar.length === 1 && r.colocar[0].personaId === 'ali' && r.preguntar.join() === 's2', 'el de alguien del viaje va a su fila; el de fuera, a preguntar; sin nombre, se queda')
debe(colocarSueltos([{ clave: 's1', nombre: 'ALICIA GARCIA' }], gente, () => true).colocar.length === 0, 'quien ya tiene la suya no recibe otra encima')
const u = 'data:application/pdf;base64,AAAA'
debe(archivosPorLeer([{ tipo: 'tren', refId: 'papel:x', clave: 'c', datos: { archivo: { url: u, nombre: 'a' } } }, { tipo: 'tren', refId: 'papel:x', clave: 'd', datos: { archivo: { url: u, nombre: 'a' } } }]).length === 1, 'cada archivo, una sola vez')
const cosa = [{ id: '1', clase: 'nombre', tipo: 'entrada', refId: 'X', clave: 's2' }]
debe(siguenPendientes(cosa, [{ tipo: 'entrada', refId: 'suelto:X', clave: 's2', nombre: 'PEPE LOPEZ' }], gente).length === 1 && siguenPendientes(cosa, [], gente).length === 0, 'la cosa se va sola cuando se resuelve')
debe(tituloDePorRevisar(1) === 'Hemos leído tus reservas con el pase · 1 cosa por revisar', 'el texto de la campana')
debe(/x-relectura'\] === '1' && \(await diaDePrueba/.test(lee('server/billete/lectura.js')) && /diaDePrueba: async/.test(lee('server/index.js')), 'el servidor deja releer el día de prueba, solo a la relectura')
debe(/AVISO_DE_RELECTURA = [^\n]*franjaArriba: false, suena: false/.test(lee('src/lib/politicaDeAvisos.ts')), 'apuntado en politicaDeAvisos: sin franja y sin sonido')

const QR = await import('zxing-wasm/writer')
QR.prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const qr = async (t) => Buffer.from(await (await QR.writeBarcode(t, { format: 'QRCode', scale: 5 })).image.arrayBuffer()).toString('base64')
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
const PAPEL = await papel([['ERIC', 'R-ERIC'], ['PEPE LOPEZ', 'R-PEPE']])
fs.mkdirSync('docs/pruebas', { recursive: true })
fs.writeFileSync('docs/pruebas/v133f_entrada_de_fuera_inventada.pdf', Buffer.from(PAPEL, 'base64'))

if (process.env.APP_URL) {
  console.log('2. Las pantallas (Chrome)')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of process.env.SOLO ? [false] : [false, true]) {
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
    const sinPase = (v) => ev(`(async () => { (await import('/src/lib/pago.ts')).fijarDiaDePrueba(false); (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: ${v}, leido: true }); return true })()`)
    const campana = () => ev(`document.body.innerText.replace(/\\s+/g, ' ')`)
    const alerta = () => ev(`[...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.textContent.includes('!') ?? false`)
    const docs = () => ev(`(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.map((d) => d.tipo + '|' + d.refId + '|' + d.clave + '|' + (d.nombre ?? ''))`)
    try {
      for (const aMano of [false, true]) {
        const MODO = aMano ? '«la hago yo»' : 'nuestra ruta'
        console.log(` ${NOM} · ${MODO}`)
        await ev(`(() => { for (const k of Object.keys(localStorage)) if (/trazo:(porrevisar|releidos|sinpase)/.test(k)) localStorage.removeItem(k); const real = window.__fetchReal ?? window.fetch; window.__fetchReal = real; window.__lecturas = 0; window.fetch = (u, o) => { if (!String(u).includes('/api/read-ticket')) return real(u, o); window.__lecturas++; return Promise.resolve(new Response(JSON.stringify({ localizador: 'REL123' }), { status: 200, headers: { 'Content-Type': 'application/json' } })) }; return true })()`)
        await sinPase(true)
        await montar(aMano)
        debe(await abrirEntrada(), 'sin pase: se abre la hoja de la entrada')
        await subir(PAPEL, 'entrada.pdf', 'application/pdf')
        await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((x) => /En tu ruta/.test(x.textContent))?.click(); return true })()`)
        await a.esp(1000)
        await clic('[data-hora-de-la-hoja] button'); await a.esp(900)
        await clic('[data-hoja-de-hora-guardar]')
        await a.esp(1000)
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = [...(d?.querySelectorAll('button') ?? [])].filter((x) => /^Guardar/.test(x.textContent.trim())).pop(); b?.click(); return true })()`)
        await a.esp(2000)
        await ev(`(() => { [...document.querySelectorAll('button')].find((x) => /solo para mí/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(2000)
        await clic('[role=dialog] button[data-guardar-igualmente]'); await ev(`(() => { [...document.querySelectorAll('button')].find((x) => /igualmente/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1000)
        await cerrarTodo()
        let d = await docs()
        debe(d.some((x) => /\|suelto:.*PEPE/i.test(x)), `sin pase, el de fuera queda «sin dueño»: ${d.join(' ; ')}`)
        const antes = await ev('window.__lecturas')
        debe(antes === 0 && (await ev("!localStorage.getItem('trazo:porrevisar:v1:' + JSON.parse(window.__base).id)")), 'sin pase no se relee nada')
        // El archivo subido queda guardado: con el pase se lee y rellena lo vacío.
        const conReserva = await ev(`${R}.getState().reservations.some((x) => x.kind === 'entrada')`)
        debe(conReserva && d.some((x) => /\|papel:/.test(x)), 'el archivo queda guardado con la reserva')
        await sinPase(false)
        await a.esp(6000)
        const pantallas = await ev(`document.querySelectorAll('[role=dialog]').length`)
        debe(pantallas === 0, `con el pase no sale ninguna pantalla (${pantallas})`)
        debe(await alerta(), '«!» en Reservas')
        if (conReserva) {
          const loc = await ev(`${R}.getState().reservations.find((x) => x.kind === 'entrada')?.locator ?? ''`)
          debe((await ev('window.__lecturas')) === antes + 1 && loc === 'REL123', `el archivo se lee una vez y rellena el nº de reserva vacío (${loc} · antes ${antes}, ahora ${await ev("window.__lecturas")} · ${await ev("JSON.stringify(Object.entries(localStorage).filter(([k]) => /releidos|sinpase/.test(k)))")})`)
        }
        await clic('[aria-label^="Avisos"]'); await a.esp(1200)
        debe(await hay('[data-aviso-app="por-revisar"] [data-punto-aviso="rojo"]'), 'con punto rojo')
        debe(/Hemos leído tus reservas con el pase · 1 cosa por revisar/.test(await campana()), 'la campana dice «1 cosa por revisar»')
        if (!aMano) await foto('campana')
        await ev(`(() => { const e = document.querySelector('[data-aviso-app="por-revisar"]'); e?.click(); return !!e })()`)
        await a.esp(2500)
        const s4 = await ev(`(document.querySelector('[data-hoja-no-esta-en-el-viaje]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
        debe(/PEPE LOPEZ.*no está en el viaje.*¿Lo añadimos\?/i.test(s4), `al tocarla, la pregunta S4: ${s4.slice(0, 90) || 'no sale'}`)
        if (!aMano) await foto('S4')
        await clic('[data-anadir-si]'); await a.esp(2500)
        d = await docs()
        const dentro = await ev(`(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().gente.some((p) => /pepe/i.test(p.nombre ?? ''))`)
        debe(dentro && !d.some((x) => /\|suelto:/.test(x)), 'al decir que sí, entra en el viaje con su entrada')
        await a.esp(1500)
        debe(!/cosa por revisar/.test(await campana()), 'resuelto, se va de la campana')
        await sinPase(true); await a.esp(800); await sinPase(false); await a.esp(4000)
        if (conReserva) debe((await ev("window.__lecturas")) === antes + 1, `un archivo ya leído no se vuelve a leer (${await ev("window.__lecturas")})`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`\npruebaV133f: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
