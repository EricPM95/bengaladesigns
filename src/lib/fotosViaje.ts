import { supabase } from './supabaseClient'
import { firmarConCache, olvidarUrlFirmada } from './urlsFirmadas'
import { bootstrapTraveler } from './tripPersistence'
import { cuentasActivas } from './cuentas'
import { leerDatosDeFoto, type DatosDeFoto } from './exifFoto'
import { idsDeFotosDelViaje } from './idDeFotosDelViaje'
import { sitioDeLaFoto } from './sitioDeLaFoto'
import type { Route } from './types'

/**
 * Las fotos del viaje (Tanda 6z3, punto 6): el viajero hace o sube fotos durante el viaje y se
 * ven luego en «Después del viaje». Bucket PRIVADO `fotos-viaje` + tabla `trip_photos` (ver
 * supabase/migrations/0018_fotos_viaje.sql), con la misma sesión anónima que el resto de la app.
 *
 * Privacidad: la ubicación de una foto sale de la PARADA a la que se asocia, nunca de la foto.
 * Por eso antes de subir se re-codifica el JPEG con un canvas (que ya descarta el EXIF) y, por
 * seguridad, el resultado pasa SIEMPRE por `quitarMetadatosJpeg`.
 *
 * TODO degrada a silencio, como placeLikesApi.ts: sin Supabase configurado, o con la migración 0018
 * sin aplicar, listar devuelve [] y subir/borrar devuelven un error en palabras sencillas. Nunca
 * lanzan: la pantalla sigue funcionando.
 */

export const BUCKET_FOTOS = 'fotos-viaje'
/** (V115b §3, Eric) La foto se GUARDA a 3.500 px el lado largo (~2 MB), para imprimir el libro; una más pequeña se queda como está. Para verla en la app, la copia «_vista» (1.200 px) y la miniatura «_min» (400 px). */
export const LADO_MAXIMO_PX = 3500
export const CALIDAD_JPEG = 0.85
export const LADO_VISTA_PX = 1200
export const CALIDAD_VISTA = 0.82
/** La copia pequeña de cada foto (Tanda 6z6): unos 400 px de lado y unos 30–50 KB, junto a la grande, con el mismo nombre acabado en «_min». */
export const LADO_MINIATURA_PX = 400
export const CALIDAD_MINIATURA = 0.78
/** Cuánto vive una URL firmada (el bucket es privado). La app las pide de nuevo al refrescar. */
export const SEGUNDOS_URL_FIRMADA = 3600
/** (V26) Las fotos no cambian nunca (cada una tiene su ruta): el móvil las puede guardar un año. */
export const CACHE_DE_LAS_FOTOS = '31536000'

/** (V26) Las direcciones firmadas de estas rutas, con las ya guardadas reutilizadas. */
async function firmarFotos(rutas: string[]): Promise<Map<string, string>> {
  if (!supabase) return new Map()
  return firmarConCache(BUCKET_FOTOS, rutas, async (faltan, segundos) => (await supabase!.storage.from(BUCKET_FOTOS).createSignedUrls(faltan, segundos)).data)
}

const SIN_CUENTA = 'Las fotos necesitan conexión con tu cuenta; ahora mismo no está disponible.'

export interface FotoViaje {
  id: string
  tripId: string
  dayId: string
  dayNumber: number
  stopName: string | null
  storagePath: string
  width: number
  height: number
  bytes: number
  createdAt: string
  /** URL firmada de corta duración de la foto grande; '' si no se pudo firmar. */
  url: string
  /** La de la copia pequeña («_min»); '' si esta foto no la tiene (las anteriores a la 6z6): entonces se enseña la grande. */
  urlMin: string
  /** (V115b) La guardada a 3.500 px: solo se baja para el libro o al descargarla. `url` es la de ver (1.200 px). */
  urlOriginal?: string
  /** (V14) Dónde se hizo (lo que se leyó de la foto al subirla, `trip_photo_meta`); solo si se pidió con `ubicacionesDeFotos` (o viene puesto en las pruebas). */
  lat?: number | null
  lng?: number | null
}

/** El nombre de la copia pequeña sale del de la grande («…/abc.jpg» → «…/abc_min.jpg»): sin tocar la tabla ni hacer migración. */
export function rutaMiniatura(rutaGrande: string): string {
  return rutaGrande.replace(/\.jpe?g$/i, '_min.jpg')
}

/** La copia de 1.200 px para verla en la app (V115b): «…/abc_vista.jpg». Las fotos de antes no la tienen y se ven con la guardada. */
export function rutaVista(rutaGrande: string): string {
  return rutaGrande.replace(/\.jpe?g$/i, '_vista.jpg')
}

/** Lo que se enseña en el álbum, la ficha y el resto de listas: la pequeña, o la grande si no tiene. La grande solo se descarga al abrir una foto en grande (`foto.url`). */
export function urlParaMostrar(foto: Pick<FotoViaje, 'url' | 'urlMin'>): string {
  return foto.urlMin || foto.url
}

/**
 * (V12) Donde la foto se ve GRANDE (portadas, cabeceras, foto en grande): la grande. Con la pequeña (400 px) estirada a todo el ancho salía pixelada.
 * `urlParaMostrar` (la pequeña) queda SOLO para las miniaturas de las cuadrículas.
 */
export function urlGrande(foto: Pick<FotoViaje, 'url' | 'urlMin'>): string {
  return foto.url || foto.urlMin
}

/* ------------------------------------------------------------------ */
/* Cuántas fotos (Tanda 6z6): la regla, en UN solo sitio               */
/* ------------------------------------------------------------------ */

