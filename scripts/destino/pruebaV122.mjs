// (V122) Las respuestas a las dudas de la V120d a la V121b, y la papelera del hotel y del coche de quien no administra.
//   node scripts/destino/pruebaV122.mjs        → código y las migraciones 0106 y 0107 en un Postgres de verdad (PGlite)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV122.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { prepararSSR } from './_ssr.mjs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('A. El código')
{
  debe(/#F6E7BD 0%/.test(leer('src/components/ui/botonesOro.ts')) && /#F6E7BD 0%/.test(leer('src/index.css')), '§3: el primer tono de Design en los botones')
  debe(/--dorado-pestana: linear-gradient\(145deg, #f3e2b0, #d2b67a 55%, #b58a2e\)/.test(leer('src/index.css')), '§3: el menú y el avatar, con su dorado de antes')
  const { M } = await prepararSSR('scripts/destino/_v122_entrada.ts', { piezasFalsas: [{ filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' }] })
  const booking = { provider: 'Iati', startDate: '', endDate: '', precio: { amount: 60, currency: 'EUR' } }
  const doc = (datos, para) => ({ tipo: 'seguro', refId: 'suyo', clave: 'ali', subidoPor: 'ali', para, datos })
  const uno = M.gastosDeSeguros([doc({ seguro: booking, para: ['ali', 'pepe'], pagadoPor: ['eric'] }, ['ali', 'pepe', 'eric'])])
  debe(uno.length === 1 && uno[0].pagan.join() === 'eric' && uno[0].entre.join() === 'ali,pepe', `§2: el seguro del invitado, con quién lo pagó y para quién: ${JSON.stringify(uno)}`)
  const solo = M.gastosDeSeguros([doc({ seguro: booking }, ['ali'])])
  debe(solo[0].pagan.join() === 'ali' && solo[0].entre.join() === 'ali', '§2: sin contestar, lo pagó quien lo puso')
  debe(M.gastosDeSeguros([doc({ seguro: { ...booking, precio: undefined } }, ['ali'])]).length === 0, '§2: sin precio, nada')
}

console.log('B. Las migraciones 0106 y 0107 en un Postgres de verdad')
{
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0064|0067|0105|0106|0107)_/, alFallar: (m) => debe(false, m) })
  const q = async (sql, p = []) => (await bd.db.query(sql, p)).rows
  await bd.db.exec('reset role')
  try {
    await bd.db.exec(leer('supabase/migrations/0107_quien_salio_y_le_deben.sql'))
    debe(true, 'la 0107 se puede pegar dos veces')
  } catch (e) {
    debe(false, `la 0107 repetida falla: ${e.message}`)
  }
  const eric = '00000000-0000-4000-8000-000000000001'
  const pepe = '00000000-0000-4000-8000-000000000002'
  const trip = '00000000-0000-4000-8000-0000000000aa'
  for (const [u, nom] of [[eric, 'Eric'], [pepe, 'Pepe']]) {
    await q('insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing', [u, `${nom}@prueba.test`])
    await q('insert into public.travelers (id, nombre) values ($1, $2) on conflict (id) do update set nombre = excluded.nombre', [u, nom])
  }
  await q(`insert into public.trips (id, traveler_id, route) values ($1, $2, '{"destination":"Roma"}'::jsonb)`, [trip, eric])
  const como = async (uid, sql, p = []) => {
    await bd.db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: 'authenticated' })])
    await bd.db.exec('set role authenticated')
    try {
      return (await bd.db.query(sql, p)).rows
    } finally {
      await bd.db.exec('reset role')
    }
  }
  await q('insert into public.trip_members (trip_id, user_id) values ($1, $2)', [trip, pepe])
  await q('delete from public.trip_members where trip_id = $1 and user_id = $2', [trip, pepe])
  const cuentas = JSON.stringify({ destino: 'Roma', deudas: [], me_deben: [{ deudor: eric, nombre: 'ERIC', centimos: 7000 }] })
  await como(eric, 'select public.apuntar_deudas_de_quien_salio($1, $2, $3::jsonb)', [trip, pepe, cuentas])
  const d = await como(pepe, 'select * from public.mis_viajes_donde_me_deben()')
  debe(d.length === 1 && d[0].destino === 'Roma' && d[0].nombre === 'ERIC' && Number(d[0].centimos) === 7000, `§5: PEPE ve lo que le deben: ${JSON.stringify(d)}`)
  debe((await como(eric, 'select * from public.mis_viajes_donde_me_deben()')).length === 0, '§5: nadie más lo ve')
  await como(pepe, 'select public.marcar_cobro_de_viaje_que_deje($1, $2)', [trip, eric])
  const queda = await como(pepe, 'select * from public.mis_viajes_donde_me_deben()')
  debe(queda.every((x) => Number(x.centimos) <= 0), `§5: cobrado, en paz: ${JSON.stringify(queda)}`)
  await como(pepe, 'select public.marcar_cobro_de_viaje_que_deje($1, $2)', [trip, eric])
  debe((await q('select count(*)::int as n from public.trip_pagos where trip_id = $1', [trip]))[0].n === 1, '§5: no se cobra dos veces')
  await bd.db.close?.()
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    const clic = (sel) => a.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].pop(); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true })()`)
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].map((e) => e.innerText).join(' | ')).replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { window.__suelta?.(); for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 500)) } return true })()`)
    const pestana = async (nombre) => {
      await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => new RegExp(${JSON.stringify(nombre)}, 'i').test(x.textContent))?.click(); return true })()`)
      await a.esp(1200)
    }
    const reservas = async () => {
      await pestana('Reservas')
      if (!(await hay('[data-blk="aloj"] [data-alojamiento-clave]'))) { await clic('[data-blk="aloj"] [data-cabecera-bloque]'); await a.esp(1200) }
      if (!(await hay('[data-blk="coche"] [data-coche-tarjeta]'))) { await clic('[data-blk="coche"] [data-cabecera-bloque]'); await a.esp(1200) }
    }
    const montar = (quien, puestoPor, aMano) => ev(`(async () => {
      const st = ${R}; const r = JSON.parse(window.__base)
      const { supabase } = await import('/src/lib/supabaseClient.ts')
      const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
      if (supabase) { supabase.from = () => vacio; supabase.rpc = async (nombre) => nombre === 'mis_viajes_donde_me_deben' ? { data: [{ trip_id: 't', destino: '${NOM}', deudor_id: 'yo', nombre: 'eric', centimos: 7000 }], error: null } : { data: nombre === 'mis_viajes_con_deudas' ? [] : null, error: null } }
      const admin = ${JSON.stringify(quien)} === 'yo'
      if (admin) { sessionStorage.removeItem('trazo:invitado'); sessionStorage.removeItem('trazo:permiso') } else { sessionStorage.setItem('trazo:invitado', '1'); sessionStorage.setItem('trazo:permiso', 'editar') }
      const ini = r.answers.dateRange.start, fin = r.answers.dateRange.end, d1 = r.days[0].id
      const quienPuso = ${JSON.stringify(puestoPor)}
      st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'group' }, cuentasEntre: { ['aloj-' + d1]: ['yo', 'ali', 'pepe'], coche: ['yo', 'ali', 'pepe'] }, quienVaEn: {}, pagadoPorDe: {}, personasSinJutrip: [], salieron: {} }, screen: 'route', reservations: [], otrosCoches: [], accommodationSelections: { [d1]: { id: 'h', name: 'Hotel Nerva', address: 'Via Nazionale 7', lat: null, lng: null, precio: { amount: 360, currency: 'EUR' }, puestoPor: quienPuso } }, rentalVehicleBooking: { id: 'c1', provider: 'Cicar', startDate: ini, endDate: fin, horaRecogida: '10:00', horaDevolucion: '10:00', lugarRecogida: 'Puerto', lugarDevolucion: 'Puerto', precio: { amount: 210, currency: 'EUR' }, puestoPor: quienPuso } })
      ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
      const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
      const p = (id, nombre, esAdmin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin, permiso: esAdmin ? 'admin' : 'editar', esYo: id === ${JSON.stringify(quien)}, personaId: null })
      v.getState().poner({ tripId: r.id, gente: [p('yo', 'eric', true), p('ali', 'ali', false), p('pepe', 'pepe', false)] })
      ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
      st.getState().setActiveDayId(null); st.getState().setMode('explore')
      return true })()`)
    const estado = () => ev(`(async () => { const s = ${R}.getState(); return { hotel: Object.values(s.accommodationSelections).map((x) => x.name), coche: s.rentalVehicleBooking?.provider ?? null, enCoche: s.route.cuentasEntre?.coche ?? null } })()`)
    // (V129b) «Puede editar» también tiene «Para todos»: con más gente sale la pregunta «solo el mío o para todos».
    const quitar = async (sel, cual = 'eliminar-solo-lo-mio') => {
      await clic(sel)
      await a.esp(900)
      await clic(`[data-boton-hoja="${cual}"], [data-eliminar-confirmar]`)
      await a.esp(1500)
    }
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await cerrarTodo()

        console.log(' Papelera: ALI «Puede editar», no puso nada')
        await montar('ali', 'yo', aMano)
        await a.esp(1200)
        await reservas()
        debe((await hay('[data-papelera="alojamiento"]')) && (await hay('[data-papelera="coche-1"]')), 'ALI tiene papelera (para lo suyo)')
        await quitar('[data-papelera="alojamiento"]')
        let e = await estado()
        debe(e.hotel.join() === 'Hotel Nerva', `el hotel sigue para todos: ${JSON.stringify(e.hotel)}`)
        debe(!(await hay('[data-blk="aloj"] [data-papelera="alojamiento"]')), 'y ALI ya no está en él')
        await quitar('[data-papelera="coche-1"]')
        e = await estado()
        debe(e.coche === 'Cicar' && JSON.stringify(e.enCoche) === '["yo","pepe"]', `el coche sigue; ALI sale de él: ${JSON.stringify(e)}`)

        console.log(' Papelera: ALI lo puso ella')
        await montar('ali', 'ali', aMano)
        await a.esp(1200)
        await reservas()
        await quitar('[data-papelera="coche-1"]', 'eliminar-para-todos')
        debe((await estado()).coche === null, 'el coche que puso ella sí lo borra')

        console.log(' Papelera: quien administra')
        await montar('yo', 'ali', aMano)
        await a.esp(1200)
        await reservas()
        await quitar('[data-papelera="alojamiento"]', 'eliminar-para-todos')
        debe((await estado()).hotel.length === 0, 'el administrador sí lo quita')

        console.log(' §4 y §2: las cuentas')
        await montar('yo', 'yo', aMano)
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          st.setState({ route: { ...r, pagadoPorDe: { coche: ['yo'] } } })
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [{ tipo: 'seguro', refId: 'suyo', clave: 'ali', subidoPor: 'ali', para: ['ali', 'yo'], nombre: null, localizador: null, personas: null, codigo: null, actualizado: new Date().toISOString(), datos: { seguro: { provider: 'Iati', startDate: '', endDate: '', precio: { amount: 60, currency: 'EUR' } }, para: ['ali', 'yo'], pagadoPor: ['ali'] } }] })
          ;(await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().abrir()
          return true })()`)
        await a.esp(1800)
        const lineas = await texto('[aria-labelledby="titulo-presupuesto"] [data-linea-presupuesto]')
        debe(/Seguro de viaje 60 € entre 2 Pagó ALI 30 €/.test(lineas), `el seguro de ALI entra en el presupuesto (60 € entre ALI y yo): ${lineas}`)
        await clic('[data-pestana-cuenta]:not([data-pestana-cuenta="mia"])')
        await a.esp(900)
        // (V130h) Una sola fila; las personas, dentro de la lista.
        await clic('[data-tarjeta-cuentas]')
        await a.esp(900)
        const tarjetas = await ev(`[...document.querySelectorAll('[data-debe]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim())`)
        await clic('[data-pantalla-cuentas] [aria-label="Atrás"]')
        await a.esp(700)
        // Hotel 360 y coche 210 entre tres (190 cada uno), menos la mitad del seguro de ALI (30) que le debo.
        debe(tarjetas.length === 2 && /ALI debe 160 €/.test(tarjetas.find((t) => /ALI/.test(t)) ?? '') && /PEPE debe 190 €/.test(tarjetas.find((t) => /PEPE/.test(t)) ?? ''), `una tarjeta por persona: ${JSON.stringify(tarjetas)}`)
        if (!aMano) { await ev(`(() => { document.querySelector('[data-tarjeta-cuentas]')?.scrollIntoView({ block: 'center' }); return true })()`); await a.esp(500); await foto('4_tarjetas') }
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar?.(); return true })()`)
        await a.esp(800)

        console.log(' §5: la tarjeta de quien salió y le deben')
        await ev(`(async () => {
          const url = (s) => performance.getEntriesByType('resource').map((e) => e.name).find((x) => x.includes('/deps/' + s + '.js'))
          const React = (await import(url('react'))).default
          const cliente = await import(url('react-dom_client'))
          const crear = cliente.createRoot ?? cliente.default.createRoot
          const P = (await import('/src/components/perfil/ViajesQueDeje.tsx')).ViajesQueDeje
          const caja = document.body.appendChild(document.createElement('div'))
          caja.style.cssText = 'position:fixed;left:0;right:0;top:80px;z-index:120;padding:0 16px'
          const raiz = crear(caja)
          raiz.render(React.createElement(P))
          window.__suelta = () => { raiz.unmount(); caja.remove(); window.__suelta = null }
          return true })()`)
        await a.esp(1500)
        const t = await texto('[data-viaje-que-deje]')
        debe(new RegExp(`Ya no estás en el viaje a ${NOM}`).test(t) && /ERIC te debe 70/.test(t), `la tarjeta: ${t}`)
        if (!aMano) await foto('5_me_deben')
        await clic('[data-viaje-que-deje]')
        await a.esp(900)
        await clic('[data-ya-esta-pagado]')
        await a.esp(900)
        debe(/Estáis en paz/.test(await texto('[data-deudas-de-un-viaje]')), '«Estáis en paz»')
        await cerrarTodo()
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
