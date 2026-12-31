import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { monedaDeVista } from './moneda'

/**
 * LA API DE CONSULTA EN LA APP (parte 1, sandbox). Todo detrás de un interruptor, apagado en producción: con él apagado la app es la de hoy (nuestros datos y nuestros enlaces).
 * Todo pasa por NUESTRO servidor (`/api/civitatis/*`): el móvil nunca ve el usuario, la contraseña ni el token de la API. Si el servidor responde `{ ok: false }` (la API apagada, caída,
 * fuera de horario o sin datos), la app hace lo de hoy. La app avisa, no prohíbe.
 */

const CLAVE_INTERRUPTOR = 'trazo:civitatis'

/**
 * Las cabeceras para hablar con NUESTRO servidor sobre la API de consulta. Con la API encendida solo para el administrador (`CIVITATIS_API_ACTIVA=admin`), el servidor decide por el email de la sesión
 * (`Authorization: Bearer …`); sin sesión, o si algo falla, solo el tipo de contenido (el servidor contesta «apagada» y la app hace lo de hoy). Nunca lanza.
 */
export async function cabecerasConSesion(): Promise<Record<string, string>> {
  const base: Record<string, string> = { 'Content-Type': 'application/json' }
  try {
    const token = (await supabase?.auth.getSession())?.data.session?.access_token
    if (token) base.Authorization = `Bearer ${token}`
  } catch {
    /* sin sesión: el servidor decide */
  }
  return base
}

/** Pura: ¿está encendida la API en la app? Apagada salvo `VITE_CIVITATIS_ACTIVA=true`; en desarrollo también vale `?civitatis=on` (y `?civitatis=off`). */
export function calcularCivitatisActiva(datos: { entorno?: string | undefined; desarrollo: boolean; parametro?: string | null; guardado?: string | null }): boolean {
  if (datos.desarrollo) {
    const elegido = datos.parametro === 'on' || datos.parametro === 'off' ? datos.parametro : datos.guardado
    if (elegido === 'on') return true
    if (elegido === 'off') return false
  }
  return datos.entorno === 'true'
}

export function civitatisActiva(): boolean {
  let parametro: string | null = null
  let guardado: string | null = null
  try {
    parametro = new URLSearchParams(window.location.search).get('civitatis')
    if (import.meta.env.DEV && (parametro === 'on' || parametro === 'off')) window.sessionStorage.setItem(CLAVE_INTERRUPTOR, parametro)
    guardado = window.sessionStorage.getItem(CLAVE_INTERRUPTOR)
  } catch {
    /* sin ventana o sin almacenamiento: manda el valor de configuración */
  }
  return calcularCivitatisActiva({ entorno: import.meta.env.VITE_CIVITATIS_ACTIVA, desarrollo: import.meta.env.DEV, parametro, guardado })
}

/* ------------------------------------------------------------------ */
/* Lo que da el servidor                                               */
/* ------------------------------------------------------------------ */

/** Una hora libre de un día. `plazas` es el número real de la API (null = sin límite o no lo dice); `aviso` solo sale si quedan pocas («Últimas 3 plazas»). */
export interface HoraLibre {
  hora: string
  plazas: number | null
  aviso: string | null
  /** (V108a) El precio de esa hora, del CALENDARIO (adulto más barato), en `moneda` del día; y el de antes si hay descuento (se tacha). */
  precio?: number | null
  original?: number | null
}
export interface HorasDelDia {
  fecha: string
  /** El día no tiene ninguna hora libre. */
  sinPlazas: boolean
  horas: HoraLibre[]
  /** (V108a) `hasHours` falso: solo se elige el día (sin horas). */
  conHoras?: boolean
  moneda?: string | null
  precioDia?: number | null
  originalDia?: number | null
}

export type EstadoDeHoras = { estado: 'apagado' } | { estado: 'cargando' } | { estado: 'sin_datos' } | { estado: 'ok'; datos: HorasDelDia }

/** Pura: la rueda de horas con solo las libres. Sin horas libres (o con la API sin datos), la rueda de siempre. La hora que el viajero ya tiene (`propia`) siempre está. */
export function ruedaConHorasLibres(rueda: string[], horas: HorasDelDia | null, propia: string | null = null): string[] {
  if (!horas || horas.horas.length === 0) return rueda
  const libres = horas.horas.map((h) => h.hora)
  const conPropia = propia && !libres.includes(propia) ? [...libres, propia].sort() : libres
  return conPropia
}

