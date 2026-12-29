// (V124g) Presupuesto: «Mi cuenta», pago compartido, pagar una parte, tu saldo, quien entra más tarde y el aviso de quitar a alguien.
//   node scripts/destino/pruebaV124g.mjs          → cuentas, textos y la migración 0110 (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124g.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'
import { prepararSSR } from './_ssr.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 600)}`)
}
const eur = (amount) => ({ amount, currency: 'EUR' })

const { M } = await prepararSSR('scripts/destino/_v124g_entrada.tsx', { piezasFalsas: [{ filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' }] })
const { construirPresupuesto, lineaCuenta, calcularCuentas, apuntarGente, gruposDePago, marcaDeMiCuenta, ponerPagoCompartido, fraseDeDeuda, categoriaDeAportacion, textoDelAviso, suena, sinLineaEnLaComun } = M

const nombres = { eric: 'ERIC', ericc: 'ERICC', ali: 'ALI', abu: 'ABUELA', pepe: 'PEPE', marta: 'MARTA', luis: 'LUIS' }
const nombreDe = (id) => nombres[id] ?? id
const personas = (ids) => ids.map((id) => ({ id, nombre: nombres[id] }))
const ap = (id, centimos, paga, entre, origen = 'reserva') => ({ id, nombre: id, origen, centimos, pagan: [paga], entre })
const dinero = (c) => `${String(c / 100).replace('.', ',')} €`
const frases = (c, yoId) => c.pendientes.map((p) => fraseDeDeuda({ grupos: c.grupos, yoId, nombreDe }, p.deudorId, p.acreedorId, dinero(p.centimos)).texto)

console.log('1. Mi cuenta')
{
  debe(marcaDeMiCuenta({ coche: 'yo' }, 'coche', ['yo']) === 'yo', 'la marca vale si quien marcó es el único que pagó')
  debe(marcaDeMiCuenta({ coche: 'yo' }, 'coche', ['ali']) === null && marcaDeMiCuenta({ coche: 'yo' }, 'coche', ['yo', 'ali']) === null, 'si ya lo pagó otro (o dos), deja de valer')
  const ruta = { id: 'r', destination: 'Lanzarote', origin: 'Barcelona', answers: { companion: 'group', dateRange: { start: '2026-11-10', end: '2026-11-14' } }, days: [{ id: 'd1', dayNumber: 1, city: 'Lanzarote', stops: [] }], gastosExtras: [], enMiCuenta: { coche: 'eric' }, pagadoPorDe: { coche: ['eric'] } }
  const base = { reservations: [], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, rentalVehicleBooking: { provider: 'Cicar', precio: eur(210) }, esimPrecios: {}, moneda: 'EUR', cambio: null, pago: true }
  const compartido = { reparto: { yoId: 'eric', adminId: 'eric', modo: 'cada_uno', esInvitado: false, todos: ['eric', 'ali'], entreDe: { coche: ['eric', 'ali'] } }, gastos: [] }
  const p = construirPresupuesto({ route: ruta, ...base, compartido })
  const coche = [...p.bloques.flatMap((b) => b.lineas), ...p.ocultas].find((l) => l.id === 'coche')
  if (!coche) debe(false, `no sale la línea del coche (${Object.keys(p)})`)
  else {
    debe(coche.miCuenta === 'eric' && !lineaCuenta(coche), 'la línea marcada sigue ahí y no suma en lo común')
    const sin = construirPresupuesto({ route: { ...ruta, enMiCuenta: undefined }, ...base, compartido })
    debe(sin.total.amount - p.total.amount === 210, `el total común baja 210: ${sin.total.amount} → ${p.total.amount}`)
  }
}

console.log('2. Pago compartido')
{
  const todos = ['eric', 'ali', 'pepe', 'marta', 'luis']
  const grupos = [['eric', 'ali'], ['pepe', 'marta']]
  const ap5 = [ap('hotel', 70000, 'eric', todos), ap('cena', 30000, 'ali', todos)]
  const c = calcularCuentas({ aportaciones: ap5, pagos: [], personas: personas(todos), todos, grupos })
  debe(frases(c, 'eric').join(' | ') === 'PEPE y MARTA os deben 400 € | LUIS os debe 200 €', frases(c, 'eric').join(' | '))
  debe(!c.pendientes.some((x) => grupos.some((g) => g.includes(x.deudorId) && g.includes(x.acreedorId))), 'nunca una deuda dentro del grupo')
  debe(c.pendientesSueltos.length >= 3, 'persona a persona sigue disponible para quien salga del viaje')
  debe(frases(c, 'pepe')[0] === 'Debéis 400 € a ERIC y ALI', frases(c, 'pepe')[0])
  debe(frases(c, 'luis').join(' | ') === 'PEPE y MARTA deben 400 € a ERIC y ALI | Debes 200 € a ERIC y ALI', frases(c, 'luis').join(' | '))
  debe(JSON.stringify(gruposDePago({ pagoCompartido: [['eric', 'ali'], ['pepe', 'fuera']] }, true, todos)) === '[["eric","ali"]]', 'quien ya no está sale de su grupo y un grupo de uno desaparece')
  debe(gruposDePago({ pagoCompartido: grupos }, false, todos).length === 0, 'en pareja o familia no hay grupos')
  debe(JSON.stringify(ponerPagoCompartido(grupos, 'luis', ['pepe'])) === '[["eric","ali"],["luis","pepe"]]', 'cambiar de compañero deshace el grupo anterior')
  debe(JSON.stringify(ponerPagoCompartido(grupos, 'eric', [])) === '[["pepe","marta"]]', 'sin nadie marcado, sale de su grupo')
}

console.log('3. Pagar una parte')
{
  const todos = ['eric', 'ali']
  const aps = [ap('hotel', 20000, 'eric', todos)]
  const antes = calcularCuentas({ aportaciones: aps, pagos: [], personas: personas(todos), todos })
  debe(frases(antes, 'eric')[0] === 'ALI te debe 100 €', frases(antes, 'eric')[0])
  const pago = { id: 'p', deudorId: 'ali', acreedorId: 'eric', centimos: 5000, marcadoPor: 'eric' }
  const medio = calcularCuentas({ aportaciones: aps, pagos: [pago], personas: personas(todos), todos })
  debe(frases(medio, 'eric')[0] === 'ALI te debe 50 €' && !medio.enPaz, `con 50 pagados: ${frases(medio, 'eric')[0]}`)
  const paz = calcularCuentas({ aportaciones: aps, pagos: [{ ...pago, centimos: 10000 }], personas: personas(todos), todos })
  debe(paz.enPaz, 'en paz con los 100')
  const sube = calcularCuentas({ aportaciones: [ap('hotel', 30000, 'eric', todos)], pagos: [{ ...pago, centimos: 10000 }], personas: personas(todos), todos })
  debe(frases(sube, 'eric')[0] === 'ALI te debe 50 €' && sube.pagados.length === 1, '5. cambia un precio estando en paz: sale la diferencia y el pago hecho se queda')
}

console.log('5. El caso de Eric (ERIC, ERICC, ALI, ABUELA)')
{
  const todos = ['eric', 'ericc', 'ali', 'abu']
  const coliseo = ap('reserva-coliseo', 10000, 'eric', todos)
  const fantasma = ap('vuelo-aparte-arrival-ali', 15000, 'ali', todos, 'vuelo')
  const con = calcularCuentas({ aportaciones: [coliseo, fantasma], pagos: [], personas: personas(todos), todos })
  // (V129n §1) De dos en dos y gasto a gasto: el billete fantasma de ALI hace que ABUELA le deba a ALI, además de a ERIC.
  debe(frases(con, 'eric').includes('ABUELA debe 37,5 € a ALI') && frases(con, 'eric').includes('ABUELA te debe 25 €'), `con el billete «fantasma» sale lo de la captura: ${frases(con, 'eric').join(' | ')}`)
  const sin = calcularCuentas({ aportaciones: [coliseo], pagos: [], personas: personas(todos), todos })
  debe(frases(sin, 'eric').join(' | ') === 'ERICC te debe 25 € | ALI te debe 25 € | ABUELA te debe 25 €', `sin él: ${frases(sin, 'eric').join(' | ')}`)
  debe(categoriaDeAportacion({ ...coliseo, nombre: 'Coliseo' }) !== undefined, 'la aportación de la reserva tiene categoría')
}

console.log('5. El billete que salía en «Mi cuenta» y no en la conjunta')
{
  const b = ap('vuelo-aparte-arrival-ali', 15000, 'ali', ['eric', 'ali'], 'vuelo')
  debe(sinLineaEnLaComun([b], [{ id: 'reserva-coliseo' }], 'eric').length === 1, 'sin línea del vuelo del grupo, tiene la suya en la común')
  debe(sinLineaEnLaComun([b], [{ id: 'llegada' }], 'eric').length === 0 && sinLineaEnLaComun([b], [{ id: b.id }], 'eric').length === 0, 'si ya se ve (su línea o la del vuelo del grupo), no se repite')
  debe(sinLineaEnLaComun([b], [], 'otro').length === 0, 'quien no va ni lo pagó no lo ve')
  const h = ap('vuelo-aparte-aloj-d1-ali', 100, 'ali', ['eric'], 'alojamiento')
  debe(sinLineaEnLaComun([h], [{ id: 'aloj-d1' }], 'eric').length === 0 && sinLineaEnLaComun([h], [], 'eric').length === 1, 'igual con un hotel')
}

console.log('5. Quien entra más tarde no carga con lo de antes')
{
  const gente = (ids) => ids.map((id) => ({ id }))
  const primero = apuntarGente({}, gente(['eric', 'ali']), ['coche'])
  debe(primero.genteDeLasCuentas.join() === 'eric,ali' && !primero.antesDeEntrar, 'la primera vez solo se apunta quién está')
  const despues = apuntarGente(primero, gente(['eric', 'ali', 'pepe']), ['coche'])
  debe(despues.antesDeEntrar.coche.join() === 'eric,ali', 'al entrar PEPE, el coche se queda entre quienes estaban')
  debe(apuntarGente(despues, gente(['eric', 'ali', 'pepe']), ['coche', 'nuevo']) === null, 'sin gente nueva no cambia nada: lo nuevo es de todos')
  const ocupa = apuntarGente({ ...primero, miembrosColocados: ['real'] }, gente(['eric', 'real']), ['coche'])
  debe(!ocupa.antesDeEntrar, 'quien ocupa el sitio de una persona «por completar» no es nuevo')
}

console.log('6. El aviso de quitar a alguien')
{
  const aviso = { id: 'a', tipo: 'reserva_grupo', creado_en: '2026-12-26T10:00:00Z', payload: { caso: 'persona_quitada', quien: 'eric', nombre: 'pepe' } }
  debe(textoDelAviso(aviso) === 'ERIC ha quitado a PEPE del viaje', textoDelAviso(aviso))
  debe(!suena(aviso), 'sin sonido')
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0040|0054|0085|0110)_/, alFallar: (m) => debe(false, m) })
  debe(bd.aplicadas?.some?.((x) => x.startsWith('0110_')) ?? true, 'la 0110 se aplica')
  await bd.db.exec('reset role')
  try {
    await bd.db.exec(fs.readFileSync('supabase/migrations/0110_aviso_persona_quitada.sql', 'utf8'))
    debe(true, 'la 0110 se puede pegar dos veces')
  } catch (e) {
    debe(false, `la 0110 repetida falla: ${e.message}`)
  }
  const filas = (await bd.db.query(fs.readFileSync('docs/dias/COMPROBAR_0110.sql', 'utf8'))).rows
  debe(filas.length === 3 && filas.every((f) => f.bien === true), `COMPROBAR_0110: ${filas.map((f) => f.bien).join(' ')}`)
  const q = async (sql, p = []) => (await bd.db.query(sql, p)).rows
  const [eric, ali, otro] = ['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333']
  for (const id of [eric, ali, otro]) {
    await q('insert into auth.users (id, email) values ($1, $2) on conflict do nothing', [id, `${id.slice(0, 4)}@prueba.test`])
    await q('insert into public.travelers (id, is_anonymous) values ($1, false) on conflict (id) do nothing', [id])
  }
  await q("update public.travelers set nombre = 'Eric Prueba' where id = $1", [eric])
  const viaje = (await q('insert into public.trips (traveler_id, route) values ($1, $2::jsonb) returning id', [eric, JSON.stringify({ destination: 'Roma' })]))[0].id
  await q('insert into public.trip_members (trip_id, user_id, invited_by) values ($1, $2, $3)', [viaje, ali, eric])
  const llama = (uid) => bd.como(uid, async () => (await q('select public.avisar_persona_quitada($1, $2) as n', [viaje, 'Pepe']))[0].n)
  debe((await llama(otro)) === 0 && (await llama(ali)) === 0, 'solo quien administra deja el aviso')
  debe((await llama(eric)) === 1, 'a la única persona que sigue en el viaje')
  await bd.db.exec('reset role')
  const dejado = (await q("select user_id, payload from public.avisos where payload ->> 'caso' = 'persona_quitada'"))[0]
  debe(dejado?.user_id === ali && textoDelAviso({ tipo: 'reserva_grupo', payload: dejado.payload }) === 'ERIC ha quitado a PEPE del viaje', 'el aviso guardado se lee bien')
  await bd.db.close?.()
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const toca = async (expr) => {
      const ok = await ev(`(() => { const e = ${expr}; if (!e) return false; e.click(); return true })()`)
      await a.esp(900)
      return ok
    }
    const hoja = () => ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
    const presu = () => ev(`(document.querySelector('[aria-labelledby="titulo-presupuesto"]')?.innerText ?? 'SIN PRESUPUESTO').replace(/\\s+/g, ' ')`)
    const cerrarHoja = () => toca(`[...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()`)
    const enPresu = (sel) => `document.querySelector('[aria-labelledby="titulo-presupuesto"]')?.querySelector(${JSON.stringify(sel)})`
    try {
      for (const aMano of [false, true]) {
        const M2 = aMano ? 'amano' : 'ruta'
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          window.__pagos = []
          const g = await import('/src/store/useGastosCompartidos.ts')
          g.usarBackendDeGastos({
            yo: async () => 'yo',
            cargar: async () => ({ gastos: [], pagos: [...window.__pagos], exMiembros: [], disponible: true, cuentas: true }),
            marcarPago: async (p) => { window.__pagos.push({ id: 'p' + window.__pagos.length, deudorId: p.deudorId, acreedorId: p.acreedorId, centimos: Math.round(p.importe.amount * 100), marcadoPor: 'yo', creadoEn: '2026-12-26T10:00:00Z' }); return null },
            deshacerPago: async (id) => { window.__pagos = window.__pagos.filter((x) => x.id !== id); return null },
            anadir: async () => null, editar: async () => null, decidir: async () => null, quitar: async () => null, escuchar: () => () => undefined,
          })
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'group' }, origin: 'Barcelona', cuentasEntre: undefined, pagadoPorDe: { coche: ['yo'] }, gastosExtras: [], enMiCuenta: undefined, pagoCompartido: undefined, genteDeLasCuentas: undefined, antesDeEntrar: undefined, personasSinJutrip: [{ id: 'pepe', nombre: 'Pepe', nombrada: 2 }, { id: 'luis', nombre: 'Luis', nombrada: 3 }], arrivalPrecio: null, departurePrecio: null }, screen: 'route', reservations: [], rentalVehicleBooking: { provider: 'Cicar', precio: { amount: 400, currency: 'EUR' } } })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
          await g.useGastosCompartidos.getState().cargar(r.id)
          const ui = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState()
          ui.abrir(); ui.ponerPestana('comun')
          return true })()`)
        await a.esp(2500)
        debe(/400 €/.test(await presu()), `el coche está en la cuenta del grupo: ${(await presu()).slice(0, 140)}`)
        // 1. El interruptor
        debe(await toca(enPresu('[data-linea-presupuesto*="Cicar"]')), 'la línea del coche se toca')
        debe(/Mi cuenta/i.test(await hoja()) && /Cuenta del grupo/i.test(await hoja()), `la hoja lleva el interruptor: ${(await hoja()).slice(0, 160)}`)
        await toca(`[...document.querySelectorAll('[role=dialog] [data-opcion=mia]')].pop()`)
        debe(/Nadie te debe nada por esto/.test(await hoja()), 'con «Mi cuenta», «Nadie te debe nada por esto.»')
        await foto(`${M2}_1_hoja`)
        await cerrarHoja()
        const linea = await ev(`${enPresu('[data-linea-presupuesto*="Cicar"]')}?.innerText.replace(/\\s+/g, ' ')`)
        debe(/Mi cuenta/.test(linea ?? ''), `la línea lleva la etiqueta: ${linea}`)
        debe((await ev(`${enPresu('[data-importe-arriba]')}?.textContent.replace(/\\s/g, '')`)) === '0€', 'y sale del total del grupo')
        await toca(enPresu('[data-pestana-cuenta=mia]'))
        debe((await ev(`${enPresu('[data-importe-arriba]')}?.textContent.replace(/\\s/g, '')`)) === '400€', '«Mi cuenta» lo suma entero')
        // vuelta a la cuenta del grupo
        await toca(enPresu('[data-linea-presupuesto*="Cicar"]'))
        await toca(`[...document.querySelectorAll('[role=dialog] [data-opcion=comun]')].pop()`)
        await cerrarHoja()
        // 4. Tu saldo
        const pill = await ev(`${enPresu('[data-tu-saldo]')}?.innerText.replace(/\\s+/g, ' ')`)
        debe(/Te deben 300 €/.test(pill ?? ''), `la pastilla del saldo: ${pill}`)
        await foto(`${M2}_4_saldo`)
        await toca(enPresu('[data-tu-saldo]'))
        const cuentas = () => ev(`(document.querySelector('[data-pantalla-cuentas]')?.innerText ?? 'SIN CUENTAS').replace(/\\s+/g, ' ')`)
        debe(/ALI debe 100 €/.test(await cuentas()), `abre «¿Quién debe a quién?»: ${(await cuentas()).slice(0, 200)}`)
        // 3. Pagar una parte
        // (V129n / V130h) De la lista se entra en la persona: allí está [Ya está pagado].
        await toca(`document.querySelector('[data-debe=ali]')`)
        await toca(`document.querySelector('[data-pantalla-cuentas] [data-ya-pagado]')`)
        debe(/¿Cuánto te ha pagado\?/.test(await hoja()) && /Te debía 100 €/.test(await hoja()), `la hoja del pago: ${await hoja()}`)
        await foto(`${M2}_3_hoja`)
        await ev(`(() => { const i = [...document.querySelectorAll('[role=dialog]')].pop().querySelector('input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '50'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(500)
        await toca(`document.querySelector('[data-guardar-pago]')`)
        await a.esp(800)
        debe(/ALI te debe 50 €/.test(await cuentas()) && /Ya pagado −50 €/.test(await cuentas()), `queda pendiente el resto: ${(await cuentas()).slice(-260)}`)
        await foto(`${M2}_3_despues`)
        // (V129n) [Deshacer] sale cuando ya está pagado del todo: se paga el resto y se deshace.
        await toca(`document.querySelector('[data-pantalla-cuentas] [data-ya-pagado]')`)
        await toca(`document.querySelector('[data-guardar-pago]')`)
        await a.esp(800)
        await toca(`document.querySelector('[data-pago-deshacer]')`)
        await a.esp(800)
        debe(/ALI te debe 100 €/.test(await cuentas()), '[Deshacer] lo devuelve')
        await toca(`document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')`)
        await toca(`document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')`)
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
        await a.esp(600)
        // 2. Pago compartido
        await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.getState().abrir(); return true })()`)
        await a.esp(1500)
        await toca(`document.querySelector('[data-persona-fila=ali]')`)
        debe(/Pago compartido/.test(await hoja()), `el menú lleva «Pago compartido»: ${await hoja()}`)
        await toca(`document.querySelector('[data-pago-compartido]')`)
        debe(/¿Con quién compartes gastos\?/.test(await hoja()), `la hoja: ${(await hoja()).slice(0, 200)}`)
        await toca(`[...[...document.querySelectorAll('[data-personas-cuadradas=pago-compartido] button')]].find((b) => /ERIC/i.test(b.textContent))`)
        await foto(`${M2}_2_hoja`)
        await toca(`document.querySelector('[data-boton-hoja="guardar-pago-compartido"]')`)
        const gentes = await hoja()
        debe(/(ALI y ERIC|ERIC y ALI) Pago compartido/i.test(gentes) && !/Paga solo/.test(gentes), `las personas en bloques (V130g: sin «Paga solo»): ${gentes}`)
        await foto(`${M2}_2_personas`)
        await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.getState().cerrar(); const ui = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); ui.abrir(); ui.ponerPestana('mia'); return true })()`)
        await a.esp(1500)
        await toca(enPresu('[data-tu-saldo]'))
        const conGrupo = await cuentas()
        debe(/PEPE debe 100 €/.test(conGrupo) && /LUIS debe 100 €/.test(conGrupo) && !/ALI debe/.test(conGrupo), `(V129n; V130h) por grupos: ${conGrupo.slice(0, 320)}`)
        await foto(`${M2}_2_cuentas`)
        await toca(`document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')`)
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
        await a.esp(800)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV124g: 0 fallos' : `pruebaV124g: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)
