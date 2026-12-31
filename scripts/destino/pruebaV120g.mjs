// (V120g) La cartera: cada gasto en una línea, los niños no pagan y con amigos «cada uno lo suyo».
//   node scripts/destino/pruebaV120g.mjs          → cuentas, textos y la migración 0105 (sin navegador)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV120g.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import { quitada } from './_quitadas.mjs'
import fs from 'node:fs'
import { prepararSSR } from './_ssr.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (quitada(import.meta.url, que)) return
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}
const eur = (amount) => ({ amount, currency: 'EUR' })

const { M } = await prepararSSR('scripts/destino/_v120g_entrada.tsx', { piezasFalsas: [{ filtro: /map\/StopsMapView$/, exporta: 'StopsMapView' }] })
const { construirPresupuesto, aportacionesDelViaje, calcularCuentas, cuentaDelViaje, repartenEntre, esCuentaConjuntaDelServidor } = M

console.log('3. La cuenta, según «¿Con quién viajas?»')
debe(cuentaDelViaje(2, 'couple') === 'grupo' && cuentaDelViaje(3, 'couple') === 'grupo', '(V130i) en pareja: cuenta común')
debe(cuentaDelViaje(2, 'family') === 'grupo' && cuentaDelViaje(6, 'family') === 'grupo', '(V130i) en familia: cuenta común')
debe(cuentaDelViaje(2, 'group') === 'grupo' && cuentaDelViaje(30, 'group') === 'grupo', 'con amigos, sean 2 o 30: cada uno lo suyo')
debe(cuentaDelViaje(2, undefined) === 'grupo' && cuentaDelViaje(4, undefined) === 'grupo', '(V130i) sin respuesta: cuenta común')
debe(cuentaDelViaje(1, 'group') === 'solo', 'una persona: sola')
debe(esCuentaConjuntaDelServidor({ answers: { companion: 'family' } }) && esCuentaConjuntaDelServidor({ answers: { companion: 'group' }, cuentasPersonas: 2 }) && !esCuentaConjuntaDelServidor({ answers: { companion: 'group' }, cuentasPersonas: 3 }), 'lo apartado del administrador se sigue leyendo con la base vieja y con la nueva')

const nombres = { eric: 'ERIC', ali: 'ALI', pepe: 'PEPE', leo: 'LEO' }
const texto = (c) => `${(c / 100).toFixed(2).replace('.', ',').replace(',00', '')} €`
const cuentasDe = ({ todos, ninos = [], reservas = [], entran = [], entreDe = {}, pagadoPorDe = {}, modo = 'cada_uno' }) => {
  const menores = new Set(ninos)
  const aportaciones = aportacionesDelViaje({ gastos: [], reservas, adminId: 'eric', todos, porDefecto: todos, modo, pagadoPorDe, moneda: 'EUR', cambio: null, entran, entreDe }).map((a) => ({ ...a, entre: repartenEntre(a.entre, menores, a.pagan) }))
  return calcularCuentas({ aportaciones, pagos: [], personas: todos.map((id) => ({ id, nombre: nombres[id] })), todos: todos.filter((id) => !menores.has(id)) })
}
const deudas = (c) => c.pendientes.map((p) => `${nombres[p.deudorId]}>${nombres[p.acreedorId]} ${p.centimos / 100}`).sort().join(' | ')
const frase = (c) => {
  const mias = c.pendientes.filter((p) => p.acreedorId === 'eric')
  // (V122 §4) Una tarjeta por persona que te debe.
  return mias.map((p) => `${nombres[p.deudorId]} te debe ${texto(p.centimos)}`).join(' | ')
}

console.log('2. Los niños no pagan')
{
  const coche = { clave: 'coche', nombre: 'Coche', precio: eur(210), tipo: 'coche' }
  const c = cuentasDe({ todos: ['eric', 'ali', 'pepe', 'leo'], ninos: ['leo'], entran: [coche], entreDe: { coche: ['eric', 'ali', 'pepe', 'leo'] }, pagadoPorDe: { coche: ['eric'] } })
  debe(deudas(c) === 'ALI>ERIC 70 | PEPE>ERIC 70', `coche de 210 € entre 3 adultos y un niño: ${deudas(c)}`)
  debe(frase(c) === 'ALI te debe 70 € | PEPE te debe 70 €', frase(c))
}

