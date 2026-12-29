import { HojaPapelDiceOtra } from '../../ui/HojaPapelDiceOtra'
import { seasonCardPending } from '../../../lib/seasonCard'
import { Suspense, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { lazyReintentable } from '../../../lib/cargaSegura'
import { demoActivo, llamar, logrosActivos } from '../../../lib/logros'
import type { Momento } from '../../../lib/logros'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { usePasePintable } from '../../../lib/pago'
import { getTodayTripContext } from '../../../lib/todayMode'
import { useCuenta } from '../../cuenta/useCuenta'
import { ExpHost } from './ExpHost'
import { AvisoDeFalloAlGuardar } from '../../ui/AvisoDeFalloAlGuardar'
import { AvisoDeLaReserva } from '../../ui/AvisoDeLaReserva'
import type { PantallaDeMomentos } from './fila'
import { abrirElResumenDeUnDia, alAbrirElResumenSolo, claveDelResumen, diaCompleto, diaPendienteDeResumen } from './resumenDelDia'
import { CLAVE_DEL_CIERRE, sinVerDelDia } from '../../../lib/cierreDelDia'
import { yaDicho } from '../../../lib/avisosUnaVez'
import { useEliminarViaje } from '../../../lib/eliminarViaje'
import { resumenSePrepara } from '../../../lib/cierreDelViaje'
import { viajesConPendientes } from '../../../lib/logrosDeViajero'
import { hay, resumenYaSalio, viajeCerrado } from '../../../lib/marcasDeCierre'
import { abrirElResumenUnaVez } from '../../../lib/cierreDelViaje'
import { diasDesdeElFin, tocaElLibro, tocaElResumen } from '../../../lib/finDelViaje'
import { libroYaVisto } from '../../../lib/libroDeViaje'
import { claveColeccionVista } from '../../../lib/coleccionCrece'
import { claveRecompensasVista } from './recompensas'
import { viajeAcabado } from '../../../../shared/logros/kilometros.js'
import { todayIso } from '../../../lib/dateRange'
import { useMomentosUI } from './useMomentosUI'
import { alComprarElPase, alFinalDelDia, SEGUNDOS_TRAS_COMPRAR, trasReclamar } from './exclusivosAlFinal'
import { puedenSalir, tomarExclusivos } from '../../../lib/exclusivosDelViaje'

/**
 * EL ANFITRIÓN DE LOS MOMENTOS (Tanda 8B). Lo único de los momentos que va en el paquete de la app al abrir: es pequeño y todo lo demás se carga al hacer falta.
 *   - Lee lo que cae en `useLogrosStore.momentos` y, cuando le toca, lo enseña con el reproductor.
 *   - Monta también el resumen del día y del viaje, «Compartir», la hoja sencilla de logros y «Hoy empiezas a ganar logros».
 * Con los logros apagados no monta nada.
 * DE UNO EN UNO (V3, regla de Eric, para todos los destinos): nada de esto sale si hay otra cosa en pantalla. Cada pantalla pide su turno en la fila (`fila.ts`, guardada en
 * `useMomentosUI.fila`) y solo se enseña cuando le toca; al cerrarse la que había, sale la siguiente que esperaba. «Compartir» y la hoja del Visto los abre la persona encima de lo
 * que mira: mientras estén abiertos, no sale nada de la fila.
 */
const Reproductor = lazyReintentable(() => import('./Reproductor'))
const ResumenDia = lazyReintentable(() => import('./ResumenDia').then((m) => ({ default: m.ResumenDia })))
const ResumenViaje = lazyReintentable(() => import('./ResumenViaje'))
const Compartir = lazyReintentable(() => import('./Compartir'))
const HojaLogros = lazyReintentable(() => import('./HojaLogros'))
const PrimerDia = lazyReintentable(() => import('./PrimerDia'))
const DestinoNuevo = lazyReintentable(() => import('./DestinoNuevo'))
const VueltaDelViaje = lazyReintentable(() => import('./VueltaDelViaje'))
const LogrosDeViajero = lazyReintentable(() => import('./LogrosDeViajero'))
const RecompensasTeEsperan = lazyReintentable(() => import('./RecompensasTeEsperan'))
const NivelDeViaje = lazyReintentable(() => import('./NivelDeViaje'))
const PantallaSello = lazyReintentable(() => import('../sello/PantallaSello'))
const GuardadosEsperando = lazyReintentable(() => import('./GuardadosEsperando'))
const VentanaDelLibro = lazyReintentable(() => import('../../libro/VentanaDelLibro'))

export function MomentosHost() {
  if (!logrosActivos()) return null
  return <Encendido />
}

/** Pide su turno mientras `quiere` y lo suelta cuando deja de querer; devuelve si le toca ahora (la pantalla solo se enseña entonces). */
function useTurno(k: PantallaDeMomentos, quiere: boolean): boolean {
  useEffect(() => {
    if (quiere) useMomentosUI.getState().pedir(k)
    else useMomentosUI.getState().soltar(k)
  }, [k, quiere])
  const toca = useMomentosUI((s) => s.fila.mostrando === k)
  return toca && quiere
}

function Encendido() {
  const cuenta = useCuenta()
  const idSincronizado = useSyncStore((s) => s.activeTripId)
  const idDeLaRuta = useRouteStore((s) => s.route?.id ?? null)
  // (En el modo demo de desarrollo no hay Supabase: el viaje es el de la ruta abierta; igual que `LogrosPorVisto`.)
  const tripId = idSincronizado ?? (demoActivo() ? idDeLaRuta : null)
  const hayMomentos = useLogrosStore((s) => s.momentos.length > 0)
  const ronda = useMomentosUI((s) => s.ronda)
  const rondaExp = useMomentosUI((s) => s.rondaExp)
  const mostrando = useMomentosUI((s) => s.fila.mostrando)
  const resumenDia = useMomentosUI((s) => s.resumenDia)
  const resumenDe = useMomentosUI((s) => s.resumenDe)
  const resumenViaje = useMomentosUI((s) => s.resumenViaje)
  const compartir = useMomentosUI((s) => s.compartir)
  const hojaLogros = useMomentosUI((s) => s.hojaLogros)
  const primerDia = useMomentosUI((s) => s.primerDia)
  const destinosNuevos = useMomentosUI((s) => s.destinosNuevos !== null)
  const vueltaViaje = useMomentosUI((s) => s.vueltaViaje)
  const logrosViajero = useMomentosUI((s) => s.logrosDeViajero)
  const recompensas = useMomentosUI((s) => s.recompensas)
  const nivelesViaje = useMomentosUI((s) => s.nivelesViaje)
  const expViaje = useMomentosUI((s) => s.expViaje)
  const libro = useMomentosUI((s) => s.libro)
  const exclusivosPide = useMomentosUI((s) => s.exclusivosPide)
  const exclusivosAhora = useMomentosUI((s) => s.exclusivosAhora)
  const ui = useMomentosUI
  // (V63 §5) Al cambiar de viaje (por ejemplo, al eliminar el que estaba abierto y pasar al siguiente) no se comprueba «el resumen que quedó sin enseñar»: eso es solo al abrir la app.
  const viajePrevio = useRef<string | null>(null)

  // Solo en desarrollo: las pruebas de los momentos (window.__momentos).
  useEffect(() => {
    if (import.meta.env.DEV) void import('./demoMomentos')
  }, [])

  // Las sorpresas piden su turno en la fila (esperan a que se cierre lo que haya; si llegan más mientras se enseñan, esperan a la siguiente ronda).
  useEffect(() => {
    if (!hayMomentos || ronda) return undefined
    // Un momento de espera: lo del [Visto] y lo de la foto llegan en dos respuestas casi juntas y salen en la misma ronda.
    const h = window.setTimeout(() => {
      if (useLogrosStore.getState().momentos.length > 0 && !ui.getState().ronda) ui.getState().pedir('ronda')
    }, 900)
    return () => window.clearTimeout(h)
  }, [hayMomentos, ronda, ui])
  // Cuando le toca a la ronda, se cogen las sorpresas que haya y empieza; si no queda ninguna, se suelta el turno.
  useEffect(() => {
    if (mostrando !== 'ronda' || ronda) return
    const nuevos = useLogrosStore.getState().tomarMomentos()
    // (V3) La EXP ganada va como una línea dentro de la primera pantalla (no como un cartel aparte).
    if (nuevos.length > 0) ui.getState().empezarRonda(nuevos, useLogrosStore.getState().tomarExp())
    else ui.getState().soltar('ronda')
  }, [mostrando, ronda, ui])

  // El resumen del día, UNA vez al final de cada día (V3): al marcar o SALTAR la última parada, o, si el día acaba sin marcarla, la primera vez que se abre la app esa noche o al día siguiente.
  // Las sorpresas que haya salen antes (el resumen espera su turno en la fila). Nunca tras cada foto.
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || !tripId) return undefined
    const yaSalio = (iso: string) => {
      try {
        return window.localStorage.getItem(claveDelResumen(tripId, iso)) === 'si'
      } catch {
        return false
      }
    }
    const abrir = (iso: string, manana = false) => {
      abrirElResumenDeUnDia(tripId, iso, manana, (de) => ui.getState().abrirResumenDia(de))
    }
    // (V59) Con sitios sin ver, la hoja de cierre de HOY sale antes («Por hoy ya está» / «Ayer te quedaron…»); el resumen sale al cerrarla, no antes.
    const esperaLaHoja = (iso: string, dia: NonNullable<ReturnType<typeof useRouteStore.getState>['route']>['days'][number]) => {
      const ruta = useRouteStore.getState().route
      return Boolean(ruta) && !dia.isReturnLeg && sinVerDelDia(dia).length > 0 && !yaDicho((ruta as { id: string }).id, iso, CLAVE_DEL_CIERRE)
    }
    const hoyDe = (route: NonNullable<ReturnType<typeof useRouteStore.getState>['route']>) => getTodayTripContext(route, useRouteStore.getState().dev_simulated_today_iso ?? undefined)
    // Al abrir la app (con el viaje ya cargado): ¿quedó el resumen de anoche o de ayer sin enseñar?
    const cambioDeViaje = viajePrevio.current !== null && viajePrevio.current !== tripId
    viajePrevio.current = tripId
    let comprobadoAlAbrir = cambioDeViaje
    const alAbrir = () => {
      const route = useRouteStore.getState().route
      if (comprobadoAlAbrir || !route || !route.answers.dateRange?.start) return
      comprobadoAlAbrir = true
      const simulado = useRouteStore.getState().dev_simulated_today_iso
      const ahora = new Date()
      const hoyIso = simulado ?? `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`
      const hora = simulado ? 23 : ahora.getHours()
      const pendiente = diaPendienteDeResumen(route, hoyIso, hora, yaSalio, esperaLaHoja)
      if (pendiente) abrir(pendiente, pendiente < hoyIso)
    }
    alAbrir()
    return useRouteStore.subscribe((estado, previo) => {
      alAbrir()
      const hoy = estado.route ? hoyDe(estado.route) : null
      if (!hoy || !estado.route || !diaCompleto(estado.route, hoy.dateIso)) return
      // (V63 §5) Solo cuenta que el día se COMPLETE dentro del mismo viaje: si lo que cambia es el viaje (eliminar uno, abrir otro), nunca sale el resumen; ni mientras se elimina un viaje.
      if (!previo.route || previo.route.id !== estado.route.id || useEliminarViaje.getState().pendiente) return
      if (previo.route && diaCompleto(previo.route, hoy.dateIso)) return
      if (!yaSalio(hoy.dateIso)) abrir(hoy.dateIso)
    })
  }, [cuenta.tipo, tripId, ui])

  // «Tu primer día en …» (V86i): una vez por VIAJE (apuntado dentro del viaje, `route.primerDiaVisto`): al abrir cada viaje, si aún no salió en él, se comprueba si hoy es un día suyo.
  const idDeLaRutaAbierta = useRouteStore((s) => s.route?.id ?? null)
  const primerDiaVisto = useRouteStore((s) => Boolean(s.route?.primerDiaVisto))
  // (V113b) «Tu primer día» solo sale si ese día HOY está abierto: cuando llega la respuesta del pase (o cambia) se vuelve a mirar.
  const estadoDelPase = usePasePintable()
  // (V113b) Sin viaje abierto (se borró el último) «Tu primer día» nunca sale: si estaba pendiente, se quita.
  useEffect(() => {
    if (!idDeLaRutaAbierta && ui.getState().primerDia) ui.getState().ponerPrimerDia(false)
  }, [idDeLaRutaAbierta, ui])
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || !tripId || !idDeLaRutaAbierta || primerDiaVisto) return
    void import('./PrimerDia').then((m) => m.comprobarPrimerDia(tripId))
  }, [cuenta.tipo, tripId, idDeLaRutaAbierta, primerDiaVisto, estadoDelPase])

  // (V118b, Eric) La ventana «Hay un destino nuevo» (V91 §7) ya NO sale sola: los destinos nuevos se cuentan en redes. A quien pidió «Avísame» le llega un correo y la notificación (server/panel/destinos.js).

  // (V110a, V110d) «¡Tu colección crece!»: si al abrir la app el viaje abierto ya acabó, su resumen ya salió y esta pantalla aún no salió (la persona no llegó a verla), sale UNA vez. Lo mismo con los viajes que tengan logros de
  // viajero apartados. Si el resumen aún no ha salido, sale DESPUÉS de él (lo abre `cierreDelViaje`). Solo con cuenta. Sin consultas aquí: la pantalla hace la suya cuando sale.
  const rutaParaLogros = useRouteStore((s) => s.route)
  const estadoDelPaseAlAbrir = usePasePintable()
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || !rutaParaLogros) return
    const hoy = useRouteStore.getState().dev_simulated_today_iso ?? todayIso()
    const candidatos = new Set<string>([rutaParaLogros.id, ...viajesConPendientes()])
    for (const id of candidatos) {
      const ruta = id === rutaParaLogros.id ? rutaParaLogros : useSyncStore.getState().savedTrips?.find((v) => v.route.id === id)?.route
      if (ruta && !hay(claveColeccionVista(id)) && !resumenSePrepara(id) && !ui.getState().resumenViaje && resumenYaSalio(id) && viajeAcabado(ruta, hoy, viajeCerrado(id) || resumenYaSalio(id)) && estadoDelPaseAlAbrir !== 'sin') {
        ui.getState().abrirLogrosDeViajero(id)
        // (V113m) Sin pase, «Hasta N recompensas te esperan» sale detrás (la pantalla decide si hay pase y si queda algo; una vez por viaje).
        if (!hay(claveRecompensasVista(id))) ui.getState().abrirRecompensas(id)
        break
      }
    }
  }, [cuenta.tipo, rutaParaLogros, estadoDelPaseAlAbrir, ui])

  // (V117b §2 y §2b) El final del viaje: la primera vez que se abre la app pasada su hora (60 min después de la llegada; sin vuelta, al día siguiente) sale el resumen; 24 h después, la ventana del libro (una vez).
  // Solo del viaje abierto y en los 30 días de después. Se vuelve a mirar cada minuto y al volver a la app (solo con la pantalla a la vista). Sin consultas.
  const [reloj, setReloj] = useState(0)
  useEffect(() => {
    const mirar = () => document.visibilityState === 'visible' && setReloj((x) => x + 1)
    const h = window.setInterval(mirar, 60_000)
    document.addEventListener('visibilitychange', mirar)
    return () => {
      window.clearInterval(h)
      document.removeEventListener('visibilitychange', mirar)
    }
  }, [])
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || !rutaParaLogros || !logrosActivos()) return
    const simulado = useRouteStore.getState().dev_simulated_today_iso
    const dias = diasDesdeElFin(rutaParaLogros, simulado)
    if (dias === null || dias < 0 || dias > 30) return
    const id = rutaParaLogros.id
    if (!resumenYaSalio(id) && tocaElResumen(rutaParaLogros, simulado)) abrirElResumenUnaVez(id)
    if (tocaElLibro(rutaParaLogros, simulado) && !libroYaVisto(id)) ui.getState().abrirLibro(id)
  }, [cuenta.tipo, rutaParaLogros, reloj, ui])

  // (V113k) Los exclusivos, todos seguidos antes del resumen del día (o del viaje). Piden su turno cuando algo los pide (`exclusivosAlFinal.ts`); al tocarles, se cogen del móvil (salen UNA vez) y se enseñan con el reproductor de siempre.
  const tocaExclusivos = useTurno('exclusivos', exclusivosPide !== null)
  useEffect(() => {
    if (!tocaExclusivos || exclusivosAhora || !exclusivosPide) return
    const lista = tomarExclusivos(exclusivosPide.viaje, exclusivosPide.motivo === 'compra')
    if (lista.length > 0) ui.getState().empezarExclusivos(lista)
    else ui.getState().cerrarExclusivos()
  }, [tocaExclusivos, exclusivosAhora, exclusivosPide, ui])
  // Al salir el resumen del día POR SÍ SOLO, los exclusivos piden su turno (la fila los pone delante).
  useEffect(() => {
    alAbrirElResumenSolo(() => {
      alFinalDelDia()
    })
    return () => alAbrirElResumenSolo(null)
  }, [])
  // Con el pase comprado (o ya activo al abrir la app) y algo ganado SIN pase en un viaje donde ya se usó HOY: a los ${SEGUNDOS_TRAS_COMPRAR} s de volver a la app, con la pantalla a la vista.
  const viajeParaExclusivos = rutaParaLogros?.id ?? null
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || estadoDelPase !== 'con' || !viajeParaExclusivos) return undefined
    if (!puedenSalir(viajeParaExclusivos, 'compra', true)) return undefined
    const h = window.setTimeout(() => {
      if (document.visibilityState === 'visible') alComprarElPase(viajeParaExclusivos)
    }, SEGUNDOS_TRAS_COMPRAR * 1000)
    return () => window.clearTimeout(h)
  }, [cuenta.tipo, estadoDelPase, viajeParaExclusivos])

  const tocaResumenDia = useTurno('resumenDia', resumenDia)
  const tocaResumenViaje = useTurno('resumenViaje', resumenViaje)
  const tocaHoja = useTurno('hojaLogros', hojaLogros)
  // (V112a §1) «Tu primer día» va el ÚLTIMO: espera a que se cierre la tarjeta de las fiestas (Navidad…).
  // (V113c §4, Eric) Si coinciden «Tu primer día» y la pregunta de las 12:00 («Te queda medio día…»), PRIMERO la pregunta y después «Tu primer día» (que espera mientras la pregunta siga en pantalla).
  const hayPregunta = useLogrosStore((s) => Boolean(s.pregunta))
  const tocaPrimerDia = useTurno('primerDia', primerDia && Boolean(idDeLaRutaAbierta) && !hayPregunta && !(rutaParaLogros && seasonCardPending(rutaParaLogros)))
  const tocaDestinoNuevo = useTurno('destinoNuevo', destinosNuevos)
  const tocaVuelta = useTurno('vueltaViaje', vueltaViaje !== null)
  const tocaLogrosViajero = useTurno('logrosViajero', logrosViajero !== null)
  const tocaRecompensas = useTurno('recompensas', recompensas !== null)
  const sube = (k: 'resumen' | 'vuelta' | 'coleccion') => {
    const t = nivelesViaje[k]
    return Boolean(t && t.despues.nivel > t.antes.nivel)
  }
  const tocaNivelResumen = useTurno('nivelResumen', sube('resumen'))
  const tocaNivelVuelta = useTurno('nivelVuelta', sube('vuelta'))
  const tocaNivelColeccion = useTurno('nivelColeccion', sube('coleccion'))
  // La EXP sumada de la secuencia sale AL FINAL, sin repetir las subidas de nivel que ya se han visto.
  const tocaExpViaje = useTurno('expViaje', expViaje !== null)
  useEffect(() => {
    if (!tocaExpViaje || !expViaje) return
    const vista = sube('resumen') || sube('vuelta') || sube('coleccion') || Object.values(nivelesViaje).some((t) => t && t.despues.nivel > t.antes.nivel)
    useLogrosStore.setState({ exp: vista || expViaje.despues.nivel > expViaje.antes.nivel ? { ...expViaje, antes: expViaje.despues, sube_de_nivel: false } : expViaje })
    useMomentosUI.setState({ expViaje: null, nivelesViaje: {} })
  }, [tocaExpViaje])
  const tocaLibro = useTurno('libro', libro !== null)
  // (V117c §2) El sello del pasaporte, después del resumen.
  const sello = useMomentosUI((s) => s.sello)
  const tocaSello = useTurno('sello', sello !== null)
  // (V117c §3) Con el pase (comprado en los 30 días), lo guardado sin él sale de golpe. Cuándo: una vez por viaje, al verse con pase. Consultas: 1 llamada (una carga de la cuenta).
  const guardados = useMomentosUI((s) => s.guardados)
  const tocaGuardados = useTurno('guardados', guardados !== null)
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || estadoDelPase !== 'con' || !viajeParaExclusivos) return
    const clave = `trazo:guardados:${viajeParaExclusivos}`
    try {
      if (localStorage.getItem(clave)) return
    } catch {
      return
    }
    void llamar<{ ok: boolean; nuevos?: Momento[] }>('/api/logros/soltar-guardados', { metodo: 'POST', cuerpo: {} }).then((r) => {
      if (!r?.ok) return
      try {
        localStorage.setItem(clave, '1')
      } catch {
        /* sin sitio donde apuntarlo: se volverá a preguntar */
      }
      if (r.nuevos?.length) useMomentosUI.getState().abrirGuardados(r.nuevos)
    })
  }, [cuenta.tipo, estadoDelPase, viajeParaExclusivos])

  // (V99) En el `body`, como todas las pantallas encima de otra (el Perfil y las de logros ya van ahí): dentro de `#root` (que hace scroll) una pantalla fija puede quedarse DEBAJO del Perfil en Safari.
  return createPortal(
    <Suspense fallback={null}>
      {ronda && mostrando === 'ronda' && <Reproductor momentos={ronda} exp={rondaExp} onTerminar={() => {
        // Si la EXP de la ronda subía de nivel o de rango, eso sale después (sin el cartel «+EXP»: ya se vio como línea).
        const e = ui.getState().rondaExp
        ui.getState().terminarRonda()
        // (V6) La EXP de la ronda sale AL FINAL, en una pantalla con la subida de nivel (`ExpYNivel`).
        if (e && e.ganada > 0) useLogrosStore.setState((s) => ({ exp: s.exp ? { ...s.exp, antes: e.antes, final: true } : { ...e, final: true } }))
        ui.getState().soltar('ronda')
        // (V113k) Después del viaje: lo reclamado con fotos se ve primero y los exclusivos salen justo después.
        if (rutaParaLogros && viajeAcabado(rutaParaLogros, useRouteStore.getState().dev_simulated_today_iso ?? todayIso(), viajeCerrado(rutaParaLogros.id) || resumenYaSalio(rutaParaLogros.id))) trasReclamar()
      }} />}
      {tocaExclusivos && exclusivosAhora && <Reproductor momentos={exclusivosAhora} onTerminar={() => ui.getState().cerrarExclusivos()} />}
      {tocaResumenDia && <ResumenDia primeraVez ganado={[]} estado={null} de={resumenDe} alCerrar={() => ui.getState().cerrarResumenDia()} />}
      {tocaResumenViaje && <ResumenViaje />}
      {tocaSello && sello && <PantallaSello key={sello} tripId={sello} alTerminar={() => ui.getState().cerrarSello()} />}
      {tocaGuardados && guardados && <GuardadosEsperando momentos={guardados} alTerminar={() => ui.getState().cerrarGuardados()} />}
      {compartir && <Compartir />}
      {tocaHoja && <HojaLogros />}
      {tocaPrimerDia && <PrimerDia />}
      {tocaDestinoNuevo && <DestinoNuevo />}
      {tocaLogrosViajero && logrosViajero && <LogrosDeViajero viaje={logrosViajero.viaje} />}
      {tocaRecompensas && recompensas && <RecompensasTeEsperan viaje={recompensas.viaje} />}
      {tocaVuelta && vueltaViaje && <VueltaDelViaje antes={vueltaViaje.antes} suma={vueltaViaje.suma} alSeguir={() => ui.getState().cerrarVueltaViaje()} />}
      {tocaNivelResumen && nivelesViaje.resumen && <NivelDeViaje key="resumen" tramo={nivelesViaje.resumen} alSeguir={() => ui.getState().cerrarNivel('resumen')} />}
      {tocaNivelVuelta && nivelesViaje.vuelta && <NivelDeViaje key="vuelta" tramo={nivelesViaje.vuelta} alSeguir={() => ui.getState().cerrarNivel('vuelta')} />}
      {tocaNivelColeccion && nivelesViaje.coleccion && <NivelDeViaje key="coleccion" tramo={nivelesViaje.coleccion} alSeguir={() => ui.getState().cerrarNivel('coleccion')} />}
      {tocaLibro && libro && <VentanaDelLibro viaje={libro.viaje} onCerrar={() => ui.getState().cerrarLibro()} />}
      <ExpHost />
      <AvisoDeFalloAlGuardar />
      <AvisoDeLaReserva />
      <HojaPapelDiceOtra />
    </Suspense>,
    document.body,
  )
}