/** Pura: el enlace al mapa del punto de encuentro de una actividad, con sus coordenadas (null si la API no las da). */
export function enlaceAlPuntoDeEncuentro(punto: { lat: number | null; lng: number | null } | null | undefined): string | null {
  return punto && punto.lat != null && punto.lng != null ? `https://www.google.com/maps/search/?api=1&query=${punto.lat},${punto.lng}` : null
}

/** Pura: el aviso de una hora (el de las plazas) o null. */
export function avisoDeLaHora(horas: HorasDelDia | null, hora: string | null): string | null {
  if (!horas || !hora) return null
  const normal = hora.length === 4 ? `0${hora}` : hora
  return horas.horas.find((h) => h.hora === normal)?.aviso ?? null
}

/** Pura: ¿la hora que ha puesto NO sale entre las libres? (Con «Ya tengo mi entrada» se deja igualmente, con un aviso: la app avisa, no prohíbe.) */
export function horaFueraDelCalendario(horas: HorasDelDia | null, hora: string | null): boolean {
  if (!horas || horas.horas.length === 0 || !hora) return false
  const normal = hora.length === 4 ? `0${hora}` : hora
  return !horas.horas.some((h) => h.hora === normal)
}

/**
 * Las horas libres de ese sitio ese día, siempre FRESCAS (sin la caché de una hora: las plazas tienen que estar al día). `clave` cambia cuando el selector se abre o cambia el día: así
 * se vuelve a pedir. `clave` null, o el interruptor apagado, no pide nada.
 */
export function useHorasLibres(lugar: string | null, fecha: string | null, destino: string, clave: string | null): EstadoDeHoras {
  const activo = civitatisActiva() && Boolean(lugar) && Boolean(fecha) && Boolean(clave)
  const [resultado, setResultado] = useState<{ clave: string; estado: EstadoDeHoras } | null>(null)
  useEffect(() => {
    if (!activo || !lugar || !fecha || !clave) return undefined
    let cancelado = false
    const consulta = new URLSearchParams({ lugar, fecha, destino, fresco: '1', moneda: monedaDeVista() })
    cabecerasConSesion()
      .then((headers) => fetch(`/api/civitatis/horas?${consulta.toString()}`, { headers }))
      .then((r) => (r.ok ? r.json() : null))
      .then((cuerpo: { ok?: boolean; datos?: HorasDelDia } | null) => {
        if (cancelado) return
        setResultado({ clave, estado: cuerpo?.ok && cuerpo.datos ? { estado: 'ok', datos: cuerpo.datos } : { estado: 'sin_datos' } })
      })
      .catch(() => {
        if (!cancelado) setResultado({ clave, estado: { estado: 'sin_datos' } })
      })
    return () => {
      cancelado = true
    }
  }, [activo, lugar, fecha, destino, clave])
  if (!activo) return { estado: 'apagado' }
  return resultado && resultado.clave === clave ? resultado.estado : { estado: 'cargando' }
}

/** Las horas del Free Tour de cada día entre dos fechas (del calendario). Apagado o sin datos: null y la app usa las de siempre. */
export function useHorasDelFreeTour(desde: string | null, hasta: string | null, destino: string, clave: string | null): Record<string, HoraLibre[]> | null {
  const activo = civitatisActiva() && Boolean(desde) && Boolean(hasta) && Boolean(clave)
  const [resultado, setResultado] = useState<{ clave: string; dias: Record<string, HoraLibre[]> | null } | null>(null)
  useEffect(() => {
    if (!activo || !desde || !hasta || !clave) return undefined
    let cancelado = false
    cabecerasConSesion()
      .then((headers) => fetch(`/api/civitatis/free-tour?${new URLSearchParams({ desde, hasta, destino, fresco: '1', moneda: monedaDeVista() }).toString()}`, { headers }))
      .then((r) => (r.ok ? r.json() : null))
      .then((cuerpo: { ok?: boolean; datos?: { dias?: Record<string, HoraLibre[]> } } | null) => {
        if (!cancelado) setResultado({ clave, dias: cuerpo?.ok && cuerpo.datos?.dias ? cuerpo.datos.dias : null })
      })
      .catch(() => {
        if (!cancelado) setResultado({ clave, dias: null })
      })
    return () => {
      cancelado = true
    }
  }, [activo, desde, hasta, destino, clave])
  return activo && resultado && resultado.clave === clave ? resultado.dias : null
}

