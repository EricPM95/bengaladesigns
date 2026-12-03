// V86i · SONIDOS (nivel, rango, emblema al acercarte en bucle, repaso) + «LA VUELTA AL MUNDO» SIEMPRE QUE EL VIAJE SUMA KM + «TU PRIMER DÍA» EN CADA VIAJE.
//   APP_URL=http://localhost:5173 node scripts/destino/_conCola.mjs node scripts/destino/pruebaV86i.mjs [pura|bucle|vuelta|primerdia]   (un solo Chrome a la vez, cerrado al acabar)
// Necesita el servidor de la app (5173) y la API (8787) YA encendidos. Ninguna parte toca el Supabase de producción (cuentas=off, demo).
import fs from 'node:fs'
import { abrirApp } from './_enLaApp.mjs'

const QUE = process.argv[2] ?? 'todo'
const APP = process.env.APP_URL ?? 'http://localhost:5173'
const fallos = []
let n = 0
const debe = (c, regla, texto) => { n++; console.log(c ? '  ok' : '  MAL', regla, String(texto).slice(0, 230)); if (!c) fallos.push({ regla, texto }) }
const leer = (f) => fs.readFileSync(f, 'utf8')
const R = "(await import('/src/store/useRouteStore.ts')).useRouteStore"
const RUTA = '/?cuentas=off&logrosDemo=1&apertura=0&version=completa&hoy2=on'

async function abrir(extra = {}) {
  const a = await abrirApp(APP, { ruta: RUTA, ancho: 390, alto: 844, antes: `try { sessionStorage.setItem('trazo:demo-pase', 'con'); } catch (e) {}`, ...extra })
  // Una expresión (con `await` dentro) o, si lleva `;` de sentencias, tal cual.
  const ev = async (e) => {
    try {
      return await a.evaluar('(async () => (' + e + '))()')
    } catch (err) {
      if (!/SyntaxError/.test(String(err))) throw err
      return a.evaluar(e)
    }
  }
  await a.hasta(`typeof window.__rutaPrueba === 'function' && typeof window.__demo === 'object'`, { segundos: 240, lanzar: 'no está la ruta de prueba' })
  await ev('window.__hoy1SinAlbum = true')
  return { a, ev }
}

