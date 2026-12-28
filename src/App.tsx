import { Suspense, useEffect } from 'react'
import { AvisoDeVersionNueva } from './components/AvisoDeVersionNueva'
import { reintentarLogros, soltarLaFilaDeLogros } from './components/logros/momentos/reintentarLogros'
import { Cargando, hostPerezoso, pantallaPerezosa } from './components/layout/PantallaPerezosa'
import { CargandoApp } from './components/layout/CargandoApp'
import { useSyncStore } from './store/useSyncStore'
import { AnimatePresence } from 'framer-motion'
import { useRouteStore } from './store/useRouteStore'
import { useRouteGeneration } from './lib/useRouteGeneration'
import { Layout } from './components/layout/Layout'
import { PrimeraVezArranque } from './components/primeraVez/PrimeraVezArranque'
import { decodeTripFromUrl } from './lib/shareUrl'
import { TripSync } from './components/sync/TripSync'
import { useInvitacionEnMarcha } from './hooks/useInvitacionEnMarcha'
import { useSinPasePrueba } from './store/useSinPasePrueba'
import { encenderLaCola, instalarRegistroDeErrores } from './lib/cuentanos/envio'
import { VistosPorPersona } from './components/cuenta/VistosPorPersona'
import { AvisoDeCierreAlAnadir } from './components/route/addStop/AvisoDeCierreAlAnadir'
import { PantallasHost } from './components/logros/pantallas/PantallasHost'
import { MapaDeLogrosHost } from './components/logros/mapa/MapaDeLogrosHost'
import { CampaignLinks } from './components/sync/CampaignLinks'
import { PiezaSegura } from './components/PiezaSegura'
import { AvisosDeVueloWatcher } from './components/route/AvisosDeVueloWatcher'

// Lo que no es de la primera pantalla se carga cuando se abre (Tanda 8A3): la ruta con todas sus pestañas y mapas, Mis viajes, «Preparando tu viaje…» y la pantalla de desarrollo.
const CuentanosHost = hostPerezoso(() => import('./components/cuentanos/Cuentanos'), 'CuentanosHost')
const PropuestaHost = hostPerezoso(() => import('./components/propuesta/PropuestaHost'), 'PropuestaHost')
const GastosCompartidosHost = hostPerezoso(() => import('./components/presupuesto/GastosCompartidosHost'), 'GastosCompartidosHost')
const ModoCuentasHost = hostPerezoso(() => import('./components/route/presupuesto/CuentaModo'), 'ModoCuentasHost')
const AjustesHosts = hostPerezoso(() => import('./components/ajustes/AjustesHosts'), 'AjustesHosts')
const EliminarViajeHost = hostPerezoso(() => import('./components/perfil/EliminarViajeHost'), 'EliminarViajeHost')
const JuntarViajeHost = hostPerezoso(() => import('./components/perfil/JuntarViajeHost'), 'JuntarViajeHost')
const ListaDelPaseHost = hostPerezoso(() => import('./components/pase/ListaDelPaseHost'), 'ListaDelPaseHost')
const PagoHost = hostPerezoso(() => import('./components/pase/PagoHost'), 'PagoHost')
const CompartidoHost = hostPerezoso(() => import('./components/compartir/CompartidoHost'), 'CompartidoHost')
const HojaResumenVuelo = hostPerezoso(() => import('./components/route/reservas/HojaResumenVuelo'), 'HojaResumenVuelo')
const RehacerRuta = hostPerezoso(() => import('./components/route/RehacerRuta'), 'RehacerRuta')
const AvisosHost = hostPerezoso(() => import('./components/avisos/AvisosHost'), 'AvisosHost')
const SinPasePrueba = hostPerezoso(() => import('./components/pase/SinPasePrueba'), 'SinPasePrueba')
const AvisoInstalar = hostPerezoso(() => import('./components/logros/AvisoInstalar'), 'AvisoInstalar')
const UnirseHost = hostPerezoso(() => import('./components/cuenta/HojaUnirse'), 'UnirseHost')

