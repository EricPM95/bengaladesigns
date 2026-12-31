// V113q: UNA hoja y UN lápiz por reserva, con «Más datos». También comprueba lo esencial de la V113p (que se subió sin verla funcionando):
//   cajas grandes SOLO con documento, «Añade tu …», fila cerrada, [Escribir los datos] sin candado, una sola hoja abierta, un solo lápiz.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113q.mjs [codigo|roma|roma-a-mano|lanza|lanza-a-mano]   (sin argumento: todo)
//   Sin capturas. Sin Supabase real. Un solo Chrome cada vez, que se cierra.
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { abrir, R, B, QR_NEGRO } from './_montajeV76_b.mjs'

const QUE = process.argv[2] ?? 'todo'
const fallos = []
let n = 0
const debe = (cond, regla, texto = '') => {
  if (quitada(import.meta.url, regla, texto)) return
  n++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (p) => fs.readFileSync(p, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

function parteCodigo() {
  console.log('1. Código')
  debe(!fs.existsSync('src/components/route/reservas/HojaDatosDelBillete.tsx'), 'sin-hoja-de-datos', 'HojaDatosDelBillete ya no existe como hoja aparte')
  const todo = fs.readdirSync('src', { recursive: true }).filter((q) => /\.(ts|tsx)$/.test(q)).map((q) => sinCom(leer(`src/${q}`))).join('\n')
  debe(!/HojaDatosDelBillete/.test(todo), 'nadie-la-usa', 'ningún archivo la nombra')
  debe(!/data-billete-cambiar-datos/.test(todo), 'sin-lapiz-de-datos', 'fuera el lápiz de «Datos del…»')
  const h = leer('src/components/route/reservas/HojaDelVuelo.tsx')
  debe(/data-mas-datos/.test(h) && /Más datos/.test(h) && /Equipaje/.test(h) && /Embarque/.test(h) && /Localizador/.test(h), 'mas-datos-en-la-hoja', 'la hoja «Tu vuelo» lleva «Más datos»')
  debe(/Añadir escala/.test(h) && /Salida y llegada/.test(h) && /El vuelo/.test(h), 'secciones-y-escala', 'secciones de Design y «+ Añadir escala»')
  const l = leer('src/components/route/reservas/LlegadaYVuelta.tsx')
  debe(/HojaVueloConGuardado/.test(leer('src/components/route/reservas/FlujoDelBillete.tsx')), 'flujo-usa-la-misma-hoja', 'subir el documento rellena la misma hoja')
  const a = leer('src/components/route/reservas/AddReservationSheet.tsx')
  debe(/masDatos/.test(a) && /data-mas-datos/.test(a), 'entrada-mas-datos', 'la hoja de la entrada lleva «Más datos»')
  debe(!/soloDatos: true/.test(sinCom(leer('src/components/route/reservas/EntradasYFreeTour.tsx') + leer('src/components/route/reservas/useVerEntrada.tsx'))), 'entrada-una-hoja', 'la entrada ya no abre otra hoja de datos')
}

async function parteApp(lanza, aMano, pase) {
  const NOM = `${lanza ? 'lanza' : 'roma'}${aMano ? '-a-mano' : ''}-${pase === 'gratis' ? 'sin-pase' : 'con-pase'}`
  console.log(`2. En la app · ${NOM}`)
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const cuantos = (s) => ev(`document.querySelectorAll(${JSON.stringify(s)}).length`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const pedir = async (bloque) => {
    await ev(`(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('${bloque}') ?? true`)
    await a.esp(1600)
  }
  const pulsar = async (sel) => {
    const ok = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    await a.esp(800)
    return ok
  }
  const cerrarHoja = async () => {
    await ev("(() => { [...document.querySelectorAll('[role=dialog] [data-cruz-de-hoja]')].pop()?.click(); return true })()")
    await a.esp(900)
  }
  const dialogosVivos = () => ev("[...document.querySelectorAll('[role=dialog][aria-modal=true]')].filter((d) => !d.hasAttribute('data-hoja-escondida')).length")
  const aMano_ = async () => {
    if (aMano) await ev(`${R}.setState((q) => ({ route: { ...q.route, days: q.route.days.map((z) => ({ ...z, dayType: 'manual' })) } }))`)
  }
  const version = () => ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
  const billete = (kind) => ev(`(async () => { const d = ${B}.getState().datos; return d ? d[${JSON.stringify(kind)}] ?? null : null })()`)
  try {
    // ── A. Vuelo sin documento: «Sube tu tarjeta de embarque» → [Escribir los datos] → la hoja «Tu vuelo» con «Más datos» abierto
    await montar({ modo: 'bookings' })
    await aMano_()
    await version()
    await pedir('llegada')
    await cerrarHoja()
    const V = '[data-billete-marmol="vuelo-arrival"]'
    debe(await hay(V), `${NOM}·vuelo-billete`, 'sale el billete de la ida')
    await pulsar(`${V} [data-fila-despliega]`)
    debe((await cuantos(`${V} [data-caja-grande]`)) === 3, `${NOM}·tres-cajas-sin-documento`, 'V116b: las tres cajas también sin documento')
    debe(!(await hay(`${V} [data-billete-cambiar-datos]`)), `${NOM}·sin-lapiz-de-datos`, 'el lápiz de «Datos del vuelo» ya no existe')
    debe((await cuantos(`${V} [data-cambiar-mitad]`)) === 1, `${NOM}·un-solo-lapiz`, `lápices de cambiar en el billete: ${await cuantos(`${V} [data-cambiar-mitad]`)}`)
    debe(!(await hay(`${V} [data-precio-vuelo]`)) && !/Sube tu/.test(await texto(V)), `${NOM}·sin-bloque-precio-ni-sube`, 'sin bloque suelto «Precio» ni «Sube tu…»')
    const anade = await texto(`${V} [data-billete-anadir]`)
    debe(/Sube tu tarjeta de embarque/.test(anade), `${NOM}·anade-tu-tarjeta`, anade)
    await pulsar(`${V} [data-billete-anadir]`)
    const peq = await ev(`(() => { const h = document.querySelector('[data-hoja-anadir-documento]'); if (!h) return null; const s = h.querySelector('[data-anadir-doc-subir]'); const e = h.querySelector('[data-anadir-doc-escribir]'); return { subirCandado: s?.getAttribute('data-con-candado') === '1', escribirCandado: Boolean(e?.querySelector('[data-candado], svg[data-candado]')) || /candado/i.test(e?.innerHTML ?? '') } })()`)
    debe(Boolean(peq), `${NOM}·hoja-pequena`, JSON.stringify(peq))
    if (peq) {
      debe(peq.subirCandado === (pase === 'gratis'), `${NOM}·subir-candado-${pase === 'gratis' ? 'si' : 'no'}`, JSON.stringify(peq))
      debe(!peq.escribirCandado, `${NOM}·escribir-sin-candado`, '[Escribir los datos] es gratis')
    }
    await pulsar('[data-anadir-doc-escribir]')
    await a.esp(700)
    debe((await dialogosVivos()) === 1, `${NOM}·una-sola-hoja`, `hojas vivas: ${await dialogosVivos()}`)
    const t1 = await ev("(() => { const h = document.querySelector('#hoja-mi-vuelo'); return h ? h.innerText.trim() : null })()")
    debe(t1 === 'Tu vuelo', `${NOM}·hoja-es-tu-vuelo`, String(t1))
    debe(!(await hay('[data-datos-billete-campos]')) && !(await hay('[data-hoja-titulo="datos-billete"]')), `${NOM}·no-hay-hoja-de-datos`, 'no sale la hoja «Datos del vuelo»')
    debe((await hay('[data-mas-datos="abierto"]')) && (await hay('[data-mas-datos-campo="terminal"]')) && (await hay('[data-mas-datos-campo="embarque"]')) && (await hay('[data-mas-datos-campo="equipaje"]')), `${NOM}·mas-datos-abierto`, 'abierto, con terminal, asiento, embarque, localizador y equipaje')
    const cuerpo = await ev("(() => { const t = (document.querySelector('[role=dialog][aria-modal=true]')?.innerText ?? '').toUpperCase(); return { vuelo: /EL VUELO/.test(t), salida: /SALIDA Y LLEGADA/.test(t), mas: /MÁS DATOS/.test(t), precio: /PRECIO/.test(t), directo: /VUELO DIRECTO/.test(t), escala: /\\+ AÑADIR ESCALA/.test(t), pase: /PASE/.test(t) && /ADAPTAMOS/.test(t) } })()")
    debe(cuerpo.vuelo && cuerpo.salida && cuerpo.mas && cuerpo.precio, `${NOM}·secciones`, JSON.stringify(cuerpo))
    debe(cuerpo.directo && cuerpo.escala, `${NOM}·vuelo-directo-fila-fina`, JSON.stringify(cuerpo))
    debe(!cuerpo.pase, `${NOM}·sin-aviso-del-pase-dentro`, 'el aviso del pase va fuera de la hoja')
    // Escribir un dato de «Más datos» y guardar el vuelo (hora y datos básicos de la ida ya vienen puestos en el montaje)
    await ev(`(() => { const e = document.querySelector('input[data-mas-datos-campo="terminal"]'); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, 'T1'); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    await a.esp(300)
    await ev(`(() => { const e = document.querySelector('input[data-mas-datos-campo="localizador"]'); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, 'K7Q2XM'); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    await a.esp(300)
    const puedeGuardar = await ev("!document.querySelector('[data-mi-vuelo-guardar]')?.disabled")
    debe(puedeGuardar, `${NOM}·guardar-activo`, 'con la ida puesta, [Guardar el vuelo] se puede pulsar')
    await pulsar('[data-mi-vuelo-guardar]')
    await a.esp(900)
    const b = await billete('arrival')
    debe(b && b.terminal === 'T1' && (b.localizador ?? '').toUpperCase() === 'K7Q2XM', `${NOM}·guarda-mas-datos`, JSON.stringify(b && { terminal: b.terminal, loc: b.localizador }))
    debe((await dialogosVivos()) === 0, `${NOM}·hoja-cerrada-al-guardar`, `hojas vivas: ${await dialogosVivos()}`)
    // Lo escrito sale en la lista fina «Datos del vuelo»; sin documento, sin cajas grandes
    if (!(await hay(`${V} [data-lista-fina]`))) await pulsar(`${V} [data-fila-despliega]`)
    const lista = await texto(`${V} [data-lista-fina]`)
    debe(!/Terminal/i.test(lista) && /K7Q2XM/i.test(lista), `${NOM}·lista-fina-con-lo-escrito`, lista)
    debe(/T1/.test(await texto(`${V} [data-caja-grande="terminal"]`)), `${NOM}·terminal-en-su-caja`, 'V116b: la terminal va en su caja, no en la lista')
    // El lápiz de arriba: la misma hoja, arriba del todo
    await pulsar(`${V} [data-cambiar-mitad]`)
    debe((await dialogosVivos()) === 1 && (await ev("document.querySelector('#hoja-mi-vuelo')?.innerText.trim()")) === 'Tu vuelo', `${NOM}·lapiz-abre-tu-vuelo`, 'el único lápiz abre «Tu vuelo»')
    // «+ Añadir escala» saca el bloque de escala con «Con escala»
    await pulsar('[data-vuelo-con="escala"]')
    debe((await hay('[data-vuelo-tipo="escala"]')) && (await hay('[data-escalas]')), `${NOM}·anadir-escala`, 'al tocarlo sale el bloque de escala con «Con escala»')
    await pulsar('[data-vuelo-con="directo"]')
    debe(await hay('[data-vuelo-tipo="directo"]'), `${NOM}·vuelve-a-directo`, 'al volver a «Directo» vuelve la fila fina')
    await cerrarHoja()

    // ── B. Vuelo CON documento: cajas grandes, fila cerrada con el documento, y «Revisa los datos» con la misma hoja
    await montar({ modo: 'bookings', billetes: [{ clave: 'arrival', qr: QR_NEGRO, terminal: '1', asiento: '14C' }] })
    await aMano_()
    await version()
    await pedir('llegada')
    await cerrarHoja()
    await pulsar(`${V} [data-fila-despliega]`)
    debe(await hay(`${V} [data-caja-grande]`), `${NOM}·cajas-grandes-con-documento`, 'con el documento sí salen las cajas grandes')
    debe(!(await hay(`${V} [data-billete-cambiar-datos]`)) && !(await hay(`${V} [data-billete-ampliar]`)), `${NOM}·sin-ampliar-ni-lapiz`, 'sin «Ampliar» ni lápiz de datos')
    await pulsar(`${V} [data-fila-despliega]`)
    debe(await hay(`${V} [data-fila-con-documento]`), `${NOM}·fila-cerrada-con-documento`, await texto(`${V} [data-fila-despliega]`))

    // ── C. Entrada sin documento: «Sube tus entradas» → [Escribir los datos] → la hoja de la entrada con «Más datos» abierto
    const nombreSitio = lanza ? 'Timanfaya' : 'Coliseo'
    const REF = lanza ? 'Montañas del Fuego (Timanfaya)' : 'Coliseo, Foro y Palatino'
    await montar({ modo: 'bookings' })
    await aMano_()
    await version()
    await ev(`(async () => {
      const st = ${R}; const r = st.getState().route
      const re = new RegExp(${JSON.stringify(nombreSitio)}, 'i')
      const d = r.days.find((q) => !q.isReturnLeg && q.stops?.some((p) => re.test(p.name) && !/noche/i.test(p.name)))
      const bk = await import('/src/lib/bookings.ts')
      st.getState().addReservation({ id: 'res-v113q', kind: 'entrada', refId: ${JSON.stringify(REF)}, name: ${JSON.stringify(REF)}, placeNames: [${JSON.stringify(REF)}], dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:00', precio: { amount: 25, currency: 'EUR' }, paraQuien: null }, null, null)
      return true })()`)
    await a.esp(2500)
    await ev(`${R}.getState().setMode('explore')`)
    await a.esp(400)
    await ev(`${R}.getState().setMode('bookings')`)
    await a.esp(1800)
    await pedir('entradas')
    const EB = '[data-billete-marmol="entrada"]'
    debe(await hay(EB), `${NOM}·entrada-billete`, 'sale el billete de la entrada')
    await pulsar(`${EB} [data-fila-despliega]`)
    debe(!(await hay(`${EB} [data-caja-grande]`)), `${NOM}·entrada-sin-cajas-grandes`, 'sin documento, sin cajas grandes')
    const te = await texto(`${EB} [data-anadir-doc]`)
    debe(/Sube tus entradas/.test(te) && !/Sube tu entrada/.test(await texto(EB)), `${NOM}·anade-tu-entrada`, te)
    await pulsar(`${EB} [data-anadir-doc]`)
    const pe = await ev(`(() => { const s = document.querySelector('[data-anadir-doc-subir]'); return s ? s.getAttribute('data-con-candado') === '1' : null })()`)
    debe(pe === (pase === 'gratis'), `${NOM}·entrada-subir-candado-${pase === 'gratis' ? 'si' : 'no'}`, String(pe))
    await pulsar('[data-anadir-doc-escribir]')
    await a.esp(900)
    debe((await dialogosVivos()) === 1, `${NOM}·entrada-una-sola-hoja`, `hojas vivas: ${await dialogosVivos()}`)
    debe((await hay('[data-mas-datos="abierto"]')) && (await hay('[data-entrada-dato="localizador"]')), `${NOM}·entrada-mas-datos-abierto`, 'la hoja de la entrada lleva «Más datos» abierto con el localizador')
    debe(!(await hay('[data-hoja-titulo="datos-entrada"]')) && !/Datos de la entrada/.test(await ev("document.querySelector('[role=dialog][aria-modal=true] h2')?.innerText ?? ''")), `${NOM}·entrada-no-hay-otra-hoja`, 'no sale una hoja «Datos de la entrada» aparte')
    await cerrarHoja()

    // ── D. Reserva suelta (tren): fila cerrada «Datos de tu reserva», «Sube tu billete» con QR, sin cajas grandes sin documento
    await montar({ modo: 'bookings' })
    await aMano_()
    await version()
    await ev(`(async () => {
      const st = ${R}; const r = st.getState().route
      const d = r.days.find((q) => !q.isReturnLeg && q.dayNumber > 1)
      const bk = await import('/src/lib/bookings.ts')
      st.setState({ reservations: [{ id: 'rt-q', kind: 'tren', refId: 'rt-q', name: 'tren rt-q', placeNames: [], dateIso: bk.dateOfDay(r, d), dayNumber: null, time: '09:30', returnTime: '11:00', origen: 'Estación A', destinoDeViaje: 'Estación B', noMueve: true }] })
      return true })()`)
    await a.esp(1200)
    await pedir('extra-tren')
    const T = '[data-extra-tarjeta="tren"]'
    debe(await hay(T), `${NOM}·tren-tarjeta`, 'sale la reserva suelta')
    debe(/Datos de tu reserva/.test(await texto(`${T} [data-fila-despliega]`)), `${NOM}·tren-fila`, await texto(`${T} [data-fila-despliega]`))
    await pulsar(`${T} [data-fila-despliega]`)
    debe((await cuantos(`${T} [data-caja-grande]`)) === 3, `${NOM}·tren-tres-cajas`, 'V116b: coche, tren y asiento siempre')
    debe(/Sube tu billete/.test(await texto(T)) && !/Sube tu/.test(await texto(T)), `${NOM}·tren-anade-tu-billete`, await texto(`${T} [data-anadir-doc]`))
    debe((await cuantos(`${T} [data-anadir-doc-qr]`)) >= 1, `${NOM}·tren-qr-en-el-boton`, 'el botón lleva su QR')
  } finally {
    await a.cerrar()
  }
}

async function main() {
  if (['todo', 'codigo'].includes(QUE)) parteCodigo()
  const lista = [
    ['roma', false, 'gratis'], ['roma-a-mano', true, 'pago'], ['lanza', false, 'pago'], ['lanza-a-mano', true, 'gratis'],
  ]
  for (const [nombre, aMano, pase] of lista) {
    if (QUE !== 'todo' && QUE !== nombre && QUE !== 'codigo') continue
    if (QUE === 'codigo') continue
    await parteApp(nombre.startsWith('lanza'), aMano, pase)
  }
  console.log(`\n${n} comprobaciones, ${fallos.length} fallos`)
  if (fallos.length) console.log(JSON.stringify(fallos, null, 1))
  process.exit(fallos.length ? 1 : 0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
