/**
 * (V124e §1) LA PORTADA DE «Tu viaje en el mapa»: un dibujo FIJO de cada destino (sus calles, líneas de colores y fotos NUESTRAS, con algún «+1» y un pin en gris), no el mapa del viaje.
 * Sale sola de los datos del destino (sitios y fotos propias), así que un destino nuevo la tiene sin hacer nada a mano. Se compone UNA vez en el móvil y se guarda como imagen.
 * La imagen de calles es de Mapbox: se guarda solo en el aparato y 30 días como mucho (sus condiciones no dejan guardarla en nuestro servidor). Sin ella, calles dibujadas (y no se guarda).
 * CADA CUÁNTO y CUÁNTO BAJA: una vez por destino y móvil cada 30 días; una imagen de Mapbox (~60 KB), el catálogo del destino y 11 miniaturas nuestras. Ninguna consulta a Supabase.
 */
import { TOKEN_DE_IMAGENES } from './mapbox'
import { dayColor } from './dayColors'
import { fetchDestinationPlaces } from './destinationPlacesApi'

export const ANCHO_PORTADA = 660
export const ALTO_PORTADA = 450
const CLAVE = 'jutrip:portada-mapa:1:'
const CADUCA_MS = 30 * 24 * 60 * 60 * 1000
const TOKEN = TOKEN_DE_IMAGENES // (V136a) imagen fija: una por portada sin guardar
/** Lo de abajo lo tapa el fundido en blanco: las fotos van por arriba. */
const MARGEN = { arriba: 44, abajo: 170, lados: 56 }
const SITIOS = 11

export interface SitioDePortada {
  nombre: string
  lat: number
  lng: number
  foto?: string
}
export interface Encuadre {
  lat: number
  lng: number
  zoom: number
}

const mundo = (lat: number, lng: number, zoom: number) => {
  const lado = 512 * 2 ** zoom
  const s = Math.min(Math.max(Math.sin((lat * Math.PI) / 180), -0.9999), 0.9999)
  return { x: ((lng + 180) / 360) * lado, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * lado }
}
/** Dónde cae un sitio en la portada (la imagen de Mapbox se pide a la mitad de tamaño y al doble de resolución). */
export function enLaPortada(p: { lat: number; lng: number }, e: Encuadre): { x: number; y: number } {
  const c = mundo(e.lat, e.lng, e.zoom)
  const q = mundo(p.lat, p.lng, e.zoom)
  return { x: ANCHO_PORTADA / 2 + (q.x - c.x) * 2, y: ALTO_PORTADA / 2 + (q.y - c.y) * 2 }
}

export function encuadreDe(puntos: readonly { lat: number; lng: number }[]): Encuadre {
  const xy = puntos.map((p) => mundo(p.lat, p.lng, 0))
  const [minX, maxX] = [Math.min(...xy.map((p) => p.x)), Math.max(...xy.map((p) => p.x))]
  const [minY, maxY] = [Math.min(...xy.map((p) => p.y)), Math.max(...xy.map((p) => p.y))]
  const hueco = { w: (ANCHO_PORTADA - MARGEN.lados * 2) / 2, h: (ALTO_PORTADA - MARGEN.arriba - MARGEN.abajo) / 2 }
  const zoom = Math.min(14.5, Math.log2(Math.min(hueco.w / Math.max(maxX - minX, 1e-9), hueco.h / Math.max(maxY - minY, 1e-9))))
  const escala = 2 ** zoom
  // El centro de la imagen queda más abajo que el de las paradas: así ellas suben y el fundido no las tapa.
  const cx = ((minX + maxX) / 2) * escala
  const cy = ((minY + maxY) / 2) * escala + (MARGEN.abajo - MARGEN.arriba) / 4
  const lado = 512 * escala
  return { zoom: Math.round(zoom * 100) / 100, lng: (cx / lado) * 360 - 180, lat: (Math.atan(Math.sinh(Math.PI * (1 - (2 * cy) / lado))) * 180) / Math.PI }
}

/** Los sitios de la portada: los primeros de la lista (la más conocida primero) que no queden encima unos de otros, sin los que se van lejos del resto. */
export function sitiosDeLaPortada(ordenados: readonly SitioDePortada[]): SitioDePortada[] {
  if (ordenados.length <= 2) return [...ordenados]
  const primeros = ordenados.slice(0, 30)
  const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
  const centro = { lat: mediana(primeros.map((p) => p.lat)), lng: mediana(primeros.map((p) => p.lng)) }
  const d = (p: SitioDePortada) => Math.hypot(p.lat - centro.lat, (p.lng - centro.lng) * Math.cos((centro.lat * Math.PI) / 180))
  const tope = mediana(primeros.map(d)) * 2.5
  const cerca = primeros.filter((p) => d(p) <= tope)
  const e = encuadreDe(cerca)
  const elegidos: SitioDePortada[] = []
  for (const separacion of [70, 50, 34]) {
    for (const p of cerca) {
      if (elegidos.length >= SITIOS || elegidos.includes(p)) continue
      const a = enLaPortada(p, e)
      if (elegidos.every((q) => Math.hypot(enLaPortada(q, e).x - a.x, enLaPortada(q, e).y - a.y) >= separacion)) elegidos.push(p)
    }
    if (elegidos.length >= 8) break
  }
  return elegidos
}

