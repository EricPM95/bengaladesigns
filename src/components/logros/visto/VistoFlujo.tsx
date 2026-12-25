import { useCallback, useEffect, useRef, useState } from 'react'
import { displayStopName } from '../../../lib/format'
import { subirFoto, urlParaMostrar } from '../../../lib/fotosViaje'
import { demoActivo, enviarDeshacerVisto, enviarFotoDeGaleria, enviarFotoDeLaCamara, enviarVisto, llamar, pedirUnirFotos, ubicacionDeAhora, type RespuestaDeHecho } from '../../../lib/logros'
import { listarFotos } from '../../../lib/fotosViaje'
import { useLogrosStore } from '../../../store/useLogrosStore'
import type { Momento } from '../../../lib/logros'
import { useRouteStore } from '../../../store/useRouteStore'
import { CamaraApp } from './CamaraApp'
import { fechasDelViaje, hoyLocal, lineaDeGaleria, textoDelPlazo } from './fechas'
import { abrirGaleriaDeReclamo, HostDeReclamar } from '../reclamar/Reclamar'
import { HostDeCompanero } from '../companero/Companero'
import { faseDeReclamo, textoDeLoDeAyer } from '../../../lib/reclamar'
import { marcarDicho, primeraVez, yaDicho } from '../../../lib/avisosUnaVez'
import { CLAVE_HOJA_DE_AYER, CLAVE_LO_DE_AYER } from '../../../lib/cierreDelDia'
import { pagoActivoEnHoy, usePasePintableEnHoy } from '../../../lib/pago'
import { avisosDeUbicacionApagados } from '../../../lib/avisosDeUbicacion'
import { anotarQueSalio, yaSalio } from '../../../lib/marcasDelJuego'
import { getTodayTripContext, getTodayTripStatus } from '../../../lib/todayMode'
import { camaraExplicada, modoDeCamara, useCamaraViajeStore } from '../../../lib/camaraViaje'
import { lazyReintentable } from '../../../lib/cargaSegura'
import { AvisoDeVisto, EstilosDelVisto, FranjaSinConexion, HojaDePermisos, HojaDelVisto, HojaFotoDentro, HojaGaleria, HojaLoDeAyer, NotaCorta, type ParadaDeAyer } from './Hojas'
import { nombreDelPase } from '../../../lib/nombrePase'
import { hayExclusivosPorGanar } from '../../../lib/exclusivosDelViaje'
import { faltaDe, gemasParaLaTarjeta, hojaSegunRespuesta as decidirHoja, puedeSalirElRecuerdo } from './decidir'
import { duracionDeLaGemaPequena, momentosEnGrande } from '../momentos/gemaPequenaAlArrancar'
import { animacionDeLaPantalla, ordenarComoElServidor, planificar, sonidoDeLaPantalla } from '../momentos/plan'
import { pedirEstado, type EstadoLogros } from '../momentos/api'
import { aplicarYa } from '../../../lib/sonidos/estudioDeEric'
import { sonar } from '../../../lib/sonidos'
import { numberedStopsOf } from '../../../lib/stopKind'
import { deSitio, enSitio } from '../../../lib/articulos'
import { Suspense } from 'react'
import { abrirHoja, cerrarHoja, ocuparElVisto, useVistoStore, type DestinoDeFoto, type Hoja, type ParadaVista, type QueFalta } from './vistoStore'

/**
 * EL VISTO Y LAS FOTOS (Tanda 8b, App · HOY apartado 02). Un solo componente montado una vez (desde `LogrosPorVisto`, detrás del interruptor de los logros) que dibuja, encima de la app:
 *   A1 los permisos · A2 la franja de «Sin conexión» · V1 el aviso de 5 segundos · V2-V5 y «Guarda un recuerdo» (hojas) · la cámara de la app (9b) · la galería (9c) con sus fechas
 *   · V7 las fotos que no valen · V8 «Lo de ayer también cuenta».
 * El servidor decide lo que se gana; aquí solo se elige qué tarjeta enseñar con lo que contesta (`ubic`, `hay_pedazo`, `hay_emblema`, `nuevos`). Las sorpresas (pedazos, emblemas…) NO se pintan aquí:
 * caen en `useLogrosStore.momentos` y esperan mientras `hojaAbierta` sea true (lo mantiene `vistoStore.ts`).
 */

// (V71 §1) La hoja del Emblema Oculto es UNA sola, la de HOY (`JuegoCerca`): también al pulsar [He terminado]. Carga perezosa (arrastra la pantalla de HOY).
const HojaDelEmblema = lazyReintentable(() => import('../../route/hoy/JuegoCerca').then((m) => ({ default: m.HojaLlegadaOculta })))
const GemaPequena = lazyReintentable(() => import('../momentos/GemaPequena').then((m) => ({ default: m.GemaPequena })))

const CLAVE_PERMISOS = 'trazo:logros:permisos-vistos'
const MS_DEL_AVISO = 4000 // (V106d) «Has visto X · Deshacer»: 4 s como todas las barras de Deshacer
const esperar = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

