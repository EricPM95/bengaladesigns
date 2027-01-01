// LEER UN BILLETE (10S5, M): la parte del servidor. El billete (PDF, foto o captura de una tarjeta de embarque o de un billete de tren, autobús o barco) se lee con IA y se devuelve ya y
// sin más: NO se guarda en ningún sitio (ni caché, ni base de datos) y NO se escribe su contenido en ningún registro (solo el coste, por `logCallCost`). La clave de Claude vive aquí, nunca en el cliente.
// El nombre del pasajero NO se pide ni se devuelve: no hace falta para nada.

import { LEER_ALOJAMIENTO_SISTEMA, limpiarLecturaAlojamiento } from './lecturaAlojamiento.js'
import { LEER_COCHE_SISTEMA, limpiarLecturaCoche } from './lecturaCoche.js'

export const LEER_BILLETE_SISTEMA = `Lees billetes (tarjetas de embarque, billetes de tren, autobús o barco; en PDF, foto o captura de pantalla, casi siempre en español, inglés, italiano, francés o alemán) para una app de viajes. Devuelves SOLO un JSON, sin texto alrededor, con estos campos (lo que no aparezca claro: null):
{"modo": "avion"|"tren"|"bus"|"ferry"|null,
 "numero": número de vuelo con la compañía y un espacio ("VY 6102") o número de tren sin la palabra "Tren" ("03180", "Frecciarossa 9612" -> "9612"), o null,
 "compania": nombre de la compañía ("Vueling", "Trenitalia", "Renfe", "Iryo") o null,
 "localizador": código de reserva (PNR, "Localizador", "Booking reference", "Codice prenotazione") o null,
 "fecha": "YYYY-MM-DD" del día de SALIDA o null (si no trae el año, usa el que te indico),
 "fecha_llegada": "YYYY-MM-DD" solo si la llegada es otro día, si no null,
 "hora_salida": "HH:MM" 24 h, hora LOCAL de salida, o null,
 "hora_llegada": "HH:MM" 24 h, hora LOCAL de llegada, o null,
 "origen":  {"ciudad": texto|null, "codigo": código IATA de 3 letras del aeropuerto si lo trae (o null; en tren, null), "nombre": nombre tal cual del aeropuerto o estación, "terminal": solo el número o la letra ("1", "2B"; sin la palabra Terminal)|null, "puerta": texto|null},
 "destino": {"ciudad": texto|null, "codigo": ..., "nombre": ..., "terminal": ..., "puerta": ...},
 "asiento": "14C" o null,
 "hora_embarque": "HH:MM" 24 h, la hora de embarque ("Boarding", "Embarque", "Imbarco") si sale impresa, o null,
 "equipaje": el equipaje que incluye el billete tal como lo dice, en pocas palabras ("1 maleta 23 kg"), o null,
 "pasajeros": los pasajeros tal como salen impresos, [{"nombre": nombre y apellidos, "bebe": false, "equipaje": el equipaje de ESA persona si el documento lo dice por pasajero ("1 maleta 23 kg", "equipaje de mano") o null}]; un bebé ("+ bebé", "infant", "neonato") es su propia entrada {"nombre": su nombre si sale o null, "bebe": true}; si no sale ninguno, null,
 "precio_total": lo que se pagó por TODO el documento, como número, o null si no se ve claro,
 "moneda": código de 3 letras de ese precio, o null,
 "coche": en tren, el coche o vagón ("003") o null,
 "altura": en tren, la planta o el piso del asiento si sale impreso ("Piso de arriba", "Upper deck", "Piano inferiore"), tal cual, o null,
 "codigo_caja": si en la imagen o en alguna página se ve el código de barras 2D (QR, Aztec o PDF417) que escanean al embarcar: {"pagina": número de página empezando en 1 (1 si es una imagen), "x0": 0..1, "y0": 0..1, "x1": 0..1, "y1": 0..1} como fracciones del ancho y del alto de esa página, ajustado al código; si no se ve ninguno, null,
 "tramos": SOLO si el documento trae MÁS de un viaje (la ida y la vuelta de una confirmación de compra, o un viaje con escala): la lista, en el orden del documento, de TODOS los tramos (el primero también), cada uno {"numero":..., "compania":..., "fecha":..., "fecha_llegada":..., "hora_salida":..., "hora_llegada":..., "origen": {"ciudad","codigo","nombre","terminal","puerta"}, "destino": {...}, "asiento":...} con las mismas reglas de arriba, máximo 8; si trae un solo viaje, null}
Los campos de arriba (sin "tramos") son los del PRIMER tramo. No inventes nada. Del pasajero SOLO el nombre: nunca su documento de identidad, su fecha de nacimiento ni datos de pago.`

