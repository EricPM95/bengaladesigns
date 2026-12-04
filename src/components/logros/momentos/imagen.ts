import { EscudoDorado, SimboloDorado } from '../dorados/Escudo'
import { firmarFotosDePerfil, fotoParaMostrar, inicialDeNombre } from '../../../lib/miPerfil'
import { useMiPerfil } from '../../../store/useMiPerfil'
import { marca } from '../../../lib/marca'
import { createElement, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Emblema, Sello, type GradoDeSello } from '../dibujos'
import type { EstadoLogros } from './api'
import { llamar, type Momento } from '../../../lib/logros'
import { pedirViajero } from './api'
import { lineaDeSecretos } from './textosResumen'

/**
 * LA IMAGEN PARA COMPARTIR (Tanda 8B, «Compartir un logro» y «Compartir el viaje»). Se dibuja en el navegador con un lienzo (canvas) de 1080 × 1920 (formato
 * de historia), sin librerías: los textos con el propio canvas y los dibujos (emblema, sello) pasando su SVG a imagen. Si un dibujo todavía no es un SVG
 * (los marcadores provisionales), se pinta un círculo con su nombre.
 */
export const ANCHO = 1080
export const ALTO = 1920
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Copia un nodo con todos sus estilos calculados, para pintarlo aislado (sin las hojas de estilo de la página). */
export function clonarConEstilos(origen: Element): Element {
  const copia = origen.cloneNode(false) as Element
  const calculado = getComputedStyle(origen)
  let css = ''
  for (let i = 0; i < calculado.length; i++) css += `${calculado[i]}:${calculado.getPropertyValue(calculado[i])};`
  copia.setAttribute('style', css)
  for (const hijo of Array.from(origen.childNodes)) copia.appendChild(hijo.nodeType === 1 ? clonarConEstilos(hijo as Element) : hijo.cloneNode(true))
  return copia
}

/** Pinta un dibujo de React en una imagen (SVG o HTML: se pasa por un foreignObject con los estilos puestos). Devuelve null si no se puede. */
export async function dibujoAImagen(nodo: ReactNode, tam: number): Promise<HTMLImageElement | null> {
  const caja = document.createElement('div')
  caja.style.cssText = `position:fixed;left:-9999px;top:0;width:${tam}px;height:${tam}px;pointer-events:none`
  document.body.appendChild(caja)
  const raiz = createRoot(caja)
  try {
    flushSync(() => raiz.render(createElement('div', { style: { width: tam, height: tam } }, nodo)))
    const dentro = caja.firstElementChild
    if (!dentro) return null
    const copia = clonarConEstilos(dentro)
    copia.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml')
    const xml = new XMLSerializer().serializeToString(copia)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    return await new Promise((ok) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = () => ok(null)
      img.src = url
    })
  } catch {
    return null
  } finally {
    raiz.unmount()
    caja.remove()
  }
}

function texto(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, fuente: string, color: string, ancho = 900, interlineado = 1.15, centro = true): number {
  ctx.font = fuente
  ctx.fillStyle = color
  ctx.textAlign = centro ? 'center' : 'left'
  const palabras = t.split(' ')
  let linea = ''
  const px = Number(/(\d+)px/.exec(fuente)?.[1] ?? 40)
  let yy = y
  for (const p of palabras) {
    const prueba = linea ? `${linea} ${p}` : p
    if (ctx.measureText(prueba).width > ancho && linea) {
      ctx.fillText(linea, x, yy)
      linea = p
      yy += px * interlineado
    } else linea = prueba
  }
  ctx.fillText(linea, x, yy)
  return yy + px * interlineado
}

function fondo(ctx: CanvasRenderingContext2D) {
  const g = ctx.createRadialGradient(ANCHO / 2, 0, 100, ANCHO / 2, 500, 1700)
  g.addColorStop(0, '#2E3550')
  g.addColorStop(0.7, '#141826')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, ANCHO, ALTO)
  ctx.save()
  ctx.translate(ANCHO / 2, 640)
  ctx.fillStyle = 'rgba(243,213,154,.10)'
  for (let i = 0; i < 18; i++) {
    ctx.rotate((Math.PI * 2) / 18)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-90, -900)
    ctx.lineTo(90, -900)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function pintarDibujo(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, cx: number, cy: number, tam: number, etiqueta: string) {
  if (img) {
    ctx.drawImage(img, cx - tam / 2, cy - tam / 2, tam, tam)
    return
  }
  ctx.beginPath()
  ctx.arc(cx, cy, tam / 2, 0, Math.PI * 2)
  ctx.fillStyle = '#E8DFCB'
  ctx.fill()
  texto(ctx, etiqueta, cx, cy + 12, "600 36px 'Geist Mono',monospace", '#1C2230', tam * 0.8)
}

