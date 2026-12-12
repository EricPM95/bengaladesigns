// V102b · EL PERFIL DE ALGUIEN NUEVO, EL PASAPORTE QUE NO ABRÍA, «CREAR UN VIAJE» DIRECTO, LAS CARGAS A PANTALLA COMPLETA Y «UNIRME CON UN CÓDIGO».
//   APP_URL=http://localhost:5173 node scripts/destino/pruebaV102b.mjs [servidor|codigo|app]
// Nunca toca Supabase: el servidor corre sobre PGlite (todas las migraciones) y la app, con la demo de logros contestando LO MISMO que ha contestado ese servidor a una cuenta vacía.
// Con CAPTURAS=1 deja las capturas (390 y 360 px) en docs/dias/V102b_capturas/. Un solo Chrome, cerrado al acabar. La parte del teclado en Safari: `_v102b_webkit.mjs`.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { crearBaseDePrueba } from './_baseDeDatosPrueba.mjs'
import { crearRepoPG } from './_repoLogrosPG.mjs'
import { cargarDatos, cargarCatalogo } from '../../server/logros/datos.js'
import { crearServicioLogros } from '../../server/logros/servicio.js'
import { registrarRutasLogros } from '../../server/logros/rutas.js'
import { preparar, ponerViajes, abrirPerfil } from './_v83_preparar.mjs'

const QUE = process.argv[2] ?? 'todo'
const va = (p) => QUE === 'todo' || QUE === p
const CAPTURAS = process.env.CAPTURAS === '1'
const DIR = 'docs/dias/V102b_capturas'
let comprobaciones = 0
const fallos = []
const debe = (cond, regla, texto = '') => {
  comprobaciones++
  console.log(cond ? '  ok' : '  MAL', regla, String(texto).slice(0, 300))
  if (!cond) fallos.push({ regla, texto })
}
const leer = (f) => fs.readFileSync(f, 'utf8')
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

/* ═══ El servidor de verdad sobre PGlite: lo que contesta a una cuenta vacía (se usa también en la app) ═══ */
const datos = cargarDatos()
const catalogos = Object.fromEntries(Object.keys(datos.destinos).map((c) => [c, cargarCatalogo(c)]))
const RUTAS = ['/api/logros/pasaporte', '/api/logros/pasaporte2', '/api/logros/previos', '/api/logros/perfil', '/api/logros/ganados', '/api/logros/vitrina', '/api/logros/exp', '/api/logros/viajero', '/api/logros/destinos-nuevos', '/api/logros/mi-coleccion', '/api/logros/destino']
const bd = await crearBaseDePrueba({ migraciones: /\.sql$/, alFallar: () => {} })
const S = (sql, p = []) => bd.servidor(() => bd.q(sql, p))

function montar(usuario, repo) {
  const m = {}
  const app = { get: (r, h) => (m['GET ' + r] = h), post: () => {}, put: () => {}, delete: () => {} }
  const servicio = crearServicioLogros({ repo, datos, catalogos, esAdminDeCuenta: async () => false })
  const admin = { auth: { getUser: async () => ({ data: { user: usuario } }) } }
  registrarRutasLogros(app, { admin, servicio, repo, env: { LOGROS_ACTIVOS: 'true', CUENTAS_ACTIVAS: 'true' } })
  return async (ruta) => {
    const h = m['GET ' + ruta]
    if (!h) return { estado: 0, cuerpo: null }
    let estado = 200
    let cuerpo = null
    const res = { status: (e) => ((estado = e), res), json: (c) => ((cuerpo = c), res) }
    await h({ query: ruta === '/api/logros/destino' ? { destino: 'roma' } : {}, body: {}, get: () => 'Bearer x', headers: { authorization: 'Bearer x' } }, res)
    return { estado, cuerpo: cuerpo ? JSON.parse(JSON.stringify(cuerpo)) : null }
  }
}
async function respuestas(usuario, repo = crearRepoPG(S)) {
  const pedir = montar(usuario, repo)
  const salida = {}
  for (const r of RUTAS) salida[r] = await pedir(r)
  return salida
}
const nuevoUsuario = async (correo) => {
  const id = await bd.nuevoUsuario(correo, false, null)
  return { id, email: correo, is_anonymous: false }
}

