// V130n: «Lugares pendientes» solo con lo que pone la persona, sin trayecto antes de la primera parada, «+ Añadir día», el menú «···» sin [Deshacer] y «¿También por fuera?».
//   APP_URL=http://localhost:5187 node scripts/destino/pruebaV130n.mjs [app]
//   Roma y Lanzarote, «nuestra ruta» y «la hago yo», con y sin pase. CAPTURAS=carpeta deja fotos. Sin Supabase real. Un solo navegador cada vez.
import fs from 'node:fs'
import { abrir, R } from './_montajeV76_b.mjs'

const CAPTURAS = process.env.CAPTURAS
if (CAPTURAS) fs.mkdirSync(CAPTURAS, { recursive: true })
let n = 0
let fallos = 0
const debe = (cond, texto) => {
  n++
  if (!cond) fallos++
  console.log(cond ? '  bien' : '  MAL', String(texto).slice(0, 4000))
}

for (const lanza of [false, true]) {
  const x = await abrir(lanza)
  const { a, ev, montar } = x
  const hay = (s) => ev(`Boolean(document.querySelector(${JSON.stringify(s)}))`)
  const clic = (s) => ev(`(() => { const e = document.querySelector(${JSON.stringify(s)}); e?.click(); return Boolean(e) })()`)
  const aviso = () => ev(`(async () => { const t = (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.getState().toast; return t ? { texto: t.message, deshacer: Boolean(t.previous || t.conDeshacer || t.alDeshacer) } : null })()`)
  const sinAvisos = () => ev(`(async () => { (await import('/src/store/useAddFlowStore.ts')).useAddFlowStore.setState({ toast: null }); return true })()`)
  try {
    for (const aMano of [false, true]) {
      for (const pase of ['pago', 'gratis']) {
        const NOM = `${lanza ? 'lanza' : 'roma'} · ${aMano ? 'la hago yo' : 'nuestra ruta'} · ${pase === 'pago' ? 'con pase' : 'sin pase'}`
        console.log(NOM)
        await montar({ modo: 'days' })
        await ev(`(sessionStorage.setItem('trazo:version', '${pase}'), true)`)
        // Antes del viaje, recién creado, con algo que el motor no pudo colocar.
        await ev(`(async () => { const s = ${R}; s.getState().setDevSimulatedTodayIso('2026-09-01'); s.setState((q) => ({ route: { ...q.route, days: q.route.days.map((d, i) => ({ ...d, ${aMano ? "dayType: 'manual', " : ''}spareStops: i === 0 ? [{ id: 'sobra-motor', name: 'Sitio que no cabía', time: '', durationMinutes: 60, coordinates: null }] : [] })) } })); s.getState().setActiveDayId(null); return true })()`)
        await a.esp(1200)
        debe(!(await hay('[data-dias-pendientes]')), `${NOM}: viaje recién creado, sin «Lugares pendientes»`)
        const dia = await ev(`(async () => { const r = ${R}.getState().route; return (r.days.find((d) => d.stops.filter((s) => !s.isArrival && !s.isBreak).length >= 3 && !d.isReturnLeg) ?? r.days[0]).id })()`)
        const ultimo = await ev(`(async () => { const r = ${R}.getState().route; return r.days[r.days.length - 1].id })()`)
        // Lo que pone la persona, sí.
        await ev(`(async () => { const { aplicarPropuesta } = await import('/src/lib/hoyCambiarPlanAplicar.ts'); aplicarPropuesta(${R}.getState().route.id, '2026-09-01', { id: 'p', tipo: 'saltar', ops: [{ t: 'sobra_meter', dia: '${dia}', stop: { id: 'mio', name: 'Sitio guardado por mí', time: '', durationMinutes: 45, coordinates: null } }] }); return true })()`)
        await a.esp(900)
        debe(await hay('[data-dias-pendientes]'), `${NOM}: lo que se guarda desde HOY sí sale`)
        debe(!(await ev(`document.querySelector('[data-dias-pendientes]')?.innerText.includes('Sitio que no cabía') ?? false`)), `${NOM}: lo que sobró al crear sigue sin salir`)
        await sinAvisos()

        // Día abierto: nada de trayecto antes de la primera parada.
        await ev(`(${R}.getState().setActiveDayId('${dia}'), true)`)
        await a.esp(2200)
        const primero = () => ev(`(() => { const t = [...document.querySelectorAll('[data-day-id="${dia}"] [data-stop-id], [data-day-id="${dia}"] [data-trayecto-modo], [data-day-id="${dia}"] [data-fila-coche]')]; return t.length ? (t[0].hasAttribute('data-stop-id') ? 'parada' : 'trayecto') : 'nada' })()`)
        const lineaCoche = () => ev(`(() => { const d = document.querySelector('[data-day-id="${dia}"]'); const p = d?.querySelector('[data-stop-id]'); if (!d || !p) return null; const r = document.createRange(); r.setStart(d, 0); r.setEndBefore(p); const t = r.cloneContents().textContent ?? ''; return /En coche ·|A pie ·|\\d+ min · \\d/.test(t) ? t.slice(-90) : '' })()`)
        debe((await primero()) === 'parada' && (await lineaCoche()) === '', `${NOM}: antes de la primera parada no hay trayecto (${await primero()} ${await lineaCoche()})`)
        if (CAPTURAS && pase === 'pago') await a.captura(`${CAPTURAS}/${NOM.replace(/[^a-z]+/gi, '_')}_dia.jpg`)
        // «+ Añadir día»: no con el último abierto.
        const anadir = () => ev(`[...document.querySelectorAll('button[data-edit-tool]')].some((b) => /Añadir día/.test(b.textContent))`)
        const conOtro = await anadir()
        await ev(`(${R}.getState().setActiveDayId('${ultimo}'), true)`)
        await a.esp(1500)
        debe(!(await anadir()), `${NOM}: con el último día abierto no sale «+ Añadir día»`)
        debe(dia === ultimo || conOtro, `${NOM}: con otro día abierto sí sale`)

        if (pase !== 'pago') continue
        // Menú «···»: mover sin aviso; quitar, con [Deshacer].
        await ev(`(${R}.getState().setActiveDayId('${dia}'), true)`)
        await a.esp(2000)
        const abrirMenu = async (i, enDia = dia) => {
          await ev(`(() => { document.querySelectorAll('[data-day-id="${enDia}"] [data-menu-hoja="parada"]')[${i}]?.click(); return true })()`)
          await a.esp(700)
        }
        const opcion = async (re) => {
          const ok = await ev(`(() => { const b = [...document.querySelectorAll('[data-hoja] button, [role=dialog] button')].find((e) => ${re}.test(e.textContent) && !e.disabled); b?.click(); return Boolean(b) })()`)
          await a.esp(900)
          return ok
        }
        // Todo el orden del día: paradas, horas y detrás de qué parada va cada comida (mover puede saltar una comida).
        const nombres = () => ev(`(async () => { const d = ${R}.getState().route.days.find((x) => x.id === '${dia}'); return JSON.stringify([d.stops.map((s) => [s.name, s.time]), d.meals.map((m) => [m.mealTime, m.time]), d.mealAfter ?? null]) })()`)
        await sinAvisos()
        const antes = await nombres()
        await abrirMenu(1)
        const titulo = await ev(`document.querySelector('[data-hoja-opciones-titulo], [data-titulo-de-hoja]')?.textContent ?? 'sin hoja'`)
        debe(await opcion('/Mover después/'), `${NOM}: el menú tiene «Mover después»`)
        debe((await nombres()) !== antes && !(await aviso())?.deshacer, `${NOM}: mover no saca [Deshacer] (${JSON.stringify(await aviso())} · antes ${antes} · ahora ${await nombres()} · menú de ${titulo} · diálogo ${await ev(`[...document.querySelectorAll('[role=dialog]')].map((d) => d.innerText.slice(0, 90)).join(' / ')`)})`)
        await abrirMenu(1)
        await opcion('/Quitar parada/')
        debe((await aviso())?.deshacer === true, `${NOM}: quitar sí lleva [Deshacer]`)
        await sinAvisos()

        // «¿También por fuera?» (donde el destino tiene sitios con la misma entrada).
        let hayPregunta = false
        // Solo el día abierto pinta sus paradas: se abre el del Coliseo (donde lo haya).
        await ev(`(async () => { const s = ${R}; const d = s.getState().route.days.find((x) => x.stops.some((p) => p.name === 'Coliseo')); if (d) s.getState().setActiveDayId(d.id); return true })()`)
        await a.esp(2000)
        const delColiseo = await ev(`(async () => ${R}.getState().route.days.find((x) => x.stops.some((p) => p.name === 'Coliseo'))?.id ?? '${dia}')()`)
        const cuantas = await ev(`document.querySelectorAll('[data-day-id="${delColiseo}"] [data-menu-hoja="parada"]').length`)
        for (let i = 0; i < Math.min(cuantas, 80) && !hayPregunta; i++) {
          await abrirMenu(i, delColiseo)
          const esColiseo = await ev(`/^Coliseo$/.test(document.querySelector('[data-hoja-opciones-titulo], [data-titulo-de-hoja]')?.textContent.trim() ?? '')`)
          if (esColiseo && (await opcion('/Solo lo veré por fuera/'))) hayPregunta = await hay('[data-hoja-opciones="tambien-por-fuera"]')
          if (!hayPregunta) {
            await clic('[data-hoja-cerrar]')
            await a.esp(400)
          }
        }
        if (hayPregunta) {
          const hoja = '[data-hoja-opciones="tambien-por-fuera"]'
          debe((await ev(`/¿También por fuera\\?/.test(document.querySelector('${hoja} [data-titulo-de-hoja]')?.textContent ?? '')`)) && (await ev(`/con la misma entrada que/i.test(document.querySelector('${hoja} [data-misma-entrada]')?.innerText ?? '')`)), `${NOM}: título y frase de «¿También por fuera?»`)
          debe(!(await hay(`${hoja} [data-hoja-cerrar]`)) && !(await hay(`${hoja} [data-hoja-tirador]`)), `${NOM}: sin ✕ ni tirador`)
          debe(await ev(`(() => { const no = document.querySelector('${hoja} [data-tambien-no]').getBoundingClientRect(); const si = document.querySelector('${hoja} [data-tambien-si]').getBoundingClientRect(); return Math.abs(no.top - si.top) < 2 && no.right < si.left })()`), `${NOM}: [No, por dentro] y [Sí, también] lado a lado`)
          debe(await ev(`(() => { const f = document.querySelector('${hoja} [data-misma-entrada-foto]').getBoundingClientRect(); const i = document.querySelector('${hoja} [data-misma-entrada-foto] img').getBoundingClientRect(); const t = document.querySelector('${hoja} [data-titulo-de-hoja]').getBoundingClientRect(); return i.height <= f.height + 1 && t.bottom <= f.top })()`), `${NOM}: la foto va en su tarjeta, debajo del título`)
          if (CAPTURAS) await a.captura(`${CAPTURAS}/${NOM.replace(/[^a-z]+/gi, '_')}_tambien.jpg`)
          await sinAvisos()
          await clic('[data-tambien-si]')
          await a.esp(800)
          debe(!(await aviso())?.deshacer, `${NOM}: desde el menú, sin [Deshacer]`)
        } else if (!lanza) debe(aMano, `${NOM}: no ha salido «¿También por fuera?» (paradas: ${await ev(`${R}.getState().route.days.flatMap((d) => d.stops.map((s) => s.name)).join(', ')`)})`)
      }
    }
  } finally {
    await a.cerrar()
  }
}

console.log(`\n${n} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
