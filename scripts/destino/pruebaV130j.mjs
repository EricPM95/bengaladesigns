// (V130j) node scripts/destino/pruebaV130j.mjs — quitar a alguien que no ha pagado nada reparte de nuevo (y quien pagó se queda), y la hoja única «Nombre y apellidos · ¿Quién es?» (adulto, niño, bebé).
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
  const quitar = async (id) => {
    await personas(true)
    await toca(`[data-abrir-persona="${id}"]`)
    await toca('[data-quitar-sin-jutrip]')
    const aviso = await texto('[role="dialog"] [data-aviso-de-deuda]')
    await toca('[data-confirmar-quitar]')
    await a.esp(1500)
    await personas(false)
    return aviso
  }
  try {
    for (const aMano of [false, true]) {
      const F = aMano ? 'amano' : 'ruta'
      console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
      await montar(aMano)
      await a.esp(2000)
      let t = await presupuesto()
      // (V130r; regla V130l) La línea del gasto enseña caras, no «entre N»: el reparto se ve en «Te deben» (100 € entre 4).
      debe(/Te deben 75 € · 3 personas/.test(t), `de partida, entre 4: ${t.slice(0, 260)}`)
      // Un gasto con la gente marcada a mano (también Pepe): al quitarlo, «entre 3».
      await ev(`(async () => { window.__gastos = [{ id: 'cena', tripId: window.__tripId, autorId: 'eric', nombre: 'Cena', precio: { amount: 40, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: ['eric'], entre: ['eric', 'ali', 'pepe', 'marta'], decididoPor: null, creadoEn: '2026-12-02' }]; const g = await import('/src/store/useGastosCompartidos.ts'); await g.useGastosCompartidos.getState().cargar(window.__tripId); g.useGastosCompartidos.setState({ yoId: 'eric' }); return true })()`)
      await a.esp(900)
      // 1. Sin pagos: desaparece y se reparte.
      const aviso = await quitar('pepe')
      debe(aviso === 'NO ESTA', `sin aviso de deuda al quitar a quien no ha pagado: ${aviso}`)
      let r = await ruta()
      debe((r.quitadosSinPagos ?? []).includes('pepe') && !r.salieron?.pepe && !(r.personasSinJutrip ?? []).some((p) => p.id === 'pepe'), `apuntado como quitado sin pagos: ${JSON.stringify(r.quitadosSinPagos)}`)
      t = await presupuesto()
      let d = await deudas()
      debe(!/PEPE/.test(d) && /ALI debe/.test(d) && /MARTA debe/.test(d), `se reparte entre 3: ${d}`)
      debe(/ALI debe 46,66 €|ALI debe 46,67 €/.test(d), `el gasto marcado a mano también se reparte entre 3: ${d}`)
      // 1. Con pagos: se queda.
      await ev(`(async () => { window.__gastos = [{ id: 'taxi', tripId: window.__tripId, autorId: 'eric', nombre: 'Taxi', precio: { amount: 30, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: ['marta'], entre: ['eric', 'ali', 'marta'], decididoPor: null, creadoEn: '2026-12-02' }]; const g = await import('/src/store/useGastosCompartidos.ts'); await g.useGastosCompartidos.getState().cargar(window.__tripId); g.useGastosCompartidos.setState({ yoId: 'eric' }); return true })()`)
      await a.esp(900)
      const aviso2 = await quitar('marta')
      debe(/MARTA/.test(aviso2), `aviso de deuda al quitar a quien pagó: ${aviso2}`)
      r = await ruta()
      debe(Boolean(r.salieron?.marta) && !(r.quitadosSinPagos ?? []).includes('marta'), 'quien pagó algo se queda en las cuentas')
      d = await deudas()
      debe(/MARTA/.test(d), `sigue en «¿Quién debe a quién?»: ${d}`)
      // 2. La hoja única.
      const anadir = async (nombre, completo, quien, paso) => {
        await toca('[data-invitar-a-alguien]')
        await toca('[data-anadir-solo-nombre]')
        debe((await cuenta('[data-quien-es="adulto"]')) === 1 && (await cuenta('[data-campo-nombre-completo]')) === 1, `la misma hoja, con «Adulto» de entrada (${nombre})`)
        await escribir('[data-campo-como-lo-llamais]', nombre)
        await escribir('[data-campo-nombre-completo]', completo)
        await toca(`[data-quien="${quien}"]`)
        if (paso) await foto(`${F}_${paso}`)
        await toca('[data-boton-hoja="guardar-nombre-persona"]')
      }
      await personas(true)
      await anadir('Abuelo', 'Pepe López', 'adulto', '3_adulto')
      await anadir('Nico', 'Nico Peña', 'nino')
      await anadir('Leo', 'Leo Peña', 'bebe', '4_bebe')
      r = await ruta()
      const de = (nom) => (r.personasSinJutrip ?? []).find((p) => p.nombre.toUpperCase() === nom)
      debe(de('ABUELO') && de('ABUELO').edad === undefined && de('ABUELO').completo === 'Pepe López', `adulto: ${JSON.stringify(de('ABUELO'))}`)
      debe(de('NICO')?.edad === 10 && de('NICO')?.sinApp === true && de('LEO')?.edad === 1 && de('LEO')?.sinApp === true, `niño y bebé: ${JSON.stringify([de('NICO'), de('LEO')])}`)
      const fila = async (nom) => texto(`[data-persona-fila="${de(nom).id}"]`)
      debe(/Bebé/.test(await fila('LEO')) && /Va sin la app/.test(await fila('LEO')) && !/año/.test(await fila('LEO')), `LEO: ${await fila('LEO')}`)
      debe(/Niño/.test(await fila('NICO')) && !/año/.test(await fila('NICO')), `NICO: ${await fila('NICO')}`)
      const color = (nom) => ev(`(() => { const e = document.querySelector('[data-persona-fila="${de(nom).id}"] [data-cara-persona]'); return e ? getComputedStyle(e).backgroundColor : null })()`)
      debe((await color('LEO')) === 'rgb(248, 237, 180)' && (await color('NICO')) === 'rgb(191, 227, 198)' && !['rgb(248, 237, 180)', 'rgb(191, 227, 198)'].includes(await color('ABUELO')), `colores: ${await color('ABUELO')} ${await color('NICO')} ${await color('LEO')}`)
      debe((await cuenta(`[data-invitar-persona="${de('LEO').id}"]`)) === 0 && (await cuenta(`[data-invitar-persona="${de('NICO').id}"]`)) === 0, 'sin «Invitar» a niño ni bebé')
      await foto(`${F}_5_personas`)
      // Cambiar después desde la misma hoja.
      await toca(`[data-abrir-persona="${de('LEO').id}"]`)
      debe((await cuenta('[data-invitar-sin-jutrip]')) === 0, 'el bebé, sin «Invitar a la app»')
      await toca('[data-completo-sin-jutrip]')
      debe((await cuenta('[data-quien-es="bebe"]')) === 1, 'al volver, marcado «Bebé»')
      await toca('[data-quien="nino"]')
      await toca('[data-boton-hoja="guardar-nombre-persona"]')
      r = await ruta()
      debe(de('LEO').edad === 10, 'se puede cambiar después')
      await personas(false)
      // «Va en brazos» ya marcada para el bebé (menos de 2), y no le «falta» billete.
      const brazos = await ev(`(async () => { const { vaEnBrazos, grupoDelTramo } = await import('/src/lib/billetesDelGrupo.ts'); const g = grupoDelTramo([], [{ id: 'b', nombre: 'Leo', edad: 1 }, { id: 'n', nombre: 'Nico', edad: 10 }], null, null); return JSON.stringify([vaEnBrazos(null, 1), vaEnBrazos(null, 10), vaEnBrazos({ datos: { enBrazos: false } }, 1), vaEnBrazos({ datos: { asiento: '14C' } }, 1), g.total, g.faltan]) })()`)
      debe(brazos === JSON.stringify([true, false, false, false, 1, ['Nico']]), `en brazos de partida: ${brazos}`)
      t = await presupuesto()
      d = await deudas()
      debe(!/NICO debe|LEO debe/.test(d), `niños y bebés no pagan: ${d}`)
    }
  } finally {
    await a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
