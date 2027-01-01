/**
 * LEER UN BILLETE (10S5, M). PDF, foto o captura de una tarjeta de embarque o de un billete de tren, autobús o barco → los datos que se encuentren y el código
 * (QR, Aztec o PDF417) para volver a dibujarlo. Todo lo que no se sepa, `null`: la app nunca inventa.
 *
 * CÓMO LEE (tres fuentes que se juntan; la app funciona con cualquiera de ellas):
 *  1. EL PROPIO CÓDIGO. Se busca el código en el archivo (PDF → se dibujan sus páginas con pdf.js; foto o captura → tal cual) con `BarcodeDetector` del navegador si lo hay y, si no, con
 *     zxing-wasm. Las tarjetas de embarque llevan el código en formato IATA BCBP («M1…»): ahí vienen el nº de vuelo, la compañía, el localizador, los dos aeropuertos y el asiento SIN servidor.
 *  2. EL SERVIDOR (`POST /api/read-ticket`, server/billete/lectura.js: Claude lee el texto y la imagen; la clave nunca sale del servidor; no guarda nada ni registra el contenido). Pone el resto:
 *     horas, terminal, puerta, coche, ciudades, y la caja donde está el código si no se pudo leer.
 *  3. LOS AEROPUERTOS (`aeropuertosCiudad.ts`) completan la ciudad y la zona horaria de cada código IATA, y con eso `duracionDelTrayecto` calcula la duración.
 * Las bibliotecas (pdf.js, zxing-wasm) se cargan SOLO al leer un billete (import dinámico): no pesan en la descarga de la app.
 *
 * (10S8 §1) LEER CUESTA DINERO: el código va PRIMERO y gratis; solo si no basta se llama al servidor, y el servidor solo lee con sesión, con el pase y hasta 10 lecturas al día (y archivos de hasta 10 MB).
 *  Cuando algo de eso lo impide, el resultado trae `aviso` (el texto exacto que hay que enseñar: «Has leído muchos documentos hoy. Puedes añadir los datos a mano.», «El archivo es demasiado grande. Prueba con una captura.»…).
 *  Una tarjeta de embarque con código BCBP que ya trae vuelo, día, asiento y localizador NO llama al servidor (hora, terminal y puerta quedan para escribirlas a mano).
 *
 * ESTE ARCHIVO ES EL CONTRATO PARA LA UI (L): `leerBillete(archivo)` y los tipos de abajo.
 */
import { COMPANIAS, companiaDeCodigoDeVuelo } from './aerolineas'
import { aeropuertoPorIata } from './aeropuertosCiudad'
import { duracionDelTrayecto } from './duracionViaje'

export type ModoBillete = 'avion' | 'tren' | 'bus' | 'ferry'

/** (10S8 §1) Los textos de lo que impide leer un documento (los mismos que dice el servidor, server/billete/lectura.js). */
export const MAX_ARCHIVO_LECTURA_BYTES = 10 * 1024 * 1024
export const AVISO_ARCHIVO_GRANDE = 'El archivo es demasiado grande. Prueba con una captura.'
export const AVISO_LIMITE_DE_LECTURAS = 'Has leído muchos documentos hoy. Puedes añadir los datos a mano.'
export const AVISO_SIN_SESION = 'Entra en tu cuenta para leer documentos. Puedes añadir los datos a mano.'

/** Un lado del trayecto (salida o llegada). */
export interface PuntoBillete {
  /** «Barcelona», «Roma». */
  ciudad: string | null
  /** El código del aeropuerto (IATA: «BCN», «FCO») o de la estación si lo trae. */
  codigo: string | null
  /** El nombre tal cual del billete: «Barcelona-El Prat», «Roma Termini». */
  nombre: string | null
  terminal: string | null
  /** Puerta de embarque (solo avión). */
  puerta: string | null
}

/**
 * El código que escanean. `texto` (lo decodificado) permite volver a dibujarlo; `dibujo` es ese redibujo ya hecho (data URL de un SVG: nítido a cualquier tamaño y se ve SIN CONEXIÓN, no hace falta
 * ninguna biblioteca para enseñarlo); `imagen` es el recorte de la foto o del PDF (data URL png, ≤ ~90 KB) por si no se pudo leer. Para pintarlo: `dibujo ?? imagen`.
 */
export interface CodigoBillete {
  formato: 'qr' | 'aztec' | 'pdf417' | 'otro'
  /** Lo que dice el código, decodificado. Es privado: nunca va a un registro ni a otro sitio que el propio guardado del viajero. */
  texto: string | null
  /** El código vuelto a dibujar grande y nítido (data URL `image/svg+xml`), solo si se pudo leer. */
  dibujo: string | null
  /** El recorte del código tal como estaba en el billete (data URL png). */
  imagen: string | null
  /** (V133e §2) Varios archivos del billete de una persona, juntos: los enseña el ojo. */
  paginas?: string
  /** (V132b) La página del archivo donde salía (1, 2…). */
  pagina?: number
  /** (V133a) Dónde está en la página (0..1): para leer el texto que tiene al lado. */
  caja?: { x0: number; y0: number; x1: number; y1: number }
}

/**
 * (No se llama `DatosBillete` porque ya existe uno en `billete.ts`, el de la tarjeta de DÍAS.) Lo que sale de leer un billete.
 */
export interface DatosBilleteLeido {
  modo: ModoBillete | null
  /** «VY 6102» (avión, con la compañía y un espacio) o «03180» (tren). Solo el número, sin la palabra «Vuelo» ni «Tren». */
  numero: string | null
  /** «Vueling», «Trenitalia». */
  compania: string | null
  localizador: string | null
  /** Día de salida, `YYYY-MM-DD`. */
  fecha: string | null
  /** Día de llegada si no es el mismo (vuelos de noche), `YYYY-MM-DD`. */
  fechaLlegada: string | null
  /** Horas locales de cada lado, `HH:MM` 24 h. */
  horaSalida: string | null
  horaLlegada: string | null
  origen: PuntoBillete
  destino: PuntoBillete
  /** «14C» (avión y tren). */
  asiento: string | null
  /** Solo tren: «003». */
  coche: string | null
  /** (V133e §1) En tren, la planta del vagón. */
  altura?: string | null
  /** (V125e §5) La hora de embarque y el equipaje, si salen impresos. */
  horaEmbarque?: string | null
  equipaje?: string | null
  /** (V127b) Lo pagado por toda la reserva. */
  total?: { amount: number; currency: string } | null
  /** (V127b) Los nombres que trae la reserva (y si hay bebé). */
  pasajeros?: Array<{ nombre: string | null; bebe: boolean; equipaje?: string | null }> | null
  /** Minutos del trayecto, calculados con `duracionDelTrayecto` (hora de cada país). `null` si no se sabe. */
  duracionMin: number | null
  codigo: CodigoBillete | null
  /** De dónde han salido los datos: `codigo` (el propio código BCBP), `servidor` (lectura con IA). */
  fuentes: Array<'codigo' | 'servidor'>
  /** (10S8) Si no se pudo LEER con IA por sesión, pase, límite o tamaño: el texto que hay que enseñar. `null` si no hay nada que avisar. */
  aviso: string | null
  /** (V107b) Qué parece el documento según la IA («vuelo», «alojamiento»…): para avisar si se sube en el bloque equivocado. `null` si no se sabe. */
  parece: string | null
  /** (V107b) Ida y vuelta (o escalas) en el mismo documento: TODOS los tramos en el orden del documento (el primero también). Vacío = un solo viaje (los campos de arriba). */
  tramos: TramoLeido[]
}

/** (V107b) Un tramo de un documento con varios (ida, vuelta, escalas): sin código ni terminal de embarque. */
export interface TramoLeido {
  numero: string | null
  compania: string | null
  fecha: string | null
  fechaLlegada: string | null
  horaSalida: string | null
  horaLlegada: string | null
  origen: PuntoBillete
  destino: PuntoBillete
  asiento: string | null
}

