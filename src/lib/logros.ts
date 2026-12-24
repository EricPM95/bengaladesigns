import { cuentasActivas } from './cuentas'
import { conLimite } from './cargaSegura'
import { supabase } from './supabaseClient'
import { leerDatosDeFoto, type DatosDeFoto } from './exifFoto'
import { geo, marcarSiEsSimulada, posicionSimulada } from './ubicacionDelMovil'
import { apartarLogrosDeViajero } from './logrosDeViajero'
import { marcarUsoDelDia } from './usoDelDiaDePrueba'
import { marcarUsoDeHoyEnElViaje, usoValidoParaExclusivos } from './exclusivosDelViaje'

/**
 * LOS LOGROS EN LA APP (Tanda 8A: solo el cerebro; las pantallas llegan en la 8b y la 8c). Todo detrás de un interruptor, apagado en producción: con él apagado
 * (o con las cuentas apagadas) nada de este fichero se ejecuta y la app es la de hoy.
 *
 * El móvil solo MANDA LOS HECHOS; lo decide el servidor (server/logros/):
 *   - el Visto, con su hora y la ubicación de ese momento (solo para decidir: el servidor no guarda las coordenadas);
 *   - los datos de la foto, leídos aquí antes de quitárselos al subirla: la fecha de la cámara, la ubicación si la trae y si es de una cámara.
 * Sin cobertura, el hecho se guarda en el móvil y se manda al volver la señal; la hora que cuenta es la del Visto, no la del envío.
 */

const CLAVE_INTERRUPTOR = 'trazo:logros'
const CLAVE_COLA = 'trazo:logros:cola'

/** Pura: ¿están encendidos los logros? Apagados salvo `VITE_LOGROS_ACTIVOS=true`; en desarrollo también vale `?logros=on` (y `?logros=off`). Y solo con las cuentas encendidas. */
export function calcularLogrosActivos(datos: { entorno?: string | undefined; desarrollo: boolean; parametro?: string | null; guardado?: string | null; cuentas: boolean }): boolean {
  if (!datos.cuentas) return false
  if (datos.desarrollo) {
    const elegido = datos.parametro === 'on' || datos.parametro === 'off' ? datos.parametro : datos.guardado
    if (elegido === 'on') return true
    if (elegido === 'off') return false
  }
  return datos.entorno === 'true'
}

/** Solo en desarrollo: `?logrosDemo=1` enciende un servidor de mentira (src/lib/logrosDemo.ts) para probar las pantallas sin Supabase. En producción es siempre false y el módulo del demo no se incluye. */
export function demoActivo(): boolean {
  if (!import.meta.env.DEV) return false
  try {
    const p = new URLSearchParams(window.location.search).get('logrosDemo')
    if (p === '1') window.sessionStorage.setItem('trazo:logrosDemo', '1')
    if (p === '0') window.sessionStorage.removeItem('trazo:logrosDemo')
    return window.sessionStorage.getItem('trazo:logrosDemo') === '1'
  } catch {
    return false
  }
}

// Solo desarrollo: carga el servidor de mentira nada más empezar, para que `window.__demo` exista.
if (import.meta.env.DEV && demoActivo()) void import('./logrosDemo')

export function logrosActivos(): boolean {
  if (demoActivo()) return true
  let parametro: string | null = null
  let guardado: string | null = null
  try {
    parametro = new URLSearchParams(window.location.search).get('logros')
    if (import.meta.env.DEV && (parametro === 'on' || parametro === 'off')) window.sessionStorage.setItem(CLAVE_INTERRUPTOR, parametro)
    guardado = window.sessionStorage.getItem(CLAVE_INTERRUPTOR)
  } catch {
    /* sin ventana o sin almacenamiento: manda el valor de configuración */
  }
  return calcularLogrosActivos({ entorno: import.meta.env.VITE_LOGROS_ACTIVOS, desarrollo: import.meta.env.DEV, parametro, guardado, cuentas: cuentasActivas() })
}

/* ------------------------------------------------------------------ */
/* Lo que devuelve el servidor                                         */
/* ------------------------------------------------------------------ */

