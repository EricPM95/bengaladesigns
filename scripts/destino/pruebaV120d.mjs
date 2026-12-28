// (V120d) Alojamiento y coche compartidos: el bloque con caras y UN desplegable, quién lo ve, «Aún no tiene alojamiento», «¿Te alojas en el mismo sitio que ERIC?», «Se aloja en otro sitio»,
// «¿Te fuiste antes?», el coche (solo quien va, el segundo coche y «¿Lo devolviste antes?»).
//   node scripts/destino/pruebaV120d.mjs          → cuentas y código (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV120d.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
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
  const L = await vite.ssrLoadModule('/src/lib/reservaCompartida.ts')
  const route = { cuentasEntre: { 'aloj-d1': ['yo', 'ali'] }, quienVaEn: {} }
  const si = { respuesta: { va: true, en: '2026-12-01T10:00:00Z' } }
  debe(L.quienesVan(route, 'aloj-d1', ['yo', 'ali', 'pepe']).join() === 'yo,ali', 'quién se aloja: la lista del viaje')
  debe(L.quienesVan(route, 'aloj-d1', ['yo', 'ali', 'pepe'], (id) => (id === 'pepe' ? si : null)).join() === 'yo,ali,pepe', 'quien dice [Sí] entra')
  debe(!L.vaEnLaClave({ ...route, quienVaEn: { 'aloj-d1': { pepe: '2026-12-02T00:00:00Z' } } }, 'aloj-d1', 'pepe', si), 'si después se le desmarca, manda lo último')
  debe(!L.laVeo({ hayGrupo: true, yoId: 'pepe', quienes: ['yo'], puestoPor: 'yo', soyAdmin: false }) && L.laVeo({ hayGrupo: true, yoId: 'yo', quienes: ['ali'], soyAdmin: true }), 'se ve si vas o la pusiste tú')
  const s = (clave, ids, nochesIso) => ({ clave, nombre: clave, ids, nochesIso })
  debe(L.enOtroSitio(s('A', ['yo'], ['24', '25']), [s('B', ['pepe'], ['25'])], 'yo')[0]?.ids.join() === 'pepe', '«Se aloja en otro sitio» si coinciden las noches')
  debe(L.enOtroSitio(s('A', ['yo'], ['24']), [s('B', ['pepe'], ['26'])], 'yo').length === 0, 'sin noches en común, nada')
  const v = { clave: 'A', nombre: 'Nerva', ids: ['yo', 'ali'], inicio: '2026-12-24', fin: '2026-12-27' }
  const n = (inicio, fin, ids = ['yo', 'ali']) => ({ clave: 'B', nombre: 'Roma', ids, inicio, fin })
  debe(L.laQueSeAcorta(n('2026-12-25', '2026-12-27'), [v], 'yo', true)?.clave === 'A', '«¿Te fuiste antes?»: acaba el mismo día o después')
  debe(!L.laQueSeAcorta(n('2026-12-25', '2026-12-26'), [v], 'yo', true), 'en medio del viejo: sin pregunta')
  debe(!L.laQueSeAcorta(n('2026-12-25', '2026-12-27', ['yo']), [v], 'yo', true), 'si alguien se queda en el viejo: sin pregunta')
  debe(L.marcadasDeUnaNueva(['a', 'b', 'c'], [{ ids: ['a'] }]).join() === 'b,c' && L.marcadasDeUnaNueva(['a'], [{ ids: ['a'] }]).join() === 'a', 'el segundo coche, con quien no va en ninguno')
  await vite.close()
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.innerText).join(' | ')).replace(/\\s+/g, ' ')`)
    const dialogo = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const aviso = () => ev(`([...document.querySelectorAll('[data-aviso-sobre-barra]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const aloj = () => texto('[data-blk="aloj"]')
    const coche = () => texto('[data-blk="coche"]')
    const reservas = async () => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
      await a.esp(1500)
      if (!(await hay('[data-blk="aloj"] [data-alojamiento-clave], [data-blk="aloj"] [data-pregunta-alojamiento], [data-blk="aloj"] [data-anadir-alojamiento]'))) { await clic('[data-blk="aloj"] [data-cabecera-bloque]'); await a.esp(1200) }
      if (!(await hay('[data-blk="coche"] [data-coche-tarjeta], [data-blk="coche"] [data-coche-vacio]'))) { await clic('[data-blk="coche"] [data-cabecera-bloque]'); await a.esp(1200) }
    }
    const escribir = (sel, valor) => ev(`(() => { const i = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!i) return false; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, ${JSON.stringify(valor)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
    const soy = async (quien) => {
      await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => ({ ...p, esYo: p.id === ${JSON.stringify(quien)} })) })
        if (${JSON.stringify(quien)} === 'yo') { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'recomendar') }
        ${R}.setState({ route: { ...${R}.getState().route } }); return true })()`)
      await a.esp(1200)
      await reservas()
    }
    const marcados = () => ev(`[...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('[data-para-quien-cuadrados] [aria-pressed="true"], [data-para-quien-cuadrados] [aria-checked="true"]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())`)
    const docs = (filas) => ev(`(async () => { (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: ${filas} }); return true })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await cerrarTodo()
        const f = await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso')
          const ini = r.answers.dateRange.start, fin = r.answers.dateRange.end
          const d1 = r.days[0].id
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: { ['aloj-' + d1]: ['yo', 'ali'], coche: ['yo', 'ali', 'pepe'] }, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], accommodationAddress: 'Via Nazionale 7', accommodationPoint: null }, screen: 'route', reservations: [], accommodationSelections: { [d1]: { name: 'Hotel Nerva', precio: { amount: 360, currency: 'EUR' }, puestoPor: 'yo', reserva: { direccion: 'Via Nazionale 7', localizador: 'HX48K2' } } }, rentalVehicleBooking: { id: 'c1', provider: 'Cicar', startDate: ini, endDate: fin, horaRecogida: '10:00', horaDevolucion: '18:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Puerto', codigo: 'CI99', precio: { amount: 210, currency: 'EUR' }, puestoPor: 'yo' }, otrosCoches: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: admin ? 'admin' : 'recomendar', esYo: admin, personaId: null })
          v.getState().poner({ tripId: r.id, gente: [p('yo', 'eric', true), p('ali', 'ali', false), p('pepe', 'pepe', false)] })
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [{ tipo: 'alojamiento', refId: d1, clave: 'comun', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { archivo: { nombre: 'Reserva-Hotel-Nerva.pdf', url: 'data:application/pdf;base64,JVBERi0=' } } }], tripId: r.id })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return { d1, ini, fin } })()`)
        await a.esp(1500)
        await reservas()

        console.log(' 1. El bloque del alojamiento')
        const cerrado = await texto('[data-blk="aloj"] [data-fila-con-documento]')
        debe(/Tu reserva/.test(cerrado) && !/personas/.test(cerrado) && (await ev(`document.querySelector('[data-blk="aloj"] [data-fila-con-documento] [data-caras-pequenas]')?.getAttribute('data-caras-pequenas')`)) === '2', `la fila, con las caras: ${cerrado}`)
        await clic('[data-blk="aloj"] [data-alojamiento-fila] button')
        await a.esp(900)
        const abierto = await aloj()
        debe(/Via Nazionale 7/.test(abierto) && /HX48K2/.test(abierto) && /Localizador/i.test(abierto) && /Reserva-Hotel-Nerva\.pdf/.test(abierto) && (await hay('[data-blk="aloj"] [data-documento-ojo]')), `un desplegable con todo: ${abierto}`)
        debe(!/Más datos|EN ESTE ALOJAMIENTO|Habitación|Entrada · salida/i.test(abierto), 'sin «Más datos», sin «En este alojamiento»')
        debe(/PEPE Aún no tiene alojamiento/.test(abierto) && /Se aloja aquí/.test(abierto) && /Su alojamiento/.test(abierto) && !/\+ Su alojamiento/.test(abierto), 'la tarjeta de PEPE')
        if (!aMano) { await ev(`(() => { document.querySelector('[data-sin-alojamiento]')?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(400); await foto('1_bloque') }
        // (V129g §3) [Su alojamiento] abre la hoja solo para quien no usa la app.
        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => (p.id === 'pepe' ? { ...p, sinJutrip: true } : p)) }); return true })()`)
        await a.esp(400)
        await clic('[data-sin-alojamiento] [data-pregunta-no]')
        await a.esp(1600)
        debe(JSON.stringify(await marcados()).match(/pepe/i) && (await marcados()).length === 1, `[+ Su alojamiento]: solo PEPE ${JSON.stringify(await marcados())}`)
        await cerrarTodo()
        await a.esp(900)

        await ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; v.setState({ gente: v.getState().gente.map((p) => (p.id === 'pepe' ? { ...p, sinJutrip: false } : p)) }); return true })()`)

        console.log(' 2. PEPE')
        await soy('pepe')
        const q = await aloj()
        debe(/¿Te alojas en el mismo sitio que ERIC\?/.test(q) && /Hotel Nerva · /.test(q) && !/Tu reserva|HX48K2/.test(q) && /Añadir mi alojamiento/.test(q), `lo que ve PEPE: ${q}`)
        if (!aMano) await foto('2_pregunta')
        await clic('[data-pregunta-alojamiento] [data-pregunta-no]')
        await a.esp(1200)
        debe(!(await hay('[data-pregunta-alojamiento]')), '[No]: nada más')
        await soy('yo')
        debe(!(await hay('[data-sin-alojamiento]')), '[No]: a ERIC se le quita la tarjeta')
        await docs('[]')
        await soy('pepe')
        await clic('[data-pregunta-alojamiento] [data-pregunta-si]')
        await a.esp(1200)
        debe(/Ya estás en el alojamiento de ERIC/.test(await aviso()) && /Poner lo que te costó/.test(await aviso()) && !/Deshacer/.test(await aviso()), `[Sí]: ${await aviso()}`)
        debe((await hay('[data-blk="aloj"] [data-alojamiento-clave]')) && /Tu reserva/.test(await aloj()), 'y ya ve la reserva')

        console.log(' 2b. PEPE en otro hotel')
        await docs(`[{ tipo: 'alojamiento', refId: 'suyo', clave: 'pepe', subidoPor: 'pepe', para: [], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { hotel: { nombre: 'Hotel Roma', entrada: ${JSON.stringify(f.ini)}, salida: ${JSON.stringify(f.fin)} } } }]`)
        await a.esp(1200)
        const suyo = await aloj()
        debe(/Hotel Roma/.test(suyo) && /en otro sitio · Hotel Nerva/.test(suyo) && !/HX48K2|mismo sitio/.test(suyo), `en el suyo: ${suyo}`)
        await soy('yo')
        const mio = await aloj()
        debe(/Se aloja en otro sitio · Hotel Roma/.test(mio) && !(await hay('[data-sin-alojamiento]')), `bajo el mío: ${mio}`)
        if (!aMano) await foto('2b_otro_sitio')
        await docs('[]')

        console.log(' 2c. PEPE pone el suyo a mano, y «Se aloja aquí»')
        await docs('[]')
        await soy('pepe')
        await clic('[data-pregunta-alojamiento] [data-pregunta-no]')
        await a.esp(900)
        await docs('[]')
        await a.esp(600)
        await clic('[data-blk="aloj"] [data-anadir-alojamiento]')
        await a.esp(1800)
        const hp = await dialogo()
        debe(/Tu alojamiento/i.test(hp) && !/¿Quién se aloja aquí\?|¿Quién lo ha pagado\?/.test(hp), `la hoja de PEPE, sin preguntas de grupo: ${hp.slice(0, 200)}`)
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const i = [...d.querySelectorAll('input[type=text], input:not([type])')][0]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Hostal Sole'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(500)
        await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('button')].find((b) => /Guardar el alojamiento/.test(b.textContent))?.click(); return true })()`)
        await a.esp(1600)
        const pa = await aloj()
        debe((await hay('[data-alojamiento-propio]')) && /Hostal Sole/.test(pa) && /en otro sitio · Hotel Nerva/.test(pa), `PEPE ve el suyo: ${pa}`)
        debe((await ev(`(async () => Object.values(${R}.getState().accommodationSelections).map((x) => x.name))()`)).join() === 'Hotel Nerva', 'el del grupo no cambia')
        await docs('[]')
        await soy('yo')
        await clic('[data-sin-alojamiento] [data-pregunta-si]')
        await a.esp(1200)
        const se = await aloj()
        debe(/PEPE se aloja en Hotel Nerva/.test(await aviso()) && !/Deshacer/.test(await aviso()) && !(await hay('[data-sin-alojamiento]')), `[Se aloja aquí]: ${await aviso()} ${se.slice(0, 120)}`)
        await docs('[]')
        await ev(`(async () => { ${R}.setState({ route: { ...${R}.getState().route, quienVaEn: {} } }); return true })()`)
        await a.esp(600)

        console.log(' 3. «¿Te fuiste antes?»')
        const manana = new Date(Date.parse(f.ini + 'T12:00:00Z') + 86400000).toISOString().slice(0, 10)
        await ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento('extra:t1', { entrada: ${JSON.stringify(manana)}, salida: ${JSON.stringify(f.fin)} }); return true })()`)
        await a.esp(1600)
        await ev(`(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); const i = [...d.querySelectorAll('input[type=text], input:not([type])')][0]; const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, 'Hotel Sole'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(500)
        // Los dos mismos de antes (ERIC y ALI): se desmarca PEPE.
        await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('[data-para-quien-cuadrados] [aria-pressed="true"]')].find((x) => /pepe/i.test(x.innerText))?.click(); return true })()`)
        await a.esp(400)
        await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('button')].find((b) => /Guardar el alojamiento/.test(b.textContent))?.click(); return true })()`)
        await a.esp(1600)
        const fue = await dialogo()
        debe(/¿Te fuiste antes\?/.test(fue) && /Ya tienes el Hotel Nerva esas noches/.test(fue) && /Sí, salí el \d+/.test(fue) && /No, tengo los dos/.test(fue), `la hoja: ${fue}`)
        if (!aMano) await foto('3_te_fuiste')
        await clic('[data-acortar-si]')
        await a.esp(900)
        debe(/Hotel Nerva acortado al \d+/.test(await aviso()) && /Deshacer/.test(await aviso()), `el aviso: ${await aviso()}`)
        const nerva = await ev(`${R}.getState().accommodationSelections[${JSON.stringify(f.d1)}]`)
        debe(nerva.estancia?.salida === manana && nerva.precio.amount === 360, `se acorta solo el viejo: ${JSON.stringify(nerva.estancia)}`)

        console.log(' 4. El coche')
        const cc = await texto('[data-blk="coche"] [data-fila-con-documento]')
        debe(/Tu reserva/.test(cc) && (await ev(`document.querySelector('[data-blk="coche"] [data-fila-con-documento] [data-caras-pequenas]')?.getAttribute('data-caras-pequenas')`)) === '3', `la fila del coche: ${cc}`)
        await clic('[data-blk="coche"] [data-alojamiento-fila] button')
        await a.esp(900)
        const c2 = await coche()
        debe(/Recogida/.test(c2) && /Devolución/.test(c2) && /Puerto/.test(c2) && /Localizador/.test(c2) && !/EN ESTE COCHE|Más datos|Compañía/.test(c2), `un desplegable: ${c2}`)
        if (!aMano) await foto('4_coche')
        await ev(`(async () => { ${R}.getState().setCuentasEntre('coche', ['yo', 'ali']); return true })()`)
        await soy('pepe')
        debe(!(await hay('[data-blk="coche"] [data-coche-tarjeta]')), 'PEPE no ve un coche en el que no va')
        debe(!/Aún no tiene coche|mismo coche/.test(await coche()), 'sin tarjetas de «no tiene coche»')
        await soy('yo')
        console.log(' 4b. Segundo coche y «¿Lo devolviste antes?»')
        await ev(`(async () => { ${R}.getState().setCuentasEntre('coche', ['yo']); return true })()`)
        await a.esp(500)
        await clic('[data-anadir-una-reserva]')
        await a.esp(900)
        await clic('[data-casilla-anadir="coche"]')
        await a.esp(1500)
        debe(await hay('[data-reserva-coche-guardar]'), 'la hoja del segundo coche')
        const m2 = await marcados()
        debe(m2.length === 2 && !m2.some((m) => /eric/i.test(m)), `marcados solo quienes no van en ningún coche: ${JSON.stringify(m2)}`)
        debe(/¿Quién va en este coche\?/.test(await dialogo()) && /¿Cuánto ha costado/.test(await dialogo()), 'las preguntas del coche')
        // Se marca ERIC también: queda en dos coches que se pisan.
        await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('[data-para-quien-cuadrados] [aria-pressed="false"], [data-para-quien-cuadrados] [aria-checked="false"]')].find((x) => /eric/i.test(x.innerText))?.click(); return true })()`)
        await ev(`(() => { document.querySelectorAll('[data-reserva-coche-fecha="fechaRecogida"] [data-dia-cuadrado]')[1]?.click(); return true })()`)
        await a.esp(400)
        await ev(`(() => { [...document.querySelectorAll('[data-reserva-coche-fecha="fechaDevolucion"] [data-dia-cuadrado]')].pop()?.click(); return true })()`)
        for (const h of ['horaRecogida', 'horaDevolucion']) {
          await clic(`[data-reserva-coche-hora="${h}"] [data-campo-de-hora]`)
          await a.esp(700)
          await clic('[data-hoja-de-hora-guardar]')
          
          await a.esp(500)
        }
        await escribir('[data-reserva-coche-campo="lugarRecogida"]', 'Puerto')
        await escribir('[data-reserva-coche-campo="lugarDevolucion"]', 'Puerto')
        await a.esp(500)
        await clic('[data-reserva-coche-guardar]')
        await a.esp(1800)
        const lo = await dialogo()
        debe(/¿Lo devolviste antes\?/.test(lo) && /Ya tienes el coche de Cicar esos días/.test(lo) && /Sí, el \d+/.test(lo), `la hoja: ${lo}`)
        if (!aMano) await foto('4b_devolviste')
        await clic('[data-acortar-si]')
        await a.esp(900)
        debe(/Cicar acortado al \d+/.test(await aviso()), `el aviso: ${await aviso()}`)
        const c1 = await ev(`(async () => { const s = ${R}.getState(); return [s.rentalVehicleBooking.endDate, s.otrosCoches[0]?.startDate] })()`)
        debe(c1[0] === c1[1], `se acorta el primero: ${JSON.stringify(c1)}`)
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV120d: 0 fallos' : `pruebaV120d: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)
