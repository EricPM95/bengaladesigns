// (V130i) node scripts/destino/pruebaV130i.mjs — una sola «Cuenta común», «¿Cómo lleváis el dinero?» (todo junto, cada uno lo suyo, por parejas), la fila de Personas del viaje y las categorías.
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

// La migración 0120 en un Postgres de verdad: la función VIGENTE y la columna nueva.
{
  console.log('La migración 0120')
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0063|0064|0067|0105|0120)_/, alFallar: (m) => debe(false, m) })
  await bd.db.exec('reset role')
  await bd.db.exec(fs.readFileSync('supabase/migrations/0120_una_sola_cuenta_comun.sql', 'utf8'))
  const f = (await bd.db.query(fs.readFileSync('docs/dias/COMPROBAR_0120.sql', 'utf8'))).rows[0]
  debe(Object.values(f).join(' | ') === 'cada_uno | cada_uno | 1 | 0', 'COMPROBAR_0120 (y se puede pegar dos veces): ' + Object.values(f).join(' | '))
  // La 0122, encima: pareja y familia vuelven a esconder lo «Solo para mí».
  const sql0122 = fs.readFileSync('supabase/migrations/0122_solo_para_mi_sigue_oculto.sql', 'utf8')
  await bd.db.exec(sql0122)
  await bd.db.exec(sql0122)
  const g = (await bd.db.query(fs.readFileSync('docs/dias/COMPROBAR_0122.sql', 'utf8'))).rows[0]
  debe(Object.values(g).join(' | ') === 'conjunta | cada_uno | 0', 'COMPROBAR_0122 (y se puede pegar dos veces): ' + Object.values(g).join(' | '))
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
    // La ruta de prueba es de hoy: si sale la propuesta de HOY, se cierra antes de la foto.
    if (await ev("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((e) => e.textContent.trim() === 'Dejarlo como está'); if (!b) return false; b.click(); return true })()")) await a.esp(900)
    await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 82)
  }
  const pantalla = () => texto('[aria-labelledby="titulo-presupuesto"]')
  const montar = (aMano) => ev(`(async () => {
    const st = ${R}; const r = JSON.parse(window.__base)
    const { supabase } = await import('/src/lib/supabaseClient.ts')
    const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
    if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
    window.__pagos = []; window.__nuevos = []
    const g = await import('/src/store/useGastosCompartidos.ts')
    const todos = ['eric', 'ali', 'pepe', 'marta', 'leo']
    const cena = { id: 'cena', tripId: r.id, autorId: 'ali', nombre: 'Cena en Teguise', precio: { amount: 100, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: ['ali'], entre: todos, decididoPor: null, creadoEn: '2026-12-01' }
    const solo = { id: 'solo', tripId: r.id, autorId: 'eric', nombre: 'Cena grupo', precio: { amount: 10, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: ['eric'], entre: ['eric'], decididoPor: null, creadoEn: '2026-12-02' }
    g.usarBackendDeGastos({
      yo: async () => 'eric',
      cargar: async () => ({ gastos: [cena, ...(window.__conSolo ? [solo] : []), ...(window.__mio ? [{ id: 'mio', tripId: r.id, autorId: 'eric', nombre: 'Regalo para mamá', precio: { amount: 30, currency: 'EUR' }, ambito: 'mio', estado: 'aceptado', pagadoPor: ['eric'], entre: [], categoria: 'compras', decididoPor: null, creadoEn: '2026-12-03' }] : [])], pagos: [...window.__pagos], exMiembros: [], disponible: true, cuentas: true }),
      marcarPago: async (p) => { window.__pagos.push({ id: 'p' + window.__pagos.length, deudorId: p.deudorId, acreedorId: p.acreedorId, centimos: Math.round(p.importe.amount * 100), marcadoPor: 'eric', fecha: '2026-12-01' }); return null },
      deshacerPago: async () => null, anadir: async (x) => { window.__nuevos.push(x); return null }, editar: async () => null, decidir: async () => null, quitar: async () => null, escuchar: () => () => undefined,
    })
    const importe = (amount) => ({ amount, currency: 'EUR' })
    st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'friends' }, cuentasEntre: undefined, pagadoPorDe: undefined, gastosExtras: [], personasSinJutrip: [], salieron: undefined, pagoCompartido: undefined, arrivalPrecio: importe(240), departurePrecio: undefined }, rentalVehicleBooking: { provider: '', precio: importe(200) }, otrosCoches: [], reservations: [], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, esimPrecios: {}, screen: 'route' })
    ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
    const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
    v.getState().poner({ tripId: r.id, gente: todos.map((id) => ({ id, nombre: id, inicial: id[0].toUpperCase(), foto: null, esAdmin: id === 'eric', permiso: id === 'eric' ? 'admin' : 'editar', esYo: id === 'eric', personaId: null, ...(id === 'leo' ? { edad: 8 } : {}) })) })
    await g.useGastosCompartidos.getState().cargar(r.id)
    g.useGastosCompartidos.setState({ yoId: 'eric' })
    const ui = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState()
    ui.abrir(); ui.ponerPestana('mia')
    return true })()`)
  const pestana = async (id) => { await toca(`[data-pestana-cuenta="${id}"]`) }
  const sinMiNombre = (t, donde) => debe(!/Pag(ó|aron) ERIC|ERIC (debe|te debe)|a ERIC|A ERIC|Parte de ERIC/.test(t), `${donde}: no nombra a quien mira`)
  try {
    for (const aMano of [false, true]) {
      const F = aMano ? 'amano' : 'ruta'
      console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
      const ruta = (cambios) => ev(`(async () => { const st = ${R}; st.setState((x) => ({ route: { ...x.route, ...(${JSON.stringify(cambios)}) } })); return true })()`)
      const poner = async (quienes) => {
        await ev(`(async () => {
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          const r = ${R}.getState().route
          v.getState().poner({ tripId: r.id, gente: ${JSON.stringify(quienes)}.map((id) => ({ id, nombre: id, inicial: id[0].toUpperCase(), foto: null, esAdmin: id === 'eric', permiso: id === 'eric' ? 'admin' : 'editar', esYo: id === 'eric', personaId: null, ...(id === 'leo' ? { edad: 8 } : {}) })) })
          return true })()`)
        await a.esp(700)
      }
      const modo = () => ev(`(async () => ${R}.getState().route.modoDinero ?? 'sin contestar')()`)
      const cerrarTodo = () => ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
      const abrir = async (pestanaId = 'comun') => { await ev(`(async () => { const u = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); u.abrir(); u.ponerPestana('${pestanaId}'); return true })()`); await a.esp(1500) }
      await ev('(window.__conSolo = false, true)')
      // ── Amigos: no sale sola; «Cada uno lo suyo» ──
      await montar(aMano)
      await a.esp(2500)
      debe((await cuenta('[data-hoja-dinero]')) === 0, 'con amigos la pregunta no sale sola')
      await pestana('comun')
      let t = await pantalla()
      debe(/Cuenta común/i.test(t) && !/Cuenta del grupo|Cuenta conjunta/i.test(t), `se llama «Cuenta común»: ${t.slice(0, 160)}`)
      debe(/Cada uno lo suyo/.test(await texto('[data-pastilla-modo]')), 'pastilla «Cada uno lo suyo»')
      debe(/¿Quién debe a quién\?/.test(t), 'con deudas')
      await foto(`${F}_suyo_comun`)
      // ── La pastilla abre la pregunta: tres tarjetas con 4 adultos ──
      await toca('[data-pastilla-modo]')
      debe((await cuenta('[data-modo-dinero]')) === 3 && (await cuenta('[data-hoja-dinero="modo"] [aria-label="Cerrar"]')) === 1, `tres modos y se puede cerrar: ${await texto('[data-hoja-dinero="modo"]')}`)
      await foto(`${F}_11_pregunta`)
      // ── Todo junto ──
      await toca('[data-modo-dinero="junto"]')
      debe((await modo()) === 'junto', 'guardado en el viaje')
      t = await pantalla()
      debe(!/¿Quién debe a quién|Pagaste tú|Pagó ALI|entre 4/.test(t) && (await texto('[data-importe-arriba]')).includes('540'), `sin deudas ni pastillas, el mismo total: ${t.slice(0, 300)}`)
      await foto(`${F}_8_junto_comun`)
      await toca('[aria-labelledby="titulo-presupuesto"] [data-anadir-gasto]')
      let h = await texto('[aria-labelledby="hoja-anadir-gasto"]')
      debe(/Añadir a la cuenta común/.test(h) && !/¿Para quién es|¿Quién lo ha pagado|cada uno/i.test(h), `hoja de «Todo junto»: nombre, precio y categoría: ${h}`)
      debe((await cuenta('[aria-labelledby="hoja-anadir-gasto"] [data-categoria]')) === 6, '(V130l) seis categorías')
      await foto(`${F}_9_junto_hoja`)
      await ev(`(() => { const ponerValor = (i, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })) }; const d = document.querySelector('[aria-labelledby="hoja-anadir-gasto"]'); const e = d.querySelectorAll('input'); ponerValor(e[0], 'Cena del puerto'); ponerValor(d.querySelector('input[placeholder="0"]'), '40'); return true })()`)
      await a.esp(900)
      await toca('[data-gasto-enviar]')
      const nuevo = JSON.parse(await ev('JSON.stringify(window.__nuevos.at(-1) ?? null)'))
      debe(nuevo?.categoria === 'comida' && nuevo?.pagadoPor?.join() === 'eric', 'se guarda con su categoría y con quién lo apunta como quien paga: ' + JSON.stringify(nuevo))
      await pestana('mia')
      t = await pantalla()
      debe(/Todo lo que pongas aquí solo lo verás tú/.test(t) && !/enteros en la Cuenta común/.test(t), `(V130l) Mi cuenta de «Todo junto»: ${t.slice(0, 300)}`)
      debe((await cuenta('[data-grupo="ruta"]')) === 0 && !/Te deben|tu parte/i.test(t), 'sin «Ruta», ni «Te deben»')
      await foto(`${F}_13_junto_mia`)
      // Pantalla 13: con un gasto apuntado con el candado.
      const recargar = () => ev(`(async () => { const g = await import('/src/store/useGastosCompartidos.ts'); await g.useGastosCompartidos.getState().cargar(${R}.getState().route.id); g.useGastosCompartidos.setState({ yoId: 'eric' }); return true })()`)
      await ev('(window.__mio = true, true)'); await recargar(); await a.esp(1200)
      t = await pantalla()
      debe(/Regalo para mamá/.test(t) && (await texto('[data-importe-arriba]')).includes('30') && /Compras/.test(t) && !/solo tuyo/.test(t), `«Solo lo tuyo» con un regalo: ${t.slice(0, 260)}`)
      await foto(`${F}_13b_junto_mia_con_gasto`)
      await pestana('comun')
      debe(!/Regalo para mamá/.test(await pantalla()) && (await texto('[data-importe-arriba]')).includes('540'), 'lo del candado no entra en la Cuenta común')
      await pestana('mia')
      await ev('(window.__mio = false, true)'); await recargar(); await a.esp(900)
      // ── De vuelta a «Cada uno lo suyo»: quién pagó sigue ahí ──
      await ruta({ modoDinero: 'suyo' })
      await a.esp(900)
      await pestana('comun')
      t = await pantalla()
      debe(/Pagaste tú/.test(t) && /Pagó ALI/.test(t) && (await cuenta('[data-tarjeta-cuentas]')) === 1, 'vuelven las deudas y quién pagó')
      // ── Por parejas ──
      await toca('[data-pastilla-modo]')
      await toca('[data-modo-dinero="parejas"]')
      h = await texto('[data-hoja-dinero="parejas"]')
      debe((await cuenta('[data-fila-pareja]')) === 2 && /TÚ/.test(h), `dos parejas de entrada: ${h}`)
      await foto(`${F}_12_parejas`)
      await toca('[data-pareja-persona="eric"]')
      h = await texto('[data-hoja-dinero="con-quien"]')
      debe(/¿Con quién vas\?/.test(h) && /Sin pareja/.test(h) && /con MARTA|con PEPE/.test(h), `con quién: ${h}`)
      await foto(`${F}_12c_conquien`)
      await toca('[data-con-quien=""]')
      await toca('[data-con-quien-listo]')
      h = await texto('[data-hoja-dinero="parejas"]')
      debe(/Sin pareja/.test(h) && /Vas sin pareja: pagas solo lo tuyo/.test(h), `sin pareja: ${h}`)
      await foto(`${F}_12e_sola`)
      await toca('[data-pareja-persona="eric"]')
      await toca('[data-con-quien="ali"]')
      await toca('[data-con-quien-listo]')
      await toca('[data-guardar-parejas]')
      const grupos = await ev(`(async () => JSON.stringify(${R}.getState().route.pagoCompartido))()`)
      debe((await modo()) === 'parejas' && /eric/.test(grupos) && JSON.parse(grupos).some((g) => g.includes('eric') && g.includes('ali')) && JSON.parse(grupos).some((g) => g.includes('pepe') && g.includes('marta')), `parejas guardadas: ${grupos}`)
      t = await pantalla()
      debe(/Por parejas/.test(await texto('[data-pastilla-modo]')) && /Os deben|Debéis|os debe/.test(await texto('[data-tarjeta-cuentas]')), `las parejas cuentan como una: ${await texto('[data-tarjeta-cuentas]')}`)
      await pestana('mia')
      t = await pantalla()
      debe(/Lo que os toca a ti y a ALI/.test(t) && /Os deben|Debéis|Estáis en paz/.test(t), `Mi cuenta de la pareja: ${await texto('[data-importe-arriba]')} ${t.slice(0, 200)}`)
      await foto(`${F}_14_parejas_mia`)
      await cerrarTodo()
      await a.esp(800)
      // ── Personas del viaje: la fila «El dinero» ──
      await ev(`(async () => { const u = (await import('/src/store/usePersonasStore.ts')).usePersonasStore.getState(); u.abrir(); return true })()`)
      await a.esp(1500)
      const fila = await texto('[data-fila-dinero]')
      debe(/El dinero/.test(fila) && /Cada pareja paga lo suyo/.test(fila) && !/ERIC/.test(fila), `bloque «El dinero» (V130k): ${fila}`)
      debe(!/Pago compartido/i.test(await texto('[role="dialog"]')), 'sin «Pago compartido»')
      await foto(`${F}_15_personas`)
      debe((await cuenta('[data-tarjeta-dinero]')) === 3, 'una tarjeta por modo')
      await toca('[data-tarjeta-dinero="suyo"]')
      debe(/Te decimos quién debe a quién/.test(await texto('[data-fila-dinero]')), 'el cambio se ve al momento')
      await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.getState().cerrar(); return true })()`)
      await a.esp(900)
      // ── Pareja: sale sola, dos tarjetas, no se cierra sin contestar ──
      await montar(aMano)
      await ruta({ answers: { ...JSON.parse(await ev(`(async () => JSON.stringify(${R}.getState().route.answers))()`)), companion: 'couple' }, modoDinero: null, pagoCompartido: undefined })
      await poner(['eric', 'ali'])
      await abrir('comun')
      debe((await cuenta('[data-hoja-dinero="modo"][data-obligada="1"]')) === 1 && (await cuenta('[data-modo-dinero]')) === 2 && (await cuenta('[data-hoja-dinero] [aria-label="Cerrar"]')) === 0, `pareja: la pregunta, obligada y con dos: ${await texto('[data-hoja-dinero]')}`)
      await foto(`${F}_7_pareja`)
      await toca('[data-modo-dinero="junto"]')
      debe((await cuenta('[data-hoja-dinero]')) === 0 && (await modo()) === 'junto', 'contestada, no vuelve a salir')
      await cerrarTodo(); await a.esp(700); await abrir('comun')
      debe((await cuenta('[data-hoja-dinero]')) === 0, 'una vez por viaje')
      await cerrarTodo(); await a.esp(700)
      // ── Familia: 2 adultos y un niño, dos tarjetas; 4 adultos, tres ──
      await ruta({ answers: { ...JSON.parse(await ev(`(async () => JSON.stringify(${R}.getState().route.answers))()`)), companion: 'family' }, modoDinero: null })
      await poner(['eric', 'ali', 'leo'])
      await abrir('comun')
      debe((await cuenta('[data-modo-dinero]')) === 2 && !/LEO/i.test(await texto('[data-hoja-dinero]')), 'familia con niño: dos tarjetas, el niño no entra')
      await cerrarTodo(); await a.esp(700)
      await poner(['eric', 'ali', 'pepe', 'marta', 'leo'])
      await abrir('comun')
      debe((await cuenta('[data-modo-dinero]')) === 3 && /\+1/.test(await texto('[data-hoja-dinero]')), `familia de 4 adultos: tres y «+1»: ${await texto('[data-hoja-dinero]')}`)
      await cerrarTodo(); await a.esp(700)
    }
  } finally {
    await a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
