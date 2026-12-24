// (V116a) En la app (Chrome, sin Supabase): el «+» del álbum, la página del viaje y el álbum antes y después de empezar, y la hoja del destino con 2 viajes. Roma y Lanzarote.
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV116a_app.mjs      (con CAPTURAS=<carpeta> deja capturas ahí)
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'

let fallos = 0
const debe = (ok, que) => {
  if (!ok) fallos++
  console.log(`  ${ok ? 'bien' : 'MAL '} ${String(que).slice(0, 300)}`)
}
const CAPTURAS = process.env.CAPTURAS
const F = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#6FA0C8"/></svg>').toString('base64')}`

const P = await preparar()
const { app, ev, esperar } = P
const foto = async (n) => CAPTURAS && (await app.captura(`${CAPTURAS}/${n}.jpg`, 80))
const clic = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
const texto = (sel) => ev(`document.querySelector(${JSON.stringify(sel)})?.innerText?.replace(/\\s+/g, ' ') ?? ''`)
try {
  // La demo lleva una fecha simulada; aquí cuenta la de hoy (los viajes de ejemplo se ponen respecto a ella).
  await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); window.__rutaBase = m.useRouteStore.getState().route; return true })")
  for (const [NOM, destino] of [['roma', 'Roma'], ['lanzarote', 'Lanzarote']]) {
    console.log(destino)
    await ev(`window.__fotosPrueba = { 'v-ahora': 1, 'v-luego': 0 }; window.__ultimasFotosPrueba = { 'v-ahora': [${JSON.stringify(F)}] }; true`)
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: window.__rutaBase }); return true })")
    const dias = [destino, destino, destino, destino]
    await ponerViajes(P, [['v-ahora', 'Barcelona', dias, -1, 4], ['v-luego', 'Barcelona', dias, 40, 3], ['v-mas', 'Madrid', dias, 80, 3]])
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
    await esperar("Boolean(document.querySelector('[data-tarjeta-de-viaje] [data-album-del-viaje]:not([data-album-del-viaje=cargando])'))", 60, 300)
    await app.esp(1200)
    debe(await hay('[data-tarjeta-de-viaje="v-ahora"] [data-album-del-viaje="una"] [data-mas-del-album]'), 'empezado y con 1 foto: «+» dorado encima')
    debe(!(await hay('[data-tarjeta-de-viaje="v-luego"] [data-mas-del-album]')), 'antes de empezar: sin «+»')
    await foto(`${NOM}_perfil`)
    // El «+» abre el álbum directo; la flecha vuelve a «Mis viajes».
    await clic('[data-tarjeta-de-viaje="v-ahora"] [data-recuerdos-del-viaje]')
    await esperar("Boolean(document.querySelector('[data-album-del-viaje][data-ver], [data-ver]'))", 30, 300)
    await app.esp(1000)
    debe((await hay('[data-ver="lugar"]')) && /Añadir fotos/.test(await ev('document.body.innerText')), 'el álbum, directo, con [+ Añadir fotos]')
    await clic('[data-ver="lugar"]')
    await app.esp(600)
    debe(await hay('[data-anadir-en-otra-parada]'), 'Ver por lugar: se puede añadir en otra parada')
    await clic('[data-anadir-en-otra-parada]')
    await app.esp(900)
    debe(await hay('[data-elegir-parada-para-fotos], [role=dialog]'), 'la hoja para elegir la parada')
    await ev(`(() => { [...document.querySelectorAll('[role=dialog] [aria-label=Cerrar]')].pop()?.click(); return true })()`)
    await app.esp(700)
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrarAlbum(); return true })")
    await app.esp(600)
    // Antes de empezar: álbum sin [+ Añadir fotos].
    await clic('[data-tarjeta-de-viaje="v-luego"] [data-recuerdos-del-viaje]')
    await app.esp(1500)
    const cuerpo = await ev('document.body.innerText')
    debe(/Tus fotos del viaje saldrán aquí/.test(cuerpo) && !/\+ Añadir fotos/.test(cuerpo), 'antes de empezar: «Tus fotos del viaje saldrán aquí», sin [+ Añadir fotos]')
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrarAlbum(); return true })")
    await app.esp(600)
    // Tocar el viaje: su página, con los dos bloques y [Abrir el viaje]. (V118a) Cada bloque sale solo con algo: aquí, con una foto.
    await ev(`window.__listaDeFotosDePrueba = [{ id: 'f1', tripId: 'v-ahora', dayId: 'v-ahora-d0', dayNumber: 1, stopName: null, storagePath: 'x/1', width: 120, height: 120, bytes: 100, createdAt: '2026-01-01T10:00:00Z', url: ${JSON.stringify(F)}, urlMin: ${JSON.stringify(F)} }]; true`)
    await clic('[data-tarjeta-de-viaje="v-ahora"] [data-viaje-del-perfil]')
    await esperar("Boolean(document.querySelector('[data-bloques-del-viaje]'))", 40, 300)
    await app.esp(1200)
    debe((await hay('[data-bloques-del-viaje] [data-bloque-album]')) && (await hay('[data-bloques-del-viaje] [data-bloque-mapa]')) && (await hay('[data-abrir-el-viaje]')), 'tocar un viaje: «Álbum», «En el mapa» y [Abrir el viaje]')
    const caja = await ev(`(() => { const [a, b] = [...document.querySelector('[data-bloques-del-viaje]').children].map((e) => e.getBoundingClientRect()); return JSON.stringify([Math.round(a.top - b.top), Math.round(a.width), Math.round(b.width), Math.round(b.right), innerWidth]) })()`)
    const [dy, wa, wb, der, ancho] = JSON.parse(caja)
    debe(Math.abs(dy) < 2 && Math.abs(wa - wb) < 3 && der <= ancho, `uno al lado del otro: ${caja}`)
    await foto(`${NOM}_pagina_del_viaje`)
    await clic('[data-bloque-album]')
    await app.esp(1500)
    debe(await hay('[data-ver="lugar"]'), 'el bloque «Álbum» lleva al álbum')
    await ev("Promise.all([__imp('/src/store/usePerfilUi.ts'), __imp('/src/components/logros/pantallas/useLogrosPantallas.ts')]).then(([p, l]) => { p.usePerfilUi.getState().cerrar(); l.useLogrosPantallas.getState().cerrarTodo(); return true })")
    await app.esp(800)
    await ev('delete window.__listaDeFotosDePrueba; true')
    // La hoja del destino con 3 viajes (uno en curso y dos por venir).
    await abrirPerfil(P)
    await app.esp(2000)
    await ev(`__imp('/src/lib/primeraVez.ts').then((m) => { m.usePrimeraVezUi.getState().abrirTarjeta(${JSON.stringify(NOM)}); return true })`)
    await esperar("Boolean(document.querySelector('[data-tarjeta-destino] [data-llevar-numeros]'))", 60, 300)
    await app.esp(1500)
    const t = await texto('[data-tarjeta-destino]')
    const filas = await ev("JSON.stringify([...document.querySelectorAll('[data-tarjeta-destino] [data-viaje-a-destino]')].map((b) => b.getAttribute('data-viaje-a-destino')))")
    if (await hay('[data-tarjeta-destino]')) {
      debe(new RegExp(`Tienes 3 viajes a ${destino}`).test(t), t)
      debe(filas === '["v-ahora","v-luego","v-mas"]', `una fila por viaje, por fecha: ${filas}`)
      debe((await hay('[data-tarjeta-destino] [data-ver-destino], [data-tarjeta-destino] [data-ver-mis-logros]')) && /\+ Otro viaje/.test(t) && !(await hay('[data-abrir-mi-viaje]')), '[Ver destino] y [+ Otro viaje]')
      // La cuarta caja es de «LO QUE TE PUEDES LLEVAR»; quien ya ha estado ve «LO QUE LLEVAS», como siempre.
      if (/TE PUEDES LLEVAR/i.test(t)) {
      debe(await hay('[data-tarjeta-destino] [data-llevar-sorpresa]'), 'la cuarta caja «?»')
      const anchos = await ev("JSON.stringify([...document.querySelector('[data-llevar-numeros]').children].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)] }))")
      const a = JSON.parse(anchos)
      debe(a.length === 4 && a.every((x) => x[0] === a[0][0] && Math.abs(x[1] - a[0][1]) < 2 && Math.abs(x[2] - a[0][2]) < 2), `4 cajas iguales en una fila: ${anchos}`)
      } else console.log('  (ya ha estado: «LO QUE LLEVAS»)')
    } else debe(false, `la hoja del destino no sale: ${t}`)
    await foto(`${NOM}_hoja_del_destino`)
    await ev("Promise.all([__imp('/src/lib/primeraVez.ts'), __imp('/src/store/usePerfilUi.ts')]).then(([a, b]) => { a.usePrimeraVezUi.getState().abrirTarjeta(null); b.usePerfilUi.getState().cerrar(); return true })")
    await app.esp(800)
  }
} finally {
  app.cerrar()
}
console.log(fallos === 0 ? '\nOK, 0 fallos' : `\n${fallos} fallos`)
process.exit(fallos ? 1 : 0)