/**
 * Gratis: UNA foto por parada (el «sitio» de una foto es su parada; una foto sin parada cuenta como «el día» y también es una sola por día). De pago: sin límite.
 * Todo lo que sube fotos pasa por `subirFoto`, que aplica esto; las pantallas solo preguntan `modoDeFoto` para poner «Añadir foto» o «Cambiar foto».
 */
export function limiteDeFotos(): { porParada: number | null } {
  return { porParada: null } // (V114a, Eric 22-dic) Fotos SIN LÍMITE también sin pase: lo que da el pase es que cuenten para recompensas y logros.
}

type SitioDeFoto = Pick<FotoViaje, 'dayNumber' | 'stopName'>

/** Las fotos que ya hay en ese sitio (día + parada, o el día entero si no hay parada). */
export function fotosDelSitio<T extends SitioDeFoto>(fotos: T[], dayNumber: number, stopName?: string | null): T[] {
  return fotos.filter((foto) => foto.dayNumber === dayNumber && (foto.stopName ?? null) === (stopName ?? null))
}

/** «anadir» si cabe otra foto en ese sitio; «cambiar» si ya está completo (gratis, con su foto): entonces la nueva sustituye a la vieja. */
export function modoDeFoto(fotos: SitioDeFoto[], dayNumber: number, stopName?: string | null): 'anadir' | 'cambiar' {
  const { porParada } = limiteDeFotos()
  return porParada !== null && fotosDelSitio(fotos, dayNumber, stopName).length >= porParada ? 'cambiar' : 'anadir'
}

export interface FotoPreparada {
  blob: Blob
  width: number
  height: number
  bytes: number
  /** La copia pequeña (unos 400 px, sin metadatos), que se sube junto a la grande. */
  miniatura?: { blob: Blob; bytes: number }
  /** La copia de 1.200 px para verla (solo si la guardada es más grande). */
  vista?: { blob: Blob }
  /** Lo que se leyó de la foto antes de quitarle los datos escondidos (cuándo, dónde, si es de cámara). Solo con las cuentas encendidas; va a `trip_photo_meta`, nunca dentro de la foto. */
  datos?: DatosDeFoto
}

/* ------------------------------------------------------------------ */
/* Quitar metadatos de un JPEG (función pura)                          */
/* ------------------------------------------------------------------ */

/**
 * Elimina del JPEG todos los segmentos que pueden llevar datos del móvil o del lugar: APP1
 * (EXIF/XMP, donde van el GPS, el modelo y la hora), APP13 (Photoshop/IPTC), el resto de APPn
 * salvo los tres que hacen falta para pintar bien (APP0 JFIF, APP2 perfil de color ICC, APP14
 * Adobe) y los comentarios (COM). La imagen en sí (los bytes desde SOS) no se toca.
 * Lanza si lo que recibe no es un JPEG.
 */
export function quitarMetadatosJpeg(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error('No es un JPEG.')
  const trozos: Uint8Array[] = [bytes.subarray(0, 2)]
  let i = 2
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('JPEG dañado.')
    // Bytes de relleno 0xFF antes del marcador.
    let j = i
    while (j < bytes.length && bytes[j] === 0xff) j++
    if (j >= bytes.length) throw new Error('JPEG dañado.')
    const marcador = bytes[j]
    const inicio = j - 1
    if (marcador === 0xd9) {
      trozos.push(bytes.subarray(inicio, j + 1))
      break
    }
    // Marcadores sin longitud.
    if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd7)) {
      trozos.push(bytes.subarray(inicio, j + 1))
      i = j + 1
      continue
    }
    if (j + 2 >= bytes.length) throw new Error('JPEG dañado.')
    const longitud = (bytes[j + 1] << 8) | bytes[j + 2]
    const fin = j + 1 + longitud
    if (longitud < 2 || fin > bytes.length) throw new Error('JPEG dañado.')
    if (marcador === 0xda) {
      // Empieza la imagen: el resto (datos comprimidos hasta EOI) se copia tal cual.
      trozos.push(bytes.subarray(inicio))
      break
    }
    const esApp = marcador >= 0xe0 && marcador <= 0xef
    const sePierde = marcador === 0xfe || (esApp && marcador !== 0xe0 && marcador !== 0xe2 && marcador !== 0xee)
    if (!sePierde) trozos.push(bytes.subarray(inicio, fin))
    i = fin
  }
  const total = trozos.reduce((suma, t) => suma + t.length, 0)
  const salida = new Uint8Array(total)
  let pos = 0
  for (const t of trozos) {
    salida.set(t, pos)
    pos += t.length
  }
  return salida
}

/* ------------------------------------------------------------------ */
/* Preparar la foto en el navegador                                    */
/* ------------------------------------------------------------------ */

/** (V115b) Con las cuentas, la foto guardada no pasa de ~2,5 MB (a 3.500 px y calidad 0,85 suele dar 1,5–2,5 MB). */
export const OBJETIVO_BYTES = 2600 * 1024
/** Sin bajar de aquí: una foto más pequeña o más borrosa ya no sirve para recordar. */
export const LADO_MINIMO_PX = 1000
export const CALIDAD_MINIMA = 0.55

/**
 * Pura: los intentos (lado largo en píxeles, calidad JPEG) para dejar la foto en el tamaño objetivo, del primero (el de siempre) al último (el más pequeño que se permite).
 * Primero baja la calidad; si aun así pesa, baja el lado un 15 % y vuelve a empezar.
 */
export function pasosDeCompresion(ladoOriginal: number): { lado: number; calidad: number }[] {
  const lado0 = Math.max(1, Math.min(ladoOriginal, LADO_MAXIMO_PX))
  const calidades = [CALIDAD_JPEG, 0.78, 0.7, 0.62, CALIDAD_MINIMA]
  const pasos: { lado: number; calidad: number }[] = []
  let lado = lado0
  for (;;) {
    for (const calidad of calidades) pasos.push({ lado: Math.round(lado), calidad })
    const siguiente = lado * 0.85
    if (siguiente < LADO_MINIMO_PX || siguiente >= lado) break
    lado = siguiente
  }
  return pasos
}

