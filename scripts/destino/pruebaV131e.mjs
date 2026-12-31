// V131e: la hoja «Ver por fuera» de la primera vez, sin [Deshacer], [Añadir a alguien] en dorado, Teguise con su castillo y Naia fuera.
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV131e.mjs
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin pase y con él. CAPTURAS=carpeta deja fotos. Sin Supabase real. Un solo navegador cada vez.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 600))
}

const lz = JSON.parse(fs.readFileSync('data/pipeline_v2/lanzarote.json', 'utf8'))
debe(lz.van_juntos.some((g) => g.sitios.join('+') === 'Teguise (villa)+Castillo de Santa Bárbara'), 'Teguise va con el Castillo de Santa Bárbara')
debe(!/\bNaia\b/.test(fs.readFileSync('data/dias/lanzarote/_restaurantes.json', 'utf8')), 'Naia ya no está en los restaurantes')
debe(!/withUndo/.test(fs.readFileSync('src/lib/marcarPorFuera.ts', 'utf8')), 'poner y quitar «por fuera» sin [Deshacer]')

for (const lanza of [false, true]) {
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const texto = (s) => ev(`document.querySelector(${JSON.stringify(s)})?.innerText.replace(/\\s+/g, ' ').trim() ?? ''`)
  const clic = async (s) => {
    const ok = await ev(`(() => { const b = document.querySelector(${JSON.stringify(s)}); b?.click(); return Boolean(b) })()`)
    await a.esp(900)
    return ok
  }
  const opcion = async (rotulo) => {
    await ev(`(() => { [...document.querySelectorAll('[role=dialog] button')].find((b) => b.innerText.includes(${JSON.stringify(rotulo)}))?.click(); return true })()`)
    await a.esp(900)
  }
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await a.esp(500)
    await a.captura(`${CAPTURAS}/${lanza ? 'lanza' : 'roma'}_${nombre}.jpg`, 80)
  }
  const hayAviso = () => ev(`(async () => Boolean((await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast))()`)
  try {
    for (const aMano of [false, true]) {
      for (const pase of ['sin', 'con']) {
        const NOM = `${lanza ? 'lanza' : 'roma'} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${pase} pase`
        console.log(NOM)
        await montar({ modo: 'days' })
        await ev(`(async () => { const s = ${R}; window.__sinHojaPorFuera = false; localStorage.removeItem('trazo:por-fuera:explicado'); s.getState().setDevSimulatedTodayIso('2026-09-01'); if (${aMano}) s.setState((q) => ({ route: { ...q.route, planMode: 'manual' } })); (await import('/src/store/useSinPasePrueba.ts')).useSinPasePrueba.setState({ sinPase: ${pase === 'sin'}, leido: true }); (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: null }); return true })()`)
        await a.esp(900)
        // La primera parada con entrada que se pueda ver por fuera, y su día.
        const elegida = await ev(`(async () => {
          const r = ${R}.getState().route
          const info = await (await import('/src/lib/destinationExcursions.ts')).fetchDestinationExcursions(r.destination)
          for (const d of r.days) for (const s of d.stops) if (info.entradasPorSitio?.[s.name] && !s.isFreeTour && !s.passThrough && s.visitMode !== 'fuera' && !info.porFuera.soloDentro.includes(s.name)) return { dia: d.id, nombre: s.name }
          return null })()`)
        if (!elegida) { debe(false, `${NOM}: no hay parada con entrada`); continue }
        await ev(`(async () => { ${R}.getState().setActiveDayId('${elegida.dia}'); return true })()`)
        await a.esp(2800)
        const menu = async () => {
          const ok = await ev(`(() => { for (const b of document.querySelectorAll('[aria-label="Opciones de la parada"]')) { let p = b; for (let i = 0; i < 6 && p; i++) { p = p.parentElement; if (p?.querySelectorAll('[aria-label="Opciones de la parada"]').length > 1) break; if (p?.innerText?.includes(${JSON.stringify(elegida.nombre)})) { b.click(); return true } } } return false })()`)
          await a.esp(1200)
          return ok
        }
        const porFuera = () => ev(`(async () => Boolean(${R}.getState().route.entradasPorFuera?.includes(${JSON.stringify(elegida.nombre)})))()`)
        debe(await menu(), `${NOM}: se abre el menú de ${elegida.nombre}`)
        await opcion('Solo lo veré por fuera')
        const hoja = await texto('[data-hoja-opciones="por-fuera-primera-vez"], [data-hoja="por-fuera-primera-vez"]')
        const frase = await texto('[data-por-fuera-frase]')
        debe(/^Irás .+ igualmente, pero (lo|la|los|las) verás solo por fuera\. Por eso no necesitas entrada\.$/.test(frase), `${NOM}: la frase (${frase})`)
        debe(/Para volver a ver(lo|la|los|las) por dentro:/.test(await texto('[data-por-fuera-volver]')) && /Quiero entrar/.test(await texto('[data-por-fuera-volver]')), `${NOM}: el recuadro de cómo volver`)
        debe(await ev(`(() => { const c = document.querySelector('[data-por-fuera-cancelar]'); const s = document.querySelector('[data-por-fuera-si]'); if (!c || !s) return false; const d = s.closest('[role=dialog]'); return Math.abs(c.getBoundingClientRect().top - s.getBoundingClientRect().top) < 3 && !d.querySelector('[aria-label=Cerrar]') })()`), `${NOM}: [Cancelar] y [Verlo por fuera] lado a lado, sin ✕ ${hoja.slice(0, 40)}`)
        debe(!(await porFuera()), `${NOM}: hasta confirmar no cambia nada`)
        await foto(`${aMano ? 'amano_' : ''}${pase}_primera_vez`)
        await clic('[data-por-fuera-si]')
        if (await hay('[data-tambien-si]')) await clic('[data-tambien-no]')
        await a.esp(900)
        debe(await porFuera(), `${NOM}: queda por fuera`)
        debe(!(await hayAviso()) && !(await ev(`/Deshacer/.test(document.body.innerText)`)), `${NOM}: sin [Deshacer] al ponerlo por fuera`)
        // Vuelta a por dentro, sin aviso.
        await menu()
        await opcion('Quiero entrar')
        debe(!(await porFuera()), `${NOM}: «Quiero entrar» lo devuelve por dentro`)
        debe(!(await hayAviso()) && !(await ev(`/Deshacer/.test(document.body.innerText)`)), `${NOM}: sin [Deshacer] al volver por dentro`)
        // La segunda vez, directo.
        await menu()
        await opcion('Solo lo veré por fuera')
        debe(!(await hay('[data-por-fuera-si]')), `${NOM}: la segunda vez ya no sale la hoja`)
        if (await hay('[data-tambien-si]')) await clic('[data-tambien-no]')
        debe(await porFuera(), `${NOM}: la segunda vez, directo`)
        // Desde RESERVAS, la primera vez también sale (misma función).
        await ev(`(async () => { localStorage.removeItem('trazo:por-fuera:explicado'); const s = ${R}; s.getState().ponerPorFuera(s.getState().route.entradasPorFuera ?? [], false); (await import('/src/lib/marcarPorFuera.ts')).marcarSoloPorFuera([${JSON.stringify(elegida.nombre)}], ${JSON.stringify(elegida.nombre)}); return true })()`)
        await a.esp(1200)
        debe(await hay('[data-por-fuera-si]'), `${NOM}: sale también por la puerta de RESERVAS`)
        await clic('[data-por-fuera-cancelar]')
        debe(!(await porFuera()) && !(await hay('[data-por-fuera-si]')), `${NOM}: [Cancelar] no cambia nada`)
        await ev(`(() => { window.__sinHojaPorFuera = true; return true })()`)
      }
    }
    debe(!a.errores?.length, `sin errores en la página (${(a.errores ?? []).slice(0, 2).join(' | ')})`)
  } finally {
    await a.cerrar()
  }
}

console.log(`${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