// (V130g §4) Los logros ([Visto] y sus momentos) y lo que vuela (el dinero, la foto) no hacen falta para pintar la primera pantalla: se bajan aparte (peso de arranque). La ruta no se da por lista hasta tener los dos primeros, que escuchan los toques.
const cargarLogrosPorVisto = () => import('./components/logros/LogrosPorVisto')
const cargarMomentos = () => import('./components/logros/momentos/MomentosHost')
const LogrosPorVisto = hostPerezoso(cargarLogrosPorVisto, 'LogrosPorVisto')
const MomentosHost = hostPerezoso(cargarMomentos, 'MomentosHost')
const PuertaDeCuenta = hostPerezoso(() => import('./components/cuenta/PuertaDeCuenta'), 'PuertaDeCuenta')
const PrecioVuela = hostPerezoso(() => import('./components/route/presupuesto/PrecioVuela'), 'PrecioVuela')
const FotoVuela = hostPerezoso(() => import('./components/perfil/FotoVuela'), 'FotoVuela')

const cargarTrazoFlow = () => import('./components/trazo/TrazoFlow').then((m) => ({ default: m.TrazoFlow }))
const TrazoFlow = pantallaPerezosa(cargarTrazoFlow)
const cargarRouteScreen = () => import('./components/route/RouteScreen')
const RouteScreen = pantallaPerezosa(cargarRouteScreen)
const PreparandoViaje = pantallaPerezosa(() => import('./components/loading/PreparandoViaje').then((m) => ({ default: m.PreparandoViaje })))
const DevQuickRouteScreen = pantallaPerezosa(() => import('./components/dev/DevQuickRouteScreen').then((m) => ({ default: m.DevQuickRouteScreen })))

function PreparandoViajeContainer() {
  const destination = useRouteStore((state) => state.destination)
  const setRoute = useRouteStore((state) => state.setRoute)
  const setScreen = useRouteStore((state) => state.setScreen)
  // Enlaces compartidos y generaciones a medias que se retoman: la misma generación que el resumen del
  // formulario Trazo (ver useRouteGeneration.ts), con «Preparando tu viaje…» (Tanda 6y7: ya no la pantalla vieja de carga).
  const { status, route, errorMessage, retry } = useRouteGeneration(true)

  if (!destination) return null

  const handleFinish = () => {
    if (!route) return
    setRoute(route)
    setScreen('route')
  }

  return (
    <PreparandoViaje status={status} errorMessage={errorMessage} onFinish={handleFinish} onRetry={retry} />
  )
}

