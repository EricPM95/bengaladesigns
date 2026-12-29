// (V129n) «¿Quién debe a quién?»: de dos en dos y gasto a gasto. `node scripts/destino/pruebaV129n.mjs`
import { createServer } from 'vite'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${que}`)
}
const v = await createServer({ server: { middlewareMode: true }, logLevel: 'silent' })
const { calcularCuentas } = await v.ssrLoadModule('/src/lib/cuentasGrupo.ts')
const gente = ['eric', 'ali', 'abuelo', 'abilu'].map((id) => ({ id, nombre: id.toUpperCase() }))
const todos = gente.map((p) => p.id)
const castillo = { id: 'c', nombre: 'Castillo', origen: 'reserva', centimos: 5400, pagan: ['ali'], entre: todos }
const seguro = { id: 's', nombre: 'Seguro de viaje', origen: 'seguro', centimos: 4000, pagan: ['eric'], entre: todos }
const de = (c, a, b) => c.pendientes.find((x) => x.deudorId === a && x.acreedorId === b)?.centimos ?? 0
let c = calcularCuentas({ aportaciones: [castillo, seguro], pagos: [], personas: gente })
debe(de(c, 'abuelo', 'eric') === 1000 && de(c, 'abuelo', 'ali') === 1350, 'ABUELO: 10 € a ERIC y 13,50 € a ALI')
debe(de(c, 'abilu', 'eric') === 1000 && de(c, 'abilu', 'ali') === 1350, 'ABILU: igual')
debe(de(c, 'eric', 'ali') === 350 && c.pendientes.length === 5, 'ERIC: 3,50 € a ALI; nada más')
const lineas = c.pendientes.find((x) => x.deudorId === 'eric').porque
debe(lineas.some((l) => l.nombre === 'Castillo' && l.centimos === 1350) && lineas.some((l) => l.nombre === 'Seguro de viaje' && l.centimos === -1000), 'con su porqué: +13,50 € y −10 €')
c = calcularCuentas({ aportaciones: [castillo, seguro], pagos: [{ id: 'p', deudorId: 'abuelo', acreedorId: 'eric', centimos: 1000, marcadoPor: 'eric' }], personas: gente })
debe(de(c, 'abuelo', 'eric') === 0 && de(c, 'abuelo', 'ali') === 1350, 'pagado a ERIC: queda lo de ALI')
c = calcularCuentas({ aportaciones: [{ ...castillo, entre: ['eric', 'ali', 'abuelo'] }], pagos: [], personas: gente })
debe(de(c, 'abilu', 'ali') === 0 && de(c, 'abuelo', 'ali') === 1800, 'con alguien que no entra (un niño): no debe nada')
c = calcularCuentas({ aportaciones: [{ ...castillo, entre: ['ali'] }], pagos: [], personas: gente })
debe(c.pendientes.length === 0, 'solo para quien paga: nadie debe')
c = calcularCuentas({ aportaciones: [seguro], pagos: [], personas: gente, todos: ['eric', 'ali'] })
debe(de(c, 'abuelo', 'eric') === 1000, 'quien salió del viaje sigue con lo suyo')
await v.close()

// Con «app» (APP_URL a un Vite): las pantallas, en Roma y Lanzarote, con las dos formas de crear el viaje y vistas por dos personas. `CAPTURAS=carpeta` deja fotos.
if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const fs = await import('node:fs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const texto = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? 'NO ESTA').replace(/\\s+/g, ' ')`)
    const cuenta = (sel) => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`)
    const toca = async (sel) => {
      const ok = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
      await a.esp(1200)
      return ok
    }
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const montar = (aMano, yo) => ev(`(async () => {
      const st = ${R}; const r = JSON.parse(window.__base)
      const { supabase } = await import('/src/lib/supabaseClient.ts')
      const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
      if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
      window.__pagos = window.__pagos ?? []
      const g = await import('/src/store/useGastosCompartidos.ts')
      const todos = ['eric', 'ali', 'abuelo', 'abilu']
      const gasto = (id, nombre, amount, quien) => ({ id, tripId: r.id, autorId: quien, nombre, precio: { amount, currency: 'EUR' }, ambito: 'grupo', estado: 'aceptado', pagadoPor: [quien], entre: todos, decididoPor: null, creadoEn: '2026-12-01' })
      g.usarBackendDeGastos({
        yo: async () => '${yo}',
        cargar: async () => ({ gastos: [gasto('c', 'Castillo', 54, 'ali'), gasto('s', 'Seguro de viaje', 40, 'eric')], pagos: [...window.__pagos], exMiembros: [], disponible: true, cuentas: true }),
        marcarPago: async (p) => { window.__pagos.push({ id: 'p' + window.__pagos.length, deudorId: p.deudorId, acreedorId: p.acreedorId, centimos: Math.round(p.importe.amount * 100), marcadoPor: '${yo}', fecha: '2026-12-01' }); return null },
        deshacerPago: async (id) => { window.__pagos = window.__pagos.filter((x) => x.id !== id); return null },
        anadir: async () => null, editar: async () => null, decidir: async () => null, quitar: async () => null, escuchar: () => () => undefined,
      })
      st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} answers: { ...r.answers, companion: 'group' }, cuentasEntre: undefined, pagadoPorDe: undefined, gastosExtras: [] } })
      ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
      const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
      v.getState().poner({ tripId: r.id, gente: todos.map((id) => ({ id, nombre: id, inicial: id[0].toUpperCase(), foto: null, esAdmin: id === 'eric', permiso: id === 'eric' ? 'admin' : 'editar', esYo: id === '${yo}', personaId: null })) })
      await g.useGastosCompartidos.getState().cargar(r.id)
      g.useGastosCompartidos.setState({ yoId: '${yo}' })
      const ui = (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState()
      ui.abrir(); ui.ponerPestana('comun')
      return true })()`)
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        for (const yo of ['ali', 'eric']) {
          await ev('(window.__pagos = [], true)')
          await montar(aMano, yo)
          await a.esp(2500)
          const lista = await texto('[data-tarjeta-cuentas]')
          debe(/pagos pendientes/.test(lista), `${yo}: (V130h) una sola fila con los pagos pendientes: ${lista}`)
          await toca('[data-tarjeta-cuentas]')
          const filas = await texto('[data-pantalla-cuentas]')
          debe(/ABUELO (debe|debes) 23,50|TÚ debes 23,50/.test(filas) && /ABILU debe 23,50/.test(filas) && /(ERIC debe|TÚ debes) 3,50/.test(filas), `${yo}: en la lista, solo quien debe, y a quien mira no se le nombra: ${filas}`)
          if (yo === 'ali') await foto(`${aMano ? 'amano' : 'ruta'}_1_comun`)
          await toca('[data-debe="abuelo"]')
          const p = await texto('[data-pantalla-cuentas]')
          debe(/Debe 23,50 € a 2 personas/.test(p) && /ABUELO (te )?debe 10/.test(p) && /ABUELO (te )?debe 13,50/.test(p), `${yo}: a quién y cuánto`)
          const botones = await cuenta('[data-pantalla-cuentas] [data-ya-pagado]')
          debe(botones === (yo === 'ali' ? 1 : 2), `${yo}: [Ya está pagado] ${yo === 'ali' ? 'solo donde cobra' : 'en todos (administra)'} (${botones})`)
          if (yo === 'eric') {
            await foto(`${aMano ? 'amano' : 'ruta'}_2_persona`)
            await toca('[data-bloque-deuda="eric"] [data-ya-pagado]')
            await toca('[data-guardar-pago]')
            const d = await texto('[data-pantalla-cuentas]')
            debe(/Debe 13,50 € a 1 persona/.test(d) && (await cuenta('[data-bloque-deuda="eric"][data-pagado="1"]')) === 1, 'pagado a ERIC: en verde y baja el total')
            await foto(`${aMano ? 'amano' : 'ruta'}_4_pagado`)
          }
          await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
          await toca('[data-pantalla-cuentas] [aria-label="Atrás"]')
        }
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().ponerPestana('mia'); return true })()`)
        await a.esp(900)
        const mia = await texto('[aria-labelledby="titulo-presupuesto"]')
        debe(/Te deben (10|20)/.test(mia) && /Debes 3,50/.test(mia) && /Pagó ALI/.test(mia) && /54 € entre 4/.test(mia) && !/tu parte/i.test(mia), `Mi cuenta: la fila partida, «Pagó ALI» y «54 € entre 4»: ${mia.slice(0, 220)}`)
        await foto(`${aMano ? 'amano' : 'ruta'}_6_micuenta`)
        await ev(`(async () => { (await import('/src/store/usePresupuestoUi.ts')).usePresupuestoUi.getState().cerrar?.(); return true })()`)
        await a.esp(900)
      }
    } finally {
      await a.cerrar()
    }
  }
}
console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
