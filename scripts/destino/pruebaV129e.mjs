// (V129e) Coche y alojamiento: mapa en la recogida y la devolución, «Buscar en el mapa», «cómo llegar» en la lista y quedarse en RESERVAS.
// `node scripts/destino/pruebaV129e.mjs` (solo código) · `APP_URL=http://localhost:5199 node scripts/destino/pruebaV129e.mjs app` (un Chrome, sin Supabase).
import fs from 'node:fs'

process.env.TARJETAS_ABIERTAS = '1'

let n = 0
let fallos = 0
const debe = (ok, que) => {
  n++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const lee = (p) => fs.readFileSync(p, 'utf8')

console.log('Código')
debe(!/colocad[oa] a las|Hemos colocado tu|avisoDeColocada/.test(lee('src/lib/colocadaEnDias.ts') + lee('src/lib/despuesDeReservar.ts') + lee('src/store/useRouteStore.ts')), 'añadir una reserva no lleva aviso de «colocado»')
debe(!/MapaPequenoDelAlojamiento|BotonComoLlegarAlojamiento|MapaDelAlojamiento/.test(lee('src/components/route/reservas/AlojamientoReservas.tsx')), 'la tarjeta del hotel va sin mapa, sin [Cambiar] y sin botón dorado')
debe(/puntoDevolucion/.test(lee('src/components/route/reservas/ReservaDelCoche.tsx')), 'la devolución guarda su punto')

if (process.argv[2] === 'app') {
  const { abrir, R } = await import('./_montajeV76_b.mjs')
  for (const lanza of [true, false]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const x = await abrir(lanza)
    const { a, ev, montar, poner, hora } = x
    await ev('(window.__sinAnadirAMano = true)')
    const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
    const texto = (s) => ev(`(document.querySelector(${JSON.stringify(s)})?.innerText ?? '').replace(/\\s+/g, ' ').trim()`)
    const pulsar = async (s, t = 900) => {
      await ev(`(() => { document.querySelector(${JSON.stringify(s)})?.click(); return true })()`)
      await a.esp(t)
    }
    const modo = () => ev(`${R}.getState().mode`)
    const aviso = () => ev("(await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast?.message ?? ''")
    try {
      for (const aMano of [false, true]) {
        for (const pase of ['gratis', 'pago']) {
          const P = `${NOM} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${pase === 'gratis' ? 'sin pase' : 'con pase'}`
          console.log(P)
          await montar({ modo: 'bookings', coche: null })
          if (aMano) await ev(`(${R}.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })), true)`)
          await ev(`(sessionStorage.setItem('trazo:version', ${JSON.stringify(pase)}), true)`)
          // El buscador de calles, simulado: «Aeropuerto…» se encuentra; lo inventado, no.
          await ev(`(() => { if (!window.__real) window.__real = window.fetch; window.fetch = async (u, o) => { if (String(u).includes('photon.komoot.io')) { const q = decodeURIComponent(String(u)).toLowerCase(); const si = q.includes('aeropuerto'); return new Response(JSON.stringify({ features: si ? [{ geometry: { coordinates: [${lanza ? '-13.605, 28.945' : '12.59, 41.80'}] }, properties: { type: 'house', name: 'Aeropuerto de ${lanza ? 'Lanzarote' : 'Ciampino'}' } }] : [] }), { status: 200 }) } return window.__real(u, o) }; return true })()`)
          await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('coche') ?? true")
          await a.esp(1500)
          if (lanza) await pulsar('[data-anadir-coche]')
          else {
            await ev("(await import('/src/store/useAnadirReservaStore.ts')).useAnadirReservaStore.getState().abrirMenu() ?? true")
            await a.esp(1100)
            await pulsar('[data-casilla-anadir="coche"]')
          }
          await a.esp(1200)
          if (!(await hay('[data-reserva-coche-campos]'))) await pulsar('[data-subir-reserva-mano]', 1500)
          debe(await hay('[data-reserva-coche-campos]'), 'se abre la hoja del coche')
          await hora('[data-reserva-coche-hora="horaRecogida"] [data-campo-de-hora]')
          await hora('[data-reserva-coche-hora="horaDevolucion"] [data-campo-de-hora]')
          const salir = (clave) => ev(`(() => { const e = document.querySelector('[data-reserva-coche-campo="${clave}"]'); e.focus(); e.blur(); return true })()`)
          const lugar = `Aeropuerto de ${lanza ? 'Lanzarote' : 'Ciampino'}`
          await poner('[data-reserva-coche-campo="lugarRecogida"]', lugar)
          await salir('lugarRecogida')
          await poner('[data-reserva-coche-campo="lugarDevolucion"]', 'xxxx yyyy')
          await salir('lugarDevolucion')
          await a.esp(2500)
          const rec = '[data-reserva-coche-mapa="lugarRecogida"]'
          const dev = '[data-reserva-coche-mapa="lugarDevolucion"]'
          debe((await hay(`${rec} [data-mapa-pequeno-alojamiento]`)) && /Puesto en el mapa · Mover/.test(await texto(rec)), `recogida en el mapa: ${await texto(rec)}`)
          debe((await hay(`${dev} [data-mapa-sin-punto]`)) && /xxxx yyyy/.test(await texto(dev)) && /No lo encontramos · Buscar en el mapa/.test(await texto(dev)), `devolución no encontrada, en gris: ${await texto(dev)}`)
          await poner('[data-reserva-coche-campo="lugarDevolucion"]', lugar)
          await salir('lugarDevolucion')
          await a.esp(2000)
          debe(await hay(`${dev} [data-mapa-pequeno-alojamiento]`), 'la devolución también con su mapa, aunque sea el mismo sitio')
          await pulsar('[data-reserva-coche-guardar]', 1800)
          if (await hay('[data-revisa-las-horas]')) await pulsar('[data-guardar-igualmente]', 1500)
          debe((await modo()) === 'bookings', `al guardar se queda en RESERVAS (${await modo()})`)
          debe(!/colocad/i.test(await aviso()), `sin aviso de «colocado» («${await aviso()}»)`)
          if (!(await hay('[data-coche-tarjeta]')) && (await hay('[data-cabecera-coche-alquiler]'))) await pulsar('[data-cabecera-coche-alquiler]')
          if (!(await hay('[data-coche-tu-reserva]'))) await ev(`(() => { const t = document.querySelector('[data-coche-tarjeta]'); (t?.querySelector('[data-alojamiento-fila]') ?? t?.querySelector('[data-fila-despliega], [data-vuelo-abrir]'))?.click(); return true })()`)
          await a.esp(900)
          // (V129u §4) Los datos van en «Más datos», plegado.
          await ev(`(() => { const m = document.querySelector('[data-coche-tarjeta] [data-mas-datos-grupo="cerrado"] [data-mas-datos-fila]'); m?.click(); return true })()`)
          await a.esp(600)
          const filas = await texto('[data-coche-tu-reserva]')
          debe(/Recogida · \S+ \d+ · \d\d:\d\d/.test(filas) && /Devolución · \S+ \d+ · \d\d:\d\d/.test(filas), `las dos filas con día y hora: ${filas}`)
          const enlaces = await ev(`[...document.querySelectorAll('[data-coche-tu-reserva] [data-como-llegar]')].map((e) => e.href).join(' ')`)
          debe(enlaces.split(' ').filter((h) => h.includes('google.com/maps/dir')).length === 2, 'las dos con «cómo llegar»')
          // El alojamiento: la dirección con su «cómo llegar», sin mapa.
          await ev(`(${R}.setState((q) => ({ route: { ...q.route, accommodationAddress: 'Via Nazionale 22, Roma' } })), true)`)
          await ev("(await import('/src/store/useReservasFocusStore.ts')).useReservasFocusStore.getState().pedir('alojamiento') ?? true")
          await a.esp(1500)
          if (!(await hay('[data-alojamiento-clave]'))) { await pulsar('[data-cabecera-clara="alojamiento"]', 1200) }
          if (!(await hay('[data-rejilla-datos="aloj"]'))) await ev(`(() => { const t = document.querySelector('[data-alojamiento-clave]'); (t?.querySelector('[data-alojamiento-fila]') ?? t?.querySelector('[data-fila-despliega]'))?.click(); return true })()`)
          await a.esp(900)
          // (V129u §4) Los datos van en «Más datos», plegado.
          await ev(`(() => { const m = document.querySelector('[data-alojamiento-clave] [data-mas-datos-grupo="cerrado"] [data-mas-datos-fila]'); m?.click(); return true })()`)
          await a.esp(600)
          const caja = '[data-alojamiento-caja]'
          debe((await hay(`${caja} [data-fila-como-llegar="direccion"] [data-como-llegar]`)) && /Dirección Via Nazionale 22/.test(await texto(`${caja} [data-fila-como-llegar="direccion"]`)), `la dirección con «cómo llegar»: ${await texto(caja)}`)
          debe(!(await hay(`${caja} [data-mapa-pequeno-alojamiento]`)) && !(await hay(`${caja} [data-como-llegar-alojamiento]`)), 'sin mapa ni botón dorado en la tarjeta')
        }
      }
    } finally {
      a.cerrar()
    }
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
