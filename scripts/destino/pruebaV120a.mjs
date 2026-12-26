// (V120a) «Tu viaje en el mapa» con la ruta de verdad y «Mis viajes». Sin Supabase.
//   node scripts/destino/pruebaV120a.mjs                                   → las cuentas (qué paradas salen, cuándo se acaba un día, etiquetas y orden)
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV120a.mjs app → además, en la app (Chrome): la tarjeta, las etiquetas, «Aquí irán…» y el mapa. Roma y Lanzarote, nuestra ruta y «la hago yo», 390 y 360.
//   CAPTURAS=<carpeta> deja capturas.
import { createServer } from 'vite'

let fallos = 0
let hechas = 0
const debe = (ok, que) => {
  hechas++
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}

console.log('A. Las cuentas')
const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' })
const M = await vite.ssrLoadModule('/src/lib/mapaDelViaje.ts')
const E = await vite.ssrLoadModule('/src/lib/momentoDelViaje.ts')
const A = await vite.ssrLoadModule('/src/components/perfil/agruparViajes.ts')

const parada = (id, extra = {}) => ({ id, name: id, coordinates: { lat: 41.9 + Number(id.slice(-1)) / 1000, lng: 12.49 }, durationMinutes: 60, ...extra })
const viaje = (manual, dias, extra = {}) => ({ id: 'v', destination: 'Roma', planMode: manual ? 'manual' : undefined, answers: { dateRange: { start: '2027-03-10', end: '2027-03-12' } }, days: dias.map((stops, i) => ({ id: `d${i + 1}`, dayNumber: i + 1, dayType: manual ? 'manual' : 'normal', stops })), ...extra })
const nombres = (dias, n) => dias.find((d) => d.dia === n)?.paradas.map((p) => p.nombre).join(' ') ?? ''