/** Lee la foto (con su orientación), la reduce, la pasa a JPEG y le quita los metadatos. Con las cuentas, antes de quitarlos lee la fecha y el sitio, y la deja en unos 300 KB. */
export async function prepararFoto(file: File | Blob): Promise<FotoPreparada> {
  const conCuentas = cuentasActivas()
  // Lo que cuenta la foto de sí misma: se lee ANTES de pasarla por el lienzo, que lo descarta.
  let datos: DatosDeFoto | undefined
  if (conCuentas) {
    try {
      datos = leerDatosDeFoto(new Uint8Array(await file.arrayBuffer()))
    } catch {
      datos = undefined
    }
  }
  // 'from-image' aplica la orientación del móvil: el canvas sale derecho y sin necesitar el EXIF.
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const aBlobLimpio = async (lienzo: HTMLCanvasElement, calidad: number): Promise<Blob | null> => {
    const jpeg = await new Promise<Blob | null>((resolve) => lienzo.toBlob(resolve, 'image/jpeg', calidad))
    if (!jpeg) return null
    return new Blob([quitarMetadatosJpeg(new Uint8Array(await jpeg.arrayBuffer())) as BlobPart], { type: 'image/jpeg' })
  }
  const dibujar = (ladoLargo: number): HTMLCanvasElement => {
    const escala = Math.min(1, ladoLargo / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * escala))
    canvas.height = Math.max(1, Math.round(bitmap.height * escala))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('No se pudo preparar la foto.')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return canvas
  }
  try {
    const pasos = conCuentas ? pasosDeCompresion(Math.max(bitmap.width, bitmap.height)) : [{ lado: LADO_MAXIMO_PX, calidad: CALIDAD_JPEG }]
    let canvas = dibujar(pasos[0].lado)
    // La copia pequeña, de la misma foto ya orientada (de la primera versión, la mayor).
    const escalaMin = Math.min(1, LADO_MINIATURA_PX / Math.max(canvas.width, canvas.height))
    const lienzoMin = document.createElement('canvas')
    lienzoMin.width = Math.max(1, Math.round(canvas.width * escalaMin))
    lienzoMin.height = Math.max(1, Math.round(canvas.height * escalaMin))
    lienzoMin.getContext('2d')?.drawImage(canvas, 0, 0, lienzoMin.width, lienzoMin.height)
    let blob: Blob | null = null
    let ladoActual = pasos[0].lado
    for (const paso of pasos) {
      if (paso.lado !== ladoActual) {
        canvas = dibujar(paso.lado)
        ladoActual = paso.lado
      }
      blob = await aBlobLimpio(canvas, paso.calidad)
      if (blob && (!conCuentas || blob.size <= OBJETIVO_BYTES)) break
    }
    if (!blob) throw new Error('No se pudo preparar la foto.')
    const blobMin = await aBlobLimpio(lienzoMin, CALIDAD_MINIATURA)
    const blobVista = Math.max(canvas.width, canvas.height) > LADO_VISTA_PX ? await aBlobLimpio(dibujar(LADO_VISTA_PX), CALIDAD_VISTA) : null
    return { blob, width: canvas.width, height: canvas.height, bytes: blob.size, ...(blobMin ? { miniatura: { blob: blobMin, bytes: blobMin.size } } : {}), ...(datos ? { datos } : {}), ...(blobVista ? { vista: { blob: blobVista } } : {}) }
  } finally {
    bitmap.close?.()
  }
}

/* ------------------------------------------------------------------ */
/* Subir, listar, borrar                                               */
/* ------------------------------------------------------------------ */

type Fila = {
  id: string
  trip_id: string
  day_id: string
  day_number: number
  stop_name: string | null
  storage_path: string
  width: number
  height: number
  bytes: number
  created_at: string
}

const COLUMNAS = 'id, trip_id, day_id, day_number, stop_name, storage_path, width, height, bytes, created_at'

function deFila(fila: Fila, url: string, urlMin = '', urlOriginal = url): FotoViaje {
  return {
    id: fila.id,
    tripId: fila.trip_id,
    dayId: fila.day_id,
    dayNumber: fila.day_number,
    stopName: fila.stop_name,
    storagePath: fila.storage_path,
    width: fila.width,
    height: fila.height,
    bytes: fila.bytes,
    createdAt: fila.created_at,
    url,
    urlMin,
    urlOriginal,
  }
}

/** Quien muestra fotos se entera de que han cambiado (useFotosViaje). */
const oyentes = new Set<() => void>()
export function alCambiarFotos(oyente: () => void): () => void {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}
function avisarCambio() {
  listasRecientes.clear() // (V36) lo que había en memoria ya no vale
  ultimasRecientes.clear() // (V113l)
  oyentes.forEach((oyente) => oyente())
}
/** Para quien borra fotos por su cuenta (eliminar un viaje, Tanda 10F): que las listas y el contador de «Mis viajes» se vuelvan a contar. */
export function avisarCambioDeFotos(): void {
  avisarCambio()
}

/**
 * Quien quiere enterarse de CADA foto que se añade (Tanda 6y4: «la foto vuela al Perfil»). A diferencia de `alCambiarFotos` (que avisa también al borrar y que cada pantalla usa para recargar su lista),
 * esto salta UNA vez por foto subida de verdad, justo después de guardarla, desde cualquier sitio (la ficha de la parada, «✓ Visto», «Tus fotos de hoy», «Guarda tus recuerdos», el álbum): todos pasan por
 * `subirFotoPreparada`. No salta al cargar las fotos ni al borrar. Lleva la copia pequeña local (la miniatura, o la grande si no hay) para dibujarla sin esperar a la red.
 */