export function billeteVacio(): DatosBilleteLeido {
  const punto = (): PuntoBillete => ({ ciudad: null, codigo: null, nombre: null, terminal: null, puerta: null })
  return {
    modo: null, numero: null, compania: null, localizador: null, fecha: null, fechaLlegada: null, horaSalida: null, horaLlegada: null,
    origen: punto(), destino: punto(), asiento: null, coche: null, horaEmbarque: null, equipaje: null, duracionMin: null, codigo: null, fuentes: [], aviso: null, parece: null, tramos: [],
  }
}

export interface OpcionesLeerBillete {
  /** (V125e §5) Con pase: se lee todo lo impreso aunque el código ya traiga asiento, día y localizador. */
  todo?: boolean
  /** Para los billetes sin año. */
  anioPorDefecto?: number
  /** Si ya se sabe (la ida de avión), ayuda a leer. */
  modo?: ModoBillete
  /** (V133f §1) Lectura por detrás al conseguir el pase: nunca enseña avisos y vale el día de prueba (el servidor lo comprueba). */
  relectura?: boolean
  /** (V133f) Se llama cuando el servidor ha contestado: el archivo ya cuenta como leído. */
  alResponder?: () => void
  /** Cuánto esperar al servidor antes de rendirse y devolver solo lo del código (por defecto 40 s). */
  esperaServidorMs?: number
}

// ── 1. El código BCBP de las tarjetas de embarque (IATA Resolution 792) ──────────────────────────────────────────────────────────────────

export { companiaDeCodigoDeVuelo }

/** Lo que dice un código BCBP, sin el nombre del pasajero (no se usa para nada). */
export interface LecturaBCBP {
  localizador: string | null
  origen: string
  destino: string
  /** «VY» */
  companiaCodigo: string
  /** «6102» */
  vuelo: string
  /** Día del año (1-366) de la salida. */
  diaJuliano: number | null
  /** «14C» */
  asiento: string | null
}

/** Lee el primer tramo de un BCBP («M1PRUEBA/ANA EABC123 BCNFCOVY 6102 303Y014C0045 100»). `null` si no lo es. */
export function leerBCBP(texto: string | null | undefined): LecturaBCBP | null {
  const t = (texto ?? '').replace(/\r?\n/g, '')
  if (t.length < 58 || t[0] !== 'M' || !/^[1-9]$/.test(t[1])) return null
  const origen = t.slice(30, 33), destino = t.slice(33, 36)
  const compania = t.slice(36, 39).trim(), vuelo = t.slice(39, 44).trim().replace(/^0+(?=\d)/, '')
  if (!/^[A-Z]{3}$/.test(origen) || !/^[A-Z]{3}$/.test(destino) || !/^[A-Z0-9]{2}$/.test(compania) || !/^\d{1,4}[A-Z]?$/.test(vuelo)) return null
  const juliano = Number(t.slice(44, 47))
  const asientoCrudo = t.slice(48, 52).trim()
  const asiento = /^\d{1,3}[A-Z]$/.test(asientoCrudo) ? asientoCrudo.replace(/^0+/, '') : null
  const pnr = t.slice(23, 30).trim()
  return {
    localizador: /^[A-Z0-9]{5,7}$/.test(pnr) ? pnr : null,
    origen, destino, companiaCodigo: compania, vuelo,
    diaJuliano: juliano >= 1 && juliano <= 366 ? juliano : null,
    asiento,
  }
}

/** Día del año → `YYYY-MM-DD`. Sin año se elige el más cercano a hoy (desde hace 60 días hacia delante): una tarjeta de embarque es de un vuelo próximo. */
export function fechaDeDiaJuliano(dia: number, anio?: number): string {
  const ref = new Date()
  const calcula = (y: number) => new Date(Date.UTC(y, 0, dia)).toISOString().slice(0, 10)
  if (anio) return calcula(anio)
  const y = ref.getUTCFullYear()
  const limite = Date.UTC(y, ref.getUTCMonth(), ref.getUTCDate()) - 60 * 86400_000
  // El primero de los tres años que no quede más de 60 días atrás: también el anterior (una tarjeta de diciembre leída en enero).
  return [y - 1, y, y + 1].map(calcula).find((f) => Date.parse(f) >= limite) ?? calcula(y + 1)
}

// ── 2. Imágenes y código ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const MAX_LADO = 2000
const MAX_PAGINAS = 4
/** (V75 §5b) Las páginas que se leen de un documento con varias entradas (el servidor lee hasta 20 entradas en la misma lectura). */
const MAX_PAGINAS_VARIAS = 20

function lienzo(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  return c
}

/** (V132a §3) El texto de un PDF (para saber qué es, sin IA). */
/** (V132b) El texto de cada página de un PDF. */
export async function textosDePaginas(archivo: File): Promise<string[]> {
  if (!(archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name))) return []
  return (await textoDelPdf(archivo)).split('\n')
}

export async function textoDelPdf(archivo: File): Promise<string> {
  try {
    const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) })
    const doc = await tarea.promise
    let texto = ''
    try {
      for (let n = 1; n <= Math.min(doc.numPages, 8); n++) {
        const contenido = await (await doc.getPage(n)).getTextContent()
        texto += contenido.items.map((i) => ('str' in i ? i.str : '')).join(' ') + '\n'
      }
    } finally {
      void tarea.destroy()
    }
    return texto
  } catch {
    return ''
  }
}

/**
 * (V133a) El texto que acompaña a CADA código en un PDF: su página o, si en la página hay varios, los trozos de texto más cercanos a cada uno. Gratis, en el móvil.
 * Fotos y capturas (sin texto): todo vacío.
 */
export async function trozosDeCodigos(archivo: File, codigos: readonly Pick<CodigoBillete, 'pagina' | 'caja'>[]): Promise<string[]> {
  const vacios = codigos.map(() => '')
  if (!(archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name))) return vacios
  try {
    const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) })
    const doc = await tarea.promise
    const salida = [...vacios]
    try {
      for (let n = 1; n <= Math.min(doc.numPages, 20); n++) {
        const suyos = codigos.map((c, i) => ({ c, i })).filter((x) => (x.c.pagina ?? 1) === n)
        if (suyos.length === 0) continue
        const pagina = await doc.getPage(n)
        const vista = pagina.getViewport({ scale: 1 })
        const contenido = await pagina.getTextContent()
        for (const item of contenido.items) {
          if (!('str' in item) || !item.str.trim()) continue
          const [x, y] = vista.convertToViewportPoint(item.transform[4] + item.width / 2, item.transform[5])
          const cerca = suyos.length === 1 ? suyos[0] : [...suyos].sort((a, b) => distancia(a.c.caja, x / vista.width, y / vista.height) - distancia(b.c.caja, x / vista.width, y / vista.height))[0]
          salida[cerca.i] += item.str + ' '
        }
      }
    } finally {
      void tarea.destroy()
    }
    return salida
  } catch {
    return vacios
  }
}
/** Distancia de un punto al centro del código; la altura pesa el doble (los códigos suelen ir uno debajo de otro). */
function distancia(caja: CodigoBillete['caja'], x: number, y: number): number {
  if (!caja) return 1
  return Math.hypot((caja.x0 + caja.x1) / 2 - x, ((caja.y0 + caja.y1) / 2 - y) * 2)
}

/** (V75 §5b) `todas`: un documento con VARIAS entradas se lee entero (hasta 20 páginas, las que cabe en una lectura); con más de 8 páginas se bajan a 1400 px para no llenar la memoria del móvil. Sin `todas`, las 4 primeras de siempre. */
export async function paginasDe(archivo: File, todas = false): Promise<HTMLCanvasElement[]> {
  if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) {
    const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')])
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const tarea = pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) })
    const doc = await tarea.promise
    const salida: HTMLCanvasElement[] = []
    try {
      const tope = todas ? MAX_PAGINAS_VARIAS : MAX_PAGINAS
      const ladoMax = todas && doc.numPages > 8 ? 1400 : MAX_LADO
      for (let n = 1; n <= Math.min(doc.numPages, tope); n++) {
        const pagina = await doc.getPage(n)
        const base = pagina.getViewport({ scale: 1 })
        const escala = Math.min(3, ladoMax / Math.max(base.width, base.height))
        const vista = pagina.getViewport({ scale: Math.max(1.5, escala) })
        const c = lienzo(vista.width, vista.height)
        const ctx = c.getContext('2d')
        if (!ctx) continue
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, c.width, c.height)
        await pagina.render({ canvasContext: ctx, viewport: vista, canvas: c }).promise
        salida.push(c)
      }
    } finally {
      void tarea.destroy()
    }
    return salida
  }
  const bitmap = await createImageBitmap(archivo)
  const e = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height))
  const c = lienzo(bitmap.width * e, bitmap.height * e)
  const ctx = c.getContext('2d')
  if (!ctx) return []
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(bitmap, 0, 0, c.width, c.height)
  bitmap.close?.()
  return [c]
}

