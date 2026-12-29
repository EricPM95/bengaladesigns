// (V129z) Lo que quedó de reservas: grupo, nunca nombrar a quien lee, caras, códigos, hotel. Sin pantalla y `app` (Chrome, Roma y Lanzarote).
import fs from 'node:fs'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 500)}`)
}

console.log('A. Sin pantalla')
{
  const { createServer } = await import('vite')
  const v = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent' })
  const { yaVasEn, cosaDe, conQuienCompartes, yaCompartes } = await v.ssrLoadModule('/src/lib/yaVas.ts')
  debe(yaVasEn(cosaDe('vuelo'), true, 'ALI') === 'Ya estás otra vez en este vuelo', '§3: la mía, sin nombres')
  debe(yaVasEn(cosaDe('vuelo'), false, 'ERIC') === 'Ya vas en el vuelo de ERIC', '§3: la de otra persona')
  debe(yaVasEn(cosaDe('entrada', true), true, 'X') === 'Ya estás otra vez en esta entrada', '§3: en femenino')
  const gente = [{ id: 'eric', esAdmin: true }, { id: 'ali' }]
  debe(conQuienCompartes(gente, ['eric', 'ali'], 'ali').id === 'eric' && conQuienCompartes(gente, ['eric', 'ali'], 'eric').id === 'ali', '§3: hotel y coche, con quien administra o con la otra persona')
  debe(yaCompartes('alojamiento', 'ERIC') === 'Ya compartes alojamiento con ERIC', '§3: el texto del hotel')
  const { codigoDeLado } = await v.ssrLoadModule('/src/lib/aeropuertosCiudad.ts')
  const c = (x) => codigoDeLado(x)
  debe(c('Barcelona') === 'BCN' && c('Roma (Fiumicino)') === 'FCO' && c('Roma (Ciampino)') === 'CIA' && c('Roma') === 'Roma' && c('Barcelona (El Prat)') === 'BCN', `§6: códigos (${[c('Barcelona'), c('Roma (Fiumicino)'), c('Roma (Ciampino)'), c('Roma'), c('Barcelona (El Prat)')].join(' ')})`)
  await v.close()
  const sql = fs.readFileSync('supabase/migrations/0119_horas_del_grupo_completas.sql', 'utf8')
  debe(/conSoloHoras\(/.test(fs.readFileSync('src/components/route/reservas/EntradasYFreeTour.tsx', 'utf8')), '§1: las horas de los demás que faltaban entran en «Por reservar»')
  debe(/reservas_privadas_admin/.test(sql) && /'excursion'/.test(sql), '§1: la migración mira lo privado de quien administra y las excursiones')
}

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    const foto = async (x) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${x}.jpg`, 85))
    try {
      for (const aMano of [false, true]) {
        console.log(`${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'}`)
        const montar = async (hotel, zona) => {
          await ev(`(async () => {
            const st = ${R}; const r = JSON.parse(window.__base)
            const { supabase } = await import('/src/lib/supabaseClient.ts')
            const vacio = { select: () => vacio, eq: () => vacio, in: () => vacio, order: () => Promise.resolve({ data: [], error: null }), delete: () => vacio, upsert: () => vacio, then: (ok) => ok({ data: [], error: null }) }
            if (supabase) { supabase.from = () => vacio; supabase.rpc = async () => ({ data: null, error: null }) }
            const { useAlojamientoInfo } = {}
            st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} cuentasEntre: {}, personasSinJutrip: [], accommodationZone: ${JSON.stringify(zona)}, accommodationAddress: null, accommodationPoint: null }, accommodationSelections: ${hotel ? `{ [r.days[0].id]: ${hotel} }` : '{}'} })
            ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
            ;(await import('/src/store/useViajeCompartido.ts')).useViajeCompartido.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'eric peña', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }] })
            ;(await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [], tripId: r.id })
            st.getState().setActiveDayId(null); st.getState().setMode('explore')
            return true })()`)
          await a.esp(1000)
          await ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(1500)
          if (!(await hay('[data-blk="aloj"] [data-tarjeta-crema]'))) { await ev(`(() => { (document.querySelector('[data-cabecera-clara="alojamiento"]') ?? document.querySelector('[data-aloj-cabecera] button'))?.click(); return true })()`); await a.esp(1200) }
        }
        const hotel = `{ name: 'Hotel Prueba', precio: null, reserva: { horaEntrada: '14:00', horaSalida: '11:00', telefono: null, direccion: 'Via Prueba 1' } }`
        await montar(hotel, null)
        const icono = await ev(`document.querySelector('[data-blk="aloj"] [data-icono-documento-tipo="aloj"]')?.getAttribute('data-icono-documento') ?? 'sin icono'`)
        debe(icono === 'falta', `§8: hotel sin papel subido, icono gris con «+» (${icono})`)
        const abre = await ev(`(async () => { let abierto = 0; const antes = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file') { abierto++; return } return antes.call(this) }; document.querySelector('[data-blk="aloj"] [data-icono-documento-tipo="aloj"]')?.click(); await new Promise((x) => setTimeout(x, 400)); HTMLInputElement.prototype.click = antes; return abierto })()`)
        debe(abre === 1, `§8: al tocarlo se abre el selector de archivos (${abre})`)
        await ev(`(async () => { const st = ${R}; const r = st.getState().route; (await import('/src/store/useDocumentosDeEntrada.ts')).useDocumentosDeEntrada.setState({ docs: [{ tipo: 'alojamiento', refId: r.days[0].id, clave: 'comun', subidoPor: 'yo', para: [], nombre: null, localizador: null, personas: null, codigo: null, datos: { archivo: { url: 'data:application/pdf;base64,JVBERi0=', nombre: 'r.pdf' } }, actualizado: new Date().toISOString() }] }); return true })()`)
        await a.esp(700)
        debe((await ev(`document.querySelector('[data-blk="aloj"] [data-icono-documento-tipo="aloj"]')?.getAttribute('data-icono-documento')`)) === 'si', '§8: con la reserva subida, blanco, al momento')
        await foto(`${aMano ? 'mano' : 'ruta'}_hotel`)
        // §5 · La tarjeta que es solo la zona.
        const zona = await ev(`(async () => { const st = ${R}; const { loadDestinationInfo } = await import('/src/lib/destinationInfo.ts').catch(() => ({})); return null })()`)
        void zona
        const zonaId = await ev(`(async () => { const r = JSON.parse(window.__base); const d = await (await fetch('/api/destination-excursions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: r.destination }) })).json(); return (d.zonas_alojamiento ?? [])[0]?.id ?? null })()`)
        if (zonaId) {
          await montar(null, zonaId)
          const tarjeta = '[data-blk="aloj"] [data-tarjeta-crema="aloj"]'
          if (await hay(tarjeta)) {
            debe(!(await hay(`${tarjeta} [data-alojamiento-fila]`)) && !(await hay(`${tarjeta} [data-icono-documento]`)), '§5: solo la zona: ni «Tu reserva» ni icono')
            debe(await hay(`${tarjeta} [data-papelera="alojamiento"], ${tarjeta} [aria-label="Quitar la zona"]`), '§5: lleva su papelera')
            await foto(`${aMano ? 'mano' : 'ruta'}_zona`)
            await ev(`(() => { document.querySelector('${tarjeta} [aria-label="Quitar la zona"]')?.click(); return true })()`)
            await a.esp(600)
            debe(await hay('[role=dialog] [data-boton-hoja="eliminar-confirmar"], [role=dialog] [data-eliminar-confirmar]'), '§5: pregunta antes')
            await ev(`(() => { [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('button')].find((b) => /Sí, eliminar/.test(b.textContent))?.click(); return true })()`)
            await a.esp(800)
            debe((await ev(`${R}.getState().route.accommodationZone ?? null`)) === null, '§5: la zona se quita')
          } else console.log('  (sin pase en este montaje: la zona no pinta tarjeta)')
        }
      }
    } finally {
      await a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
