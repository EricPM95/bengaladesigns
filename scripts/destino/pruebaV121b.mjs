// (V121b) Los últimos casos raros: quitar a alguien, bebé en brazos, los nombres de un billete, ida y vuelta, y la vuelta en otro medio.
//   node scripts/destino/pruebaV121b.mjs        → código y la migración 0106 en un Postgres de verdad (PGlite)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV121b.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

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
  debe(!/pagadoTodos/.test(['DineroDeReserva', 'ReservaDelCoche'].map((f) => leer(`src/components/route/reservas/${f}.tsx`)).join('')), '§0: quién paga viene marcado con quien lo sube o añade')
  debe(!fs.existsSync('src/components/route/reservas/HojaAnadirLosDelBillete.tsx') && !/LineaNaranjaDeNombre/.test(leer('src/components/route/reservas/BilletesEnGrupo.tsx')), '§3 y §4: una sola hoja de nombres; sin la línea naranja')
  debe(/Va en brazos/.test(leer('src/components/route/reservas/BilletesEnGrupo.tsx')) && /edad/.test(leer('src/components/route/reservas/SubirBilleteDeOtro.tsx')), '§2: «Va en brazos»')
  debe(/Hemos encontrado la ida y la vuelta/.test(leer('src/components/route/reservas/LlegadaYVuelta.tsx')) && /tramoDelCodigo/.test(leer('src/components/route/reservas/HojaLosBilletes.tsx')), '§5: ida y vuelta de un PDF y tarjetas por su día')
  const modo = leer('src/components/route/reservas/ModoDeLeg.tsx')
  // (V123g) Las chapitas están DENTRO de la hoja; fuera ya no hay «¿Cómo llegas?» ni [Buscar trenes].
  debe(['Avión', 'Tren', 'Bus', 'Otro', 'Barco o ferry', 'Coche', 'Autocaravana'].every((t) => modo.includes(t)) && /Hora de salida/.test(leer('src/components/route/reservas/HojaDelVuelo.tsx')), '§6: los chips y las hojas')
}

