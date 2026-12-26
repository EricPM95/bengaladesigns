// (V124b) node scripts/destino/pruebaV124b.mjs — un papel para todos o uno para cada uno; el coche propio de quien «recomienda»; el nombre de la tarjeta viajando solo.
//   A. cuentas puras · B. las reglas de la base (PGlite, sin Supabase) · C. (con APP_URL, Chrome) en Roma y Lanzarote, «nuestra ruta» y «la hago yo».   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124b.mjs
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { createServer } from 'vite'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}

console.log('A. Cuentas puras')
{
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
  const E = await vite.ssrLoadModule('/src/lib/entradasPorPersona.ts')
  const C = await vite.ssrLoadModule('/src/lib/cocheMio.ts')
  const V = await vite.ssrLoadModule('/src/lib/vuelosDelGrupo.ts')
  await vite.close()
  const gente = [{ id: 'yo', nombre: 'eric' }, { id: 'ali', nombre: 'ali' }, { id: 'pepe', nombre: 'pepe' }, { id: 'leo', nombre: 'leo' }]
  const s = (n) => Array.from({ length: n }, (_, i) => ({ nombre: null, codigo: { texto: `Q${i}` } }))
  const de = (r) => Object.entries(r).map(([k, v]) => `${k}:${v.codigo.texto}`).sort().join()
  debe(de(E.repartirDesdeUna(s(4), gente, 'yo', () => false)) === 'ali:Q1,leo:Q3,pepe:Q2,yo:Q0', '4 QR para 4: cada uno el suyo, en orden')
  debe(de(E.repartirDesdeUna(s(3), gente, 'pepe', () => false)) === 'ali:Q2,pepe:Q0,yo:Q1', '3 QR para 4, desde el recuadro de PEPE: él primero y queda uno sin entrada')
  debe(de(E.repartirDesdeUna(s(2), gente, 'yo', (id) => id === 'ali')) === 'pepe:Q1,yo:Q0', 'primero quien aún no tiene')
  debe(de(E.repartirDesdeUna([{ nombre: 'PEPE', codigo: { texto: 'P' } }, { nombre: null, codigo: { texto: 'N' } }], gente, 'yo', () => false)) === 'pepe:P,yo:N', 'por el nombre si lo lleva; si no, en orden')
  debe(E.mismoCodigo({ texto: 'a' }, { texto: 'a' }) && !E.mismoCodigo({ texto: 'a' }, { texto: 'b' }) && !E.mismoCodigo(null, null), 'mismo papel')
  const fila = (tipo, refId, clave, datos) => ({ tipo, refId, clave, subidoPor: clave, para: [clave], datos })
  const datos = C.datosDeMiCoche({ provider: 'Cicar', startDate: '2026-11-09', endDate: '2026-11-11', precio: { amount: 90, currency: 'EUR' } }, 'suyo-coche-1', 'ali')
  const docs = [fila('coche', 'suyo-coche-1', 'ali', datos), fila('coche', 'coche', 'comun', { archivo: { nombre: 'x', url: 'data:' } })]
  debe(C.cochesMios(docs, 'ali').length === 1 && C.cochesMios(docs, 'yo').length === 0, 'su coche lo ve solo ALI')
  const g = V.gastosDeVuelos(docs)
  debe(g.length === 1 && g[0].leg === 'coche-suyo-coche-1' && g[0].entre.join() === 'ali' && g[0].pagan.join() === 'ali', `su precio, pagado por ella y para ella: ${JSON.stringify(g)}`)
  debe(!V.entreDeLosVuelos({}, true, g, ['yo', 'ali']).llegada, 'su coche no cambia quién va en los vuelos')
}

