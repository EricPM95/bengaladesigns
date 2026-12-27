import { useEffect, useRef } from 'react'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { bootstrapTraveler, loadAllTrips, saveTrip, viajeEntero, type TripPayload } from '../../lib/tripPersistence'
import { supabase } from '../../lib/supabaseClient'
import { getTodayTripContext, getTodayTripStatus } from '../../lib/todayMode'
import { todayIso } from '../../lib/dateRange'
import { demoActivo } from '../../lib/logros'
import { dondeAbrir } from '../../lib/dondeAbrir'
import { leerFranjaDeUnion } from '../../lib/franjaDeUnion'
import { proponerJuntarSiHaceFalta } from '../../lib/juntarViaje'
import { usePerfilUi } from '../../store/usePerfilUi'
import { olvidarViajeAAbrir, viajeAAbrir } from '../../lib/invitaciones'
import { esEcoRemoto, nadieHaTocadoDesdeQueLlego } from '../../lib/viajeEnDirecto'
import { cuentasActivas, esFalloDeServidor, hayRespaldoDeSesion } from '../../lib/cuentas'
import { limpiarPropuestasHuerfanas } from '../../lib/propuestasHuerfanas'
import { sinCopiaOriginal } from '../../lib/copiaOriginal'
import { apuntarViajeEnLaLista, refrescarListaDeViajes } from '../../lib/listaDeViajes'

const SAVE_DEBOUNCE_MS = 1500

/** Instantánea del estado a persistir, leída siempre "en caliente" vía `.getState()` — no depende de closures de ningún efecto, así el mismo intento sirve tanto al debounce normal como al reintento por reconexión. */
export function buildTripPayload(): TripPayload | null {
  const state = useRouteStore.getState()
  if (!state.route) return null
  return {
    route: sinCopiaOriginal(state.route), // (V37) la copia original no se sube ni va a la caché de HOY
    bookings: {
      accommodationSelections: state.accommodationSelections,
      transportBookings: state.transportBookings,
      insuranceBooking: state.insuranceBooking,
      n26Added: state.n26Added,
      rentalVehicleBooking: state.rentalVehicleBooking,
      otrosCoches: state.otrosCoches,
      esimSelections: state.esimSelections,
      esimPrecios: state.esimPrecios,
      dondeComprado: state.dondeComprado,
      reservations: state.reservations,
      campaignCode: state.campaignCode,
      sales: state.sales,
    },
    wishlist: state.wishlist,
    uiState: { mode: state.mode, activeDayId: state.activeDayId },
    generationState: null,
  }
}

async function attemptSave(travelerId: string) {
  // El modo de pruebas (`?logrosDemo=1`, solo en desarrollo) usa viajes de mentira (`demo-viaje` no es un identificador de verdad): no se guarda nada y no sale «Cambios sin guardar» en las capturas.
  if (demoActivo()) return
  const payload = buildTripPayload()
  if (!payload) return
  // (Tanda 10N §10) Lo que acaba de llegar en directo de otra persona del viaje no se vuelve a guardar como si fuera nuestro.
  if (esEcoRemoto(payload.route)) return
  // (V127c §1) Ni nada que la app haya cambiado sola después: este móvil solo ha recibido.
  if (nadieHaTocadoDesdeQueLlego()) return
  // (V127c §1) Un cambio de fechas se guarda ENTERO, cuando la ruta ya está rehecha (antes salían dos guardados y el primero, a medias).
  if (useRouteStore.getState().rehaciendoRuta) return
  useSyncStore.getState().setStatus('saving')
  try {
    const tripId = useSyncStore.getState().activeTripId
    const savedId = await saveTrip(travelerId, tripId, payload)
    // Primer guardado de un viaje nuevo (insert) — a partir de ahora los siguientes guardados
    // actualizan esta misma fila en vez de crear una nueva cada vez.
    if (!tripId) useSyncStore.getState().setActiveTripId(savedId)
    // (V41 §4) El viaje recién guardado (o puesto al día) entra en «Mis viajes» al momento, sin descargar nada: antes solo salía mientras estaba abierto y desaparecía al abrir otro.
    apuntarViajeEnLaLista(savedId, payload)
    useSyncStore.getState().setStatus('saved')
  } catch (err) {
    useSyncStore.getState().setError(err instanceof Error ? err.message : 'No se pudo guardar el viaje.')
  }
}

