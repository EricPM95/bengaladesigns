// (V130l) node scripts/destino/pruebaV130l.mjs — el presupuesto nuevo: gastos por tipo, filtros por día, «Has pagado / Te toca», «¿Quién debe a quién?» y la hoja de añadir.
// Roma y Lanzarote, nuestra ruta y «la hago yo». Necesita APP_URL. Nada toca Supabase. `CAPTURAS=carpeta` deja fotos.
import fs from 'node:fs'
import { abrirViaje, R } from './_montajeV84.mjs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).replace(/\s+/g, ' ').slice(0, 320)}`)
}
const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })

// La migración 0121 en un Postgres de verdad.
{
  console.log('La migración 0121')
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0063|0064|0067|0105|0120|0121)_/, alFallar: (m) => debe(false, m) })
  await bd.db.exec('reset role')
  await bd.db.exec(fs.readFileSync('supabase/migrations/0121_dia_y_entradas_de_cada_gasto.sql', 'utf8'))
  const c = (await bd.db.query("select count(*)::int as n from information_schema.columns where table_name = 'trip_gastos' and column_name in ('dia','categoria')")).rows[0]
  const k = (await bd.db.query("select pg_get_constraintdef(oid) as d from pg_constraint where conname = 'trip_gastos_categoria_check'")).rows[0]
  debe(c.n === 2 && /entradas/.test(k.d), `columnas dia y categoria, con «entradas» (se puede pegar dos veces): ${c.n}`)
  await bd.db.close?.()
}