/** Las actividades cerca de unas coordenadas (la pestaña «Entradas» de un sitio sin entradas escritas a mano). Apagado o sin datos: []. */
export interface ActividadCerca {
  id: number
  nombre: string
  gratis: boolean
  desde: number | null
  /** (V108a) El precio de antes (se tacha) y la moneda en que vienen los precios. */
  original?: number | null
  moneda?: string | null
  esGrupo?: boolean
  precioDinamico?: boolean
  valoracion: number | null
  opiniones: number | null
  foto: string | null
  puntoDeEncuentro: { texto: string | null; lat: number | null; lng: number | null } | null
  url: string | null
  /** (V103g) De la ficha de la actividad; sin ficha, vacío. */
  idiomas?: string[]
  duracion?: string | null
  incluye?: string[]
  cancelacion?: string | null
  reservarHasta?: string | null
  /** (V117a) Mínimo de personas por reserva (null = sin mínimo). */
  minPasajeros?: number | null
}
/** (V132c §5) Lo ya pedido, por coordenadas (mientras la app esté abierta): al volver a la ficha no se pide otra vez. */
const actividadesGuardadas = new Map<string, ActividadCerca[]>()

/** `cargando`: aún no han llegado (la pestaña enseña la pantalla de carga, nunca una lista a medias). */
export function useActividadesCerca(lat: number | null | undefined, lng: number | null | undefined, activo: boolean): { lista: ActividadCerca[]; cargando: boolean } {
  const encendido = civitatisActiva() && activo && Number.isFinite(lat) && Number.isFinite(lng)
  const [resultado, setResultado] = useState<{ clave: string; lista: ActividadCerca[] } | null>(null)
  const clave = `${lat}|${lng}`
  useEffect(() => {
    if (!encendido || actividadesGuardadas.has(clave)) return undefined
    let cancelado = false
    // CADA CUÁNTO: una vez por sitio y sesión de la app, al abrir su ficha. CUÁNTO BAJA: ~5-20 KB de nuestra API (no de Supabase).
    cabecerasConSesion()
      .then((headers) => fetch('/api/civitatis/cerca', { method: 'POST', headers, body: JSON.stringify({ lat, lng }) }))
      .then((r) => (r.ok ? r.json() : null))
      .then((cuerpo: { ok?: boolean; datos?: ActividadCerca[] } | null) => {
        const lista = cuerpo?.ok && Array.isArray(cuerpo.datos) ? cuerpo.datos : null
        if (lista) actividadesGuardadas.set(clave, lista)
        if (!cancelado) setResultado({ clave, lista: lista ?? [] })
      })
      .catch(() => {
        if (!cancelado) setResultado({ clave, lista: [] })
      })
    return () => {
      cancelado = true
    }
  }, [encendido, lat, lng, clave])
  if (!encendido) return { lista: [], cargando: false }
  const lista = actividadesGuardadas.get(clave) ?? (resultado?.clave === clave ? resultado.lista : null)
  return { lista: lista ?? [], cargando: lista === null }
}

/* ------------------------------------------------------------------ */
/* La hora recomendada (encima de «Reservar»)                          */
/* ------------------------------------------------------------------ */

/** Lo que da `/api/civitatis/horas-rango`: las horas libres de cada día de un rango y de qué actividad son. */
export interface HorasEnRango {
  actividadId: number
  /** La actividad trabaja con horas fijas (si no, no hay hora que recomendar). */
  conHorasFijas: boolean
  dias: Record<string, { sinPlazas: boolean; horas: HoraLibre[]; conHoras?: boolean; precioDia?: number | null; originalDia?: number | null }>
  /** (V108a) La moneda en que vienen los precios (la pedida a Civitatis tal cual). */
  moneda?: string | null
}

const aMinutos = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}

/** Pura (V60): de las horas libres, la PRIMERA que cabe a partir de desdeMin (minutos desde las 0:00). Nunca la más cercana si es anterior: una hora antes de que pueda estar allí no vale. Sin ninguna, null. */
export function primeraHoraDesde(horas: HoraLibre[], desdeMin: number): HoraLibre | null {
  return [...horas].sort((a, b) => a.hora.localeCompare(b.hora)).find((h) => (aMinutos(h.hora) ?? -1) >= desdeMin) ?? null
}

const DIA_LARGO = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' })
/** «miércoles 21». */
export function diaLargoEs(fechaIso: string): string {
  const fecha = new Date(`${fechaIso}T12:00:00Z`)
  return `${DIA_LARGO.format(fecha)} ${Number(fechaIso.slice(8, 10))}`
}