/** Un momento de lo que se gana tras un Visto o una foto (server/logros/momentos.js), ya en el orden en que se enseña. */
export interface Momento {
  tipo: 'emblema' | 'suma' | 'suma_sello' | 'coleccion' | 'sello' | 'pais' | 'destino_nuevo' | 'continente' | 'maravilla' | 'patrimonio' | 'viajero' | 'dorado' | 'coleccion_dorados'
  nombre: string
  linea?: string | null
  primera_vez: boolean
  /** Solo en los emblemas: la frase de suspense, la primera vez. */
  frase?: string | null
  clave?: string
  /** (8C1) La EXP que da este momento y si con ella se sube de nivel (la pantalla de subir de nivel llegará con Design). */
  exp?: number
  sube_de_nivel?: boolean
  [otro: string]: unknown
}

/** (8C2) La EXP que ha dado un hecho, tal como la manda el servidor: lo ganado, y el nivel y el rango de antes y de después (la barra, el nivel y el rango salen siempre de aquí). */
export interface ExpDeRespuesta {
  ganada: number
  antes: ResumenDeExpMovil
  despues: ResumenDeExpMovil
  sube_de_nivel: boolean
  /** (V3) La «+EXP» ya se enseñó como una línea dentro de la pantalla de las sorpresas: solo falta, si sube, el nivel o el rango. */
  sinCartel?: boolean
  /** (V6) La EXP de una ronda de sorpresas: sale AL FINAL, en una sola pantalla con la subida de nivel (`ExpYNivel`), no como cartel. */
  final?: boolean
}
export interface ResumenDeExpMovil {
  exp: number
  nivel: number
  rango: string
  rango_ix: number
  estrellas: number
  leyenda_estrellas: number
  exp_en_nivel: number
  exp_para_siguiente: number
  falta: number
}

export interface RespuestaDeHecho {
  ok: boolean
  cuenta?: boolean
  valida?: boolean
  motivo?: string | null
  mensaje?: string | null
  aviso?: string | null
  /** Solo con `motivo: 'pregunta_medio_dia'`. */
  pregunta?: { texto: string; opciones: { id: string; texto: string }[] }
  ubic?: 'cerca' | 'lejos' | 'sin'
  /** Del Visto (8b): el nombre del sitio y qué le queda por ganar, para elegir la tarjeta. No dicen qué emblema es. */
  sitio_nombre?: string | null
  hay_pedazo?: boolean
  hay_emblema?: boolean
  /** (V66, 2) El sitio es de «Los imprescindibles» del destino o una maravilla del mundo: solo ahí sale «Guarda un recuerdo». */
  es_importante?: boolean
  /** La línea de «Dentro no se pueden hacer fotos…», si el sitio la tiene. */
  foto_dentro?: string | null
  repetido?: boolean
  sitio?: string | null
  /** (V5) De una foto de la galería sin parada: los sitios con logro donde cayó, con su nombre. */
  sitios?: { sitio: string; nombre: string }[]
  /** (V78) Con `motivo: 'sin_logro_aqui'`: la foto cayó en un sitio con logro, pero ya estaba todo ganado (va al álbum, sin aviso). */
  ya_ganado?: boolean
  nuevos: Momento[]
  /** (8C2) La EXP ganada con este hecho. Se suma en  y sale UNA sola vez, al acabar las sorpresas (nunca durante ellas ni en el resumen del día). */
  exp?: ExpDeRespuesta | null
}

/** (V25) Ninguna llamada de logros espera sin fin: la sesión, 8 s; la respuesta, 15 s. Pasado el tope devuelve «no hay respuesta» y la pantalla sigue con lo que tenga (y ofrece reintentar). */
const TOPE_SESION_MS = 8000
const TOPE_RESPUESTA_MS = 15000

