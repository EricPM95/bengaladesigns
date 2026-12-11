// (V102a) UN SUPABASE Y UNA API DE MENTIRA para entrar de verdad en la app sin tocar nada de producción: Google (la ida a `/auth/v1/authorize` se contesta con la vuelta, como haría Google) y el correo con su código.
// Solo vale con el Vite ESTABLE de pruebas (`_vite_estable.config.mjs`), que le da a la app la dirección `sin-nube-de-pruebas.supabase.co`; el Chrome intercepta todo lo que vaya allí y a `/api/`.
import { abrirApp } from './_enLaApp.mjs'

export const HOST = 'sin-nube-de-pruebas.supabase.co'
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const HACE_MESES = '2026-01-10T10:00:00Z'

/** Vigila CADA fotograma qué se ve en el centro de la pantalla (y arriba y abajo), y lo apunta cada vez que cambia. Sobrevive a la ida a Google y a las recargas (sessionStorage). */
export const VIGILA = `(function(){
  if (location.host === '${HOST}') return
  const K = '__v102a'
  const sel = [['entrando','[data-entrando]'],['bienvenida','[data-bienvenida-primera-vez]'],['preguntas','[data-preguntas-primera-vez]'],['entrar','[data-entrar]'],['cortina','[data-cortina-primera-vez]'],['perfil','[role="dialog"][aria-label="Perfil"]'],['cargando','[data-cargando-app]'],['crear-viaje','[data-primera-pantalla]']]
  const que = (x, y) => { const e = document.elementFromPoint(x, y); if (!e) return 'vacio'; for (const [n, s] of sel) if (e.closest(s)) return n; return 'otro' }
  let antes = ''
  const mirar = () => {
    if (document.body) {
      const v = [que(innerWidth/2, innerHeight/2), que(30, 30), que(innerWidth/2, innerHeight - 40)]
      const entrando = (document.body.innerText || '').includes('Entrando')
      const linea = [...new Set(v)].join('+') + (entrando ? ' ENTRANDO' : '')
      if (linea !== antes) { antes = linea; try { const l = JSON.parse(sessionStorage.getItem(K) || '[]'); l.push([Date.now(), linea]); sessionStorage.setItem(K, JSON.stringify(l)) } catch (e) {} }
    }
    requestAnimationFrame(mirar)
  }
  requestAnimationFrame(mirar)
})();`

/**
 * `opciones`: `ancho`, `alto`, `latencia` (ms que tarda cada respuesta de la nube y de la API de mentira), `google` ('nueva' | 'vieja'), `hecho` (¿la cuenta vieja ya contestó?), `ruta`, `antes`, `reducirMovimiento`.
 * Devuelve la app con `.base` (lo apuntado: autorizaciones, guardados, peticiones, navegaciones).
 */