const nueva = await nuevoUsuario('nueva@ejemplo.test')
const R = await respuestas(nueva)
const cuerpos = Object.fromEntries(RUTAS.map((r) => [r, R[r].cuerpo]))

/* ═══ 1. Servidor ═══ */
if (va('servidor')) {
  console.log('1. El servidor con una cuenta vacía (PGlite)')
  const bien = (x) => RUTAS.filter((r) => !(x[r].estado === 200 && x[r].cuerpo?.ok !== false))
  debe(bien(R).length === 0, 'cuenta-recien-creada', bien(R).map((r) => `${r}: ${R[r].estado} ${JSON.stringify(R[r].cuerpo)}`).join(' | ') || `${RUTAS.length} rutas en 200`)
  debe(Array.isArray(R['/api/logros/pasaporte2'].cuerpo.paginas), 'pasaporte-vacio', `páginas: ${R['/api/logros/pasaporte2'].cuerpo.paginas.length}`)
  debe(R['/api/logros/ganados'].cuerpo.total === 0, 'todo-a-cero', 'total 0')

  const vaciada = await nuevoUsuario('vaciada@ejemplo.test')
  await S('insert into public.trips (traveler_id, route) values ($1,$2::jsonb)', [vaciada.id, JSON.stringify({ destination: 'Roma', answers: { dateRange: { start: '2026-10-10', end: '2026-10-13' } }, days: [] })])
  await crearRepoPG(S).guardarPerfil(vaciada.id, { previos: { paises: ['Francia'], dias: 3 }, exp_max: 50 })
  await S('select public.empezar_de_cero($1)', [vaciada.id])
  const V = await respuestas(vaciada)
  debe(bien(V).length === 0, 'tras-empezar-de-cero', bien(V).map((r) => `${r}: ${V[r].estado}`).join(' | ') || `${RUTAS.length} rutas en 200`)

  // /pasaporte2 y /previos leen la cuenta UNA vez (antes dos: el doble de consultas y de sitios donde fallar). /perfil, dos (la de la EXP va aparte, como antes; eran tres).
  for (const ruta of ['/api/logros/pasaporte2', '/api/logros/perfil', '/api/logros/previos']) {
    const repo = crearRepoPG(S)
    const cuenta = { n: 0 }
    const original = repo.viajesDe
    repo.viajesDe = (...a) => (cuenta.n++, original(...a))
    await montar(nueva, repo)(ruta)
    debe(cuenta.n === (ruta === '/api/logros/perfil' ? 2 : 1), 'una-sola-carga', `${ruta}: los viajes se leen ${cuenta.n} vez`)
  }
  // El pasaporte «a ratos»: una consulta que tropieza da 500 y la siguiente, 200 (por eso la app reintenta).
  const repo = crearRepoPG(S)
  const original = repo.viajesDe
  let una = true
  repo.viajesDe = (...a) => {
    if (!una) return original(...a)
    una = false
    return Promise.reject(new Error('fetch failed'))
  }
  const pedir = montar(nueva, repo)
  const callado = console.error
  console.error = () => {}
  const x = await pedir('/api/logros/pasaporte2')
  const y = await pedir('/api/logros/pasaporte2')
  console.error = callado
  debe(x.estado === 500 && y.estado === 200 && y.cuerpo.ok, 'tropiezo-y-siguiente', `${x.estado} y después ${y.estado}`)
}