/**
 * Componente invisible (sin salida visual propia), montado una vez en App.tsx — arranca la sesión
 * anónima y carga TODOS los viajes guardados al abrir la app, decidiendo dónde aterrizar: si algún
 * viaje tiene una generación a medias, la retoma; si no, si algún viaje tiene la fecha de hoy dentro
 * de su rango, lo abre directo en Modo Hoy; si hay 1+ viajes pero ninguno de los dos casos
 * anteriores, muestra "Mis viajes"; con 0 viajes, se queda en la pantalla de destino de siempre.
 * También guarda automáticamente con debounce cada cambio relevante del viaje activo. Sin Supabase
 * configurado (`supabase` null), no hace nada — la app sigue funcionando enteramente en memoria.
 *
 * El guardado no se activa hasta que `hydratedRef` está a true (carga inicial ya resuelta) — evita
 * que el primer render, con el store todavía vacío, sobrescriba un viaje ya guardado con
 * `route: null` antes de que dé tiempo a cargarlo.
 */
export function TripSync() {
  const hydrateTrip = useRouteStore((state) => state.hydrateTrip)
  const setDestination = useRouteStore((state) => state.setDestination)
  const setScreen = useRouteStore((state) => state.setScreen)
  const route = useRouteStore((state) => state.route)
  const accommodationSelections = useRouteStore((state) => state.accommodationSelections)
  const transportBookings = useRouteStore((state) => state.transportBookings)
  const insuranceBooking = useRouteStore((state) => state.insuranceBooking)
  const n26Added = useRouteStore((state) => state.n26Added)
  const rentalVehicleBooking = useRouteStore((state) => state.rentalVehicleBooking)
  const otrosCoches = useRouteStore((state) => state.otrosCoches)
  const esimSelections = useRouteStore((state) => state.esimSelections)
  const esimPrecios = useRouteStore((state) => state.esimPrecios)
  const dondeComprado = useRouteStore((state) => state.dondeComprado)
  const reservations = useRouteStore((state) => state.reservations)
  const campaignCode = useRouteStore((state) => state.campaignCode)
  const sales = useRouteStore((state) => state.sales)
  const wishlist = useRouteStore((state) => state.wishlist)
  const travelerId = useSyncStore((state) => state.travelerId)

  const hydratedRef = useRef(false)
  /** (HOY1, apartado 9) Se abrió sin internet con lo que HOY había guardado en el móvil: al volver la conexión se reconecta con la nube y se sube lo hecho mientras tanto. */
  const abiertoSinRedRef = useRef(false)

  /** (HOY1, apartado 9) Sin conexión: abre el viaje de hoy con la copia que HOY guardó en el móvil (ver `lib/sinConexion.ts`). Devuelve si lo consiguió. */
  const abrirDesdeElMovil = async (): Promise<boolean> => {
    // (V1) Con un tope de 4 s: si la lectura del móvil se cuelga, se sigue como si no hubiera copia (no se deja la app en el logo para siempre).
    return Promise.race([abrirDesdeElMovilSinTope(), new Promise<boolean>((resolver) => window.setTimeout(() => resolver(false), 4000))])
  }
  const abrirDesdeElMovilSinTope = async (): Promise<boolean> => {
    try {
      if (useRouteStore.getState().screen !== 'destination') return false
      const { leerLoDeHoy } = await import('../../lib/sinConexion')
      const guardado = await leerLoDeHoy(todayIso())
      if (!guardado) return false
      useSyncStore.getState().setActiveTripId(guardado.id)
      hydrateTrip(guardado.payload)
      useRouteStore.getState().setMode('today')
      abiertoSinRedRef.current = true
      return true
    } catch {
      return false
    }
  }

  /** (V1b) Sin red o con el servidor caído: «Mis viajes» sigue con la lista guardada en el móvil (ningún viaje desaparece). */
  const ponerListaDelMovil = async (): Promise<void> => {
    try {
      if (useSyncStore.getState().savedTrips) return
      const { leerListaDeViajes } = await import('../../lib/sinConexion')
      const lista = await Promise.race([leerListaDeViajes(), new Promise<null>((resolver) => window.setTimeout(() => resolver(null), 3000))])
      if (lista && lista.length > 0 && !useSyncStore.getState().savedTrips) useSyncStore.getState().setSavedTrips(lista)
    } catch {
      /* sin lista guardada */
    }
  }

  // (V41 §4) Al volver a la app tras un rato (5 min o más en segundo plano), con la pantalla visible, la lista de «Mis viajes» se vuelve a pedir (una sola petición ligera, como mucho cada 5 minutos; ver lib/listaDeViajes.ts).
  useEffect(() => {
    let oculta: number | null = null
    const alCambiar = () => {
      if (document.visibilityState === 'hidden') oculta = Date.now()
      else if (oculta !== null && Date.now() - oculta >= 5 * 60 * 1000) {
        oculta = null
        void refrescarListaDeViajes()
      }
    }
    document.addEventListener('visibilitychange', alCambiar)
    return () => document.removeEventListener('visibilitychange', alCambiar)
  }, [])

  useEffect(() => {
    // Sin Supabase, o en el modo de pruebas (`?logrosDemo=1`, solo desarrollo): sin guardado en la nube. (Con el Supabase de verdad y sin la migración 0024, leer los viajes falla y salía «Cambios sin guardar» en las capturas.)
    if (!supabase || demoActivo()) {
      useSyncStore.getState().setStatus('disabled')
      useSyncStore.getState().setCargaInicialHecha(true)
      return
    }

    let cancelled = false
    let reintento: number | undefined
    const arrancar = async (): Promise<void> => {
      try {
        // (HOY1, apartado 9) Sin red desde el principio: no se espera al servidor, se abre con lo guardado en el móvil.
        if (typeof navigator !== 'undefined' && navigator.onLine === false && (await abrirDesdeElMovil())) {
          if (cancelled) return
          void ponerListaDelMovil()
          hydratedRef.current = true
          useSyncStore.getState().setStatus('idle')
          useSyncStore.getState().setCargaInicialHecha(true)
          return
        }
        const id = await bootstrapTraveler()
        if (cancelled) return
        useSyncStore.getState().setTravelerId(id)

        // (Tanda 10F) Si la app se cerró durante el plazo de [Deshacer] de un viaje eliminado, se borra ahora, antes de cargar la lista (así ni sale ni se abre solo).
        await import('../../lib/eliminarViaje').then((m) => m.procesarPendienteAlAbrir()).catch(() => false)
        if (cancelled) return
        const trips = await loadAllTrips(id)
        if (cancelled) return
        useSyncStore.getState().setSavedTrips(trips)
        // (V127c §2) Tenía viajes y ya no (se borró con la app cerrada): al Perfil, no a crear uno.
        try {
          if (trips.length > 0) localStorage.setItem('jutrip:tenia-viajes', '1')
          else if (localStorage.getItem('jutrip:tenia-viajes')) {
            localStorage.removeItem('jutrip:tenia-viajes')
            usePerfilUi.getState().abrir()
          }
        } catch {
          /* sin almacenamiento */
        }
        // (V1b) La lista (ligera) se guarda en el móvil para verla sin red.
        void import('../../lib/sinConexion').then((m) => m.guardarListaDeViajes(trips)).catch(() => undefined)
        // (Tanda 10N3 §2.3) La propuesta sin enviar de un viaje que ya no se ve (te quitaron, o saliste) se borra de este móvil.
        if (cuentasActivas()) limpiarPropuestasHuerfanas(trips.map((trip) => trip.id))

        // (Tanda 10N §5) Quien acaba de unirse a un viaje, o vuelve a abrir un enlace del que ya es parte, va DIRECTO a ese viaje.
        const pedido = viajeAAbrir()
        const delEnlace = pedido ? (trips.find((trip) => trip.id === pedido && !trip.generationState) ?? null) : null
        if (pedido) olvidarViajeAAbrir()

        // Si mientras cargaba ya se puso en marcha otro flujo (p. ej. un enlace de viaje
        // compartido, ver decodeTripFromUrl en App.tsx), no lo pisamos con lo guardado.
        if (useRouteStore.getState().screen === 'destination') {
          const donde = dondeAbrir(
            trips,
            (trip) => !trip.generationState && Boolean(getTodayTripContext(trip.route)),
            (trip) => {
              const fase = getTodayTripStatus(trip.route)
              return fase ? { inicio: fase.startIso, fin: fase.endIso } : null
            },
            todayIso(),
          )
          const resumable = donde.tipo === 'reanudar' ? donde.viaje : null
          const todayTrip = donde.tipo === 'hoy' ? donde.viaje : null

          if (delEnlace) {
            useSyncStore.getState().setActiveTripId(delEnlace.id)
            hydrateTrip(await viajeEntero(delEnlace)) // (V1b) la lista es ligera: el viaje que se abre se pide entero
            useRouteStore.getState().setMode('route')
            useRouteStore.getState().setActiveDayId(null)
            // (V17) Acabas de unirte y ya tenías un viaje propio al mismo destino con días que se pisan: «¿Lo juntamos?»
            const franja = leerFranjaDeUnion()
            if (franja && !franja.yaEstaba) proponerJuntarSiHaceFalta(delEnlace.id, franja.invitador)
          } else if (resumable && resumable.generationState) {
            // Generación a medias — retomarla en vez de abrir la ruta directamente (que aún no
            // existe completa). PreparandoViajeContainer (App.tsx) consume pendingResume y continúa
            // exactamente donde se dejó, sin repetir llamadas ya hechas.
            useSyncStore.getState().setActiveTripId(resumable.id)
            setDestination(resumable.generationState.params.destination)
            useSyncStore.getState().setPendingResume(resumable.generationState)
            setScreen('loading')
          } else if (todayTrip) {
            useSyncStore.getState().setActiveTripId(todayTrip.id)
            hydrateTrip(await viajeEntero(todayTrip))
            // (Tanda 10G: si hoy es un día del viaje, al abrir la app sale HOY, aunque antes estuvieras en otra pestaña.)
            useRouteStore.getState().setMode('today')
          } else if (donde.tipo === 'ruta') {
            // (Tanda 10K: el viaje POR DELANTE más cercano en fecha, en RUTA y sin día elegido; sin fechas cuenta como por delante: el último que tocó.)
            useSyncStore.getState().setActiveTripId(donde.viaje.id)
            hydrateTrip(await viajeEntero(donde.viaje))
            useRouteStore.getState().setMode(donde.modo)
            useRouteStore.getState().setActiveDayId(null)
          } else if (donde.tipo === 'misViajes') {
            // (V17) Todos sus viajes ya pasaron: se abre el PERFIL (Mis viajes; V41: sin botón de crear, están el globo y el +), sobre el último viaje que tocó.
            // La pantalla vieja «Mis viajes» ya no existe: nadie la ve.
            useSyncStore.getState().setActiveTripId(trips[0].id)
            hydrateTrip(await viajeEntero(trips[0]))
            useRouteStore.getState().setMode('route')
            useRouteStore.getState().setActiveDayId(null)
            usePerfilUi.getState().abrir()
          // (V102a) Sin ningún viaje, quien decide si sale la bienvenida o el Perfil es PrimeraVezArranque: antes se abría aquí el Perfil y se colaba un instante.
          }
        }

        hydratedRef.current = true
        useSyncStore.getState().setSinServidor(false)
        useSyncStore.getState().setStatus('idle')
        useSyncStore.getState().setCargaInicialHecha(true) // (10S10 §8) ya se sabe si hay viaje: se quita la pantalla de carga
      } catch (err) {
        if (cancelled) return
        // (V1, 15-nov) El servidor no contesta (tiempo de espera, «upstream request timeout», sin red): NO se enseña el formulario de crear viaje a quien ya tiene cuenta, ni se cierra su sesión. Se enseña lo guardado en el móvil (HOY de hoy) con «No llegamos al servidor…» y se reintenta sola cada 20 s.
        const sinServidor = esFalloDeServidor(err)
        void ponerListaDelMovil()
        if (sinServidor) {
          useSyncStore.getState().setSinServidor(true)
          reintento = window.setTimeout(() => void arrancar(), 20000)
        }
        // (HOY1, apartado 9) La nube no responde (sin cobertura): HOY se abre con la copia del móvil, si la hay.
        if (await abrirDesdeElMovil()) {
          if (cancelled) return
          hydratedRef.current = true
          useSyncStore.getState().setStatus('idle')
          useSyncStore.getState().setCargaInicialHecha(true)
          return
        }
        // Sin copia en el móvil y con cuenta (o respaldo de una): se queda el logo y se reintenta; el formulario solo sale a quien no tiene cuenta (o si el fallo no es del servidor).
        if (sinServidor && hayRespaldoDeSesion()) {
          useSyncStore.getState().setStatus('idle')
          return
        }
        olvidarViajeAAbrir()
        useSyncStore.getState().setError(err instanceof Error ? err.message : 'No se pudo conectar con el guardado en la nube.')
        // La carga inicial falló, pero seguimos permitiendo guardar en memoria hacia adelante —
        // reintentos posteriores (reconexión) pueden aún recuperar el guardado en la nube.
        hydratedRef.current = true
        useSyncStore.getState().setCargaInicialHecha(true)
      }
    }
    void arrancar()

    return () => {
      cancelled = true
      if (reintento) window.clearTimeout(reintento)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!supabase || !travelerId || !hydratedRef.current || !route) return
    const timeout = setTimeout(() => attemptSave(travelerId), SAVE_DEBOUNCE_MS)
    return () => clearTimeout(timeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelerId, route, accommodationSelections, transportBookings, insuranceBooking, n26Added, rentalVehicleBooking, otrosCoches, esimSelections, esimPrecios, dondeComprado, reservations, campaignCode, sales, wishlist])

  // (V26) Abrir una pestaña o un día NO guarda nada: cualquier guardado en la nube hace que Realtime mande la fila entera (ruta incluida) a todos los móviles. La pestaña y el día viajan con el siguiente cambio real.

  // Si el viajero acaba creando OTRO viaje, ya no hay a dónde volver desde el formulario.
  useEffect(
    () =>
      useRouteStore.subscribe((state) => {
        const resume = useSyncStore.getState().resumeTrip
        if (resume && state.route && state.route.createdAt !== resume.payload.route.createdAt) useSyncStore.getState().setResumeTrip(null)
      }),
    [],
  )

  useEffect(() => {
    const retry = () => {
      const { status, travelerId: id } = useSyncStore.getState()
      if (status === 'error' && id) attemptSave(id)
    }
    // (HOY1, apartado 9) Volvió la conexión tras abrir sin red: se reconecta (con `travelerId` puesto, el guardado de siempre sube lo hecho mientras tanto).
    const reconectar = () => {
      if (!abiertoSinRedRef.current || useSyncStore.getState().travelerId) return
      void bootstrapTraveler()
        .then((id) => {
          useSyncStore.getState().setTravelerId(id)
          abiertoSinRedRef.current = false
          useSyncStore.getState().setSinServidor(false)
          return loadAllTrips(id)
        })
        .then((trips) => {
          useSyncStore.getState().setSavedTrips(trips)
          void import('../../lib/sinConexion').then((m) => m.guardarListaDeViajes(trips)).catch(() => undefined)
        })
        .catch(() => undefined)
    }
    window.addEventListener('online', retry)
    window.addEventListener('online', reconectar)
    // (V1) Abierta con la copia del móvil porque el servidor no contestaba: se vuelve a llamar cada 20 s hasta que conteste.
    const reloj = window.setInterval(() => {
      if (abiertoSinRedRef.current && useSyncStore.getState().sinServidor) reconectar()
    }, 20000)
    return () => {
      window.clearInterval(reloj)
      window.removeEventListener('online', retry)
      window.removeEventListener('online', reconectar)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}
