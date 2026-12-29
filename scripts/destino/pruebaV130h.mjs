// (V130h) node scripts/destino/pruebaV130h.mjs — el presupuesto nuevo: las 8 pantallas del dibujo con su ejemplo (ERIC, ALI, PEPE, MARTA y LEO niño; coche 200 € y vuelo 240 € pagados por ERIC, cena 100 € pagada por ALI).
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
  const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 82))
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
      cargar: async () => ({ gastos: window.__conSolo ? [cena, solo] : [cena], pagos: [...window.__pagos], exMiembros: [], disponible: true, cuentas: true }),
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
      await ev('(window.__conSolo = false, true)')
      await montar(aMano)
      await a.esp(2500)
      // 1. Mi cuenta
      let t = await pantalla()
      debe((await texto('[data-importe-arriba]')).includes('135'), `Mi cuenta 135 €: ${await texto('[data-importe-arriba]')}`)
      debe(/Te deben 305/.test(t), 'te deben 305 €')
      debe(/Lo que te toca de cada gasto/.test(t) && /110 €/.test(await texto('[data-grupo="ruta"] [data-bloque-total]')), `Ruta, mi parte: ${await texto('[data-grupo="ruta"]')}`)
      debe(/200 € entre 4 Pagaste tú/.test(t) && /240 € entre 4 Pagaste tú/.test(t) && /100 € entre 4 Pagó ALI/.test(t), `las líneas: ${t.slice(0, 500)}`)
      debe(/25 €/.test(await texto('[data-grupo="extras"] [data-bloque-total]')), `Extras 25 €`)
      const iconos = await ev(`[...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] [data-linea-presupuesto], [aria-labelledby="titulo-presupuesto"] [data-gasto-fila]')].map((e) => e.getAttribute('data-linea-presupuesto') ?? e.getAttribute('data-gasto-fila')).join('|') + ' :: ' + [...document.querySelectorAll('[aria-labelledby="titulo-presupuesto"] :is([data-linea-presupuesto],[data-gasto-fila]) [data-icono-gasto]')].map((e) => e.dataset.iconoGasto).join(',')`)
      debe(/coche/.test(iconos.split('::')[1]) && /avion/.test(iconos.split('::')[1]) && /comida/.test(iconos.split('::')[1]), `cada línea, su icono: ${iconos}`)
      sinMiNombre(t, 'Mi cuenta')
      await foto(`${F}_1_micuenta`)
      // 6. Cuenta del grupo
      await pestana('comun')
      t = await pantalla()
      debe((await texto('[data-importe-arriba]')).includes('540'), `grupo 540 €: ${await texto('[data-importe-arriba]')}`)
      debe(/¿Quién debe a quién\? 5 pagos pendientes/.test(t) && (await cuenta('[data-tarjeta-cuentas]')) === 1 && (await cuenta('[data-debe]')) === 0, `una sola fila: ${await texto('[data-tarjeta-cuentas]')}`)
      debe(/Lo que ha costado cada gasto/.test(t) && /440 €/.test(await texto('[data-grupo="ruta"] [data-bloque-total]')) && /100 €/.test(await texto('[data-grupo="extras"] [data-bloque-total]')), 'con los importes totales')
      debe(/Pagaste tú entre 4/.test(t) && /Pagó ALI entre 4/.test(t), 'pastilla y «entre 4»')
      sinMiNombre(t, 'Cuenta del grupo')
      await foto(`${F}_6_grupo`)
      // 3. La lista
      await toca('[data-tarjeta-cuentas]')
      t = await texto('[data-pantalla-cuentas]')
      debe(/PEPE debe 135/.test(t) && /MARTA debe 135/.test(t) && /ALI debe 85/.test(t), `la lista: ${t}`)
      debe(!/Entra solo desde|Para quién es/i.test(t), 'sin «Entra solo desde reservas»')
      await foto(`${F}_3_lista`)
      // 2. PEPE, a dos personas
      await toca('[data-debe="pepe"]')
      t = await texto('[data-pantalla-cuentas]')
      debe(/Debe 135 € a 2 personas/.test(t), `cabecera: ${t.slice(0, 120)}`)
      debe(/A TI PEPE te debe 110/i.test(t) && /A ALI PEPE debe 25 € a ALI/i.test(t), `un bloque por persona: ${t}`)
      debe(/Pagaste tú · 200 € entre 4/.test(t) && /Pagó ALI · 100 € entre 4/.test(t) && /Total 110/.test(t) && /Total 25/.test(t) && !/pagó por|Queda/i.test(t), 'una lista y su total')
      sinMiNombre(t, 'ficha de PEPE')
      await foto(`${F}_2_pepe`)
      await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
      // 2B. ALI, a una persona, restando la cena
      await toca('[data-debe="ali"]')
      t = await texto('[data-pantalla-cuentas]')
      debe(/Debe 85 € a 1 persona/.test(t) && /ALI te debe 85/.test(t), `ALI: ${t.slice(0, 160)}`)
      debe(/Cena en Teguise Pagó ALI · 100 € entre 4 −25 €/.test(t) && /Total 85/.test(t), `la cena resta en la misma lista: ${t}`)
      await foto(`${F}_2b_ali`)
      await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
      // 6B. Todo pagado
      for (const quien of ['pepe', 'marta', 'ali']) {
        await toca(`[data-debe="${quien}"]`)
        for (let i = 0; i < 3 && (await cuenta('[data-ya-pagado]')) > 0; i++) {
          await toca('[data-ya-pagado]')
          await toca('[data-guardar-pago]')
        }
        await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
      }
      debe(/PEPE está en paz/.test(await texto('[data-pantalla-cuentas]')), 'en la lista, «está en paz»')
      await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
      t = await texto('[data-tarjeta-cuentas]')
      debe(/Estáis en paz/.test(t), `la fila en verde: ${t}`)
      await foto(`${F}_6b_paz`)
      // 4. Añadir a la cuenta del grupo
      await toca('[aria-labelledby="titulo-presupuesto"] [data-anadir-gasto]')
      let h = await texto('[aria-labelledby="hoja-anadir-gasto"]')
      debe(/Añadir a la cuenta del grupo Lo ve todo el grupo/.test(h) && /¿Para quién es\?/.test(h) && /¿Quién lo ha pagado\?/.test(h) && !/Solo para algunos|Va a /.test(h), `la hoja del grupo: ${h}`)
      debe((await cuenta('[data-personas-cuadradas="para-quien"] [data-elegida="1"]')) === 5, 'todos marcados de entrada')
      debe((await cuenta('[data-personas-cuadradas="pagado"] [data-persona-cuadrada="leo"][data-bloqueada="1"]')) === 1, 'el niño, en gris en quién lo ha pagado')
      debe(/TÚ/.test(await texto('[data-personas-cuadradas="para-quien"] [data-persona-cuadrada="eric"]')), 'mi casilla dice TÚ')
      await foto(`${F}_4_hoja_grupo`)
      await toca('[aria-labelledby="hoja-anadir-gasto"] [aria-label="Cerrar"]')
      // 5. Añadir a Mi cuenta, y la cena solo mía del grupo sale en Mi cuenta
      await pestana('mia')
      await toca('[aria-labelledby="titulo-presupuesto"] [data-anadir-gasto]')
      h = await texto('[aria-labelledby="hoja-anadir-gasto"]')
      debe(/Añadir a Mi cuenta Solo lo ves tú/.test(h) && !/Va a Mi cuenta|¿Para quién es/.test(h), `la hoja de Mi cuenta: ${h}`)
      await foto(`${F}_5_hoja_mia`)
      await toca('[aria-labelledby="hoja-anadir-gasto"] [aria-label="Cerrar"]')
      await ev(`(async () => { window.__conSolo = true; const g = await import('/src/store/useGastosCompartidos.ts'); await g.useGastosCompartidos.getState().cargar(${R}.getState().route.id); g.useGastosCompartidos.setState({ yoId: 'eric' }); return true })()`)
      await a.esp(1500)
      t = await pantalla()
      debe(/Cena grupo/.test(t) && (await texto('[data-importe-arriba]')).includes('145'), `un gasto del grupo solo mío sale en Mi cuenta: ${await texto('[data-importe-arriba]')}`)
      await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar(); return true })()`)
      await a.esp(900)
    }
  } finally {
    await a.cerrar()
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
