// (V129h) Borrar es borrar todo: sin hoja de confirmar, con [Deshacer], la papelera en «Útil para el viaje» y el borrado en directo.
// `node scripts/destino/pruebaV129h.mjs` (solo código) · `APP_URL=http://localhost:5199 node scripts/destino/pruebaV129h.mjs app` (un Chrome, sin Supabase).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const lee = (p) => fs.readFileSync(`src/${p}`, 'utf8')

console.log('Código')
const botones = lee('components/route/reservas/BotonesDeReserva.tsx')
debe(!/<HojaEliminarReserva\s+que=\{que\}\s+datos=\{datos\}\s+pregunta/.test(botones) && /else quitarConDeshacer\(/.test(botones), 'la papelera borra al momento, sin hoja de confirmar')
debe(/conDeshacer: true, alDeshacer: restaurar/.test(lee('store/useAddFlowStore.ts')), 'con [Deshacer], que devuelve también los papeles')
debe(/setAccommodationAddress\(null\)/.test(lee('lib/quitarAlojamiento.ts')), 'sin ningún hotel, la dirección vieja no se queda')
debe(!/Quitar el seguro\s*<\/button>/.test(lee('components/route/reservas/HojaSeguro.tsx')), 'fuera «Quitar el seguro» de abajo')
debe(/<PapeleraRoja/.test(lee('components/route/reservas/TarjetaDeSeguro.tsx')) && /<PapeleraRoja/.test(lee('components/route/reservas/UtilParaElViaje.tsx')), 'la papelera arriba en «Útil para el viaje»')
debe(/event: 'DELETE', schema: 'public', table: 'documentos_de_entrada'/.test(lee('lib/compartidoTiempoReal.ts')), 'los borrados llegan al otro móvil')

if (process.argv[2] === 'app') {
  const { abrir, R } = await import('./_montajeV76_b.mjs')
  for (const lanza of [true, false]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, montar } = await abrir(lanza)
    const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
    const clic = async (s, t = 1100) => {
      await ev(`(() => { document.querySelector(${JSON.stringify(s)})?.click(); return true })()`)
      await a.esp(t)
    }
    const aviso = () => ev("(await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast")
    const deshacer = () => ev("((await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().undo(), true)")
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        await montar({ modo: 'bookings', coche: { id: 'coche-1', provider: 'Sixt', startDate: '2027-01-19', endDate: '2027-01-21', horaRecogida: '10:00', horaDevolucion: '10:00', lugarRecogida: 'Aeropuerto', lugarDevolucion: 'Aeropuerto' } })
        await ev(`(${R}.setState((q) => ({ route: { ...q.route, ${aMano ? "planMode: 'manual'," : ''} accommodationAddress: 'Via del Corso, 10' }, insuranceBooking: { id: 'seg-1', provider: 'Iati', startDate: '2027-01-19', endDate: '2027-01-21' } })), true)`)
        await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('aloj') ?? true")
        await a.esp(1600)
        if (!(await hay('[data-papelera="alojamiento"]'))) await clic('[data-cabecera-clara="alojamiento"]')
        await clic('[data-papelera="alojamiento"]', 1500)
        let t = await aviso()
        debe(!(await hay('[data-papelera="alojamiento"]')) && !(await hay('[data-hoja-eliminar]')), 'hotel: se va al momento, sin preguntar')
        debe(Boolean(t?.conDeshacer || t?.previous), `con [Deshacer]: ${t?.message}`)
        debe((await ev(`${R}.getState().route.accommodationAddress ?? null`)) === null, 'la dirección vieja se ha borrado')
        await deshacer()
        await a.esp(1200)
        debe((await ev(`${R}.getState().route.accommodationAddress`)) === 'Via del Corso, 10' && (await hay('[data-papelera="alojamiento"]')), '[Deshacer] lo devuelve')
        await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('util') ?? true")
        await a.esp(1200)
        const seguro = await hay('[data-papelera="seguro"]')
        debe(seguro, 'seguro: la papelera arriba, junto al lápiz')
        if (seguro) {
          await clic('[data-papelera="seguro"]', 1500)
          debe(!(await hay('[data-seguro-puesto]')) && Boolean((await aviso())?.message), 'seguro: borrado al momento')
          await deshacer()
          await a.esp(1200)
          debe(await hay('[data-seguro-puesto]'), 'seguro: vuelve con [Deshacer]')
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