const QUE_ES: Record<string, string> = { emblema: 'Emblema oculto', coleccion: 'Colección completada', sello: 'Medalla', pais: 'País nuevo', destino_nuevo: 'Destino nuevo', continente: 'Nuevo continente', maravilla: 'Maravilla del mundo', patrimonio: 'Patrimonio de la Humanidad', viajero: 'Logro de viajero', dorado: 'Dorado', coleccion_dorados: 'Colección oculta' }

/** C1 · Compartir un logro. */
export async function imagenDeLogro(m: Momento, fecha = new Date(), pie: DatosDelPie | null = null): Promise<Blob | null> {
  await document.fonts?.ready
  const c = document.createElement('canvas')
  c.width = ANCHO
  c.height = ALTO
  const ctx = c.getContext('2d')
  if (!ctx) return null
  fondo(ctx)
  const id = String(m.id ?? '')
  let dibujo: HTMLImageElement | null = null
  let etiqueta = String(m.nombre)
  if (m.tipo === 'emblema') {
    dibujo = await dibujoAImagen(createElement(Emblema, { id, tam: 560 }), 560)
    etiqueta = id
  } else if (m.tipo === 'dorado') {
    dibujo = await dibujoAImagen(createElement(EscudoDorado, { dibujo: String(m.dibujo), tam: 500 }), 560)
  } else if (m.tipo === 'coleccion_dorados') {
    dibujo = await dibujoAImagen(createElement(SimboloDorado, { simbolo: String(m.simbolo), tam: 560 }), 560)
  } else if (m.tipo === 'sello') {
    dibujo = await dibujoAImagen(createElement(Sello, { id: String(m.sello), grado: String(m.grado) as GradoDeSello, tam: 560 }), 560)
    etiqueta = String(m.sello)
  }
  pintarDibujo(ctx, dibujo, ANCHO / 2, 640, 560, etiqueta)
  texto(ctx, (QUE_ES[m.tipo] ?? 'Logro').toUpperCase(), ANCHO / 2, 1100, "600 34px 'Geist Mono',monospace", '#F3D59A')
  const y = texto(ctx, String(m.nombre), ANCHO / 2, 1200, "400 104px 'Instrument Serif',serif", '#FFFDF8', 900, 1.05)
  if (m.linea) texto(ctx, String(m.linea), ANCHO / 2, y + 30, "italic 400 48px 'Instrument Serif',serif", 'rgba(255,253,248,.8)', 840, 1.25)
  texto(ctx, `${fecha.getDate()} de ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`, ANCHO / 2, 1590, "500 34px 'Geist Mono',monospace", 'rgba(255,253,248,.75)')
  await pintarPie(ctx, pie)
  return new Promise((ok) => c.toBlob((b) => ok(b), 'image/png'))
}

/** Pura: «5 días en Roma · octubre de 2026». */
export function lineaDelViaje(ciudad: string, inicio: string, fin: string): string {
  const a = new Date(`${inicio}T12:00:00`)
  const b = new Date(`${fin}T12:00:00`)
  const dias = Math.round((b.getTime() - a.getTime()) / 86400000) + 1
  return `${dias} ${dias === 1 ? 'día' : 'días'} en ${ciudad} · ${MESES[a.getMonth()]} de ${a.getFullYear()}`
}

