/**
 * (V136a) Solo en desarrollo, sin `PERMITIR_MAPBOX_REAL=1`: ocupa el sitio de `mapbox-gl` (alias en `vite.config.ts`). Cada mapa es un recuadro gris «Mapa (desarrollo)»:
 * NO pide nada a Mapbox (0 cargas de mapa). Los marcadores se ponen encima en su sitio aproximado para que se puedan ver y tocar. En el paquete de producción no entra.
 */
type Punto = [number, number] | { lng: number; lat: number }
type Oyente = (e: unknown) => void

const aPar = (p: Punto): [number, number] => (Array.isArray(p) ? [p[0], p[1]] : [p.lng, p.lat])
const conNombre = ([lng, lat]: [number, number]) => ({ lng, lat, toArray: () => [lng, lat] as [number, number] })

class LngLatBounds {
  private o = 180
  private s = 90
  private e = -180
  private n = -90
  constructor(a?: Punto | [Punto, Punto], b?: Punto) {
    if (a && b) this.extend(a as Punto).extend(b)
    else if (Array.isArray(a) && typeof a[0] !== 'number') (a as Punto[]).forEach((p) => this.extend(p))
    else if (a) this.extend(a as Punto)
  }
  extend(p: Punto | LngLatBounds): this {
    if (p instanceof LngLatBounds) return p.isEmpty() ? this : this.extend(p.getSouthWest()).extend(p.getNorthEast())
    const [lng, lat] = aPar(p)
    this.o = Math.min(this.o, lng)
    this.e = Math.max(this.e, lng)
    this.s = Math.min(this.s, lat)
    this.n = Math.max(this.n, lat)
    return this
  }
  isEmpty = () => this.o > this.e
  getCenter = () => conNombre([(this.o + this.e) / 2, (this.s + this.n) / 2])
  getSouthWest = () => conNombre([this.o, this.s])
  getNorthEast = () => conNombre([this.e, this.n])
  getWest = () => this.o
  getEast = () => this.e
  getSouth = () => this.s
  getNorth = () => this.n
  contains = (p: Punto) => { const [x, y] = aPar(p); return x >= this.o && x <= this.e && y >= this.s && y <= this.n }
  toArray = () => [[this.o, this.s], [this.e, this.n]]
}

class Mapa {
  private contenedor: HTMLElement
  private caja = document.createElement('div')
  private centro: [number, number] = [0, 0]
  private zoom = 12
  private oyentes = new Map<string, Set<Oyente>>()
  private fuentes = new Map<string, Record<string, unknown>>()
  private capas = new Map<string, unknown>()
  private marcadores = new Set<Marker>()
  private quitado = false
  dragRotate = interaccion()
  dragPan = interaccion()
  scrollZoom = interaccion()
  touchZoomRotate = interaccion()
  doubleClickZoom = interaccion()
  boxZoom = interaccion()
  keyboard = interaccion()
  touchPitch = interaccion()