console.log('3. Con amigos: lo que se paga por otro se le debe entero')
{
  const r = { id: 'r1', kind: 'entrada', name: 'Coliseo', precio: eur(20), paraQuien: ['ali'], pagadoPor: ['eric'] }
  const c = cuentasDe({ todos: ['eric', 'ali'], reservas: [r] })
  debe(deudas(c) === 'ALI>ERIC 20' && frase(c) === 'ALI te debe 20 €', `una entrada para ALI pagada por ERIC: ${deudas(c)}`)
  const vuelo = { clave: 'llegada', nombre: 'Vuelo', precio: eur(100), tipo: 'vuelo' }
  const v = cuentasDe({ todos: ['eric', 'ali'], entran: [vuelo], entreDe: { llegada: ['ali'] }, pagadoPorDe: { llegada: ['eric'] } })
  debe(deudas(v) === 'ALI>ERIC 100', `un vuelo para ALI pagado por ERIC: ${deudas(v)}`)
  const propio = cuentasDe({ todos: ['eric', 'ali'], entran: [vuelo], entreDe: { llegada: ['eric'] }, pagadoPorDe: { llegada: ['eric'] }, reservas: [{ ...r, paraQuien: ['ali'], pagadoPor: ['ali'] }] })
  debe(propio.pendientes.length === 0 && propio.total === 2000, `lo que cada uno se paga a sí mismo no crea deudas, y lo solo mío no sale en las cuentas: ${propio.total}`)
}