// (V71 §2) Varios [Visto] seguidos pueden esperar a la vez a la pantalla de permisos: todos se reanudan al continuar (antes solo el último).
const resolverPermisos: (() => void)[] = []
let contadorDeAvisos = 0
// (V93c §6b) «Guarda un recuerdo»: cada toque de [Visto] lleva su número y se apunta cuál fue el último que sacó la hoja (en memoria; el tope de 2 al día, en el móvil).
let toques = 0
let toqueDelUltimoRecuerdo = 0
const claveDeRecuerdosDeHoy = (tripId: string) => {
  const ruta = useRouteStore.getState().route
  const fecha = (ruta ? getTodayTripContext(ruta, useRouteStore.getState().dev_simulated_today_iso ?? undefined)?.dateIso : null) ?? hoyLocal()
  return `trazo:logros:recuerdos-al-dia:${tripId}:${fecha}`
}
/** ¿Están ya hechas (o saltadas) todas las paradas con número del día? */
function elDiaEstaAcabado(dayId: string): boolean {
  if (useVistoStore.getState().diaAcabado === dayId) return true
  const dia = useRouteStore.getState().route?.days.find((d) => d.id === dayId)
  const paradas = dia ? numberedStopsOf(dia) : []
  return paradas.length > 0 && paradas.every((s) => s.checkedInAt || s.saltada)
}
const avisos = new Map<number, { deshacer: () => void; terminar: () => void }>()

const leerMarca = (clave: string) => {
  try {
    return window.localStorage.getItem(clave)
  } catch {
    return null
  }
}
const ponerMarca = (clave: string, valor: string) => {
  try {
    window.localStorage.setItem(clave, valor)
  } catch {
    /* sin almacenamiento */
  }
}

/* ------------------------------------------------------------------ */
/* A1: los permisos, una sola vez                                      */
/* ------------------------------------------------------------------ */

/** La primera vez que toca [Visto]: nuestra pantalla con su línea y, al continuar, las ventanas del móvil (ubicación y cámara). Las demás veces pasa de largo. */
export function asegurarPermisos(): Promise<void> {
  if (leerMarca(CLAVE_PERMISOS) === '1') return Promise.resolve()
  return new Promise((resolver) => {
    resolverPermisos.push(resolver)
    useVistoStore.getState().poner({ permisos: true })
  })
}

async function continuarPermisos() {
  ponerMarca(CLAVE_PERMISOS, '1')
  useVistoStore.getState().poner({ permisos: false })
  const pedir = [ubicacionDeAhora(3000).catch(() => null)]
  if (navigator.mediaDevices?.getUserMedia) {
    pedir.push(
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((s) => {
          s.getTracks().forEach((t) => t.stop())
          return null
        })
        .catch(() => null),
    )
  }
  // No se espera a que contesten las ventanas del móvil más de un momento: el Visto sigue su camino.
  await Promise.race([Promise.all(pedir), esperar(1500)])
  resolverPermisos.splice(0).forEach((r) => r())
}

/* ------------------------------------------------------------------ */
/* V1-V5: un Visto                                                     */
/* ------------------------------------------------------------------ */

function paradaDe(dayId: string, stopId: string, tripId: string): ParadaVista | null {
  const route = useRouteStore.getState().route
  const dia = route?.days.find((d) => d.id === dayId)
  const parada = dia?.stops.find((s) => s.id === stopId)
  return dia && parada ? { tripId, dayId, dayNumber: dia.dayNumber, stopId, nombre: parada.name } : null
}

/** Qué tarjeta toca según lo que contesta el servidor (lógica pura en decidir.ts). Sin respuesta, ninguna: no se enseña un texto que luego cambiaría. */
export function hojaSegunRespuesta(r: RespuestaDeHecho | null, parada: ParadaVista): Hoja | null {
  // (V113r) Con exclusivos guardados sin demostrar que se está en el destino, un [Visto] sin ubicación pide activarla («para ganar tus recompensas»).
  const d = decidirHoja(r ? { ...r, recompensas_por_ganar: hayExclusivosPorGanar(parada.tripId), no_pedir_ubicacion: avisosDeUbicacionApagados() || !pagoActivoEnHoy() } : r, parada.nombre)
  return d ? { tipo: d.tipo, parada, nombreSitio: d.nombreSitio, pedazo: d.pedazo as Hoja['pedazo'], mensaje: d.mensaje, fotoDentro: d.fotoDentro, ...(d.soloRecompensas ? { soloRecompensas: true } : {}) } : null
}


/**
 * Lo que pasa al tocar [Visto] con los logros encendidos: permisos (la primera vez), el aviso de 5 segundos con [Deshacer], el envío al servidor y, pasados los 5 segundos, la tarjeta que toque.
 * Las sorpresas esperan desde el toque hasta que se cierra la tarjeta. Si se deshace dentro de los 5 segundos, lo que había caído en el almacén se quita.
 */
export async function procesarVisto(p: Parameters<typeof procesarVistoSinTurno>[0]): Promise<void> {
  // (V71 §2) Desde el toque hasta que sale su hoja (o se ve que no hay) la fila de momentos espera: no hay hueco entre el aviso y la hoja por el que se cuele el resumen del día.
  const liberar = ocuparElVisto()
  const toque = { n: ++toques, en: Date.now() }
  try {
    await procesarVistoSinTurno(p, toque)
  } finally {
    liberar()
  }
}