  constructor(opciones: { container: HTMLElement | string; center?: Punto; zoom?: number; bounds?: LngLatBounds | [Punto, Punto] }) {
    this.contenedor = typeof opciones.container === 'string' ? (document.getElementById(opciones.container) as HTMLElement) : opciones.container
    this.caja.setAttribute('data-mapa-desarrollo', '')
    this.contenedor.classList.add('mapboxgl-map') // como el de verdad
    this.caja.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#d9d6cf;display:flex;align-items:center;justify-content:center;font:12px sans-serif;color:#6b675e'
    this.caja.textContent = 'Mapa (desarrollo)'
    if (getComputedStyle(this.contenedor).position === 'static') this.contenedor.style.position = 'relative'
    this.contenedor.appendChild(this.caja)
    if (opciones.center) this.centro = aPar(opciones.center)
    if (opciones.zoom !== undefined) this.zoom = opciones.zoom
    if (opciones.bounds) this.fitBounds(opciones.bounds)
    window.setTimeout(() => ['style.load', 'load', 'idle'].forEach((t) => this.emitir(t)), 0)
  }
  private emitir(tipo: string) {
    if (!this.quitado) this.oyentes.get(tipo)?.forEach((f) => f({ type: tipo, target: this }))
  }
  on(tipo: string, capaOFuncion: string | Oyente, funcion?: Oyente) {
    const f = typeof capaOFuncion === 'function' ? capaOFuncion : funcion
    if (f && typeof capaOFuncion === 'function') (this.oyentes.get(tipo) ?? this.oyentes.set(tipo, new Set()).get(tipo)!).add(f)
    return this
  }
  off(tipo: string, capaOFuncion: string | Oyente, funcion?: Oyente) {
    const f = typeof capaOFuncion === 'function' ? capaOFuncion : funcion
    if (f) this.oyentes.get(tipo)?.delete(f)
    return this
  }
  once(tipo: string, f: Oyente) {
    const una: Oyente = (e) => { this.off(tipo, una); f(e) }
    return this.on(tipo, una)
  }
  loaded = () => true
  isStyleLoaded = () => true
  areTilesLoaded = () => true
  getStyle = () => ({ version: 8, sources: {}, layers: [] })
  addSource(id: string, fuente: Record<string, unknown>) {
    this.fuentes.set(id, { ...fuente, setData(d: unknown) { this.data = d } })
    return this
  }
  getSource = (id: string) => this.fuentes.get(id)
  removeSource(id: string) { this.fuentes.delete(id); return this }
  addLayer(capa: { id: string }) { this.capas.set(capa.id, capa); return this }
  getLayer = (id: string) => this.capas.get(id)
  removeLayer(id: string) { this.capas.delete(id); return this }
  setPaintProperty() { return this }
  setLayoutProperty() { return this }
  setFilter() { return this }
  setFog() { return this }
  setProjection() { return this }
  setPadding() { return this }
  setConfigProperty() { return this }
  queryRenderedFeatures = () => [] as unknown[]
  addControl() { return this }
  removeControl() { return this }
  getCenter = () => conNombre(this.centro)
  getZoom = () => this.zoom
  getBearing = () => 0
  getProjection = () => ({ name: 'mercator' })
  getPitch = () => 0
  getBounds = () => {
    const d = 360 / 2 ** this.zoom / 2
    return new LngLatBounds([this.centro[0] - d, this.centro[1] - d], [this.centro[0] + d, this.centro[1] + d])
  }
  private mover(centro?: Punto, zoom?: number) {
    if (centro) this.centro = aPar(centro)
    if (zoom !== undefined) this.zoom = zoom
    this.marcadores.forEach((m) => m.colocar())
    window.setTimeout(() => ['movestart', 'move', 'zoom', 'zoomend', 'moveend', 'idle'].forEach((t) => this.emitir(t)), 0)
    return this
  }
  setCenter = (c: Punto) => this.mover(c)
  setZoom = (z: number) => this.mover(undefined, z)
  jumpTo = (o: { center?: Punto; zoom?: number }) => this.mover(o.center, o.zoom)
  easeTo = (o: { center?: Punto; zoom?: number }) => this.mover(o.center, o.zoom)
  flyTo = (o: { center?: Punto; zoom?: number }) => this.mover(o.center, o.zoom)
  panTo = (c: Punto) => this.mover(c)
  panBy = () => this.mover()
  stop() { return this }
  fitBounds(b: LngLatBounds | [Punto, Punto], o?: { maxZoom?: number }) {
    const caja = b instanceof LngLatBounds ? b : new LngLatBounds(b[0], b[1])
    if (caja.isEmpty()) return this
    const ancho = Math.max(caja.getEast() - caja.getWest(), (caja.getNorth() - caja.getSouth()) * 1.4, 0.002)
    return this.mover(caja.getCenter(), Math.min(o?.maxZoom ?? 18, Math.log2(360 / ancho) - 0.4))
  }
  project = (p: Punto) => {
    const [lng, lat] = aPar(p)
    const porGrado = (256 * 2 ** this.zoom) / 360
    const { clientWidth: w, clientHeight: h } = this.contenedor
    return { x: w / 2 + (lng - this.centro[0]) * porGrado, y: h / 2 - (lat - this.centro[1]) * porGrado * 1.34 }
  }
  unproject = ([x, y]: [number, number]) => {
    const porGrado = (256 * 2 ** this.zoom) / 360
    const { clientWidth: w, clientHeight: h } = this.contenedor
    return conNombre([this.centro[0] + (x - w / 2) / porGrado, this.centro[1] - (y - h / 2) / (porGrado * 1.34)])
  }
  resize() { this.marcadores.forEach((m) => m.colocar()); return this }
  getContainer = () => this.contenedor
  getCanvas = () => this.caja
  getCanvasContainer = () => this.caja
  apuntarMarcador(m: Marker) { this.marcadores.add(m); this.caja.appendChild(m.getElement()) }
  borrarMarcador(m: Marker) { this.marcadores.delete(m) }
  remove() {
    this.quitado = true
    this.marcadores.clear()
    this.caja.remove()
  }
}

function interaccion() {
  return { enable: () => undefined, disable: () => undefined, disableRotation: () => undefined, isEnabled: () => false }
}

class Marker {
  private el: HTMLElement
  private mapa: Mapa | null = null
  private punto: [number, number] = [0, 0]
  constructor(o?: { element?: HTMLElement } | HTMLElement) {
    this.el = o instanceof HTMLElement ? o : (o?.element ?? document.createElement('div'))
    this.el.classList.add('mapboxgl-marker')
    this.el.style.position = 'absolute'
    this.el.style.left = '0'
    this.el.style.top = '0'
  }
  setLngLat(p: Punto) { this.punto = aPar(p); this.colocar(); return this }
  getLngLat = () => conNombre(this.punto)
  addTo(mapa: Mapa) { this.mapa = mapa; mapa.apuntarMarcador(this); this.colocar(); return this }
  colocar() {
    if (!this.mapa) return
    const { x, y } = this.mapa.project(this.punto)
    this.el.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`
  }
  remove() { this.mapa?.borrarMarcador(this); this.mapa = null; this.el.remove(); return this }
  getElement = () => this.el
  setPopup() { return this }
  setDraggable() { return this }
  togglePopup() { return this }
  on() { return this }
}

class Popup {
  private el = document.createElement('div')
  private mapa: Mapa | null = null
  private punto: [number, number] = [0, 0]
  setLngLat(p: Punto) { this.punto = aPar(p); return this }
  setHTML(html: string) { this.el.innerHTML = html; return this }
  setDOMContent(nodo: Node) { this.el.replaceChildren(nodo); return this }
  setText(t: string) { this.el.textContent = t; return this }
  addTo(mapa: Mapa) {
    this.mapa = mapa
    const { x, y } = mapa.project(this.punto)
    this.el.className = 'mapboxgl-popup'
    this.el.style.cssText = `position:absolute;left:${x}px;top:${y}px;background:#fff;padding:6px;z-index:2`
    mapa.getCanvas().appendChild(this.el)
    return this
  }
  remove() { this.el.remove(); this.mapa = null; return this }
  isOpen = () => this.mapa !== null
  getElement = () => this.el
  on() { return this }
}

class Control {}

export default { accessToken: '', Map: Mapa, Marker, Popup, LngLatBounds, AttributionControl: Control, NavigationControl: Control, GeolocateControl: Control }
