/**
 * EL MAPA PLANO, PINTADO UNA SOLA VEZ COMO IMAGEN (V85, §6). El dibujo de Design hace el relieve con un filtro (`feTurbulence` + `feDiffuseLighting`) que el iPhone recalcula en cada gesto: lento.
 * Aquí el mapa se pinta en un `<canvas>` (océano, países en crema, los visitados de su color, el relieve como sombreado) y después solo se MUEVE y se AMPLÍA con `transform` (la imagen no se repinta
 * mientras los dedos se mueven). Cuando el acercamiento pide más detalle, se pinta UNA vez la parte que se ve, con las costas de más detalle, y se pone encima.
 * El relieve es un sombreado de luz sobre un ruido suave (mismo cálculo que `feDiffuseLighting`: luz a 225° y 62° de altura) pegado al mapa: al acercar, no cambia de sitio.
 */

/** Un anillo ya preparado: longitudes seguidas (sin saltos de 360°) y latitudes, con su caja. */
export interface AnilloPlano {
  lng: Float32Array
  lat: Float32Array
  minLng: number
  maxLng: number
  minLat: number
  maxLat: number
}
export type TierraPlana = Record<string, AnilloPlano[]>

/** De `{ it: [[x0,y0,x1,y1,…], …] }` (en 1/`k` de grado) a anillos continuos (sin el salto del antimeridiano: se dibujan también a ±360°). */
export function prepararTierraPlana(crudo: Record<string, number[][]>, k = 10): TierraPlana {
  const salida: TierraPlana = {}
  for (const [iso, anillos] of Object.entries(crudo)) {
    const lista: AnilloPlano[] = []
    for (const a of anillos) {
      const n = Math.floor(a.length / 2)
      if (n < 3) continue
      const lng = new Float32Array(n)
      const lat = new Float32Array(n)
      let previo = a[0] / k
      let minLng = Infinity
      let maxLng = -Infinity
      let minLat = Infinity
      let maxLat = -Infinity
      for (let i = 0; i < n; i++) {
        let x = a[2 * i] / k
        while (x - previo > 180) x -= 360
        while (x - previo < -180) x += 360
        previo = x
        const y = a[2 * i + 1] / k
        lng[i] = x
        lat[i] = y
        if (x < minLng) minLng = x
        if (x > maxLng) maxLng = x
        if (y < minLat) minLat = y
        if (y > maxLat) maxLat = y
      }
      if (maxLat < -58) continue // la Antártida no se enseña
      lista.push({ lng, lat, minLng, maxLng, minLat, maxLat })
    }
    if (lista.length) salida[iso] = lista
  }
  return salida
}

/** La caja de un país en grados: el anillo más grande y los que quedan pegados a él (la península y sus islas, sin Canarias ni Alaska). */
export function cajaDePaisPlano(t: TierraPlana, iso: string): { lng0: number; lng1: number; lat0: number; lat1: number } | null {
  const anillos = t[iso]
  if (!anillos?.length) return null
  const area = (a: AnilloPlano) => (a.maxLng - a.minLng) * (a.maxLat - a.minLat)
  const grande = anillos.reduce((m, a) => (area(a) > area(m) ? a : m))
  const ex = ((grande.maxLng - grande.minLng) * 0.25) || 0.5
  const ey = ((grande.maxLat - grande.minLat) * 0.25) || 0.5
  const c = { lng0: grande.minLng, lng1: grande.maxLng, lat0: grande.minLat, lat1: grande.maxLat }
  for (const a of anillos) {
    if (a === grande) continue
    if (a.maxLng >= grande.minLng - ex && a.minLng <= grande.maxLng + ex && a.maxLat >= grande.minLat - ey && a.minLat <= grande.maxLat + ey) {
      c.lng0 = Math.min(c.lng0, a.minLng)
      c.lng1 = Math.max(c.lng1, a.maxLng)
      c.lat0 = Math.min(c.lat0, a.minLat)
      c.lat1 = Math.max(c.lat1, a.maxLat)
    }
  }
  return c
}

/** ¿Está el punto dentro de algún anillo del país? (la prueba de «cada bandera en su país»). */
export function puntoEnPais(t: TierraPlana, iso: string, lng: number, lat: number): boolean {
  for (const a of t[iso] ?? []) {
    for (const d of [-360, 0, 360]) {
      const x = lng + d
      if (x < a.minLng || x > a.maxLng || lat < a.minLat || lat > a.maxLat) continue
      let dentro = false
      for (let i = 0, j = a.lng.length - 1; i < a.lng.length; j = i++) {
        if (a.lat[i] > lat !== a.lat[j] > lat && x < ((a.lng[j] - a.lng[i]) * (lat - a.lat[i])) / (a.lat[j] - a.lat[i]) + a.lng[i]) dentro = !dentro
      }
      if (dentro) return true
    }
  }
  return false
}

