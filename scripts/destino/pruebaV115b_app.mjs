// (V115b) En la app (Chrome, sin Supabase): quien entra pasa a CON JUTRIP en el móvil del dueño; RUTA después del viaje; el álbum (Ver todas / Ver por lugar); «Tu viaje en el mapa». Roma y Lanzarote.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV115b_app.mjs
import { abrirViaje, R, FOTO_DEL_VIAJERO } from './_montajeV84.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}

for (const lanza of [false, true]) {
  console.log(lanza ? 'Lanzarote' : 'Roma')
  const { a, ev, hay, texto, dia } = await abrirViaje(lanza)
  const clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  try {
    console.log(' 1. Persona que entra')
    const antes = await ev(`(async () => {
      const st = ${R}; const r = st.getState().route
      st.setState({ route: { ...r, personasSinJutrip: [{ id: 'p2', nombre: 'Persona 2', porCompletar: true, generica: true }] } })
      ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: r.id, savedTrips: [] })
      const v = (await import('/src/store/useViajeCompartido.ts')).useViajeCompartido
      v.getState().poner({ tripId: r.id, gente: [{ id: 'yo', nombre: 'Eric', inicial: 'E', foto: null, esAdmin: true, permiso: 'admin', esYo: true, personaId: null }] })
      await new Promise((x) => setTimeout(x, 300))
      const n = v.getState().gente.map((p) => p.nombre)
      v.getState().poner({ tripId: r.id, gente: [...v.getState().gentePura, { id: 'alicia', nombre: 'Alicia', inicial: 'A', foto: null, esAdmin: false, permiso: 'recomendar', esYo: false, personaId: null }] })
      await new Promise((x) => setTimeout(x, 2500))
      return { n, despues: v.getState().gente.map((p) => p.nombre), ruta: st.getState().route.personasSinJutrip?.length ?? 0, colocados: st.getState().route.miembrosColocados ?? [] }
    })()`)
    // (V120b) los nombres de personas salen siempre en MAYÚSCULA
    debe(antes.n.includes('PERSONA 2'), `antes: ${antes.n}`)
    debe(antes.despues.includes('ALICIA') && !antes.despues.includes('PERSONA 2'), `el dueño ve a Alicia y ya no «Persona 2»: ${antes.despues}`)
    debe(antes.ruta === 0 && antes.colocados.includes('alicia'), `guardado en la ruta: quedan ${antes.ruta}, colocados ${antes.colocados}`)

    console.log(' 2. RUTA después del viaje')
    await ev(`(async () => {
      const st = ${R}; const r = JSON.parse(window.__base)
      // La cuenta de mentira no tiene Vistos en el servidor: sin viaje en la nube, los de la ruta se quedan como están.
      ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: null })
      await new Promise((x) => setTimeout(x, 4000))
      for (const d of r.days.slice(0, 2)) for (const s of d.stops.filter((x) => !x.isArrival && !x.isBreak && !x.isFreeTime).slice(0, 4)) s.checkedInAt = new Date().toISOString()
      const d1 = r.days[0]; const s1 = d1.stops.find((s) => s.checkedInAt)
      window.__s1 = s1.name
      const foto = (id, stopName, n) => ({ id, tripId: r.id, dayId: d1.id, dayNumber: d1.dayNumber, stopName, storagePath: 'x/' + id, width: 200, height: 200, bytes: 1000, createdAt: '2026-10-17T1' + n + ':00:00Z', url: ${JSON.stringify(FOTO_DEL_VIAJERO)}, urlMin: ${JSON.stringify(FOTO_DEL_VIAJERO)} })
      window.__listaDeFotosDePrueba = [foto('f1', s1.name, 0), foto('f2', s1.name, 1), foto('f3', null, 2)]
      st.getState().setDevSimulatedTodayIso('${dia(20)}')
      st.setState({ route: r, screen: 'route' })
      st.getState().setActiveDayId(null); st.getState().setMode('explore')
      return true })()`)
    await a.esp(1500)
    await ev(`(async () => { const b = [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Ruta/i.test(x.textContent)); b?.click(); return true })()`)
    await a.esp(1500)
    const tarjeta = await texto('[data-tarjeta-destino]')
    debe(await hay('[data-despues-del-viaje]'), 'el bloque del destino lleva lo de después')
    debe(/Guarda tus recuerdos/.test(tarjeta) && /Subir mis fotos/.test(tarjeta) && /Tu viaje en el mapa/.test(tarjeta), tarjeta)
    debe(!/Compartir|Pase/.test(tarjeta) && !(await hay('[data-tarjeta-destino] [aria-label="Recuperar mi ruta"]')), 'sin [Pase], [Compartir] ni botones pequeños')

    console.log(' 3. El mapa')
    await clic('[data-bloque-mapa]')
    await a.esp(900)
    debe(await hay('[data-mapa-del-viaje]'), 'se abre a pantalla completa')
    debe(await hay('[data-mapa-del-viaje][data-animando="1"]') && (await hay('[data-saltar-mapa]')), 'la primera vez se anima, con [Saltar]')
    await clic('[data-saltar-mapa]')
    await a.esp(1200)
    const todo = await texto('[data-cifras-del-mapa]')
    debe(/PARADAS|paradas/i.test(todo) && /a pie/i.test(todo), `cifras en Todo: ${todo}`)
    await ev(`(async () => { document.querySelectorAll('[data-dia-del-mapa]')[1].click(); return true })()`)
    await a.esp(800)
    debe(/de actividad/i.test(await texto('[data-cifras-del-mapa]')) && (await hay('[data-lista-del-dia] li')), `en un día: ${await texto('[data-cifras-del-mapa]')}`)
    await clic('[data-lista-del-dia] button')
    await a.esp(600)
    debe(/parada 1/.test(await texto('[data-tarjeta-del-pin]')), `tarjeta del pin: ${await texto('[data-tarjeta-del-pin]')}`)
    await clic('[data-mapa-del-viaje] header button')
    await a.esp(600)
    await clic('[data-bloque-mapa]')
    await a.esp(2000)
    debe(await hay('[data-mapa-del-viaje][data-animando="0"]'), 'la segunda vez sale ya hecho')
    await clic('[data-mapa-del-viaje] header button')

    console.log(' 4. El álbum')
    await ev(`(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().abrirAlbum(${R}.getState().route.id); return true })()`)
    await a.esp(2500)
    debe((await hay('[data-bloque-album]')) && (await hay('[role=dialog] [data-bloque-mapa]')), 'el viaje del Perfil: bloques «Álbum» y «Tu viaje en el mapa»')
    await clic('[data-bloque-album]')
    await a.esp(1000)
    debe(await hay('[data-dia-del-album]'), 'Ver todas, por días')
    await clic('[data-ver="lugar"]')
    await a.esp(600)
    const lugares = await ev(`[...document.querySelectorAll('[data-lugar]')].map((e) => e.getAttribute('data-lugar'))`)
    debe(lugares.length === 2 && lugares[1] === 'sin-lugar', `Ver por lugar: ${lugares}`)
    await clic('[data-lugar]')
    await a.esp(600)
    await clic('[data-anadir-al-lugar]')
    await a.esp(800)
    debe((await hay('[data-grupo-de-fotos="Sin lugar"]')) && /Desde la galería del móvil/.test(await ev('document.body.innerText')), 'la hoja «Añadir a…»: Sin lugar primero y la galería')
    await ev(`(async () => { const c = [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop(); c?.click(); return true })()`)
    await a.esp(800)
    await clic('[data-lugar-abierto] [data-foto-del-album]')
    await a.esp(800)
    debe((await hay('[data-foto-cambiar-lugar]')) && (await hay('[role=dialog][aria-label="Foto en grande"] [aria-label*="orrar"]')), 'foto abierta: [Cambiar lugar] y papelera')
    await clic('[data-foto-cambiar-lugar]')
    await a.esp(800)
    debe(/Cambiar lugar/.test(await ev('document.body.innerText')) && /Sin lugar/.test(await ev('document.body.innerText')), 'la hoja de cambiar lugar')
  } finally {
    await a.cerrar()
  }
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