export interface FotoAnadida {
  foto: FotoViaje
  /** La miniatura de esa foto, en local (la `_min`, o la grande si no se pudo hacer). */
  miniatura: Blob
}
const oyentesAnadida = new Set<(evento: FotoAnadida) => void>()
export function alAnadirFoto(oyente: (evento: FotoAnadida) => void): () => void {
  oyentesAnadida.add(oyente)
  return () => {
    oyentesAnadida.delete(oyente)
  }
}
function avisarAnadida(evento: FotoAnadida) {
  oyentesAnadida.forEach((oyente) => {
    try {
      oyente(evento)
    } catch (error) {
      console.warn('[fotos] fallo en un oyente de «foto añadida»:', error)
    }
  })
}

/** (V14) Dónde se hizo cada foto (la ubicación que se leyó al subirla): solo las que la tienen. Sin Supabase o sin la migración: vacío. */
export async function ubicacionesDeFotos(ids: string[]): Promise<Map<string, { lat: number; lng: number }>> {
  const salida = new Map<string, { lat: number; lng: number }>()
  if (!supabase || ids.length === 0) return salida
  try {
    const { data, error } = await supabase.from('trip_photo_meta').select('photo_id, lat, lng').in('photo_id', ids)
    if (error || !data) return salida
    for (const m of data as { photo_id: string; lat: number | null; lng: number | null }[]) if (typeof m.lat === 'number' && typeof m.lng === 'number') salida.set(m.photo_id, { lat: m.lat, lng: m.lng })
  } catch {
    /* sin ubicaciones: se elige por otra vía */
  }
  return salida
}

/**
 * (V84, hoja H6 de la mañana) Cuándo y dónde se hizo cada foto del álbum (lo que se leyó de ella al subirla: `trip_photo_meta`), solo de las fotos que se piden. Sin Supabase o sin la migración: vacío.
 * Consulta a Supabase: UNA vez, al abrir la hoja «Ayer tenías N sitios sin marcar» (una vez al día y viaje); sube unos 3-10 ids (las fotos de ayer de esos sitios) y baja otras tantas filas (~0,1 KB cada una). Nada en bucle.
 */
export async function datosDeFotosDelAlbum(ids: string[]): Promise<Map<string, { tomadaEn: string | null; lat: number; lng: number }>> {
  const salida = new Map<string, { tomadaEn: string | null; lat: number; lng: number }>()
  if (!supabase || ids.length === 0) return salida
  try {
    const { data, error } = await supabase.from('trip_photo_meta').select('photo_id, taken_at, lat, lng').in('photo_id', ids)
    if (error || !data) return salida
    for (const m of data as { photo_id: string; taken_at: string | null; lat: number | null; lng: number | null }[]) if (typeof m.lat === 'number' && typeof m.lng === 'number') salida.set(m.photo_id, { tomadaEn: m.taken_at, lat: m.lat, lng: m.lng })
  } catch {
    /* sin datos: la hoja pregunta por ese sitio */
  }
  return salida
}

/** (V124f §2) Las fotos que se le conocen a un viaje, guardadas en el móvil: la página del viaje pinta su bloque al momento, sin esperar a la red. `undefined`: aún no se sabe. */
const CUENTA_CONOCIDA = (tripId: string) => `trazo:fotos:cuenta:${tripId}`
export function fotosConocidas(tripId: string): number | undefined {
  try {
    const v = window.localStorage.getItem(CUENTA_CONOCIDA(tripId))
    return v === null ? undefined : Number(v) || 0
  } catch {
    return undefined
  }
}
function apuntarCuenta(tripId: string, n: number): void {
  try {
    window.localStorage.setItem(CUENTA_CONOCIDA(tripId), String(n))
  } catch {
    /* sin almacenamiento */
  }
}

/** Cuántas fotos tiene cada viaje (para «155 fotos» de «Mis viajes»): una sola consulta ligera, sin firmar URLs. Sin Supabase o sin la migración: todo a 0. */
export async function contarFotos(tripIds: string[]): Promise<Map<string, number>> {
  const cuentas = new Map<string, number>(tripIds.map((id) => [id, 0]))
  // Solo desarrollo (las pruebas y capturas de la 10F): `window.__fotosPrueba = { [idDeRuta]: 155 }` pone las cifras sin servidor.
  const prueba = import.meta.env?.DEV ? (globalThis as { __fotosPrueba?: Record<string, number> }).__fotosPrueba : undefined
  if (prueba) return new Map(tripIds.map((id) => [id, prueba[id] ?? 0]))
  if (!supabase || tripIds.length === 0) return cuentas
  try {
    const userId = await bootstrapTraveler().catch(() => null)
    if (!userId) return cuentas
    // (V113e) Cada viaje se cuenta con sus dos ids (el del móvil y el de su fila guardada): las fotos que la cámara guardó con el segundo también cuentan.
    const alias = new Map<string, string>()
    for (const id of tripIds) for (const otro of idsDeFotosDelViaje(id).todos) alias.set(otro, id)
    const { data, error } = await supabase.from('trip_photos').select('trip_id').eq('user_id', userId).in('trip_id', [...alias.keys()])
    if (error || !data) return cuentas
    for (const fila of data as { trip_id: string }[]) {
      const id = alias.get(fila.trip_id) ?? fila.trip_id
      cuentas.set(id, (cuentas.get(id) ?? 0) + 1)
    }
    cuentas.forEach((n, id) => apuntarCuenta(id, n))
    return cuentas
  } catch {
    return cuentas
  }
}

/** (V113l) Las últimas fotos de cada viaje (las redondas de la tarjeta del Perfil), guardadas 5 minutos en memoria; cualquier cambio de fotos las olvida. */
const ultimasRecientes = new Map<string, { en: number; urls: string[] }>()
const VALEN_LAS_ULTIMAS_MS = 5 * 60_000