function App() {
  // (Con «Verme como viajero sin pase» encendido, todo lo de pago se vuelve a pintar cerrado.)
  useSinPasePrueba((state) => state.activo)
  const invitacionEnMarcha = useInvitacionEnMarcha()
  const screen = useRouteStore((state) => state.screen)
  // (10S10 §8) Mientras no se sabe si hay viaje guardado, la pantalla de carga (el logo), nunca la de crear viaje. Tope de seguridad: si la lectura se cuelga, a los 12 s se enseña la de siempre.
  const cargaHecha = useSyncStore((state) => state.cargaInicialHecha)
  // (V103c) Cada «crear viaje» es un formulario nuevo.
  const vezDeCrear = useSyncStore((state) => state.vezDeCrear)
  useEffect(() => {
    if (cargaHecha) return
    // (V1, 15-nov) Con el servidor sin contestar y una cuenta, NO se saca el formulario a los 12 s: el logo se queda y TripSync reintenta (o abre lo guardado en el móvil).
    const aviso = window.setTimeout(() => {
      if (useSyncStore.getState().sinServidor) return
      useSyncStore.getState().setCargaInicialHecha(true)
    }, 12000)
    return () => window.clearTimeout(aviso)
  }, [cargaHecha])
  const setDestination = useRouteStore((state) => state.setDestination)
  const setArchetype = useRouteStore((state) => state.setArchetype)
  const setTransportOption = useRouteStore((state) => state.setTransportOption)
  const setVehicleOwnership = useRouteStore((state) => state.setVehicleOwnership)
  const setTravelMode = useRouteStore((state) => state.setTravelMode)
  const setTravelPassConfirmed = useRouteStore((state) => state.setTravelPassConfirmed)
  const updateAnswers = useRouteStore((state) => state.updateAnswers)
  const setScreen = useRouteStore((state) => state.setScreen)

  // Mientras se prepara el viaje (tarda un buen rato), ya se va bajando la pantalla de la ruta: cuando termina, está lista.
  // (V20) «Cuéntanos»: el registro de los últimos errores y la cola de avisos sin red.
  useEffect(() => {
    instalarRegistroDeErrores()
    encenderLaCola()
  }, [])

  useEffect(() => {
    if (screen === 'loading') void cargarRouteScreen()
  }, [screen])

  // (V97f, Eric) La animación de entrada TAPA la espera: main.tsx no la quita hasta que `data-app-lista` está puesto en <html>, que es cuando ya está bajada la pantalla que viene después (la ruta con sus 5 pestañas, o el formulario de crear viaje). Nunca «CARGANDO…» justo detrás de la animación.
  useEffect(() => {
    if (!cargaHecha) return
    const ponerla = () => {
      document.documentElement.dataset.appLista = '1'
    }
    const bajar = screen === 'route' ? Promise.all([cargarRouteScreen(), cargarLogrosPorVisto(), cargarMomentos()]) : screen === 'destination' || screen === 'questionnaire' ? cargarTrazoFlow() : Promise.resolve()
    void bajar.then(ponerla, ponerla)
  }, [cargaHecha, screen])

  // (V97f, Eric) Con la app abierta y quieta se bajan POR DETRÁS (en reposo) los archivos de las 5 pestañas (RouteScreen: Hoy, Ruta, Días, Explorar y Reservas) y del formulario; el Perfil ya se baja solo en reposo (`precargarPerfil`). Son archivos de la app: 0 peticiones a Supabase.
  useEffect(() => {
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }
    const bajar = () => {
      void cargarRouteScreen().catch(() => undefined)
      void cargarTrazoFlow().catch(() => undefined)
    }
    if (w.requestIdleCallback) w.requestIdleCallback(bajar, { timeout: 3000 })
    else window.setTimeout(bajar, 1500)
  }, [])

  useEffect(() => {
    const sharedTrip = decodeTripFromUrl()
    if (sharedTrip) {
      // El enlace compartido ya lleva todo lo decidido en la fase de transporte — se restaura
      // tal cual, sin volver a clasificar el destino ni volver a preguntar nada.
      setDestination(sharedTrip.destination)
      updateAnswers(sharedTrip.answers)
      setArchetype(
        sharedTrip.transportContext.archetype,
        sharedTrip.transportContext.is_region,
        undefined,
        sharedTrip.transportContext.pase_dominante,
        sharedTrip.transportContext.vehiculo_altamente_recomendado,
      )
      setTransportOption(sharedTrip.transportContext.transport_option)
      setVehicleOwnership(sharedTrip.transportContext.vehicle_ownership)
      setTravelMode(sharedTrip.transportContext.travel_mode)
      setTravelPassConfirmed(sharedTrip.transportContext.travel_pass_confirmed)
      setScreen('loading')
    }
  }, [])

  return (
    <Layout>
      <PiezaSegura nombre="TripSync">
        <TripSync />
      </PiezaSegura>
      <PiezaSegura nombre="PuertaDeCuenta">
        <PuertaDeCuenta />
      </PiezaSegura>
      <PiezaSegura nombre="UnirseHost">
        <UnirseHost />
      </PiezaSegura>
      <PiezaSegura nombre="CompartidoHost">
        <CompartidoHost />
      </PiezaSegura>
      <PiezaSegura nombre="PagoHost">
        <PagoHost />
      </PiezaSegura>
      <PiezaSegura nombre="ListaDelPaseHost">
        <ListaDelPaseHost />
      </PiezaSegura>
      <PiezaSegura nombre="SinPasePrueba">
        <SinPasePrueba />
      </PiezaSegura>
      <PiezaSegura nombre="CuentanosHost">
        <CuentanosHost />
      </PiezaSegura>
      {/* (V28b) El botón flotante «Cuéntanos» ya no es de toda la app: sale junto a la cámara y el trofeo, dentro del viaje (RouteScreen). La hoja (CuentanosHost) sigue aquí. */}
      <PiezaSegura nombre="PropuestaHost">
        <PropuestaHost />
      </PiezaSegura>
      <PiezaSegura nombre="AvisosHost">
        <AvisosHost />
      </PiezaSegura>
      <PiezaSegura nombre="GastosCompartidosHost">
        <GastosCompartidosHost />
      </PiezaSegura>
      <PiezaSegura nombre="ModoCuentasHost">
        <ModoCuentasHost />
      </PiezaSegura>
      <PiezaSegura nombre="AjustesHosts">
        <AjustesHosts />
      </PiezaSegura>
      <PiezaSegura nombre="VistosPorPersona">
        <VistosPorPersona />
      </PiezaSegura>
      <PiezaSegura nombre="LogrosPorVisto">
        <LogrosPorVisto />
      </PiezaSegura>
      <AvisoDeVersionNueva />
      <AvisoDeCierreAlAnadir />
      <PiezaSegura nombre="MomentosHost" reintentable alReintentar={reintentarLogros} alFallar={soltarLaFilaDeLogros}>
        <MomentosHost />
      </PiezaSegura>
      <PiezaSegura nombre="PantallasHost" reintentable alReintentar={reintentarLogros}>
        <PantallasHost />
      </PiezaSegura>
      <PiezaSegura nombre="MapaDeLogrosHost" reintentable alReintentar={reintentarLogros}>
        <MapaDeLogrosHost />
      </PiezaSegura>
      <PiezaSegura nombre="PrimeraVezArranque">
        <PrimeraVezArranque />
      </PiezaSegura>
      <PiezaSegura nombre="AvisoInstalar">
        <AvisoInstalar />
      </PiezaSegura>
      <PiezaSegura nombre="EliminarViajeHost">
        <EliminarViajeHost />
      </PiezaSegura>
      <PiezaSegura nombre="JuntarViajeHost">
        <JuntarViajeHost />
      </PiezaSegura>
      <PiezaSegura nombre="PrecioVuela">
        <PrecioVuela />
      </PiezaSegura>
      <PiezaSegura nombre="FotoVuela">
        <FotoVuela />
      </PiezaSegura>
      <PiezaSegura nombre="CampaignLinks">
        <CampaignLinks />
      </PiezaSegura>
      <PiezaSegura nombre="RehacerRuta">
        <RehacerRuta />
      </PiezaSegura>
      <PiezaSegura nombre="HojaResumenVuelo">
        <HojaResumenVuelo />
      </PiezaSegura>
      <PiezaSegura nombre="AvisosDeVueloWatcher">
        <AvisosDeVueloWatcher />
      </PiezaSegura>
      <AnimatePresence mode="wait">
        {/* Formulario de creación de viaje (diseño "Trazo App"): sustituye a LandingScreen + Questionnaire. */}
        {/* (Tanda 10N §5: con un enlace de invitación en marcha NO sale «Crear viaje», ni al abrirlo ni al tocar [Unirme].) */}
        {(screen === 'destination' || screen === 'questionnaire') && !invitacionEnMarcha && !cargaHecha && <CargandoApp key="cargando-app" />}
        {(screen === 'destination' || screen === 'questionnaire') && !invitacionEnMarcha && cargaHecha && (
          <Suspense key="trazo" fallback={<CargandoApp />}>
            <TrazoFlow key={vezDeCrear} />
          </Suspense>
        )}
        {screen === 'loading' && (
          <Suspense key="loading" fallback={<Cargando />}>
            <PreparandoViajeContainer />
          </Suspense>
        )}
        {screen === 'route' && (
          <Suspense key="route" fallback={<Cargando />}>
            <RouteScreen />
          </Suspense>
        )}
        {screen === 'devQuickRoute' && import.meta.env.DEV && (
          <Suspense key="dev" fallback={<Cargando />}>
            <DevQuickRouteScreen />
          </Suspense>
        )}
      </AnimatePresence>
    </Layout>
  )
}

export default App
