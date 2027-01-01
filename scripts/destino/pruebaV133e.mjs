/**
 * V133e · Reservas: «Altura / Piso» del tren, «¿Va en este tren?» en Llegada y vuelta, y varios archivos (se guarda el archivo, un billete con todos, el ojo los pasa de lado).
 *   APP_URL=http://localhost:5199 node scripts/destino/pruebaV133e.mjs
 * Ninguna petición a Supabase de verdad. Todos los papeles son INVENTADOS (`docs/pruebas/v133e_*`).
 */
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (c, t) => { n++; if (!c) mal++; console.log(`  ${c ? 'bien' : 'MAL '} ${t}`) }
const lee = (f) => fs.readFileSync(f, 'utf8')

console.log('1. En el código (sin navegador)')
debe(/"altura": en tren/.test(lee('server/billete/lectura.js')) && /altura: texto\(c\.altura/.test(lee('server/billete/lectura.js')), 'el servidor pide y limpia la «altura» al leer un billete de tren')
debe(['billeteLeer', 'billeteAplicar', 'borradorDeLoLeido'].every((f) => /altura/.test(lee(`src/lib/${f}.ts`))), 'la altura leída del papel llega a la hoja')
debe(/multiple hidden data-billete-archivo/.test(lee('src/components/route/reservas/BilleteDelInvitado.tsx')), 'el billete del invitado admite varios archivos')
debe(/multiple hidden data-billete-archivo/.test(lee('src/components/route/reservas/FlujoDelBillete.tsx')), 'el billete de «Subir reserva» admite varios archivos')
debe(/guardarArchivosDeReserva\(/.test(lee('src/components/route/reservas/useSubirEntradasDirecto.tsx')) && /guardarArchivosDeReserva\(/.test(lee('src/components/route/reservas/useSubirPapelDeReserva.tsx')), 'subir desde la tarjeta guardada guarda el archivo, no solo el código')

const { jsPDF } = await import('jspdf')
const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
const codigo = async (t, format = 'QRCode') => Buffer.from(await (await writeBarcode(t, { format, scale: 5 })).image.arrayBuffer()).toString('base64')
async function papel(paginas) {
  const pdf = new jsPDF()
  pdf.setFontSize(14)
  for (const [i, [lineas, qr]] of paginas.entries()) {
    if (i) pdf.addPage()
    pdf.text(lineas, 20, 25)
    if (qr) pdf.addImage(await codigo(qr), 'PNG', 20, 90, 60, 60)
  }
  return Buffer.from(pdf.output('arraybuffer')).toString('base64')
}
const tren = (quien, asiento) => ['BIGLIETTO TRENO (inventado para pruebas)', 'Roma Termini - Firenze SMN', 'Passeggero: ' + quien, 'Carrozza 3 Posto ' + asiento]
const PAPELES = {
  trenDeDos: await papel([[tren('ERIC', '12A'), 'TREN-ERIC-INV'], [tren('ALI', '12B'), 'TREN-ALI-INV']]),
  parte1: await papel([[tren('ERIC', '14C'), 'TREN-SOLO-INV']]),
  parte2: await papel([[['Condiciones del billete (inventado para pruebas)', 'Pagina segunda']]]),
}
fs.mkdirSync('docs/pruebas', { recursive: true })
for (const [k, v] of Object.entries(PAPELES)) fs.writeFileSync(`docs/pruebas/v133e_${k}_inventado.pdf`, Buffer.from(v, 'base64'))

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
    const montar = async (aMano, { medio = 'plane', sinPase = false, solo = false, llegadaPuesta = false } = {}) => {
      await cerrarTodo()
      await ev(`(async () => {
        const st = ${R}; const r = JSON.parse(window.__base)
        const { supabase } = await import('/src/lib/supabaseClient.ts')
        const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
        if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
        sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
        ;(await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ activo: ${sinPase}, leido: true })
        st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], arrivalMode: 'plane', departureMode: 'plane', transportContext: { ...r.transportContext, transport_option: { ...r.transportContext.transport_option, id: '${medio}' } }, returnTransportOptionId: null, autocaravana: undefined, arrivalOrigin: 'Barcelona', departureOrigin: 'Barcelona', arrivalCompania: null, arrivalCodigo: null, arrivalFlightTime: undefined, departureFlightTime: undefined, departureCodigo: null, origin: 'Barcelona', answers: { ...r.answers, companion: ${solo ? "'solo'" : "'friends'"} }, ${llegadaPuesta ? "arrivalCompania: 'Renfe', arrivalCodigo: 'AV123', arrivalFlightTime: '10:00'," : ''} }, screen: 'route', reservations: [], rentalVehicleBooking: null, otrosCoches: [] })
        ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
        const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'editar', esYo: admin, personaId: null, edad: 30 })
        ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: ${solo ? "[p('yo', 'eric', true)]" : "[p('yo', 'eric', true), p('ali', 'ali', false), p('leo', 'leo', false)]"} })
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
    const escribirEn = (sel, valor) => ev(`(() => { let e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (e && !/INPUT|TEXTAREA/.test(e.tagName)) e = e.querySelector('input, textarea'); if (!e) return false; Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value').set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const guardar = () => ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = [...(d?.querySelectorAll('button') ?? [])].filter((x) => /^Guardar/.test(x.textContent.trim())).pop(); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()`)
    const subirVarios = async (selector, archivos) => {
      const ok = await ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(selector)})].pop(); if (!i) return false; const dt = new DataTransfer(); for (const [b64, nombre] of ${JSON.stringify(archivos)}) dt.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], nombre, { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(9000)
      return ok
    }
    const abrirLlegada = async () => {
      await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada', 'arrival'); return true })()`)
      await a.esp(2500)
      if (!(await hay('[data-mi-vuelo-campo-hora]'))) { await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => /a mano|Escribir los datos/i.test(x.textContent)).pop(); b?.click(); return true })()`); await a.esp(1500) }
    }
    const masDatos = async () => { if (!(await hay('[data-mas-datos-campo="altura"]'))) { await clic('[role=dialog] [data-mas-datos-boton]'); await a.esp(800) } return hay('[data-mas-datos-campo="altura"]') }
    /** Los dos lados de «Llegada y vuelta», con lo obligatorio puesto (horas, de dónde y estación). */
    const rellenar = async () => { for (const lado of ['Ida','Vuelta']) { await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); [...d.querySelectorAll('button')].find((x) => x.textContent.trim() === '${lado}')?.click(); return true })()`); await a.esp(700); for (const c of ['[data-mi-vuelo-campo-hora]','[data-mi-vuelo-otra-hora]']) { await clic(`[role=dialog] ${c} button`); await a.esp(700); await clic(`[role=dialog] ${c} button.bg-text`); await a.esp(700) } await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const i = d.querySelector('[data-mi-vuelo-otro-punto]'); if (i && !i.value) { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i), 'value').set.call(i, 'Barcelona'); i.dispatchEvent(new Event('input', { bubbles: true })) } const b = [...d.querySelectorAll('[data-mi-vuelo-punto-lista] button')]; if (b.length && !b.some((x) => x.getAttribute('aria-pressed') === 'true')) b[0].click(); return true })()`); await a.esp(500) } }
    try {
      for (const aMano of [false, true]) {
        const MODO = aMano ? '«la hago yo»' : 'nuestra ruta'
        console.log(` ${NOM} · ${MODO}`)
        for (const sinPase of [false, true]) {
          const P = sinPase ? 'sin pase' : 'con pase'
          // §1 «Altura / Piso»: en «Llegada y vuelta»…
          await montar(aMano, { medio: 'train', sinPase, llegadaPuesta: true })
          await abrirLlegada()
          debe((await masDatos()) && (await escribirEn('[data-mas-datos-campo="altura"]', 'Planta alta')), `${P}: el tren de «Llegada y vuelta» tiene «Altura / Piso» en «Más datos»`)
          if (!aMano && !sinPase) await foto('altura_en_la_hoja')
          await escribirEn('[data-mi-vuelo-otro-punto]', 'Barcelona')
          await clic('[data-mi-vuelo-otra-hora] button'); await a.esp(900)
          await clic('[data-mi-vuelo-otra-hora] button.bg-text'); await a.esp(900)
          await guardar()
          await a.esp(2500)
          await cerrarTodo()
          debe(await ev(`(async () => { const s = (await import('/src/store/useBilleteStore.ts')).useBilleteStore.getState(); return JSON.stringify(s).includes('Planta alta') })()`), `${P}: la altura queda guardada en el billete de la ida`)
          // … y en el tren suelto (lápiz de la tarjeta).
          await montar(aMano, { medio: 'train', sinPase })
          await ev(`(async () => { const st = ${R}; const { construirReservaExtra } = await import('/src/lib/reservasExtra.ts'); const dia = st.getState().route.days[1]; const r = construirReservaExtra({ tipo: 'tren', compania: 'Renfe', origen: 'Atocha', destino: 'Toledo', nombre: '', lugar: '', dateIso: new Date(new Date(st.getState().route.answers.dateRange.start + 'T12:00:00Z').getTime() + 864e5).toISOString().slice(0, 10), dayNumber: String(dia.dayNumber), hora: '10:00', llegada: '11:00', localizador: '', numero: '123', coche: '', asiento: '' }, { id: 'tren-v133e', precio: null }, true, dia.dayNumber); st.setState({ reservations: [r] }); (await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirFormulario('tren', r.id); return true })()`)
          await a.esp(2500)
          debe((await masDatos()) && (await escribirEn('[data-mas-datos-campo="altura"]', 'Planta baja')), `${P}: el tren suelto tiene «Altura / Piso»`)
          await guardar()
          await a.esp(2500)
          // Si la hora choca con una parada del día sale «Revisa las horas»: la app avisa, no prohíbe.
          console.log('  tras guardar: ' + (await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /igualmente/i.test(x.textContent)); if (b) { b.click(); return 'Revisa las horas → guardar igualmente' } return [...document.querySelectorAll('[role=dialog]')].pop()?.innerText.replace(/\\s+/g, ' ').slice(0, 200) ?? 'sin hoja' })()`)))
          await a.esp(1500)
          debe((await ev(`${R}.getState().reservations[0]?.altura ?? ''`)) === 'Planta baja', `${P}: la altura queda guardada en el tren suelto`)
          await cerrarTodo()
        }

        // §1 «¿Va en este tren?» en la VUELTA de «Llegada y vuelta»: quien no sale en el papel se quita solo de ese tramo.
        await montar(aMano, { medio: 'train' })
        await ev(`(async () => { (await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada', 'departure'); return true })()`)
        await a.esp(2500)
        if (!(await hay('[data-mi-vuelo-campo-hora]'))) { await ev(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => /a mano|Escribir los datos/i.test(x.textContent)).pop(); b?.click(); return true })()`); await a.esp(1500) }
        const subido = await subirVarios('[role=dialog] [data-tarjeta-archivo=""]', [[PAPELES.trenDeDos, 'tren.pdf']])
        const pregunta = await ev(`(document.querySelector('[data-hoja-no-sale]')?.innerText ?? '').replace(/\\s+/g, ' ')`)
        debe(subido && /leo/i.test(pregunta) && /¿Va en este tren\?/i.test(pregunta), `«¿Va en este tren?» en la vuelta, por quien no sale en el billete · ${pregunta || 'no sale'}`)
        if (!aMano) await foto('va_en_este_tren')
        await clic('[data-no-sale-no]')
        await a.esp(1200)
        const listas = () => ev(`((r) => JSON.stringify(r.cuentasEntre ?? {}))(${R}.getState().route)`)
        await rellenar()
        const guardado = await guardar()
        await a.esp(3000)
        const c = JSON.parse(await listas())
        debe(guardado && Array.isArray(c.vuelta) && !c.vuelta.includes('leo') && c.vuelta.includes('ali') && !(Array.isArray(c.llegada) && !c.llegada.includes('leo')), `solo se quita de la vuelta · ${JSON.stringify(c)}`)
        await cerrarTodo()

        // §2 Varios archivos del billete de UNA persona: un billete, y el ojo los abre todos de lado.
        await montar(aMano, { medio: 'train', solo: true })
        await abrirLlegada()
        const varios = await subirVarios('[role=dialog] [data-tarjeta-archivo]', [[PAPELES.parte1, 'billete1.pdf'], [PAPELES.parte2, 'billete2.pdf']])
        // En la hoja, el billete puesto abre el código en grande; allí, el ojo de «todos los archivos».
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const b = d?.querySelector('[data-billete-ver], [data-tarjeta-ver]'); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true })()`)
        await a.esp(2500)
        const conPaginas = await hay('[data-codigo-todos-los-archivos]')
        await clic('[data-codigo-todos-los-archivos] [data-documento-ojo]')
        await a.esp(2500)
        debe(varios && conPaginas, 'dos archivos del billete de una persona se quedan juntos en su billete')
        debe((await ev(`document.querySelectorAll('[data-visor-de-lado] [data-visor-pagina]').length`)) === 2, 'el ojo los abre los dos, de lado')
        if (!aMano) await foto('ojo_de_lado')
        await cerrarTodo()
        await cerrarTodo()

        // §2 Subir desde la tarjeta (HOY/DÍAS) guarda el archivo.
        await montar(aMano, { medio: 'train' })
        await ev(`(async () => { const st = ${R}; const { construirReservaExtra } = await import('/src/lib/reservasExtra.ts'); const dia = st.getState().route.days[1]; const r = construirReservaExtra({ tipo: 'tren', compania: 'Renfe', origen: 'Atocha', destino: 'Toledo', nombre: '', lugar: '', dateIso: new Date(new Date(st.getState().route.answers.dateRange.start + 'T12:00:00Z').getTime() + 864e5).toISOString().slice(0, 10), dayNumber: String(dia.dayNumber), hora: '10:00', llegada: '11:00', localizador: '', numero: '123', coche: '', asiento: '' }, { id: 'tren-v133e', precio: null }, true, dia.dayNumber); st.setState({ reservations: [r] }); return true })()`)
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Días/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(2000)
        await ev(`(async () => { const st = ${R}; st.getState().setActiveDayId(st.getState().route.days[1].id); return true })()`)
        await a.esp(2500)
        await clic('[data-datos-de-tu-reserva] button')
        await a.esp(1000)
        // La lectura del servidor, de mentira (aquí no hay cuenta ni IA): contesta vacío y vale el código leído en el móvil.
        await ev(`(() => { const real = window.__fetchReal ?? window.fetch; window.__fetchReal = real; window.fetch = (u, o) => (String(u).includes('/api/read-ticket') ? Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } })) : real(u, o)); return true })()`)
        const enDias = await subirVarios('[data-papel-directo="tren-v133e"]', [[PAPELES.parte1, 'billete.pdf']])
        const filas = await ev(`(async () => (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.datos && d.datos.archivo).map((d) => d.tipo + ':' + d.refId).join())()`)
        debe(enDias && filas === 'tren:papel:tren-v133e', `subir el billete desde la tarjeta de DÍAS guarda el archivo · ${enDias} ${filas}`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`\npruebaV133e: ${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
