// (V120f) El dorado con lo más oscuro en el centro, el botón claro de borde dorado y la sombra de los billetes que sigue la forma (se ve el mordisco).
//   node scripts/destino/pruebaV120f.mjs          → código (sin navegador)
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV120f.mjs app   → además, en la app (Chrome, sin Supabase): Roma y Lanzarote, «nuestra ruta» y «la hago yo»
//   CAPTURAS=<carpeta> deja capturas ahí
import fs from 'node:fs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 400)}`)
}
const leer = (f) => fs.readFileSync(f, 'utf8')

console.log('A. El código')
const oro = leer('src/components/ui/botonesOro.ts')
const css = leer('src/index.css')
const DEGRADADO = 'linear-gradient(135deg,#F6E7BD 0%,#D9BC7C 35%,#B58A2E 62%,#E9CF8E 100%)'
const sinEspacios = (s) => s.replace(/\s+/g, '').toLowerCase()
debe(oro.includes(DEGRADADO), 'el dorado, con lo más oscuro en el centro')
debe(sinEspacios(css).includes(sinEspacios(DEGRADADO)) && /--dorado-pestana: linear-gradient\(145deg/.test(css), '(V122) .btn-champan con el dorado de Design; la pestaña marcada, con el suyo de antes')
debe(/BOTON_CLARO: CSSProperties = \{ background: '#FFFDF8', border: '1px solid rgba\(181,138,46,\.5\)', color: '#6E4E14' \}/.test(oro) && /\.btn-claro \{\s*background-color: #FFFDF8;\s*border: 1px solid rgba\(181, 138, 46, 0\.5\);\s*color: #6E4E14;/.test(css), 'BOTON_CLARO y .btn-claro son el mismo')
for (const f of ['reservas/LlegadaYVuelta', 'reservas/AlojamientoReservas', 'reservas/CocheDeViaje']) debe(!/border border-text\/20 bg-white/.test(leer(`src/components/route/${f}.tsx`)), `${f}: sin botón blanco de borde gris`)
const bil = leer('src/components/route/reservas/BilleteMarmol.tsx')
debe(bil.includes("filter: 'drop-shadow(0 14px 18px rgba(70,50,15,.22)) drop-shadow(0 2px 3px rgba(70,50,15,.12))'") && /data-billete-contorno[\s\S]{0,200}<path d=\{forma\}/.test(bil), 'la sombra es un filter sobre la forma del billete, sin contenido dentro')

if (process.argv[2] === 'app') {
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
  for (const lanza of [false, true]) {
    const NOM = lanza ? 'Lanzarote' : 'Roma'
    const { a, ev } = await abrirViaje(lanza)
    const foto = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 85))
    const reservas = () => ev(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Reservas/i.test(x.textContent))?.click(); return true })()`)
    try {
      for (const aMano of [false, true]) {
        const de = aMano ? 'la hago yo' : 'nuestra ruta'
        console.log(`${NOM} · ${de}`)
        await ev(`(async () => {
          const st = ${R}; const r = JSON.parse(window.__base)
          st.setState({ route: { ...r, ${aMano ? "planMode: 'manual'," : ''} }, screen: 'route' })
          st.getState().setActiveDayId(null); st.getState().setMode('explore')
          return true })()`)
        await a.esp(800)
        await reservas()
        await a.esp(1500)
        // Sin vuelos: los botones de «Llegada y vuelta», abiertos.
        await ev(`(() => { document.querySelector('[data-llegada-vacia]')?.click(); return true })()`)
        await a.esp(900)
        const b = await ev(`(() => { const c = document.querySelector('[data-anadir-mi-vuelo]'); const o = document.querySelector('[data-buscar-vuelos]'); if (c) c.scrollIntoView({ block: 'center' }); return { claro: c ? [getComputedStyle(c).borderTopColor, getComputedStyle(c).color, Boolean(c.querySelector('svg'))] : null, oro: o ? getComputedStyle(o).backgroundImage : null } })()`)
        if (b.claro) debe(/181, 138, 46/.test(b.claro[0]) && b.claro[1] === 'rgb(110, 78, 20)' && b.claro[2], `[Añadir mi vuelo]: borde dorado, letra dorado oscuro e icono ${JSON.stringify(b.claro)}`)
        if (b.oro) debe(/181, 138, 46\) 62%/.test(b.oro), `[Buscar vuelos]: ${b.oro}`)
        await a.esp(500)
        await foto(`${aMano ? 'mano' : 'ruta'}_botones`)
        // Con vuelo puesto: el billete.
        await ev(`(async () => {
          const st = ${R}; const r = st.getState().route
          st.setState({ route: { ...r, arrivalCompania: 'Vueling', arrivalCodigo: 'VY6100', arrivalFlightTime: '10:35', arrivalOrigin: 'Barcelona', arrivalMode: 'plane' } })
          return true })()`)
        await a.esp(1500)
        const m = await ev(`(() => { const t = document.querySelector('[data-billete-marmol]'); if (!t) return null; t.scrollIntoView({ block: 'center' }); const c = t.querySelector('[data-billete-contorno]'); let corta = null; for (let p = t.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflow !== 'visible') { const r = p.getBoundingClientRect(), q = t.getBoundingClientRect(); corta = { lados: Math.round(Math.min(q.left - r.left, r.right - q.right)), cls: String(p.className).slice(0, 80) }; break } } return { filtro: c ? getComputedStyle(c).filter : '', delBillete: getComputedStyle(t).filter, hueco: corta } })()`)
        debe(m && /drop-shadow/.test(m.filtro) && m.delBillete === 'none', `la sombra sigue la forma, sin filter en el billete ${JSON.stringify(m)}`)
        await a.esp(700)
        await foto(`${aMano ? 'mano' : 'ruta'}_billete`)
      }
    } finally {
      await a.cerrar()
    }
  }
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