export const LEER_ENTRADA_SISTEMA = `Lees entradas (a museos, monumentos, visitas, Free Tour y excursiones; en PDF, foto o captura de pantalla, casi siempre en español, inglés, italiano, francés o alemán) para una app de viajes. Devuelves SOLO un JSON, sin texto alrededor, con estos campos (lo que no aparezca claro: null):
{"fecha": "YYYY-MM-DD" del día de la visita o null (si no trae el año, usa el que te indico),
 "hora": "HH:MM" 24 h, hora de entrada o de inicio de la visita, o null,
 "personas": número entero de personas o entradas que cubre este documento (adultos + niños), o null si no se ve,
 "localizador": código de reserva ("Localizador", "Booking reference", "Codice prenotazione", "Order number") o null,
 "precio_total": lo que se pagó por todo el documento, como número, o null si no se ve claro,
 "moneda": código de tres letras de ese precio ("EUR", "GBP"…) o null,
 "es_bono": true SOLO si el documento dice que es un bono o vale que hay que canjear por la entrada en taquilla; si no, false,
 "codigo_caja": si en la imagen o en alguna página se ve el código de barras 2D (QR, Aztec o PDF417) que escanean al entrar: {"pagina": número de página empezando en 1 (1 si es una imagen), "x0": 0..1, "y0": 0..1, "x1": 0..1, "y1": 0..1} como fracciones del ancho y del alto de esa página, ajustado al código; si no se ve ninguno, null}
No inventes nada. No devuelvas el nombre de ninguna persona.`


// (V65) Un documento con VARIAS entradas (un PDF de varias páginas, o una captura con varias): una por persona. Aquí SÍ se leen los nombres (solo para repartirlas entre las personas de la entrada, en el móvil; no se guardan en el servidor).
export const LEER_ENTRADAS_VARIAS_SISTEMA = `Lees un documento con VARIAS entradas (a museos, monumentos, visitas, Free Tour y excursiones; en PDF de varias páginas, foto o captura de pantalla) para una app de viajes. Cada entrada suele llevar su propio código de barras 2D y el nombre de su titular. Devuelves SOLO un JSON, sin texto alrededor, con este campo:
{"entradas": [ una por cada código 2D (QR, Aztec o PDF417) que escanean al entrar, en el orden en que aparecen:
  {"nombre": nombre y apellidos del titular tal cual salen escritos junto a ese código, o null si no se ve ninguno,
   "localizador": código de reserva de esa entrada o null,
   "codigo_caja": {"pagina": número de página empezando en 1 (1 si es una imagen), "x0": 0..1, "y0": 0..1, "x1": 0..1, "y1": 0..1} como fracciones del ancho y del alto de esa página, ajustado al código}
],
"precio_total": lo que se pagó por TODO el documento (todas las personas juntas), como número, o null si no se ve claro,
"moneda": código de tres letras de ese precio ("EUR", "GBP"…) o null }
Máximo 20 entradas. Si no ves ningún código, {"entradas": []}. No inventes nada: un nombre que no se lea con claridad, null.`
// (10R §4) El billete de una EXCURSIÓN (Civitatis y similares): localizador, nombre, día, hora, punto de encuentro, personas y el código. Sin nombres de personas.
export const LEER_EXCURSION_SISTEMA = `Lees el billete o el bono de una excursión (visita guiada, excursión de un día, tour; en PDF, foto o captura de pantalla, casi siempre en español, inglés o italiano) para una app de viajes. Devuelves SOLO un JSON, sin texto alrededor, con estos campos (lo que no aparezca claro: null):
{"nombre": nombre de la excursión tal cual, o null,
 "localizador": código de reserva ("Localizador", "Booking reference", "Codice prenotazione", "Número de pedido", "Voucher") o null,
 "fecha": "YYYY-MM-DD" del día de la excursión o null (si no trae el año, usa el que te indico),
 "hora": "HH:MM" 24 h, hora de inicio o de encuentro, o null,
 "punto_encuentro": dónde hay que presentarse (nombre del sitio y dirección si la trae, en una frase corta), o null,
 "personas": número entero de personas que cubre el documento (adultos + niños), o null si no se ve,
 "precio_total": lo que se pagó por todo el documento, como número, o null si no se ve claro,
 "moneda": código de tres letras de ese precio ("EUR", "GBP"…) o null,
 "es_bono": true SOLO si el documento dice que es un bono o vale que hay que canjear por la entrada en taquilla; si no, false,
 "codigo_caja": si en la imagen o en alguna página se ve el código de barras 2D (QR, Aztec o PDF417) que escanean: {"pagina": número de página empezando en 1 (1 si es una imagen), "x0": 0..1, "y0": 0..1, "x1": 0..1, "y1": 0..1} como fracciones del ancho y del alto de esa página, ajustado al código; si no se ve ninguno, null}
No inventes nada. No devuelvas el nombre de ninguna persona ni teléfonos.`