for (const manual of [false, true]) {
  console.log(manual ? ' «la hago yo»' : ' nuestra ruta')
  const base = () => viaje(manual, [[parada('a1', { checkedInAt: 'x' }), parada('a2', { saltada: true }), parada('a3')], [parada('b1'), parada('b2')], [parada('c1')]])
  let d = M.diasDelMapa(base(), [], false, '2027-03-11')
  debe(nombres(d, 1) === 'a1 a2 a3' && nombres(d, 2) === '', `sin pase: todas las de la ruta del día acabado, sin ubicación ni fotos (${nombres(d, 1)})`)
  d = M.diasDelMapa(base(), [], true, '2027-03-11')
  debe(nombres(d, 1) === 'a1 a3', `con pase: todas menos las de Pendientes (${nombres(d, 1)})`)
  debe(d[0].paradas.every((p) => p.foto === null), 'sin foto del viajero no hay foto suya (sale la del sitio)')
  debe(d.find((x) => x.dia === 1).plan.stops.length === 2, 'los km y las horas, de las paradas que salen')
  const conSaltadaVista = viaje(manual, [[parada('a1', { saltada: true, checkedInAt: 'x' })]])
  debe(nombres(M.diasDelMapa(conSaltadaVista, [], true, '2027-03-11'), 1) === 'a1', 'una marcada «Visto» sale siempre')

  // (V124f) El día se acaba a las 22:00, con y sin pase; con pase, antes, al marcar la última o todas.
  const A = 12 * 60, N = 22 * 60
  const hoy = viaje(manual, [[parada('a1'), parada('a2', { checkedInAt: 'x' })]].concat([[parada('b1')], [parada('c1')]]))
  debe(nombres(M.diasDelMapa(hoy, [], true, '2027-03-10', A), 1) === 'a1 a2', 'con pase, la última marcada cierra el día en el momento')
  debe(nombres(M.diasDelMapa(hoy, [], false, '2027-03-10', N - 1), 1) === '', 'sin pase, a las 21:59 sigue abierto')
  debe(nombres(M.diasDelMapa(hoy, [], false, '2027-03-10', N), 1) === 'a1 a2', 'sin pase, a las 22:00 se cierra')
  const sinUltima = viaje(manual, [[parada('a1', { checkedInAt: 'x' }), parada('a2')], [parada('b1')], [parada('c1')]])
  debe(nombres(M.diasDelMapa(sinUltima, [], true, '2027-03-10', A), 1) === '', 'con la última sin marcar, sigue abierto')
  debe(nombres(M.diasDelMapa(sinUltima, [], true, '2027-03-10', N), 1) === 'a1 a2', 'a las 22:00 se cierra, con todas las de la ruta (también las de después)')
  const cerrado = M.cerrarDiasDelMapa(hoy, '2027-03-10', A)
  debe(cerrado.mapaDias.d1.definitivo === false && cerrado.mapaDias.d1.marcados.join() === 'a2', 'se apunta que se cerró antes de hora')
  const dia1 = (r, stops) => ({ ...r, days: r.days.map((d, i) => (i === 0 ? { ...d, stops } : d)) })
  const mas = dia1(cerrado, [parada('a1'), parada('a2', { checkedInAt: 'x' }), parada('a3')])
  debe(nombres(M.diasDelMapa(mas, [], true, '2027-03-10', A), 1) === 'a1 a2 a3', 'si después se añade otra, sigue cerrado y se rehace con ella')
  const menos = dia1(cerrado, [parada('a2', { checkedInAt: 'x' })])
  debe(nombres(M.diasDelMapa(menos, [], true, '2027-03-10', A), 1) === 'a2', 'si se quita una, se rehace sin ella')
  const desmarcado = dia1(cerrado, [parada('a1'), parada('a2')])
  debe(nombres(M.diasDelMapa(desmarcado, [], true, '2027-03-10', A), 1) === '', 'al desmarcarla («Deshacer») se vuelve a abrir')
  debe(!M.cerrarDiasDelMapa(desmarcado, '2027-03-10', A).mapaDias?.d1, 'y se olvida el apunte')
  const porHora = M.cerrarDiasDelMapa(sinUltima, '2027-03-10', N)
  debe(porHora.mapaDias.d1.definitivo === true && M.cerrarDiasDelMapa(porHora, '2027-03-10', N) === porHora, 'a las 22:00 se apunta una sola vez')
  const quitada = dia1(porHora, [parada('a1')])
  debe(nombres(M.diasDelMapa(quitada, [], false, '2027-03-11', A), 1) === 'a1', 'quitada después de cerrarse: el mapa de ese día se rehace')
  debe(!M.cerrarDiasDelMapa(porHora, '2027-03-10', A).mapaDias?.d1, 'si el reloj vuelve atrás, se vuelve a abrir')
  debe(M.cerrarDiasDelMapa(base(), '2027-03-09', N).mapaDias === undefined, 'antes del viaje no se apunta nada')
  // El último día: con la regla del final del viaje; sin vuelta, a las 22:00.
  const vuelta = viaje(manual, [[parada('a1')], [parada('b1')], [parada('c1')]], { departureFlightTime: '20:00', departureOtraHora: '23:30' })
  debe(nombres(M.diasDelMapa(vuelta, [], false, '2027-03-12', N), 3) === '' && nombres(M.diasDelMapa(vuelta, [], false, '2027-03-12', 23 * 60 + 30), 3) === 'c1', 'el último día se acaba a la hora de llegada de la vuelta')
  const salida = viaje(manual, [[parada('a1')], [parada('b1')], [parada('c1')]], { departureFlightTime: '10:00' })
  debe(nombres(M.diasDelMapa(salida, [], false, '2027-03-12', 12 * 60), 3) === 'c1', 'sin llegada, a la salida + 2 h')
  debe(nombres(M.diasDelMapa(base(), [], false, '2027-03-12', N - 1), 3) === '' && nombres(M.diasDelMapa(base(), [], false, '2027-03-12', N), 3) === 'c1', 'sin vuelta, el último día se acaba a las 22:00')
}

console.log(' etiquetas y orden')
debe([12, 3, 2, 1].map(E.textoDeCuantoFalta).join(' | ') === 'Faltan 12 días | Faltan 3 días | En 2 días | Mañana', [12, 3, 2, 1].map(E.textoDeCuantoFalta).join(' | '))
const v = (id, ini, fin) => ({ inicioIso: ini, fase: 'proximo', id, route: { id, destination: 'Roma', answers: { dateRange: { start: ini, end: fin } }, days: [{ id: `${id}d`, dayNumber: 1, stops: [] }, { id: `${id}e`, dayNumber: 2, stops: [] }] } })
const orden = A.agruparViajes([v('lejos', '2027-06-01', '2027-06-02'), v('viejo', '2026-01-01', '2026-01-02'), v('cerca', '2027-03-20', '2027-03-21'), v('ahora', '2027-03-10', '2027-03-11'), v('reciente', '2027-02-01', '2027-02-02')], '2027-03-10').flatMap((g) => g.viajes.map((x) => x.id))
debe(orden.join() === 'ahora,cerca,lejos,reciente,viejo', `orden: ${orden}`)
await vite.close()