/**
 * (V113l, Perfil › Mis viajes › álbum) Las direcciones de las últimas `n` fotos (1 por defecto, V118a) de cada viaje, SOLO las copias ligeras (`_min`, unos 40 KB; la grande solo si esa foto no tiene pequeña).
 * Consulta a Supabase: al abrir el Perfil y cuando cambian las fotos, nunca en bucle ni en segundo plano; una consulta por viaje QUE TIENE fotos (1 fila con 1 columna, menos de 0,2 KB) + firmar 2 rutas
 * (otro ~0,7 KB); lo ya firmado se reutiliza (`firmarConCache`) y lo ya pedido se guarda 5 minutos. La imagen baja una vez (el móvil la guarda un año): ~40 KB por viaje la primera vez, 0 después.
 * Sin Supabase o sin cuenta: vacío.
 */
export async function ultimasFotosDeViajes(tripIds: string[], n = 1): Promise<Map<string, string[]>> {
  const salida = new Map<string, string[]>()
  // Solo desarrollo (pruebas y capturas, V113l): `window.__ultimasFotosPrueba = { [idDeRuta]: ['url', …] }` pone las fotos redondas sin servidor.
  const prueba = import.meta.env?.DEV ? (globalThis as { __ultimasFotosPrueba?: Record<string, string[]> }).__ultimasFotosPrueba : undefined
  if (prueba) return new Map(tripIds.map((id) => [id, (prueba[id] ?? []).slice(0, n)]))
  if (!supabase || tripIds.length === 0) return salida
  try {
    const userId = await bootstrapTraveler().catch(() => null)
    if (!userId) return salida
    const pendientes: string[] = []
    for (const id of tripIds) {
      const ya = ultimasRecientes.get(id)
      if (ya && Date.now() - ya.en < VALEN_LAS_ULTIMAS_MS) salida.set(id, ya.urls)
      else pendientes.push(id)
    }
    await Promise.all(pendientes.map(async (id) => {
      const { data, error } = await supabase!.from('trip_photos').select('storage_path').eq('user_id', userId).in('trip_id', idsDeFotosDelViaje(id).todos).order('created_at', { ascending: false }).limit(n)
      if (error || !data) return
      const rutas = (data as { storage_path: string }[]).map((f) => f.storage_path)
      const firmadas = await firmarFotos(rutas.flatMap((r) => [rutaMiniatura(r), r]))
      const urls = rutas.map((r) => firmadas.get(rutaMiniatura(r)) || firmadas.get(r) || '').filter(Boolean)
      ultimasRecientes.set(id, { en: Date.now(), urls })
      salida.set(id, urls)
    }))
    return salida
  } catch {
    return salida
  }
}

function idUnico(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export interface SubirFotoArgs {
  tripId: string
  dayId: string
  dayNumber: number
  stopName?: string | null
  file: File | Blob
  /** (V90 §4) Solo la foto de la CÁMARA DE LA APP: dónde estaba el móvil y a qué hora (la cámara no escribe ubicación dentro de la foto). Se guarda en `trip_photo_meta`, el mismo guardado de siempre: 0 consultas nuevas. */
  ubicacion?: { lat: number; lng: number } | null
  tomadaEn?: string | null
  deLaCamaraDeLaApp?: boolean
  /** (V115b §2) Sin parada puesta: va sola a la parada de ese día a menos de 400 m de donde se hizo (y al día en que se hizo); si no, a «Sin lugar». */
  solaASuSitio?: Route | null
}

export type ResultadoSubida = { foto: FotoViaje | null; error: string | null }

/**
 * Prepara la foto, la sube a Storage y guarda la fila. Si la fila falla, retira el objeto recién
 * subido: nunca queda una cosa sin la otra. Devuelve la foto o un error en palabras sencillas.
 */
export async function subirFoto(args: SubirFotoArgs): Promise<ResultadoSubida> {
  if (!supabase) return { foto: null, error: SIN_CUENTA }
  let preparada: FotoPreparada
  try {
    preparada = await prepararFoto(args.file)
  } catch {
    return { foto: null, error: 'No hemos podido leer esa foto. Prueba con otra.' }
  }
  return subirRespetandoLimite(args.solaASuSitio && !args.stopName ? { ...args, ...sitioDeLaFoto(args.solaASuSitio, preparada.datos ?? null, args) } : args, preparada)
}

/**
 * La parte de «cuántas fotos» de subirFoto, aparte para poder probarla sin navegador. Gratis, con su foto ya puesta en ese sitio: primero se sube la nueva y solo si sale bien
 * se borra la vieja (nunca se queda sin ninguna). De pago: se sube y ya.
 */
export const MENSAJE_FOTO_REPETIDA = 'Esta foto ya está en tu viaje.'

/**
 * (V12) ¿Esa foto ya está en ese viaje? La misma foto subida dos veces: mismo tamaño y mismos bytes (la preparación es la misma para la misma foto) y, si la foto traía la fecha y la hora de la cámara,
 * la misma fecha y hora. Cualquier fallo de red o de tabla = «no se sabe» = false (la foto se sube como siempre).
 */
/**
 * Pura: dadas las fotos del viaje con el mismo tamaño exacto (`tomadaEn`: la fecha y hora de cámara que se guardó con cada una; null = no se guardó), ¿es esta la misma foto?
 * Con fecha de cámara en la nueva, tiene que coincidir con la de alguna (o alguna no tener fecha guardada); sin fecha de cámara, el tamaño exacto basta.
 */
export function esLaMismaFoto(mismoTamano: { tomadaEn: string | null }[], tomadaEnLaNueva: string | null): boolean {
  if (mismoTamano.length === 0) return false
  if (!tomadaEnLaNueva) return true
  const mismoInstante = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) < 1000
  return mismoTamano.some((f) => !f.tomadaEn || mismoInstante(f.tomadaEn, tomadaEnLaNueva))
}