interface Hallazgo {
  texto: string
  formato: CodigoBillete['formato']
  pagina: number
  /** Rectángulo en fracciones 0..1 de la página. */
  caja: { x0: number; y0: number; x1: number; y1: number }
}

const FORMATO_ZXING: Record<string, CodigoBillete['formato']> = { QRCode: 'qr', MicroQRCode: 'qr', RMQRCode: 'qr', Aztec: 'aztec', PDF417: 'pdf417' }
const FORMATO_DETECTOR: Record<string, CodigoBillete['formato']> = { qr_code: 'qr', aztec: 'aztec', pdf417: 'pdf417' }

async function buscarCodigos(paginas: HTMLCanvasElement[]): Promise<Hallazgo[]> {
  const hallados: Hallazgo[] = []
  const BD = (globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (i: CanvasImageSource) => Promise<Array<{ rawValue: string; format: string; boundingBox: DOMRectReadOnly }>> } }).BarcodeDetector
  let detector: InstanceType<NonNullable<typeof BD>> | null = null
  if (BD) {
    try {
      detector = new BD({ formats: ['qr_code', 'aztec', 'pdf417'] })
    } catch {
      detector = null
    }
  }
  let zx: Awaited<ReturnType<typeof cargarLector>> | null = null
  for (let i = 0; i < paginas.length; i++) {
    const c = paginas[i]
    let encontrados = false
    if (detector) {
      try {
        for (const r of await detector.detect(c)) {
          if (!r.rawValue) continue
          hallados.push({ texto: r.rawValue, formato: FORMATO_DETECTOR[r.format] ?? 'otro', pagina: i + 1, caja: { x0: r.boundingBox.x / c.width, y0: r.boundingBox.y / c.height, x1: (r.boundingBox.x + r.boundingBox.width) / c.width, y1: (r.boundingBox.y + r.boundingBox.height) / c.height } })
          encontrados = true
        }
      } catch {
        /* sin detector: zxing */
      }
    }
    if (encontrados) continue
    try {
      zx ??= await cargarLector()
      const ctx = c.getContext('2d')
      if (!ctx) continue
      const datos = ctx.getImageData(0, 0, c.width, c.height)
      const lista = await zx.readBarcodes(datos, { formats: ['QRCode', 'Aztec', 'PDF417'], tryHarder: true, tryRotate: true, tryInvert: true, maxNumberOfSymbols: 4 })
      for (const r of lista) {
        if (!r.isValid || !r.text) continue
        const xs = [r.position.topLeft.x, r.position.topRight.x, r.position.bottomLeft.x, r.position.bottomRight.x]
        const ys = [r.position.topLeft.y, r.position.topRight.y, r.position.bottomLeft.y, r.position.bottomRight.y]
        hallados.push({ texto: r.text, formato: FORMATO_ZXING[r.format] ?? 'otro', pagina: i + 1, caja: { x0: Math.min(...xs) / c.width, y0: Math.min(...ys) / c.height, x1: Math.max(...xs) / c.width, y1: Math.max(...ys) / c.height } })
      }
    } catch {
      /* no se pudo leer en esta página */
    }
  }
  return hallados
}

async function cargarLector() {
  const [lector, wasm] = await Promise.all([import('zxing-wasm/reader'), import('zxing-wasm/reader/zxing_reader.wasm?url')])
  lector.prepareZXingModule({ overrides: { locateFile: (ruta: string, prefijo: string) => (ruta.endsWith('.wasm') ? wasm.default : prefijo + ruta) } })
  return lector
}

/** Recorte del código con margen, hasta ~420 px de lado, en png. */
function recortar(c: HTMLCanvasElement, caja: { x0: number; y0: number; x1: number; y1: number }, lado = 520, tipo = 'image/png'): string | null {
  const w = (caja.x1 - caja.x0) * c.width, h = (caja.y1 - caja.y0) * c.height
  const margen = Math.max(w, h) * 0.12 + 6
  const x = Math.max(0, caja.x0 * c.width - margen), y = Math.max(0, caja.y0 * c.height - margen)
  const ancho = Math.min(c.width - x, w + margen * 2), alto = Math.min(c.height - y, h + margen * 2)
  if (ancho < 20 || alto < 20) return null
  const e = Math.min(1, lado / Math.max(ancho, alto))
  const sal = lienzo(ancho * e, alto * e)
  const ctx = sal.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(c, x, y, ancho, alto, 0, 0, sal.width, sal.height)
  return sal.toDataURL(tipo, 0.85)
}

async function aSvgDataUrl(texto: string, formato: CodigoBillete['formato']): Promise<string | null> {
  const nombre = formato === 'qr' ? 'QRCode' : formato === 'aztec' ? 'Aztec' : formato === 'pdf417' ? 'PDF417' : null
  if (!nombre) return null
  try {
    const [escritor, wasm] = await Promise.all([import('zxing-wasm/writer'), import('zxing-wasm/writer/zxing_writer.wasm?url')])
    escritor.prepareZXingModule({ overrides: { locateFile: (ruta: string, prefijo: string) => (ruta.endsWith('.wasm') ? wasm.default : prefijo + ruta) } })
    const r = await escritor.writeBarcode(texto, { format: nombre, withQuietZones: true, ...(formato === 'qr' ? { ecLevel: 'M' } : {}) })
    if (r.error || !r.svg) return null
    return `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(r.svg)))}`
  } catch {
    return null
  }
}

// ── 3. El servidor ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
interface LecturaServidor {
  modo: ModoBillete | null
  numero: string | null
  compania: string | null
  localizador: string | null
  fecha: string | null
  fecha_llegada: string | null
  hora_salida: string | null
  hora_llegada: string | null
  origen: PuntoBillete
  destino: PuntoBillete
  asiento: string | null
  coche: string | null
  altura?: string | null
  codigo_caja: { pagina: number; x0: number; y0: number; x1: number; y1: number } | null
  parece?: string | null
  hora_embarque?: string | null
  equipaje?: string | null
  pasajeros?: Array<{ nombre: string | null; bebe: boolean; equipaje?: string | null }> | null
  total?: { amount: number; currency: string } | null
  tramos?: Array<{ numero: string | null; compania: string | null; fecha: string | null; fecha_llegada: string | null; hora_salida: string | null; hora_llegada: string | null; origen: PuntoBillete; destino: PuntoBillete; asiento: string | null }> | null
}

function aBase64(bytes: ArrayBuffer): string {
  const u8 = new Uint8Array(bytes)
  let s = ''
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Lo que se manda al servidor: el PDF tal cual (si no pasa de ~4,5 MB; si no, su primera página) o la imagen reducida a 1600 px en jpeg. */
/** (V131b §1) Varios archivos, en imágenes y en orden (un PDF aporta sus páginas): el servidor las lee todas en UNA sola llamada. Como mucho 10 imágenes. */
async function imagenesDeVarios(archivos: File[]): Promise<{ media_type: string; data: string }[]> {
  const salida: { media_type: string; data: string }[] = []
  for (const f of archivos) {
    for (const c of await paginasDe(f).catch(() => [] as HTMLCanvasElement[])) {
      if (salida.length >= MAX_ARCHIVOS_A_LA_VEZ) return salida
      const e = Math.min(1, 1400 / Math.max(c.width, c.height))
      const sal = lienzo(c.width * e, c.height * e)
      const ctx = sal.getContext('2d')
      if (!ctx) continue
      ctx.drawImage(c, 0, 0, sal.width, sal.height)
      salida.push({ media_type: 'image/jpeg', data: sal.toDataURL('image/jpeg', 0.8).split(',')[1] })
    }
  }
  return salida
}

async function paraElServidor(archivo: File, paginas: HTMLCanvasElement[]): Promise<{ media_type: string; data: string } | null> {
  const esPdf = archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)
  if (esPdf && archivo.size <= 4_500_000) return { media_type: 'application/pdf', data: aBase64(await archivo.arrayBuffer()) }
  const c = paginas[0]
  if (!c) return null
  const e = Math.min(1, 1600 / Math.max(c.width, c.height))
  const sal = lienzo(c.width * e, c.height * e)
  const ctx = sal.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(c, 0, 0, sal.width, sal.height)
  return { media_type: 'image/jpeg', data: sal.toDataURL('image/jpeg', 0.85).split(',')[1] }
}