/** Las líneas de colores del dibujo: hasta 4, de oeste a este, cada una unida por el vecino más cercano. */
export function lineasDeLaPortada(sitios: readonly SitioDePortada[]): SitioDePortada[][] {
  const orden = [...sitios].sort((a, b) => a.lng - b.lng)
  const n = Math.min(4, Math.max(1, Math.floor(orden.length / 2)))
  return Array.from({ length: n }, (_, i) => {
    const resto = orden.slice(Math.floor((i * orden.length) / n), Math.floor(((i + 1) * orden.length) / n))
    const linea = resto.splice(0, 1)
    while (resto.length) {
      const u = linea[linea.length - 1]
      resto.sort((a, b) => Math.hypot(a.lat - u.lat, a.lng - u.lng) - Math.hypot(b.lat - u.lat, b.lng - u.lng))
      linea.push(resto.shift() as SitioDePortada)
    }
    return linea
  })
}

const cargar = (url: string, cruzada = false) =>
  new Promise<HTMLImageElement | null>((resolver) => {
    const img = new Image()
    if (cruzada) img.crossOrigin = 'anonymous'
    const fin = (v: HTMLImageElement | null) => resolver(v)
    img.onload = () => fin(img)
    img.onerror = () => fin(null)
    window.setTimeout(() => fin(null), 8000)
    img.src = url
  })

function callesDibujadas(c: CanvasRenderingContext2D): void {
  c.fillStyle = '#F3EEE1'
  c.fillRect(0, 0, ANCHO_PORTADA, ALTO_PORTADA)
  c.fillStyle = '#DCE7CE'
  for (const [x, y, rx, ry] of [[520, 70, 110, 55], [90, 330, 70, 90]]) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fill()
  }
  c.strokeStyle = '#E3D9C2'
  c.lineWidth = 3
  for (const [a, b, x, y] of [[0, 110, 660, 160], [0, 290, 660, 250], [150, 0, 120, 450], [380, 0, 430, 450], [560, 0, 540, 450], [200, 0, 660, 420]]) {
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(x, y)
    c.stroke()
  }
  c.strokeStyle = '#BFD7E2'
  c.lineWidth = 16
  c.beginPath()
  c.moveTo(205, -10)
  c.bezierCurveTo(230, 150, 190, 170, 270, 260)
  c.bezierCurveTo(330, 330, 250, 380, 290, 460)
  c.stroke()
}