async function procesarVistoSinTurno(p: { tripId: string; dayId: string; stopId: string; nombre: string; /** (V27) Viaje terminado: se manda el Visto pero no se abre ninguna hoja. */ sinHoja?: boolean }, toque: { n: number; en: number }): Promise<void> {
  const parada = paradaDe(p.dayId, p.stopId, p.tripId)
  if (!parada) return
  const { poner } = useVistoStore.getState()
  // Desde el toque hasta la respuesta del servidor no se apunta nada de la parada: se borra lo que hubiera de antes (de otra vez, o de la lista del servidor) para que nunca salga un texto que luego cambia.
  useVistoStore.getState().quitarPendiente(p.stopId)
  const { [p.stopId]: _viejo, ...restoServidor } = useVistoStore.getState().servidor
  poner({ servidor: restoServidor })
  await asegurarPermisos()
  const id = ++contadorDeAvisos
  let deshecho = false
  let reloj = 0
  let terminarAviso: () => void = () => undefined
  const fin = new Promise<void>((resolver) => {
    terminarAviso = resolver
    avisos.set(id, {
      deshacer: () => {
        deshecho = true
        resolver()
      },
      terminar: resolver,
    })
    reloj = window.setTimeout(resolver, MS_DEL_AVISO)
  })
  poner({ aviso: { id, parada, nombre: parada.nombre } })
  // (V58 §7) «Guarda un recuerdo de {sitio}» sale AL MOMENTO: en cuanto el servidor contesta que no hay nada que ganar, sin esperar a los 5 segundos del aviso (antes salía unos segundos tarde y tapaba la siguiente
  // parada y el aviso). Solo sale en HOY (la pantalla desde donde se toca [Visto]) y se cierra sola al cambiar de pestaña, de día o de viaje (ver el efecto de `VistoFlujo`).
  let recuerdoAbierto = false
  const llegada = enviarVisto({ tripId: p.tripId, stopId: p.stopId, nombre: p.nombre }).then((r) => {
    useLogrosStore.getState().recibir(r)
    // (V112c §2) Una gema en una parada SIN emblema oculto: mientras «Has visto X» sigue a la vista, el aviso se convierte en la tarjeta pequeña de la gema (con su «Deshacer» dentro) y las gemas salen del almacén
    // (no se enseñan además en grande). Si el aviso ya se fue, la tarjeta sale sola desde el `Reproductor`, sin «Deshacer».
    const gemas = !p.sinHoja && !deshecho && useVistoStore.getState().aviso?.id === id ? gemasParaLaTarjeta(r?.nuevos) : []
    if (gemas.length > 0) {
      useLogrosStore.setState((st) => ({ momentos: st.momentos.filter((m) => !gemas.includes(m)) }))
      window.clearTimeout(reloj)
      reloj = window.setTimeout(terminarAviso, duracionDeLaGemaPequena(new Set(gemas.map((g) => String(g.coleccion ?? ''))).size) + 400)
      const actual = useVistoStore.getState().aviso
      if (actual && actual.id === id) poner({ aviso: { ...actual, gema: { momentos: gemas } } })
      // Suena CON la tarjeta, con el mismo sonido y la misma animación del estudio que la pantalla grande.
      const pantalla = planificar(ordenarComoElServidor(gemas))[0]
      if (pantalla) {
        aplicarYa(animacionDeLaPantalla(pantalla))
        void sonar(sonidoDeLaPantalla(pantalla), { animacion: animacionDeLaPantalla(pantalla) ?? undefined })
      }
    }
    // (V71 §2) El sonido de lo ganado ya NO suena aquí, al contestar el servidor: suena CON su pantalla (`Reproductor`), cuando le toca el turno.
    const hojaYa = p.sinHoja || deshecho ? null : hojaSegunRespuesta(r, parada)
    if (hojaYa?.tipo === 'recuerdo' && useRouteStore.getState().mode === 'today') {
      useVistoStore.getState().quitarPendiente(p.stopId)
      const falta = faltaDe(hojaYa.tipo)
      if (falta) useVistoStore.getState().anotarPendiente(p.stopId, { tripId: p.tripId, falta, nombre: parada.nombre, fotoDentro: hojaYa.fotoDentro ?? null })
      recuerdoAbierto = true
      // (V93c §6b) Si llega tarde, ya se ha marcado otro sitio, el día está acabado o ya han salido dos hoy, SE DESCARTA: nunca en cola (la foto se puede hacer luego desde «Tus recuerdos» de la ficha).
      const estado = useVistoStore.getState()
      const clave = claveDeRecuerdosDeHoy(p.tripId)
      const hoy = Number(leerMarca(clave) ?? 0) || 0
      const puede = puedeSalirElRecuerdo({ toque: toque.n, ultimoToque: toques, toqueDelUltimoRecuerdo, desdeElToqueMs: Date.now() - toque.en, diaAcabado: elDiaEstaAcabado(p.dayId), hoy, hayOtraHoja: Boolean(estado.hoja || estado.cola.length) })
      if (puede && !estado.conFoto[p.stopId] && primeraVez(p.tripId, 'recuerdos', `recuerdo:${p.stopId}`)) {
        toqueDelUltimoRecuerdo = toque.n
        ponerMarca(clave, String(hoy + 1))
        if (useVistoStore.getState().aviso?.id === id) poner({ aviso: null })
        abrirHoja(hojaYa)
      }
    }
    return r
  })
  const [r] = await Promise.all([llegada, fin])
  avisos.delete(id)
  if (useVistoStore.getState().aviso?.id === id) poner({ aviso: null })
  if (deshecho) {
    // Lo que había llegado de este Visto se quita; y por si el Visto llegó DESPUÉS de deshacer, se vuelve a deshacer (no pasa nada si ya estaba).
    if (r?.nuevos?.length) useLogrosStore.setState((s) => ({ momentos: s.momentos.filter((m) => !r.nuevos.includes(m)) }))
    if (r) void enviarDeshacerVisto({ tripId: p.tripId, stopId: p.stopId, nombre: p.nombre })
    return
  }
  if (recuerdoAbierto) return
  const hoja = hojaSegunRespuesta(r, parada)
  if (!hoja || p.sinHoja) return
  const falta = faltaDe(hoja.tipo, r?.es_importante === true)
  // (V71 §1) Si la parada ya tiene su foto (hecha en la hoja de llegada o con la cámara), el emblema no espera otra: ni queda apuntado ni sale la hoja.
  const yaTieneFoto = Boolean(useVistoStore.getState().conFoto[p.stopId])
  if (falta && !(yaTieneFoto && hoja.tipo === 'oculto')) useVistoStore.getState().anotarPendiente(p.stopId, { tripId: p.tripId, falta, nombre: parada.nombre, fotoDentro: hoja.fotoDentro ?? null })
  // (V93c §6b) «Guarda un recuerdo» solo sale AL TOCAR [He terminado], en cuanto contesta el servidor (arriba). Aquí, pasados los 5 segundos, ya no se abre: nunca tarde ni en cola.
  if (hoja.tipo === 'recuerdo') return
  // (V71 §1) UNA hoja de foto por parada, nunca dos: con foto ya hecha no se pide otra; y cada hoja sale una sola vez por parada.
  if (yaTieneFoto) return
  if (hoja.tipo === 'oculto') {
    // Si el emblema ya salió al llegar ([Ya he llegado] o el GPS), no vuelve a salir: queda apuntado para reclamarlo desde la ficha o el resumen. Si no salió, sale ahora (la misma hoja, una vez).
    const sitioId = r?.sitio ?? null
    const ruta = useRouteStore.getState().route
    const fecha = (ruta ? getTodayTripContext(ruta, useRouteStore.getState().dev_simulated_today_iso ?? undefined)?.dateIso : null) ?? hoyLocal()
    if (sitioId && yaSalio(p.tripId, fecha, sitioId, 'llegada')) return
    if (sitioId) anotarQueSalio(p.tripId, fecha, sitioId, 'llegada')
    hoja.sitioId = sitioId
  }
  if (!primeraVez(p.tripId, 'hojafoto', `${hoja.tipo}:${p.stopId}`)) return
  abrirHoja(hoja)
}