/**
 * (V75 §5b) Un PDF de más de ~4,5 MB no cabe tal cual en la petición: antes se mandaba solo la imagen de su página 1 y en «Subir todas a la vez» solo se leía esa. Ahora se manda CADA página por separado, como su propia imagen jpeg reducida
 * (1600 px; si todas juntas pasan de ~7 MB se bajan el lado y la calidad hasta que quepan), dentro de la MISMA lectura: una sola llamada al servidor, que cuenta como UNA del cupo del día.
 */
async function paginasParaElServidor(paginas: HTMLCanvasElement[]): Promise<Array<{ media_type: string; data: string }>> {
  let lado = 1600
  let calidad = 0.85
  let adjuntos: Array<{ media_type: string; data: string }> = []
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    adjuntos = []
    let total = 0
    for (const c of paginas) {
      const e = Math.min(1, lado / Math.max(c.width, c.height))
      const sal = lienzo(c.width * e, c.height * e)
      const ctx = sal.getContext('2d')
      if (!ctx) continue
      ctx.drawImage(c, 0, 0, sal.width, sal.height)
      const data = sal.toDataURL('image/jpeg', calidad).split(',')[1]
      total += data.length
      adjuntos.push({ media_type: 'image/jpeg', data })
    }
    if (total <= 9_000_000) break // ~6,7 MB de imagen (el servidor admite 10 MB en total)
    lado = Math.round(lado * 0.8)
    calidad = Math.max(0.55, calidad - 0.1)
  }
  return adjuntos
}

/** Lo que contesta el servidor: los datos, o el aviso que hay que enseñar si no pudo leer (o `null` si falló sin más: el texto de siempre). */
interface RespuestaServidor<T> {
  datos: T | null
  aviso: string | null
}

/** (V127b §3) Las demás capturas que acompañan a la primera. */
const capturasDe = new WeakMap<File, File[]>()

/** (V131b §1) Como mucho, estos archivos de una vez. */
export const MAX_ARCHIVOS_A_LA_VEZ = 10
/** (V131b §1) Los demás archivos elegidos a la vez que este (vacío si venía solo). Van juntos: una lectura, una reserva. */
export const acompanantesDe = (archivo: File): File[] => capturasDe.get(archivo) ?? []

/** (V127b §3; V131b §1) De lo elegido en el selector: el primero, con los demás detrás (fotos o PDF, hasta 10). */
export function conCapturas(files: FileList | null | undefined): File | undefined {
  const todos = Array.from(files ?? [])
  const primero = todos[0]
  if (primero && todos.length > 1) capturasDe.set(primero, todos.slice(1, MAX_ARCHIVOS_A_LA_VEZ))
  return primero
}

/** (V128a) Lo que el servidor ya leyó (de un correo reenviado): la puerta lo recibe como un archivo y no se vuelve a leer. */
const yaLeidos = new WeakMap<File, unknown>()
export function archivoYaLeido(lectura: unknown): File {
  const punto = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
  const archivo = new File([punto], 'reserva-del-correo.png', { type: 'image/png' })
  yaLeidos.set(archivo, lectura)
  return archivo
}

async function leerEnServidor<T = LecturaServidor>(archivo: File, paginas: HTMLCanvasElement[], opciones: OpcionesLeerBillete, tipo?: 'entrada' | 'alojamiento' | 'excursion' | 'coche' | 'entradas_varias'): Promise<RespuestaServidor<T>> {
  // (10S8) Antes de nada, sin gastar una llamada: el tamaño. La sesión se manda siempre que haya; si no hay (o no vale), el servidor contesta 401 con su texto y sin llamar a Claude.
  if (yaLeidos.has(archivo)) return { datos: yaLeidos.get(archivo) as T, aviso: null }
  if (archivo.size > MAX_ARCHIVO_LECTURA_BYTES) return { datos: null, aviso: AVISO_ARCHIVO_GRANDE }
  // (La sesión se pide al cargar el cliente de Supabase solo ahora, no al importar este archivo: así las pruebas del lector en Node, sin Vite, siguen funcionando.)
  const sesion = await import('./supabaseClient').then((m) => m.supabase?.auth.getSession()).then((r) => r?.data.session ?? null).catch(() => null)
  // (V75 §5b) Varias entradas en un PDF grande: todas sus páginas, cada una como su imagen, en la misma lectura (`files`); lo demás, un solo archivo como siempre.
  const esPdfGrande = (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) && archivo.size > 4_500_000
  // (V127b §3) Varias capturas del mismo correo: van juntas y cuentan como una lectura.
  const capturas = capturasDe.get(archivo) ?? []
  const todasLasPaginas = capturas.length ? await imagenesDeVarios([archivo, ...capturas]) : tipo === 'entradas_varias' && esPdfGrande && paginas.length > 1 ? await paginasParaElServidor(paginas) : null
  const adjunto = todasLasPaginas ? null : await paraElServidor(archivo, paginas)
  if (!adjunto && !todasLasPaginas?.length) return { datos: null, aviso: null }
  // (V129f) Sin pase no se lee con la IA (leer es del pase): el papel se guarda igual, sin avisos.
  if (!opciones.relectura && (await import('./pago').then((m) => m.estadoDelPaseParaDocumentos()).catch(() => null)) === 'sin') return { datos: null, aviso: null }
  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), opciones.esperaServidorMs ?? 40_000)
  try {
    // (V126a §3) El viaje abierto, para el tope de lecturas por viaje.
    const viaje = await import('../store/useSyncStore').then((m) => m.useSyncStore.getState().activeTripId).catch(() => null)
    const r = await fetch('/api/read-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(sesion?.access_token ? { Authorization: `Bearer ${sesion.access_token}` } : {}), ...(opciones.relectura ? { 'X-Relectura': '1' } : {}) },
      signal: control.signal,
      body: JSON.stringify({ ...(todasLasPaginas ? { files: todasLasPaginas } : { file: adjunto }), mode: opciones.modo, year_hint: opciones.anioPorDefecto, ...(tipo ? { tipo } : {}), ...(viaje ? { trip_id: viaje } : {}) }),
    })
    if (r.ok) {
      const datos = (await r.json()) as T
      apuntarEntradaLeida(archivo, datos)
      opciones.alResponder?.()
      return { datos, aviso: null }
    }
    // 401 sin sesión · 403 sin pase · 429 límite del día · 413 demasiado grande: el servidor trae su texto; si no, el de siempre.
    // (V133f) Un archivo que el servidor no sabe leer cuenta como leído; sin sesión, sin pase, sin lecturas o con el servidor caído, no.
    if (opciones.relectura) { if ([400, 413, 415, 422].includes(r.status)) opciones.alResponder?.(); return { datos: null, aviso: null } }
    if ([401, 403, 413, 429].includes(r.status)) {
      const cuerpo = (await r.json().catch(() => null)) as { error?: string; codigo?: string } | null
      // (V126a §3) Tope del viaje: se dice arriba y se sigue como sin lectura (el archivo se guarda igual, con su QR).
      // (V129j §1) Los dos topes (día y viaje) se dicen SIEMPRE arriba, sea cual sea la puerta.
      if (cuerpo?.codigo === 'limite_viaje' || r.status === 429) {
        void import('./avisoDeFallo').then((m) => m.avisarFallo(cuerpo?.error ?? AVISO_LIMITE_DE_LECTURAS))
        return { datos: null, aviso: null }
      }
      const texto = r.status === 413 ? AVISO_ARCHIVO_GRANDE : r.status === 401 ? AVISO_SIN_SESION : cuerpo?.error
      // (LZ1) El servidor no sabe de qué destino es el viaje: su texto dice «Pase Roma» y aquí se pone el nombre del pase del destino del viaje abierto (sin él, el texto tal cual).
      const destino = r.status === 403 && texto ? await import('../store/useRouteStore').then((m) => m.useRouteStore.getState().route?.destination ?? null).catch(() => null) : null
      return { datos: null, aviso: texto && destino ? texto.replace(/Pase Roma/g, `Pase ${destino}`) : (texto ?? null) }
    }
    return { datos: null, aviso: null }
  } catch {
    return { datos: null, aviso: null }
  } finally {
    clearTimeout(reloj)
  }
}