export async function abrirConBaseFalsa(APP, opciones = {}) {
  /** Una orden que llega justo cuando la página se recarga puede no contestar nunca: con tope, para que la prueba no se quede colgada. */
  const conTope = (promesa, ms = 8000) => {
    let t
    return Promise.race([promesa, new Promise((r) => (t = setTimeout(r, ms)))]).finally(() => clearTimeout(t))
  }
  const base = { autorizaciones: [], guardados: [], peticiones: [], navegaciones: 0, google: opciones.google ?? 'nueva', hecho: opciones.hecho ?? false, sinRedAlSalir: false }
  const codigo = await fetch(`${APP}/src/lib/supabaseClient.ts`).then((r) => r.text()).catch(() => '')
  if (!codigo.includes(HOST)) throw new Error(`El Vite de ${APP} no es el estable de pruebas (sin el Supabase de mentira): no se abre la app.`)
  const a = await abrirApp(APP, { ruta: '/robots.txt', sinEsperarRoot: true, esperaFija: 0, ancho: opciones.ancho ?? 390, alto: opciones.alto ?? 844, antes: `${VIGILA}${opciones.antes ?? ''}` })
  const usuarios = new Map()
  const crear = (id, extra) => {
    const u = { id, aud: 'authenticated', role: 'authenticated', email: '', app_metadata: { provider: 'email' }, user_metadata: {}, identities: [], created_at: new Date().toISOString(), is_anonymous: false, ...extra }
    usuarios.set(id, u)
    return u
  }
  const jwt = (u) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, aud: 'authenticated', role: 'authenticated', email: u.email, is_anonymous: u.is_anonymous, session_id: u.id, exp: Math.floor(Date.now() / 1000) + 3600 })}.firma`
  const sesion = (u) => ({ access_token: jwt(u), token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, refresh_token: `r-${u.id}`, user: u })
  const delToken = (cab) => {
    const t = /Bearer ([^.]+)\.([^.]+)\./.exec(cab ?? '')
    return t ? usuarios.get(JSON.parse(Buffer.from(t[2], 'base64url').toString()).sub) : null
  }
  const VIEJA = '00000000-0000-4000-8000-0000000000v1'
  crear(VIEJA, { email: 'vieja@prueba.test', created_at: HACE_MESES, email_confirmed_at: HACE_MESES, app_metadata: { provider: 'google' } })
  let anonimas = 0
  let pendiente = null // el correo que espera su código

  const contestar = async (id, estado, cuerpo, mas = {}) => {
    const texto = cuerpo === undefined ? '' : JSON.stringify(cuerpo)
    const cabeceras = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS', 'content-range': '0-0/0', ...mas }
    await a.cdp('Fetch.fulfillRequest', { requestId: id, responseCode: estado, responseHeaders: Object.entries(cabeceras).map(([name, value]) => ({ name, value: String(value) })), body: Buffer.from(texto).toString('base64') }).catch(() => undefined)
  }
  const atender = async (r) => {
    const url = new URL(r.request.url)
    const p = url.pathname
    const metodo = r.request.method
    const cab = Object.fromEntries(Object.entries(r.request.headers).map(([k, v]) => [k.toLowerCase(), v]))
    let cuerpo = {}
    try {
      cuerpo = r.request.postData ? JSON.parse(r.request.postData) : {}
    } catch {
      /* no es JSON */
    }
    if (metodo === 'OPTIONS') return contestar(r.requestId, 204)
    const nube = url.host === HOST
    base.peticiones.push({ t: Date.now(), metodo, ruta: nube ? p : `app${p}` })
    // Las listas de destinos salen de los datos del proyecto (no tocan ninguna base de datos): las contesta la API de verdad.
    if (!nube && /^\/api\/(destino|proximamente)/.test(p)) return a.cdp('Fetch.continueRequest', { requestId: r.requestId }).catch(() => undefined)
    if (opciones.latencia) await a.esp(opciones.latencia)
    if (!nube) {
      if (p === '/api/primera-vez' && metodo === 'GET') {
        const u = delToken(cab.authorization)
        return contestar(r.requestId, 200, { ok: true, hecho: u?.id === VIEJA ? base.hecho : base.guardados.length > 0, suenos_disponibles: true })
      }
      if (p === '/api/primera-vez') {
        base.guardados.push(cuerpo)
        return contestar(r.requestId, 200, { ok: true })
      }
      if (p === '/api/cuenta/reclamar') return contestar(r.requestId, 200, { pasado: { viajes: 0, fotos: 0, vistos: 0, megusta: 0 }, archivosMovidos: 0, otros: 0 })
      return contestar(r.requestId, 200, { ok: false })
    }
    if (p === '/auth/v1/authorize') {
      // La ida a Google: se apunta lo que se pide y se vuelve con la sesión, como al elegir la cuenta.
      base.autorizaciones.push(url.search)
      const u = base.google === 'vieja' ? usuarios.get(VIEJA) : crear(`00000000-0000-4000-8000-0000000000g${base.autorizaciones.length}`, { email: 'nueva@prueba.test', email_confirmed_at: new Date().toISOString(), app_metadata: { provider: 'google' }, user_metadata: { name: 'Nueva' } })
      const s = sesion(u)
      return contestar(r.requestId, 302, undefined, { location: `${url.searchParams.get('redirect_to')}#access_token=${s.access_token}&expires_at=${s.expires_at}&expires_in=3600&refresh_token=${s.refresh_token}&token_type=bearer` })
    }
    if (p === '/auth/v1/signup') {
      const u = crear(`00000000-0000-4000-8000-0000000000a${++anonimas}`, { is_anonymous: true, app_metadata: {} })
      return contestar(r.requestId, 200, sesion(u))
    }
    if (p === '/auth/v1/user' && metodo === 'GET') {
      const u = delToken(cab.authorization)
      return u ? contestar(r.requestId, 200, u) : contestar(r.requestId, 401, { message: 'x' })
    }
    if (p === '/auth/v1/user') {
      if (cuerpo.email === 'vieja@prueba.test') return contestar(r.requestId, 422, { code: 'email_exists', error_code: 'email_exists', msg: 'A user with this email address has already been registered' })
      pendiente = cuerpo.email
      return contestar(r.requestId, 200, { ...delToken(cab.authorization), new_email: cuerpo.email })
    }
    if (p === '/auth/v1/otp') {
      pendiente = cuerpo.email
      return contestar(r.requestId, 200, {})
    }
    if (p === '/auth/v1/verify') {
      if (cuerpo.email === 'vieja@prueba.test' && cuerpo.type === 'email') return contestar(r.requestId, 200, sesion(usuarios.get(VIEJA)))
      if (cuerpo.email === pendiente && cuerpo.type === 'email_change') {
        const u = [...usuarios.values()].find((x) => x.is_anonymous)
        Object.assign(u, { is_anonymous: false, email: cuerpo.email, email_confirmed_at: new Date().toISOString(), app_metadata: { provider: 'email' } })
        return contestar(r.requestId, 200, sesion(u))
      }
      return contestar(r.requestId, 403, { code: 'otp_expired', error_code: 'otp_expired', msg: 'Token has expired or is invalid' })
    }
    if (p === '/auth/v1/token') {
      const u = usuarios.get(String(cuerpo.refresh_token ?? '').replace(/^r-/, ''))
      return u ? contestar(r.requestId, 200, sesion(u)) : contestar(r.requestId, 400, { code: 'refresh_token_not_found', msg: 'x' })
    }
    if (p === '/auth/v1/logout') return base.sinRedAlSalir ? a.cdp('Fetch.failRequest', { requestId: r.requestId, errorReason: 'InternetDisconnected' }).catch(() => undefined) : contestar(r.requestId, 204)
    if (p.startsWith('/rest/v1/rpc/')) return contestar(r.requestId, 200, p.endsWith('viajes_lista') ? [] : null)
    if (p.startsWith('/rest/v1/')) return contestar(r.requestId, metodo === 'GET' || metodo === 'HEAD' ? 200 : 201, [])
    return contestar(r.requestId, 200, {})
  }
  a.escuchar((d) => {
    if (d.method === 'Fetch.requestPaused') void atender(d.params)
    if (d.method === 'Page.frameNavigated' && !d.params.frame.parentId) base.navegaciones++
  })
  await a.cdp('Network.setBlockedURLs', { urls: [`wss://${HOST}/*`] })
  await a.cdp('Fetch.enable', { patterns: [{ urlPattern: `https://${HOST}/*`, requestStage: 'Request' }, { urlPattern: `${new URL(APP).origin}/api/*`, requestStage: 'Request' }] })
  if (opciones.reducirMovimiento) await a.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await a.cdp('Page.navigate', { url: `${APP}${opciones.ruta ?? '/?cuentas=on&apertura=0'}` })
  a.base = base
  const cdp = a.cdp
  const evaluar = a.evaluar
  a.cdp = (metodo, params) => conTope(cdp(metodo, params))
  a.evaluar = (js) => conTope(evaluar(js))
  /** Lo que se ha ido viendo: [[ms desde `desde`, qué], …] */
  a.linea = async (desde = 0) => JSON.parse((await a.evaluar("sessionStorage.getItem('__v102a') || '[]'")) ?? '[]').filter(([t]) => t >= desde).map(([t, q]) => [t - desde, q])
  a.hasta = async (js, segundos = 60) => {
    for (let i = 0; i < segundos * 10; i++) {
      if (await a.evaluar(js).catch(() => false)) return true
      await a.esp(100)
    }
    return false
  }
  a.clic = (sel) => a.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true })()`)
  /** Escribe en un campo de React. */
  a.rellenar = async (sel, texto) => {
    await a.evaluar(`document.querySelector(${JSON.stringify(sel)}).focus()`)
    await a.cdp('Input.insertText', { text: texto })
  }
  return a
}
