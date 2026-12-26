// (V125f) Guardar el papel del hotel es gratis; la dirección en UN bloque; con el teclado, el fondo oscurecido y la hoja hasta abajo.
//   sin argumentos: el código. `app` (APP_URL): Chrome, Roma y Lanzarote, sin pase y con pase.
import fs from 'node:fs'

let n = 0
let mal = 0
const debe = (ok, que) => {
  n++
  if (!ok) mal++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const leer = (p) => fs.readFileSync(p, 'utf8')
console.log('A. El código')
debe(!/candado=\{sinPase\}/.test(leer('src/components/route/reservas/LaReservaEnHoja.tsx')) && /sinPase \? \(\{ leida: false \}/.test(leer('src/components/route/reservas/LaReservaEnHoja.tsx')), 'la reserva del hotel y del coche se guarda sin candado (sin pase, sin leer)')
debe(/box-shadow: 0 0 0 100vmax/.test(leer('src/index.css')), 'con el teclado, detrás oscurecido entero')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev, hay } = await abrirViaje(lanza)
    try {
      const poner = async (version) => {
        await ev(`(async () => {
          sessionStorage.setItem('trazo:version', '${version}')
          const st = ${R}; const r = JSON.parse(window.__base)
          st.setState({ route: { ...r, accommodationAddress: null, accommodationPoint: null, accommodationZone: null }, screen: 'route', accommodationSelections: {}, reservations: [] })
          const s = (await import('/src/store/useSyncStore.ts')).useSyncStore; s.setState({ activeTripId: r.id, savedTrips: [] })
          return true })()`)
        await a.esp(1200)
        await ev(`(async () => { const t = await import('/src/lib/tuAlojamiento.ts'); const seg = t.estanciasDelViaje(${R}.getState().route)[0]; (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().abrirTuAlojamiento(seg.segmentDayId, null); return true })()`)
        await a.esp(1800)
      }
      const escribir = (sel, v) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(v)}); e.dispatchEvent(new Event('input', { bubbles: true })); return true })()`)
      const ver = (sel) => ev(`(() => { document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: 'center' }); return true })()`)
      const cerrar = () => ev(`(async () => { (await import('/src/store/useAlojamientoUi.ts')).useAlojamientoUi.getState().cerrarHoja(); return true })()`)
      for (const version of ['gratis', 'completa']) {
        console.log(`${NOM} · ${version === 'gratis' ? 'sin pase' : 'con pase'}`)
        await poner(version)
        debe(await hay('[data-bloque-direccion] [data-alojamiento-poner-en-mapa]') && await hay('[data-bloque-direccion] [data-alojamiento-direccion]'), 'un bloque con el mapa y la dirección')
        debe(await hay(version === 'gratis' ? '[data-bloque-direccion] [data-alojamiento-candado="zona"]' : '[data-bloque-direccion] [data-zona-desplegable]'), 'la zona, dentro del bloque')
        debe((await hay('[data-bloque-direccion] [data-tarjeta-pase]')) === (version === 'gratis'), 'el aviso del pase como pie, solo sin pase')
        debe(await hay('[data-bloque-papel="reserva-alojamiento"] [data-con-candado="0"]'), '«La reserva», sin candado')
        await ver('[data-bloque-direccion]')
        await a.esp(500)
        if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM}_f_${version}.jpg`, 85)
        if (version === 'gratis') {
          await ev(`(async () => { const i = document.querySelector('[data-bloque-papel="reserva-alojamiento"]').parentElement.querySelector('input[type=file]'); const dt = new DataTransfer(); dt.items.add(new File([new Uint8Array([37,80,68,70])], 'mi-reserva.pdf', { type: 'application/pdf' })); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true })()`)
          await a.esp(1500)
          debe(/mi-reserva\.pdf/.test(await ev(`document.querySelector('[data-bloque-papel="reserva-alojamiento"]').innerText`)), 'sin pase el papel se queda puesto')
          debe(!(await hay('[data-lista-del-pase], [data-hoja="documento-pase"]')), 'y no sale el pase')
        }
        await escribir('[data-alojamiento-direccion]', 'Via Nazionale 12')
        await a.esp(900)
        debe(!(await hay('[data-zona-desplegable], [data-alojamiento-candado="zona"]')), 'con dirección, la zona desaparece')
        // El teclado: se finge lo que pone `tecladoDeHojas`.
        await ev(`(() => { const h = document.documentElement; h.setAttribute('data-teclado', '1'); h.style.setProperty('--vv-top', '0px'); h.style.setProperty('--vv-bottom', '340px'); return true })()`)
        await a.esp(600)
        debe(/100vmax|rgba\(20, 16, 10/.test(await ev(`getComputedStyle(document.querySelector('[data-bloque-direccion]').closest('[role=dialog]')).boxShadow`)), 'con el teclado, fondo oscurecido')
        if (CAPTURAS && version === 'gratis') await a.captura(`${CAPTURAS}/${NOM}_f_teclado.jpg`, 85)
        await ev(`(() => { const h = document.documentElement; h.removeAttribute('data-teclado'); h.style.removeProperty('--vv-bottom'); return true })()`)
        await cerrar()
        await a.esp(800)
      }
    } finally {
      await a.cerrar?.()
    }
  }
}
console.log(`${n} comprobaciones, ${mal} fallos`)
process.exit(mal ? 1 : 0)