for (const lanza of [false, true]) {
  const NOM = lanza ? 'Lanzarote' : 'Roma'
  const { a, ev } = await abrirViaje(lanza)
  const texto = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? 'NO ESTA').replace(/\\s+/g, ' ')`)
  const cuenta = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
  const toca = async (sel) => {
    const ok = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.click(); return true })()`)
    await a.esp(1100)
    return ok
  }
  const foto = async (x) => {
    if (!CAPTURAS) return
    // Solo para la foto: fuera las ventanas que no son del presupuesto (fiestas, resumen del viaje…).
    await ev(`(() => { for (const d of document.querySelectorAll('[role=dialog]')) if (!d.matches('[aria-labelledby="titulo-presupuesto"], [aria-labelledby="hoja-anadir-gasto"]')) d.style.visibility = 'hidden'; return true })()`)
    await a.esp(300)
    await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 82)
  }
  const P = '[aria-labelledby="titulo-presupuesto"]'
  const H = '[aria-labelledby="hoja-anadir-gasto"]'
  const pantalla = () => texto(P)
  const arriba = () => texto('[data-importe-arriba]')
  // Un viaje de 4 días que empezó ayer: hoy es el segundo día.
  const montar = ({ aMano, gente = ['eric', 'ali'], companion = 'couple', modo = 'suyo' }) => ev(`(async () => {
    const st = ${R}; const r = JSON.parse(window.__base); st.getState().setDevSimulatedTodayIso(null)
    const { supabase } = await import('/src/lib/supabaseClient.ts')
    const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
    if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
    const iso = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }
    window.__iso = iso
    window.__nuevos = []
    const g = await import('/src/store/useGastosCompartidos.ts')
    const todos = ${JSON.stringify(gente)}
    const e = (id, autor, nombre, amount, categoria, dia, ambito = 'grupo', entre = todos) => ({ id, tripId: r.id, autorId: autor, nombre, precio: { amount, currency: 'EUR' }, ambito, estado: 'aceptado', pagadoPor: ambito === 'mio' ? [] : [autor], entre: ambito === 'mio' ? [] : entre, categoria, dia, decididoPor: null, creadoEn: new Date().toISOString() })
    g.usarBackendDeGastos({
      yo: async () => 'eric',
      cargar: async () => ({ gastos: todos.length > 1 ? [e('taxi', 'eric', 'Taxi al hotel', 40, 'transporte', iso(-1)), e('cena', 'eric', 'Cena en el puerto', 10, 'comida', iso(-1)), e('helado', 'ali', 'Helado', 8, 'comida', iso(0)), e('mio', 'eric', 'Regalo para mamá', 30, 'compras', iso(0), 'mio')] : [], pagos: [], exMiembros: [], disponible: true, cuentas: true }),
      anadir: async (x) => { window.__nuevos.push(x); return null }, editar: async () => null, decidir: async () => null, quitar: async () => null, marcarPago: async () => null, deshacerPago: async () => null, escuchar: () => () => undefined,
    })
    const eur = (amount) => ({ amount, currency: 'EUR' })
    const dia1 = r.days[0].id
    const res = (id, kind, name, amount) => ({ id, kind, refId: id, name, placeNames: [], dateIso: iso(0), dayNumber: 2, time: '10:00', precio: eur(amount), paraQuien: todos.length > 1 ? todos : null })
    st.setState({
      route: { ...r, ${aMano ? "planMode: 'manual'," : ''} modoDinero: ${JSON.stringify(modo)}, answers: { ...r.answers, companion: ${JSON.stringify(companion)}, dateRange: { start: iso(-1), end: iso(2) } }, cuentasEntre: undefined, pagadoPorDe: undefined, gastosExtras: [], personasSinJutrip: [], salieron: undefined, pagoCompartido: undefined, diaDelGasto: undefined, arrivalPrecio: eur(240), departurePrecio: undefined },
      rentalVehicleBooking: { provider: '', precio: eur(100) }, otrosCoches: [], transportBookings: {}, insuranceBooking: null, esimPrecios: {}, screen: 'route',
      accommodationSelections: { [dia1]: { name: 'Hotel Prueba', price: eur(100), precio: eur(100) } },
      reservations: [res('col', 'entrada', 'Entrada grande', 36), res('exc', 'excursion', 'Excursión', 50), res('fer', 'ferry', 'Ferry', 12), res('otr', 'otra', 'Consigna', 6)],
    })
    ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
    const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
    v.getState().poner({ tripId: r.id, gente: todos.map((id) => ({ id, nombre: id, inicial: id[0].toUpperCase(), foto: null, esAdmin: id === 'eric', permiso: id === 'eric' ? 'admin' : 'editar', esYo: id === 'eric', personaId: null, ...(id === 'leo' ? { edad: 8 } : {}) })) })
    await g.useGastosCompartidos.getState().cargar(r.id)
    g.useGastosCompartidos.setState({ yoId: 'eric' })
    return true })()`)
  const abrir = async (p = 'comun') => { await ev(`(async () => { const u = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); u.abrir(); u.ponerPestana('${p}'); return true })()`); await a.esp(1500) }
  const cerrar = async () => { await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`); await a.esp(800) }
  const pestana = (id) => toca(`[data-pestana-cuenta="${id}"]`)
  const grupos = () => ev(`[...document.querySelectorAll('${P} [data-grupo]')].map((s) => s.getAttribute('data-grupo') + ':' + [...s.querySelectorAll('[data-linea-presupuesto]')].map((l) => l.getAttribute('data-linea-presupuesto')).join('+')).join(' | ')`)
  try {
    for (const aMano of [false, true]) {
      const F = aMano ? 'amano' : 'ruta'
      console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
      // ── Cuenta común ──
      await montar({ aMano })
      await abrir('comun')
      let t = await pantalla()
      let g = await grupos()
      debe(/^transporte:/.test(g) && /alojamiento:Hotel Prueba/.test(g) && /entradas:[^|]*Entrada grande/.test(g) && /entradas:[^|]*Excursión/.test(g) && /transporte:[^|]*Ferry/.test(g) && /extras:Consigna/.test(g) && /comida:/.test(g), `cada tipo en su categoría: ${g}`)
      debe(!/compras:/.test(g) && !/Regalo para mamá/.test(t), 'lo privado no sale en la común')
      debe(!/\bRuta\b|Extras de la ruta/.test(t) && (await cuenta('[data-grupo="ruta"]')) === 0, 'sin los bloques «Ruta» y «Extras»')
      debe(/Gasto total del viaje/.test(t) && !/Has pagado|Te toca|Has adelantado|Tu parte del viaje/.test(await texto('[data-tarjeta-total]')), `la tarjeta: ${await texto('[data-tarjeta-total]')}`)
      debe((await arriba()).includes('602'), `total 602 €: ${await arriba()}`)
      debe(/Pagaste tú/.test(t) && /Pagó ALI/.test(t) && !/Pagó ERIC/.test(t) && /Tu parte/.test(t) && (await cuenta(`${P} [data-linea-para="2"]`)) > 0, 'cada gasto: quién pagó, para quién y mi parte')
      debe((await cuenta('[data-leyenda]')) === 0 && /Por categorías · 5/.test(t), `«Por categorías» plegado: ${await texto('[data-por-categorias]')}`)
      await foto(`${F}_16_comun`)
      await toca('[data-por-categorias]')
      debe((await cuenta('[data-leyenda-item]')) === 5, 'al tocarlo, las cinco')
      await toca('[data-por-categorias]')
      // ── Filtros por día ──
      debe((await cuenta('[data-tira-dias="filtro"] [data-dia-gasto]')) === 6, '«Todo», «Antes» y 4 días')
      const debajo = await ev(`[...document.querySelectorAll('[data-tira-dias="filtro"] [data-dia-gasto]')].map((b) => b.querySelector('[data-dia-debajo]')?.textContent).join(' / ')`)
      debe(/^602 € \/ .* \/ 50 € \/ 8 € \/ — \/ —$/.test(debajo), `lo gastado cada día: ${debajo}`)
      const ayer = await ev('window.__iso(-1)')
      await toca(`[data-tira-dias="filtro"] [data-dia-gasto="${ayer}"]`)
      g = await grupos()
      debe(/Taxi al hotel/.test(g) && /Cena en el puerto/.test(g) && !/Helado|Hotel Prueba/.test(g) && /2 gastos/.test(await texto('[data-cuantos-gastos]')), `solo los de ese día: ${g} · ${await texto('[data-cuantos-gastos]')}`)
      await foto(`${F}_16c_dia`)
      await toca('[data-tira-dias="filtro"] [data-dia-gasto="antes"]')
      debe(/Hotel Prueba/.test(await grupos()) && !/Taxi/.test(await grupos()), '«Antes»: lo de las reservas puestas antes')
      await toca('[data-tira-dias="filtro"] [data-dia-gasto="todo"]')
      // ── ¿Quién debe a quién? ──
      debe((await cuenta('[data-tarjeta-cuentas]')) === 1 && /¿Quién debe a quién\?/.test(await texto('[data-tarjeta-cuentas]')), `la fila: ${await texto('[data-tarjeta-cuentas]')}`)
      // ── Mi cuenta ──
      await pestana('mia')
      t = await pantalla()
      debe(/Tu coste del viaje/.test(t) && /Has pagado/.test(t) && /Pendiente de pagar/.test(t) && (await cuenta('[data-tarjeta-cuentas]')) === 1, `la tarjeta de Mi cuenta: ${await texto('[data-tarjeta-total]')}`)
      debe(/Regalo para mamá/.test(t) && /Solo lo ves tú/.test(t) && (await cuenta(`${P} [data-candado-gasto]`)) === 1 && / de 100/.test(t), `lo privado con candado y «de X»: ${await grupos()}`)
      debe((await arriba()).includes('331'), `301 de lo común y 30 míos: ${await arriba()}`)
      await foto(`${F}_17_mia`)
      // ── Todo junto ──
      await pestana('comun')
      await ev(`(async () => { const st = ${R}; st.setState((x) => ({ route: { ...x.route, modoDinero: 'junto' } })); return true })()`)
      await a.esp(1000)
      t = await pantalla()
      debe(!/Has pagado|Te toca|¿Quién debe|Pagaste tú|Pagó ALI|Tu parte/.test(t) && (await cuenta('[data-tarjeta-cuentas]')) === 0 && /Antes del viaje/.test(t) && (await cuenta(`${P} [data-gasto-dia]`)) > 3, `todo junto, con el día de cada gasto: ${t.slice(0, 300)}`)
      await foto(`${F}_18_junto`)
      await pestana('mia')
      t = await pantalla()
      debe(/Todo lo que pongas aquí solo lo verás tú/.test(t) && !/Lo lleváis todo junto/.test(t) && /Regalo para mamá/.test(t), 'Mi cuenta de «Todo junto», sin el texto gris de debajo')
      await cerrar()
      // ── La hoja de añadir ──
      await montar({ aMano })
      await abrir('comun')
      await toca(`${P} [data-anadir-gasto]`)
      let h = await texto(H)
      const orden = await ev(`(() => { const d = document.querySelector('${H}'); const x = ['[data-gasto-nombre]', 'input[placeholder="0"]', '[data-gasto-cuando]', '[data-categorias]', '[data-para-quien-cuadrados]', '[data-quien-lo-ha-pagado]', '[data-gasto-enviar]'].map((s) => d.querySelector(s)); return x.every(Boolean) && x.every((e, i) => i === 0 || (x[i - 1].compareDocumentPosition(e) & 4)) })()`)
      debe(orden, `el orden de la hoja: ${h}`)
      debe((await cuenta(`${H} [data-categoria]`)) === 6 && /Entradas/.test(h) && !/Va a la cuenta|Va a Mi cuenta/.test(h) && /Lo ve todo el grupo/.test(h) && /HOY/.test(h), `seis categorías, «HOY» y sin la etiqueta: ${h}`)
      const hoy = await ev('window.__iso(0)')
      debe((await cuenta(`${H} [data-dia-gasto="${hoy}"][aria-pressed="true"]`)) === 1 && (await cuenta(`${H} [data-dia-gasto="todo"]`)) === 0, 'hoy marcado, sin «Todo»')
      await ev(`(() => { const poner = (i, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })) }; const d = document.querySelector('${H}'); poner(d.querySelector('[data-gasto-nombre]'), 'Visita'); poner(d.querySelector('input[placeholder="0"]'), '20'); return true })()`)
      await a.esp(700)
      await toca(`${H} [data-categoria="entradas"]`)
      await toca(`${H} [data-dia-gasto="antes"]`)
      await foto(`${F}_20_hoja`)
      await toca('[data-gasto-enviar]')
      const nuevo = JSON.parse(await ev('JSON.stringify(window.__nuevos.at(-1) ?? null)'))
      debe(nuevo?.categoria === 'entradas' && nuevo?.dia === 'antes' && nuevo?.pagadoPor?.join() === 'eric', 'se guarda con categoría, día y quién paga: ' + JSON.stringify(nuevo))
      await cerrar()
      // ── Una reserva puesta durante el viaje es de hoy ──
      const apuntado = await ev(`(async () => { const st = ${R}; st.getState().setLegPrecio('departure', { amount: 50, currency: 'EUR' }); return JSON.stringify(st.getState().route.diaDelGasto) })()`)
      debe(JSON.parse(apuntado ?? '{}').vuelta === hoy, `precio puesto durante el viaje: ${apuntado}`)
      // ── La primera vez, al elegir, «Cuenta común» ──
      await montar({ aMano, modo: null })
      await abrir('mia')
      await toca('[data-modo-dinero="suyo"]')
      debe((await cuenta('[data-pestana-cuenta="comun"][aria-selected="true"]')) === 1, 'al elegir por primera vez, se abre la «Cuenta común»')
      await cerrar()
      // ── Familia (con un niño) en los tres modos y amigos de 3 ──
      for (const [quienes, companion, modo] of [[['eric', 'ali', 'leo'], 'family', 'junto'], [['eric', 'ali', 'leo'], 'family', 'suyo'], [['eric', 'ali', 'pepe', 'marta', 'leo'], 'family', 'parejas'], [['eric', 'ali', 'pepe'], 'friends', 'suyo']]) {
        await montar({ aMano, gente: quienes, companion, modo })
        await abrir('comun')
        t = await pantalla()
        debe((await cuenta(`${P} [data-grupo]`)) >= 4 && (modo === 'junto' ? (await cuenta('[data-tarjeta-cuentas]')) === 0 : (await cuenta('[data-tarjeta-cuentas]')) === 1), `${companion} ${quienes.length} · ${modo}: ${await arriba()} ${await texto('[data-tarjeta-cuentas]')}`)
        await cerrar()
      }
      // ── Viaje solo ──
      await montar({ aMano, gente: ['eric'], companion: 'solo', modo: null })
      await abrir('mia')
      t = await pantalla()
      debe((await cuenta('[data-pestana-cuenta]')) === 0 && (await cuenta('[data-tarjeta-cuentas]')) === 0 && (await cuenta('[data-hoja-dinero]')) === 0 && /Total del viaje/.test(t) && (await cuenta(`${P} [data-grupo]`)) >= 4, `solo: sin pestañas ni deudas: ${t.slice(0, 200)}`)
      await toca(`${P} [data-anadir-gasto]`)
      h = await texto(H)
      debe((await cuenta(`${H} [data-para-quien-cuadrados], ${H} [data-quien-lo-ha-pagado]`)) === 0 && (await cuenta(`${H} [data-categoria]`)) === 6, `hoja de quien viaja solo: ${h}`)
      await ev(`(() => { const poner = (i, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })) }; const d = document.querySelector('${H}'); poner(d.querySelector('[data-gasto-nombre]'), 'Imanes'); poner(d.querySelector('input[placeholder="0"]'), '7'); return true })()`)
      await a.esp(700)
      await toca('[data-gasto-enviar]')
      debe(/compras:Imanes/.test(await grupos()), `el gasto de quien viaja solo: ${await grupos()}`)
      await foto(`${F}_solo`)
      await cerrar()
    }
    // ── Las seis variantes de «¿Quién debe a quién?» ──
    const v = JSON.parse(await ev(`(async () => {
      const { resumenDeDeudas } = await import('/src/lib/resumenDeDeudas.ts')
      const nom = (id) => id.toUpperCase(); const din = (c) => c / 100 + ' €'
      const p = (deudorId, acreedorId, centimos) => ({ deudorId, acreedorId, centimos })
      const casos = [[p('eric', 'ali', 6722)], [p('eric', 'ali', 5000), p('eric', 'pepe', 3722)], [p('ali', 'eric', 6000), p('pepe', 'eric', 3000), p('marta', 'eric', 3000)], [p('eric', 'ali', 2000), p('pepe', 'eric', 1500)], [p('ali', 'pepe', 100), p('marta', 'pepe', 100)], []]
      return JSON.stringify(casos.map((pendientes) => { const r = resumenDeDeudas({ pendientes, grupos: [] }, 'eric', nom, din); return r.variante + ': ' + r.partes.map((x) => x.texto).join(' · ') }))
    })()`))
    const esperado = ['debes: Debes 67.22 € a ALI', 'debes: Debes 87.22 € a 2 personas', 'te-deben: Te deben 120 € · 3 personas', 'ambos: Debes 20 € · Te deben 15 €', 'grupo: Tú estás en paz · 2 pagos pendientes en el grupo', 'en-paz: ']
    esperado.forEach((e, i) => debe(v[i] === e, `variante ${i + 1}: ${v[i]}`))
  } finally {
    await a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
