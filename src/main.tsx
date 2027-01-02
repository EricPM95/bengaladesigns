import './dev/fetchAlArrancar' // (V136a) antes que nada: ve si una prueba ha cambiado `fetch`
import './lib/instalarFetchEnLaApp' // (V134a) lo primero: en la app de las tiendas, /api es el de jutrip.app
import { StrictMode } from 'react'
import { avisarVersionNueva } from './lib/cargaSegura.ts'
import { createRoot } from 'react-dom/client'
import './index.css'
// (V99b) Las llamadas de logros llevan el id del viaje que conoce el servidor.
import './lib/idDeViajeEnLaNube'
import './lib/espejoDeBilletes' // (V113t) el billete de cada persona se copia a la fila compartida del viaje
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { logrosActivos } from './lib/logros.ts'
import { lazy, Suspense } from 'react'
import { precargarBanderas } from './lib/banderas.ts'
import { instalarFetchConCuenta } from './lib/fetchConCuenta.ts'
import { instalarTecladoDeHojas } from './lib/tecladoDeHojas.ts'
import { instalarCapasSeguras } from './lib/capasSeguras.ts'
import { iniciarEspejoDeBilletes } from './lib/espejoDeBilletes'
import { iniciarPersonasSinJutrip } from './lib/personasSinJutrip.ts'
import { iniciarQuienSeFue } from './lib/quienSeFue.ts'
import { iniciarLimpiezaDeTramos } from './lib/borrarTramo.ts'
import { iniciarLimpiezaDeHoteles } from './lib/limpiarHotelBorrado'
import { iniciarUbicacionEnLaCuenta } from './lib/ubicacionEnLaCuenta.ts'
import { iniciarCierreDeDias } from './lib/iniciarCierreDeDias.ts'
import { instalarContadorDeMapbox } from './dev/contadorDeMapbox.ts'

// (Arreglo, 5-nov) Toda llamada a /api lleva la sesión del viajero: sin ella, el administrador no podía crear un viaje a un destino oculto (Lanzarote).
instalarFetchConCuenta()
// (V136a) En desarrollo, nada sale a Mapbox y se cuenta lo que saldría.
if (import.meta.env.DEV) instalarContadorDeMapbox()
// (V81) Las hojas con un campo de texto se colocan encima del teclado del iPhone (una sola pieza para todas).
instalarTecladoDeHojas()
// (P2b) Cuando se cierra la última hoja, la pantalla queda como estaba (nada de restos del teclado ni del bloqueo): una sola red de seguridad para todas las hojas.
instalarCapasSeguras()
iniciarEspejoDeBilletes()
iniciarPersonasSinJutrip()
iniciarQuienSeFue()
iniciarLimpiezaDeTramos()
iniciarLimpiezaDeHoteles()
iniciarUbicacionEnLaCuenta()
iniciarCierreDeDias()

// (V25) Si una parte de la app ya no existe porque se publicó una versión nueva con la app abierta, Vite avisa con este evento: NO se recarga sola (se perdería lo que se estuviera haciendo); sale «Hay una versión nueva · [Actualizar]».
window.addEventListener('vite:preloadError', (evento) => {
  evento.preventDefault()
  avisarVersionNueva()
})

// Solo en desarrollo: window.__rutaPrueba() crea el viaje de pruebas de siempre (src/dev/rutaDePrueba.ts).
if (import.meta.env.DEV) void import('./dev/rutaDePrueba.ts')

// Solo en desarrollo (8C2): window.__escaparate abre cada pantalla de los logros en un estado conocido, para las capturas (src/dev/escaparate.ts).
if (import.meta.env.DEV) void import('./dev/escaparate.ts')

// Solo en desarrollo (P2b): window.__hojasPrueba abre una hoja de cada tipo para probar que cerrarlas nunca deja la app sin responder (src/dev/hojasPrueba.tsx).
if (import.meta.env.DEV) void import('./dev/hojasPrueba.tsx')
if (import.meta.env.DEV) void import('./dev/avisosNoCuadra.tsx') // (V106d) la hoja «Revisa las horas» con datos de ejemplo

// Solo en desarrollo: ?dibujos=1 enseña todos los dibujos de los logros (src/dev/DibujosPrueba.tsx), cargado a demanda.
const DibujosPrueba = import.meta.env.DEV && new URLSearchParams(window.location.search).get('dibujos') ? lazy(() => import('./dev/DibujosPrueba.tsx').then((m) => ({ default: m.DibujosPrueba }))) : null

// (V29) La página de sonidos de Eric (/admin/sonidos o /?admin=sonidos): se baja a demanda y solo la ven los administradores (la comprueba el servidor).
const AdminSonidos = new URLSearchParams(window.location.search).get('admin') === 'sonidos' ? lazy(() => import('./components/logros/AdminSonidos.tsx').then((m) => ({ default: m.AdminSonidos }))) : null

// (V34C) El visor del estudio de sonidos (un marco de iPhone dentro de /admin/sonidos): la app con una sola animación. Solo administradores (lo comprueba el servidor).
const VisorDeSonidos = new URLSearchParams(window.location.search).get('visor-sonidos') === '1' ? lazy(() => import('./components/logros/sonidos/VisorDeAnimacion.tsx').then((m) => ({ default: m.VisorDeAnimacion }))) : null

// (V33) EL PANEL DE JUTRIP: /admin (y /admin/usuarios, /admin/logros, /admin/sonidos…), solo administradores (lo comprueba el servidor). Se baja a demanda. Las direcciones viejas con ?admin=logros / ?admin=sonidos siguen abriendo lo de siempre.
const enElPanel = window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/') || new URLSearchParams(window.location.search).get('admin') === 'panel'
const PanelJutrip = enElPanel ? lazy(() => import('./components/panel/PanelJutrip.tsx').then((m) => ({ default: m.PanelJutrip }))) : null