/** El Visto se ha quitado (menú «···», [Deshacer] de HOY…): ya no espera foto. */
export function alQuitarVisto(stopId: string) {
  useVistoStore.getState().quitarPendiente(stopId)
}

/** (V112c §2) El aviso «Has visto X» convertido en la tarjeta pequeña de la gema: «Deshacer» dentro; al tocarla, la pantalla grande de siempre. */
function GemaDelAviso({ aviso, tripId }: { aviso: { id: number; nombre: string; gema: { momentos: Momento[] } }; tripId: string | null }) {
  const [estado, setEstado] = useState<EstadoLogros | null>(null)
  useEffect(() => {
    let vivo = true
    void pedirEstado(tripId).then((e) => vivo && setEstado(e))
    return () => {
      vivo = false
    }
  }, [tripId])
  return (
    <Suspense fallback={null}>
        <GemaPequena
      momentos={aviso.gema.momentos}
      estado={estado}
      visto={aviso.nombre}
      onDeshacer={() => deshacerDelAviso(aviso.id)}
      onAbrir={() => {
        // Las gemas vuelven al almacén marcadas «en grande»: el `Reproductor` las enseña con la pantalla de siempre y suenan otra vez.
        for (const m of aviso.gema.momentos) momentosEnGrande.add(m)
        useLogrosStore.setState((st) => ({ momentos: [...st.momentos, ...aviso.gema.momentos] }))
        avisos.get(aviso.id)?.terminar()
      }}
      onFin={() => undefined}
    />
    </Suspense>
  )
}

function deshacerDelAviso(id: number) {
  const a = avisos.get(id)
  const aviso = useVistoStore.getState().aviso
  if (!a || !aviso || aviso.id !== id) return
  // Quita la marca de visto en la ruta: `LogrosPorVisto` manda el «deshacer» al servidor.
  useRouteStore.getState().setStopVisto(aviso.parada.dayId, aviso.parada.stopId, false)
  alQuitarVisto(aviso.parada.stopId)
  a.deshacer()
}