/* ═══ 2. Código ═══ */
if (va('codigo')) {
  console.log('2. El código')
  const salida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'v102b-')), 'r.mjs')
  await build({ entryPoints: ['src/lib/conReintentos.ts'], bundle: true, format: 'esm', platform: 'node', outfile: salida, logLevel: 'error' })
  const { conReintentos, ESPERAS_DE_REINTENTO } = await import(pathToFileURL(salida).href)
  let n = 0
  await conReintentos(async () => (n++, null), () => true, [1, 1, 1])
  debe(n === 4 && ESPERAS_DE_REINTENTO.length === 3, 'reintentos-con-tope', `1 intento + 3 y se para (${n})`)
  n = 0
  await conReintentos(async () => (n++, null), () => false, [1, 1, 1])
  debe(n === 1, 'reintentos-al-cerrar', 'con la pantalla cerrada no insiste')
  n = 0
  const r = await conReintentos(async () => (++n < 3 ? null : 'si'), () => true, [1, 1, 1])
  debe(r === 'si' && n === 3, 'reintentos-hasta-que-llega', `al tercer intento`)

  debe(!fs.existsSync('src/components/layout/NewTripSheet.tsx'), 'sin-hoja-de-empezar', '«¿Empezar un viaje nuevo?» ya no existe')
  for (const f of ['src/components/layout/PerfilSheet.tsx', 'src/components/route/hoy/HoyDespues.tsx', 'src/components/route/hoy/v2/HoyDespuesV2.tsx', 'src/components/logros/pantallas/perfil/CuerpoConLogros.tsx']) {
    debe(/empezarViajeNuevo\(\)/.test(leer(f)) && !/NewTripSheet/.test(leer(f)), 'directo-a-origen-destino', f.split('/').pop())
  }
  const unirse = sinComentarios(leer('src/components/cuenta/HojaUnirse.tsx'))
  debe(!/visualViewport/.test(unirse) && !/entrada\.current\?\.focus\(\)\s*\n\s*\}, \[\]\)/.test(unirse), 'unirse-sin-doble-subida', 'la hoja no se sube sola ni pone el foco al abrir')
  const pas = sinComentarios(leer('src/components/logros/pantallas/PasaporteScreen.tsx'))
  debe(!/Vuelve a probar\./.test(pas) && /EsperaCompleta/.test(pas), 'pasaporte-sin-mensaje', 'ya no hay «Vuelve a probar» sin botón')
  const trozos = []
  for (const f of ['MiColeccion', 'TodosMisLogros', 'PaginaDeDestino', 'SitiosUnicos', 'TarjetaParaPresumir', 'FichaDeLogro', 'PasaporteScreen', 'MapaPlano', 'PantallasHost']) {
    const t = sinComentarios(leer(`src/components/logros/pantallas/${f}.tsx`))
    if (!/EsperaCompleta/.test(t) || /<EsperandoCarga|<Esperando /.test(t)) trozos.push(f)
  }
  debe(trozos.length === 0, 'todas-con-la-carga-completa', trozos.join(', ') || '9 pantallas')
}

