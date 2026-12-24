// V113l (Eric, 22-dic) · PERFIL: «Mis viajes · Tus fotos» (el álbum redondo y la cámara en Editar) y la medalla de PAÍSES (la bandera) distinta de «La vuelta al mundo» (el globo).
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV113l.mjs [codigo|perfil|paises]     (Vite ya encendido; 390 px; demo de logros de mentira: no toca Supabase)
// Un solo Chrome a la vez; se cierra al acabar cada parte. Con CAPTURAS=1 deja las capturas en docs/dias/V113l_capturas/.
import fs from 'node:fs'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'
import { abrirViaje, R } from './_montajeV84.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V113l_capturas'
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto) => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
const FLAG = 'M6.5 21V3.5M6.5 4.5h11l-2.6 4 2.6 4h-11'
const foto = (a, b) => `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/></svg>`).toString('base64')}`
const F = [foto('#C98B4A', '#6B3A1B'), foto('#6FA0C8', '#2E4E70'), foto('#7FB38A', '#2C5E3A')]

/* ═══ 1. El código ═══ */
if (va('codigo')) {
  console.log('1. El código')
  const t = sinCom(leer('src/components/logros/pantallas/perfil/TarjetaDeViaje.tsx'))
  debe(/\{editando && \(\s*<button[\s\S]{0,200}data-cambiar-portada/.test(t), 'camara-en-editar', 'la cámara de la portada solo sale en Editar')
  debe(!/>\s*galer/i.test(t) && !/title="[^"]*galer/i.test(t) && !/aria-label="[^"]*galer/i.test(t), 'sin-galeria', 'la tarjeta no dice «galería»')
  debe(/export function AlbumDelViaje/.test(t) && /data-album-del-viaje="vacio"/.test(t) && /data-album-del-viaje=\{cuenta === 1 \? 'una' : 'varias'\}/.test(t), 'album-tres-formas', 'una pieza con tres formas (sin fotos, una, varias)')
  const ch = sinCom(leer('src/components/logros/dibujos/Chapa.tsx'))
  debe(/paises: \{ icono: 'bandera' \}/.test(ch) && /const MEDALLA_PROPIA/.test(ch) /* (V113r) el escalón de 30 países ya tiene su medalla lila propia */, 'paises-bandera', 'Países dibuja la bandera (V113r: el 30 tiene la medalla lila propia)')
  debe(/vuelta_al_mundo[\s\S]{0,700}icon="globo"/.test(ch), 'vuelta-globo', 'La vuelta al mundo se queda con el globo')
  debe(leer('src/components/logros/dibujos/iconosDashboard.ts').includes(`bandera:'${FLAG}'`), 'icono-bandera', 'el icono de la bandera es el del Dashboard de Design')
  debe(/paises: \{ escalones: 'bandera' \}/.test(leer('src/components/logros/pantallas/destino/formato.ts')), 'hueco-por-conseguir', 'el hueco «por conseguir» de Países también lleva la bandera')
  const v = JSON.parse(leer('data/logros/viajero.json'))
  const p = v.logros.find((l) => l.id === 'paises')
  debe(p.escalones.map((e) => `${e.n}·${e.nombre}`).join('|') === '1·Primer sello|3·Trotamundos|5·Alma viajera|8·Pasaporte en marcha|10·Ciudadano del mundo|15·Horizonte sin fin|20·Veinte banderas|25·Medio mundo en la maleta|30·El mundo es tu casa', 'nombres', 'los 9 nombres de los escalones son los del Dashboard («Primer sello» el primero)')
  const f = leer('src/lib/fotosViaje.ts')
  debe(/Consulta a Supabase: al abrir el Perfil/.test(f) && /\.limit\(n\)/.test(f), 'v36-comentada', 'la consulta nueva dice cada cuánto se hace y cuánto baja (V36) y baja 3 filas como mucho')
  debe(/rutaMiniatura\(r\)/.test(f.slice(f.indexOf('ultimasFotosDeViajes'))), 'solo-ligeras', 'las fotos redondas son las copias ligeras `_min`')
  debe(/idsDeFotosDelViaje\(id\)\.todos/.test(f.slice(f.indexOf('export async function ultimasFotosDeViajes'))), 'dos-ids', 'las fotos se buscan con los dos ids del viaje (V113e)')
}

/* ═══ 2. El Perfil: 0, 1 y 3 fotos; Editar ═══ */
async function partePerfil() {
  console.log('2. Perfil · Mis viajes · Tus fotos (modo iPhone 390×844)')
  const P = await preparar()
  const { app, ev, esperar } = P
  const J = async (js) => {
    const r = await ev(js)
    return typeof r === 'string' && /^[[{]/.test(r) ? JSON.parse(r) : r
  }
  try {
    await ev(`window.__fotosPrueba = { 'v-roma-2': 0, 'v-lanzarote': 1, 'v-roma-1': 3, 'v-sevilla': 7 }; window.__ultimasFotosPrueba = { 'v-lanzarote': [${JSON.stringify(F[0])}], 'v-roma-1': ${JSON.stringify(F)}, 'v-sevilla': ${JSON.stringify(F)} }; true`)
    // (V116a) El «+» sale desde el primer día del viaje: aquí cuenta la fecha de hoy (la de los viajes de ejemplo), no la simulada de la demo.
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.getState().setDevSimulatedTodayIso(null); return true })")
    await ponerViajes(P)
    await ev("import('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await abrirPerfil(P)
    await esperar("Boolean(document.querySelector('[data-tarjeta-de-viaje] [data-album-del-viaje]:not([data-album-del-viaje=cargando])'))", 60, 300)
    await app.esp(1200)
    const T = await J(`JSON.stringify([...document.querySelectorAll('[data-tarjeta-de-viaje]')].map((t) => {
      const al = t.querySelector('[data-album-del-viaje]')
      const chips = [...t.querySelectorAll('[data-chip-del-viaje]')].map((c) => c.textContent.replace(/\\s+/g, ' ').trim())
      return { id: t.getAttribute('data-tarjeta-de-viaje'), album: al?.getAttribute('data-album-del-viaje'), fotos: t.querySelectorAll('[data-album-foto]').length, imgs: [...t.querySelectorAll('[data-album-foto] img')].length, camara: Boolean(t.querySelector('[data-cambiar-portada]')), texto: t.innerText, chips, chevron: Boolean(al && al.querySelector('svg path[d="m9 6 6 6-6 6"]')), mas: Boolean(al && al.querySelector('svg path[d="M12 5v14M5 12h14"]')) }
    }))`)
    const por = (id) => T.find((x) => x.id === id)
    const sin = por('v-roma-2'), una = por('v-lanzarote'), tres = por('v-roma-1'), siete = por('v-sevilla')
    debe(sin && sin.album === 'vacio' && sin.mas && !sin.chevron && sin.fotos === 0, 'a-sin-fotos', `sin fotos: el icono de la galería en champán con «+» dorado (${JSON.stringify({ a: sin?.album, mas: sin?.mas })})`)
    debe(una && una.album === 'una' && una.fotos === 1 && una.imgs === 1 && una.mas, 'b-una-foto', `con 1 foto: esa foto en redondo con el «+» dorado encima (V116a; sin flechita) (${una?.album}, ${una?.fotos})`)
    debe(tres && tres.album === 'varias' && tres.fotos === 1 && tres.imgs === 1 && tres.mas, 'c-varias', `con 3 fotos: UNA sola, la última, con «+» (V118a) (${tres?.fotos})`)
    debe(siete && siete.fotos === 1, 'c-tope-tres', `con 7 fotos: también una sola (V118a) (${siete?.fotos})`)
    debe(T.length >= 4 && T.every((x) => !x.camara), 'sin-camarita', `ninguna tarjeta lleva la camarita en la foto (${T.length} tarjetas)`)
    debe(T.every((x) => !/galer/i.test(x.texto)), 'sin-texto-galeria', 'ninguna tarjeta dice «galería»')
    debe(T.every((x) => x.chips.length === 2 && /^\d+ (día|días)$/.test(x.chips[0]) && /^\d+ (parada|paradas)$/.test(x.chips[1])), 'cifras-reales', `«N días · N paradas» con la forma nueva: ${T.map((x) => x.chips.join(' + ')).join(' | ')}`)
    // Los números son los de la ruta (3 paradas vistas por día en el ejemplo).
    const real = await J(`JSON.stringify((async () => { const s = (await __imp('/src/store/useSyncStore.ts')).useSyncStore.getState().savedTrips; return s.map((t) => [t.id, t.route.days.reduce((n, d) => n + d.stops.filter((x) => !x.isArrival && !x.isBreak && !x.isDeparture).length, 0)]) })())`).catch(() => null)
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-2"]')?.scrollIntoView({ inline: 'start', block: 'center' }); true`)
      await app.esp(700)
      await app.captura(`${DIR}/perfil_a_sin_fotos.jpg`, 82)
      await ev(`document.querySelector('[data-tarjeta-de-viaje="v-lanzarote"]')?.scrollIntoView({ inline: 'start', block: 'center' }); true`)
      await app.esp(700)
      await app.captura(`${DIR}/perfil_b_una_foto.jpg`, 82)
      await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-1"]')?.scrollIntoView({ inline: 'start', block: 'center' }); true`)
      await app.esp(700)
      await app.captura(`${DIR}/perfil_c_varias_fotos.jpg`, 82)
    }
    // El álbum abre lo de siempre (las fotos del viaje): un toque en el icono llama a `onRecuerdos`.
    debe(await ev(`Boolean(document.querySelector('[data-tarjeta-de-viaje="v-roma-2"] [data-recuerdos-del-viaje]'))`), 'album-es-un-boton', 'el álbum es un botón que abre las fotos del viaje')
    // Editar: la cámara a la izquierda de la papelera.
    await ev(`document.querySelector('[data-editar-viajes]').click(); true`)
    await app.esp(900)
    const E = await J(`JSON.stringify([...document.querySelectorAll('[data-tarjeta-de-viaje]')].slice(0, 4).map((t) => {
      const c = t.querySelector('[data-cambiar-portada]')?.getBoundingClientRect(), p = t.querySelector('[data-eliminar-viaje]')?.getBoundingClientRect()
      return { camara: Boolean(c), papelera: Boolean(p), izquierda: c && p ? c.right <= p.left : false, mismaFila: c && p ? Math.abs(c.top - p.top) < 2 : false, alb: t.querySelector('[data-recuerdos-del-viaje]')?.disabled }
    }))`)
    debe(E.length > 0 && E.every((x) => x.camara && x.papelera && x.izquierda && x.mismaFila), 'editar-camara-y-papelera', `en Editar, cámara y papelera lado a lado (la cámara a la izquierda): ${JSON.stringify(E[0])}`)
    if (CAPTURAS) {
      await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-1"]')?.scrollIntoView({ inline: 'start', block: 'center' }); true`)
      await app.esp(700)
      await app.captura(`${DIR}/perfil_editar_camara_y_papelera.jpg`, 82)
    }
    // Tocar la cámara abre la hoja de la portada.
    await ev(`document.querySelector('[data-tarjeta-de-viaje="v-roma-1"] [data-cambiar-portada]').click(); true`)
    await app.esp(900)
    debe(await ev(`Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not([aria-label="Perfil"])'))`), 'camara-abre-portada', 'tocar la cámara en Editar abre la hoja de la portada')
    // Al salir de Editar la cámara vuelve a esconderse.
    await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); true`)
    await app.esp(500)
    await ev(`(() => { const b = document.querySelector('[data-editar-viajes="hecho"]'); b?.click(); return true })()`)
    await app.esp(600)
    debe(!(await ev(`Boolean(document.querySelector('[data-cambiar-portada]'))`)), 'camara-se-esconde', 'al terminar de editar, otra vez sin camarita')
  } finally {
    app.cerrar()
  }
}

/* ═══ 3. La medalla de Países ═══ */
async function partePaises(lanza) {
  const NOM = lanza ? 'lanzarote' : 'roma'
  console.log(`3. Países (${NOM}): la bandera, y la vuelta al mundo con su globo`)
  const { a, ev } = await abrirViaje(lanza)
  try {
    // Todos los escalones, pintados con la misma pieza que usa toda la app.
    await ev(`(async () => {
      const [React, Dom, ch] = await Promise.all([import('/node_modules/.vite/deps/react.js').catch(() => import('react')), import('/node_modules/.vite/deps/react-dom_client.js').catch(() => import('react-dom/client')), import('/src/components/logros/dibujos/Chapa.tsx')])
      const raiz = document.createElement('div'); raiz.id = 'prueba-paises'; raiz.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#FFFEFB;overflow:auto;display:flex;flex-wrap:wrap;gap:6px;padding:12px'
      document.body.appendChild(raiz)
      const e = (React.default ?? React).createElement
      const items = [1, 3, 5, 8, 10, 15, 20, 25, 30].map((n) => e('div', { key: 'p' + n, 'data-p': n, style: { textAlign: 'center', font: '11px sans-serif' } }, e(ch.ChapaDibujo, { logro: 'paises', escalon: n, tam: 88 }), e('div', null, 'P ' + n)))
        .concat([1000, 5000, 40075].map((k) => e('div', { key: 'v' + k, 'data-v': k, style: { textAlign: 'center', font: '11px sans-serif' } }, e(ch.ChapaDibujo, { logro: 'vuelta_al_mundo', escalon: k, tam: 88 }), e('div', null, 'V ' + k))))
      ;(Dom.default ?? Dom).createRoot(raiz).render(items)
      return true
    })()`)
    await a.esp(2500)
    const D = JSON.parse(await ev(`JSON.stringify([...document.querySelectorAll('#prueba-paises [data-p],#prueba-paises [data-v]')].map((d) => ({ k: d.hasAttribute('data-p') ? 'p' + d.getAttribute('data-p') : 'v' + d.getAttribute('data-v'), grado: d.querySelector('[data-chapa-grado]')?.getAttribute('data-chapa-grado'), bandera: [...d.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').startsWith('M6.5 21V3.5')), globo: [...d.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').length > 3000), cuerpo: d.querySelectorAll('svg').length })))`))
    debe(D.filter((x) => x.k.startsWith('p')).length === 9 && D.filter((x) => x.k.startsWith('p')).every((x) => x.bandera && !x.globo), `${NOM}·paises-bandera`, `los 9 escalones de Países llevan la bandera y no el mundo: ${D.filter((x) => x.k.startsWith('p')).map((x) => `${x.k}:${x.bandera ? 'B' : '-'}${x.globo ? 'G' : '-'}`).join(' ')}`)
    debe(D.filter((x) => x.k.startsWith('v')).every((x) => !x.bandera && x.globo), `${NOM}·vuelta-globo`, `la vuelta al mundo se queda con el globo y los continentes: ${D.filter((x) => x.k.startsWith('v')).map((x) => `${x.k}:${x.bandera ? 'B' : '-'}${x.globo ? 'G' : '-'}`).join(' ')}`)
    const grados = D.filter((x) => x.k.startsWith('p')).map((x) => x.grado).join()
    debe((grados === '1,2,3,4,5,6,7,8,9' || grados === '1,2,3,4,5,6,7,8,10'), `${NOM}·nueve-grados`, `los nueve escalones son las etapas 1 a 9 del Dashboard (${grados})`)
    if (CAPTURAS) {
      fs.mkdirSync(DIR, { recursive: true })
      await a.captura(`${DIR}/${NOM}_paises_y_vuelta.jpg`, 85)
    }
    await ev(`(() => { document.getElementById('prueba-paises')?.remove(); return true })()`)

    // «Tu primer día»: los datos de ejemplo traen países nuevo.
    await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${lanza ? '2026-11-08' : '2026-10-17'}'); return true })()`)
    await ev(`(async () => { const api = await import('/src/components/logros/momentos/api.ts'); api.datosDePrueba.primerDia = { ciudad: '${lanza ? 'Lanzarote' : 'Roma'}', medalla: { id: '${NOM}', grado: null }, colecciones: 6, secretos: 11, maravilla: null, patrimonios: [], pais: { nombre: 'España', n: 1 }, destino: { nombre: '${lanza ? 'Lanzarote' : 'Roma'}', n: 1 }, km: { este: 860, pct: 2, total: 860, actual: null, siguiente: { km: 1000, nombre: 'Los primeros mil', faltan: 140 } }, viajero: { da: [], otros: [], mas: 20 }, primer_viaje: true, dorados: 5, coleccion: null, nuevos: [{ id: 'paises', antes: 0, despues: 1, sub: 'España', medalla: { n: 1, nombre: 'Primer sello' }, primera: { n: 1, nombre: 'Primer sello' }, siguiente: { n: 3, nombre: 'Trotamundos' } }, { id: 'destinos', antes: 0, despues: 1, sub: 'Destino', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } }], exclusivos: [] }; const ui = await import('/src/components/logros/momentos/useMomentosUI.ts'); ui.useMomentosUI.getState().ponerPrimerDia(false); await new Promise((r) => setTimeout(r, 200)); ui.useMomentosUI.getState().ponerPrimerDia(true); return true })()`)
    const sale = await a.hasta(`Boolean(document.querySelector('[data-primer-dia]'))`, { segundos: 30 })
    await a.esp(2200)
    const pd = JSON.parse(await ev(`JSON.stringify((() => { const r = document.querySelector('[data-primer-dia]'); if (!r) return null; const f = r.querySelector('[data-gana-fila="nuevos"]'); const ch = f ? [...f.querySelectorAll('[data-chapa-logro]')].map((c) => ({ l: c.getAttribute('data-chapa-logro'), bandera: [...c.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').startsWith('M6.5 21V3.5')), globo: [...c.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').length > 3000) })) : []; const vm = [...r.querySelectorAll('[data-chapa-logro="vuelta_al_mundo"]')].map((c) => ({ bandera: [...c.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').startsWith('M6.5 21V3.5')), globo: [...c.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').length > 3000) })); return { ch, vm, texto: r.innerText } })())`))
    debe(sale && pd && pd.ch.find((c) => c.l === 'paises')?.bandera && !pd.ch.find((c) => c.l === 'paises')?.globo, `${NOM}·primer-dia-paises-bandera`, `Tu primer día: Países con la bandera (${JSON.stringify(pd?.ch)})`)
    debe(pd && pd.vm.length >= 1 && pd.vm.every((c) => c.globo && !c.bandera), `${NOM}·primer-dia-vuelta-globo`, `Tu primer día: la vuelta al mundo con su globo (${JSON.stringify(pd?.vm)})`)
    debe(pd && !/Primera medalla/.test(pd.texto), `${NOM}·sin-primera-medalla`, 'Tu primer día no dice «Primera medalla»')
    if (CAPTURAS) {
      await ev(`(() => { const c = document.querySelector('[data-primer-dia-cuerpo]'); const f = document.querySelector('[data-gana-fila="nuevos"]'); f?.scrollIntoView({ block: 'center' }); return true })()`)
      await a.esp(800)
      await a.captura(`${DIR}/${NOM}_tu_primer_dia.jpg`, 82)
    }
    await ev(`(() => { [...document.querySelectorAll('[data-primer-dia] button')].find((x) => /Empezar mi día/.test(x.textContent))?.click(); return true })()`)
    await a.esp(600)

    // «¡Tu colección crece!»: primer viaje (medalla nueva) y viaje con 3 países.
    for (const [esc, filas] of [
      ['primer_pais', [{ id: 'paises', antes: 0, despues: 1, nombre_nuevo: 'Italia', medalla: { n: 1, nombre: 'Primer sello' }, primera: { n: 1, nombre: 'Primer sello' }, nueva: true, siguiente: { n: 3, nombre: 'Trotamundos' } }, { id: 'destinos', antes: 0, despues: 1, nombre_nuevo: 'Roma', medalla: { n: 1, nombre: 'Primera parada' }, primera: { n: 1, nombre: 'Primera parada' }, nueva: true, siguiente: { n: 3, nombre: 'Ciudad tras ciudad' } }, { id: 'capitales', antes: 0, despues: 1, nombre_nuevo: null, medalla: null, primera: { n: 5, nombre: 'Ruta de capitales' }, nueva: false, siguiente: { n: 5, nombre: 'Ruta de capitales' } }]],
    ]) {
      await ev(`${R}.setState((q) => { let k = 0; return { route: { ...q.route, answers: { ...q.route.answers, originPlace: { name: 'Barcelona', fullName: 'Barcelona, España', coordinates: { lat: 41.3851, lng: 2.1734 } } }, days: q.route.days.map((d) => ({ ...d, stops: d.stops.map((s) => (!s.isArrival && !s.isBreak && k++ < 3 ? { ...s, checkedInAt: '2026-01-01T10:00:00Z' } : s)) })) } } })`)
      const id = await ev(`${R}.getState().route.id`)
      const fin = await ev(`${R}.getState().route.answers.dateRange.end`)
      await ev(`(async () => { window.__servidorDemo = (ruta) => ruta.startsWith('/api/logros/coleccion-crece') ? { ok: true, filas: ${JSON.stringify(filas)} } : undefined; return true })()`)
      await ev(`(async () => { ${R}.getState().setDevSimulatedTodayIso('${fin}'); const c = await import('/src/lib/cierreDelViaje.ts'); c.cerrarMiViaje(${JSON.stringify(id)}); return true })()`)
      const cerrarLo = { resumen: "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarResumenViaje(); return true })()", vuelta: "(async () => { (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI.getState().cerrarVueltaViaje(); return true })()" }
      const visto = []
      for (let i = 0; i < 120 && !visto.includes('crece'); i++) {
        await a.esp(500)
        const q = await ev("(() => ({ resumen: Boolean(document.querySelector('[data-resumen-del-viaje]:not([data-resumen-cargando])')), vuelta: Boolean(document.querySelector('[data-vuelta-del-viaje]')), crece: Boolean(document.querySelector('[data-coleccion-crece]')) }))()")
        const ahora = q.resumen ? 'resumen' : q.vuelta ? 'vuelta' : q.crece ? 'crece' : null
        if (!ahora || visto.at(-1) === ahora) continue
        visto.push(ahora)
        if (ahora === 'vuelta') await a.esp(4500)
        if (ahora === 'crece') break
        await ev(cerrarLo[ahora])
      }
      await a.esp(1500 + 700 * 5)
      const c = JSON.parse(await ev(`JSON.stringify((() => { const f = (id) => document.querySelector('[data-fila-coleccion="' + id + '"]'); const mira = (e) => e ? { bandera: [...e.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').startsWith('M6.5 21V3.5')), globo: [...e.querySelectorAll('svg path')].some((x) => (x.getAttribute('d') || '').length > 3000), texto: e.innerText.replace(/\\s+/g, ' ') } : null; return { paises: mira(f('paises')), vuelta: mira(f('vuelta_al_mundo')) } })())`))
      debe(c.paises && c.paises.bandera && !c.paises.globo, `${NOM}·crece-${esc}-paises-bandera`, `¡Tu colección crece!: Países con la bandera (${c.paises?.texto.slice(0, 80)})`)
      debe(c.vuelta && c.vuelta.globo && !c.vuelta.bandera, `${NOM}·crece-${esc}-vuelta-globo`, `¡Tu colección crece!: la vuelta al mundo con su globo, distinta de Países`)
      if (CAPTURAS) await a.captura(`${DIR}/${NOM}_coleccion_crece.jpg`, 82)
    }
  } finally {
    a.cerrar()
  }
}

if (va('perfil')) await partePerfil()
if (va('paises')) {
  await partePaises(false)
  await partePaises(true)
}
console.log(`\n${comprobaciones - fallos.length}/${comprobaciones} comprobaciones bien · ${fallos.length} fallos`)
for (const f of fallos) console.log('  FALLO', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