console.log('B. Las reglas de la base')
{
  const bd = await crearBaseDePrueba({ migraciones: /^\d{4}_/, alFallar: (m) => (/0099|0103/.test(m) ? debe(false, m) : null) })
  const { q, como, nuevoUsuario } = bd
  const eric = await nuevoUsuario('eric@prueba.test', false, 'Eric')
  const ali = await nuevoUsuario('ali@prueba.test', false, 'Ali')
  const uno = async (uid, sql, p) => como(uid, async () => (await q(sql, p))[0])
  const viaje = (await uno(eric, 'insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify({ destination: 'Roma', days: [] })])).id
  const inv = (await uno(eric, 'select public.crear_invitacion($1, null, 1) as r', [viaje])).r
  await uno(ali, 'select public.canjear_invitacion($1) as r', [inv.codigo])
  let mal = null
  try {
    await como(ali, () => q("insert into public.documentos_de_entrada (trip_id, tipo, ref_id, clave, persona_id, subido_por, para, datos) values ($1,'coche','suyo-coche-1',$2,$3,$3,$4,'{}'::jsonb)", [viaje, ali, ali, [ali]]))
  } catch (e) {
    mal = e.message
  }
  debe(!mal, `ALI, con «Recomendar», guarda su coche sin migración nueva (la 0103): ${mal ?? 'ok'}`)
  // Como su hotel (0103): quien es del viaje puede leer la fila; la app solo se la enseña a ella.
  debe((await como(eric, () => q("select 1 from public.documentos_de_entrada where tipo = 'coche'"))).length === 1, 'la base deja leerla a quien es del viaje, como su hotel (0103); la app solo la enseña a ALI')
}

console.log('C. Las pantallas (Chrome)')
if (process.env.APP_URL) {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer')
  prepareZXingModule({ overrides: { wasmBinary: fs.readFileSync('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm').buffer } })
  const codigo = async (texto, format = 'QRCode') => Buffer.from(await (await writeBarcode(texto, { format, scale: 6 })).image.arrayBuffer()).toString('base64')
  const CUATRO = await Promise.all([1, 2, 3, 4].map((i) => codigo(`JUTRIP-V124B-000${i}`)))
  const TRES = await Promise.all([1, 2, 3].map((i) => codigo(`JUTRIP-V124B-100${i}`)))
  const UNO = [await codigo('JUTRIP-V124B-UNICO')]
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const cuenta = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
    const todo = () => ev(`([...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText).join(' | ')).replace(/\\s+/g, ' ')`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    /** Sube UNA imagen con los códigos puestos en fila (un solo archivo con varios papeles). */
    const subir = async (sel, pngs) => {
      await ev(`(async () => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false
        const imgs = await Promise.all(${JSON.stringify(pngs)}.map((b64) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = 'data:image/png;base64,' + b64 })))
        const c = document.createElement('canvas'); const w = Math.max(...imgs.map((x) => x.width)); c.width = w + 80; c.height = imgs.reduce((s, x) => s + x.height + 80, 80)
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); let y = 80; for (const im of imgs) { g.drawImage(im, 40, y); y += im.height + 80 }
        const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'papel.png', { type: 'image/png' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
      await a.esp(6000)
    }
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
        const gente = [p('yo', 'eric', true), p('ali', 'ali', false), p('pepe', 'pepe', false), p('leo', 'leo', false)]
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
    const abrirEntrada = async () => {
      await ev(`(() => { const b = document.querySelector('[data-blk="entradas"]'); if (!b.querySelector('[data-tarjeta-por-reservar]')) b.querySelector('[data-cabecera-bloque], button')?.click(); return true })()`)
      await a.esp(1200)
      await ev(`(() => { const b = [...document.querySelectorAll('[data-blk="entradas"] button')].find((x) => /Añádela/.test(x.textContent)); b?.scrollIntoView({ block: 'center' }); b?.click(); return true })()`)
      await a.esp(2500)
      return hay('[data-las-entradas-archivo]')
    }
    const HOJA = 'document.querySelector(\'[data-las-entradas-archivo]\')?.closest(\'[role=dialog]\')'
    const enLaHoja = () => ev(`({ texto: (${HOJA}?.innerText ?? '').replace(/\\s+/g, ' '), papeleras: ${HOJA}?.querySelectorAll('[data-entrada-fila] [data-papelera]').length ?? 0, sin: (${HOJA}?.innerText.match(/Aún sin entrada/g) ?? []).length })`)
    const docsDeEntrada = () => ev(`(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.tipo === 'entrada').map((d) => d.clave + ':' + (d.codigo?.texto ?? '')).sort().join()`)
    const guardar = async () => {
      const b = await ev(`(() => { const d = ${HOJA}; const b = d?.querySelector('[data-guardar-reserva]'); b?.click(); return b ? { disabled: b.disabled, hora: d.querySelector('[data-campo-de-hora]')?.innerText, ventanas: document.querySelectorAll('[role=dialog]').length } : null })()`)
      console.log('    (guardar: ' + JSON.stringify(b) + ')')
      await a.esp(2500)
    }
    /** La hora es obligatoria para guardar: el primer botón de hora o la rueda (como en pruebaV124a). */
    const ponerHora = async () => {
      await ev(`(() => { [...document.querySelectorAll('[data-hoja-de-reserva] [data-hora-de-la-hoja="botones"] button')].find((b) => !b.disabled)?.click(); return true })()`)
      await ev(`(() => { const c = document.querySelector('[data-campo-de-hora="anadir"]'); (c?.matches('button') ? c : c?.querySelector('button'))?.click(); return true })()`)
      await a.esp(900)
      await ev(`(() => { [...document.querySelectorAll('[data-rueda-guardar], [data-circulo-guardar], [data-hoja-de-hora-guardar], [aria-label^="Guardar la hora"]')].pop()?.click(); return true })()`)
      await a.esp(900)
    }
    /** Tras [Guardar] puede salir «mover días» o «Revisa las horas»: se sigue adelante. */
    const trasGuardar = async () => {
      await ev(`(() => { [...document.querySelectorAll('[data-mover-dias-cambiar]')].pop()?.click(); return true })()`)
      await a.esp(1200)
      for (let i = 0; i < 3; i++) if (await clic('[data-enlace-hoja="guardarla-igualmente"]')) await a.esp(1100)
    }
    try {
      for (const aMano of [false, true]) {
        const N = `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`
        console.log(N)
        if (process.env.SOLO !== '7') {

        console.log(' 1. Tantos QR como personas')
        await montar(aMano)
        const abierta = await abrirEntrada()
        debe(abierta, 'se abre la hoja de la entrada')
        if (abierta) {
          await subir('[data-las-entradas-archivo]', CUATRO)
          let h = await enLaHoja()
          debe(/Entradas · 4 de 4/.test(h.texto) && h.sin === 0 && !/Es la misma para todos/.test(await todo()), `4 QR para 4, sin preguntar: ${h.texto.match(/Entradas · \d de \d/)?.[0]}`)
          if (!aMano) await foto('1_cuatro')
          await cerrarTodo()

          console.log(' 2. Menos QR que personas')
          await montar(aMano)
          await abrirEntrada()
          await subir('[data-las-entradas-archivo]', TRES)
          h = await enLaHoja()
          debe(/Entradas · 3 de 4/.test(h.texto) && h.sin === 1 && !/Es la misma para todos/.test(await todo()), `3 QR para 4: «${h.texto.match(/Entradas · \d de \d/)?.[0]}», uno «Aún sin entrada», sin preguntar`)
          await cerrarTodo()

          console.log(' 3. Un solo QR: «¿Es la misma para todos?»')
          await montar(aMano)
          await abrirEntrada()
          await subir('[data-las-entradas-archivo]', UNO)
          let d = await todo()
          debe(/¿Es la misma para todos\?/.test(d) && /Sí, para todos/.test(d) && /No, solo para mí/.test(d), 'sale al subirlo, con [Sí, para todos] y [No, solo para mí]')
          if (!aMano) await foto('3_pregunta')
          await clic('[data-vale-si]')
          await a.esp(1200)
          h = await enLaHoja()
          debe(/Entradas · 4 de 4/.test(h.texto) && h.papeleras === 4, `«Sí»: el papel en los 4 recuadros, cada uno con su papelera: ${h.texto.match(/Entradas · \d de \d/)?.[0]} · ${h.papeleras}`)
          await ponerHora()
          await guardar()
          await trasGuardar()
          debe((await docsDeEntrada()) === 'comun:JUTRIP-V124B-UNICO', `se guarda una vez, para todos: ${await docsDeEntrada()}`)
          await cerrarTodo()

          console.log(' 3b. «No, solo para mí»')
          await montar(aMano)
          await abrirEntrada()
          await subir('[data-las-entradas-archivo]', UNO)
          await clic('[data-vale-no]')
          await a.esp(1200)
          h = await enLaHoja()
          debe(/Entradas · 1 de 4/.test(h.texto), `solo la mía: ${h.texto.match(/Entradas · \d de \d/)?.[0]}`)
          await ponerHora()
          debe(!/Es la misma para todos/.test(await todo()), 'no se vuelve a preguntar')
          await guardar()
          await trasGuardar()
          debe((await docsDeEntrada()) === 'yo:JUTRIP-V124B-UNICO', `solo mi fila: ${await docsDeEntrada()}`)
          await cerrarTodo()
        }

        console.log(' 4. La papelera de un recuadro quita solo el de esa persona (hoja «Las entradas de cada uno»)')
        const ref = lanza ? 'Cueva de los Verdes' : 'Coliseo, Foro y Palatino'
        const uso = await ev(`(async () => {
          const R = ${R}; const r = R.getState().route; const res = { id: 'res-e', kind: 'entrada', refId: ${JSON.stringify(ref)}, placeNames: [${JSON.stringify(ref)}], name: ${JSON.stringify(ref)}, dayId: r.days[0].id, dayNumber: 1, dateIso: r.answers.dateRange.start, time: '09:00', paraQuien: ['yo', 'ali', 'pepe'] }
          R.setState({ reservations: [res] })
          const docs = (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada
          docs.setState({ docs: [{ tipo: 'entrada', refId: ${JSON.stringify(ref)}, clave: 'comun', subidoPor: 'yo', para: ['yo','ali','pepe'], nombre: null, localizador: null, personas: 3, codigo: { texto: 'COMUN', formato: 'qr', imagen: null, dibujo: null }, actualizado: new Date().toISOString() }] })
          const React = await import('/node_modules/.vite/deps/react.js').then((m) => m.default ?? m)
          const { createRoot } = await import('/node_modules/.vite/deps/react-dom_client.js').then((m) => m.default ?? m)
          const { useDocumentosDeLaEntrada } = await import('/src/hooks/useDocumentosDeLaEntrada.ts')
          const caja = document.createElement('div'); document.body.appendChild(caja); const raiz = createRoot(caja); let api = null
          raiz.render(React.createElement(() => { api = useDocumentosDeLaEntrada(res, 'entrada'); return null }))
          const espera = () => new Promise((x) => setTimeout(x, 300))
          const leer = () => docs.getState().docs.filter((d) => d.tipo === 'entrada').map((d) => d.clave + ':' + (d.codigo?.texto ?? '')).sort().join()
          await espera(); api.quitar('ali'); await espera(); const sinAli = leer()
          docs.setState({ docs: [{ tipo: 'entrada', refId: ${JSON.stringify(ref)}, clave: 'comun', subidoPor: 'yo', para: ['yo','ali','pepe'], nombre: null, localizador: null, personas: 3, codigo: { texto: 'COMUN', formato: 'qr', imagen: null, dibujo: null }, actualizado: new Date().toISOString() }] })
          await espera(); api.guardar('pepe', { codigo: { texto: 'SUYO', formato: 'qr', imagen: null, dibujo: null }, localizador: null, personas: 1, nombre: null }); await espera(); const conSuyo = leer()
          raiz.unmount(); caja.remove(); R.setState({ reservations: [] })
          return { sinAli, conSuyo } })()`)
        debe(uso.sinAli === 'pepe:COMUN,yo:COMUN', `quitar el de ALI: los demás lo conservan (${uso.sinAli})`)
        debe(uso.conSuyo === 'ali:COMUN,pepe:SUYO,yo:COMUN', `PEPE sube el suyo: cambia solo el suyo (${uso.conSuyo})`)

        console.log(' 5. El coche de quien «recomienda»')
        await montar(aMano)
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => ({ ...p, esYo: p.id === 'ali' })) })
          sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar')
          const { guardarMiCoche } = await import('/src/components/route/reservas/CocheMio.tsx');
          guardarMiCoche({ provider: 'Cicar', startDate: ${R}.getState().route.answers.dateRange.start, endDate: ${R}.getState().route.answers.dateRange.end, horaRecogida: '10:00', horaDevolucion: '12:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Aeropuerto', precio: { amount: 90, currency: 'EUR' } });
          ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
        await a.esp(1500)
        await ev(`(() => { const b = document.querySelector('[data-blk="coche"]'); if (b && !b.querySelector('[data-coche-mio]')) b.querySelector('[data-cabecera-bloque]')?.click(); return true })()`)
        await a.esp(1200)
        const coche = await ev(`(async () => { const c = document.querySelector('[data-coche-mio]'); return { sale: Boolean(c), gris: Boolean(c?.closest('[data-solo-lectura]')), lapiz: Boolean(c?.querySelector('[data-lapiz]')), papelera: Boolean(c?.querySelector('[data-papelera]')), ruta: ${R}.getState().route && !(${R}.getState().rentalVehicleBooking) } })()`)
        debe(coche.sale && !coche.gris && coche.lapiz && coche.papelera && coche.ruta, `su coche, sin gris, con lápiz y papelera, y el viaje sin tocar: ${JSON.stringify(coche)}`)
        if (coche.sale) {
          await ev(`(() => { document.querySelector('[data-coche-mio]')?.scrollIntoView({ block: 'center' }); return true })()`)
          await a.esp(400)
          if (!aMano) await foto('5_mi_coche')
          await clic('[data-coche-mio] [data-lapiz]')
          await a.esp(1500)
          debe(/Guardar coche/.test(await todo()) && !/Necesitas permiso/.test(await todo()), 'lo cambia: se abre su hoja')
          await cerrarTodo()
          await clic('[data-coche-mio] [data-papelera]')
          await a.esp(900)
          await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((x) => /Sí, eliminar/.test(x.textContent))?.click(); return true })()`)
          await a.esp(1500)
          debe((await cuenta('[data-coche-mio]')) === 0, 'y lo quita')
        }

        console.log(' 6. Viajando solo, «Subir reserva» comprueba el nombre')
        // El código de la tarjeta no lleva año: la app pone el próximo. El viaje del montaje ya pasó según el reloj real, así que el de Roma (octubre) se lleva aquí a 2027; el de Lanzarote (noviembre) cae aún dentro de los 60 días.
        const AL_2027 = "{ const x = st.getState().route; st.setState({ route: { ...x, answers: { ...x.answers, dateRange: { start: x.answers.dateRange.start.replace(/^\\d{4}/, '2027'), end: x.answers.dateRange.end.replace(/^\\d{4}/, '2027') } } } }) }"
        await montar(aMano, true, lanza ? '' : AL_2027)
        const fecha = await ev(`${R}.getState().route.answers.dateRange.start`)
        const julian = String(Math.round((Date.parse(fecha + 'T12:00:00Z') - Date.parse(fecha.slice(0, 4) + '-01-01T12:00:00Z')) / 86400000) + 1).padStart(3, '0')
        const ajena = await codigo(`M1${'GARCIA/MARIA'.padEnd(20)}E${'ABC123'.padEnd(7)}BCN${lanza ? 'ACE' : 'FCO'}VY ${'6000'.padEnd(5)}${julian}Y012A0001 100`, 'Aztec')
        await montar(aMano, true, lanza ? '' : AL_2027)
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; const g = v.getState().gente[0]; v.getState().poner({ tripId: ${R}.getState().route.id, gente: [{ ...g, nombre: 'eric peña' }] }); return true })()`)
        await a.esp(900)
        await ev(`(async () => { const b = document.querySelector('[data-blk="llegada"]'); if (!b.querySelector('[data-llegada-vacia-abierta]')) { b.querySelector('[data-llegada-vacia], [data-llegada-cabecera]')?.click(); await new Promise((x) => setTimeout(x, 900)) }
          const boton = [...b.querySelectorAll('[data-llegada-vacia-abierta] button, [data-falta-anadir="arrival"]')].find((x) => /Añad|añad|vuelo|billete|reserva/.test(x.textContent)); boton?.scrollIntoView({ block: 'center' }); boton?.click(); return Boolean(boton) })()`)
        await a.esp(1500)
        const entrada = (await hay('[data-subir-reserva-archivo]')) ? '[data-subir-reserva-archivo]' : '[data-billete-archivo]'
        await subir(entrada, [ajena])
        await a.esp(2000)
        const aviso = await todo()
        debe(/Esta tarjeta es de [^,]*MARIA[^,]*, no de ERIC/.test(aviso), `no se guarda la de otra persona: ${aviso.slice(0, 200)}`)
        if (!aMano) await foto('6_nombre')
        debe(!(await ev(`${R}.getState().route.arrivalCodigo`)), 'y el vuelo sigue sin poner')
        await cerrarTodo()
        }

        console.log(' 7. Billetes de tren en grupo («Subir todos a la vez»)')
        const TREN = "{ const x = st.getState().route; st.setState({ route: { ...x, transportContext: { ...x.transportContext, transport_option: { ...x.transportContext.transport_option, id: 'train' } }, returnTransportOptionId: 'train', arrivalFlightTime: '11:15', arrivalCompania: 'Renfe', arrivalCodigo: 'AVE 1' } }) }"
        // La hoja «Subir todos a la vez» es la que abre [+ Añade tu billete] desde HOY: se monta esa misma pieza.
        const abrirBilletes = async () => {
          await ev(`(async () => {
            const React = await import('/node_modules/.vite/deps/react.js').then((m) => m.default ?? m)
            const { createRoot } = await import('/node_modules/.vite/deps/react-dom_client.js').then((m) => m.default ?? m)
            const { AnadirDocumentoDeHoy } = await import('/src/components/route/reservas/FlujoDelBillete.tsx')
            window.__raiz?.unmount(); window.__caja?.remove()
            window.__caja = document.createElement('div'); document.body.appendChild(window.__caja); window.__raiz = createRoot(window.__caja)
            window.__raiz.render(React.createElement(AnadirDocumentoDeHoy, { route: ${R}.getState().route, kind: 'arrival', mode: 'tren' }))
            return true })()`)
          await a.esp(1500)
          return hay('[data-billetes-archivo]')
        }
        const quitarPieza = () => ev(`(() => { window.__raiz?.unmount(); window.__caja?.remove(); window.__raiz = null; return true })()`)
        const delTren = () => ev(`(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.getState().docs.filter((d) => d.tipo === 'tren' && d.codigo?.texto).map((d) => d.clave + ':' + d.codigo.texto.slice(-4)).sort().join()`)
        await montar(aMano, false, TREN)
        const puerta = await abrirBilletes()
        if (puerta) {
          await subir('[data-billetes-archivo="varios"]', CUATRO)
          await a.esp(1500)
          const d4 = await delTren()
          debe(d4.split(',').filter(Boolean).length === 4 && !/De quién es/.test(await todo()), `4 billetes para 4, cada uno a su persona, sin preguntar: ${d4}`)
          await cerrarTodo()
          await quitarPieza()
          await montar(aMano, false, TREN)
          await abrirBilletes()
          await subir('[data-billetes-archivo="varios"]', UNO)
          await a.esp(1500)
          debe(/¿Es la misma para todos\?/.test(await todo()), `un solo QR: se pregunta: ${(await todo()).slice(0, 200)}`)
          await clic('[data-vale-si]')
          await a.esp(1500)
          const d1 = await delTren()
          debe(d1.split(',').filter(Boolean).length === 4, `«Sí, para todos»: en los 4: ${d1}`)
          await cerrarTodo()
          await quitarPieza()
        } else debe(false, `no se abre «Subir todos a la vez»: ${(await todo()).slice(0, 300)}`)
      }
    } finally {
      await a.cerrar()
    }
  }
} else console.log('  (sin APP_URL: no se prueban)')

console.log(fallos === 0 ? '\npruebaV124b: 0 fallos' : `\npruebaV124b: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)