/** Un trozo del mundo pintado: esquina de arriba a la izquierda, píxeles por grado y tamaño en píxeles de la imagen. */
export interface CajaDeImagen {
  lng0: number
  lat0: number
  k: number
  w: number
  h: number
}

/* ------------------------------------------------------------------ El relieve ------------------------------------------------------------------ */

const LADO_RELIEVE = 512
/** El relieve se repite cada tantos grados (el mundo es más ancho que esto: se nota poco, y así la imagen del mundo entero no pesa de más). */
export const GRADOS_DEL_RELIEVE = 60
let relieve: HTMLCanvasElement | null = null

function azar(ix: number, iy: number, semilla: number): number {
  let h = (ix * 374761393 + iy * 668265263 + semilla * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Una baldosa de relieve gris (para multiplicar sobre el color) hecha con ruido suave de varias escalas y luz a 225° / 62°. Se calcula UNA vez. */
function crearRelieve(): HTMLCanvasElement {
  if (relieve) return relieve
  const S = LADO_RELIEVE
  const alto = new Float32Array(S * S)
  for (let o = 0; o < 5; o++) {
    const celdas = 4 << o
    const amp = 0.5 ** o
    const reticula = new Float32Array(celdas * celdas)
    for (let j = 0; j < celdas; j++) for (let i = 0; i < celdas; i++) reticula[j * celdas + i] = azar(i, j, 8 + o)
    for (let y = 0; y < S; y++) {
      const v = (y / S) * celdas
      const iy = Math.floor(v)
      const fy = v - iy
      const sy = fy * fy * (3 - 2 * fy)
      for (let x = 0; x < S; x++) {
        const u = (x / S) * celdas
        const ix = Math.floor(u)
        const fx = u - ix
        const sx = fx * fx * (3 - 2 * fx)
        const i0 = ix % celdas
        const i1 = (ix + 1) % celdas
        const j0 = iy % celdas
        const j1 = (iy + 1) % celdas
        const a = reticula[j0 * celdas + i0]
        const b = reticula[j0 * celdas + i1]
        const c = reticula[j1 * celdas + i0]
        const d = reticula[j1 * celdas + i1]
        alto[y * S + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy)
      }
    }
  }
  const lienzo = document.createElement('canvas')
  lienzo.width = S
  lienzo.height = S
  const ctx = lienzo.getContext('2d')!
  const img = ctx.createImageData(S, S)
  const az = (225 * Math.PI) / 180
  const el = (62 * Math.PI) / 180
  const lx = Math.cos(az) * Math.cos(el)
  const ly = Math.sin(az) * Math.cos(el)
  const lz = Math.sin(el)
  const ESCALA = 10 // cuánto pesa la pendiente (lo que `surfaceScale` hace en el filtro de Design)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = alto[y * S + ((x + 1) % S)] - alto[y * S + ((x + S - 1) % S)]
      const dy = alto[((y + 1) % S) * S + x] - alto[((y + S - 1) % S) * S + x]
      const nx = -ESCALA * dx
      const ny = -ESCALA * dy
      const l = Math.hypot(nx, ny, 1)
      const luz = (nx * lx + ny * ly + lz) / l // 1 con el suelo llano y la luz de frente; baja en la sombra
      const g = Math.max(0, Math.min(1, 0.97 + (luz / lz - 1) * 0.7))
      const v = Math.round(255 * g)
      const p = (y * S + x) * 4
      img.data[p] = v
      img.data[p + 1] = v
      img.data[p + 2] = v
      img.data[p + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  relieve = lienzo
  return lienzo
}

/* ------------------------------------------------------------------ El pintado ------------------------------------------------------------------ */

const TIERRA = '#EEE9DA'
const BORDE = '#C9C1AB'

/** Dibuja en `trazo` los anillos que se ven dentro de la imagen (también copiados a ±360°). Se saltan los diminutos y los puntos casi iguales. */
function trazarAnillos(trazo: Path2D, anillos: AnilloPlano[], c: CajaDeImagen): void {
  const lng1 = c.lng0 + c.w / c.k
  const lat1 = c.lat0 - c.h / c.k
  for (const a of anillos) {
    if (a.maxLat < lat1 || a.minLat > c.lat0) continue
    if ((a.maxLng - a.minLng) * c.k < 0.8 && (a.maxLat - a.minLat) * c.k < 0.8) continue
    for (const d of [-360, 0, 360]) {
      if (a.maxLng + d < c.lng0 || a.minLng + d > lng1) continue
      let ux = 0
      let uy = 0
      for (let i = 0; i < a.lng.length; i++) {
        const x = (a.lng[i] + d - c.lng0) * c.k
        const y = (c.lat0 - a.lat[i]) * c.k
        if (i === 0) trazo.moveTo(x, y)
        else if (Math.abs(x - ux) + Math.abs(y - uy) >= 0.4 || i === a.lng.length - 1) trazo.lineTo(x, y)
        else continue
        ux = x
        uy = y
      }
      trazo.closePath()
    }
  }
}

/**
 * Pinta en `lienzo` el trozo de mundo `caja`: océano, todos los países en crema con su sombra, los de `rellenos` (iso → color) pintados de punta a punta, el relieve y las fronteras.
 * `esc`: píxeles de la imagen por píxel de pantalla (para que las líneas midan lo mismo en pantalla).
 */
export function pintarMapa(lienzo: HTMLCanvasElement, caja: CajaDeImagen, tierra: TierraPlana, rellenos: Record<string, string>, esc: number): void {
  // Solo en desarrollo: cuántas veces se ha pintado un mapa (la prueba comprueba que mover y acercar con los dedos NO repinta).
  if (typeof window !== 'undefined' && import.meta.env?.DEV) (window as unknown as { __mapaPlanoPintados?: number }).__mapaPlanoPintados = ((window as unknown as { __mapaPlanoPintados?: number }).__mapaPlanoPintados ?? 0) + 1
  lienzo.width = Math.max(1, Math.round(caja.w))
  lienzo.height = Math.max(1, Math.round(caja.h))
  const ctx = lienzo.getContext('2d')
  if (!ctx) return
  // El mar: el mismo degradado para cualquier trozo (se calcula con el mundo, así no se ven las uniones entre la imagen grande y la de detalle).
  const gx = (0 - caja.lng0) * caja.k
  const gy = (caja.lat0 - 20) * caja.k
  const mar = ctx.createRadialGradient(gx, gy, 0, gx, gy, 260 * caja.k)
  mar.addColorStop(0, '#D5E5EA')
  mar.addColorStop(1, '#B4CBD6')
  ctx.fillStyle = mar
  ctx.fillRect(0, 0, caja.w, caja.h)

  const todo = new Path2D()
  const porPais: Array<[string, Path2D]> = []
  for (const [iso, anillos] of Object.entries(tierra)) {
    if (rellenos[iso]) {
      const p = new Path2D()
      trazarAnillos(p, anillos, caja)
      porPais.push([iso, p])
    }
    trazarAnillos(todo, anillos, caja)
  }
  // La tierra en crema, con su sombra suave abajo a la derecha.
  ctx.save()
  ctx.shadowColor = 'rgba(127,147,160,.45)'
  ctx.shadowBlur = 3.2 * esc
  ctx.shadowOffsetX = 0.6 * esc
  ctx.shadowOffsetY = 1.4 * esc
  ctx.fillStyle = TIERRA
  ctx.fill(todo)
  ctx.restore()
  // Los países visitados, de punta a punta, cada uno de su color.
  ctx.save()
  ctx.globalAlpha = 0.78
  for (const [iso, p] of porPais) {
    ctx.fillStyle = rellenos[iso]
    ctx.fill(p)
  }
  ctx.restore()
  // El relieve: la baldosa de sombreado, pegada al mapa, multiplicada solo sobre la tierra.
  ctx.save()
  ctx.clip(todo)
  ctx.globalCompositeOperation = 'multiply'
  const patron = ctx.createPattern(crearRelieve(), 'repeat')
  if (patron) {
    const s = (GRADOS_DEL_RELIEVE * caja.k) / LADO_RELIEVE
    // Anclado a longitud 0 y latitud 0 de TODO el mundo: dos imágenes distintas del mismo sitio tienen el mismo relieve.
    patron.setTransform(new DOMMatrix([s, 0, 0, s, (0 - caja.lng0) * caja.k, caja.lat0 * caja.k]))
    ctx.fillStyle = patron
    ctx.fillRect(0, 0, caja.w, caja.h)
  }
  ctx.restore()
  // Las fronteras: finas en crema, blancas en los visitados.
  ctx.lineJoin = 'round'
  ctx.strokeStyle = BORDE
  ctx.lineWidth = 0.4 * esc
  ctx.stroke(todo)
  ctx.strokeStyle = 'rgba(255,255,255,.85)'
  ctx.lineWidth = 0.8 * esc
  for (const [, p] of porPais) ctx.stroke(p)
}