/* ═══ 1. Lo puro: el estudio, la vuelta al mundo y «Tu primer día» ═══ */
async function partePura() {
  console.log('1. Lo puro')
  const { a, ev } = await abrir()
  try {
    // El estudio: las tarjetas nuevas, cada una con su partitura y su visor.
    const est = await ev(`(async () => { const e = await import('/src/lib/sonidos/estudio.ts'); const p = await import('/src/lib/sonidos/partituras.ts'); const d = await import('/src/lib/sonidos/animacionDe.ts');
      const quien = (id) => { const t = e.animacionDe(id); return t ? { grupo: t.grupo, bucle: Boolean(t.bucle), suena: t.suena, hayPartitura: t.partituras.every((x) => Boolean(p.partituraDe(x))), dura: p.partituraDe(t.suena[0])?.dura ?? 0 } : null }
      return { nivel: quien('nivel'), rango: quien('rango'), brilla: quien('oculto_brilla'), cerca: quien('oculto_mas_cerca'), vuelta: quien('vuelta_viaje'), avisoAbajo: quien('aviso_abajo'), avisoArriba: quien('aviso_arriba'), hoja: quien('hoja_visto'),
        mapa: ['nivel','rango','oculto_brilla','oculto_mas_cerca','vuelta_viaje','aviso_abajo','aviso_arriba','hoja_visto'].every((s) => d.animacionDe(s) === s),
        todasConPartitura: e.ANIMACIONES.every((t) => t.partituras.every((x) => Boolean(p.partituraDe(x))) && t.suena.every((x) => Boolean(p.partituraDe(x)))),
        ids: e.ANIMACIONES.map((t) => t.id), sinRepetir: new Set(e.ANIMACIONES.map((t) => t.id)).size === e.ANIMACIONES.length, enLista: ['nivel','rango','oculto_brilla','oculto_mas_cerca','vuelta_viaje','aviso_abajo','aviso_arriba','hoja_visto'].every((s) => p.IDS_DE_PARTITURA.includes(s) && Boolean(p.EN_PALABRAS[s])) } })()`)
    debe(est.nivel && est.nivel.grupo === 'Logros' && est.nivel.hayPartitura && est.nivel.dura > 3, 'tarjeta-nivel', `«Subir de nivel»: tarjeta propia en Logros con su sonido (${JSON.stringify(est.nivel)})`)
    debe(est.rango && est.rango.grupo === 'Logros' && est.rango.hayPartitura && est.rango.dura > 3, 'tarjeta-rango', `«Cambio de rango»: tarjeta propia en Logros con su sonido (${JSON.stringify(est.rango)})`)
    debe(est.brilla && est.brilla.bucle && est.brilla.hayPartitura && est.cerca && est.cerca.bucle && est.cerca.hayPartitura, 'tarjetas-oculto-bucle', 'A1 «Algo brilla cerca…» y A2 «Más cerca…»: tarjetas con sonido EN BUCLE')
    debe(est.cerca && est.brilla && est.cerca.dura < est.brilla.dura, 'oculto-mas-cerca-mas-rapido', `el bucle de «Más cerca…» va más rápido (${est.cerca?.dura} s) que el de «Algo brilla…» (${est.brilla?.dura} s)`)
    debe(est.vuelta && est.vuelta.grupo === 'Logros' && est.vuelta.hayPartitura, 'tarjeta-vuelta-viaje', '«La vuelta al mundo» al cerrar el viaje: tarjeta propia con su sonido')
    debe(est.avisoAbajo && est.avisoArriba && est.hoja, 'tarjetas-del-repaso', 'tarjetas creadas por el repaso: aviso de abajo, aviso de arriba y hoja de abajo')
    debe(est.mapa && est.enLista, 'mapa-de-sonidos', 'cada sonido nuevo está en `animacionDe`, en la lista de partituras y con su descripción')
    debe(est.todasConPartitura && est.sinRepetir, 'estudio-consistente', `las ${est.ids.length} tarjetas del estudio tienen todas su partitura y ninguna se repite`)
    // La app hace sonar nivel y rango con el suyo (no con el de la barra de EXP).
    const exp = leer('src/components/logros/momentos/ExpHost.tsx')
    debe(/sonar\(paso === 'nivel' \? 'nivel' : paso === 'rango' \? 'rango' : 'exp'\)/.test(exp), 'nivel-rango-suenan-lo-suyo', 'ExpHost: la subida de nivel suena «nivel» y el cambio de rango «rango»')
    // El bucle: una vuelta, otra, y se para.
    const b = await ev(`(async () => { const m = await import('/src/lib/sonidos/bucle.ts'); window.__sonidosPedidos = []; const parar = m.empezarBucle('oculto_mas_cerca'); await new Promise((r) => setTimeout(r, 5400)); const durante = window.__sonidosPedidos.filter((x) => x === 'oculto_mas_cerca').length; parar(); parar(); const alParar = window.__sonidosPedidos.length; await new Promise((r) => setTimeout(r, 5000)); return { durante, alParar, despues: window.__sonidosPedidos.length } })()`)
    debe(b.durante >= 3, 'bucle-repite', `el bucle repite cada vuelta (2,4 s): ${b.durante} vueltas en 5,4 s`)
    debe(b.despues === b.alParar, 'bucle-para', `parado el bucle no suena más (${b.alParar} → ${b.despues})`)
    // Respeta el silencio de la app.
    const sil = await ev(`(async () => { const s = await import('/src/lib/sonidos.ts'); const m = await import('/src/lib/sonidos/bucle.ts'); s.ponerSonido(false); window.__sonidosPedidos = []; const parar = m.empezarBucle('oculto_brilla'); await new Promise((r) => setTimeout(r, 300)); const n = window.__sonidosPedidos.length; parar(); s.ponerSonido(true); return n })()`)
    debe(sil === 0, 'bucle-silencio', 'con el sonido de la app apagado el bucle no suena')

    // La vuelta al mundo: 500 km sin meta, meta nueva y 0 km.
    const v = await ev(`(async () => { const m = await import('/src/lib/vueltaDelViaje.ts');
      const c1 = m.cierreDeLaVuelta(0, 500); const c2 = m.cierreDeLaVuelta(1500, 500); const c3 = m.cierreDeLaVuelta(9850, 2450); const c4 = m.cierreDeLaVuelta(58100, 3200); const c5 = m.cierreDeLaVuelta(20000, 0);
      const t = m.TIEMPOS_DE_LA_VUELTA; const fin = t.fin + 3;
      const a1 = m.vistaEnElInstante(c1, 0); const f1 = m.vistaEnElInstante(c1, fin); const a2 = m.vistaEnElInstante(c2, 0); const f2 = m.vistaEnElInstante(c2, fin);
      const m3a = m.vistaEnElInstante(c3, 0.5); const m3b = m.vistaEnElInstante(c3, fin); const f4 = m.vistaEnElInstante(c4, fin);
      const km = m.kmAlCerrar([{ id: 'x', route: { answers: { dateRange: { start: '2026-10-01', end: '2026-10-05' }, originPlace: { name: 'Madrid', coordinates: { lat: 40.4, lng: -3.7 } } }, days: [{ dayNumber: 1, city: 'Roma', stops: [{ coordinates: { lat: 41.9, lng: 12.5 } }] }] } }], 'x', '2026-12-01');
      const cero = m.kmAlCerrar([{ id: 'y', route: { answers: { dateRange: { start: '2026-10-01', end: '2026-10-05' } }, days: [] } }], 'y', '2026-12-01');
      return { c1: { cruza: c1.cruza, ma: c1.metaAntes, md: c1.metaDespues }, a1: { s: a1.sumaN, t: a1.totalN, b: a1.barra }, f1: { s: f1.sumaN, t: f1.totalN, b: f1.barra, d: f1.desde, h: f1.hasta, pct: f1.pct, linea: f1.linea, nueva: f1.nueva },
        a2: { t: a2.totalN, d: a2.desde, h: a2.hasta }, f2: { t: f2.totalN, b: f2.barra, d: f2.desde, h: f2.hasta },
        c3: { cruza: c3.cruza }, m3a: { vieja: m3a.opacidadVieja, nueva: m3a.opacidadNueva }, m3b: { vieja: m3b.vieja, nueva: m3b.nueva, d: m3b.desde, h: m3b.hasta, b: m3b.barra, linea: m3b.linea, pct: m3b.pct, op: m3b.opacidadNueva },
        c4: { cruza: c4.cruza }, f4: { pct: f4.pct, linea: f4.linea }, c5: { cruza: c5.cruza, suma: c5.suma }, km, cero } })()`)
    debe(v.c1.cruza === null && v.c1.ma === null && v.f1.nueva === null, 'vuelta-500-sin-meta', 'un viaje de 500 km (el primero) no llega a ninguna meta: sin medalla nueva')
    debe(v.a1.t === 0 && Math.round(v.f1.t) === 500 && Math.round(v.f1.s) === 500, 'vuelta-500-sube-de-0-a-500', `el total sube de 0 a 500 km (${Math.round(v.a1.t)} → ${Math.round(v.f1.t)}) y suma +500`)
    debe(v.f1.d === 0 && v.f1.h === 1000 && Math.round(v.f1.b) === 50, 'vuelta-500-barra', `la barra va de 0 a 1.000 km y queda al 50 % (${Math.round(v.f1.b)} %)`)
    debe(/Has dado el 1 % de la vuelta/.test(v.f1.pct) && /Siguiente meta: 1\.000 km/.test(v.f1.linea), 'vuelta-500-textos', `«${v.f1.pct}» · «${v.f1.linea}»`)
    debe(Math.round(v.a2.t) === 1500 && Math.round(v.f2.t) === 2000, 'vuelta-segundo-viaje-1500-a-2000', `el segundo viaje sube desde 1.500 hasta 2.000 km (${Math.round(v.a2.t)} → ${Math.round(v.f2.t)})`)
    debe(v.f2.d === 1000 && v.f2.h === 5000 && Math.round(v.f2.b) === 25, 'vuelta-segundo-viaje-barra', `barra de 1.000 a 5.000 km al 25 % (${Math.round(v.f2.b)} %)`)
    debe(v.c3.cruza && v.c3.cruza.km === 10000 && v.c3.cruza.nombre === 'Un cuarto de vuelta al mundo', 'vuelta-meta-nueva', `9.850 + 2.450 llega a «Un cuarto de vuelta al mundo» (${JSON.stringify(v.c3.cruza)})`)
    debe(v.m3a.vieja === 1 && v.m3a.nueva === 0, 'vuelta-meta-antes-del-cruce', 'antes del cruce se ve la medalla vieja')
    debe(v.m3b.nueva && v.m3b.nueva.km === 10000 && v.m3b.op === 1 && v.m3b.d === 10000 && v.m3b.h === 20000, 'vuelta-meta-medalla-nueva-y-barra-reinicia', `al final, la medalla nueva y la barra vuelve a empezar hacia 20.000 km (${v.m3b.d} → ${v.m3b.h})`)
    debe(/Siguiente meta: 20\.000 km · Media vuelta al mundo/.test(v.m3b.linea) && /Has dado el 31 % de la vuelta/.test(v.m3b.pct), 'vuelta-meta-textos-LV1', `LV1: «${v.m3b.linea}» · «${v.m3b.pct}»`)
    debe(v.c4.cruza && v.c4.cruza.nombre === 'Vuelta y media' && /Siguiente meta: 80\.150 km · Dos vueltas al mundo/.test(v.f4.linea) && /1,5 vueltas al mundo/.test(v.f4.pct), 'vuelta-LV2', `LV2: «${v.c4.cruza?.nombre}» · «${v.f4.linea}» · «${v.f4.pct}»`)
    debe(v.c5.cruza === null && v.c5.suma === 0, 'vuelta-0-km-sin-meta', 'un viaje de 0 km no cruza nada')
    debe(v.km && v.km.suma > 1000 && v.km.antes === 0, 'km-al-cerrar-con-km', `un viaje con origen, fechas y destino suma km (${Math.round(v.km?.suma ?? 0)} km)`)
    debe(v.cero === null, 'km-al-cerrar-0-km-directo-al-resumen', 'un viaje sin origen suma 0 km: no hay pantalla (directo al Resumen del viaje)')
    // El sonido de la vuelta y la pieza están conectados; la antigua pantalla de la meta ya no se cuela.
    const ci = leer('src/lib/cierreDelViaje.ts')
    // (V93c §4) La meta cruzada ya NO se quita: primero la pantalla de los km y después la de logro de viajero, con su medalla.
    debe(/prepararLaVuelta\(tripId\)/.test(ci) && /abrirVueltaViaje\(km\)/.test(ci) && !/filter\([^)]*vuelta_al_mundo/.test(ci) && ci.indexOf("pedir('vueltaViaje')") < ci.indexOf("pedir('ronda')"), 'cierre-conectado', 'cierreDelViaje: antes del Resumen se prepara la vuelta y después sale la meta cruzada como logro de viajero')
    const fila = leer('src/components/logros/momentos/fila.ts')
    debe(/'vueltaViaje', 'ronda', 'resumenDia', 'exp', 'primerDia', 'resumenViaje'/.test(fila), 'fila-vuelta-antes-del-resumen', 'en la fila de los momentos la vuelta sale antes de la meta, de la EXP y del Resumen del viaje')

    // «Tu primer día»: la decisión.
    const p = await ev(`(async () => { const m = await import('/src/lib/primerDia.ts'); const base = { visto: false, antiguoMarcado: false, migrado: false, hoy: '2026-12-02', inicio: '2026-12-01', fin: '2026-12-05' };
      return { ensenar: m.decidirPrimerDia(base), visto: m.decidirPrimerDia({ ...base, visto: true }), antes: m.decidirPrimerDia({ ...base, hoy: '2026-11-30' }), despues: m.decidirPrimerDia({ ...base, hoy: '2026-12-09' }), migrar: m.decidirPrimerDia({ ...base, antiguoMarcado: true }), yaMigrado: m.decidirPrimerDia({ ...base, antiguoMarcado: true, migrado: true }) } })()`)
    debe(p.ensenar === 'enseñar' && p.visto === 'ya_visto' && p.antes === 'no_es_hoy' && p.despues === 'no_es_hoy', 'primerdia-decision', `sale en un día del viaje sin verse; no si ya se vio ni fuera de fechas (${JSON.stringify(p)})`)
    debe(p.migrar === 'migrar' && p.yaMigrado === 'enseñar', 'primerdia-migracion', 'lo que ya se vio con la regla de antes no se repite en el viaje abierto, pero el siguiente viaje sí sale')
    const pd = leer('src/components/logros/momentos/PrimerDia.tsx')
    debe(/He terminado/.test(pd) && !/<em[^>]*>Visto<\/em>/.test(pd) && /Tu primer día en \$\{ciudad\}/.test(pd), 'primerdia-textos', '«Toca He terminado…» (no «Toca Visto») y «Tu primer día en {destino}»')
    const mh = leer('src/components/logros/momentos/MomentosHost.tsx')
    debe(/useRouteStore\(\(s\) => s\.route\?\.id/.test(mh) && /primerDiaVisto/.test(mh) && !/trazo:logros:primerdia/.test(mh), 'primerdia-por-viaje-en-el-anfitrion', 'el anfitrión lo comprueba al abrir CADA viaje y ya no mira la marca por cuenta')
  } finally {
    a.cerrar()
  }
}

/* ═══ 2. El bucle del emblema oculto en HOY de verdad, y sus cuatro paradas ═══ */
async function parteBucle() {
  console.log('2. El bucle de «Algo brilla cerca de aquí…» en HOY (se para en los cuatro casos)')
  const { a, ev } = await abrir()
  const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const cuenta = () => ev(`(window.__sonidosPedidos ?? []).filter((x) => x === 'oculto_brilla' || x === 'oculto_mas_cerca').length`)
  try {
    await ev("(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('trazo:hoy') || k.startsWith('trazo:logros')) localStorage.removeItem(k); return true })()")
    await ev('Promise.resolve(window.__rutaPrueba()).then(() => true)')
    await a.esp(2500)
    await ev(`(async () => { const R = await import('/src/store/useRouteStore.ts'); R.useRouteStore.setState({ dev_simulated_today_iso: '2026-10-17' }); R.useRouteStore.getState().setMode('today'); return true })()`)
    await a.hasta("Boolean(document.querySelector('[data-camara-viaje=boton]'))", { segundos: 60, lanzar: 'no sale HOY' })
    await ev('window.__hoy1HoraLocal = 15')
    for (let i = 0; i < 8; i++) {
      const c = await ev("(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(Siguiente|Entendido|Vale|Saltar todo|Seguir|Continuar|Empezar mi día)$/.test((x.textContent || '').trim()) && !x.closest('[data-camara-viaje],[data-juego],[data-cerca-hoja]')); if (!b) return false; b.click(); return true })()")
      if (!c) break
      await a.esp(700)
    }
    const sitio = (id, nombre) => ({ sitio: id, nombre, en_sitio: 'en ' + nombre, a_sitio: 'a ' + nombre, metros: 300, radio_m: 100, al_borde_m: 300, dentro: false, en_ruta_hoy: true, hay_emblema: true, emblema_nombre: 'X', hay_pedazo: false, coleccion_nombre: null })
    const jugada = (id, nombre, nivel, borde) => ({ ok: true, cerca: [{ ...sitio(id, nombre), al_borde_m: borde, dentro: nivel === 'llegada' }], juego: nivel, juego_sitio: id, fuera_de_ruta: null, junto_a: null, reto: null })
    const vacia = { ok: true, cerca: [], juego: null, juego_sitio: null, fuera_de_ruta: null, junto_a: null, reto: null }
    const poner = async (obj) => {
      await ev(`window.__hoy1Cerca = ${JSON.stringify(obj)}; window.dispatchEvent(new Event('trazo:hoy1-repreguntar')); true`)
      await a.esp(1300)
    }
    const siEstaParado = async (regla, texto) => {
      await a.esp(500)
      const n1 = await cuenta()
      await a.esp(4600)
      const n2 = await cuenta()
      debe(n2 === n1, regla, `${texto} (vueltas ${n1} → ${n2} en 4,6 s)`)
    }
    // Caso 0: «Algo brilla…» sale y el bucle suena y repite.
    await ev('window.__sonidosPedidos = []')
    await poner(jugada('coliseo', 'Coliseo', 'brilla', 300))
    debe(await hay('[data-juego=brilla]'), 'bucle-sale-el-bloque', 'sale «Algo brilla cerca de aquí…»')
    const c0 = await cuenta()
    debe(c0 >= 1 && (await ev("(window.__sonidosPedidos ?? []).includes('oculto_brilla')")), 'bucle-suena-al-salir', `al salir el bloque suena su bucle (${c0} vuelta)`)
    await a.esp(4400)
    debe((await cuenta()) > c0, 'bucle-repite-en-hoy', 'mientras el bloque sigue en pantalla, el bucle repite')
    // Caso 1: la X.
    await ev("document.querySelector('[data-juego-boton=ahora-no]').click(); true")
    await a.esp(300)
    debe(!(await hay('[data-juego=brilla]')), 'parada-1-x-quita-el-bloque', 'caso 1 · la X quita el bloque')
    await siEstaParado('parada-1-x-silencio', 'caso 1 · con la X el bucle se para')
    // Caso 2: se quita el bloque (el servidor ya no dice que haya juego).
    await ev('window.__sonidosPedidos = []')
    await poner(jugada('foro', 'Foro Romano', 'brilla', 300))
    debe(await hay('[data-juego=brilla]'), 'parada-2-sale', 'sale el bloque (Foro Romano)')
    await poner(vacia)
    debe(!(await hay('[data-juego=brilla]')), 'parada-2-quita-el-bloque', 'caso 2 · al quitar el bloque, desaparece')
    await siEstaParado('parada-2-silencio', 'caso 2 · al quitar el bloque el bucle se para')
    // Caso 3: sale la hoja grande «¡Aquí se esconde un Emblema Oculto!».
    await ev('window.__sonidosPedidos = []')
    await poner(jugada('panteon', 'Panteón', 'mas_cerca', 100))
    debe(await hay('[data-juego=mas_cerca]') && (await ev("(window.__sonidosPedidos ?? []).includes('oculto_mas_cerca')")), 'parada-3-sale-mas-cerca', 'sale «Más cerca…» y suena su bucle (el más rápido)')
    await poner(jugada('panteon', 'Panteón', 'llegada', 0))
    await a.hasta("Boolean(document.querySelector('[data-juego=llegada]'))", { segundos: 10, lanzar: 'no sale la hoja grande' })
    debe(!(await hay('[data-juego=mas_cerca]')) && !(await hay('[data-juego=brilla]')), 'parada-3-quita-el-bloque', 'caso 3 · al salir la hoja grande el bloque desaparece')
    await ev("document.querySelector('[data-juego=llegada] [data-juego-boton=cerrar]').click(); true")
    await a.esp(400)
    const antes3 = await ev("(window.__sonidosPedidos ?? []).filter((x) => x === 'oculto_mas_cerca').length")
    await siEstaParado('parada-3-silencio', 'caso 3 · al salir la hoja grande el bucle se para')
    // Caso 4: se gana el emblema.
    await ev('window.__sonidosPedidos = []')
    await poner(jugada('trevi', 'Fontana di Trevi', 'brilla', 300))
    debe(await hay('[data-juego=brilla]'), 'parada-4-sale', 'sale el bloque (Fontana di Trevi)')
    await ev(`(async () => { const L = await import('/src/store/useLogrosStore.ts'); L.useLogrosStore.setState({ momentos: [{ tipo: 'emblema', cat: 'emblema', clave: 'demo|emblema|trevi', id: 'fontana_de_trevi', destino: 'roma', nombre: 'La Fontana de Trevi', linea: '', primera_vez: true, en: new Date().toISOString() }] }); return true })()`)
    await a.esp(300)
    debe(!(await hay('[data-juego=brilla]')), 'parada-4-quita-el-bloque', 'caso 4 · al ganar el emblema el bloque desaparece')
    await siEstaParado('parada-4-silencio', 'caso 4 · al ganar el emblema el bucle se para')
    void antes3
    // Nada se queda sonando: ningún bucle activo al acabar.
    const hayBloque = await hay('[data-juego=brilla],[data-juego=mas_cerca]')
    debe(!hayBloque, 'sin-bloque-al-final', 'al final no queda ningún bloque en pantalla')
  } finally {
    a.cerrar()
  }
}

/* ═══ 3. La vuelta al mundo en pantalla (500 km, meta nueva, 0 km) y el flujo de cerrar el viaje ═══ */
async function parteVuelta() {
  console.log('3. La vuelta al mundo al cerrar el viaje (en pantalla)')
  const { a, ev } = await abrir({ ruta: RUTA + '&visor=1' })
  const texto = (sel) => ev(`(document.querySelector(${JSON.stringify(sel)})?.innerText ?? '')`)
  const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const abrirCon = async (antes, suma) => {
    await ev(`(async () => { const u = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; u.getState().cerrarVueltaViaje(); u.getState().soltar('vueltaViaje'); await new Promise((r) => setTimeout(r, 200)); u.getState().abrirVueltaViaje({ antes: ${antes}, suma: ${suma} }); return true })()`)
    await a.hasta("Boolean(document.querySelector('[data-vuelta-del-viaje]'))", { segundos: 20, lanzar: 'no sale la vuelta al mundo' })
  }
  try {
    await ev('Promise.resolve(window.__rutaPrueba()).then(() => true)')
    await a.esp(2000)
    // A. 500 km, sin meta.
    await abrirCon(0, 500)
    await a.esp(8200)
    let t = await texto('[data-vuelta-del-viaje]')
    debe(/LA VUELTA AL MUNDO/.test(t) && /\+500 km/.test(t) && /ESTE VIAJE/.test(t), 'pantalla-500-suma', '500 km: «LA VUELTA AL MUNDO», «+500 km», «ESTE VIAJE»')
    debe(/500 km en total/.test(t) && /Siguiente meta: 1\.000 km/.test(t), 'pantalla-500-total', '500 km: «500 km en total» y «Siguiente meta: 1.000 km»')
    debe(!(await hay('[data-medalla-nueva]')), 'pantalla-500-sin-medalla-nueva', '500 km: sin medalla nueva (no llega a ninguna meta)')
    debe(Number(await ev("document.querySelector('[data-vuelta-barra]').getAttribute('data-vuelta-barra')")) === 50, 'pantalla-500-barra', '500 km: la barra llega al 50 %')
    debe(await hay('[data-vuelta-seguir]'), 'pantalla-500-seguir', 'sale [Seguir]')
    await ev("document.querySelector('[data-vuelta-seguir]').click(); true")
    await a.esp(500)
    debe(!(await hay('[data-vuelta-del-viaje]')), 'pantalla-seguir-cierra', '[Seguir] cierra la pantalla')
    // B. Meta nueva (LV1).
    await abrirCon(9850, 2450)
    await a.esp(8200)
    t = await texto('[data-vuelta-del-viaje]')
    debe(await hay('[data-medalla-nueva]'), 'pantalla-meta-medalla-nueva', 'meta nueva: sale su medalla nueva')
    debe(/Un cuarto de vuelta al mundo/.test(t) && /\+2\.450 km/.test(t) && /12\.300 km en total/.test(t) && /Has dado el 31 % de la vuelta/.test(t), 'pantalla-meta-LV1', 'meta nueva: «Un cuarto de vuelta al mundo», «+2.450 km», «12.300 km en total», «31 %»')
    debe(/Siguiente meta: 20\.000 km · Media vuelta al mundo/.test(t), 'pantalla-meta-siguiente', 'meta nueva: «Siguiente meta: 20.000 km · Media vuelta al mundo»')
    await ev("document.querySelector('[data-saltar-vuelta]').click(); true")
    await a.esp(400)
    debe(!(await hay('[data-vuelta-del-viaje]')), 'pantalla-saltar-cierra', '«Saltar» también la cierra')
    // C. El flujo: un viaje que suma km abre la pantalla UNA vez, y uno de 0 km va directo.
    const flujo = await ev(`(async () => { const R = ${R}; const U = (await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI; const c = await import('/src/lib/cierreDelViaje.ts');
      U.getState().cerrarVueltaViaje(); U.getState().soltar('vueltaViaje');
      const r = R.getState().route; const id = r.id;
      R.setState({ route: { ...r, answers: { ...r.answers, dateRange: { start: '2026-10-10', end: '2026-10-14' }, originPlace: { name: 'Madrid', fullName: 'Madrid, España', coordinates: { lat: 40.42, lng: -3.7 } } } } });
      const hay1 = c.prepararLaVuelta(id); const abierta1 = U.getState().vueltaViaje; U.getState().cerrarVueltaViaje(); U.getState().soltar('vueltaViaje');
      const hay2 = c.prepararLaVuelta(id); const abierta2 = U.getState().vueltaViaje;
      R.setState({ route: { ...R.getState().route, id: id + '-sin-origen', answers: { ...R.getState().route.answers, originPlace: null } } });
      const hay3 = c.prepararLaVuelta(id + '-sin-origen'); const abierta3 = U.getState().vueltaViaje;
      return { hay1, km1: abierta1 ? Math.round(abierta1.suma) : null, antes1: abierta1?.antes ?? null, hay2, abierta2: Boolean(abierta2), hay3, abierta3: Boolean(abierta3) } })()`)
    debe(flujo.hay1 && flujo.km1 > 1000 && flujo.antes1 === 0, 'flujo-suma-abre', `un viaje que suma km abre la pantalla con sus km (${flujo.km1} km, antes ${flujo.antes1})`)
    debe(flujo.hay2 && !flujo.abierta2, 'flujo-una-vez', 'no vuelve a salir para el mismo viaje (una vez por viaje)')
    debe(!flujo.hay3 && !flujo.abierta3, 'flujo-0-km-directo', 'un viaje que suma 0 km no abre la pantalla: va directo al Resumen del viaje')
  } finally {
    a.cerrar()
  }
}

/* ═══ 4. «Tu primer día» en dos viajes seguidos ═══ */
async function partePrimerDia() {
  console.log('4. «Tu primer día» en cada viaje')
  const { a, ev } = await abrir()
  const hay = (sel) => ev(`Boolean(document.querySelector(${JSON.stringify(sel)}))`)
  const dialogo = () => ev(`(document.querySelector('[aria-label="Hoy empiezas a ganar logros"]')?.innerText ?? '')`)
  const U = "(await import('/src/components/logros/momentos/useMomentosUI.ts')).useMomentosUI"
  try {
    await ev("(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('trazo:logros') || k.startsWith('trazo:hoy')) localStorage.removeItem(k); return true })()")
    // Viaje 1 (Roma): el día de hoy es el primero.
    await ev('Promise.resolve(window.__rutaPrueba()).then(() => true)')
    await a.esp(2000)
    const idUno = await ev(`${R}.getState().route.id`)
    const ini = await ev(`${R}.getState().route.answers.dateRange.start`)
    await ev(`${R}.setState({ dev_simulated_today_iso: '${ini}' })`)
    await ev(`(async () => { const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); await m.comprobarPrimerDia('prueba-v86i-1', { viaje: { inicio: '${ini}', fin: '${ini}', hoy: '${ini}' } }); return true })()`)
    await a.hasta("Boolean(document.querySelector('[aria-label=\"Hoy empiezas a ganar logros\"]'))", { segundos: 20, lanzar: 'no sale «Tu primer día» en el viaje 1' })
    let t = await dialogo()
    debe(/Tu primer día en Roma/i.test(t), 'primerdia-1-sale-con-destino', `viaje 1: sale «${(t.match(/Tu primer día en [^\n]*/) ?? [''])[0]}»`)
    debe(/He terminado/.test(t) && !/Toca\s+Visto/.test(t), 'primerdia-1-he-terminado', 'viaje 1: «Toca He terminado en cada sitio…» (ya no «Toca Visto»)')
    await ev("[...document.querySelectorAll('button')].find((b) => /Empezar mi día/.test(b.textContent)).click(); true")
    await a.esp(500)
    debe(!(await hay('[aria-label="Hoy empiezas a ganar logros"]')), 'primerdia-1-cierra', 'viaje 1: [Empezar mi día] la cierra')
    debe((await ev(`${R}.getState().route.primerDiaVisto`)) === true, 'primerdia-1-dentro-del-viaje', 'viaje 1: se apunta DENTRO del viaje (route.primerDiaVisto)')
    await ev(`(async () => { const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); await m.comprobarPrimerDia('prueba-v86i-1', { viaje: { inicio: '${ini}', fin: '${ini}', hoy: '${ini}' } }); return true })()`)
    await a.esp(800)
    debe(!(await hay('[aria-label="Hoy empiezas a ganar logros"]')) && !(await ev(`${U}.getState().primerDia`)), 'primerdia-1-una-vez', 'viaje 1: no vuelve a salir')
    // Viaje 2 (Lanzarote): otro viaje, sale otra vez.
    await ev(`window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler', hoy: '2026-12-10', fechas: { inicio: '2026-12-10', fin: '2026-12-14', dias: 5 } }).then(() => true)`)
    for (let i = 0; i < 200 && (await ev(`${R}.getState().route?.id`).catch(() => null)) === idUno; i++) await a.esp(1000)
    await a.esp(1500)
    const dos = await ev(`(async () => { const r = ${R}.getState().route; return { id: r.id, destino: r.destination, visto: r.primerDiaVisto ?? null, ini: r.answers.dateRange.start } })()`)
    debe(dos.id !== idUno && !dos.visto, 'primerdia-2-viaje-nuevo-sin-marca', `viaje 2 (${dos.destino}): otro viaje, sin marca de «primer día visto»`)
    await ev(`${R}.setState({ dev_simulated_today_iso: '${dos.ini}' })`)
    await ev(`(async () => { const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); await m.comprobarPrimerDia('prueba-v86i-2', { viaje: { inicio: '${dos.ini}', fin: '${dos.ini}', hoy: '${dos.ini}' } }); return true })()`)
    await a.hasta("Boolean(document.querySelector('[aria-label=\"Hoy empiezas a ganar logros\"]'))", { segundos: 20, lanzar: 'no sale «Tu primer día» en el viaje 2' })
    t = await dialogo()
    debe(/Tu primer día en Lanzarote/i.test(t), 'primerdia-2-sale-lanzarote', `viaje 2: sale «${(t.match(/Tu primer día en [^\n]*/) ?? [''])[0]}»`)
    await ev("[...document.querySelectorAll('button')].find((b) => /Empezar mi día/.test(b.textContent)).click(); true")
    await a.esp(500)
    debe((await ev(`${R}.getState().route.primerDiaVisto`)) === true, 'primerdia-2-dentro-del-viaje', 'viaje 2: también se apunta dentro de su viaje')
    await ev(`(async () => { const m = await import('/src/components/logros/momentos/PrimerDia.tsx'); await m.comprobarPrimerDia('prueba-v86i-2', { viaje: { inicio: '${dos.ini}', fin: '${dos.ini}', hoy: '${dos.ini}' } }); return true })()`)
    await a.esp(800)
    debe(!(await hay('[aria-label="Hoy empiezas a ganar logros"]')), 'primerdia-2-una-vez', 'viaje 2: tampoco vuelve a salir')
  } finally {
    a.cerrar()
  }
}

if (QUE === 'todo' || QUE === 'pura') await partePura()
if (QUE === 'todo' || QUE === 'bucle') await parteBucle()
if (QUE === 'todo' || QUE === 'vuelta') await parteVuelta()
if (QUE === 'todo' || QUE === 'primerdia') await partePrimerDia()
console.log(`\n${n} comprobaciones · ${fallos.length} fallos`)
for (const f of fallos) console.log(`✗ [${f.regla}] ${f.texto}`)
process.exit(fallos.length ? 1 : 0)