async function cabeceras(): Promise<Record<string, string> | null> {
  const sesion = (await conLimite(Promise.resolve(supabase?.auth.getSession()), TOPE_SESION_MS, null))?.data.session
  if (!sesion?.access_token) return null
  return { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion.access_token}` }
}

/**
 * (V16) Pide al servidor que una cada hecho con foto a su foto (la del álbum del viaje con la misma fecha y hora de cámara). Se llama al abrir la app y después de subir una foto al álbum; varias peticiones juntas
 * se funden en una, y como mucho una cada 20 s. Sin red o sin cuenta, no hace nada.
 */
let unirEnCurso: Promise<void> | null = null
let ultimaUnion = 0
export function pedirUnirFotos(forzar = false): Promise<void> {
  if (unirEnCurso) return unirEnCurso
  if (!forzar && Date.now() - ultimaUnion < 20000) return Promise.resolve()
  unirEnCurso = llamar('/api/logros/unir-fotos', { metodo: 'POST', cuerpo: {} })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => {
      ultimaUnion = Date.now()
      unirEnCurso = null
    })
  return unirEnCurso
}

/** (V15b) Una llamada GET tal cual: el estado HTTP y el cuerpo sin tocar (`llamar` convierte cualquier fallo en «sin respuesta»). Para el panel de diagnóstico. */
export async function llamarCrudo(ruta: string): Promise<{ estado: number | null; cuerpo: string; error?: string }> {
  if (import.meta.env.DEV && demoActivo()) {
    const demo = await import('./logrosDemo')
    return { estado: 200, cuerpo: JSON.stringify(await demo.responder(ruta, {})) }
  }
  try {
    const cab = await cabeceras()
    if (!cab) return { estado: null, cuerpo: '', error: 'sin sesión (no has entrado con tu cuenta en este navegador)' }
    const control = new AbortController()
    const tope = window.setTimeout(() => control.abort(), TOPE_RESPUESTA_MS)
    try {
      const r = await fetch(ruta, { method: 'GET', headers: cab, signal: control.signal })
      return { estado: r.status, cuerpo: await r.text() }
    } finally {
      window.clearTimeout(tope)
    }
  } catch (e) {
    return { estado: null, cuerpo: '', error: String((e as Error)?.message ?? e) }
  }
}

/** (V99b) Del id del viaje en el móvil (`route.id`) al de su fila guardada, que es el que conoce el servidor. Lo pone `lib/idDeViajeEnLaNube.ts` al arrancar la app. */
let traductorDeViaje: (id: string) => string | null = () => null
export const ponerTraductorDeViaje = (f: (id: string) => string | null): void => {
  traductorDeViaje = f
}
function conElIdDelServidor(ruta: string, cuerpo: unknown): { ruta: string; cuerpo: unknown } {
  const nuevaRuta = ruta.replace(/([?&]trip_id=)([^&]+)/, (_t, antes: string, id: string) => antes + encodeURIComponent(traductorDeViaje(decodeURIComponent(id)) ?? decodeURIComponent(id)))
  const tripId = (cuerpo as { trip_id?: unknown } | null | undefined)?.trip_id
  const nuevo = typeof tripId === 'string' ? traductorDeViaje(tripId) : null
  return { ruta: nuevaRuta, cuerpo: nuevo ? { ...(cuerpo as object), trip_id: nuevo } : cuerpo }
}

/**
 * (V110a) Lo de viajero (país, destino y continente nuevos, «Primera parada», capitales…) no sale durante el viaje: se aparta aquí, en el único sitio por donde pasan las respuestas de logros, y se enseña al final del viaje
 * (`lib/logrosDeViajero.ts`). El viaje es el de la petición (`trip_id`, el del móvil) o, sin él, el abierto. Consultas a Supabase: ninguna.
 */
async function sinLoDeViajero<T>(respuesta: T | null, cuerpoPedido: unknown, rutaPedida: string): Promise<T | null> {
  const r = respuesta as { nuevos?: unknown } | null
  if (!r || !Array.isArray(r.nuevos) || r.nuevos.length === 0) return respuesta
  // (V117c §3) Lo guardado sin pase sale ahora, todo junto: no se aparta.
  if (rutaPedida === '/api/logros/soltar-guardados') return respuesta
  let viaje: unknown = (cuerpoPedido as { trip_id?: unknown } | null | undefined)?.trip_id
  if (typeof viaje !== 'string') {
    const deLaRuta = /[?&]trip_id=([^&]+)/.exec(rutaPedida)
    viaje = deLaRuta ? decodeURIComponent(deLaRuta[1]) : null
  }
  if (typeof viaje !== 'string') viaje = (await import('../store/useRouteStore')).useRouteStore.getState().route?.id ?? null
  return apartarLogrosDeViajero(r as { nuevos: never[] }, viaje as string | null) as unknown as T
}

export async function llamar<T = unknown>(rutaPedida: string, opcionesPedidas: { metodo?: string; cuerpo?: unknown } = {}): Promise<T | null> {
  // (V101) Lo que lleve una ubicación simulada lo dice; el servidor decide si la admite.
  const traducida = conElIdDelServidor(rutaPedida, marcarSiEsSimulada(opcionesPedidas.cuerpo))
  const ruta = traducida.ruta
  const opciones = { ...opcionesPedidas, cuerpo: traducida.cuerpo }
  if (import.meta.env.DEV && demoActivo()) {
    // Solo desarrollo (V99b): `window.__llamadasDemo` apunta lo que se pide (con el id que llega al servidor) y `window.__servidorDemo(ruta, opciones)` contesta como el de verdad.
    const w = window as unknown as { __llamadasDemo?: { ruta: string; cuerpo: unknown }[]; __servidorDemo?: (r: string, o: unknown) => unknown }
    w.__llamadasDemo?.push({ ruta, cuerpo: opciones.cuerpo ?? null })
    const propia = w.__servidorDemo?.(ruta, opciones)
    if (propia !== undefined) return await sinLoDeViajero(propia as T | null, opcionesPedidas.cuerpo, rutaPedida)
    const demo = await import('./logrosDemo')
    // Solo desarrollo (Tanda 10N3): `window.__retrasoDemo = { '/api/logros/perfil': 3000 }` retrasa la respuesta de esa ruta, para ver cómo se ve el Perfil mientras llegan los datos.
    const retraso = (window as unknown as { __retrasoDemo?: Record<string, number> }).__retrasoDemo?.[ruta]
    if (retraso) await new Promise((r) => setTimeout(r, retraso))
    // Solo desarrollo (V99): `window.__falloDemo = { ruta: true }` hace que guardar en esa ruta falle, para ver que la pantalla vuelve atras.
    if ((window as unknown as { __falloDemo?: Record<string, boolean> }).__falloDemo?.[ruta]) return null
    return await sinLoDeViajero((await demo.responder(ruta, opciones)) as T | null, opcionesPedidas.cuerpo, rutaPedida)
  }
  try {
    const cab = await cabeceras()
    if (!cab) return null
    const control = new AbortController()
    const tope = window.setTimeout(() => control.abort(), TOPE_RESPUESTA_MS)
    try {
      const r = await fetch(ruta, { method: opciones.metodo ?? (opciones.cuerpo ? 'POST' : 'GET'), headers: cab, body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined, signal: control.signal })
      if (!r.ok) return null
      return await sinLoDeViajero((await r.json()) as T, opcionesPedidas.cuerpo, rutaPedida)
    } finally {
      window.clearTimeout(tope)
    }
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* La ubicación del momento                                            */
/* ------------------------------------------------------------------ */

export interface Ubicacion {
  lat: number
  lng: number
}

/** La ubicación de ahora, o null si no dio permiso o no hay señal. Se usa solo para decidir; no se guarda. (V101) `paraParada`: la parada del Visto o de la foto (solo lo mira la ubicación simulada). */
export function ubicacionDeAhora(esperaMs = 4000, paraParada: string | null = null): Promise<Ubicacion | null> {
  const simulada = posicionSimulada(paraParada)
  if (simulada) return Promise.resolve({ lat: simulada.lat, lng: simulada.lng })
  return new Promise((resolver) => {
    if (!geo.hay()) return resolver(null)
    const fin = setTimeout(() => resolver(null), esperaMs + 500)
    geo.getCurrentPosition(
      (p) => {
        clearTimeout(fin)
        resolver({ lat: p.coords.latitude, lng: p.coords.longitude })
      },
      () => {
        clearTimeout(fin)
        resolver(null)
      },
      { enableHighAccuracy: true, timeout: esperaMs, maximumAge: 30000 },
    )
  })
}

/* ------------------------------------------------------------------ */
/* Los hechos, con cola para cuando no hay cobertura                   */
/* ------------------------------------------------------------------ */

export type HechoPendiente = (
  | { tipo: 'visto'; cuerpo: { trip_id: string; stop_id?: string | null; nombre?: string | null; sitio?: string | null; instante: string; ubicacion: Ubicacion | null } }
  | { tipo: 'deshacer'; cuerpo: { trip_id: string; stop_id?: string | null; nombre?: string | null } }
  | { tipo: 'foto'; cuerpo: Record<string, unknown> }
  | { tipo: 'dorado'; cuerpo: { trip_id: string; id: string; modo: 'auto' | 'boton'; instante: string; ubicacion: { lat: number; lng: number; precision?: number } } }
) & {
  /** Esperando la respuesta a «Te queda medio día…»: no se vuelve a mandar hasta que conteste ([Hoy] lo manda; [Mañana] lo descarta: lo de hoy se gana mañana con «Lo de ayer también cuenta»). */
  enEspera?: boolean
}

const RUTA: Record<HechoPendiente['tipo'], string> = { visto: '/api/logros/visto', deshacer: '/api/logros/deshacer', foto: '/api/logros/foto', dorado: '/api/logros/dorado' }

function leerCola(): HechoPendiente[] {
  try {
    const crudo = window.localStorage.getItem(CLAVE_COLA)
    const lista = crudo ? JSON.parse(crudo) : []
    return Array.isArray(lista) ? lista : []
  } catch {
    return []
  }
}
function guardarCola(cola: HechoPendiente[]) {
  try {
    window.localStorage.setItem(CLAVE_COLA, JSON.stringify(cola.slice(-200)))
  } catch {
    /* sin almacenamiento: lo pendiente se pierde al cerrar */
  }
}

/**
 * (V113k) «Usar HOY» para los exclusivos: tocar [Visto] / [He terminado] en una parada (aunque no dé recompensa) o subir una foto de la galería válida (del sitio y de la fecha). Se apunta, por viaje, si fue con pase o sin él
 * (`lib/exclusivosDelViaje.ts`). Una pregunta de las 12:00 sin contestar no cuenta (el Visto no se ha guardado). Todo en el móvil: ninguna consulta nueva.
 */
function anotarUsoDeHoy(hecho: HechoPendiente, r: RespuestaDeHecho): void {
  if (r.motivo === 'pregunta_medio_dia') return
  if (r.ok === false || r.valida === false) return
  const cuerpo = hecho.cuerpo as { trip_id?: string; ubicacion?: { lat: number; lng: number } | null; ubicacion_simulada?: boolean; instante?: string; tomada_en?: string | null; origen?: string }
  const tipoValido = hecho.tipo === 'visto' || (hecho.tipo === 'foto' && (cuerpo.origen === 'galeria' || cuerpo.origen === 'app'))
  if (!tipoValido) return
  const viaje = cuerpo.trip_id
  // (V113r, Eric) Solo cuenta con una ubicación REAL dentro del destino y en las fechas del viaje (ver `usoValidoParaExclusivos`). Sin ubicación, o con la de casa, no.
  void import('../store/useRouteStore').then(({ useRouteStore }) => {
    const ruta = useRouteStore.getState().route
    if (usoValidoParaExclusivos({ ubicacion: cuerpo.ubicacion ?? null, simulada: cuerpo.ubicacion_simulada === true, instante: cuerpo.instante ?? cuerpo.tomada_en ?? null }, ruta)) marcarUsoDeHoyEnElViaje(viaje)
  })
}

/** Manda un hecho. Si no hay cobertura (o el servidor no responde), se guarda en el móvil y se manda después, con la hora de cuando pasó. */
export async function mandarHecho(pedido: HechoPendiente): Promise<RespuestaDeHecho | null> {
  // (V101) La marca de «simulada» se pone ya, para que también la lleve lo que se quede en la cola sin cobertura.
  const hecho = { ...pedido, cuerpo: marcarSiEsSimulada(pedido.cuerpo) } as HechoPendiente
  if (hecho.tipo !== 'deshacer') marcarUsoDelDia() // (V112a §3) un Visto, una foto o un Dorado ya es usar el día: «Te queda medio día…» no se pregunta después
  const r = await llamar<RespuestaDeHecho>(RUTA[hecho.tipo], { cuerpo: hecho.cuerpo })
  if (r) {
    anotarUsoDeHoy(hecho, r)
    // La pregunta de las 12:00: el Visto no se ha guardado; se queda aquí hasta que conteste.
    if (r.motivo === 'pregunta_medio_dia') guardarCola([...leerCola(), { ...hecho, enEspera: true }])
    return r
  }
  guardarCola([...leerCola(), hecho])
  return null
}

let vaciando = false
/** Manda lo que quedó sin enviar (al volver la señal y al abrir la app). Devuelve lo nuevo que se ha ganado al mandarlo. */
export async function vaciarCola(): Promise<RespuestaDeHecho[]> {
  if (vaciando) return []
  vaciando = true
  const respuestas: RespuestaDeHecho[] = []
  try {
    const cola = leerCola()
    const sobran: HechoPendiente[] = []
    for (const hecho of cola) {
      if (hecho.enEspera) {
        sobran.push(hecho)
        continue
      }
      const r = await llamar<RespuestaDeHecho>(RUTA[hecho.tipo], { cuerpo: hecho.cuerpo })
      if (r?.motivo === 'pregunta_medio_dia') {
        // Llegó tarde pero el mismo día: ahora toca hacer la pregunta (la hora que cuenta es la del Visto).
        sobran.push({ ...hecho, enEspera: true })
        respuestas.push(r)
      } else if (r) {
        anotarUsoDeHoy(hecho, r)
        respuestas.push(r)
      } else sobran.push(hecho)
    }
    guardarCola(sobran)
  } finally {
    vaciando = false
  }
  return respuestas
}

export const hayPendientes = () => leerCola().length

/**
 * La respuesta a «Te queda medio día. ¿Usas hoy tu día de prueba o lo guardas para mañana?». [Hoy]: se gasta la prueba y se mandan los Vistos que esperaban. [Mañana]: la prueba pasa
 * al día siguiente y los Vistos de hoy que esperaban se descartan (se ganan mañana con las fotos de la galería, «Lo de ayer también cuenta»).
 */
export async function responderPregunta(tripId: string, respuesta: 'hoy' | 'manana'): Promise<{ ok: boolean; respuestas: RespuestaDeHecho[]; motivo?: string } | null> {
  const r = await llamar<{ ok: boolean; motivo?: string }>('/api/pase/prueba/responder', { cuerpo: { trip_id: tripId, respuesta } })
  if (!r) return null
  if (!r.ok) return { ok: false, respuestas: [], motivo: r.motivo }
  if (respuesta === 'manana') {
    guardarCola(leerCola().filter((h) => !h.enEspera))
    return { ok: true, respuestas: [] }
  }
  guardarCola(leerCola().map(({ enEspera: _enEspera, ...h }) => h as HechoPendiente))
  return { ok: true, respuestas: await vaciarCola() }
}

/** Un Visto: con la hora de ahora y la ubicación de este momento. */
export async function enviarVisto(p: { tripId: string; stopId: string; nombre: string }): Promise<RespuestaDeHecho | null> {
  const instante = new Date().toISOString()
  const ubicacion = await ubicacionDeAhora(4000, p.stopId)
  return mandarHecho({ tipo: 'visto', cuerpo: { trip_id: p.tripId, stop_id: p.stopId, nombre: p.nombre, instante, ubicacion } })
}

export async function enviarDeshacerVisto(p: { tripId: string; stopId: string; nombre: string }): Promise<RespuestaDeHecho | null> {
  return mandarHecho({ tipo: 'deshacer', cuerpo: { trip_id: p.tripId, stop_id: p.stopId, nombre: p.nombre } })
}

/* ------------------------------------------------------------------ */
/* Las fotos                                                           */
/* ------------------------------------------------------------------ */

/**
 * (V78) La parada que le toca ahora al viajero en HOY (`paradaDeAhora`, camaraViaje.ts), que se manda con una foto SIN parada (`libre`): el servidor mira la ubicación de la foto y, si entre los sitios posibles está
 * esa parada, cuenta solo ella. Una foto de otro día no la usa (el servidor lo comprueba con la fecha de la foto). Va dentro del mismo POST de la foto: ninguna petición nueva.
 */
export interface ParadaDeAhora {
  stop_id: string
  nombre: string
}

/** Lo que el servidor necesita de una foto de la galería: la fecha de la cámara, la ubicación si la trae y si es de una cámara. */
export async function datosDeFotoDeLaGaleria(archivo: Blob): Promise<DatosDeFoto> {
  return leerDatosDeFoto(new Uint8Array(await archivo.arrayBuffer()))
}

/** (V5) `libre`: foto SIN parada (Reclamar con tus fotos): el servidor mira la ubicación de la foto y la cuenta para cada sitio con logro donde cae; `sitio`: el sitio que ha elegido la persona (foto sin ubicación). */
export async function enviarFotoDeGaleria(p: { tripId: string; stopId?: string | null; nombre: string; archivo: Blob; fotoId?: string | null; libre?: boolean; sitio?: string | null; paradaHoy?: ParadaDeAhora | null }): Promise<RespuestaDeHecho | null> {
  const datos = await datosDeFotoDeLaGaleria(p.archivo)
  return mandarHecho({
    tipo: 'foto',
    cuerpo: { trip_id: p.tripId, stop_id: p.stopId ?? null, nombre: p.nombre || null, sitio: p.sitio ?? null, libre: p.libre ?? false, origen: 'galeria', tomada_en: datos.tomadaEn, con_camara: datos.conCamara, ubicacion: datos.lat != null && datos.lng != null ? { lat: datos.lat, lng: datos.lng } : null, foto_id: p.fotoId ?? null, parada_hoy: p.libre ? (p.paradaHoy ?? null) : null },
  })
}

/**
 * (V84, hoja H6 de la mañana) Una foto que YA está en el álbum del viaje, hecha en una parada de ayer: se manda al servidor como la foto de la galería de esa parada (con la fecha y el lugar donde se hizo, que se leyeron al subirla), y el servidor
 * aplica la misma regla de siempre (V78: dónde y cuándo se hizo). No se vuelve a subir nada: solo el hecho (unos 300 bytes).
 */
export async function enviarFotoDelAlbum(p: { tripId: string; stopId: string; nombre: string; fotoId: string; tomadaEn: string | null; ubicacion: { lat: number; lng: number } }): Promise<RespuestaDeHecho | null> {
  return mandarHecho({ tipo: 'foto', cuerpo: { trip_id: p.tripId, stop_id: p.stopId, nombre: p.nombre, sitio: null, libre: false, origen: 'galeria', tomada_en: p.tomadaEn, con_camara: false, ubicacion: p.ubicacion, foto_id: p.fotoId, parada_hoy: null } })
}

/** (HOY1) `sitio`: el id del sitio del catálogo cuando se sabe (la tarjeta «Estás en…» y el juego); `libre`: foto SIN parada (la cámara de viaje): el servidor mira la ubicación y busca el sitio con logro donde estás. */
export async function enviarFotoDeLaCamara(p: { tripId: string; stopId?: string | null; nombre?: string | null; fotoId?: string | null; sitio?: string | null; libre?: boolean; ubicacion?: Ubicacion | null; paradaHoy?: ParadaDeAhora | null }): Promise<RespuestaDeHecho | null> {
  const ubicacion = p.ubicacion !== undefined ? p.ubicacion : await ubicacionDeAhora(4000, p.stopId ?? null)
  return mandarHecho({ tipo: 'foto', cuerpo: { trip_id: p.tripId, stop_id: p.stopId ?? null, nombre: p.nombre ?? null, sitio: p.sitio ?? null, libre: p.libre ?? false, origen: 'app', tomada_en: new Date().toISOString(), con_camara: true, ubicacion, foto_id: p.fotoId ?? null, parada_hoy: p.libre ? (p.paradaHoy ?? null) : null } })
}