// (V107b) Todos los documentos: además de lo suyo, la IA dice QUÉ parece el documento (para avisar si se sube en el bloque equivocado: «Esto parece la reserva de un hotel»). Es una palabra más de respuesta; no hay llamada nueva.
export const TIPO_DOCUMENTO_SUFIJO = `
Añade además al JSON el campo "tipo_documento": qué parece este documento: "vuelo" | "tren" | "bus" | "ferry" | "alojamiento" | "entrada" | "excursion" | "coche" | "otro" (o null si no se sabe). Si el documento no es del tipo que se te pide, rellena "tipo_documento" y deja el resto en null.
Solo en ese caso (te han pedido OTRA cosa) y si el documento es una entrada o una excursión, añade además "entrada_leida": {"sitio": nombre del monumento, museo o actividad, "fecha": "YYYY-MM-DD", "hora": "HH:MM", "personas": número, "localizador": nº de reserva}; lo que no veas, null.`
const TIPOS_DOCUMENTO = ['vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'entrada', 'excursion', 'coche', 'otro']
/** Lo que parece el documento, limpio (null si no se sabe). */
export const limpiarTipoDocumento = (v) => (typeof v === 'string' && TIPOS_DOCUMENTO.includes(v.trim().toLowerCase()) ? v.trim().toLowerCase() : null)

/** (V129q §2) La entrada vista en un papel pedido como otra cosa, limpia (null si no hay). */
export function limpiarEntradaDeOtroBloque(crudo) {
  const e = crudo?.entrada_leida
  if (!e || !['entrada', 'excursion'].includes(limpiarTipoDocumento(crudo?.tipo_documento))) return null
  return {
    sitio: texto(e.sitio, 80),
    fecha: typeof e.fecha === 'string' && FECHA.test(e.fecha) ? e.fecha : null,
    hora: typeof e.hora === 'string' && HORA.test(e.hora) ? e.hora.padStart(5, '0') : null,
    personas: Number.isInteger(e.personas) && e.personas > 0 ? e.personas : null,
    localizador: texto(e.localizador, 40),
  }
}

const HORA = /^([01]?\d|2[0-3]):[0-5]\d$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

const texto = (v, max = 80) => (typeof v === 'string' && v.replace(/\s+/g, ' ').trim() ? v.replace(/\s+/g, ' ').trim().slice(0, max) : null)

function punto(p) {
  const codigo = texto(p?.codigo, 5)?.toUpperCase() ?? null
  return {
    ciudad: texto(p?.ciudad),
    codigo: codigo && /^[A-Z]{3}$/.test(codigo) ? codigo : null,
    nombre: texto(p?.nombre, 100),
    terminal: texto(p?.terminal, 20)?.replace(/^terminal\s*/i, '').replace(/^t(?=\d)/i, '') || null,
    puerta: texto(p?.puerta, 20),
  }
}

/** Limpia lo que devuelve la IA: solo campos con la forma buena; el resto, null. Del pasajero, solo el nombre y si es un bebé. */
export function limpiarLecturaBillete(crudo) {
  const c = crudo && typeof crudo === 'object' ? crudo : {}
  const hora = (v) => { const t = texto(v, 5); return t && HORA.test(t) ? t.padStart(5, '0') : null }
  const fecha = (v) => { const t = texto(v, 10); return t && FECHA.test(t) ? t : null }
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null)
  const caja = c.codigo_caja && typeof c.codigo_caja === 'object' ? c.codigo_caja : null
  const caja4 = caja ? { x0: num(caja.x0), y0: num(caja.y0), x1: num(caja.x1), y1: num(caja.y1) } : null
  const cajaBuena = caja4 && Object.values(caja4).every((v) => v != null) && caja4.x1 > caja4.x0 && caja4.y1 > caja4.y0
  return {
    modo: ['avion', 'tren', 'bus', 'ferry'].includes(c.modo) ? c.modo : null,
    numero: texto(c.numero, 20),
    compania: texto(c.compania, 60),
    localizador: texto(c.localizador, 30),
    fecha: fecha(c.fecha),
    fecha_llegada: fecha(c.fecha_llegada),
    hora_salida: hora(c.hora_salida),
    hora_llegada: hora(c.hora_llegada),
    origen: punto(c.origen),
    destino: punto(c.destino),
    asiento: texto(c.asiento, 8)?.toUpperCase() ?? null,
    coche: texto(c.coche, 8),
    altura: texto(c.altura, 30),
    hora_embarque: hora(c.hora_embarque),
    equipaje: texto(c.equipaje, 40),
    // (V127b) Solo el nombre (y si es un bebé): para saber quién va.
    pasajeros: Array.isArray(c.pasajeros) ? c.pasajeros.slice(0, 9).map((p) => ({ nombre: texto(p?.nombre, 80), bebe: p?.bebe === true, ...(texto(p?.equipaje, 40) ? { equipaje: texto(p.equipaje, 40) } : {}) })).filter((p) => p.nombre || p.bebe) : null,
    total: precioLeido(c),
    codigo_caja: cajaBuena ? { pagina: Number.isInteger(caja.pagina) && caja.pagina >= 1 && caja.pagina <= 20 ? caja.pagina : 1, ...caja4 } : null,
    // (V107b) Ida y vuelta (o escalas) en el mismo documento: todos los tramos, cada uno limpio y sin código. Un solo viaje: null.
    tramos: Array.isArray(c.tramos) && c.tramos.length > 1 ? c.tramos.slice(0, 8).map((t) => limpiarTramo(t, hora, fecha)) : null,
  }
}