export async function yaEstaLaFoto(tripId: string, preparada: Pick<FotoPreparada, 'width' | 'height' | 'bytes' | 'datos'>): Promise<boolean> {
  if (!supabase) return false
  try {
    const userId = await bootstrapTraveler().catch(() => null)
    if (!userId) return false
    const { data, error } = await supabase.from('trip_photos').select('id, width, height, bytes').eq('user_id', userId).in('trip_id', idsDeFotosDelViaje(tripId).todos).eq('bytes', preparada.bytes).eq('width', preparada.width).eq('height', preparada.height)
    if (error || !Array.isArray(data) || data.length === 0) return false
    const cuando = preparada.datos?.tomadaEn ?? null
    if (!cuando) return esLaMismaFoto([{ tomadaEn: null }], null)
    const { data: metas, error: errorMeta } = await supabase.from('trip_photo_meta').select('photo_id, taken_at').in('photo_id', (data as { id: string }[]).map((f) => f.id))
    // Sin poder leer la fecha de las candidatas, el tamaño exacto ya es casi una huella.
    if (errorMeta || !Array.isArray(metas)) return true
    const fechas = new Map((metas as { photo_id: string; taken_at: string | null }[]).map((m) => [m.photo_id, m.taken_at]))
    return esLaMismaFoto((data as { id: string }[]).map((f) => ({ tomadaEn: fechas.get(f.id) ?? null })), cuando)
  } catch {
    return false
  }
}

export async function subirRespetandoLimite(args: Omit<SubirFotoArgs, 'file'>, preparada: FotoPreparada): Promise<ResultadoSubida> {
  if (await yaEstaLaFoto(args.tripId, preparada)) return { foto: null, error: MENSAJE_FOTO_REPETIDA }
  const { porParada } = limiteDeFotos()
  const previas = porParada === null ? [] : fotosDelSitio(await listarFotos(args.tripId, { fresco: true }), args.dayNumber, args.stopName)
  const resultado = await subirFotoPreparada(args, preparada)
  if (resultado.foto) for (const vieja of previas) await borrarFoto(vieja)
  return resultado
}

/** La parte de red de subirFoto, aparte para poder probarla sin navegador. */
export async function subirFotoPreparada(args: Omit<SubirFotoArgs, 'file'>, preparada: FotoPreparada): Promise<ResultadoSubida> {
  if (!supabase) return { foto: null, error: SIN_CUENTA }
  let ruta = ''
  try {
    const userId = await bootstrapTraveler()
    // (V113e) Siempre con el id del móvil (`route.id`), el que leen el álbum y «Tus recuerdos».
    const tripIdDeFotos = idsDeFotosDelViaje(args.tripId).propio
    ruta = `${userId}/${tripIdDeFotos}/${idUnico()}.jpg`
    const { error: errorSubida } = await supabase.storage.from(BUCKET_FOTOS).upload(ruta, preparada.blob, { contentType: 'image/jpeg', upsert: false, cacheControl: CACHE_DE_LAS_FOTOS })
    if (errorSubida) {
      console.warn('[fotos] no se pudo subir:', errorSubida.message)
      return { foto: null, error: 'No se ha podido subir la foto. Inténtalo de nuevo en un momento.' }
    }
    // (V115b) La copia de ver (1.200 px): si no sube, se ve la guardada.
    let hayVista = false
    if (preparada.vista) {
      const { error: errorVista } = await supabase.storage.from(BUCKET_FOTOS).upload(rutaVista(ruta), preparada.vista.blob, { contentType: 'image/jpeg', upsert: false, cacheControl: CACHE_DE_LAS_FOTOS })
      if (errorVista) console.warn('[fotos] no se pudo subir la copia de ver:', errorVista.message)
      else hayVista = true
    }
    // La copia pequeña, junto a la grande: si no sube, la foto vale igual (se enseñará la grande).
    let hayMiniatura = false
    if (preparada.miniatura) {
      const { error: errorMin } = await supabase.storage.from(BUCKET_FOTOS).upload(rutaMiniatura(ruta), preparada.miniatura.blob, { contentType: 'image/jpeg', upsert: false, cacheControl: CACHE_DE_LAS_FOTOS })
      if (errorMin) console.warn('[fotos] no se pudo subir la copia pequeña:', errorMin.message)
      else hayMiniatura = true
    }
    const { data, error: errorFila } = await supabase
      .from('trip_photos')
      .insert({ user_id: userId, trip_id: tripIdDeFotos, day_id: args.dayId, day_number: args.dayNumber, stop_name: args.stopName ?? null, storage_path: ruta, width: preparada.width, height: preparada.height, bytes: preparada.bytes })
      .select(COLUMNAS)
      .single()
    if (errorFila || !data) {
      console.warn('[fotos] no se pudo guardar la foto:', errorFila?.message)
      await supabase.storage.from(BUCKET_FOTOS).remove([ruta, rutaMiniatura(ruta), rutaVista(ruta)]).catch(() => undefined)
      return { foto: null, error: 'No se ha podido guardar la foto. Inténtalo de nuevo en un momento.' }
    }
    // (V26) Las direcciones se guardan y se reutilizan (urlsFirmadas.ts): la misma foto, la misma dirección, y el móvil no la vuelve a bajar.
    const firmadasNuevas = await firmarFotos([ruta, ...(hayMiniatura ? [rutaMiniatura(ruta)] : []), ...(hayVista ? [rutaVista(ruta)] : [])])
    const firmada = { signedUrl: firmadasNuevas.get(ruta) ?? '' }
    const firmadaMin = hayMiniatura ? { signedUrl: firmadasNuevas.get(rutaMiniatura(ruta)) ?? '' } : null
    // Lo que se leyó de la foto antes de quitarle los datos (cuándo, dónde, si es de cámara): aparte, en nuestra tabla. Si falla, la foto vale igual.
    if ((preparada.datos || args.ubicacion || args.tomadaEn) && cuentasActivas()) {
      const d = preparada.datos
      const { error: errorDatos } = await supabase.from('trip_photo_meta').insert({
        photo_id: (data as Fila).id,
        user_id: userId,
        taken_at: d?.tomadaEn ?? args.tomadaEn ?? null,
        lat: d?.lat ?? args.ubicacion?.lat ?? null,
        lng: d?.lng ?? args.ubicacion?.lng ?? null,
        con_camara: Boolean(d?.conCamara) || Boolean(args.deLaCamaraDeLaApp),
      })
      if (errorDatos) console.warn('[fotos] no se pudieron guardar los datos de la foto:', errorDatos.message)
    }
    const foto = deFila(data as Fila, firmadasNuevas.get(rutaVista(ruta)) || firmada.signedUrl, firmadaMin?.signedUrl ?? '', firmada.signedUrl)
    avisarCambio()
    avisarAnadida({ foto, miniatura: preparada.miniatura?.blob ?? preparada.blob })
    return { foto, error: null }
  } catch (error) {
    console.warn('[fotos] fallo subiendo la foto:', error)
    if (ruta) await supabase.storage.from(BUCKET_FOTOS).remove([ruta, rutaMiniatura(ruta), rutaVista(ruta)]).catch(() => undefined)
    return { foto: null, error: 'No se ha podido subir la foto. Inténtalo de nuevo en un momento.' }
  }
}

