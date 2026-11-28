/**
 * (V83) LA GEOMETRÍA DE «LA VUELTA AL MUNDO»: funciones puras (sin React) para dibujar la bola con sus arcos. Usa la misma proyección que el resto de globos de la app (`../mundo/proyeccion.ts`: la ortográfica,
 * con el centro del globo en (lon0, lat0)) y le añade los ARCOS: el círculo máximo entre dos puntos, levantado un poco sobre la bola, y la luz que viaja por él.
 */
const RAD = Math.PI / 180

export interface Punto {
  lat: number
  lng: number
}
export interface Giro {
  lon0: number
  lat0: number
  cl0: number
  sl0: number
  ca: number
  sa: number
}
export interface P3 {
  /** A la derecha de la bola (−1 a 1; más de 1 si el punto está levantado). */
  x: number
  /** Hacia arriba. */
  y: number
  /** Hacia quien mira (positivo = en la cara que se ve). */
  z: number
}

/** El giro de la bola con el punto (lon0, lat0) en el centro, en grados. */
export function giroDe(lon0: number, lat0: number): Giro {
  return { lon0, lat0, cl0: Math.cos(lon0 * RAD), sl0: Math.sin(lon0 * RAD), ca: Math.cos(lat0 * RAD), sa: Math.sin(lat0 * RAD) }
}

/** Un punto de la Tierra (lat, lng en grados) a la altura `r` (1 = sobre la superficie) visto con ese giro. */
export function proyectar(lat: number, lng: number, g: Giro, r = 1): P3 {
  const la = lat * RAD
  const lo = lng * RAD
  const cosdl = Math.cos(lo) * g.cl0 + Math.sin(lo) * g.sl0
  const sindl = Math.sin(lo) * g.cl0 - Math.cos(lo) * g.sl0
  return {
    x: r * Math.cos(la) * sindl,
    y: r * (g.ca * Math.sin(la) - g.sa * Math.cos(la) * cosdl),
    z: r * (g.sa * Math.sin(la) + g.ca * Math.cos(la) * cosdl),
  }
}

/**
 * ¿Se ve este punto? En la cara que da hacia nosotros, sí; en la de atrás, solo si el punto está levantado y cae FUERA del disco de la bola
 * (un arco que asoma por el borde se ve; lo que queda detrás de la bola, no).
 */
export const seVe = (p: P3, margen = 0.02): boolean => p.z > margen || (p.z > -0.35 && p.x * p.x + p.y * p.y > 1.012)

const aVector = (p: Punto): [number, number, number] => [Math.cos(p.lat * RAD) * Math.cos(p.lng * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lng * RAD), Math.sin(p.lat * RAD)]

export interface Arco {
  /** El ángulo que abarca (en radianes: π = media vuelta). */
  theta: number
  /** Lo que se levanta sobre la bola en su punto más alto (en radios: 0,05 = el 5 % del radio). */
  altura: number
  /** El punto de la Tierra a una fracción `t` (0 a 1) del arco y cuánto está levantado en él. */
  en: (t: number) => { lat: number; lng: number; r: number }
}

/** El arco de círculo máximo de `a` a `b`, levantado sobre la bola (más cuanto más largo). */
export function arcoEntre(a: Punto, b: Punto): Arco {
  const va = aVector(a)
  // Dos puntos opuestos no tienen un único círculo máximo: se empuja uno un poco para que haya uno.
  const vb = aVector(Math.abs(a.lat + b.lat) < 1e-6 && Math.abs(Math.abs(a.lng - b.lng) - 180) < 1e-6 ? { lat: b.lat + 0.01, lng: b.lng } : b)
  const dot = Math.max(-1, Math.min(1, va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2]))
  const theta = Math.acos(dot)
  const seno = Math.sin(theta)
  const altura = 0.035 + 0.2 * (theta / Math.PI)
  return {
    theta,
    altura,
    en: (t) => {
      if (seno < 1e-6) return { lat: a.lat, lng: a.lng, r: 1 }
      const k1 = Math.sin((1 - t) * theta) / seno
      const k2 = Math.sin(t * theta) / seno
      const x = k1 * va[0] + k2 * vb[0]
      const y = k1 * va[1] + k2 * vb[1]
      const z = k1 * va[2] + k2 * vb[2]
      return { lat: Math.asin(Math.max(-1, Math.min(1, z))) / RAD, lng: Math.atan2(y, x) / RAD, r: 1 + altura * Math.sin(Math.PI * t) }
    },
  }
}

const f1 = (n: number) => (Math.round(n * 10) / 10).toString()

/**
 * El trazado SVG de un arco visto con ese giro (solo los trozos que se ven). `cx`, `cy` y `R` son el centro y el radio de la bola en el dibujo; `n` es cuántos puntos se calculan.
 */
export function trazadoDeArco(arco: Arco, g: Giro, cx: number, cy: number, R: number, n = 36): string {
  let d = ''
  let abierto = false
  for (let i = 0; i <= n; i++) {
    const q = arco.en(i / n)
    const p = proyectar(q.lat, q.lng, g, q.r)
    if (seVe(p)) {
      d += `${abierto ? 'L' : 'M'}${f1(cx + R * p.x)} ${f1(cy - R * p.y)}`
      abierto = true
    } else abierto = false
  }
  return d
}

/** La posición en el dibujo de la luz a una fracción `t` del arco (y si se ve). */
export function puntoDeArco(arco: Arco, t: number, g: Giro, cx: number, cy: number, R: number): { x: number; y: number; visible: boolean } {
  const q = arco.en(Math.max(0, Math.min(1, t)))
  const p = proyectar(q.lat, q.lng, g, q.r)
  return { x: cx + R * p.x, y: cy - R * p.y, visible: seVe(p) }
}

/** Un punto de la Tierra pegado a la superficie, en el dibujo (y si se ve; en el borde se esconde un poco antes para que no «salte»). */
export function puntoEnBola(pt: Punto, g: Giro, cx: number, cy: number, R: number): { x: number; y: number; visible: boolean; z: number } {
  const p = proyectar(pt.lat, pt.lng, g, 1)
  return { x: cx + R * p.x, y: cy - R * p.y, visible: p.z > 0.04, z: p.z }
}

/** Suaviza el avance de la luz (sale despacio, corre y llega despacio). */
export const suave = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** El trozo más largo de un arco que se ve de corrido (para la bola pequeña, cuya luz sigue un solo trazado): el trazado SVG de ese trozo, o '' si no se ve nada. */
export function trazadoVisibleLargo(arco: Arco, g: Giro, cx: number, cy: number, R: number, n = 36): string {
  let mejor: string[] = []
  let actual: string[] = []
  for (let i = 0; i <= n; i++) {
    const q = arco.en(i / n)
    const p = proyectar(q.lat, q.lng, g, q.r)
    if (seVe(p)) actual.push(`${actual.length === 0 ? 'M' : 'L'}${f1(cx + R * p.x)} ${f1(cy - R * p.y)}`)
    else {
      if (actual.length > mejor.length) mejor = actual
      actual = []
    }
  }
  if (actual.length > mejor.length) mejor = actual
  return mejor.length > 1 ? mejor.join('') : ''
}