console.log('B. La migración 0106 en un Postgres de verdad')
{
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0064|0067|0105|0106)_/, alFallar: (m) => debe(false, m) })
  const q = async (sql, p = []) => (await bd.db.query(sql, p)).rows
  await bd.db.exec('reset role')
  try {
    await bd.db.exec(leer('supabase/migrations/0106_quien_salio_con_deudas_y_nombres.sql'))
    debe(true, 'la 0106 se puede pegar dos veces')
  } catch (e) {
    debe(false, `la 0106 repetida falla: ${e.message}`)
  }
  const eric = '00000000-0000-4000-8000-000000000001'
  const pepe = '00000000-0000-4000-8000-000000000002'
  const trip = '00000000-0000-4000-8000-0000000000aa'
  for (const [u, nom] of [[eric, 'Eric'], [pepe, 'Pepe']]) {
    await q('insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing', [u, `${nom}@prueba.test`])
    await q('insert into public.travelers (id, nombre) values ($1, $2) on conflict (id) do update set nombre = excluded.nombre', [u, nom])
  }
  await q(`insert into public.trips (id, traveler_id, route) values ($1, $2, '{"destination":"Roma"}'::jsonb)`, [trip, eric])
  await q('insert into public.trip_members (trip_id, user_id) values ($1, $2)', [trip, pepe])
  const como = async (uid, sql, p = []) => {
    await bd.db.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: uid, role: 'authenticated' })])
    await bd.db.exec('set role authenticated')
    try {
      return (await bd.db.query(sql, p)).rows
    } finally {
      await bd.db.exec('reset role')
    }
  }
  await como(eric, 'select public.aprender_nombre_en_documento($1, $2, $3)', [trip, pepe, 'JOSE GARCIA'])
  const nombres = await como(eric, 'select * from public.nombres_en_documentos_del_viaje($1)', [trip])
  debe(nombres.length === 1 && nombres[0].user_id === pepe && nombres[0].nombres[0] === 'JOSE GARCIA', `el nombre aprendido: ${JSON.stringify(nombres)}`)
  await q('delete from public.trip_members where trip_id = $1 and user_id = $2', [trip, pepe])
  const cuentas = JSON.stringify({ destino: 'Roma', deudas: [{ acreedor: eric, nombre: 'ERIC', centimos: 7000 }] })
  debe((await como(pepe, 'select public.apuntar_deudas_de_quien_salio($1, $2, $3::jsonb) as ok', [trip, pepe, cuentas]))[0].ok === false, 'solo el dueño apunta las deudas')
  debe((await como(eric, 'select public.apuntar_deudas_de_quien_salio($1, $2, $3::jsonb) as ok', [trip, pepe, cuentas]))[0].ok === true, 'el dueño las apunta')
  const d = await como(pepe, 'select * from public.mis_viajes_con_deudas()')
  debe(d.length === 1 && d[0].destino === 'Roma' && Number(d[0].centimos) === 7000, `PEPE ve lo que debe: ${JSON.stringify(d)}`)
  debe((await como(pepe, 'select public.pagar_deuda_de_viaje_que_deje($1, $2) as ok', [trip, eric]))[0].ok === true && (await como(pepe, 'select * from public.mis_viajes_con_deudas()')).length === 0, '[Ya está pagado]: sale de sus viajes')
  debe((await como(pepe, 'select public.pagar_deuda_de_viaje_que_deje($1, $2) as ok', [trip, eric]))[0].ok === false, 'no se paga dos veces')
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
    const texto = (sel) => ev(`([...document.querySelectorAll(${JSON.stringify(sel)})].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const cerrarTodo = () => ev(`(async () => { window.__suelta?.(); for (let i = 0; i < 6; i++) { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); if (!c) break; c.click(); await new Promise((x) => setTimeout(x, 400)) } return true })()`)
    /** Pinta una pieza suelta de la app encima, con el React de la propia app. */
    const pintar = (modulo, nombre, props) => ev(`(async () => {
      const url = (s) => performance.getEntriesByType('resource').map((e) => e.name).find((x) => x.includes('/deps/' + s + '.js'))
      const React = (await import(url('react'))).default
      const cliente = await import(url('react-dom_client'))
      const crear = cliente.createRoot ?? cliente.default.createRoot
      const P = (await import('${modulo}')).${nombre}
      window.__suelta?.()
      const caja = document.body.appendChild(document.createElement('div'))
      caja.style.cssText = 'position:relative;z-index:300'
      const raiz = crear(caja)
      raiz.render(React.createElement(P, ${props}))
      window.__suelta = () => { raiz.unmount(); caja.remove(); window.__suelta = null }
      return true })()`)
    try {
      for (const aMano of [false, true]) {
        const M = `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`
        console.log(M)
        await cerrarTodo()
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          window.__llamadas = []
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async (nombre) => { window.__llamadas.push(nombre); return nombre === 'mis_viajes_con_deudas' ? { data: [{ trip_id: 't', destino: '${NOM}', acreedor_id: 'yo', nombre: 'eric', centimos: 7000 }], error: null } : { data: true, error: null } } }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'group' }, origin: 'Barcelona', salieron: {}, personasSinJutrip: [{ id: 'leo', nombre: 'Leo' }], arrivalMode: 'plane', arrivalCompania: 'Vueling', arrivalCodigo: 'VY400', arrivalFlightTime: '11:15', departureFlightTime: undefined, departureCompania: undefined, departureCodigo: undefined, cuentasEntre: {}, pagadoPorDe: { coche: ['yo'] }, gastosExtras: [] }, reservations: [] })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'pepe', nombre: 'pepe', inicial: 'P', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false, personaId: null }] })
          ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(1200)

        console.log(' §6')
        await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
        await a.esp(1500)
        // (V123g) La vuelta vacía no lleva chapitas fuera: se eligen dentro de la hoja.
        if (!(await hay('[data-falta-anadir="departure"]'))) { await clic('[data-llegada-cabecera], [data-llegada-vacia]'); await a.esp(1500) }
        debe((await hay('[data-falta-anadir="departure"]')) && !(await hay('[data-modo-chip]')), 'la vuelta vacía: «Falta añadir la vuelta», sin chapitas fuera')
        if (!aMano) await foto('6_falta_la_vuelta')
        await clic('[data-falta-anadir="departure"]')
        await a.esp(2000)
        debe(await hay('[data-modo-chip="tren"]'), 'las chapitas, dentro de la hoja')
        await clic('[data-modo-chip="otro"]')
        await a.esp(900)
        debe((await hay('[data-otro-medio="ferry"]')) && (await hay('[data-otro-medio="coche"]')) && (await hay('[data-otro-medio="autocaravana"]')), '[Otro]: barco, coche y autocaravana')
        await clic('[data-otro-medio="coche"]')
        await a.esp(1500)
        debe((await hay('[data-mi-vuelo-coche]')) && !(await hay('[data-tarjetas-de-embarque]')), 'coche: solo «Hora de salida», sin billete')
        await clic('[data-modo-chip="tren"]')
        await a.esp(700)
        debe(/Guardar el tren/.test(await texto('[data-mi-vuelo-guardar]')) && !(await hay('[data-buscar-medio]')), 'tren: la hoja pasa a ser la del tren, sin [Buscar trenes]')
        await cerrarTodo()

        console.log(' §3 y §4')
        await pintar('/src/components/route/reservas/HojaNombresDelBillete.tsx', 'HojaNombresDelBillete', `{ filas: [{ nombre: 'ERIC PEÑA' }, { nombre: 'JOSEFA LOPEZ' }, { nombre: 'MARTA RUIZ' }], personas: (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().gente, yoId: 'yo', tripId: 't', recordados: {}, kicker: 'TU BILLETE', onGuardar: (ids) => { window.__ids = ids }, onClose: () => window.__suelta?.() }`)
        await a.esp(1200)
        const hoja = await texto('[data-hoja-nombres-del-billete]')
        debe(/¿Quién va en este billete\?/.test(hoja) && /3 personas/.test(hoja) && /Añadir al viaje/.test(hoja) && /No viene con nosotros/.test(hoja) && /Elegir/.test(hoja), `los nombres: ${hoja.slice(0, 250)}`)
        debe(await ev(`document.querySelector('[data-nombres-guardar]')?.disabled === true`), '[Guardar] apagado hasta resolver todos')
        if (!aMano) await foto('3_nombres')
        await clic('[data-nombre-elegir]')
        await a.esp(900)
        debe(await hay('[data-quien-es-opcion]'), '«¿Quién es?»')
        await cerrarTodo()

        console.log(' §1')
        const cuentasDe = () => ev(`(async () => { ${R}.setState({ route: { ...${R}.getState().route } }); (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().abrir(); await new Promise((x) => setTimeout(x, 1500)); [...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] button')].find((b) => /^Cuenta (del grupo|común)$/.test(b.textContent.trim()))?.click(); await new Promise((x) => setTimeout(x, 1200)); document.querySelector('[data-tarjeta-cuentas]')?.click(); await new Promise((x) => setTimeout(x, 1500)); return (document.querySelector('[data-cuentas-persona="pepe"]')?.closest('[role=dialog]')?.innerText ?? document.body.innerText).replace(/\\s+/g, ' ') })()`)
        const cerrarPresupuesto = () => ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar?.(); return true })()`)
        await pintar('/src/components/compartir/PersonasDelViaje.tsx', 'HojaQuitar', `{ persona: { id: 'pepe', nombre: 'pepe', inicial: 'P', foto: null }, tripId: 't', destino: '${NOM}', personasDelPase: [], alCerrar: () => window.__suelta?.(), alQuitar: async () => null }`)
        await a.esp(1200)
        const q = await texto('[role=dialog]')
        debe(/¿Quitar a pepe del viaje\?/i.test(q) && /Dejará de ver el viaje y saldrá de todas las reservas/.test(q) && /Quitar del viaje/.test(q) && /Cancelar/.test(q), `la hoja: ${q.slice(0, 250)}`)
        if (!aMano) await foto('1_quitar')
        await cerrarTodo()
        await ev(`(async () => {
          const r = ${R}.getState().route
          ;const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: v.getState().gente.filter((p) => p.id !== 'pepe') })
          ;${R}.setState({ route: { ...r, salieron: { pepe: { nombre: 'pepe', en: new Date().toISOString(), lineas: [{ id: 'vieja', nombre: 'Cena', origen: 'gasto', centimos: 14000, pagan: ['yo'], entre: ['yo', 'pepe'] }] } } } })
          return true })()`)
        const cg = await cuentasDe()
        debe(/Ya no está en el viaje/.test(cg) && /70/.test(cg), `en las cuentas, con su etiqueta: ${cg.slice(0, 300)}`)
        if (!aMano) await foto('1_cuentas')
        await cerrarPresupuesto()
        await pintar('/src/components/perfil/ViajesQueDeje.tsx', 'ViajesQueDeje', '{}')
        await a.esp(1500)
        const t = await texto('[data-viaje-que-deje]')
        debe(new RegExp(`Ya no estás en el viaje a ${NOM}`).test(t) && /Debes 70/.test(t) && /ERIC/.test(t), `la tarjeta de quien salió: ${t}`)
        await clic('[data-viaje-que-deje]')
        await a.esp(900)
        debe(await hay('[data-ya-esta-pagado]'), '[Ya está pagado]')
        if (!aMano) await foto('1_debes')
        await clic('[data-ya-esta-pagado]')
        await a.esp(900)
        debe(/Estáis en paz/.test(await texto('[data-deudas-de-un-viaje]')), '«Estáis en paz»')
        await cerrarTodo()
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