/** C2 · Compartir el viaje. */
export async function imagenDeViaje(e: EstadoLogros, pie: DatosDelPie | null = null): Promise<Blob | null> {
  await document.fonts?.ready
  const c = document.createElement('canvas')
  c.width = ANCHO
  c.height = ALTO
  const ctx = c.getContext('2d')
  if (!ctx) return null
  fondo(ctx)
  texto(ctx, 'MI VIAJE', ANCHO / 2, 250, "600 34px 'Geist Mono',monospace", '#F3D59A')
  texto(ctx, e.ciudad, ANCHO / 2, 380, "400 150px 'Instrument Serif',serif", '#FFFDF8')
  const sello = e.sellos[0]
  if (sello?.grado) {
    const img = await dibujoAImagen(createElement(Sello, { id: sello.id, grado: sello.grado as GradoDeSello, tam: 520 }), 520)
    pintarDibujo(ctx, img, ANCHO / 2, 800, 520, sello.id)
  }
  const lista = e.secretos.encontrados_lista.slice(0, 5)
  const tam = 170
  const ini = ANCHO / 2 - ((lista.length - 1) * (tam + 24)) / 2
  for (let i = 0; i < lista.length; i++) {
    const img = await dibujoAImagen(createElement(Emblema, { id: lista[i].id, tam }), tam)
    pintarDibujo(ctx, img, ini + i * (tam + 24), 1260, tam, lista[i].id)
  }
  const secretos = lineaDeSecretos(e.ciudad, e.secretos.total, e.secretos.encontrados)
  if (e.secretos.encontrados > 0 && secretos) texto(ctx, secretos, ANCHO / 2, 1440, "500 38px 'Geist',sans-serif", 'rgba(255,253,248,.8)')
  texto(ctx, lineaDelViaje(e.ciudad, e.viaje.inicio, e.viaje.fin), ANCHO / 2, 1570, "500 40px 'Geist Mono',monospace", 'rgba(255,253,248,.85)')
  await pintarPie(ctx, pie)
  return new Promise((ok) => c.toBlob((b) => ok(b), 'image/png'))
}