function limpiarTramo(t, hora, fecha) {
  const c = t && typeof t === 'object' ? t : {}
  return {
    numero: texto(c.numero, 20),
    compania: texto(c.compania, 60),
    fecha: fecha(c.fecha),
    fecha_llegada: fecha(c.fecha_llegada),
    hora_salida: hora(c.hora_salida),
    hora_llegada: hora(c.hora_llegada),
    origen: punto(c.origen),
    destino: punto(c.destino),
    asiento: texto(c.asiento, 8)?.toUpperCase() ?? null,
  }
}

/** Limpia lo que devuelve la IA al leer una entrada: solo campos con la forma buena; el resto, null. */
/** «precio_total» + «moneda», si tienen buena forma. */
function precioLeido(c) {
  const precio = Number(c?.precio_total)
  const moneda = typeof c?.moneda === 'string' && /^[A-Za-z]{3}$/.test(c.moneda.trim()) ? c.moneda.trim().toUpperCase() : null
  return Number.isFinite(precio) && precio > 0 && precio < 100000 && moneda ? { amount: Math.round(precio * 100) / 100, currency: moneda } : null
}

export function limpiarLecturaEntrada(crudo) {
  const c = crudo && typeof crudo === 'object' ? crudo : {}
  const base = limpiarLecturaBillete({ fecha: c.fecha, hora_salida: c.hora, localizador: c.localizador, codigo_caja: c.codigo_caja })
  const n = typeof c.personas === 'number' ? Math.round(c.personas) : typeof c.personas === 'string' && /^\d{1,2}$/.test(c.personas.trim()) ? Number(c.personas) : null
  return {
    fecha: base.fecha,
    hora: base.hora_salida,
    personas: n != null && n >= 1 && n <= 50 ? n : null,
    localizador: base.localizador,
    codigo_caja: base.codigo_caja,
    // (V126b §2) El precio y si es un bono para canjear.
    total: precioLeido(c),
    es_bono: c.es_bono === true,
  }
}