// Solo en desarrollo: ?tarjeta=verano enseña la tarjeta de temporada sola (src/dev/SeasonCardPreview.tsx). (V56) Se baja a demanda: ningún viajero la descarga.
const previewSeason = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('tarjeta') : null
const SeasonCardPreview = previewSeason ? lazy(() => import('./dev/SeasonCardPreview.tsx').then((m) => ({ default: m.SeasonCardPreview }))) : null
// (V56) La prueba de las fotos (?pruebaFotos=1) también se baja a demanda.
const PruebaFotos = new URLSearchParams(window.location.search).get('pruebaFotos') ? lazy(() => import('./components/logros/PruebaFotos.tsx').then((m) => ({ default: m.PruebaFotos }))) : null

// Con los logros encendidos (Tanda 8A): el panel de Eric (/admin/logros o /?admin=logros) y la prueba de las fotos (?pruebaFotos=1). Apagados, nada de esto existe.
const parametros = new URLSearchParams(window.location.search)
const paginaDeLogros = logrosActivos() ? (parametros.get('pruebaFotos') ? 'fotos' : null) : null
// (V35A) La dirección vieja «/?admin=logros» ya no tiene página propia: el panel viejo se sustituyó por «Logros y sonidos» de /admin/logros (con lo mismo en pestañas). Se lleva allí, con el resto de la dirección.
if (parametros.get('admin') === 'logros') {
  const resto = new URLSearchParams(window.location.search)
  resto.delete('admin')
  window.location.replace(`/admin/logros${resto.toString() ? `?${resto.toString()}` : ''}`)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {VisorDeSonidos ? <Suspense fallback={null}><VisorDeSonidos /></Suspense> : PanelJutrip ? <Suspense fallback={null}><PanelJutrip /></Suspense> : AdminSonidos ? <Suspense fallback={null}><AdminSonidos /></Suspense> : DibujosPrueba ? <Suspense fallback={null}><DibujosPrueba /></Suspense> : previewSeason && SeasonCardPreview ? <Suspense fallback={null}><SeasonCardPreview season={previewSeason} /></Suspense> : paginaDeLogros === 'fotos' && PruebaFotos ? <Suspense fallback={null}><PruebaFotos /></Suspense> : <App />}
    </ErrorBoundary>
  </StrictMode>,
)

// Las banderas (su CSS pesa 84 KB comprimido) se bajan con el navegador libre, justo después de abrir (10S).
precargarBanderas()

// La pantalla al abrir (I2; Tanda 10E, la de JUTRIP) vive en index.html para verse antes de que cargue nada. Tanda 10G: sale en CADA apertura (index.html solo la omite en la recarga de después de entrar), dura 3,5 segundos, se ve entera
// y NADA la corta: ni un toque ni la app. Se quita cuando ACABA su animación, contando desde que empieza de verdad (no desde que se abrió la página): si cargar o la letra Italiana tardan, la animación empieza más tarde y se ve igual de entera.
// En desarrollo se quita al momento (si no, taparía las capturas y las pruebas); `?apertura=1` la deja puesta para verla.
{
  const apertura = document.getElementById('apertura')
  const dejar = import.meta.env.DEV && new URLSearchParams(window.location.search).get('apertura') === '1'
  if (import.meta.env.DEV && apertura) (window as unknown as { __aperturaHtml?: string }).__aperturaHtml = apertura.outerHTML // (para la captura de la apertura)
  // (V40B) La apertura con sonido: suena desde el principio si el navegador deja; si no (el iPhone), entra en cuanto se toca la pantalla, en el punto en que va la animación; con la apertura ya acabada, nada.
  if (apertura) void import('./lib/sonidos').then((m) => m.sonarApertura())
  if (apertura && !dejar) {
    const reducir = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const quitarYa = () => {
      ;(window as unknown as { __ap?: { fin: boolean } }).__ap && ((window as unknown as { __ap: { fin: boolean } }).__ap.fin = true) // (V40B) la apertura acabó: ya no suena nada
      apertura.style.opacity = '0'
      window.setTimeout(() => apertura.remove(), reducir ? 0 : 380)
    }
    // (V97f) La animación acaba, pero se queda en su final (`animation … both`) hasta que la app tiene lista la pantalla que viene después (`data-app-lista`, lo pone App.tsx): nunca «CARGANDO…» justo después. Tope de 8 s por si la app no contesta.
    const quitar = () => {
      const lista = () => document.documentElement.dataset.appLista === '1'
      if (import.meta.env.DEV || lista()) return quitarYa()
      const desde = Date.now()
      const espera = window.setInterval(() => {
        if (lista() || Date.now() - desde > 8000) {
          window.clearInterval(espera)
          quitarYa()
        }
      }, 100)
    }
    if (import.meta.env.DEV) quitar()
    else {
      // Con las animaciones reducidas, la pantalla queda quieta con el logo, el lema y la línea nueva, 1,5 segundos desde ahora.
      if (reducir) window.setTimeout(quitar, 1500)
      else {
        // Lo último que entra es el lema (`data-fin`): cuando acaba su animación, acaba toda la pantalla. Sin ella (una marca sin logo), 3,5 s.
        const fin = apertura.querySelector('[data-fin]')
        if (fin) fin.addEventListener('animationend', quitar, { once: true })
        else window.setTimeout(quitar, 3500)
      }
    }
  }
}

// (V96d) Marca de versión (solo un dato en <html>, sin diseño): sirve para comprobar en producción que el despliegue es este.
document.documentElement.dataset.build = 'v97a-logros-solo-cuando-toca'