/** Las fotos del viaje, por día y hora, con URLs firmadas de corta duración. Sin Supabase o sin la migración: []. */
const listasRecientes = new Map<string, { en: number; p: Promise<FotoViaje[]> }>()
const VALE_LA_LISTA_MS = 20_000

/**
 * (V36) La lista de fotos de un viaje: varias pantallas de HOY (el botón de foto de cada parada, «Tus fotos de hoy», los recuerdos…) la pedían cada una por su cuenta al abrirse (una consulta a `trip_photos` y la firma de direcciones por pantalla).
 * Ahora, aunque la pidan a la vez o en los siguientes 20 s, se hace UNA consulta; cualquier cambio de fotos (subir, borrar) la olvida. `fresco: true` se salta eso (para comprobar antes de subir o borrar).
 */
export function listarFotos(tripId: string, opciones: { fresco?: boolean } = {}): Promise<FotoViaje[]> {
  // Solo desarrollo (pruebas y capturas, V93b): `window.__listaDeFotosDePrueba = [...]` pone las fotos del viaje sin servidor.
  const falsas = import.meta.env?.DEV ? (globalThis as { __listaDeFotosDePrueba?: FotoViaje[] }).__listaDeFotosDePrueba : undefined
  if (falsas) return Promise.resolve(falsas)
  const ya = listasRecientes.get(tripId)
  if (!opciones.fresco && ya && Date.now() - ya.en < VALE_LA_LISTA_MS) return ya.p
  const p = listarFotosDeLaNube(tripId)
  listasRecientes.set(tripId, { en: Date.now(), p })
  return p
}

async function listarFotosDeLaNube(tripId: string): Promise<FotoViaje[]> {
  if (!supabase) return []
  try {
    const userId = await bootstrapTraveler().catch(() => null)
    if (!userId) return []
    const { data, error } = await supabase.from('trip_photos').select(COLUMNAS).eq('user_id', userId).in('trip_id', idsDeFotosDelViaje(tripId).todos).order('day_number', { ascending: true }).order('created_at', { ascending: true })
    if (error || !data) {
      if (error) console.warn('[fotos] no se pudieron leer las fotos:', error.message)
      return []
    }
    const filas = data as Fila[]
    apuntarCuenta(tripId, filas.length) // (V124f §2) la próxima vez se sabe antes de que contesten
    if (filas.length === 0) return []
    // Las grandes y las pequeñas, de una vez; una foto anterior a la 6z6 no tiene pequeña y su entrada sale sin URL.
    // (V26) Las que ya se tenían firmadas se reutilizan (la misma dirección = el móvil no baja la foto otra vez); solo se firma lo que falta.
    const porRuta = await firmarFotos(filas.flatMap((f) => [f.storage_path, rutaMiniatura(f.storage_path), rutaVista(f.storage_path)]))
    return filas.map((fila) => deFila(fila, porRuta.get(rutaVista(fila.storage_path)) || porRuta.get(fila.storage_path) || '', porRuta.get(rutaMiniatura(fila.storage_path)) ?? '', porRuta.get(fila.storage_path) ?? ''))
  } catch (error) {
    console.warn('[fotos] fallo leyendo las fotos:', error)
    return []
  }
}

/**
 * (V103i, «Cambiar» / «Elegir parada» del aviso de la cámara) LA FOTO PASA A OTRA PARADA DEL MISMO DÍA (o a ninguna). La tabla `trip_photos` no deja modificar filas (0018: solo leer, crear y borrar), así que sin migración se
 * hace así: se crea la fila nueva (el MISMO archivo, la misma hora) con sus datos (`trip_photo_meta`) y después se borra la fila vieja. En ese orden: si algo falla, la foto no se pierde. El archivo no se toca.
 * Consultas a Supabase: SOLO cuando la persona cambia una foto de parada: 1 lectura de sus datos, 1-2 altas y 1 borrado (menos de 1 KB en total). Nada en bucle.
 */