function desmarcarDeLaHoja(h: Hoja) {
  useRouteStore.getState().setStopVisto(h.parada.dayId, h.parada.stopId, false)
  alQuitarVisto(h.parada.stopId)
  cerrarHoja()
}

/* ------------------------------------------------------------------ */
/* Las fotos                                                           */
/* ------------------------------------------------------------------ */

/** Empieza una foto para una parada: la cámara de la app (con la línea de «foto dentro» antes, si la hay) o la galería (con las fechas del viaje antes). */
export function empezarFoto(destino: DestinoDeFoto, via: 'camara' | 'galeria') {
  const { poner } = useVistoStore.getState()
  if (via === 'camara') {
    const abrir = () => {
      if (destino.fotoDentro) poner({ avisoDentro: destino })
      else poner({ camara: destino })
    }
    // (V115a) Toda entrada a la cámara de la app pasa por la MISMA regla que el botón flotante (`modoDeCamara`): la primera vez durante el viaje (y siempre fuera de sus fechas), la hoja «Tu cámara de viaje».
    const { route, dev_simulated_today_iso: simulada } = useRouteStore.getState()
    const fase = route ? (getTodayTripStatus(route, simulada ?? undefined)?.phase ?? null) : null
    if (fase && modoDeCamara({ conAcceso: true, fase, explicada: camaraExplicada() }) !== 'abrir') useCamaraViajeStore.getState().explicar(abrir)
    else abrir()
  } else poner({ galeria: { ...destino, error: null, subiendo: false } })
}

/** El botón de cámara de una parada (V6): abre la cámara con el destino correcto. */
export function fotoDeParada(parada: ParadaVista, falta: QueFalta, fotoDentro?: string | null) {
  empezarFoto({ parada, nombreSitio: displayStopName(parada.nombre), oculto: falta === 'sorpresa', fotoDentro }, 'camara')
}

async function subirAlAlbum(destino: DestinoDeFoto, archivo: File) {
  const { parada } = destino
  try {
    await subirFoto({ tripId: parada.tripId, dayId: parada.dayId, dayNumber: parada.dayNumber, stopName: parada.nombre, file: archivo })
  } catch {
    /* sin Supabase o sin red: la foto de los logros ya se mandó; el álbum es aparte */
  }
  // (V16) La foto ya está en el álbum: se une al hecho que ganó (su `foto_id`).
  void pedirUnirFotos(true)
}

/** Una foto hecha o elegida: se manda al servidor; si vale, va al álbum y lo ganado cae en el almacén; si no vale, se enseña el motivo con [Elegir otra foto]. */
async function resolverFoto(destino: DestinoDeFoto, archivo: File, origen: 'app' | 'galeria') {
  // (V71 §2) Mientras la foto se sube y se espera lo que gane, la fila de momentos espera (así el resumen del día no se cuela entre la hoja y las pantallas de lo ganado).
  const liberar = ocuparElVisto()
  try {
    await resolverFotoSinTurno(destino, archivo, origen)
  } finally {
    liberar()
  }
}

async function resolverFotoSinTurno(destino: DestinoDeFoto, archivo: File, origen: 'app' | 'galeria') {
  const { poner, quitarPendiente } = useVistoStore.getState()
  const { parada } = destino
  poner({ camara: null, avisoDentro: null, galeria: origen === 'galeria' ? { ...destino, error: null, subiendo: true } : null })
  const datos = { tripId: parada.tripId, stopId: parada.stopId, nombre: parada.nombre }
  const r = origen === 'app' ? await enviarFotoDeLaCamara(datos) : await enviarFotoDeGaleria({ ...datos, archivo })
  if (r && r.valida === false) {
    // Con el nombre de la parada de esta foto (nunca el de otra).
    const mensaje = r.motivo === 'otro_sitio' ? `Esta foto no es ${deSitio(destino.nombreSitio)}.` : (r.mensaje ?? 'Esta foto no vale. Elige otra.')
    poner({ galeria: { ...destino, error: mensaje, subiendo: false } })
    return
  }
  // El álbum va aparte y sin esperar: si no hay red o Supabase, la foto de los logros ya está mandada.
  void subirAlAlbum(destino, archivo)
  quitarPendiente(parada.stopId)
  useVistoStore.getState().marcarConFoto(parada.stopId)
  void refrescarPendientes(parada.tripId)
  if (r) {
    useLogrosStore.getState().recibir(r)
    // (V71 §2) El sonido sale con su pantalla (`Reproductor`), no al contestar el servidor.
  }
  poner({ galeria: null, nota: r ? null : 'Tus sorpresas saldrán al volver la señal.' })
}

/* ------------------------------------------------------------------ */
/* V8: lo que falta                                                    */
/* ------------------------------------------------------------------ */

interface Pendiente {
  sitio: string
  stop_id?: string | null
  nombre?: string | null
  foto_dentro?: string | null
  fecha?: string | null
  falta: string[]
}