if (process.argv[2] === 'app') {
  console.log('B. En la app')
  const { preparar, ponerViajes, abrirPerfil } = await import('./_v83_preparar.mjs')
  const CAPTURAS = process.env.CAPTURAS
  for (const ancho of [390, 360]) {
    const P = await preparar({ ancho, alto: ancho === 390 ? 844 : 740 })
    const { app, ev, esperar } = P
    const captura = async (n) => CAPTURAS && (await app.captura(`${CAPTURAS}/${n}.jpg`, 80))
    const clic = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
    const cerrarTodo = () => ev("Promise.all([__imp('/src/store/usePerfilUi.ts'), __imp('/src/components/logros/pantallas/useLogrosPantallas.ts')]).then(([p, l]) => { p.usePerfilUi.getState().cerrar(); l.useLogrosPantallas.getState().cerrarTodo(); return true })")
    try {
      await ev("localStorage.setItem('trazo:libro:visto:v-despues', 'si'); localStorage.setItem('trazo:hoy:resumen-salio:v-despues', 'si'); true")
      await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); window.__rutaBase = m.useRouteStore.getState().route; return true })")
      for (const destino of ['Roma', 'Lanzarote']) {
        for (const aMano of [false, true]) {
          const NOM = `${destino.toLowerCase()}_${aMano ? 'mano' : 'ruta'}_${ancho}`
          console.log(` ${NOM}`)
          await ev("window.__fotosPrueba = { 'v-despues': 46 }; window.__ultimasFotosPrueba = { 'v-despues': ['data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4='] }; window.__listaDeFotosDePrueba = []; true")
          await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: window.__rutaBase }); return true })")
          const dias = (n) => Array(n).fill(destino)
          const poner = async (lista) => {
            await cerrarTodo()
            await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: window.__rutaBase }); return true })")
            await ponerViajes(P, lista)
            if (aMano) await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => ({ ...t, route: { ...t.route, planMode: 'manual', days: t.route.days.map((d) => ({ ...d, dayType: 'manual' })) } }))); return true })")
            await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
            await abrirPerfil(P)
            await esperar("Boolean(document.querySelector('[data-tarjeta-de-viaje] [data-album-del-viaje]:not([data-album-del-viaje=cargando])'))", 60, 300)
            await app.esp(900)
          }
          const tarjetas = async () => JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('[data-fila-de-viajes] [data-tarjeta-de-viaje]')].map((t) => { const r = (e) => e && e.getBoundingClientRect(); const c = [...t.querySelectorAll('[data-chip-del-viaje]')].map(r); const al = r(t.querySelector('[data-album-del-viaje]')); const lo = r(t.querySelector('[data-logros-del-viaje]')); const caja = r(t); const fila = r(t.querySelector('[data-abrir-este-viaje]')); return { id: t.dataset.tarjetaDeViaje, etiqueta: t.querySelector('[data-etiqueta-del-momento]').innerText.replace(/\\s+/g, ' '), ancho: Math.round(caja.width), enColumna: c.length === 2 && c[1].top > c[0].top + 5, enFila: c.length === 2 && Math.abs(c[1].top - c[0].top) < 3, derecha: !al || (al.left > c[0].right && al.top < fila.bottom && al.bottom > fila.top && al.right <= caja.right - 4), circulo: Boolean(al), copa: !lo || (lo.right <= al.left && Math.abs(lo.top - al.top) < 1 && lo.left >= Math.max(...c.map((x) => x.right))) } }))`))

          // La fila con 3 viajes: el orden, las etiquetas y los círculos a la derecha.
          await poner([['v-despues', 'Barcelona', dias(6), -20, 5], ['v-antes', 'Barcelona', dias(4), 12, 3], ['v-durante', 'Barcelona', dias(6), -1, 5], ['v-pronto', 'Barcelona', dias(4), 2, 3]])
          const t = await tarjetas()
          debe(t.map((x) => x.id).join() === 'v-durante,v-pronto,v-antes,v-despues', `orden: ${t.map((x) => x.id)}`)
          debe(t.map((x) => x.etiqueta).join(' | ') === 'HOY · Día 2 de 6 | En 2 días | Faltan 12 días | ✓ Viaje hecho', `etiquetas: ${t.map((x) => x.etiqueta).join(' | ')}`)
          debe(t.every((x) => x.enColumna), 'tarjeta estrecha: «N días» arriba y «N paradas» abajo')
          debe(t.every((x) => x.derecha && x.copa && x.circulo === (x.id === 'v-durante' || x.id === 'v-despues')), `los círculos a la derecha, en la misma fila: ${JSON.stringify(t.map((x) => [x.derecha, x.copa]))}`)
          await captura(`${NOM}_fila`)
          await ev("(() => { document.querySelector('[data-tarjeta-de-viaje=\"v-despues\"]').scrollIntoView({ block: 'center', inline: 'center' }); return true })()")
          await app.esp(700)
          await captura(`${NOM}_fila_acabado`)

          // Uno solo: en una fila.
          await poner([['v-despues', 'Barcelona', dias(6), -20, 5]])
          const uno = (await tarjetas())[0]
          // Con un viaje y la tarjeta «Antes de la app» al lado, la tarjeta sigue siendo estrecha (72 %): van en columna. A todo el ancho, en una fila.
          debe((uno.ancho > 300 ? uno.enFila : uno.enColumna) && uno.derecha && uno.copa, `un solo viaje: círculos a la derecha, en la misma fila (${JSON.stringify(uno)})`)

          // La tarjeta «Aquí irán…».
          const pagina = async (id, inicio) => {
            await poner([[id, 'Barcelona', dias(4), inicio, 3]])
            // Sin paradas marcadas de hoy en adelante (si no, con pase, el día de hoy ya contaría como acabado).
            await ev("__imp('/src/store/useSyncStore.ts').then((m) => { const s = m.useSyncStore.getState(); s.setSavedTrips(s.savedTrips.map((t) => ({ ...t, route: { ...t.route, days: t.route.days.map((d, i) => i >= " + Math.max(0, -inicio) + " ? { ...d, stops: d.stops.map((x) => ({ ...x, checkedInAt: null })) } : d) } }))); return true })")
            await app.esp(500)
            await clic(`[data-tarjeta-de-viaje="${id}"] [data-viaje-del-perfil]`)
            await esperar("Boolean(document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje] [data-tus-dias]'))", 40, 300)
            await app.esp(900)
            return JSON.parse(await ev(`JSON.stringify((() => { const p = document.querySelector('[data-viaje-guardado] [data-pagina-del-viaje]'); const q = (s) => p.querySelector(s); return { etiqueta: q('[data-etiqueta-del-momento]').innerText.replace(/\\s+/g, ' '), texto: q('[data-texto-de-lo-que-vendra]')?.innerText ?? null, desde: q('[data-desde-cuando]')?.innerText ?? null, boton: Boolean(q('[data-anadir-fotos-de-la-pagina]')), mapa: Boolean(q('[data-bloque-mapa]')), cifras: q('[data-cifras-del-bloque]')?.innerText ?? null, ancho: p.scrollWidth <= innerWidth } })())`))
          }
          let e = await pagina('v-antes', 3)
          debe(e.etiqueta === 'Faltan 3 días' && e.texto === 'Aquí irán las fotos de tu viaje y tu ruta en el mapa.' && /^Podrás añadirlas a partir del \d{1,2} de \p{L}+$/u.test(e.desde ?? '') && !e.boton && !e.mapa && e.ancho, `antes: ${JSON.stringify(e)}`)
          await captura(`${NOM}_antes`)
          e = await pagina('v-durante', 0)
          debe(e.texto === 'Aquí irán las fotos de tu viaje y tu ruta en el mapa.' && e.desde === null && e.boton && !e.mapa, `primer día sin fotos: ${JSON.stringify(e)}`)
          await captura(`${NOM}_dia1`)
          e = await pagina('v-durante', -1)
          debe(e.mapa && e.texto === 'Aquí irán las fotos de tu viaje.' && e.boton && /^4 días · 3 paradas$/.test(e.cifras ?? ''), `día 2 con mapa y sin fotos: ${JSON.stringify(e)}`)
          await captura(`${NOM}_dia2_mapa`)
          await clic('[data-viaje-guardado] [data-anadir-fotos-de-la-pagina]')
          await app.esp(1500)
          debe(await ev("__imp('/src/store/usePerfilUi.ts').then((m) => m.usePerfilUi.getState().vista === 'album')"), '[Añadir fotos] abre el álbum, como el «+» de la tarjeta')

          // El mapa: todas igual de vivas.
          await pagina('v-durante', -1)
          await clic('[data-viaje-guardado] [data-bloque-mapa]')
          await app.esp(1500)
          await clic('[data-saltar-mapa]')
          await app.esp(1500)
          await ev("(() => { document.querySelectorAll('[data-dia-del-mapa]')[1]?.click(); return true })()")
          await app.esp(1500)
          const vivas = JSON.parse(await ev("JSON.stringify([...document.querySelectorAll('[data-lista-del-dia] img, [data-pin-del-viaje] span span')].map((x) => [getComputedStyle(x).opacity, getComputedStyle(x).filter]))"))
          debe(vivas.every(([o, f]) => o === '1' && f === 'none'), `las fotos en color normal (${vivas.length})`)
          await captura(`${NOM}_mapa`)
          await clic('[data-mapa-del-viaje] header button')
        }
      }
    } finally {
      app.cerrar()
    }
  }
}
console.log(`\nPrueba V120a: ${hechas} comprobaciones, ${fallos} fallos`)
process.exit(fallos ? 1 : 0)