// ── La función de todos ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** PDF, foto o captura → datos. Nunca lanza: si no se puede leer nada, devuelve `billeteVacio()` (y `fuentes` vacío). */
export async function leerBillete(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<DatosBilleteLeido> {
  const datos = billeteVacio()
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo)
    } catch {
      paginas = []
    }
    // (V133e §2) Con varios archivos, el código y el recorte se buscan en todos (al servidor se manda como siempre).
    const deTodos = acompanantesDe(archivo).length > 0 ? [...paginas, ...(await paginasDeLosDemas(archivo))] : paginas
    // (10S8) PRIMERO el código, gratis y en el móvil. Solo si no basta se llama al servidor (que cuesta dinero y pide sesión, pase y límite).
    const hallazgos = await buscarCodigos(deTodos).catch(() => [] as Hallazgo[])

    // El código que cuenta: el BCBP si lo hay; si no, el más grande.
    const area = (h: Hallazgo) => (h.caja.x1 - h.caja.x0) * (h.caja.y1 - h.caja.y0)
    const elegido = [...hallazgos].sort((a, b) => Number(Boolean(leerBCBP(b.texto))) - Number(Boolean(leerBCBP(a.texto))) || area(b) - area(a))[0] ?? null
    const bcbp = elegido ? leerBCBP(elegido.texto) : null
    // Basta el código si trae el vuelo, el día, el asiento y el localizador (las tarjetas de embarque de avión con código IATA). Las horas, la terminal y la puerta no vienen en él: se escriben a mano.
    const bastaElCodigo = Boolean(bcbp && bcbp.localizador && bcbp.asiento && bcbp.diaJuliano)
    let servidor: LecturaServidor | null = null
    if (!bastaElCodigo || opciones.todo) {
      const r = await leerEnServidor<LecturaServidor>(archivo, paginas, opciones).catch(() => ({ datos: null, aviso: null }) as RespuestaServidor<LecturaServidor>)
      servidor = r.datos
      datos.aviso = r.aviso
    }

    if (servidor) {
      datos.fuentes.push('servidor')
      datos.modo = servidor.modo
      datos.numero = servidor.numero
      datos.compania = servidor.compania
      datos.localizador = servidor.localizador
      datos.fecha = servidor.fecha
      datos.fechaLlegada = servidor.fecha_llegada
      datos.horaSalida = servidor.hora_salida
      datos.horaLlegada = servidor.hora_llegada
      datos.origen = { ...servidor.origen }
      datos.destino = { ...servidor.destino }
      datos.asiento = servidor.asiento
      datos.coche = servidor.coche
      datos.altura = servidor.altura ?? null
      datos.horaEmbarque = servidor.hora_embarque ?? null
      datos.equipaje = servidor.equipaje ?? null
      datos.pasajeros = servidor.pasajeros ?? null
      datos.total = servidor.total ?? null
      datos.parece = servidor.parece ?? null
      datos.tramos = (servidor.tramos ?? []).map((t) => ({ numero: t.numero, compania: t.compania, fecha: t.fecha, fechaLlegada: t.fecha_llegada, horaSalida: t.hora_salida, horaLlegada: t.hora_llegada, origen: { ...t.origen }, destino: { ...t.destino }, asiento: t.asiento }))
    }
    if (bcbp) {
      // Lo que dice el propio código manda sobre la lectura con IA: es exacto.
      datos.fuentes.push('codigo')
      datos.modo = 'avion'
      datos.numero = `${bcbp.companiaCodigo} ${bcbp.vuelo}`
      datos.compania = COMPANIAS[bcbp.companiaCodigo] ?? datos.compania
      datos.localizador = bcbp.localizador ?? datos.localizador
      datos.origen.codigo = bcbp.origen
      datos.destino.codigo = bcbp.destino
      datos.asiento = bcbp.asiento ?? datos.asiento
      if (!datos.fecha && bcbp.diaJuliano) datos.fecha = fechaDeDiaJuliano(bcbp.diaJuliano, opciones.anioPorDefecto)
    }
    if (opciones.modo && !datos.modo) datos.modo = opciones.modo

    // Los aeropuertos: la ciudad y la zona horaria de cada código.
    let zonaSalida: string | null = null, zonaLlegada: string | null = null
    if (datos.origen.codigo || datos.destino.codigo) {
      const [o, d] = await Promise.all([aeropuertoPorIata(datos.origen.codigo).catch(() => null), aeropuertoPorIata(datos.destino.codigo).catch(() => null)])
      if (o) { zonaSalida = o.zona; datos.origen.ciudad ??= o.ciudad; datos.origen.nombre ??= o.nombre }
      if (d) { zonaLlegada = d.zona; datos.destino.ciudad ??= d.ciudad; datos.destino.nombre ??= d.nombre }
    }
    datos.duracionMin = duracionDelTrayecto({
      fecha: datos.fecha, fechaLlegada: datos.fechaLlegada, horaSalida: datos.horaSalida, horaLlegada: datos.horaLlegada,
      zonaSalida, zonaLlegada, mismaZonaSiFalta: datos.modo !== 'avion' && datos.modo != null,
    })

    // El código, redibujado y recortado.
    let recorte: string | null = null
    let caja = elegido ? { pagina: elegido.pagina, ...elegido.caja } : null
    if (!caja && servidor?.codigo_caja) caja = servidor.codigo_caja
    if (caja && deTodos[caja.pagina - 1]) recorte = recortar(deTodos[caja.pagina - 1], caja)
    if (elegido || recorte) {
      const juntas = deTodos.length > 1 && acompanantesDe(archivo).length > 0 ? await juntarParaElOjo(deTodos) : undefined
      datos.codigo = {
        formato: elegido?.formato ?? 'otro',
        texto: elegido?.texto ?? null,
        dibujo: elegido ? await aSvgDataUrl(elegido.texto, elegido.formato) : null,
        imagen: recorte,
        ...(juntas ? { paginas: juntas } : {}),
      }
    }
  } catch {
    /* nunca lanza */
  }
  return datos
}

/**
 * (V120b §5) EL QR DE UNA TARJETA, GRATIS: todo en el móvil, sin IA y sin llamar al servidor. Devuelve el código (redibujado y recortado), la tarjeta entera en pequeño para «Ver la tarjeta»
 * y, si el código es de avión, el asiento que trae. Si no hay código que se entienda, la propia tarjeta hace de imagen. Nunca lanza; `null` si el archivo no se puede abrir.
 */
/** (V133e §2) Varios archivos de UN billete: todas sus páginas juntas, para abrirlas con el ojo. Con un solo archivo, nada. Se quedan en el móvil y en la fila del billete (tope ≈ 400 KB). */
async function juntarParaElOjo(paginas: HTMLCanvasElement[]): Promise<string | undefined> {
  const { juntarPaginas } = await import('./variosArchivos')
  return juntarPaginas(paginas.slice(0, MAX_ARCHIVOS_A_LA_VEZ), 400_000) ?? undefined
}
async function paginasDeLosDemas(archivo: File): Promise<HTMLCanvasElement[]> {
  const paginas: HTMLCanvasElement[] = []
  for (const otro of acompanantesDe(archivo)) paginas.push(...(await paginasDe(otro, true).catch(() => [])))
  return paginas
}
export async function paginasDelOjo(archivo: File): Promise<string | undefined> {
  if (acompanantesDe(archivo).length === 0) return undefined
  try {
    return await juntarParaElOjo([...(await paginasDe(archivo, true)), ...(await paginasDeLosDemas(archivo))])
  } catch {
    return undefined
  }
}

