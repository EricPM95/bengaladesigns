// (V130k) node scripts/destino/pruebaV130k.mjs — «El dinero» como bloque de tarjetas de caras (el mismo dato que la pastilla del Presupuesto), «Añadir a alguien» discontinuo y «Va sin la app» a la derecha.
// Roma y Lanzarote, nuestra ruta y «la hago yo». Necesita APP_URL. Nada toca Supabase. CAPTURAS=carpeta deja fotos.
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
  const escribir = (sel, v) => ev(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
  const ruta = () => ev(`(async () => JSON.stringify(${R}.getState().route))()`).then(JSON.parse)
  const foto = async (x) => {
    if (!CAPTURAS) return
    if (await ev("(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((e) => e.textContent.trim() === 'Dejarlo como está'); if (!b) return false; b.click(); return true })()")) await a.esp(900)
    await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 82)
  }
  const personas = async (abrir) => {
    await ev(`(async () => { (await import('/src/store/usePersonasStore.ts')).usePersonasStore.setState({ abierta: ${abrir} }); return true })()`)
    await a.esp(1500)
  }
  const presupuesto = async () => {
    await ev(`(async () => { const u = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); u.abrir(); u.ponerPestana('comun'); return true })()`)
    await a.esp(1500)
    const t = await texto('[aria-labelledby="titulo-presupuesto"]')
    await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
    await a.esp(700)
    return t
  }
  const deudas = () => ev(`(async () => { const u = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); u.abrir(); u.ponerPestana('comun'); await new Promise((r) => setTimeout(r, 1200)); document.querySelector('[data-tarjeta-cuentas]')?.click(); await new Promise((r) => setTimeout(r, 900)); const t = document.querySelector('[data-pantalla-cuentas]')?.innerText.replace(/\\s+/g, ' ') ?? 'SIN LISTA'; document.querySelector('[data-pantalla-cuentas] [aria-label="Atrás"]')?.click(); await new Promise((r) => setTimeout(r, 500)); u.cerrar(); await new Promise((r) => setTimeout(r, 500)); return t })()`)
  const montar = (aMano) => ev(`(async () => {
    const st = ${R}; const r = JSON.parse(window.__base)
    const { supabase } = await import('/src/lib/supabaseClient.ts')
    const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, update: () => vacio, insert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
    if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
    const g = await import('/src/store/useGastosCompartidos.ts')
    window.__gastos = []
    g.usarBackendDeGastos({ yo: async () => 'eric', cargar: async () => ({ gastos: [...window.__gastos], pagos: [], exMiembros: [], disponible: true, cuentas: true }), marcarPago: async () => null, deshacerPago: async () => null, anadir: async () => null, editar: async () => null, decidir: async () => null, quitar: async () => null, escuchar: () => () => undefined })
    st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'friends' }, modoDinero: null, cuentasEntre: undefined, pagadoPorDe: undefined, gastosExtras: [], turnosDeColor: undefined, miembrosColocados: [], personasSinJutrip: [{ id: 'pepe', nombre: 'Pepe', nombrada: 2 }, { id: 'marta', nombre: 'Marta', nombrada: 3 }], salieron: undefined, quitadosSinPagos: undefined, pagoCompartido: undefined, arrivalPrecio: undefined, departurePrecio: undefined }, rentalVehicleBooking: { provider: '', precio: { amount: 100, currency: 'EUR' } }, otrosCoches: [], reservations: [], accommodationSelections: {}, transportBookings: {}, insuranceBooking: null, esimPrecios: {}, screen: 'route' })
    ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
    const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
    v.getState().poner({ tripId: r.id, gente: ['eric', 'ali'].map((id) => ({ id, nombre: id, inicial: id[0].toUpperCase(), foto: null, esAdmin: id === 'eric', permiso: id === 'eric' ? 'admin' : 'editar', esYo: id === 'eric', personaId: null })) })
    window.__tripId = r.id
    await g.useGastosCompartidos.getState().cargar(r.id)
    g.useGastosCompartidos.setState({ yoId: 'eric' })
    return true })()`)
  const montarCon = async (aMano, companion) => {
    await montar(aMano)
    await ev(`(async () => { const st = ${R}; const r = st.getState().route
      const sin = [{ id: 'nino', nombre: 'Niño (4 años)', edad: 4, sinApp: true, porCompletar: true, generica: true }, { id: 'leo', nombre: 'Leo', edad: 1, sinEdad: true, sinApp: true, nombrada: 2 }${companion === 'friends' ? ", { id: 'abu', nombre: 'Abuelo', sinApp: true, nombrada: 3 }" : ''}]
      st.setState({ route: { ...r, answers: { ...r.answers, companion: '${companion}' }, personasSinJutrip: sin } })
      return true })()`)
    await a.esp(1500)
  }
  const modo = async () => (await ruta()).modoDinero ?? null
  const marcada = (m) => ev(`document.querySelector('[data-tarjeta-dinero="${m}"]')?.getAttribute('aria-checked')`)
  const pastilla = () => ev(`(async () => { const u = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState(); u.abrir(); u.ponerPestana('comun'); await new Promise((r) => setTimeout(r, 1500)); const t = document.querySelector('[aria-labelledby="titulo-presupuesto"]')?.innerText ?? ''; u.cerrar(); await new Promise((r) => setTimeout(r, 700)); return t })()`)
  const fila = (id) => ev(`(() => { const f = document.querySelector('[data-persona-fila="${id}"]'); const p = f.querySelector('[data-etiqueta-sin-app]'); const r = f.getBoundingClientRect(); return JSON.stringify({ t: f.innerText.replace(/\\s+/g, ' '), derecha: Boolean(p) && p.getBoundingClientRect().right > r.right - 80, linea: f.querySelector('[data-linea-de-persona]')?.textContent ?? '', lapiz: f.querySelectorAll('[data-renombrar-persona]').length }) })()`).then(JSON.parse)
  try {
    for (const aMano of [false, true]) {
      const F = aMano ? 'amano' : 'ruta'
      console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
      // Familia: dos adultos con un niño y un bebé. Amigos: además el abuelo, sin la app (tres adultos).
      for (const [companion, tarjetas] of [['family', 2], ['friends', 3]]) {
        await montarCon(aMano, companion)
        await personas(true)
        debe((await cuenta('[data-tarjeta-dinero]')) === tarjetas, `${companion}: ${tarjetas} tarjetas (${await cuenta('[data-tarjeta-dinero]')})`)
        debe(/El dinero/.test(await texto('[data-fila-dinero]')) && /Te decimos quién debe a quién\./.test(await texto('[data-fila-dinero-modo]')), `el bloque: ${await texto('[data-fila-dinero]')}`)
        await toca('[data-tarjeta-dinero="junto"]')
        debe((await modo()) === 'junto' && (await cuenta('[data-hoja-dinero]')) === 0 && /Todo lo pagáis entre todos\./.test(await texto('[data-fila-dinero-modo]')), 'cambia ahí mismo, sin hoja')
        debe((await marcada('junto')) === 'true', 'la elegida, marcada')
        if (tarjetas === 3) {
          await toca('[data-tarjeta-dinero="parejas"]')
          debe((await cuenta('[data-guardar-parejas]')) === 1, '«Por parejas» abre su hoja')
          await toca('[data-guardar-parejas]')
          debe((await modo()) === 'parejas' && /Cada pareja paga lo suyo\./.test(await texto('[data-fila-dinero-modo]')), 'y queda elegida')
          await toca('[data-tarjeta-dinero="junto"]')
          const ab = await texto('[data-persona-fila="abu"]')
          debe(/Abuelo/i.test(ab) && /Va sin la app/.test(ab) && /Sus billetes los lleváis vosotros/.test(ab) && !/años|Niño|Bebé/.test(ab) && (await fila('abu')).derecha, `el adulto sin la app: ${ab}`)
        } else {
          const n = await fila('nino'), l = await fila('leo')
          debe(n.derecha && /Va sin la app/.test(n.t) && n.linea === 'Niño · Sus billetes los lleváis vosotros' && !/\d+ años?/.test(n.t) && n.lapiz === 0, `la fila del niño: ${n.t}`)
          debe(l.derecha && l.linea === 'Bebé · Sus billetes los lleváis vosotros', `la del bebé: ${l.t}`)
          debe(!/\d+ años?/.test(await texto('[data-hoja="personas-del-viaje"], [data-fila-dinero]')) && !(await ev(`/\\d+ años?\\)/.test(document.body.innerText)`)), 'ninguna edad en Personas del viaje')
        }
        debe(await ev(`(() => { const b = document.querySelector('[data-invitar-a-alguien]'); const g = getComputedStyle(b); return /gradient/.test(g.backgroundImage) && g.borderTopStyle !== 'dashed' })()`), '«Añadir a alguien», en dorado (V131e)')
        debe(await ev(`Boolean(document.querySelector('[data-invitar-a-alguien]').compareDocumentPosition(document.querySelector('[data-fila-dinero]')) & 4)`), 'el bloque del dinero, al final')
        await foto(`${F}_${companion}_1_personas`)
        await personas(false)
        debe(/Todo junto/.test(await pastilla()), 'la pastilla del Presupuesto dice lo mismo')
        await ev(`(async () => { ${R}.getState().setModoDinero('suyo'); return true })()`)
        await a.esp(600)
        await personas(true)
        debe((await marcada('suyo')) === 'true', 'y al revés: cambiado en el Presupuesto, el bloque lo marca')
        await personas(false)
      }
    }
  } finally {
    await a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