/** (V65) Limpia lo que devuelve la IA al leer un documento con varias entradas: lista de {nombre, localizador, codigo_caja}; lo que no tiene la forma buena, fuera. */
export function limpiarLecturaEntradasVarias(crudo) {
  const lista = Array.isArray(crudo?.entradas) ? crudo.entradas.slice(0, 20) : []
  const precio = Number(crudo?.precio_total)
  const moneda = typeof crudo?.moneda === 'string' && /^[A-Za-z]{3}$/.test(crudo.moneda.trim()) ? crudo.moneda.trim().toUpperCase() : null
  return {
    // (V121b §3) El precio de todo el documento, para proponer la parte de quienes van.
    total: Number.isFinite(precio) && precio > 0 && precio < 100000 && moneda ? { amount: Math.round(precio * 100) / 100, currency: moneda } : null,
    entradas: lista
      .map((e) => {
        const base = limpiarLecturaBillete({ localizador: e?.localizador, codigo_caja: e?.codigo_caja })
        return { nombre: texto(e?.nombre, 80), localizador: base.localizador, codigo_caja: base.codigo_caja }
      })
      .filter((e) => e.codigo_caja),
  }
}

/** Limpia lo que devuelve la IA al leer una excursión: solo campos con la forma buena; el resto, null. */
export function limpiarLecturaExcursion(crudo) {
  const c = crudo && typeof crudo === 'object' ? crudo : {}
  const e = limpiarLecturaEntrada(c)
  return {
    nombre: texto(c.nombre, 120),
    localizador: e.localizador,
    fecha: e.fecha,
    hora: e.hora,
    punto_encuentro: texto(c.punto_encuentro, 160),
    personas: e.personas,
    codigo_caja: e.codigo_caja,
    total: e.total,
    es_bono: e.es_bono,
  }
}

/** (V129c) ¿La lectura no ha traído ningún dato? (todo null, false o vacío). */
export function lecturaVacia(limpio) {
  const algo = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === 'object' ? Object.values(v).some(algo) : v !== null && v !== undefined && v !== false && v !== '')
  return !algo(limpio)
}

// ── Quién puede leer, cuánto y de qué tamaño (10S8 §1) ───────────────────────────────────────────────────────────────────────────────────
// Cada lectura cuesta dinero (una llamada a Claude). Antes de leer el cuerpo —que puede pesar decenas de MB— se mira, solo con la cabecera: sesión de una cuenta (no anónima),
// pase (de esa persona o el de grupo del viaje, que `pases_de` ya cuenta) y el límite del día. Sin sesión o sin pase se responde con error y NO se llama a Claude.
export const MAX_LECTURAS_AL_DIA = 15
/** (V126a §3) Tope invisible de lecturas con IA por viaje, sumando todas las personas. Se cambia SOLO aquí. */
export const MAX_LECTURAS_POR_VIAJE = 30
export const TEXTO_LIMITE_VIAJE = 'Ya hemos leído muchos archivos de este viaje. Escribe los datos a mano.'
export const MAX_ARCHIVO_BYTES = 10 * 1024 * 1024
export const TEXTO_SIN_SESION = 'Entra en tu cuenta para leer documentos. Puedes añadir los datos a mano.'
export const TEXTO_SIN_PASE = 'Leer documentos es parte del Pase Roma. Puedes añadir los datos a mano.'
export const TEXTO_LIMITE = 'Has leído muchos documentos hoy. Puedes añadir los datos a mano.'
export const TEXTO_GRANDE = 'El archivo es demasiado grande. Prueba con una captura.'
export const TEXTO_NO_DISPONIBLE = 'Ahora mismo no podemos leer documentos. Puedes añadir los datos a mano.'
/** El modelo que lee los documentos (10S8: prueba Haiku frente a Sonnet, ver docs/dias/INFORME_TANDA10B.md › 10S8). */
export const MODELO_LECTURA = 'claude-haiku-4-5'

const hoyUtc = (ahora) => ahora().toISOString().slice(0, 10)
const bytesDeBase64 = (b64) => Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0)

/** ¿Tiene esta cuenta un pase que vale hoy? `pases_de` (migración 0026) trae los suyos y los de grupo en los que está. Un pase anulado o ya terminado no vale para AÑADIR documentos (lo ya guardado se sigue viendo). */
export async function tienePaseVigente(admin, uid, hoy) {
  const { data, error } = await admin.rpc('pases_de', { p_uid: uid })
  if (error) throw new Error(`pases_de: ${error.message}`)
  const lista = Array.isArray(data) ? data : []
  return lista.some((p) => p?.estado === 'activo' && !(p.viaje?.fin && hoy > p.viaje.fin))
}