export async function cambiarSitioDeFoto(foto: FotoViaje, stopName: string | null, dia?: { dayId: string; dayNumber: number }): Promise<ResultadoSubida> {
  const ERROR = 'No se ha podido cambiar la foto de sitio. Inténtalo de nuevo.'
  if (!supabase) return { foto: null, error: SIN_CUENTA }
  try {
    const userId = await bootstrapTraveler()
    const { data: meta } = await supabase.from('trip_photo_meta').select('taken_at, lat, lng, con_camara').eq('photo_id', foto.id).maybeSingle()
    const { data, error } = await supabase
      .from('trip_photos')
      .insert({ user_id: userId, trip_id: idsDeFotosDelViaje(foto.tripId).propio, day_id: dia?.dayId ?? foto.dayId, day_number: dia?.dayNumber ?? foto.dayNumber, stop_name: stopName, storage_path: foto.storagePath, width: foto.width, height: foto.height, bytes: foto.bytes, created_at: foto.createdAt })
      .select(COLUMNAS)
      .single()
    if (error || !data) {
      console.warn('[fotos] no se pudo cambiar de sitio:', error?.message)
      return { foto: null, error: ERROR }
    }
    if (meta) {
      const { error: errorDatos } = await supabase.from('trip_photo_meta').insert({ photo_id: (data as Fila).id, user_id: userId, ...(meta as object) })
      if (errorDatos) console.warn('[fotos] no se pudieron guardar los datos de la foto:', errorDatos.message)
    }
    const { error: errorBorrado } = await supabase.from('trip_photos').delete().eq('id', foto.id)
    if (errorBorrado) {
      console.warn('[fotos] no se pudo quitar la fila vieja:', errorBorrado.message)
      // Mejor la foto donde estaba que dos veces: se quita la nueva.
      await supabase.from('trip_photos').delete().eq('id', (data as Fila).id)
      return { foto: null, error: ERROR }
    }
    avisarCambio()
    return { foto: deFila(data as Fila, foto.url, foto.urlMin, foto.urlOriginal ?? foto.url), error: null }
  } catch (error) {
    console.warn('[fotos] fallo cambiando la foto de sitio:', error)
    return { foto: null, error: ERROR }
  }
}

/**
 * Borra DE VERDAD la foto: primero el objeto del almacén y después la fila. Si falla el objeto, no
 * se toca la fila (la foto sigue ahí y se puede reintentar); si falla la fila, el reintento vuelve
 * a pedir el borrado del objeto, que es inocuo si ya no existe. Nunca queda una foto a medias sin
 * que se diga. Devuelve `null` si todo fue bien, o el error en palabras sencillas.
 */
export async function borrarFoto(foto: Pick<FotoViaje, 'id' | 'storagePath'>): Promise<string | null> {
  if (!supabase) return SIN_CUENTA
  try {
    // Se borran las dos: la grande y la pequeña (si la pequeña no existe, no pasa nada).
    const { error: errorObjeto } = await supabase.storage.from(BUCKET_FOTOS).remove([foto.storagePath, rutaMiniatura(foto.storagePath), rutaVista(foto.storagePath)])
    olvidarUrlFirmada(BUCKET_FOTOS, foto.storagePath)
    olvidarUrlFirmada(BUCKET_FOTOS, rutaMiniatura(foto.storagePath))
    olvidarUrlFirmada(BUCKET_FOTOS, rutaVista(foto.storagePath))
    if (errorObjeto) {
      console.warn('[fotos] no se pudo borrar el archivo:', errorObjeto.message)
      return 'No se ha podido eliminar la foto. Inténtalo de nuevo.'
    }
    const { error: errorFila } = await supabase.from('trip_photos').delete().eq('id', foto.id)
    if (errorFila) {
      console.warn('[fotos] no se pudo borrar la fila:', errorFila.message)
      return 'No se ha podido eliminar la foto del todo. Inténtalo de nuevo.'
    }
    avisarCambio()
    return null
  } catch (error) {
    console.warn('[fotos] fallo borrando la foto:', error)
    return 'No se ha podido eliminar la foto. Inténtalo de nuevo.'
  }
}

/* ------------------------------------------------------------------ */
/* [Guardar en mi galería]                                             */
/* ------------------------------------------------------------------ */

/** Pura: el nombre del archivo que se baja, «routy-dia-3-foro-romano-1a2b3c.jpg». */
export function nombreDeArchivo(foto: Pick<FotoViaje, 'dayNumber' | 'stopName' | 'id'>): string {
  const sitio = (foto.stopName ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `routy-dia-${foto.dayNumber}${sitio ? `-${sitio}` : ''}-${foto.id.slice(0, 6)}.jpg`
}

/**
 * Baja la foto grande al móvil. Donde el navegador deja compartir archivos (iPhone, Android) sale la hoja de compartir con «Guardar imagen»; si no, se descarga el archivo.
 * Devuelve un error en palabras sencillas, o null si todo fue bien.
 */
export async function guardarEnMiGaleria(foto: Pick<FotoViaje, 'url' | 'urlOriginal' | 'dayNumber' | 'stopName' | 'id'>): Promise<string | null> {
  const ERROR = 'No se ha podido bajar la foto. Inténtalo de nuevo.'
  if (!foto.url) return ERROR
  try {
    const respuesta = await fetch(foto.urlOriginal || foto.url)
    if (!respuesta.ok) return ERROR
    const blob = await respuesta.blob()
    const nombre = nombreDeArchivo(foto)
    const archivo = new File([blob], nombre, { type: 'image/jpeg' })
    if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo] })
        return null
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') return null // (cerró la hoja: no es un fallo)
      }
    }
    const enlace = document.createElement('a')
    enlace.href = URL.createObjectURL(blob)
    enlace.download = nombre
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000)
    return null
  } catch {
    return ERROR
  }
}