/** Pide al servidor lo que falta por parada (días anteriores y, después del viaje, todo lo del plazo). */
export async function refrescarPendientes(tripId: string): Promise<Pendiente[]> {
  const r = await llamar<{ ok: boolean; pendientes?: Pendiente[] }>(`/api/logros/lo-de-ayer?trip_id=${encodeURIComponent(tripId)}`)
  const lista = r?.ok ? (r.pendientes ?? []) : []
  const servidor: Record<string, { tripId: string; falta: QueFalta; nombre: string; fotoDentro?: string | null }> = {}
  for (const x of lista) {
    if (!x.stop_id) continue
    servidor[x.stop_id] = { tripId, falta: x.falta.includes('emblema') ? 'sorpresa' : 'pedazo', nombre: x.nombre ?? '', fotoDentro: x.foto_dentro ?? null }
  }
  useVistoStore.getState().poner({ servidor })
  return lista
}

/**
 * V8: «Lo de ayer también cuenta», una vez por día y viaje (o `forzar`). Solo si hay paradas de días anteriores sin su pedazo o su emblema.
 * (V84) Ya NO sale cada mañana (eso lo hace la hoja H6 de HOY, «Ayer tenías N sitios sin marcar»): solo en su caso de verdad, al empezar el día de prueba o al comprar el pase, si ya había paradas en la ruta; y nunca el mismo día que H6.
 */
export async function mostrarLoDeAyer(tripId: string, forzar = false, motivo: 'prueba' | 'pase' = 'prueba'): Promise<boolean> {
  const route = useRouteStore.getState().route
  const f = fechasDelViaje(route)
  const hoy = hoyLocal()
  // (V27) Con el viaje ya terminado no sale sola (a Alicia le salió en un viaje que acabó el 13); lo de después se reclama desde la hoja de logros.
  if (!forzar && (!f || hoy < f.inicio || hoy > f.fin)) return false
  const marca = `trazo:logros:ayer:${tripId}:${hoy}`
  if (!forzar && leerMarca(marca)) return false
  if (!forzar && route && yaDicho(route.id, hoy, CLAVE_HOJA_DE_AYER)) return false
  const lista = await refrescarPendientes(tripId)
  const paradas: ParadaDeAyer[] = lista.filter((x) => x.stop_id).map((x) => ({ stopId: x.stop_id as string, nombre: x.nombre ?? '', fotoDentro: x.foto_dentro ?? null, fecha: x.fecha ?? null }))
  if (paradas.length === 0) return false
  ponerMarca(marca, '1')
  if (route) marcarDicho(route.id, hoy, CLAVE_LO_DE_AYER)
  useVistoStore.getState().poner({ paradasAyer: paradas, ayer: true, ayerMotivo: motivo })
  return true
}

/* ------------------------------------------------------------------ */
/* El componente                                                       */
/* ------------------------------------------------------------------ */

