// (V118a) «Mis viajes»: la página de un viaje (antes, durante, después; «Álbum» y «En el mapa» solo con algo; [Ver el resumen] solo al acabar) y la tarjeta (una foto redonda + copa hermana, en la misma fila). Sin Supabase.
// Roma y Lanzarote, «nuestra ruta» y «la hago yo».   APP_URL=http://localhost:5173 node scripts/destino/pruebaV118a.mjs      (CAPTURAS=<carpeta> deja capturas)
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'

let fallos = 0
let hechas = 0
const debe = (ok, que) => {
  hechas++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}
const CAPTURAS = process.env.CAPTURAS
const foto = (color) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120"><rect width="160" height="120" fill="${color}"/></svg>`).toString('base64')}`
const COLORES = ['#6FA0C8', '#C89B6F', '#7FA878', '#A87F9E', '#C8C06F']
const FOTOS = (n) => COLORES.slice(0, n).map((c, i) => ({ id: `f${i}`, tripId: 'x', dayId: 'x', dayNumber: 1, stopName: null, storagePath: `x/${i}`, width: 160, height: 120, bytes: 100, createdAt: `2026-01-01T1${i}:00:00Z`, url: foto(c), urlMin: foto(c) }))

for (const ancho of (process.env.ANCHOS ?? '390,360').split(',').map(Number)) {
  const P = await preparar({ ancho, alto: ancho === 390 ? 844 : 740 })
  const { app, ev, esperar } = P
  const captura = async (n) => CAPTURAS && (await app.captura(`${CAPTURAS}/${n}.jpg`, 80))
  const clic = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const cerrarTodo = () => ev("Promise.all([__imp('/src/store/usePerfilUi.ts'), __imp('/src/components/logros/pantallas/useLogrosPantallas.ts')]).then(([p, l]) => { p.usePerfilUi.getState().cerrar(); l.useLogrosPantallas.getState().cerrarTodo(); return true })")
  try {
    // La ventana del libro (V117b) sale sola en un viaje acabado y taparía las capturas: se da por vista.
    await ev("localStorage.setItem('trazo:libro:visto:v-despues', 'si'); localStorage.setItem('trazo:hoy:resumen-salio:v-despues', 'si'); true")
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); window.__rutaBase = m.useRouteStore.getState().route; return true })")
    for (const destino of ['Roma', 'Lanzarote']) {
      for (const aMano of [false, true]) {
        const caso = `${destino} ${aMano ? 'a mano' : 'nuestra ruta'} ${ancho}`
        console.log(caso)
        const NOM = `${destino.toLowerCase()}_${aMano ? 'mano' : 'ruta'}_${ancho}`
        await ev(`window.__fotosPrueba = { 'v-durante': 3, 'v-despues': 46 }; window.__ultimasFotosPrueba = { 'v-durante': ['${foto('#6FA0C8')}'], 'v-despues': ['${foto('#C89B6F')}'] }; window.__listaDeFotosDePrueba = []; true`)
        await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: window.__rutaBase }); return true })")
        const dias = (n) => Array(n).fill(destino)
        await ponerViajes(P, [['v-antes', 'Barcelona', dias(4), 3, 3], ['v-durante', 'Barcelona', dias(6), 0, 5], ['v-despues', 'Barcelona', dias(6), -20, 5]])
        if (aMano) await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => ({ ...t, route: { ...t.route, planMode: 'manual', days: t.route.days.map((d) => ({ ...d, dayType: 'manual' })) } }))); return true })")
        // (V120a) Sin paradas marcadas en el viaje en curso: con pase, «He terminado» en la última cerraría hoy y saldría ya el mapa.
        await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => (t.id !== 'v-durante' ? t : { ...t, route: { ...t.route, days: t.route.days.map((d) => ({ ...d, stops: d.stops.map((x) => ({ ...x, checkedInAt: null })) })) } }))); return true })")
        await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
        await abrirPerfil(P)
        await esperar("Boolean(document.querySelector('[data-tarjeta-de-viaje] [data-album-del-viaje]:not([data-album-del-viaje=cargando])'))", 60, 300)
        await app.esp(1200)

        // La tarjeta: una sola foto redonda con «+», y la copa con el mismo círculo y en la misma línea.
        const t = JSON.parse(await ev(`JSON.stringify((() => { const t = document.querySelector('[data-tarjeta-de-viaje="v-despues"]'); const al = t.querySelector('[data-album-del-viaje]'); const lo = t.querySelector('[data-logros-del-viaje]'); const cifras = t.querySelector('[data-abrir-este-viaje]'); const c = (e) => e && e.getBoundingClientRect(); const r = c(t); const vacio = document.querySelector('[data-tarjeta-de-viaje="v-durante"] [data-album-del-viaje]'); const s = (e) => e && getComputedStyle(e); return { fotos: t.querySelectorAll('[data-album-foto]').length, mas: Boolean(al.querySelector('[data-mas-del-album]')), al: [c(al).width, c(al).height, c(al).top], lo: lo && [c(lo).width, c(lo).height, c(lo).top], cifras: [c(cifras).top, c(cifras).height], der: [c(al).right, r.right], mismo: Boolean(lo) && s(lo).boxShadow.includes('inset') && s(lo).backgroundImage.includes('gradient'), antesCopa: Boolean(document.querySelector('[data-tarjeta-de-viaje="v-antes"] [data-logros-del-viaje]')), duranteCopa: Boolean(document.querySelector('[data-tarjeta-de-viaje="v-durante"] [data-logros-del-viaje]')) } })())`))
        debe(t.fotos === 1 && t.mas, `tarjeta: una sola foto redonda con «+» (${t.fotos})`)
        debe(t.lo && Math.abs(t.lo[0] - 36) < 1 && Math.abs(t.al[0] - 36) < 1 && Math.abs(t.lo[2] - t.al[2]) < 1 && t.der[0] <= t.der[1] - 6, `copa y álbum iguales y en fila: ${JSON.stringify([t.lo, t.al, t.der])}`)
        debe(t.mismo, 'la copa: mismo fondo y contorno que el botón del álbum')
        debe(!t.antesCopa && !t.duranteCopa, 'la copa, solo en viajes acabados')
        console.log(`  (cifras y botones en la misma línea: ${t.al[2] >= t.cifras[0] && t.al[2] < t.cifras[0] + t.cifras[1] ? 'sí' : 'no, debajo'})`)
        await ev(`(() => { document.querySelector('[data-tarjeta-de-viaje="v-despues"]').scrollIntoView({ block: 'center', inline: 'center' }); return true })()`)
        await app.esp(600)
        await captura(`${NOM}_tarjeta`)

        const abrirPagina = async (id, nFotos) => {
          await cerrarTodo()
          await app.esp(500)
          await ev(`window.__listaDeFotosDePrueba = ${JSON.stringify(FOTOS(nFotos))}; true`)
          await abrirPerfil(P)
          await clic(`[data-tarjeta-de-viaje="${id}"] [data-viaje-del-perfil]`)
          await esperar("Boolean(document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje] [data-tus-dias]'))", 40, 300)
          await app.esp(1200)
          return JSON.parse(await ev(`JSON.stringify((() => { const p = document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje]'); const q = (s) => p.querySelector(s); const bloques = q('[data-bloques-del-viaje]'); const cajas = bloques ? [...bloques.children].map((e) => e.getBoundingClientRect()) : []; const dias = [...p.querySelectorAll('[data-dia-del-viaje]')].map((e) => e.getBoundingClientRect()); return { momento: p.getAttribute('data-pagina-del-viaje'), etiqueta: q('[data-etiqueta-del-momento]').innerText.replace(/\\s+/g, ' '), resumen: Boolean(q('[data-ver-resumen-del-viaje]')), abrir: p.querySelectorAll('[data-abrir-el-viaje]').length, album: Boolean(q('[data-bloque-album]')), mapa: Boolean(q('[data-bloque-mapa]')), aqui: Boolean(q('[data-aqui-iran-las-fotos]')), fotos: q('[data-fotos-del-bloque]')?.querySelectorAll('img').length ?? 0, cajas: cajas.map((r) => [Math.round(r.top), Math.round(r.width), Math.round(r.height)]), dias: dias.length, columnas: new Set(dias.map((r) => Math.round(r.left))).size, ganado: /Lo que ganaste|Medalla de/.test(p.innerText), texto: p.innerText, ancho: p.scrollWidth <= innerWidth } })())`))
        }

        let e = await abrirPagina('v-antes', 0)
        debe(e.momento === 'antes' && /Faltan 3 días/.test(e.etiqueta), `antes: ${e.etiqueta}`)
        debe(!e.album && !e.mapa && e.aqui && !e.resumen && e.abrir === 1, 'antes: sin álbum ni mapa, con «Aquí irán…», solo [Abrir el viaje]')
        debe(e.dias === 4 && e.columnas === 2 && !e.ganado && e.ancho && !/›\s*$/.test(e.texto.split('\n')[0]), `«Tus días» en 2 columnas (${e.dias} días)`)
        await captura(`${NOM}_antes`)

        e = await abrirPagina('v-durante', 0)
        debe(e.momento === 'durante' && /HOY · Día 1 de 6/.test(e.etiqueta), `durante: ${e.etiqueta}`)
        debe(!e.album && !e.mapa && e.aqui && !e.resumen, 'día 1 sin fotos: tarjeta suave, sin mapa, sin resumen')
        for (const n of [1, 2, 3]) {
          e = await abrirPagina('v-durante', n)
          debe(e.album && !e.mapa && !e.aqui && e.fotos === n && e.cajas.length === 1 && e.cajas[0][1] > ancho - 48, `durante con ${n} foto(s): álbum a todo el ancho ${JSON.stringify(e.cajas)}`)
          await captura(`${NOM}_durante_${n}`)
        }

        e = await abrirPagina('v-despues', 5)
        debe(e.momento === 'despues' && /Viaje hecho/.test(e.etiqueta) && e.resumen && e.abrir === 1, `después: ${e.etiqueta}, resumen y [Abrir el viaje]`)
        debe(e.album && e.mapa && e.fotos === 4 && e.cajas.length === 2 && e.cajas[0][0] === e.cajas[1][0] && Math.abs(e.cajas[0][2] - e.cajas[1][2]) <= 1 && Math.abs(e.cajas[0][1] - e.cajas[1][1]) <= 1, `álbum y mapa lado a lado y del mismo alto ${JSON.stringify(e.cajas)}`)
        debe(/Tu viaje en el mapa/.test(e.texto) && /6 días · 18 paradas/.test(e.texto) && /5 fotos/.test(e.texto), '(V124e) «Tu viaje en el mapa · 6 días · 18 paradas» y «Álbum · 5 fotos»')
        debe(await ev("(() => { const p = document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje]'); const y = (s) => p.querySelector(s).getBoundingClientRect().top; return y('[data-ver-resumen-del-viaje]') < y('[data-bloques-del-viaje]') && y('[data-bloques-del-viaje]') < y('[data-abrir-el-viaje]') && y('[data-abrir-el-viaje]') < y('[data-titulo-tus-dias]') })()"), 'orden: resumen, álbum y mapa, [Abrir el viaje], Tus días')
        await captura(`${NOM}_despues`)
        e = await abrirPagina('v-despues', 0)
        debe(!e.album && e.mapa && e.aqui && e.cajas.length === 1 && e.cajas[0][1] > ancho - 48, `después sin fotos: el mapa a todo el ancho y «Añade las fotos» ${JSON.stringify(e.cajas)}`)
        await captura(`${NOM}_despues_solo_mapa`)

        await clic('[data-viaje-guardado] [data-dia-del-viaje="2"]')
        await esperar("__imp('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState().mode === 'days' && m.useRouteStore.getState().activeDayId === 'v-despues-d1')", 30, 300)
        debe(await ev("__imp('/src/store/useRouteStore.ts').then((m) => m.useRouteStore.getState().mode === 'days' && m.useRouteStore.getState().activeDayId === 'v-despues-d1' && !document.querySelector('[data-viaje-guardado]'))"), 'tocar «Día 2» abre DÍAS en ese día')
      }
    }
  } finally {
    app.cerrar()
  }
}
console.log(`\nPrueba V118a: ${hechas} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