export async function leerTarjetaEnElMovil(archivo: File): Promise<{ codigo: NonNullable<DatosBilleteLeido['codigo']> & { tarjeta: string | null }; conCodigo: boolean; asiento: string | null } | null> {
  try {
    if (archivo.size > MAX_ARCHIVO_LECTURA_BYTES) return null
    const paginas = await paginasDe(archivo)
    // (V133e §2) Varios archivos del billete de una persona: el código se busca en todos y el ojo los enseña todos.
    const demas = acompanantesDe(archivo).length > 0
    if (demas) paginas.push(...(await paginasDeLosDemas(archivo)))
    if (paginas.length === 0) return null
    const hallazgos = await buscarCodigos(paginas).catch(() => [] as Hallazgo[])
    const area = (h: Hallazgo) => (h.caja.x1 - h.caja.x0) * (h.caja.y1 - h.caja.y0)
    const elegido = [...hallazgos].sort((a, b) => Number(Boolean(leerBCBP(b.texto))) - Number(Boolean(leerBCBP(a.texto))) || area(b) - area(a))[0] ?? null
    const juntas = demas && paginas.length > 1 ? await juntarParaElOjo(paginas) : undefined
    const pagina = paginas[elegido ? elegido.pagina - 1 : 0] ?? paginas[0]
    const e = Math.min(1, 900 / Math.max(pagina.width, pagina.height))
    const chica = lienzo(pagina.width * e, pagina.height * e)
    chica.getContext('2d')?.drawImage(pagina, 0, 0, chica.width, chica.height)
    const tarjeta = chica.toDataURL('image/jpeg', 0.6)
    const recorte = elegido ? recortar(pagina, elegido.caja) : null
    return {
      codigo: { formato: elegido?.formato ?? 'otro', texto: elegido?.texto ?? null, dibujo: elegido ? await aSvgDataUrl(elegido.texto, elegido.formato) : null, imagen: elegido ? recorte : tarjeta, tarjeta, ...(juntas ? { paginas: juntas } : {}) },
      conCodigo: Boolean(elegido),
      asiento: elegido ? (leerBCBP(elegido.texto)?.asiento ?? null) : null,
    }
  } catch {
    return null
  }
}

/**
 * (V120e) LOS QR DE UNA ENTRADA, GRATIS: todo en el móvil (sin IA y sin servidor). Un código por QR distinto (todas las páginas). Sin ninguno que se entienda, el propio papel en pequeño hace de imagen
 * (`conCodigo: false`). Nunca lanza; `null` si el archivo no se puede abrir.
 */
export async function leerCodigosEnElMovil(archivo: File): Promise<{ codigos: CodigoBillete[]; conCodigo: boolean } | null> {
  try {
    if (archivo.size > MAX_ARCHIVO_LECTURA_BYTES) return null
    const paginas = await paginasDe(archivo, true)
    // (V132d §5) Varias fotos o archivos elegidos a la vez: se buscan los códigos en todos.
    for (const otro of acompanantesDe(archivo)) paginas.push(...(await paginasDe(otro, true).catch(() => [])))
    if (paginas.length === 0) return null
    const hallazgos = await buscarCodigos(paginas).catch(() => [] as Hallazgo[])
    const unicos: Hallazgo[] = []
    for (const h of hallazgos) if (!unicos.some((u) => u.texto === h.texto)) unicos.push(h)
    if (unicos.length > 0) return { codigos: await Promise.all(unicos.slice(0, 20).map(async (h) => ({ pagina: h.pagina, caja: h.caja, formato: h.formato, texto: h.texto, dibujo: await aSvgDataUrl(h.texto, h.formato), imagen: null }) as CodigoBillete)), conCodigo: true }
    const e = Math.min(1, 900 / Math.max(paginas[0].width, paginas[0].height))
    const chica = lienzo(paginas[0].width * e, paginas[0].height * e)
    chica.getContext('2d')?.drawImage(paginas[0], 0, 0, chica.width, chica.height)
    return { codigos: [{ formato: 'otro', texto: null, dibujo: null, imagen: chica.toDataURL('image/jpeg', 0.6) } as CodigoBillete], conCodigo: false }
  } catch {
    return null
  }
}

// ── Las entradas (10S7 §3) ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** (V129q §2) La entrada o excursión que la IA vio en un papel subido en OTRO bloque: se usa para abrir su hoja sin gastar otra lectura. Solo en memoria. */
export interface EntradaDeOtroBloque {
  sitio: string | null
  fecha: string | null
  hora: string | null
  personas: number | null
  localizador: string | null
}
const entradasVistas = new WeakMap<Blob, EntradaDeOtroBloque>()
export const entradaLeidaDe = (archivo: Blob): EntradaDeOtroBloque | null => entradasVistas.get(archivo) ?? null
// Solo desarrollo: las pruebas apuntan una lectura sin llamar a la IA.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __entradaLeida: (a: Blob, e: EntradaDeOtroBloque) => void }).__entradaLeida = (a, e) => entradasVistas.set(a, e)
function apuntarEntradaLeida(archivo: Blob, datos: unknown): void {
  const e = (datos as { entrada_leida?: EntradaDeOtroBloque | null } | null)?.entrada_leida
  if (e) entradasVistas.set(archivo, e)
}

/** Lo que sale de leer una entrada (Coliseo, Museos, Free Tour…): el día, la hora, cuántas personas, el localizador y el código. Lo que no se sepa, `null`. */
export interface DatosEntradaLeida {
  /** (V126b §2) Lo que costó (todo el documento) y si es un bono que se canjea en taquilla. */
  total?: { amount: number; currency: string } | null
  bono?: boolean
  /** (V124b §1) El archivo, cuando lleva varios códigos: la hoja los reparte. */
  archivoConVarios?: File | null
  /** (V132g) El archivo leído: se guarda como «La reserva». */
  original?: File
  /** `YYYY-MM-DD`. */
  fecha: string | null
  /** `HH:MM` 24 h. */
  hora: string | null
  personas: number | null
  localizador: string | null
  codigo: CodigoBillete | null
  fuentes: Array<'codigo' | 'servidor'>
  /** (10S8) Como en `DatosBilleteLeido`: el texto de lo que impidió leerla con IA. */
  aviso: string | null
  /** (V107b) Qué parece el documento (ver `DatosBilleteLeido.parece`). */
  parece?: string | null
}

export function entradaVacia(): DatosEntradaLeida {
  return { fecha: null, hora: null, personas: null, localizador: null, codigo: null, fuentes: [], aviso: null }
}

interface LecturaServidorEntrada {
  total?: { amount: number; currency: string } | null
  es_bono?: boolean
  fecha: string | null
  hora: string | null
  personas: number | null
  localizador: string | null
  codigo_caja: { pagina: number; x0: number; y0: number; x1: number; y1: number } | null
  parece?: string | null
}

/** PDF, foto o captura de una entrada → datos y código. Igual que `leerBillete`: nunca lanza; si no se puede leer nada, devuelve `entradaVacia()`. */
/** (V124b §1) «El archivo entero»: si en alguna página hay más de un código, se apunta para repartirlos; si el único está más allá de la 4.ª, se recoge. En el móvil, gratis. */
async function mirarElArchivoEntero(archivo: File, datos: { codigo: CodigoBillete | null; archivoConVarios?: File | null }): Promise<void> {
  const todo = await leerCodigosEnElMovil(archivo)
  if (!todo?.conCodigo) return
  if (todo.codigos.length > 1) datos.archivoConVarios = archivo
  datos.codigo ??= todo.codigos[0] ?? null
}

/** (V129f; V129r) Sin pase, una foto sin QR también se guarda: la primera página, a 1.200 px como la `_vista` de las fotos. */
async function guardarLaPaginaSiNoHayCodigo(paginas: HTMLCanvasElement[], datos: { codigo: CodigoBillete | null }): Promise<void> {
  if (datos.codigo || !paginas[0]) return
  if ((await import('./pago').then((m) => m.estadoDelPaseParaDocumentos()).catch(() => null)) !== 'sin') return
  const imagen = recortar(paginas[0], { x0: 0, y0: 0, x1: 1, y1: 1 }, 1200, 'image/jpeg')
  if (imagen) datos.codigo = { formato: 'otro', texto: null, dibujo: null, imagen }
}