function chapa(c: CanvasRenderingContext2D, x: number, y: number, texto: string, fondo: string): void {
  c.fillStyle = fondo
  c.beginPath()
  c.arc(x, y, 14, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#FBF3E2'
  c.font = '700 15px Geist, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(texto, x, y + 1)
}

async function componer(sitios: SitioDePortada[]): Promise<{ url: string; conCalles: boolean } | null> {
  const lienzo = document.createElement('canvas')
  lienzo.width = ANCHO_PORTADA
  lienzo.height = ALTO_PORTADA
  const c = lienzo.getContext('2d')
  if (!c || sitios.length === 0) return null
  const e = encuadreDe(sitios)
  const mapa = TOKEN ? await cargar(`https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/${e.lng.toFixed(5)},${e.lat.toFixed(5)},${e.zoom}/${ANCHO_PORTADA / 2}x${ALTO_PORTADA / 2}@2x?attribution=false&logo=false&access_token=${TOKEN}`, true) : null
  if (mapa) {
    c.drawImage(mapa, 0, 0, ANCHO_PORTADA, ALTO_PORTADA)
    c.fillStyle = 'rgba(248,240,222,.28)'
    c.fillRect(0, 0, ANCHO_PORTADA, ALTO_PORTADA)
    c.fillStyle = 'rgba(42,35,24,.55)'
    c.font = '500 11px Geist, sans-serif'
    c.textAlign = 'right'
    c.textBaseline = 'top'
    c.fillText('© Mapbox © OpenStreetMap', ANCHO_PORTADA - 10, 8)
  } else callesDibujadas(c)
  const lineas = lineasDeLaPortada(sitios)
  c.lineWidth = 6
  c.lineCap = 'round'
  c.lineJoin = 'round'
  lineas.forEach((linea, i) => {
    c.strokeStyle = dayColor(i)
    c.beginPath()
    const pts = linea.map((p) => enLaPortada(p, e))
    c.moveTo(pts[0].x, pts[0].y)
    for (let k = 1; k < pts.length; k++) {
      // Un poco curvada, como un paseo por las calles.
      const a = pts[k - 1]
      const b = pts[k]
      c.quadraticCurveTo((a.x + b.x) / 2 + (b.y - a.y) * 0.12, (a.y + b.y) / 2 - (b.x - a.x) * 0.12, b.x, b.y)
    }
    c.stroke()
  })
  const todos = lineas.flatMap((linea, i) => linea.map((p) => ({ p, color: dayColor(i) })))
  const fotos = await Promise.all(todos.map(({ p }) => (p.foto ? cargar(p.foto) : Promise.resolve(null))))
  todos.forEach(({ p, color }, i) => {
    const { x, y } = enLaPortada(p, e)
    const gris = todos.length > 4 && i === todos.length - 2
    c.save()
    c.shadowColor = 'rgba(0,0,0,.3)'
    c.shadowBlur = 10
    c.shadowOffsetY = 4
    c.fillStyle = '#FFFDF8'
    c.beginPath()
    c.arc(x, y, 33, 0, Math.PI * 2)
    c.fill()
    c.restore()
    c.save()
    c.beginPath()
    c.arc(x, y, 28, 0, Math.PI * 2)
    c.clip()
    c.fillStyle = '#E8D8B8'
    c.fillRect(x - 28, y - 28, 56, 56)
    const f = fotos[i]
    if (f) {
      const lado = Math.min(f.naturalWidth, f.naturalHeight)
      c.drawImage(f, (f.naturalWidth - lado) / 2, (f.naturalHeight - lado) / 2, lado, lado, x - 28, y - 28, 56, 56)
    }
    if (gris) {
      c.globalCompositeOperation = 'saturation'
      c.fillStyle = '#808080'
      c.fillRect(x - 28, y - 28, 56, 56)
      c.globalCompositeOperation = 'source-over'
      c.fillStyle = 'rgba(255,253,248,.35)'
      c.fillRect(x - 28, y - 28, 56, 56)
    }
    c.restore()
    c.lineWidth = 3
    c.strokeStyle = gris ? '#B9B2A4' : color
    c.beginPath()
    c.arc(x, y, 30, 0, Math.PI * 2)
    c.stroke()
    if (gris) chapa(c, x + 25, y - 25, '+2', '#8F887B')
    else if (i % 3 === 1) chapa(c, x + 25, y - 25, '+1', '#1C2230')
  })
  return { url: lienzo.toDataURL('image/jpeg', 0.84), conCalles: Boolean(mapa) }
}

const claveDe = (destino: string) => CLAVE + destino.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
const enMemoria = new Map<string, string>()
const enMarcha = new Map<string, Promise<string | null>>()

/** La portada ya guardada, al momento (o null). */
export function portadaGuardada(destino: string): string | null {
  const clave = claveDe(destino)
  const m = enMemoria.get(clave)
  if (m) return m
  try {
    const g = JSON.parse(window.localStorage.getItem(clave) ?? 'null') as { t: number; url: string } | null
    if (!g?.url) return null
    if (Date.now() - g.t > CADUCA_MS) {
      window.localStorage.removeItem(clave)
      return null
    }
    enMemoria.set(clave, g.url)
    return g.url
  } catch {
    return null
  }
}

async function sitiosDelDestino(destino: string): Promise<SitioDePortada[]> {
  const catalogo = await fetchDestinationPlaces(destino)
  const lugares = catalogo.places
    .filter((p) => p.kind === 'place' && !p.fuera_de_lista && p.coordinates)
    .sort((a, b) => (a.essential_rank ?? 999) - (b.essential_rank ?? 999) || (a.level ?? 9) - (b.level ?? 9) || (b.likes_initial ?? 0) - (a.likes_initial ?? 0))
    .slice(0, 40)
  if (lugares.length === 0) return []
  // Solo fotos NUESTRAS (`propia`), del propio servidor.
  const r = await fetch('/api/pool-photos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destination: destino, names: lugares.map((p) => p.name), soloPropias: true }) })
  const fotos = r.ok ? ((await r.json()) as { photos?: Record<string, { url: string; source: string }> }).photos ?? {} : {}
  return lugares.filter((p) => fotos[p.name]?.source === 'propia').map((p) => ({ nombre: p.name, lat: p.coordinates.lat, lng: p.coordinates.lng, foto: fotos[p.name].url }))
}

/** La portada del destino: la guardada o, si no la hay, se compone y se guarda. */
export function portadaDelMapa(destino: string): Promise<string | null> {
  const ya = portadaGuardada(destino)
  if (ya) return Promise.resolve(ya)
  const clave = claveDe(destino)
  const pendiente = enMarcha.get(clave)
  if (pendiente) return pendiente
  const nueva = (async () => {
    try {
      const hecha = await componer(sitiosDeLaPortada(await sitiosDelDestino(destino)))
      if (!hecha) return null
      enMemoria.set(clave, hecha.url)
      // Sin las calles de verdad (sin conexión) no se guarda: se vuelve a intentar la próxima vez que se abra la app.
      if (hecha.conCalles) window.localStorage.setItem(clave, JSON.stringify({ t: Date.now(), url: hecha.url }))
      return hecha.url
    } catch {
      return enMemoria.get(clave) ?? null
    } finally {
      enMarcha.delete(clave)
    }
  })()
  enMarcha.set(clave, nueva)
  return nueva
}
