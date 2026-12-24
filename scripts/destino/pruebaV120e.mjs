// (V120e) Entradas compartidas (una fila por persona, un papel para todos, «Ya entran a las…», «Va a otra hora», «¿Esta entrada vale para los 3?»), «Útil para el viaje» y el seguro.
//   node scripts/destino/pruebaV120e.mjs          → cuentas (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV120e.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { createServer } from 'vite'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 600)}`)
}

console.log('A. Las cuentas puras')
{
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'silent' })
  await vite.ssrLoadModule('/src/store/useRouteStore.ts')
  const E = await vite.ssrLoadModule('/src/lib/entradaEnGrupo.ts')
  const D = await vite.ssrLoadModule('/src/lib/entradasDelGrupo.ts')
  const P = await vite.ssrLoadModule('/src/lib/entradasPorPersona.ts')
  const S = await vite.ssrLoadModule('/src/lib/seguros.ts')
  const q = (ids) => ids.map((id) => ({ id, esYo: id === 'yo', nombre: id }))
  const base = { tipo: 'entrada', modo: 'porPersona', hayGrupo: true, quienes: q(['yo', 'ali', 'pepe']), hayDocumento: true }
  const a = E.textosDeLaEntradaEnGrupo({ ...base, conCodigo: 2 })
  debe(a.rotuloDeFila === 'Entradas' && a.detalle === '2 de 3' && !a.check, `una por persona, falta una: ${a.rotuloDeFila} · ${a.detalle}`)
  debe(E.textosDeLaEntradaEnGrupo({ ...base, conCodigo: 3 }).check, 'todas subidas: con ✓')
  const b = E.textosDeLaEntradaEnGrupo({ ...base, tipo: 'free', modo: 'comun', conCodigo: 0, hayDocumento: false })
  debe(b.rotuloDeFila === 'Tu reserva' && b.conCaras && b.detalle === null && b.check, 'un papel para todos: «Tu reserva» y las caras')
  const r = (id, time, paraQuien) => ({ id, kind: 'entrada', refId: 'Coliseo', placeNames: ['Coliseo'], dateIso: '2026-12-25', time, paraQuien })
  const todas = [{ reserva: r('a', '10:00', ['yo', 'ali', 'pepe']), compradorId: 'yo' }, { reserva: r('p', '12:00', ['pepe']), compradorId: 'pepe' }]
  debe(D.yaNoEstan(todas[0], todas).join() === 'pepe' && D.yaNoEstan(todas[1], todas).length === 0, 'PEPE sale solo de la de las 10:00')
  debe(D.aOtraHora(todas[0], todas)[0]?.hora === '12:00' && D.aOtraHora(todas[1], todas)[0]?.ids.sort().join() === 'ali,yo', '«Va a otra hora» en las dos')
  const sub = (nombre) => ({ nombre })
  const rp = P.repartirLasSubidas([sub(null), sub(null)], q(['ali', 'yo', 'pepe']), 'yo')
  debe(rp.yo && rp.ali && !rp.pepe, 'sin nombres: en orden, yo primero')
  const seg = (id, provider) => ({ id, provider, startDate: '2026-12-24', endDate: '2026-12-27', precio: null })
  const lista = S.unirSeguros([seg('seguro-1', 'Allianz'), seg('seguro-2', 'Mapfre')])
  const todos = S.todosLosSeguros(lista, { 'seguro:seguro-1': ['yo'], 'seguro:seguro-2': ['ali'] }, [])
  debe(S.segurosQueVeo(todos, 'yo').map((x) => x.seguro.provider).join() === 'Allianz' && S.segurosQueVeo(todos, 'pepe').length === 0, 'cada uno ve el que le cubre')
  debe(S.todosLosSeguros(seg(undefined, 'Ya tengo seguro'), {}, []).length === 0, '«Ya tengo seguro» no cubre a nadie más')
  debe(S.enlaceDeTelefono('+34 91 452-29-12') === 'tel:+34914522912', 'el teléfono, para llamar')
  await vite.close()
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
  prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
  const qr = Buffer.from(await (await writeBarcode('JUTRIP-V120E-0001', { format: 'QRCode', scale: 8 })).image.arrayBuffer()).toString('base64')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})][0]; if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.innerText).join(' | ')).replace(/\\s+/g, ' ')`)
    const cuenta = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const escribir = (sel, valor) => ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const reservas = async () => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="entradas"] [data-tarjeta-por-reservar], [data-blk="entradas"] [data-tarjeta-reservada], [data-blk="entradas"] [data-fila-despliega]'))) { await clic('[data-blk="entradas"] [data-cabecera-bloque]'); await a.esp(1500) }
    }
    const soy = async (quien) => {
      await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => ({ ...p, esYo: p.id === ${JSON.stringify(quien)} })) })
        if (${JSON.stringify(quien)} === 'yo') { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') }
        ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
      await a.esp(1200)
      await reservas()
    }
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, pagadoPorDe: {}, personasSinJutrip: [], entradasYaTengo: [] }, reservations: [], insuranceBooking: null, esimSelections: {}, n26Added: false, dondeComprado: {} })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'recomendar', esYo: admin, personaId: null })
          v.getState().poner({ tripId: r.id, gente: [p('yo', 'eric', true), p('ali', 'ali', false), p('pepe', 'pepe', false), p('leo', 'leo', false)] })
          ;(await import('/src/store/useMisReservas.ts')).useMisReservas.setState({ lista: [] })
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ tripId: r.id, docs: [] })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1500)
        await reservas()
        const nombre = await ev(`document.querySelector('[data-blk="entradas"] [data-tarjeta-por-reservar] [data-nombre-entrada]')?.textContent ?? ''`)
        const ref = nombre || (lanza ? 'Cueva de los Verdes' : 'Coliseo, Foro y Palatino')
        const linea = await texto('[data-blk="entradas"] [data-solo-por-fuera]')
        debe(!linea || /Veré .+ por fuera/.test(linea), `1. la línea estrecha: ${linea.slice(0, 80)}`)

        await a.esp(2000)
        console.log(' 1. Un QR por persona')
        const reserva = await ev(`(async () => { const r = ${R}.getState().route; const d = r.days.find((x) => x.stops.some((s) => ${JSON.stringify(ref)}.includes(s.name))) ?? r.days[0]; const res = { id: 'res-e', kind: 'entrada', refId: ${JSON.stringify(ref)}, placeNames: d.stops.filter((s) => ${JSON.stringify(ref)}.includes(s.name)).map((s) => s.name), name: ${JSON.stringify(ref)}, dayId: d.id, dayNumber: d.dayNumber, dateIso: d.dateIso ?? r.answers.dateRange.start, time: '09:00', paraQuien: ['yo', 'ali', 'pepe'] }
          if (res.placeNames.length === 0) res.placeNames = [${JSON.stringify(ref)}]
          ${R}.setState({ reservations: [res] }); return res })()`)
        // (Lo que carga el montaje por detrás puede vaciar las reservas una vez: se vuelven a poner.)
        await a.esp(2500)
        await ev(`(async () => { ${R}.setState({ reservations: [${JSON.stringify(reserva)}] }); return true })()`)
        const doc = (clave, t) => `{ tipo: 'entrada', refId: ${JSON.stringify(ref)}, clave: '${clave}', subidoPor: 'yo', para: ['yo','ali','pepe'], nombre: null, localizador: null, personas: null, codigo: { texto: '${t}', formato: 'qr', imagen: null, dibujo: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' }, actualizado: new Date().toISOString() }`
        const docs = (filas) => ev(`(async () => { (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: ${filas} }); return true })()`)
        await docs(`[${doc('yo', 'A')}, ${doc('ali', 'B')}]`)
        await a.esp(1500)
        const cerrada = await texto('[data-blk="entradas"] [data-fila-con-documento]')
        debe(/Entradas · 2 de 3/.test(cerrada) && (await cuenta('[data-blk="entradas"] [data-fila-con-documento] [data-fila-check]')) === 0, `la fila: ${cerrada}`)
        await clic('[data-blk="entradas"] [data-fila-con-documento]')
        await a.esp(900)
        const filas = await ev(`[...document.querySelectorAll('[data-blk="entradas"] [data-de-cada-uno]')].map((e) => [e.getAttribute('data-de-cada-uno'), e.innerText.replace(/\\s+/g, ' ')])`)
        debe(filas.length === 3 && filas[0][0] === 'yo' && /TÚ/.test(filas[0][1]) && filas.some((f) => /\+ Añadir la de pepe/i.test(f[1])), `una fila por persona, tú primero: ${JSON.stringify(filas)}`)
        if (!aMano) await foto('1_por_persona')

        console.log(' 1b. Un papel para todos')
        await docs(`[${doc('comun', 'C')}]`)
        await a.esp(1200)
        const una = await texto('[data-blk="entradas"] [data-fila-con-documento]')
        debe(/Tu reserva/.test(una) && !/personas|de 3/.test(una) && (await cuenta('[data-blk="entradas"] [data-fila-con-documento] [data-caras-pequenas]')) === 1 && (await cuenta('[data-blk="entradas"] [data-de-cada-uno]')) === 0, `con las caras: ${una}`)

        console.log(' 2. Quien no va y quien va a otra hora')
        await soy('leo')
        const entran = await texto('[data-blk="entradas"] [data-ya-entran]')
        debe(/Ya entran a las 09:00/.test(entran) && !/Reservar la mía a la misma hora/.test(await texto('[data-blk="entradas"]')), `LEO: ${entran}`)
        if (!aMano) await foto('2_ya_entran')
        await ev(`(async () => { (await import('/src/store/useMisReservas.ts')).useMisReservas.setState({ lista: [${JSON.stringify({ ...reserva, id: 'res-p', time: '12:00', paraQuien: ['pepe'] })}] }); return true })()`)
        await soy('pepe')
        const otra = await texto('[data-blk="entradas"] [data-va-a-otra-hora]')
        debe(/Van a otra hora · 09:00/.test(otra), `PEPE, bajo la suya: ${otra}`)
        await ev(`(async () => { (await import('/src/store/useMisReservas.ts')).useMisReservas.setState({ lista: [] }); return true })()`)
        await soy('yo')
        await ev(`(async () => { ${R}.setState({ reservations: [] }); return true })()`)
        await docs('[]')

        if (!aMano) {
          console.log(' 1c. «¿Esta entrada vale para los 3?»')
          await a.esp(900)
          await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] [data-tarjeta-por-reservar] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
          await a.esp(1500)
          if (await hay('[data-las-entradas-archivo]')) {
            await ev(`(() => { const i = document.querySelector('[data-las-entradas-archivo]'); const bin = atob('${qr}'); const b = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) b[k] = bin.charCodeAt(k); const dt = new DataTransfer(); dt.items.add(new File([b], 'entrada.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
            await a.esp(5000)
            debe(await hay('[data-las-entradas-ver]'), 'el bloque «Las entradas»: la miniatura con [Ver] [Cambiar]')
            await foto('1c_las_entradas')
          } else debe(false, 'no se ha abierto la hoja de la entrada con «Las entradas»')
          await cerrarTodo()
        }

        console.log(' 3. «Útil para el viaje»')
        await cerrarTodo()
        await reservas()
        const boton = await ev(`(() => { const b = document.querySelector('[data-anadir-una-reserva]'); return b ? getComputedStyle(b).backgroundImage : '' })()`)
        debe(/gradient/.test(boton), 'el botón de añadir otra reserva, azul noche')
        await ev(`(() => { document.querySelector('[data-blk="util"]')?.scrollIntoView({ block: 'center' }); return true })()`)
        await a.esp(600)
        const ancho = await ev(`(() => { const c = document.querySelector('[data-util-carril]'); const t = c?.firstElementChild; return t ? t.getBoundingClientRect().width / c.getBoundingClientRect().width : 0 })()`)
        debe(ancho > 0.68 && ancho < 0.76 && (await hay('[data-util-puntos]')), `tarjetas al 72 % con puntitos (${ancho.toFixed(2)})`)
        if (!aMano) await foto('3_util')

        console.log(' 4. El seguro')
        await clic('[data-util-tarjeta="seguro"] button:not([data-ya-lo-tengo])')
        await a.esp(1500)
        debe(await hay('[data-hoja-seguro]'), 'la hoja «Tu seguro»')
        await escribir('[data-seguro-dato="compania"]', 'Allianz Travel')
        await escribir('[data-seguro-dato="urgencias"]', '+34 91 452 29 12')
        await a.esp(500)
        await ev(`(() => { [...document.querySelectorAll('[data-hoja-seguro] [data-para-quien-cuadrados] [aria-pressed="true"]')].find((x) => /leo/i.test(x.innerText))?.click(); return true })()`)
        await a.esp(400)
        if (!aMano) await foto('4_hoja')
        await clic('[data-seguro-guardar]')
        await a.esp(1500)
        const card = await texto('[data-seguro-puesto]')
        debe(/Allianz Travel/.test(card) && /Seguro de viaje · \d/.test(card) && /Tu seguro/.test(card) && (await ev(`document.querySelector('[data-seguro-urgencias]')?.getAttribute('href')`)) === 'tel:+34914522912', `la tarjeta: ${card}`)
        const ficha = () => ev(`(() => { const e = [...document.querySelectorAll('button, li, span')].filter((x) => /^\\W*Seguro de viaje$/.test((x.textContent || '').trim()) && x.closest('[data-resumen-reservas], [data-fichas]')).pop(); return e ? e.outerHTML.slice(0, 300) : '' })()`)
        void ficha
        if (!aMano) await foto('4b_tarjeta')
        await soy('leo')
        debe(!(await hay('[data-seguro-puesto]')) && (await hay('[data-util-tarjeta="seguro"] [data-util-comprar]')), 'LEO, sin cubrir: su tarjeta sin marcar')
        await clic('[data-ya-lo-tengo="seguro"]')
        await a.esp(900)
        await escribir('[data-campo-cual]', 'Banco')
        await a.esp(300)
        await clic('[data-guardar-ya-lo-tengo]')
        await a.esp(1000)
        debe(/Ya tienes seguro · Banco/.test(await texto('[data-util-tarjeta="seguro"]')), 'LEO: «Ya tienes seguro · Banco»')
        await soy('yo')
        debe(!/Banco/.test(await texto('[data-blk="util"]')), 'y ERIC no lo ve')
        await ev(`(async () => { ${R}.setState({ insuranceBooking: null }); return true })()`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV120e: 0 fallos' : `pruebaV120e: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)