export function VistoFlujo({ tripId }: { tripId: string | null }) {
  const s = useVistoStore()
  const route = useRouteStore((st) => st.route)
  const entradaDeGaleria = useRef<HTMLInputElement>(null)
  const [pidiendoUbic, setPidiendoUbic] = useState(false)
  const [errorUbic, setErrorUbic] = useState<string | null>(null)
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({})
  const [sinRed, setSinRed] = useState(typeof navigator !== 'undefined' && navigator.onLine === false)
  const pendienteDeGaleria = useRef<DestinoDeFoto | null>(null)

  // (V58 §7) «Guarda un recuerdo» solo vive en HOY: se cierra sola al cambiar de pestaña, de día o de viaje.
  const modo = useRouteStore((st) => st.mode)
  const diaSimulado = useRouteStore((st) => st.dev_simulated_today_iso)
  const diaActivo = useRouteStore((st) => st.activeDayId)
  const viajeActual = route?.id ?? null
  const hojaRecuerdo = s.hoja?.tipo === 'recuerdo'
  const claveAlAbrir = useRef<string | null>(null)
  useEffect(() => {
    if (!hojaRecuerdo) {
      claveAlAbrir.current = null
      return
    }
    const clave = `${viajeActual}|${diaSimulado}|${diaActivo}`
    if (modo !== 'today' || (claveAlAbrir.current !== null && claveAlAbrir.current !== clave)) {
      claveAlAbrir.current = null
      cerrarHoja()
      return
    }
    claveAlAbrir.current = clave
  }, [hojaRecuerdo, modo, diaSimulado, diaActivo, viajeActual])

  // A2: sin conexión.
  useEffect(() => {
    const dentro = () => setSinRed(false)
    const fuera = () => setSinRed(true)
    window.addEventListener('online', dentro)
    window.addEventListener('offline', fuera)
    return () => {
      window.removeEventListener('online', dentro)
      window.removeEventListener('offline', fuera)
    }
  }, [])

  // (V84) «Lo de ayer también cuenta» (V8) ya no sale al abrir la app cada mañana: solo al COMPRAR EL PASE (de «sin pase» a «con pase») con paradas ya en la ruta. El otro caso, al empezar el día de prueba, lo pide `HoyView`.
  const pase = usePasePintableEnHoy()
  const paseAntes = useRef(pase)
  useEffect(() => {
    if (paseAntes.current === 'sin' && pase === 'con' && tripId) void mostrarLoDeAyer(tripId, false, 'pase')
    paseAntes.current = pase
  }, [pase, tripId])

  // Las miniaturas de V8, de las fotos que ya hay en el álbum (si no hay, salen los colores).
  useEffect(() => {
    if (!s.ayer || !tripId) return
    let vivo = true
    void listarFotos(tripId)
      .then((fotos) => {
        if (!vivo) return
        const m: Record<string, string> = {}
        for (const p of s.paradasAyer) {
          const f = fotos.find((x) => x.stopName === p.nombre)
          if (f) m[p.stopId] = urlParaMostrar(f)
        }
        setMiniaturas(m)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [s.ayer, s.paradasAyer, tripId])

  const abrirGaleria = useCallback((d: DestinoDeFoto) => {
    pendienteDeGaleria.current = d
    entradaDeGaleria.current?.click()
  }, [])

  const activarUbicacion = async (h: Hoja) => {
    setPidiendoUbic(true)
    setErrorUbic(null)
    const u = await ubicacionDeAhora(5000)
    setPidiendoUbic(false)
    if (!u) {
      setErrorUbic('No hemos podido saber dónde estás. Actívala en los ajustes del móvil o haz una foto.')
      return
    }
    // Con la ubicación, el Visto se vuelve a mandar: quita el de antes (sin ubicación) y pone el de ahora.
    const datos = { tripId: h.parada.tripId, stopId: h.parada.stopId, nombre: h.parada.nombre }
    await enviarDeshacerVisto(datos)
    const r = await enviarVisto(datos)
    useLogrosStore.getState().recibir(r)
    cerrarHoja()
    useVistoStore.getState().quitarPendiente(h.parada.stopId)
    const nueva = hojaSegunRespuesta(r, h.parada)
    if (nueva) {
      const falta = faltaDe(nueva.tipo, r?.es_importante === true)
      if (falta) useVistoStore.getState().anotarPendiente(h.parada.stopId, { tripId: h.parada.tripId, falta, nombre: h.parada.nombre, fotoDentro: nueva.fotoDentro ?? null })
      abrirHoja(nueva)
    }
  }

  const destinoDe = (h: Hoja): DestinoDeFoto => ({ parada: h.parada, nombreSitio: h.nombreSitio, oculto: h.tipo === 'oculto', fotoDentro: h.fotoDentro ?? null })

  const hoja = s.hoja
  const mostrarFranja = sinRed

  return (
    <>
      <EstilosDelVisto />
      {mostrarFranja && <FranjaSinConexion />}
      {s.permisos && <HojaDePermisos onContinuar={() => void continuarPermisos()} />}
      {s.aviso && !s.aviso.gema && <AvisoDeVisto key={s.aviso.id} nombre={s.aviso.nombre} ms={MS_DEL_AVISO} onDeshacer={() => deshacerDelAviso(s.aviso!.id)} />}
      {s.aviso?.gema && <GemaDelAviso key={s.aviso.id} aviso={s.aviso as { id: number; nombre: string; gema: { momentos: Momento[] } }} tripId={tripId} />}
      {hoja?.tipo === 'oculto' && !s.camara && !s.avisoDentro && !s.galeria && (
        <Suspense fallback={null}>
          <HojaDelEmblema
            sitio={{ sitio: hoja.sitioId ?? hoja.parada.stopId, nombre: hoja.nombreSitio }}
            stopId={hoja.parada.stopId}
            onCerrar={() => {
              setErrorUbic(null)
              cerrarHoja()
            }}
            onDesmarcar={() => desmarcarDeLaHoja(hoja)}
            alFoto={() => empezarFoto(destinoDe(hoja), 'camara')}
            alElegir={(f) => void resolverFoto(destinoDe(hoja), f, 'galeria')}
          />
        </Suspense>
      )}
      {hoja && hoja.tipo !== 'oculto' && !s.camara && !s.avisoDentro && !s.galeria && (
        <HojaDelVisto
          hoja={hoja}
          acciones={{
            onCamara: () => {
              cerrarHoja()
              empezarFoto(destinoDe(hoja), 'camara')
            },
            onGaleria: () => {
              cerrarHoja()
              empezarFoto(destinoDe(hoja), 'galeria')
            },
            onActivarUbicacion: () => void activarUbicacion(hoja),
            onDesmarcar: () => desmarcarDeLaHoja(hoja),
            onCerrar: () => {
              setErrorUbic(null)
              cerrarHoja()
            },
            errorUbicacion: errorUbic,
            pidiendoUbicacion: pidiendoUbic,
          }}
        />
      )}
      {s.avisoDentro && <HojaFotoDentro destino={s.avisoDentro} onSeguir={() => useVistoStore.getState().poner({ avisoDentro: null, camara: s.avisoDentro })} onCerrar={() => useVistoStore.getState().poner({ avisoDentro: null })} />}
      {s.camara && <CamaraApp nombre={s.camara.nombreSitio} oculto={s.camara.oculto} alFoto={(f) => void resolverFoto(s.camara!, f, 'app')} alCerrar={() => useVistoStore.getState().poner({ camara: null })} />}
      {s.galeria && (
        <HojaGaleria
          nombreSitio={s.galeria.nombreSitio}
          linea={lineaDeGaleria(route)}
          error={s.galeria.error}
          subiendo={s.galeria.subiendo}
          onElegir={() => abrirGaleria(s.galeria!)}
          onCerrar={() => useVistoStore.getState().poner({ galeria: null })}
        />
      )}
      {s.ayer && (
        <HojaLoDeAyer
          paradas={s.paradasAyer}
          motivo={s.ayerMotivo}
          pase={nombreDelPase(route?.destination)}
          route={route}
          plazo={textoDelPlazo(route)}
          texto={textoDeLoDeAyer(faseDeReclamo(route), s.paradasAyer.map((p) => displayStopName(p.nombre)), s.paradasAyer.length)}
          onReclamar={() => {
            useVistoStore.getState().poner({ ayer: false })
            abrirGaleriaDeReclamo()
          }}
          miniaturas={miniaturas}
          onElegir={(p) => {
            const parada = paradaDeLaRuta(p.stopId, tripId ?? '')
            if (!parada) return
            useVistoStore.getState().poner({ ayer: false, galeria: { parada, nombreSitio: displayStopName(p.nombre), oculto: false, fotoDentro: p.fotoDentro ?? null, error: null, subiendo: false } })
          }}
          onCerrar={() => useVistoStore.getState().poner({ ayer: false })}
        />
      )}
      <HostDeReclamar />
      <HostDeCompanero />
      {s.nota && <NotaCorta texto={s.nota} onFin={() => useVistoStore.getState().poner({ nota: null })} />}
      <input
        ref={entradaDeGaleria}
        type="file"
        accept="image/*"
        className="hidden"
        data-visto="entrada-galeria"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          const d = pendienteDeGaleria.current
          if (f && d) void resolverFoto(d, f, 'galeria')
        }}
      />
    </>
  )
}

function paradaDeLaRuta(stopId: string, tripId: string): ParadaVista | null {
  const route = useRouteStore.getState().route
  for (const dia of route?.days ?? []) {
    const parada = dia.stops.find((x) => x.id === stopId)
    if (parada) return { tripId, dayId: dia.id, dayNumber: dia.dayNumber, stopId, nombre: parada.name }
  }
  return null
}

// Solo en desarrollo: el modo demo enseña «Lo de ayer» a mano con `__demo.loDeAyer()`.
if (import.meta.env.DEV && demoActivo()) {
  void import('../../../lib/logrosDemo').then(() => {
    const w = window as unknown as { __demo?: Record<string, unknown> }
    if (!w.__demo) return
    w.__demo.loDeAyer = () => mostrarLoDeAyer(useRouteStore.getState().route?.id ?? '', true)
    w.__demo.abrirHojaDeVisto = (tipo: Hoja['tipo'], stopIndex = 0, fotoDentro: string | null = null) => {
      const route = useRouteStore.getState().route
      const dia = route?.days[0]
      const stop = dia?.stops[stopIndex]
      if (!route || !dia || !stop) return false
      const parada: ParadaVista = { tripId: route.id, dayId: dia.id, dayNumber: dia.dayNumber, stopId: stop.id, nombre: stop.name }
      abrirHoja({ tipo, parada, nombreSitio: displayStopName(stop.name), fotoDentro, pedazo: tipo === 'ganado' ? ({ tipo: 'suma', nombre: 'Los imprescindibles de Roma', linea: '3 de 8', primera_vez: true } as never) : null, mensaje: tipo === 'lejos' ? `Parece que no estás ${enSitio(displayStopName(stop.name))}. Tu gema te espera allí.` : null })
      return true
    }
  })
}

/**
 * (V86 §4) TERMINAR UNA EXCURSIÓN ORGANIZADA SUMA COMO UNA PARADA: [He terminado] pasa por el mismo envío del «visto» que una parada (el servidor busca cada sitio de la excursión en el catálogo del destino:
 * los que existen cuentan para su colección y para el Reto del día, y el EXP; los que no existen todavía se guardan igual como visita, con su fecha, sin dar nada). Lo ganado cae en el almacén de logros y suena
 * con su pantalla de siempre (`useLogrosStore.recibir`). Sin hoja de «recuerdo» ni de foto: la excursión no es una parada con tarjeta.
 * Cada sitio manda UN visto por excursión y día (`stop_id` propio: repetir [He terminado] no suma dos veces; el servidor lo marca «repetido»).
 */
export async function procesarVistoDeExcursion(p: { tripId: string; excursionId: string; fecha: string; sitios: string[] }): Promise<void> {
  const liberar = ocuparElVisto()
  try {
    for (const [i, nombre] of p.sitios.entries()) {
      const r = await enviarVisto({ tripId: p.tripId, stopId: `excursion:${p.excursionId}:${p.fecha}:${i}`, nombre })
      if (r) useLogrosStore.getState().recibir(r)
    }
  } finally {
    liberar()
  }
}