export type FranjaDeAviso = { tono: 'ambar' | 'rojo'; texto: string }
export type HoraRecomendada =
  | {
      tipo: 'hora'
      hora: string
      aviso: string | null
      texto: string
      /** El día de la hora (fecha ISO) y cómo se dice («Viernes 27 · 17:00»). */
      dia: string
      cuando: string
      /** El porqué, debajo de la caja verde. */
      porque: string
      /** La franja de aparte de encima (ese día no llegas / no quedan plazas); null si el día de la parada vale. */
      franja: FranjaDeAviso | null
      /** Con otro día: la frase gris «Cuando añadas la reserva, lo pasamos al sábado en tu ruta.». */
      pasaAlDia: string | null
    }
  | { tipo: 'sin_plazas'; alternativa: string | null; texto: string; franja: FranjaDeAviso }

/** Lo que la recomendación necesita saber del viaje (V60): el día de llegada y desde cuándo puede estar allí el viajero. */
export interface ContextoDeHora {
  /** El día de llegada (fecha ISO) y la hora útil de su vuelo en minutos (`horaUtilMin`: aterriza + salir + trayecto + instalarse); null sin vuelo con hora. */
  fechaLlegada?: string | null
  horaUtilMin?: number | null
  /** «17:20»: la hora a la que aterriza (para decirlo en el aviso). */
  aterrizaHHMM?: string | null
  /** El sitio anterior de su día (para «Encaja después del Panteón»). */
  despuesDe?: string | null
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/**
 * Pura (V60): lo que dice la caja verde «TE RECOMENDAMOS» encima de «Reservar». NUNCA una hora antes de que pueda estar allí: el día de llegada, desde la hora útil del vuelo; los demás días, desde la hora
 * a la que la ruta le lleva (`horaRuta`). Es la PRIMERA hora libre que cabe DESPUÉS, no la más cercana. Si ese día no cabe ninguna (o no quedan plazas), la del día más cercano del viaje con hueco
 * (`diasDelViaje`: solo ahí; el más cercano al día de la parada, el más temprano si empatan), con la franja ámbar (no llegas) o roja (sin plazas) encima. Nada (null) sin fecha, sin datos o si no hay actividad con horas fijas.
 * Se calcula al pintar: cambiar el vuelo o el orden del día la recalcula sin pasar por Reorganizar.
 */
export function recomendarHora(datos: HorasEnRango | null, fechaParada: string | null, horaRuta: string | null, diasDelViaje: string[], contexto: ContextoDeHora = {}): HoraRecomendada | null {
  if (!datos || !datos.conHorasFijas || !fechaParada) return null
  const dia = datos.dias[fechaParada]
  if (!dia) return null
  const rutaMin = horaRuta ? aMinutos(horaRuta) : null
  const util = contexto.horaUtilMin ?? null
  const esLlegada = (f: string) => f === contexto.fechaLlegada && util != null
  // Desde cuándo puede estar allí ese día (null = no se sabe: sin hora de ruta y sin vuelo, no se recomienda).
  // V70 (V60-5): el día de llegada parte de LA MAYOR de las dos (hora útil del vuelo y hora a la que llega la ruta).
  const desdeEseDia = esLlegada(fechaParada) ? Math.max(util as number, rutaMin ?? 0) : rutaMin
  if (desdeEseDia == null) return null
  const aterriza = contexto.aterrizaHHMM ?? null
  const cuando = (f: string, h: string) => `${cap(diaLargoEs(f))} · ${h}`

  const buena = dia.sinPlazas ? null : primeraHoraDesde(dia.horas, desdeEseDia)
  if (buena) {
    const porque = esLlegada(fechaParada) && aterriza ? `Aterrizas a las ${aterriza}: a esta hora llegas con calma.` : contexto.despuesDe ? `Encaja después de ${contexto.despuesDe}.` : 'Encaja con tu ruta de ese día.'
    return { tipo: 'hora', hora: buena.hora, aviso: buena.aviso, texto: `Te recomendamos reservar a las ${buena.hora}${buena.aviso ? ` · ${buena.aviso}` : ''}`, dia: fechaParada, cuando: cuando(fechaParada, buena.hora), porque: `${porque}${buena.aviso ? ` ${buena.aviso}.` : ''}`, franja: null, pasaAlDia: null }
  }
  // Ese día no vale: sin plazas (dato de Civitatis, o ninguna hora libre) o no llega a ninguna.
  const sinPlazas = dia.sinPlazas || dia.horas.length === 0
  const franja: FranjaDeAviso = sinPlazas
    ? { tono: 'rojo', texto: `El ${diaLargoEs(fechaParada)} no quedan plazas` }
    : { tono: 'ambar', texto: esLlegada(fechaParada) && aterriza ? `El ${diaLargoEs(fechaParada)} no llegas: aterrizas a las ${aterriza}` : `El ${diaLargoEs(fechaParada)} no llegas a ninguna hora libre` }
  const base = new Date(`${fechaParada}T12:00:00Z`).getTime()
  const otros = diasDelViaje
    .filter((f) => f !== fechaParada)
    .map((f) => {
      const d = datos.dias[f]
      if (!d || d.sinPlazas || d.horas.length === 0) return null
      // Otro día: desde la hora de la ruta si cabe; si no, la primera del día (el de llegada, siempre después de su hora útil).
      const minimo = esLlegada(f) ? (util as number) : 0
      const h = primeraHoraDesde(d.horas, Math.max(minimo, rutaMin ?? 0)) ?? primeraHoraDesde(d.horas, minimo)
      return h ? { f, h } : null
    })
    .filter((x): x is { f: string; h: HoraLibre } => x !== null)
    .sort((a, b) => Math.abs(new Date(`${a.f}T12:00:00Z`).getTime() - base) - Math.abs(new Date(`${b.f}T12:00:00Z`).getTime() - base) || a.f.localeCompare(b.f))
  const otro = otros[0] ?? null
  if (!otro) return { tipo: 'sin_plazas', alternativa: null, texto: franja.texto, franja }
  const semana = diaLargoEs(otro.f).split(' ')[0]
  return {
    tipo: 'hora',
    hora: otro.h.hora,
    aviso: otro.h.aviso,
    texto: `${franja.texto}. Te recomendamos el ${diaLargoEs(otro.f)} a las ${otro.h.hora}`,
    dia: otro.f,
    cuando: cuando(otro.f, otro.h.hora),
    porque: `${sinPlazas ? 'El día más cercano con plazas.' : 'El primer día que te encaja.'}${otro.h.aviso ? ` ${otro.h.aviso}.` : ''}`,
    franja,
    pasaAlDia: `Cuando añadas la reserva, lo pasamos al ${semana} en tu ruta.`,
  }
}

/** Las horas libres de cada día del viaje para una entrada (siempre frescas: las plazas tienen que estar al día). `clave` null, o el interruptor apagado, no pide nada. */
export function useHorasEnRango(lugar: string | null, desde: string | null, hasta: string | null, destino: string, clave: string | null): HorasEnRango | null {
  return useHorasEnRangoConEstado(lugar, desde, hasta, destino, clave).datos
}

/** (V114b, punto 7) Lo mismo, diciendo también si la respuesta aún está en camino (para no enseñar horas que luego cambian: mientras tanto, huecos sin números). Misma consulta, misma frecuencia y mismo tamaño (una por apertura de la hoja, 2-4 KB). */
export function useHorasEnRangoConEstado(lugar: string | null, desde: string | null, hasta: string | null, destino: string, clave: string | null): { datos: HorasEnRango | null; cargando: boolean } {
  const activo = civitatisActiva() && Boolean(lugar) && Boolean(desde) && Boolean(hasta) && Boolean(clave)
  const [resultado, setResultado] = useState<{ clave: string; datos: HorasEnRango | null } | null>(null)
  useEffect(() => {
    if (!activo || !lugar || !desde || !hasta || !clave) return undefined
    let cancelado = false
    cabecerasConSesion()
      .then((headers) => fetch(`/api/civitatis/horas-rango?${new URLSearchParams({ lugar, desde, hasta, destino, fresco: '1', moneda: monedaDeVista() }).toString()}`, { headers }))
      .then((r) => (r.ok ? r.json() : null))
      .then((cuerpo: { ok?: boolean; datos?: HorasEnRango } | null) => {
        if (!cancelado) setResultado({ clave, datos: cuerpo?.ok && cuerpo.datos?.dias ? cuerpo.datos : null })
      })
      .catch(() => {
        if (!cancelado) setResultado({ clave, datos: null })
      })
    return () => {
      cancelado = true
    }
  }, [activo, lugar, desde, hasta, destino, clave])
  const llego = activo && resultado?.clave === clave
  return { datos: llego ? resultado.datos : null, cargando: activo && !llego }
}