/** (V90, Design «Compartir Imagenes» S2) Un trozo de una cadena de caracteres con espacio entre letras, para los textos pequeños en mayúsculas (el lienzo lo soporta con `letterSpacing`; si no, sale sin espacio). */
function conEspacio(ctx: CanvasRenderingContext2D, px: number): void {
  try {
    ;(ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`
  } catch {
    /* sin letterSpacing */
  }
}
function sinEspacio(ctx: CanvasRenderingContext2D): void {
  conEspacio(ctx, 0)
}
const FECHA_MAYUS = (iso: string): string => {
  const f = new Date(`${iso}T12:00:00`)
  const dias = ['DOMINGO', 'LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES', 'SÁBADO']
  return `${dias[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]!.toUpperCase()} ${f.getFullYear()}`
}
/** El fondo de las imágenes de historia de «Compartir Imagenes» (S1 y S2): el azul noche de Design con su borde dorado. */
function fondoDeHistoria(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createRadialGradient(ANCHO * 0.8, 0, 0, ANCHO * 0.8, 0, ALTO * 0.95)
  g.addColorStop(0, '#3A3F66')
  g.addColorStop(0.45, '#232846')
  g.addColorStop(1, '#161A2C')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, ANCHO, ALTO)
  ctx.strokeStyle = 'rgba(243,213,154,.4)'
  ctx.lineWidth = 4.5
  ctx.strokeRect(2, 2, ANCHO - 4, ALTO - 4)
}
const MARCA_JUTRIP = (ctx: CanvasRenderingContext2D, y: number): void => {
  ctx.font = "600 30px 'Geist Mono',monospace"
  ctx.fillStyle = '#B58A2E'
  ctx.textAlign = 'center'
  conEspacio(ctx, 9)
  ctx.fillText('JUTRIP', ANCHO / 2 + 4, y)
  sinEspacio(ctx)
}
/** Una foto recortada («cover») dentro de un cuadro con borde blanco, sombra y un poco girada, como las de Design. */
function pintarFotoDeDia(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null, x: number, y: number, w: number, h: number, giro: number): void {
  ctx.save()
  ctx.translate(x + w / 2, y + h / 2)
  ctx.rotate((giro * Math.PI) / 180)
  ctx.shadowColor = 'rgba(0,0,0,.6)'
  ctx.shadowBlur = 30
  ctx.shadowOffsetY = 18
  const r = 42
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, r)
  ctx.fillStyle = '#E8DFCB'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.clip()
  if (img) {
    const k = Math.max(w / img.width, h / img.height)
    ctx.drawImage(img, -(img.width * k) / 2, -(img.height * k) / 2, img.width * k, img.height * k)
  }
  ctx.restore()
  ctx.beginPath()
  ctx.roundRect(-w / 2, -h / 2, w, h, r)
  ctx.strokeStyle = 'rgba(255,253,248,.85)'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.restore()
}

/**
 * (V90, Design «Compartir Imagenes» S2 · «Mi día», 1080 × 1920) `[Compartir mi día]` del Resumen del día: «MI DÍA EN ROMA», la fecha, la medalla del destino que tiene, hasta 3 fotos de ese día (si no hay, sin fotos) y lo ganado
 * (cada cosa con su número grande dorado). Sustituye a la imagen de V84 (C3). Las fotos se piden con `crossOrigin` (si una no se puede leer, se salta: la imagen sale igual).
 */
export async function imagenDeDia(d: { ciudad: string; iso: string | null; manana: boolean; medalla: { id: string; grado: string } | null; lineas: string[]; fotos?: string[]; nombre?: string | null }, pie: DatosDelPie | null = null): Promise<Blob | null> {
  void pie
  await document.fonts?.ready
  const c = document.createElement('canvas')
  c.width = ANCHO
  c.height = ALTO
  const ctx = c.getContext('2d')
  if (!ctx) return null
  fondoDeHistoria(ctx)
  const ciudad = (d.ciudad || 'Mi viaje').toUpperCase()
  ctx.textAlign = 'center'
  conEspacio(ctx, 3)
  texto(ctx, d.manana ? `MI DÍA DE AYER EN ${ciudad}` : `MI DÍA EN ${ciudad}`, ANCHO / 2, 170, "400 114px 'Instrument Serif',serif", '#FFFDF8', 940, 1.0)
  sinEspacio(ctx)
  if (d.iso) {
    conEspacio(ctx, 6)
    texto(ctx, FECHA_MAYUS(d.iso), ANCHO / 2, 262, "600 30px 'Geist Mono',monospace", '#F3D59A', 960)
    sinEspacio(ctx)
  }
  let y = 330
  if (d.medalla) {
    const img = await dibujoAImagen(createElement(Sello, { id: d.medalla.id, grado: d.medalla.grado as GradoDeSello, tam: 340 }), 340)
    pintarDibujo(ctx, img, ANCHO / 2, y + 170, 340, d.medalla.id)
    y += 360
  }
  const fotos = (d.fotos ?? []).slice(0, 3)
  if (fotos.length > 0) {
    const imgs = await Promise.all(fotos.map((u) => cargarImagen(u, true)))
    const buenas = imgs.filter((i): i is HTMLImageElement => Boolean(i))
    const ancho = (ANCHO - 132 - 24 * (buenas.length - 1)) / Math.max(1, buenas.length)
    const giros = [-2.5, 1.5, 3]
    buenas.forEach((img, i) => pintarFotoDeDia(ctx, img, 66 + i * (ancho + 24), y + 20, ancho, 450, giros[i] ?? 0))
    if (buenas.length > 0) y += 450 + 70
  }
  // Lo ganado: una fila por cosa, con su número grande dorado.
  y += 8
  for (const linea of d.lineas.slice(0, 5)) {
    const m = /^(\d+)\s+(.*)$/.exec(linea.trim())
    const n = m ? m[1]! : '★'
    const t2 = m ? m[2]! : linea
    ctx.beginPath()
    ctx.roundRect(66, y, ANCHO - 132, 108, 42)
    ctx.fillStyle = 'rgba(255,253,248,.07)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(243,213,154,.22)'
    ctx.lineWidth = 3
    ctx.stroke()
    const g = ctx.createLinearGradient(0, y, 0, y + 108)
    g.addColorStop(0, '#FFF6D8')
    g.addColorStop(0.7, '#E8C27A')
    g.addColorStop(1, '#C99A44')
    ctx.textAlign = 'left'
    ctx.font = "400 90px 'Instrument Serif',serif"
    ctx.fillStyle = g
    ctx.fillText(n, 110, y + 78)
    ctx.font = "600 42px 'Geist',sans-serif"
    ctx.fillStyle = '#FFFDF8'
    ctx.fillText(t2.charAt(0).toUpperCase() + t2.slice(1), 110 + 96, y + 70)
    y += 108 + 18
  }
  MARCA_JUTRIP(ctx, ALTO - 78)
  return new Promise((ok) => c.toBlob((bl) => ok(bl), 'image/png'))
}

/**
 * (V90, Design «Compartir Imagenes» S1 · «La vuelta al mundo», 1080 × 1920) `[Compartir]` de la vuelta al mundo: el nombre del viajero, la bola con sus arcos, la medalla de su meta, los km, «He dado el 65 % de la vuelta
 * al mundo» y sus 3 recorridos más largos. Todo con los datos reales: la bola es la misma de la pantalla (las costas de la app, `proyeccion.ts`), pintada en el lienzo.
 */
export interface DatosDeLaImagenDeVuelta {
  nombre: string
  km: number
  frase: string
  metaNombre: string | null
  etapa: number
  metal: '' | 'lila'
  recorridos: { nombre: string; km: number; origen: { lat: number; lng: number; nombre: string }; destinos: { lat: number; lng: number; ciudad: string }[] }[]
  tierra: Record<string, { x: number; y: number }[][] | unknown> | null
}
export async function imagenDeLaVuelta(d: DatosDeLaImagenDeVuelta): Promise<Blob | null> {
  await document.fonts?.ready
  const c = document.createElement('canvas')
  c.width = ANCHO
  c.height = ALTO
  const ctx = c.getContext('2d')
  if (!ctx) return null
  fondoDeHistoria(ctx)
  // El nombre del viajero.
  conEspacio(ctx, 6)
  texto(ctx, `${(d.nombre || 'MI VIAJE').toUpperCase()} · LA VUELTA AL MUNDO`, ANCHO / 2, 120, "600 30px 'Geist Mono',monospace", '#F3D59A', 980)
  sinEspacio(ctx)
  // La bola: 810 px de ancho, con sus arcos de colores dorados.
  const [{ tramosYMarcas }, { giroDe, trazadoDeArco, puntoEnBola }, { trazadoDe }] = await Promise.all([import('../pantallas/vuelta/tramos'), import('../pantallas/vuelta/geometria'), import('../pantallas/mundo/proyeccion')])
  const R = 395
  const cx = ANCHO / 2
  const cy = 160 + 405
  const { tramos, marcas, centro } = tramosYMarcas(d.recorridos as never)
  const lat0 = Math.max(8, Math.min(46, centro.lat))
  const g = giroDe(centro.lng, lat0)
  const bola = ctx.createRadialGradient(cx - 80, cy - 100, 20, cx, cy, R + 12)
  bola.addColorStop(0, '#4C6B9A')
  bola.addColorStop(1, '#15213C')
  ctx.beginPath()
  ctx.arc(cx, cy, R + 12, 0, Math.PI * 2)
  ctx.fillStyle = bola
  ctx.fill()
  ctx.strokeStyle = 'rgba(243,213,154,.5)'
  ctx.lineWidth = 3.5
  ctx.stroke()
  if (d.tierra) {
    const vista = { rot: [-centro.lng, -lat0] as [number, number], R, cx, cy }
    let trazo = ''
    for (const anillos of Object.values(d.tierra)) trazo += trazadoDe(anillos as never, vista)
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R + 12, 0, Math.PI * 2)
    ctx.clip()
    const p = new Path2D(trazo)
    ctx.fillStyle = 'rgba(234,223,196,.92)'
    ctx.fill(p)
    ctx.strokeStyle = '#8E7E5C'
    ctx.lineWidth = 1.2
    ctx.stroke(p)
    ctx.restore()
  }
  ctx.save()
  ctx.lineCap = 'round'
  for (const tr of tramos) {
    const arco = new Path2D(trazadoDeArco(tr.arco, g, cx, cy, R))
    ctx.shadowColor = 'rgba(243,213,154,.9)'
    ctx.shadowBlur = 12
    ctx.strokeStyle = '#F3D59A'
    ctx.lineWidth = 5.4
    ctx.stroke(arco)
  }
  ctx.restore()
  for (const m of marcas) {
    const p = puntoEnBola(m.punto, g, cx, cy, R)
    if (!p.visible) continue
    ctx.beginPath()
    ctx.arc(p.x, p.y, m.tipo === 'origen' ? 14 : 12, 0, Math.PI * 2)
    ctx.fillStyle = m.tipo === 'origen' ? '#F3D59A' : '#1C2230'
    ctx.fill()
    ctx.strokeStyle = m.tipo === 'origen' ? '#1C2230' : '#F3D59A'
    ctx.lineWidth = 4.5
    ctx.stroke()
  }
  // La medalla de la meta y los km.
  const { default: MedallaDestino } = await import('../dibujos/piezas/MedallaDestino')
  const medalla = await dibujoAImagen(createElement(MedallaDestino as never, { stage: d.etapa, metal: d.metal, icon: 'globo', size: 252 }), 252)
  const yFila = cy + R + 110
  pintarDibujo(ctx, medalla, 150 + 126, yFila + 100, 252, 'meta')
  const km = Math.round(d.km).toLocaleString('es-ES')
  const gr = ctx.createLinearGradient(0, yFila, 0, yFila + 150)
  gr.addColorStop(0, '#FFF6D8')
  gr.addColorStop(0.7, '#E8C27A')
  gr.addColorStop(1, '#C99A44')
  ctx.textAlign = 'left'
  ctx.font = "400 174px 'Instrument Serif',serif"
  ctx.fillStyle = gr
  ctx.fillText(km, 420, yFila + 120)
  const anchoKm = ctx.measureText(km).width
  ctx.font = "italic 400 66px 'Instrument Serif',serif"
  ctx.fillStyle = '#FFFDF8'
  ctx.fillText('km', 420 + anchoKm + 18, yFila + 120)
  if (d.metaNombre) {
    conEspacio(ctx, 4)
    ctx.font = "600 30px 'Geist Mono',monospace"
    ctx.fillStyle = '#F3D59A'
    ctx.fillText(d.metaNombre.toUpperCase(), 424, yFila + 180)
    sinEspacio(ctx)
  }
  const yFrase = yFila + 270
  texto(ctx, d.frase, ANCHO / 2, yFrase, "italic 400 66px 'Instrument Serif',serif", '#FFFDF8', 900, 1.15)
  // Sus 3 recorridos más largos.
  let y = yFrase + 110
  for (const r of [...d.recorridos].sort((a, b) => b.km - a.km).slice(0, 3)) {
    ctx.beginPath()
    ctx.roundRect(72, y, ANCHO - 144, 84, 36)
    ctx.fillStyle = 'rgba(255,253,248,.07)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(243,213,154,.22)'
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.textAlign = 'left'
    ctx.font = "600 39px 'Geist',sans-serif"
    ctx.fillStyle = '#FFFDF8'
    ctx.fillText(r.nombre, 108, y + 54, 640)
    ctx.textAlign = 'right'
    ctx.font = "600 36px 'Geist Mono',monospace"
    ctx.fillStyle = '#F3D59A'
    ctx.fillText(`${Math.round(r.km).toLocaleString('es-ES')} km`, ANCHO - 108, y + 54)
    y += 84 + 18
  }
  MARCA_JUTRIP(ctx, ALTO - 78)
  return new Promise((ok) => c.toBlob((bl) => ok(bl), 'image/png'))
}

/* ------------------------------------------------------------------ */
/* El pie de la imagen (C1 y C2 de Design): el marco de rango del viajero, su título y el hueco del logo                */
/* ------------------------------------------------------------------ */

/** El logo de la app (Tanda 10: la estrella de JUTRIP en su tono oscuro, que es el que se lee sobre el fondo oscuro de la imagen; sale de data/marca.json). Con `null` queda el hueco vacío y preparado. */
export const LOGO_DE_LA_APP: string | null = marca.logo_oscuro

export interface DatosDelPie {
  rango_ix: number
  estrellas: number
  titulo: string | null
  /** (cuentas parte 3) La inicial de mi nombre y la dirección de mi foto (la mía o la de Google): van dentro del marco. Sin foto, la inicial. */
  inicial?: string
  fotoUrl?: string | null
}

/** Lo del pie que sale del servidor: el rango y las estrellas (de la EXP) y el título elegido (entre sus logros de viajero). Sin cuenta o sin respuesta, null y la imagen sale sin pie. */
export async function datosDelPie(): Promise<DatosDelPie | null> {
  const exp = await llamar<{ ok?: boolean; rango_ix: number; estrellas: number }>('/api/logros/exp')
  if (!exp || typeof exp.rango_ix !== 'number') return null
  let titulo: string | null = null
  const [vitrina, viajero] = await Promise.all([llamar<{ titulo?: string | null }>('/api/logros/vitrina'), pedirViajero()])
  const clave = vitrina?.titulo
  if (clave && viajero) {
    const [, logro, escalon] = clave.split('|')
    const def = viajero.logros.find((l) => `viajero:${l.id}` === logro)
    titulo = def ? (def.escalones.find((e) => String(e.n) === escalon)?.nombre ?? def.nombre) : null
  }
  const yo = useMiPerfil.getState()
  // (El almacén de fotos es privado: la propia foto se pide con un enlace que caduca.)
  const enlaces = yo.fotoPath ? await firmarFotosDePerfil([yo.fotoPath]) : {}
  return { rango_ix: exp.rango_ix, estrellas: exp.estrellas, titulo, inicial: inicialDeNombre(yo.nombre), fotoUrl: fotoParaMostrar(yo.fotoPath ? (enlaces[yo.fotoPath] ?? null) : null, yo.fotoGoogle) }
}

const cargarImagen = (src: string, deFuera = false) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const i = new Image()
    if (deFuera) i.crossOrigin = 'anonymous' // (la foto de perfil está en otro sitio: sin esto el lienzo no se podría guardar)
    i.onload = () => ok(i)
    i.onerror = () => ok(null)
    i.src = src
  })

/** Pinta el pie: una raya, el marco con la inicial dentro, el título y, a la derecha, el hueco del logo (vacío mientras no haya logo). No lleva ningún nombre puesto a mano. */
export async function pintarPie(ctx: CanvasRenderingContext2D, pie: DatosDelPie | null, inicial = pie?.inicial ?? 'V', y = 1676): Promise<void> {
  ctx.fillStyle = 'rgba(255,253,248,.14)'
  ctx.fillRect(56, y, ANCHO - 112, 2)
  const base = y + 28
  if (pie) {
    const marco = await cargarImagen(`/marcos/marco-${Math.max(0, Math.min(9, pie.rango_ix)) + 1}.webp`)
    const w = 120
    const x = 56
    // La inicial en la ventana del marco (el círculo de 55 sobre 240 del diseño), y el marco encima.
    ctx.save()
    ctx.beginPath()
    ctx.arc(x + w / 2, base + w * 0.5, w * 0.23, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#1C2230'
    ctx.fillRect(x, base, w, w)
    ctx.restore()
    // Con foto, la foto llena la ventana del marco (recortada en círculo); sin foto, la inicial.
    const foto = pie.fotoUrl ? await cargarImagen(pie.fotoUrl, true) : null
    if (foto) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(x + w / 2, base + w * 0.5, w * 0.23, 0, Math.PI * 2)
      ctx.clip()
      const lado = Math.min(foto.width, foto.height)
      ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, x + w * 0.27, base + w * 0.27, w * 0.46, w * 0.46)
      ctx.restore()
    } else texto(ctx, inicial, x + w / 2, base + w * 0.5 + 14, "400 38px 'Instrument Serif',serif", '#FFFDF8', 100)
    if (marco) ctx.drawImage(marco, x, base, w, w)
    for (let i = 0; i < 5; i++) {
      const on = i < pie.estrellas
      ctx.fillStyle = on ? '#FFF1B8' : '#1C2230'
      ctx.strokeStyle = on ? '#B5821C' : 'rgba(255,255,255,.5)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(x + w / 2 + (i - 2) * 20, base + w * 1.0 + 6, on ? 7 : 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    if (pie.titulo) {
      ctx.textAlign = 'left'
      ctx.font = "italic 400 46px 'Instrument Serif',serif"
      ctx.fillStyle = '#F3D59A'
      ctx.fillText(pie.titulo, x + w + 28, base + w * 0.56)
    }
  }
  // El hueco del logo: una caja de rayas, vacía. Con `LOGO_DE_LA_APP` puesto, el logo dentro.
  const lw = 180
  const lh = 78
  const lx = ANCHO - 56 - lw
  const ly = base + 20
  if (LOGO_DE_LA_APP) {
    const logo = await cargarImagen(LOGO_DE_LA_APP)
    if (logo) {
      // Sin deformar: el logo cabe en la caja y va pegado a la derecha, centrado en vertical.
      const k = Math.min(lw / logo.width, lh / logo.height)
      ctx.drawImage(logo, lx + lw - logo.width * k, ly + (lh - logo.height * k) / 2, logo.width * k, logo.height * k)
    }
  } else {
    ctx.save()
    ctx.setLineDash([10, 8])
    ctx.strokeStyle = 'rgba(255,253,248,.4)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.roundRect(lx, ly, lw, lh, 20)
    ctx.stroke()
    ctx.restore()
  }
}