/* ═══ 3. En la app ═══ */
if (va('app')) {
  console.log('3. En la app (un Chrome; lo que contesta el servidor es lo de la cuenta vacía de arriba)')
  const P = await preparar()
  const { app, ev, esperar } = P
  const J = async (js) => {
    const r = await ev(js)
    return typeof r === 'string' && /^[[{]/.test(r) ? JSON.parse(r) : r
  }
  const foto = async (nombre) => {
    if (!CAPTURAS) return
    await app.captura(`${DIR}/${nombre}.jpg`)
  }
  const abrirPantalla = (p) => ev(`__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().abrir(${JSON.stringify(p)}); return true })`)
  const cerrarPantallas = () => ev("__imp('/src/components/logros/pantallas/useLogrosPantallas.ts').then((m) => { m.useLogrosPantallas.getState().cerrarTodo(); return true })")
  const cerrarPerfil = () => ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
  const olvidar = () => ev("Promise.all([__imp('/src/lib/logrosEnCache.ts'), __imp('/src/components/logros/pantallas/todos/api.ts')]).then(([c, g]) => { c.olvidarCacheDeLogros(); g.useGanados.setState({ datos: null, estado: 'sin_pedir' }); for (const k of Object.keys(localStorage)) if (/perfil/i.test(k) && k.startsWith('trazo:')) localStorage.removeItem(k); return true })")
  const servir = (d) => ev(`(() => { window.__datos = ${JSON.stringify(d)}; window.__lento = 0; window.__fallos = {}; window.__llamadasDemo = []; window.__servidorDemo = (r) => { const p = r.split('?')[0]; if (!(p in window.__datos)) return undefined; if (window.__fallos[p] > 0) { window.__fallos[p]--; return null } const v = window.__datos[p]; return window.__lento ? new Promise((ok) => setTimeout(() => ok(v), window.__lento)) : v }; return true })()`)

  const errores = []
  app.escuchar((m) => {
    if (m.method === 'Runtime.exceptionThrown') errores.push(String(m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text).slice(0, 200))
  })
  /** Los avisos de fechas del viaje de pruebas, fuera (taparían las capturas). */
  const cerrarAvisos = async () => {
    for (let i = 0; i < 6; i++) {
      const hecho = await ev("(() => { const b = Array.from(document.querySelectorAll('button')).find((x) => /^(Siguiente|Entendido|Vale)$/.test((x.textContent || '').trim())); if (!b) return false; b.click(); return true })()")
      if (!hecho) break
      await app.esp(700)
    }
  }
  try {
    await servir(cuerpos)
    await cerrarPerfil() // (el Perfil cerrado: si no, al «olvidar» lo guardado se queda esperando unos datos que nadie vuelve a pedir; solo pasa en la prueba)

    // 3a. Ninguna pantalla enseña trozos mientras carga (sin nada guardado y con el servidor tardando).
    const PANTALLAS = [
      [{ t: 'todos', pestana: 'todos' }, 'TodosMisLogros'],
      [{ t: 'mi_coleccion' }, 'Mi colección'],
      [{ t: 'destino', destino: 'roma' }, 'Página de un destino'],
      [{ t: 'sitios_unicos' }, 'SitiosUnicos'],
      [{ t: 'presumir' }, 'Tarjeta para presumir'],
      [{ t: 'ficha', clave: 'pendiente:destinos' }, 'FichaDeLogro'],
      [{ t: 'pasaporte' }, 'PasaporteScreen'],
      [{ t: 'mapa_plano' }, 'MapaPlano'],
    ]
    for (const [p, nombre] of PANTALLAS) {
      await cerrarPantallas()
      await olvidar()
      await ev('window.__lento = 3500; true')
      await abrirPantalla(p)
      await app.esp(1500)
      const v = await J(`JSON.stringify((() => {
        const e = document.querySelector('[data-espera-completa]')
        const logo = Boolean(e?.querySelector('[data-pantalla-de-carga]'))
        // Lo que se ve de verdad: en 9 puntos de la pantalla, lo de arriba es la carga.
        const puntos = [0.08, 0.5, 0.92].flatMap((y) => [0.1, 0.5, 0.85].map((x) => document.elementFromPoint(innerWidth * x, innerHeight * y)))
        const tapado = puntos.every((n) => n && n.closest('[data-espera-completa]'))
        return { hay: Boolean(e), logo, tapado, texto: (e?.innerText ?? '').replace(/\\s+/g, ' ').trim() }
      })())`)
      debe(v.hay && v.logo && v.tapado && /^(JUTR.?P)? ?CARGANDO…?$|^JUTR.*CARGANDO.*$/i.test(v.texto), 'solo-la-carga', `${nombre}: ${JSON.stringify(v)}`)
      if (nombre === 'Mi colección') await foto('390_mi_coleccion_cargando')
      const salio = await esperar("!document.querySelector('[data-espera-completa]')", 60, 300)
      debe(salio, 'sale-entera', `${nombre} acaba de cargar ` + (salio ? '' : await ev("JSON.stringify({ e: Array.from(document.querySelectorAll('[data-espera-completa]')).map((x) => x.dataset.esperaCompleta), p: Array.from(document.querySelectorAll('[data-pantalla-logros]')).map((x) => x.dataset.pantallaLogros), l: window.__llamadasDemo.slice(-6).map((x) => x.ruta) })")))
    }
    await cerrarPantallas()
    await ev('window.__lento = 0; true')

    // 3b. El pasaporte de una cuenta vacía: a la primera, y aunque el servidor falle dos veces.
    await olvidar()
    await ev("window.__fallos = { '/api/logros/pasaporte2': 2 }; window.__llamadasDemo = []; true")
    await abrirPantalla({ t: 'pasaporte' })
    const abrio = await esperar("Boolean(document.querySelector('[data-mundo] [data-titulo-pasaporte]'))", 60, 300)
    const pedidas = await ev("window.__llamadasDemo.filter((x) => x.ruta.includes('pasaporte2')).length")
    debe(abrio && pedidas === 3, 'pasaporte-reintenta-solo', `falla 2 veces y abre (peticiones: ${pedidas})`)
    await app.esp(3500)
    debe(!(await ev("document.body.innerText.includes('No se ha podido')")), 'pasaporte-sin-mensaje-de-fallo')
    await foto('390_pasaporte_cuenta_vacia')
    await cerrarPantallas()
    await olvidar()
    await ev("window.__fallos = { '/api/logros/pasaporte2': 5 }; window.__llamadasDemo = []; true")
    await abrirPantalla({ t: 'pasaporte' })
    const boton = await esperar("Boolean(document.querySelector('[data-reintentar]'))", 80, 300)
    await app.esp(4000)
    const cuantas = await ev("window.__llamadasDemo.filter((x) => x.ruta.includes('pasaporte2')).length")
    // En desarrollo React monta dos veces: 1 petición de la primera (que no insiste) + 1 y sus 3 reintentos = 5; en producción, 4.
    debe(boton && cuantas === 5, 'pasaporte-se-para-y-ofrece-reintentar', `reintentos agotados y ninguna más (${cuantas})`)
    await ev("document.querySelector('[data-reintentar]').click(); true")
    debe(await esperar("Boolean(document.querySelector('[data-mundo] [data-titulo-pasaporte]'))", 40, 300), 'reintentar-abre')
    await cerrarPantallas()

    // 3c. El Perfil SIN viajes.
    const MIRAR_PERFIL = `JSON.stringify((() => {
      const d = document.querySelector('[role="dialog"][aria-label="Perfil"]')
      const y = (s) => { const e = d.querySelector(s); return e ? Math.round(e.getBoundingClientRect().top + d.querySelector('[data-perfil-scroll]').scrollTop) : null }
      const sellos = Array.from(d.querySelectorAll('[data-sello-asomando]'))
      return {
        orden: [['hola', y('[data-tarjeta-del-viajero]')], ['primer', y('[data-tarjeta-primer-viaje]')], ['viajes', y('[data-mis-viajes]')], ['destinos', y('[data-fila-de-tarjetas]')], ['logros', y('[data-tarjeta-mis-logros]')], ['vitrina', y('[data-vitrina-del-perfil]')], ['pasaporte', y('[data-abrir-pasaporte]')]].filter((x) => x[1] !== null).sort((a, b) => a[1] - b[1]).map((x) => x[0]).join(),
        porEmpezar: Array.from(d.querySelectorAll('[data-logro-por-empezar]')).map((e) => e.innerText.replace(/\\s+/g, ' ').trim()),
        siluetas: d.querySelectorAll('[data-silueta-de-vitrina]').length,
        elige: d.querySelector('[data-elige-tus-logros]')?.innerText.trim() ?? null,
        sellos: sellos.map((s) => s.dataset.selloAsomando + ' ' + (s.textContent || '')),
        cifras: d.querySelectorAll('[data-cifra-mis-logros]').length,
        ancho: d.querySelector('[data-perfil-scroll]').scrollWidth <= innerWidth,
      }
    })())`
    await cerrarPerfil()
    await ponerViajes(P, [])
    await ev("__imp('/src/store/useRouteStore.ts').then((m) => { m.useRouteStore.setState({ route: null }); return true })")
    await olvidar()
    await app.esp(800)
    await abrirPerfil(P)
    await app.esp(1500)
    const sin = await J(MIRAR_PERFIL)
    debe(sin.orden === 'hola,primer,destinos,logros,vitrina,pasaporte', 'orden-sin-viajes', sin.orden)
    const esperados = ['destinos', 'paises', 'viajes'].map((id) => cuerpos['/api/logros/ganados'].viajero.flatMap((g) => g.filas).find((f) => f.id === id))
    debe(sin.porEmpezar.length === 3 && esperados.every((f, i) => sin.porEmpezar[i].includes(f.niveles[0].nombre) && sin.porEmpezar[i].includes(`+${f.niveles[0].exp} EXP`)), 'tres-primeros-logros', sin.porEmpezar.join(' | '))
    debe(sin.siluetas === 3 && sin.elige === 'Tus primeros logros brillarán aquí', 'vitrina-nueva', `${sin.siluetas} siluetas, «${sin.elige}»`)
    debe(sin.sellos.length === 2 && sin.sellos.every((s) => s.startsWith('ejemplo') && !/ejemplo.*ejemplo/i.test(s)) && /PAR[IÍ]S/i.test(sin.sellos[0]) && /NUEVA YORK/i.test(sin.sellos[1]), 'sellitos-paris-y-nueva-york', sin.sellos.join(' | '))
    debe(sin.ancho, 'sin-scroll-de-lado')
    const fotosDelPerfil = async (nombre) => {
      for (const [w, h] of [[390, 844], [360, 780]]) {
        await app.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true })
        await app.esp(900)
        // Como en un móvil de ese ancho: el Perfil se abre ya con él (hay medidas que se toman al pintar).
        await cerrarPerfil()
        await abrirPerfil(P)
        await app.esp(1500)
        if (w === 360) debe(await ev("(() => { const n = document.querySelector('[data-numeros-pasaporte]'), h = document.querySelector('[data-sello-asomando]')?.parentElement; return !n || !h || Boolean(n.querySelector('br')) })()"), nombre + '-360-pasaporte-en-dos-lineas')
        await ev("document.querySelector('[data-perfil-scroll]').scrollTop = 0; true")
        await app.esp(300)
        await foto(`${w}_${nombre}_1`)
        await ev("document.querySelector('[data-perfil-scroll]').scrollTop = 560; true")
        await app.esp(500)
        await foto(`${w}_${nombre}_2`)
        await ev("document.querySelector('[data-perfil-scroll]').scrollTop = 99999; true")
        await app.esp(500)
        await foto(`${w}_${nombre}_3`)
      }
      await app.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
      await app.esp(600)
      await ev("document.querySelector('[data-perfil-scroll]').scrollTop = 0; true")
    }
    if (CAPTURAS) await fotosDelPerfil('perfil_sin_viajes')

    // 3d. La tarjeta «Tu primer viaje empieza aquí» y el [+] van directos a «Origen Destino».
    const enOrigenDestino = async () => (await esperar("Boolean(document.querySelector('[data-primera-pantalla]')) && !document.querySelector('[role=\"dialog\"][aria-label=\"Perfil\"]')", 40, 300)) && !(await ev("document.body.innerText.includes('¿Empezar un viaje nuevo?')"))
    await ev("document.querySelector('[data-tarjeta-primer-viaje]').click(); true")
    debe(await enOrigenDestino(), 'tarjeta-a-origen-destino')

    // 3e. Con un viaje: sin la tarjeta nueva y el orden de siempre.
    await ev("__imp('/src/store/useRouteStore.ts').then(() => window.__rutaPrueba().then(() => true))")
    await app.esp(2000)
    await ponerViajes(P, [['v-proximo', 'Barcelona', ['Florencia'], 40, 4]])
    await abrirPerfil(P)
    await app.esp(1200)
    await cerrarAvisos()
    const con = await J(MIRAR_PERFIL)
    debe(con.orden === 'hola,viajes,logros,vitrina,pasaporte,destinos', 'orden-con-un-viaje', con.orden)
    if (CAPTURAS) await fotosDelPerfil('perfil_con_un_viaje')
    await ev("document.querySelector('[data-anadir-viaje]').click(); true")
    await esperar("Boolean(document.querySelector('[data-opcion-hoja=crear-viaje]'))", 20, 300)
    await ev("document.querySelector('[data-opcion-hoja=crear-viaje]').click(); true")
    debe(await enOrigenDestino(), 'mas-a-origen-destino')
    debe((await ev("__imp('/src/store/useSyncStore.ts').then((m) => Boolean(m.useSyncStore.getState().resumeTrip))")) === true, 'la-ruta-no-se-pierde', 'queda [Volver a mi viaje]')
    await ev("Array.from(document.querySelectorAll('button')).find((x) => /Volver a mi viaje/.test(x.textContent)).click(); true")
    debe(await esperar("!document.querySelector('[data-primera-pantalla]')", 40, 300), 'volver-a-mi-viaje')
    await app.esp(2000)

    // 3f. Con un logro ganado: «Mis logros» vuelve a las cifras y los sellitos de ejemplo se van con el primero de verdad.
    const conLogro = await nuevoUsuario('con-logro@ejemplo.test')
    await crearRepoPG(S).insertarLogros(conLogro.id, [{ destino: '*', logro: 'viajero:destinos', escalon: '1', trip_id: null, ganado_en: new Date().toISOString() }])
    const L = await respuestas(conLogro)
    const conSello = JSON.parse(JSON.stringify(L['/api/logros/perfil'].cuerpo))
    conSello.pasaporte.sellos_recientes = [{ ciudad: 'Roma', fecha: '2026-10-13' }]
    await ev("__imp('/src/store/usePerfilUi.ts').then((m) => { m.usePerfilUi.getState().cerrar(); return true })")
    await servir({ ...Object.fromEntries(RUTAS.map((r) => [r, L[r].cuerpo])), '/api/logros/perfil': conSello })
    await olvidar()
    await abrirPerfil(P)
    await app.esp(1500)
    await cerrarAvisos()
    const uno = await J(MIRAR_PERFIL)
    debe(L['/api/logros/ganados'].cuerpo.total >= 1 && uno.cifras >= 5 /* (V103a, cambia a propósito) de 5 a 8 cifras */ && uno.porEmpezar.length === 0 && uno.siluetas === 0, 'con-un-logro', `total ${L['/api/logros/ganados'].cuerpo.total}, ${uno.cifras} cifras`)
    debe(uno.sellos.length === 1 && uno.sellos[0].startsWith('suyo'), 'el-primer-sello-quita-los-de-ejemplo', uno.sellos.join(' | '))
    if (CAPTURAS) await fotosDelPerfil('perfil_con_un_logro')
    await cerrarPerfil()
    debe(errores.length === 0, 'sin-errores', errores.slice(0, 3).join(' | '))
  } finally {
    app.cerrar()
  }
}

console.log(`\npruebaV102b: ${comprobaciones} comprobaciones, ${fallos.length} fallos`)
for (const f of fallos) console.log(' -', f.regla, f.texto)
process.exit(fallos.length ? 1 : 0)
