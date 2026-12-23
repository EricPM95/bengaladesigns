/* El service worker (Tanda 8A: instalar y avisos; HOY1 apartado 9: la web abre SIN INTERNET).
   Guarda SOLO la propia web para poder abrirla sin cobertura: la página (HTML), el código con nombre único (/assets/), los iconos y las fuentes. NUNCA guarda respuestas de /api/ ni de la nube (Supabase,
   Mapbox…): esos datos viejos no se enseñan; lo de hoy (ruta, fichas, historias, billetes) lo guarda la propia app en el móvil (src/lib/sinConexion.ts).
   En localhost no guarda nada (el servidor de desarrollo cambia a cada momento); se puede probar con /sw.js?cache=1. */

// (6-nov, ARREGLO_FOTOS_VIAJE: v2 tira las copias de fotos de antes, que podían ser las viejas de una foto cambiada con el mismo nombre.)
const CACHE = 'trazo-web-v2'
// (V104e) Los «Me ha gustado» pulsados en una notificación con la app cerrada se apuntan aquí (una entrada por sitio) y la app los da al abrirse (src/lib/meGustaDesdeAviso.ts). No es una copia de la web: nunca se borra al renovar el worker.
const CAJITA_DE_ME_GUSTA = 'trazo-megusta'
const ENLOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(self.location.hostname) && !self.location.search.includes('cache=1')
const CARPETAS = ['/icons/', '/marca/', '/logros/', '/medalla/', '/marcos/', '/fotos/', '/pelicula/', '/sonidos/']

/** Qué hacer con una petición: 'pagina' (red primero, la copia si no hay red), 'foto' (una foto propia SIN versión: red primero y la copia si no hay red; con `?v=` es como un 'activo'), 'activo' (/assets/, nombre único: copia primero y no se vuelve a pedir) o 'fuente' (copia primero y se renueva por detrás); null = no tocarla. */
function queHacer(url, peticion, origen) {
  if (peticion.method !== 'GET') return null
  if (url.origin === origen) {
    if (url.pathname.startsWith('/api/')) return null
    if (url.pathname.startsWith('/i/')) return null // (V116a) La página de una invitación no es la app: ni se guarda ni se sustituye.
    if (peticion.mode === 'navigate') return 'pagina'
    if (url.pathname.startsWith('/assets/')) return 'activo'
    // Una foto propia con `?v=` (el resumen de su contenido) no cambia nunca bajo esa dirección: copia primero. Sin versión podría ser una foto cambiada con el mismo nombre: red primero.
    if (url.pathname.startsWith('/fotos/')) return url.searchParams.has('v') ? 'activo' : 'foto'
    if (url.pathname === '/favicon.svg' || CARPETAS.some((c) => url.pathname.startsWith(c))) return 'fuente'
    return null
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return 'fuente'
  return null
}
self.queHacerConUnaPeticion = queHacer

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) =>
  evento.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((c) => c !== CACHE && c !== CAJITA_DE_ME_GUSTA).map((c) => caches.delete(c))))
      .catch(() => undefined)
      .then(() => self.clients.claim()),
  ),
)

self.addEventListener('fetch', (evento) => {
  if (ENLOCAL) return // (Sin `respondWith`: cada petición va a la red como siempre.)
  const url = new URL(evento.request.url)
  const hacer = queHacer(url, evento.request, self.location.origin)
  if (!hacer) return
  if (hacer === 'pagina') {
    evento.respondWith(
      fetch(evento.request)
        .then((respuesta) => {
          if (respuesta.ok) {
            const copia = respuesta.clone()
            void caches.open(CACHE).then((c) => c.put('/', copia))
          }
          return respuesta
        })
        .catch(() => caches.match('/').then((copia) => copia || Response.error())),
    )
    return
  }
  if (hacer === 'foto') {
    evento.respondWith(
      fetch(evento.request)
        .then((respuesta) => {
          if (respuesta && respuesta.ok) {
            const copia = respuesta.clone()
            void caches.open(CACHE).then((c) => c.put(evento.request, copia))
          }
          return respuesta
        })
        .catch(() => caches.match(evento.request).then((copia) => copia || Response.error())),
    )
    return
  }
  evento.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(evento.request).then((copia) => {
        // Lo que tiene nombre único (/assets/, iconos…) no cambia: si hay copia, no se vuelve a pedir. Las fuentes se renuevan por detrás.
        if (copia && hacer === 'activo') return copia
        const red = fetch(evento.request)
          .then((respuesta) => {
            if (respuesta && (respuesta.ok || respuesta.type === 'opaque')) void c.put(evento.request, respuesta.clone())
            return respuesta
          })
          .catch(() => copia || Response.error())
        return copia || red
      }),
    ),
  )
})

// Avisos al móvil (web push): el servidor manda { titulo, cuerpo, url, tag }. (HOY3: `tag` hace que un aviso repetido sustituya al anterior en vez de salir dos veces; los avisos del viaje llevan `url: '/?hoy=1'`.) El título es el nombre de la app (lo pone el servidor, de data/marca.json).
self.addEventListener('push', (evento) => {
  let datos = { titulo: 'Aviso', cuerpo: '', url: '/' }
  try {
    datos = { ...datos, ...evento.data.json() }
  } catch (e) {
    /* sin datos */
  }
  // (V104e) «¿Qué te ha parecido…?» solo se avisa si la app está CERRADA: con la app a la vista, la tarjeta de HOY ya la pregunta y la notificación sobra.
  const mostrar = () => self.registration.showNotification(datos.titulo, { body: datos.cuerpo, icon: datos.icono || '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: datos.url, megusta: datos.megusta ?? null }, ...(datos.tag ? { tag: datos.tag } : {}), ...(Array.isArray(datos.acciones) && datos.acciones.length ? { actions: datos.acciones } : {}) })
  if (datos.megusta) {
    evento.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => (ventanas.some((v) => v.visibilityState === 'visible') ? undefined : mostrar())),
    )
    return
  }
  evento.waitUntil(mostrar())
})

// Al tocar el aviso se abre la app con la campanita abierta en ese aviso (`/?aviso=ID`); los avisos del viaje (HOY3, `/?hoy=1`) abren HOY. Si la app ya está abierta, se le dice por mensaje y no se recarga.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  // (V104e) El botón «❤ Me ha gustado»: no abre la app; apunta el «me gusta» en la cajita del móvil y la app lo da la próxima vez que se abra. (Sin botones —iPhone—, el toque abre la app con la tarjeta.)
  const megusta = evento.notification.data && evento.notification.data.megusta
  if (evento.action === 'megusta' && megusta && megusta.destino && megusta.sitio) {
    evento.waitUntil(
      caches
        .open(CAJITA_DE_ME_GUSTA)
        .then((c) => c.put(new Request('/__megusta?' + new URLSearchParams({ d: megusta.destino, s: megusta.sitio }).toString()), new Response('1')))
        .catch(() => undefined),
    )
    return
  }
  const url = (evento.notification.data && evento.notification.data.url) || '/'
  const parametros = new URL(url, self.location.origin).searchParams
  const id = parametros.get('aviso')
  const abrirHoy = parametros.get('hoy') === '1'
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      if (ventanas[0]) {
        if (abrirHoy) ventanas[0].postMessage({ tipo: 'hoy' })
        else ventanas[0].postMessage({ tipo: 'aviso', id })
        return ventanas[0].focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})