export async function leerEntrada(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<DatosEntradaLeida> {
  const datos = entradaVacia()
  datos.original = archivo
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo)
    } catch {
      paginas = []
    }
    // (10S8) El código de una entrada no trae datos (día, hora, personas): hay que leer el documento; se busca el código primero y el servidor se llama después.
    const hallazgos = await buscarCodigos(paginas).catch(() => [] as Hallazgo[])
    const area = (h: Hallazgo) => (h.caja.x1 - h.caja.x0) * (h.caja.y1 - h.caja.y0)
    const elegido = [...hallazgos].sort((a, b) => area(b) - area(a))[0] ?? null
    const r = await leerEnServidor<LecturaServidorEntrada>(archivo, paginas, opciones, 'entrada').catch(() => ({ datos: null, aviso: null }) as RespuestaServidor<LecturaServidorEntrada>)
    const servidor = r.datos
    datos.aviso = r.aviso
    if (servidor) {
      datos.fuentes.push('servidor')
      datos.fecha = servidor.fecha ?? null
      datos.hora = servidor.hora ?? null
      datos.personas = Number.isInteger(servidor.personas) && (servidor.personas as number) > 0 ? servidor.personas : null
      datos.localizador = servidor.localizador ?? null
      datos.parece = servidor.parece ?? null
      datos.total = servidor.total ?? null
      datos.bono = servidor.es_bono === true
    }
    if (elegido) datos.fuentes.push('codigo')
    let recorte: string | null = null
    let caja = elegido ? { pagina: elegido.pagina, ...elegido.caja } : null
    if (!caja && servidor?.codigo_caja) caja = servidor.codigo_caja
    if (caja && paginas[caja.pagina - 1]) recorte = recortar(paginas[caja.pagina - 1], caja)
    if (elegido || recorte) {
      datos.codigo = {
        formato: elegido?.formato ?? 'otro',
        texto: elegido?.texto ?? null,
        dibujo: elegido ? await aSvgDataUrl(elegido.texto, elegido.formato) : null,
        imagen: recorte,
      }
    }
    await mirarElArchivoEntero(archivo, datos)
    await guardarLaPaginaSiNoHayCodigo(paginas, datos)
  } catch {
    /* nunca lanza */
  }
  return datos
}

// ── Las excursiones (10R §4, agente D) ────────────────────────────────────────────────────────

/** Lo que sale de leer el billete de una excursión: nombre, día, hora, punto de encuentro, personas, localizador y código. Lo que no se sepa, `null`. */
export interface DatosExcursionLeida {
  /** (V126b §2) Lo que costó (todo el documento) y si es un bono que se canjea en taquilla. */
  total?: { amount: number; currency: string } | null
  bono?: boolean
  /** (V124b §1) El archivo, cuando lleva varios códigos: la hoja los reparte. */
  archivoConVarios?: File | null
  /** (V132g) El archivo leído: se guarda como «La reserva». */
  original?: File
  nombre: string | null
  /** `YYYY-MM-DD`. */
  fecha: string | null
  /** `HH:MM` 24 h. */
  hora: string | null
  puntoEncuentro: string | null
  personas: number | null
  localizador: string | null
  codigo: CodigoBillete | null
  fuentes: Array<'codigo' | 'servidor'>
  /** Como en `DatosEntradaLeida`: el texto de lo que impidió leerla con IA (sesión, pase, límite, tamaño). */
  aviso: string | null
  parece?: string | null
}

export function excursionVacia(): DatosExcursionLeida {
  return { nombre: null, fecha: null, hora: null, puntoEncuentro: null, personas: null, localizador: null, codigo: null, fuentes: [], aviso: null }
}

interface LecturaServidorExcursion {
  total?: { amount: number; currency: string } | null
  es_bono?: boolean
  nombre: string | null
  localizador: string | null
  fecha: string | null
  hora: string | null
  punto_encuentro: string | null
  personas: number | null
  codigo_caja: { pagina: number; x0: number; y0: number; x1: number; y1: number } | null
  parece?: string | null
}

/** PDF, foto o captura del billete de una excursión → datos y código. Igual que `leerEntrada`: nunca lanza; si no se puede leer nada, devuelve `excursionVacia()`. */
export async function leerExcursion(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<DatosExcursionLeida> {
  const datos = excursionVacia()
  datos.original = archivo
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo)
    } catch {
      paginas = []
    }
    const hallazgos = await buscarCodigos(paginas).catch(() => [] as Hallazgo[])
    const area = (h: Hallazgo) => (h.caja.x1 - h.caja.x0) * (h.caja.y1 - h.caja.y0)
    const elegido = [...hallazgos].sort((a, b) => area(b) - area(a))[0] ?? null
    const r = await leerEnServidor<LecturaServidorExcursion>(archivo, paginas, opciones, 'excursion').catch(() => ({ datos: null, aviso: null }) as RespuestaServidor<LecturaServidorExcursion>)
    const servidor = r.datos
    datos.aviso = r.aviso
    if (servidor) {
      datos.fuentes.push('servidor')
      datos.nombre = servidor.nombre ?? null
      datos.fecha = servidor.fecha ?? null
      datos.hora = servidor.hora ?? null
      datos.puntoEncuentro = servidor.punto_encuentro ?? null
      datos.personas = Number.isInteger(servidor.personas) && (servidor.personas as number) > 0 ? servidor.personas : null
      datos.localizador = servidor.localizador ?? null
      datos.parece = servidor.parece ?? null
      datos.total = servidor.total ?? null
      datos.bono = servidor.es_bono === true
    }
    if (elegido) datos.fuentes.push('codigo')
    let recorte: string | null = null
    let caja = elegido ? { pagina: elegido.pagina, ...elegido.caja } : null
    if (!caja && servidor?.codigo_caja) caja = servidor.codigo_caja
    if (caja && paginas[caja.pagina - 1]) recorte = recortar(paginas[caja.pagina - 1], caja)
    if (elegido || recorte) {
      datos.codigo = {
        formato: elegido?.formato ?? 'otro',
        texto: elegido?.texto ?? null,
        dibujo: elegido ? await aSvgDataUrl(elegido.texto, elegido.formato) : null,
        imagen: recorte,
      }
    }
    await mirarElArchivoEntero(archivo, datos)
    await guardarLaPaginaSiNoHayCodigo(paginas, datos)
  } catch {
    /* nunca lanza */
  }
  return datos
}

// ── El alojamiento (10S7 §5, agente T) ────────────────────────────────────────────────────────

/** Lo que sale de leer la reserva de un alojamiento. Sin código (los hoteles no lo usan). Lo que no se sepa, `null`. */
export interface DatosReservaLeida {
  /** (V120d) El archivo que se ha leído, para guardar «La reserva». */
  archivo?: File
  nombre: string | null
  direccion: string | null
  /** `YYYY-MM-DD`. */
  entrada: string | null
  salida: string | null
  noches: number | null
  /** `HH:MM`. */
  horaEntrada: string | null
  horaSalida: string | null
  telefono: string | null
  localizador: string | null
  /** (V129c) Lo que cuesta toda la estancia. */
  total?: { amount: number; currency: string } | null
  /** `false` si no se pudo leer nada (sin servidor, archivo ilegible…): la hoja sale vacía para escribirla a mano. */
  leida: boolean
  /** (10S8) Como en `DatosBilleteLeido`: el texto de lo que impidió leerla con IA (sesión, pase, límite, tamaño). */
  aviso?: string | null
  /** (V107b) Qué parece el documento (ver `DatosBilleteLeido.parece`). */
  parece?: string | null
}