/**
 * POST /api/read-ticket  {file: {media_type, data(base64)}, mode?, year_hint?, tipo?}  →  la lectura limpia.
 * `deps`: { anthropic, MODEL, logCallCost, extractJsonText, logAnthropicError } (los de index.js) y, de 10S8: `express`, `admin` (Supabase con la clave de servicio), `quienEs`, `tokenDe`,
 * `ahora` y `lecturas` (el contador del día; en memoria del servidor: un reinicio lo pone a cero y en Vercel es por instancia).
 * El pase se exige con el cobro ENCENDIDO para esa cuenta (`cobroPara`). Con el cobro apagado el acceso es completo y se lee sin pase (Eric, V103k; sustituye a lo del 31-oct), con sesión y con el límite del día.
 * Sin `cobroPara` o sin la clave de servicio, se cierra (no se abre).
 */
export function registrarLeerBillete(app, deps) {
  const { anthropic, MODEL, logCallCost, extractJsonText, logAnthropicError, admin = null, quienEs, tokenDe, ahora = () => new Date(), lecturas = new Map(), express, cobroPara = async () => true, sinTope = () => false, sinPaseDePrueba = async () => false, diaDePrueba = async () => false } = deps
  const modeloLectura = deps.modeloLectura ?? MODELO_LECTURA ?? MODEL
  const clave = (uid) => `${uid}|${hoyUtc(ahora)}`
  // El contador del día: en la tabla `lecturas_de_documentos` (migración 0073; vale en Vercel y tras reinicios) y, si la 0073 aún no está aplicada (o la base falla), en memoria del servidor SIN romper nada.
  const enMemoria = {
    reservar: (uid) => {
      for (const k of [...lecturas.keys()]) if (!k.endsWith(`|${hoyUtc(ahora)}`)) lecturas.delete(k) // (se tiran los días pasados)
      if ((lecturas.get(clave(uid)) ?? 0) >= MAX_LECTURAS_AL_DIA) return false
      lecturas.set(clave(uid), (lecturas.get(clave(uid)) ?? 0) + 1)
      return true
    },
    liberar: (uid) => lecturas.set(clave(uid), Math.max(0, (lecturas.get(clave(uid)) ?? 1) - 1)),
  }
  const reservar = async (uid) => {
    try {
      const { data, error } = await admin.rpc('registrar_lectura', { p_uid: uid, p_limite: MAX_LECTURAS_AL_DIA })
      if (!error && typeof data === 'boolean') return { puede: data, tabla: true }
      if (!avisadoSinTabla) { avisadoSinTabla = true; console.warn('[read-ticket] sin la tabla de lecturas (¿falta aplicar la 0073?): contador en memoria.', error?.message ?? '') }
    } catch (e) {
      console.warn('[read-ticket] contador en la base caído, contador en memoria:', e?.message ?? e)
    }
    return { puede: enMemoria.reservar(uid), tabla: false }
  }
  const liberar = async (uid, tabla) => {
    if (tabla) await Promise.resolve(admin.rpc('devolver_lectura', { p_uid: uid })).catch(() => {})
    else enMemoria.liberar(uid)
  }
  let avisadoSinTabla = false

  // (V126a §3) El contador del viaje: tabla `lecturas_por_viaje` (0113); sin ella, en memoria. Una llamada a la base por lectura (~0,1 KB).
  const porViaje = new Map()
  const reservarViaje = async (trip) => {
    try {
      const { data, error } = await admin.rpc('registrar_lectura_de_viaje', { p_trip: trip, p_limite: MAX_LECTURAS_POR_VIAJE })
      if (!error && typeof data === 'boolean') return { puede: data, tabla: true }
    } catch {
      /* sin la base: en memoria */
    }
    const n = porViaje.get(trip) ?? 0
    if (n >= MAX_LECTURAS_POR_VIAJE) return { puede: false, tabla: false }
    porViaje.set(trip, n + 1)
    return { puede: true, tabla: false }
  }
  const liberarViaje = async ({ trip, tabla }) => {
    if (tabla) await Promise.resolve(admin.rpc('devolver_lectura_de_viaje', { p_trip: trip })).catch(() => {})
    else porViaje.set(trip, Math.max(0, (porViaje.get(trip) ?? 1) - 1))
  }

  // 1. La puerta: sin leer el cuerpo.
  const puerta = async (req, res, next) => {
    try {
      if (!admin || !quienEs || !tokenDe) return res.status(503).json({ error: TEXTO_NO_DISPONIBLE, codigo: 'no_disponible' })
      const usuario = await quienEs(admin, tokenDe(req))
      if (!usuario || usuario.is_anonymous === true) return res.status(401).json({ error: TEXTO_SIN_SESION, codigo: 'sin_sesion' })
      // (V129r §1) El administrador en «Sin pase (prueba)» tampoco lee, aunque su cuenta tenga pase. 1 fila (<0,1 KB) por lectura.
      if (await sinPaseDePrueba(usuario.id)) return res.status(403).json({ error: TEXTO_SIN_PASE, codigo: 'sin_pase' })
      // (V133f §1) La relectura por detrás (`X-Relectura`) vale también el día de prueba de esa cuenta; subir un papel a mano sigue siendo del pase. 1 fila de `hoy_prueba` (<0,1 KB), solo en relecturas sin pase.
      if ((await cobroPara(usuario.id)) && !(await tienePaseVigente(admin, usuario.id, hoyUtc(ahora))) && !(req.headers?.['x-relectura'] === '1' && (await diaDePrueba(usuario.id, hoyUtc(ahora))))) return res.status(403).json({ error: TEXTO_SIN_PASE, codigo: 'sin_pase' })
      // (V129j §1) El administrador con el «Modo viajes de prueba» no tiene topes (ni el del día ni el del viaje).
      req.sinTope = Boolean(sinTope(usuario))
      const { puede, tabla } = req.sinTope ? { puede: true, tabla: false } : await reservar(usuario.id) // se apunta ya (atómico: dos peticiones a la vez no se cuelan); se devuelve si al final no se llama a Claude
      if (!puede) return res.status(429).json({ error: TEXTO_LIMITE, codigo: 'limite' })
      req.usuarioLectura = usuario
      req.lecturaEnTabla = tabla
      next()
    } catch (error) {
      console.error('[read-ticket] puerta:', error?.message ?? error)
      res.status(503).json({ error: TEXTO_NO_DISPONIBLE, codigo: 'no_disponible' })
    }
  }
  // 2. El cuerpo, con tope propio (el general de index.js se salta esta ruta): pasa solo quien ha entrado.
  const cuerpo = (req, res, next) =>
    express.json({ limit: '24mb' })(req, res, (error) => {
      if (!error) return next()
      void liberar(req.usuarioLectura.id, req.lecturaEnTabla)
      const grande = error.status === 413 || error.type === 'entity.too.large'
      res.status(grande ? 413 : 400).json(grande ? { error: TEXTO_GRANDE, codigo: 'grande' } : { error: 'Falta el archivo del billete.' })
    })

  app.post('/api/read-ticket', puerta, cuerpo, async (req, res) => {
    const uid = req.usuarioLectura.id
    let delViaje = null
    const devolver = async () => {
      await liberar(uid, req.lecturaEnTabla)
      if (delViaje) await liberarViaje(delViaje)
    }
    const { file, files, mode, year_hint: yearHint, tipo } = req.body ?? {}
    const esEntrada = tipo === 'entrada'
    const esExcursion = tipo === 'excursion' // 10R §4: el billete de una excursión
    const esAlojamiento = tipo === 'alojamiento'// 10S7 §5: la reserva de un hotel (server/billete/lecturaAlojamiento.js)
    const esCoche = tipo === 'coche' // 6-nov: la reserva de un coche de alquiler (server/billete/lecturaCoche.js)
    const esVarias = tipo === 'entradas_varias' // V65: un documento con varias entradas, una por persona
    const archivoValido = (f) => f && typeof f.data === 'string' && ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'].includes(f.media_type)
    // (V75 §5b) Un PDF grande con varias entradas llega como una imagen por página (`files`, hasta 20): UNA sola lectura (la puerta ya apuntó una), con todas las páginas en la misma llamada.
    const paginasSueltas = Array.isArray(files) ? files.slice(0, esVarias ? 20 : 10) : null
    const hayArchivo = paginasSueltas ? paginasSueltas.length > 0 && paginasSueltas.every((f) => archivoValido(f) && f.media_type !== 'application/pdf') : archivoValido(file)
    if (!hayArchivo) {
      await devolver()
      res.status(400).json({ error: 'Falta el archivo del billete.' })
      return
    }
    if ((paginasSueltas ? paginasSueltas.reduce((t, f) => t + bytesDeBase64(f.data), 0) : bytesDeBase64(file.data)) > MAX_ARCHIVO_BYTES) {
      await devolver()
      res.status(413).json({ error: TEXTO_GRANDE, codigo: 'grande' })
      return
    }
    const trip = typeof req.body?.trip_id === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(req.body.trip_id) ? req.body.trip_id : null
    if (trip && !req.sinTope) {
      const r = await reservarViaje(trip)
      if (!r.puede) {
        await devolver()
        res.status(429).json({ error: TEXTO_LIMITE_VIAJE, codigo: 'limite_viaje' })
        return
      }
      delViaje = { trip, tabla: r.tabla }
    }
    try {
      const intro = `Año por defecto: ${Number.isInteger(yearHint) ? yearHint : new Date().getFullYear()}.${esEntrada || esAlojamiento || esExcursion || esCoche || esVarias ? '' : ['avion', 'tren', 'bus', 'ferry'].includes(mode) ? ` Es un billete de ${{ avion: 'avión', tren: 'tren', bus: 'autobús', ferry: 'barco' }[mode]}.` : ''}`
      const contenido = paginasSueltas
        ? [
            ...paginasSueltas.flatMap((f, i) => [
              { type: 'text', text: `Página ${i + 1} de ${paginasSueltas.length}:` },
              { type: 'image', source: { type: 'base64', media_type: f.media_type, data: f.data } },
            ]),
            { type: 'text', text: `${intro} ${esVarias ? 'Las páginas del documento llegan' : 'Son capturas del MISMO documento (una sola reserva) y llegan'} como imágenes separadas, en orden: el número de «pagina» de cada codigo_caja es el de su imagen (1 a ${paginasSueltas.length}).` },
          ]
        : [
        file.media_type === 'application/pdf'
          ? { type: 'document', source: { type: 'base64', media_type: file.media_type, data: file.data } }
          : { type: 'image', source: { type: 'base64', media_type: file.media_type, data: file.data } },
        { type: 'text', text: intro },
      ]
      const respuesta = await anthropic.messages.create({ model: modeloLectura, max_tokens: esVarias ? 1800 : esCoche || esAlojamiento || esExcursion || esEntrada ? 700 : 1600, system: (esVarias ? LEER_ENTRADAS_VARIAS_SISTEMA : esCoche ? LEER_COCHE_SISTEMA : esAlojamiento ? LEER_ALOJAMIENTO_SISTEMA : esExcursion ? LEER_EXCURSION_SISTEMA : esEntrada ? LEER_ENTRADA_SISTEMA : LEER_BILLETE_SISTEMA) + (esVarias ? '' : TIPO_DOCUMENTO_SUFIJO), messages: [{ role: 'user', content: contenido }] })
      // (El coste de CADA lectura sale en el registro: `[cost] … read-ticket / read-entry-ticket / read-lodging-booking`, con el modelo.)
      logCallCost(esVarias ? 'read-entries-ticket' : esCoche ? 'read-car-booking' : esAlojamiento ? 'read-lodging-booking' : esExcursion ? 'read-excursion-ticket' : esEntrada ? 'read-entry-ticket' : 'read-ticket', respuesta, modeloLectura)
      const bloque = respuesta.content.find((b) => b.type === 'text')
      if (!bloque) throw new Error('Respuesta de Claude sin bloque de texto')
      const crudo = JSON.parse(extractJsonText(bloque.text))
      const limpio = esVarias ? limpiarLecturaEntradasVarias(crudo) : esCoche ? limpiarLecturaCoche(crudo) : esAlojamiento ? limpiarLecturaAlojamiento(crudo) : esExcursion ? limpiarLecturaExcursion(crudo) : esEntrada ? limpiarLecturaEntrada(crudo) : limpiarLecturaBillete(crudo)
      // (V129c) Una lectura vacía no cuenta para los topes (ni el del día ni el del viaje).
      if (lecturaVacia(limpio)) await devolver()
      // (V129q §2) Subida en otro bloque: lo de la entrada viaja en la misma lectura, para no gastar otra.
      const otra = !esEntrada && !esExcursion ? limpiarEntradaDeOtroBloque(crudo) : null
      res.json(esVarias ? limpio : { ...limpio, parece: limpiarTipoDocumento(crudo?.tipo_documento), ...(otra ? { entrada_leida: otra } : {}) })
    } catch (error) {
      logAnthropicError('read-ticket', error)
      await devolver() // (V129c) una lectura que falla no cuenta
      res.status(502).json({ error: 'No hemos podido leer el billete. Puedes añadirlo a mano.' })
    }
  })
}