console.log('1. Cada gasto, una línea')
{
  const ruta = { id: 'r1', destination: 'Roma', origin: 'Barcelona', answers: { companion: 'group', dateRange: { start: '2026-11-10', end: '2026-11-14' } }, transportContext: { transport_option: { id: 'plane' } }, arrivalPrecio: eur(100), departurePrecio: eur(100), days: [{ id: 'd1', dayNumber: 1, city: 'Roma', stops: [] }], gastosExtras: [] }
  const p = construirPresupuesto({ route: ruta, reservations: [], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, rentalVehicleBooking: null, esimPrecios: {}, moneda: 'EUR', cambio: null, pago: true })
  const n = p.bloques.flatMap((b) => b.lineas).map((l) => l.nombre)
  debe(n.includes('Vuelo Barcelona – Roma') && n.includes('Vuelo Roma – Barcelona'), `los vuelos, de dónde a dónde: ${n.join(', ')}`)
  const fuente = fs.readFileSync('src/components/route/presupuesto/PantallaPresupuesto.tsx', 'utf8') + fs.readFileSync('src/components/route/presupuesto/ListaDeGastos.tsx', 'utf8')
  // (V129n, cambia la V120g) En lo compartido la línea dice «Pagó X»; no en lo pasado a «Mi cuenta» ni en lo que uno pagó solo para sí.
  debe(/const pagoDe = [\s\S]{0,120}if \(!gv\.compartido \|\| l\.miCuenta\) return undefined[\s\S]{0,260}a\.entre\.length === 1 && a\.pagan\.length === 1 && a\.entre\[0\] === a\.pagan\[0\][\s\S]{0,80}return x \? quienPago\(/.test(fuente) || /quienPago\(gv\.yoId, x\.pagan, cuentas\.nombreDe\)/.test(fuente), '(V129n; V130h) «Pagaste tú» / «Pagó X» en las líneas compartidas, no en lo de «Mi cuenta» ni en lo solo de uno')
}

console.log('3. La migración 0105 en un Postgres de verdad')
{
  const { crearBaseDePrueba } = await import('./_baseDeDatosPrueba.mjs')
  const bd = await crearBaseDePrueba({ migraciones: /^(0001|0002|0003|0012|0018|0020|0021|0023|0024|0025|0026|0027|0028|0030|0031|0034|0035|0036|0037|0038|0040|0042|0043|0048|0049|0053|0055|0061|0064|0067|0105)_/, alFallar: (m) => debe(false, m) })
  debe(bd.aplicadas.some((x) => x.startsWith('0105_')), 'la 0105 se aplica')
  await bd.db.exec('reset role')
  try {
    await bd.db.exec(fs.readFileSync('supabase/migrations/0105_cuentas_segun_con_quien.sql', 'utf8'))
    debe(true, 'la 0105 se puede pegar dos veces')
  } catch (e) {
    debe(false, `la 0105 repetida falla: ${e.message}`)
  }
  const fila = (await bd.db.query(fs.readFileSync('docs/dias/COMPROBAR_0105.sql', 'utf8'))).rows[0]
  debe(Object.values(fila).join(' | ') === 'cada_uno | conjunta | conjunta | conjunta | cada_uno', `COMPROBAR_0105: ${Object.values(fila).join(' | ')}`)
  await bd.db.close?.()
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          const { supabase } = await import('/src/lib/supabaseClient.ts')
          const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
          if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'group' }, origin: 'Barcelona', cuentasEntre: { coche: ['yo', 'ali', 'pepe', 'leo'] }, pagadoPorDe: { coche: ['yo'] }, gastosExtras: [], personasSinJutrip: [{ id: 'pepe', nombre: 'Pepe', nombrada: 2 }, { id: 'leo', nombre: 'Leo', nombrada: 3, edad: 6, sinApp: true }], arrivalMode: 'plane', departureMode: 'plane', arrivalPrecio: { amount: 100, currency: 'EUR' }, departurePrecio: null }, screen: 'route', reservations: [], rentalVehicleBooking: { provider: 'Cicar', precio: { amount: 210, currency: 'EUR' } } })
          ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
          const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
          v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }, { id: 'ali', nombre: 'ali', inicial: 'A', foto: null, esAdmin: false, permiso: 'editar', esYo: false, personaId: null }] })
          ;(await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().abrir()
          return true })()`)
        await a.esp(2500)
        await ev(`(() => { [...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] button')].find((b) => /^Cuenta común$/.test(b.textContent.trim()))?.click(); return true })()`)
        await a.esp(1200)
        const t = await ev(`(document.querySelector('[aria-labelledby="titulo-presupuesto"]')?.innerText ?? 'SIN PRESUPUESTO').replace(/\\s+/g, ' ')`)
        const lineas = await ev(`[...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] [data-linea-presupuesto]')].map((e) => e.innerText.replace(/\\s+/g, ' '))`)
        debe(lineas.some((l) => /^Vuelo Barcelona – /.test(l) && /100 €/.test(l)), `el vuelo, una línea: ${JSON.stringify(lineas)}`)
        debe(lineas.some((l) => /^Coche Cicar Pagaste tú entre 3 210 €$/.test(l)), 'el coche, una línea, con quién pagó y entre cuántos')
        debe(!/pagó ERIC|cada uno ·/i.test(lineas.join(' ')), 'a quien mira no se le nombra')
        debe(/¿Quién debe a quién\? 2 pagos pendientes/.test(t), `con un niño, dos pagos: ${t.slice(0, 120)}`)
        // (V130h) La lista va dentro de la fila.
        await ev(`(() => { document.querySelector('[data-tarjeta-cuentas]')?.click(); return true })()`)
        await a.esp(900)
        const resumen = await ev(`[...document.querySelectorAll('[data-debe]')].map((e) => e.innerText.replace(/\\s+/g, ' ').trim()).join(' | ')`)
        await ev(`(() => { document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')?.click(); return true })()`)
        await a.esp(700)
        // El coche (210 € entre 3 adultos, el niño no) y el vuelo (100 € entre los mismos 3): 70 + 33,33 cada uno.
        debe(/ALI debe 103,33 €/.test(resumen) && /PEPE debe 103,33 €/.test(resumen), `¿Quién debe a quién?: ${resumen}`)
        if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_${aMano ? 'amano' : 'ruta'}_presupuesto.jpg`, 85)
        await ev(`(() => { [...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] button')].find((b) => /Añadir gasto/.test(b.textContent))?.click(); return true })()`)
        await a.esp(1200)
        await ev(`(() => { const i = [...document.querySelectorAll('[role=dialog]')].pop()?.querySelector('input[placeholder="0"]'); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, '90'); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
        await a.esp(800)
        const hoja = await ev(`([...document.querySelectorAll('[role=dialog]')].pop()?.innerText ?? '').replace(/\\s+/g, ' ')`)
        debe(/niño/i.test(hoja) && /30 € cada adulto/.test(hoja), `en «Añadir gasto», el niño sale con su etiqueta y no paga: ${hoja.slice(-220)}`)
        if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_${aMano ? 'amano' : 'ruta'}_anadir.jpg`, 85)
        await ev(`(() => { [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()?.click(); return true })()`)
        await a.esp(600)
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
        await a.esp(800)
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(fallos === 0 ? 'pruebaV120g: 0 fallos' : `pruebaV120g: ${fallos} fallo(s)`)
process.exit(fallos ? 1 : 0)
