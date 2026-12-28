// (V129g) Coche de cada uno («¿Vas en el coche de ERIC?»), la pastilla «¿No vas a conducir?» y [Su vuelo] / [Su alojamiento].
// `node scripts/destino/pruebaV129g.mjs` (solo código) · `APP_URL=http://localhost:5199 node scripts/destino/pruebaV129g.mjs app` (un Chrome, sin Supabase).
import fs from 'node:fs'
import { textoDelAviso } from '../../shared/avisos/textos.js'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const lee = (p) => fs.readFileSync(`src/${p}`, 'utf8')

console.log('Código')
debe(/ERIC te ha añadido al vuelo de ida a Roma/.test(textoDelAviso({ tipo: 'reserva_grupo', payload: { caso: 'anadido', quien: 'Eric', cosa: 'vuelo', cual: 'ida', destino: 'Roma' } })), 'el aviso, con el texto de la campana')
debe(/¿No vas a conducir\? <b[^>]*>Ver excursiones<\/b>/.test(lee('components/route/reservas/CocheDeViaje.tsx')), 'la pastilla «¿No vas a conducir? Ver excursiones»')
debe(!/\+ Su (\$\{noun\}|alojamiento)/.test(lee('components/route/reservas/VuelosDelGrupo.tsx') + lee('components/route/reservas/AlojamientoReservas.tsx')), '[Su vuelo] y [Su alojamiento], sin «+»')

if (process.argv[2] === 'app') {
  const { abrir, R } = await import('./_montajeV76_b.mjs')
  const { a, ev, montar } = await abrir(true)
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
  const clic = async (s, t = 1100) => {
    await ev(`(() => { document.querySelector(${JSON.stringify(s)})?.click(); return true })()`)
    await a.esp(t)
  }
  const gente = (yo) => ev(`(async () => { const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido; const p = (id, nombre, admin) => ({ id, nombre, inicial: nombre[0].toUpperCase(), foto: null, esAdmin: admin, permiso: 'admin', esYo: id === ${JSON.stringify(yo)}, personaId: null }); v.getState().poner({ tripId: ${R}.getState().route.id, gente: [p('yo', 'eric', true), p('ali', 'ali', false)] }); return true })()`)
  try {
    for (const aMano of [false, true]) {
      console.log(`Lanzarote · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
      for (const sale of ['si', 'no']) {
        await montar({ modo: 'bookings', coche: { id: 'coche-eric', provider: 'Sixt', startDate: '2027-01-19', endDate: '2027-01-21', horaRecogida: '10:00', horaDevolucion: '10:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Aeropuerto' } })
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; (await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] }); (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id }); st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: { coche: ['yo'] }, quienVaEn: {} } }); return true })()`)
        await gente('ali')
        await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('coche') ?? true")
        await a.esp(1600)
        const t = await texto('[data-bloque-coche]')
        debe(/¿Vas en el coche de ERIC\?/.test(t) && /Añadir mi coche/.test(t) && /Buscar coche/.test(t) && /Falta/.test(t), `quien no va en ningún coche puede poner el suyo: ${t}`)
        debe(/¿No vas a conducir\? Ver excursiones/.test(t), 'con la pastilla')
        await clic(`[data-pregunta-coche] [data-pregunta-${sale}]`, 1500)
        const d = await texto('[data-bloque-coche]')
        if (sale === 'si') debe(!(await hay('[data-pregunta-coche]')) && (await hay('[data-coche-estado="listo"]')) && (await hay('[data-coche-tarjeta]')), `[Sí]: ya va en ese coche: ${d}`)
        else debe(!(await hay('[data-pregunta-coche]')) && (await hay('[data-coche-estado="sin-coche"]')) && /Sin coche/.test(d) && (await hay('[data-anadir-coche]')), `[No]: «✓ Sin coche» y el bloque: ${d}`)
      }
      // ERIC (administra) no ve nada de ALI en el coche; [Su vuelo] con la app quita la tarjeta.
      await gente('yo')
      await a.esp(1200)
      debe(!/ALI/.test(await texto('[data-bloque-coche]')), 'ERIC no ve nada de ALI en el coche')
      await ev(`(${R}.setState((q) => ({ route: { ...q.route, cuentasEntre: { llegada: ['yo'], vuelta: ['yo'] }, preguntasQuitadas: [] } })), true)`)
      await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('llegada') ?? true")
      await a.esp(1600)
      await clic('[role=dialog] [aria-label=Cerrar]', 900)
      if (await hay('[data-sin-vuelo="arrival"]')) {
        await clic('[data-sin-vuelo="arrival"] [data-pregunta-no]')
        debe(!(await hay('[data-sin-vuelo="arrival"]')) && !(await hay('[role=dialog]')), '[Su vuelo] con la app: la tarjeta se va, sin hoja')
        await ev(`(${R}.getState().setCuentasEntre('llegada', ['yo', 'ali']), true)`)
        await a.esp(400)
        await ev(`(${R}.getState().setCuentasEntre('llegada', ['yo']), true)`)
        await a.esp(1200)
        debe(await hay('[data-sin-vuelo="arrival"]'), 'marcada y desmarcada, vuelve a salir')
      } else debe(false, 'no sale la tarjeta «Aún no tiene vuelo»')
    }
  } finally {
    a.cerrar()
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