/** PDF, foto o captura de la reserva de un hotel → datos. Nunca lanza: si no se puede leer, devuelve todo `null` y `leida: false`. */
export async function leerReservaAlojamiento(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<DatosReservaLeida> {
  const vacio: DatosReservaLeida = { nombre: null, direccion: null, entrada: null, salida: null, noches: null, horaEntrada: null, horaSalida: null, telefono: null, localizador: null, leida: false }
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo)
    } catch {
      paginas = []
    }
    const r = await leerEnServidor<{
      nombre: string | null; direccion: string | null; entrada: string | null; salida: string | null; noches: number | null
      hora_entrada: string | null; hora_salida: string | null; telefono: string | null; localizador: string | null; total?: { amount: number; currency: string } | null; parece?: string | null
    }>(archivo, paginas, opciones, 'alojamiento').catch(() => ({ datos: null, aviso: null }))
    const s = r.datos
    if (!s) return { ...vacio, aviso: r.aviso }
    return {
      parece: s.parece ?? null,
      nombre: s.nombre ?? null, direccion: s.direccion ?? null, entrada: s.entrada ?? null, salida: s.salida ?? null, noches: s.noches ?? null,
      horaEntrada: s.hora_entrada ?? null, horaSalida: s.hora_salida ?? null, telefono: s.telefono ?? null, localizador: s.localizador ?? null,
      total: s.total ?? null,
      leida: Object.entries(s).some(([k, v]) => k !== 'parece' && v != null),
      aviso: null,
    }
  } catch {
    return vacio
  }
}

// ── El coche de alquiler (6-nov) ─────────────────────────────────────────────────────────────────────────────────────────────

/** Lo que sale de leer la reserva de un coche de alquiler. Sin nombre del conductor ni datos de pago. Lo que no se sepa, `null`. */
export interface DatosReservaCocheLeida {
  /** (V120d) El archivo que se ha leído, para guardar «La reserva». */
  archivo?: File
  compania: string | null
  coche: string | null
  lugarRecogida: string | null
  /** `YYYY-MM-DD`. */
  fechaRecogida: string | null
  /** `HH:MM`. */
  horaRecogida: string | null
  lugarDevolucion: string | null
  fechaDevolucion: string | null
  horaDevolucion: string | null
  /** El precio total, tal cual lo pone la reserva. */
  precio: number | null
  moneda: string | null
  codigo: string | null
  /** `false` si no se pudo leer nada (sin servidor, archivo ilegible…): la hoja sale vacía para escribirla a mano. */
  leida: boolean
  /** Como en las demás: el texto de lo que impidió leerla con IA (sesión, pase, límite, tamaño). */
  aviso?: string | null
  parece?: string | null
}

/** PDF, foto o captura de la reserva de un coche de alquiler → datos. Nunca lanza: si no se puede leer, devuelve todo `null` y `leida: false`. */
export async function leerReservaCoche(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<DatosReservaCocheLeida> {
  const vacio: DatosReservaCocheLeida = { compania: null, coche: null, lugarRecogida: null, fechaRecogida: null, horaRecogida: null, lugarDevolucion: null, fechaDevolucion: null, horaDevolucion: null, precio: null, moneda: null, codigo: null, leida: false }
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo)
    } catch {
      paginas = []
    }
    const r = await leerEnServidor<{
      compania: string | null; coche: string | null; lugar_recogida: string | null; fecha_recogida: string | null; hora_recogida: string | null
      lugar_devolucion: string | null; fecha_devolucion: string | null; hora_devolucion: string | null; precio: number | null; moneda: string | null; codigo: string | null; parece?: string | null
    }>(archivo, paginas, opciones, 'coche').catch(() => ({ datos: null, aviso: null }))
    const s = r.datos
    if (!s) return { ...vacio, aviso: r.aviso }
    return {
      parece: s.parece ?? null,
      compania: s.compania ?? null, coche: s.coche ?? null, lugarRecogida: s.lugar_recogida ?? null, fechaRecogida: s.fecha_recogida ?? null, horaRecogida: s.hora_recogida ?? null,
      lugarDevolucion: s.lugar_devolucion ?? null, fechaDevolucion: s.fecha_devolucion ?? null, horaDevolucion: s.hora_devolucion ?? null, precio: s.precio ?? null, moneda: s.moneda ?? null, codigo: s.codigo ?? null,
      leida: Object.entries(s).some(([k, v]) => k !== 'parece' && v != null),
      aviso: null,
    }
  } catch {
    return vacio
  }
}

// ── (V65) Un documento con VARIAS entradas: un código por persona, con su nombre ─────────────────────────────────────────────────────────────

/** Un código leído de un documento con varias entradas, con el nombre que traía junto a él si el servidor lo vio. */
export interface CodigoConNombre {
  nombre: string | null
  localizador: string | null
  codigo: CodigoBillete
  /** «entrada.pdf · página 2», para decir qué no se supo colocar. */
  origen: string
}

interface LecturaServidorVarias {
  total?: { amount: number; currency: string } | null
  entradas: Array<{ nombre: string | null; localizador: string | null; codigo_caja: { pagina: number; x0: number; y0: number; x1: number; y1: number } }>
}

/**
 * PDF (de varias páginas), foto o captura con una o VARIAS entradas → un código por entrada, con su nombre. Primero, gratis y en el móvil: se buscan TODOS los códigos de todas las páginas (sin repetir el mismo).
 * Después, UNA llamada al servidor por archivo (con pase y con límite, como todas las lecturas) que dice el nombre que hay junto a cada código; el nombre se casa con el código más cercano de la misma página.
 * Sin pase, sin sesión o con el límite pasado, salen los códigos sin nombre y el `aviso` del servidor (la app los deja en «Falta» o, si es uno solo, lo pone para todos). Nunca lanza.
 */
export async function leerEntradasVarias(archivo: File, opciones: OpcionesLeerBillete = {}): Promise<{ codigos: CodigoConNombre[]; aviso: string | null; total?: { amount: number; currency: string } | null }> {
  const salida: CodigoConNombre[] = []
  let aviso: string | null = null
  let total: { amount: number; currency: string } | null = null
  try {
    let paginas: HTMLCanvasElement[] = []
    try {
      paginas = await paginasDe(archivo, true) // (V75 §5b) todas las páginas (hasta 20), no solo las 4 primeras
    } catch {
      paginas = []
    }
    const hallazgos = await buscarCodigos(paginas).catch(() => [] as Hallazgo[])
    const unicos: Hallazgo[] = []
    for (const h of hallazgos) if (!unicos.some((u) => u.texto === h.texto)) unicos.push(h)
    const r = await leerEnServidor<LecturaServidorVarias>(archivo, paginas, opciones, 'entradas_varias').catch(() => ({ datos: null, aviso: null }) as RespuestaServidor<LecturaServidorVarias>)
    aviso = r.aviso
    total = r.datos?.total ?? null
    const nombres = Array.isArray(r.datos?.entradas) ? r.datos!.entradas : []
    const centro = (c: { x0: number; y0: number; x1: number; y1: number }) => ({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 })
    const usados = new Set<number>()
    const cercano = (pagina: number, caja: { x0: number; y0: number; x1: number; y1: number }): number => {
      const a = centro(caja)
      let mejor = -1
      let dMejor = 0.35
      nombres.forEach((n, i) => {
        if (usados.has(i) || n.codigo_caja.pagina !== pagina) return
        const b = centro(n.codigo_caja)
        const d = Math.hypot(a.x - b.x, a.y - b.y)
        if (d < dMejor) {
          dMejor = d
          mejor = i
        }
      })
      return mejor
    }
    const origen = (pagina: number) => (paginas.length > 1 ? `${archivo.name} · página ${pagina}` : archivo.name)
    for (const h of unicos.slice(0, 20)) {
      const i = cercano(h.pagina, h.caja)
      if (i >= 0) usados.add(i)
      salida.push({
        nombre: i >= 0 ? nombres[i].nombre : null,
        localizador: i >= 0 ? nombres[i].localizador : null,
        codigo: { formato: h.formato, texto: h.texto, dibujo: await aSvgDataUrl(h.texto, h.formato), imagen: null },
        origen: origen(h.pagina),
      })
    }
    // Lo que el servidor vio y el móvil no pudo leer (un código borroso): se guarda el recorte, sin texto.
    if (unicos.length === 0) {
      for (const [i, n] of nombres.entries()) {
        const c = paginas[n.codigo_caja.pagina - 1]
        const recorte = c ? recortar(c, n.codigo_caja) : null
        if (recorte && salida.length < 20) salida.push({ nombre: n.nombre, localizador: n.localizador, codigo: { formato: 'otro', texto: null, dibujo: null, imagen: recorte }, origen: origen(n.codigo_caja.pagina) })
        void i
      }
    }
  } catch {
    /* nunca lanza */
  }
  return { codigos: salida, aviso, total }
}
