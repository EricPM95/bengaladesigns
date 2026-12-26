// (V124e) «Tu viaje en el mapa»: la portada del bloque y la animación nueva. Sin Supabase.
//   node scripts/destino/pruebaV124e.mjs                                    → las cuentas (días, pins que se tocan, fechas, portada)
//   APP_URL=http://localhost:5199 node scripts/destino/pruebaV124e.mjs app  → además, en la app (Chrome). Roma y Lanzarote, nuestra ruta y «la hago yo», 390×844 y 360×640. CAPTURAS=<carpeta> deja capturas.
import { createServer } from 'vite'

let fallos = 0
let hechas = 0
const debe = (ok, que) => {
  hechas++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 320)}`)
}

console.log('A. Las cuentas')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const M = await vite.ssrLoadModule('/src/lib/mapaDelViaje.ts')
const P = await vite.ssrLoadModule('/src/lib/portadaDelMapa.ts')
const parada = (id) => ({ id, name: id, coordinates: { lat: 41.9 + Number(id.slice(-1)) / 1000, lng: 12.49 }, durationMinutes: 60 })
for (const manual of [false, true]) {
  const viaje = { id: 'v', destination: 'Roma', planMode: manual ? 'manual' : undefined, answers: { dateRange: { start: '2027-12-29', end: '2027-12-31' } }, days: [{ id: 'd1', dayNumber: 1, stops: [] }, { id: 'd2', dayNumber: 2, stops: [parada('a1'), parada('a2')] }, { id: 'v', dayNumber: 3, isReturnLeg: true, stops: [] }] }
  const dias = M.diasDelMapa(viaje, [], false, '2028-01-05')
  debe(M.totalesDelMapa(dias).dias === 3 && M.totalesDelMapa(dias).paradas === 2, `${manual ? '«la hago yo»' : 'nuestra ruta'}: 29–31 dic son 3 días, con llegada y vuelta sin paradas (${JSON.stringify(M.totalesDelMapa(dias))})`)
  debe(new Set(dias.map((d) => d.color)).size === 3 && M.cifrasDelMapa(dias, null)[0].valor === '3', 'un color por día y «3» en el resumen de dentro')
  debe(M.diasDelMapa({ ...viaje, days: viaje.days.slice(0, 2) }, [], false, '2028-01-05').length === 3, 'un día que la ruta no tiene también cuenta')
  debe(M.totalesDelMapa(M.diasDelMapa(viaje, [], false, '2027-12-28')).dias === 3, 'antes de acabar ningún día, siguen siendo 3')
}
const g = M.juntarPines([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 50, y: 0 }, { x: 300, y: 300 }], 44)
debe(g.length === 2 && g[0].indices.length === 3 && g.reduce((n, x) => n + x.indices.length, 0) === 4, `los que se tocan se juntan y no desaparece ninguno (${g.map((x) => x.indices.length)})`)
debe(M.juntarPines([{ x: 0, y: 0 }, { x: 50, y: 0 }], 44).length === 2, 'los que no se tocan, sueltos')
debe(M.fechasCortasDelViaje('2027-12-24', '2027-12-27') === '24–27 dic' && M.fechasCortasDelViaje('2027-12-30', '2028-01-02') === '30 dic – 2 ene', 'fechas cortas')
for (const [nombre, centro, ancho] of [['Roma', { lat: 41.9, lng: 12.48 }, 0.05], ['Lanzarote', { lat: 29.03, lng: -13.63 }, 0.4]]) {
  const sitios = Array.from({ length: 30 }, (_, i) => ({ nombre: `s${i}`, lat: centro.lat + Math.sin(i * 7) * ancho * 0.4, lng: centro.lng + Math.cos(i * 3) * ancho * 0.6 }))
  const elegidos = P.sitiosDeLaPortada(sitios)
  const e = P.encuadreDe(elegidos)
  const xy = elegidos.map((s) => P.enLaPortada(s, e))
  debe(elegidos.length >= 8 && elegidos.length <= 11 && xy.every((p) => p.x > 30 && p.x < 630 && p.y > 30 && p.y < 300), `portada de ${nombre}: ${elegidos.length} fotos, todas por encima del fundido`)
  const lineas = P.lineasDeLaPortada(elegidos)
  debe(lineas.length === 4 && lineas.flat().length === elegidos.length, `portada de ${nombre}: 4 líneas con todos los sitios`)
}
await vite.close()

if (process.argv[2] === 'app') {
  console.log('B. En la app')
  const { abrirViaje, R } = await import('./_montajeV84.mjs')
  const CAPTURAS = process.env.CAPTURAS
  for (const lanza of [false, true]) {
    for (const aMano of [false, true]) {
      for (const [ancho, alto] of aMano ? [[360, 640]] : [[390, 844]]) {
        const NOM = `${lanza ? 'lanzarote' : 'roma'}_${aMano ? 'mano' : 'ruta'}_${ancho}`
        console.log(` ${NOM}`)
        const { a, ev, hay, texto, dia } = await abrirViaje(lanza, { ancho, alto })
        const js = (e) => a.evaluar(e)
        const clic = (sel) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
        const esperar = async (e, veces = 60, ms = 300) => {
          for (let i = 0; i < veces; i++) {
            if (await js(e).catch(() => false)) return true
            await a.esp(ms)
          }
          return false
        }
        const captura = async (n) => CAPTURAS && (await a.captura(`${CAPTURAS}/${NOM}_${n}.jpg`, 80))
        try {
          await ev(`(async () => {
            const st = ${R}; const r = JSON.parse(window.__base)
            ;(await import('/src/store/useSyncStore.ts')).useSyncStore.setState({ activeTripId: null })
            if (${aMano}) { r.planMode = 'manual'; r.days = r.days.map((d) => ({ ...d, dayType: 'manual' })) }
            st.getState().setDevSimulatedTodayIso('${dia(20)}')
            st.setState({ route: r, screen: 'route' })
            st.getState().setActiveDayId(null); st.getState().setMode('explore')
            localStorage.removeItem('trazo:mapa-animado:' + r.id)
            localStorage.setItem('trazo:libro:visto:' + r.id, 'si')
            localStorage.setItem('trazo:hoy:resumen-salio:' + r.id, 'si')
            return true })()`)
          await a.esp(1500)
          await js(`(() => { [...document.querySelectorAll('nav[aria-label="Barra del viaje"] button')].find((x) => /Ruta/i.test(x.textContent))?.click(); return true })()`)
          await a.esp(1500)
          const conPortada = await esperar("Boolean(document.querySelector('[data-bloque-mapa] [data-portada-del-mapa]'))", 80, 400)
          debe(conPortada, 'la portada del destino sale en el bloque')
          await js("(() => { document.querySelector('[data-bloque-mapa]')?.scrollIntoView({ block: 'center' }); return true })()")
          await a.esp(800)
          await captura('1_portada')
          const b = await js(`(() => { const e = document.querySelector('[data-bloque-mapa]'); const i = e.querySelector('[data-portada-del-mapa]'); const r = e.getBoundingClientRect(); const ri = i?.getBoundingClientRect(); return { texto: e.innerText.replace(/\\s+/g, ' '), puntos: e.querySelector('[data-puntos-de-dias]').children.length, llena: !!ri && Math.abs(ri.width - r.width) < 3 && Math.abs(ri.height - r.height) < 3, dorado: getComputedStyle(e.querySelector('[data-ver-mapa]')).backgroundImage } })()`)
          const dias = await ev(`(async () => ${R}.getState().route.answers.dateRange)()`)
          const total = Math.round((Date.parse(dias.end) - Date.parse(dias.start)) / 86400000) + 1
          debe(b.puntos === total && b.texto.includes(`${total} días`) && /Ver mapa/.test(b.texto) && b.llena, `«${b.texto}» con ${b.puntos} puntitos, la imagen a toda la tarjeta`)
          debe(await js(`(() => { const u = Object.keys(localStorage).find((k) => k.startsWith('jutrip:portada-mapa:1:')); return !!u })()`), 'la portada queda guardada como imagen en el móvil')

          await clic('[data-bloque-mapa]')
          const t0 = Date.now()
          await esperar("Boolean(document.querySelector('[data-mapa-del-viaje][data-animando=\"1\"]'))", 40, 100)
          debe(await js("(() => { const d = document.querySelector('[data-mapa-del-viaje]'); return !!d && !d.querySelector('header') && d.querySelectorAll('[data-saltar-mapa]').length === 1 && d.querySelector('[data-hueco-del-mapa]').getBoundingClientRect().height >= innerHeight - 2 })()"), 'al abrir: a pantalla completa y solo [Saltar]')
          const mapaListo = await esperar("Boolean(window.__mapaDelViaje && document.querySelector('[data-pin-del-viaje], [data-grupo-de-pines]'))", 80, 150)
          const t1 = Date.now()
          await captura('2_animacion')
          const fin = await esperar("Boolean(document.querySelector('[data-mapa-del-viaje][data-animando=\"0\"]'))", 100, 100)
          const ms = Date.now() - t1
          debe(mapaListo && fin && ms < 6500, `la animación acaba sola (${ms} ms desde el primer pin, ${t1 - t0} ms hasta él)`)
          debe(await hay('[data-confeti]'), 'al acabar, confeti')
          await captura('3_confeti')
          await a.esp(2600)
          debe(!(await hay('[data-ver-otra-vez]')) && !/Ver otra vez/.test(await texto('[data-mapa-del-viaje]')), 'sin [Ver otra vez]')
          const forma = await js(`(() => { const d = document.querySelector('[data-mapa-del-viaje]'); const q = (s) => d.querySelector(s)?.getBoundingClientRect(); const h = q('header'), p = q('[data-pastillas-del-mapa]'), m = q('[data-hueco-del-mapa]'), b = q('[data-abajo-del-mapa]'), l = q('[data-crear-libro]'); return { arriba: h.top, sobreMapa: m.top - p.bottom, bajoMapa: b.top - m.bottom, abajo: innerHeight - b.bottom, libro: !!l, alto: Math.round(m.height), pantalla: innerHeight, sub: d.querySelector('[data-subtitulo-del-mapa]').textContent, ancho: d.scrollWidth <= innerWidth } })()`)
          debe(forma.arriba <= 1 && forma.abajo <= 1 && Math.abs(forma.sobreMapa) <= 2 && Math.abs(forma.bajoMapa) <= 2 && forma.libro && forma.alto > forma.pantalla * 0.45 && forma.ancho, `arriba y abajo pegados al borde y el mapa llena el medio: ${JSON.stringify(forma)}`)
          debe(/ · \d{1,2}[–-]\d{1,2} [a-z]{3,4}$| – /.test(forma.sub), `subtítulo «${forma.sub}»`)
          const cuenta = `(() => { const pins = document.querySelectorAll('[data-pin-del-viaje]').length; const g = [...document.querySelectorAll('[data-grupo-de-pines]')].map((e) => Number(e.dataset.grupoDePines)); return { pins, grupos: g, total: pins + g.reduce((n, x) => n + x, 0) } })()`
          const paradas = Number((await js("document.querySelector('[data-cifras-del-mapa]').children[1].children[0].textContent")))
          const fuera = `(() => { const m = document.querySelector('[data-hueco-del-mapa]').getBoundingClientRect(); return [...document.querySelectorAll('[data-pin-del-viaje], [data-grupo-de-pines]')].filter((e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return x < m.left || x > m.right || y < m.top || y > m.bottom }).length })()`
          const antes = await js(cuenta)
          debe(antes.total === paradas && (await js(fuera)) === 0, `encuadrado: las ${paradas} paradas a la vista (${JSON.stringify(antes)})`)
          await captura('4_hecho')
          await js('(() => { window.__mapaDelViaje.jumpTo({ zoom: window.__mapaDelViaje.getZoom() - 3 }); window.__mapaDelViaje.fire("zoomend"); return true })()')
          await a.esp(900)
          const lejos = await js(cuenta)
          debe(lejos.total === paradas && lejos.grupos.length > 0, `al alejar, ninguna desaparece: ${JSON.stringify(lejos)}`)
          const g1 = await js("(() => { const e = document.querySelector('[data-grupo-de-pines]'); return e ? { fondo: e.style.background, texto: e.textContent, foto: e.children.length } : null })()")
          debe(Boolean(g1) && /gradient/.test(g1.fondo) && g1.foto === 0 && /^\d+$/.test(g1.texto), `círculo dorado con el número y sin foto: ${g1?.texto}`)
          await captura('5_lejos')
          const z = await js('window.__mapaDelViaje.getZoom()')
          await clic('[data-grupo-de-pines]')
          await a.esp(1500)
          debe((await js('window.__mapaDelViaje.getZoom()')) > z + 0.5, 'al tocarlo, se acerca')
          await js("(() => { document.querySelectorAll('[data-dia-del-mapa]:not([disabled])')[1].click(); return true })()")
          await a.esp(1500)
          debe((await hay('[data-lista-del-dia] li')) && (await js("document.querySelector('[data-hueco-del-mapa]').getBoundingClientRect().height > 180")), 'en un día sigue su lista y el mapa no desaparece')
          await captura('6_un_dia')
          await clic('[data-mapa-del-viaje] header button')

          // La página del viaje (Perfil): el bloque, más pequeño.
          await ev(`(async () => { (await import('/src/store/usePerfilUi.ts')).usePerfilUi.getState().abrirAlbum(${R}.getState().route.id); return true })()`)
          await a.esp(2500)
          const p = await js(`(() => { const e = document.querySelector('[role=dialog] [data-bloque-mapa]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); const v = e.querySelector('[data-ver-mapa]').getBoundingClientRect(); return { texto: e.innerText.replace(/\\s+/g, ' '), portada: !!e.querySelector('[data-portada-del-mapa]'), dentro: v.right <= r.right && v.bottom <= r.bottom && v.left >= r.left, alto: Math.round(r.height), ancho: Math.round(r.width) } })()`)
          debe(Boolean(p) && p.portada && p.dentro && p.texto.includes(`${total} días`), `en la página del viaje: ${JSON.stringify(p)}`)
          await a.esp(600)
          await captura('7_pagina_del_viaje')
        } finally {
          await a.cerrar()
        }
      }
    }
  }
}
console.log(`\nPrueba V124e: ${hechas} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
