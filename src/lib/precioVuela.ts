import { construirPresupuesto, type EntradaPresupuesto } from './presupuesto'
import { formatoImporte, type Importe } from './dinero'

/**
 * El efecto de la cartera (Tanda 6z6b; la V106d lo cambió): cuando el viajero GUARDA, cambia o quita un precio fuera de la pantalla del presupuesto, de la cartera de arriba SALE la diferencia («+103,13 €» verde,
 * «−20 €» rojo), sube un poco y se desvanece; la cartera da un saltito. UN solo sitio: aquí el cálculo (puro) y el dibujo; `PrecioVuela.tsx` solo lo conecta al almacén y a los clics.
 *  - De dónde sale cada precio: de `construirPresupuesto`, el mismo cálculo del presupuesto (alojamiento, llegada y vuelta, trasporte, coche, entradas y excursiones, seguro, eSIM y extras). No hay una segunda lista.
 *  - Cada importe va en la moneda en que lo puso el viajero y con el formato de siempre (`conMiles` y `simboloDe`); monedas distintas nunca se suman.
 */

/** Un cambio de precio: lo que se añade (importe > 0) o se quita (importe < 0), en la moneda del precio. */
export interface DiferenciaPrecio {
  clave: string
  importe: Importe
}

export const MENOS = '−'
export const DURACION_NUMERO_MS = 1300
export const SUBE_PX = 28
/** Varios importes a la vez salen uno detrás de otro, para que se lean. */
export const DESFASE_MS = 350
export const DURACION_SALTO_MS = 380
/** Un clic más viejo que esto ya no es «donde lo ha guardado». */
export const EDAD_MAXIMA_CLIC_MS = 10000

/** Todos los precios que suman al presupuesto, por clave (la de cada línea del presupuesto), tal como los puso el viajero. */
export function preciosDeEntrada(entrada: EntradaPresupuesto): Map<string, Importe> {
  const mapa = new Map<string, Importe>()
  // (V109e §5) Al editar una entrada o excursión guardada, la reserva nueva lleva otro id pero es la MISMA (mismo tipo y mismo sitio): la clave del efecto es la del sitio, así el cambio de 400 a 500 € da UN número («+100 €») y no «+500» y «−400».
  const estable = new Map<string, string>(entrada.reservations.map((r) => [`reserva-${r.id}`, `reserva-${r.kind}:${r.refId}`]))
  for (const bloque of construirPresupuesto({ ...entrada, cambio: null }).bloques) for (const linea of bloque.lineas) {
    // (V120h) Dos reservas del mismo sitio (otro día u otra hora) comparten clave: se suman, para que al añadir la segunda vuele SU precio y no la diferencia.
    const clave = estable.get(linea.id) ?? linea.id
    const ya = mapa.get(clave)
    mapa.set(clave, ya && ya.currency === linea.precio.currency ? { ...linea.precio, amount: ya.amount + linea.precio.amount } : linea.precio)
  }
  return mapa
}

const aCentimos = (valor: number) => Math.round(valor * 100) / 100

/** Qué ha cambiado entre dos fotos de los precios: nuevo (+), distinto (+/− la diferencia), quitado (−). Sin cambio, nada. Si cambia la moneda, se quita el viejo y se añade el nuevo (nunca se restan monedas distintas). */
export function diferenciasDePrecios(antes: Map<string, Importe>, despues: Map<string, Importe>): DiferenciaPrecio[] {
  const difs: DiferenciaPrecio[] = []
  for (const [clave, nuevo] of despues) {
    const viejo = antes.get(clave)
    if (!viejo) difs.push({ clave, importe: nuevo })
    else if (viejo.currency !== nuevo.currency) {
      difs.push({ clave, importe: { amount: -viejo.amount, currency: viejo.currency } })
      difs.push({ clave, importe: nuevo })
    } else {
      const resta = aCentimos(nuevo.amount - viejo.amount)
      if (resta !== 0) difs.push({ clave, importe: { amount: resta, currency: nuevo.currency } })
    }
  }
  for (const [clave, viejo] of antes) if (!despues.has(clave)) difs.push({ clave, importe: { amount: -viejo.amount, currency: viejo.currency } })
  return difs
}

/** El importe de la pastilla: EXACTAMENTE el formato del presupuesto (`formatoImporte`, un solo sitio): sin decimales si es redondo («100 €») y con dos si no («103,13 €»). El signo lo pone `textoDeDiferencia`. */
export function importeDePastilla(importe: Importe): string {
  return formatoImporte({ amount: Math.abs(importe.amount), currency: importe.currency })
}

/** «+103,13 €» / «−20 €»: en la moneda del precio y con el signo menos tipográfico. */
export function textoDeDiferencia(dif: DiferenciaPrecio): string {
  return `${dif.importe.amount < 0 ? MENOS : '+'}${importeDePastilla(dif.importe)}`
}

/** Para los lectores de pantalla: «Añadidos 103,13 € al presupuesto» / «Quitados 20 € del presupuesto». */
export function textoParaLector(difs: DiferenciaPrecio[]): string {
  const suman = difs.filter((d) => d.importe.amount > 0).map((d) => importeDePastilla(d.importe))
  const restan = difs.filter((d) => d.importe.amount < 0).map((d) => importeDePastilla(d.importe))
  return [suman.length ? `Añadidos ${suman.join(' y ')} al presupuesto` : '', restan.length ? `Quitados ${restan.join(' y ')} del presupuesto` : ''].filter(Boolean).join('. ')
}

/** Lo mínimo del almacén del viaje de donde salen los precios (lo mismo que mira el presupuesto). Está aquí, y no en el componente, para poder probar con el almacén de verdad qué guarda cada sitio. */
export type EstadoDePrecios = Pick<EntradaPresupuesto, 'route' | 'reservations' | 'accommodationSelections' | 'transportBookings' | 'insuranceBooking' | 'rentalVehicleBooking' | 'otrosCoches' | 'esimPrecios'> & { route: EntradaPresupuesto['route'] | null }

const CLAVES_DE_PRECIOS = ['route', 'reservations', 'accommodationSelections', 'transportBookings', 'insuranceBooking', 'rentalVehicleBooking', 'otrosCoches', 'esimPrecios'] as const

/** ¿Ha cambiado algo de donde salen los precios? (Si no, ni se recalcula.) Cada sitio que guarda un precio escribe en una de estas siete claves del almacén. */
export function preciosCambiaron(ahora: EstadoDePrecios, antes: EstadoDePrecios): boolean {
  return CLAVES_DE_PRECIOS.some((clave) => ahora[clave] !== antes[clave])
}

/** Del almacén al cálculo del presupuesto. Sin viaje, null. */
export function entradaDeEstado(state: EstadoDePrecios, pago: boolean, moneda: string): EntradaPresupuesto | null {
  if (!state.route) return null
  return {
    route: state.route,
    reservations: state.reservations,
    accommodationSelections: state.accommodationSelections,
    transportBookings: state.transportBookings,
    insuranceBooking: state.insuranceBooking,
    rentalVehicleBooking: state.rentalVehicleBooking,
    otrosCoches: state.otrosCoches,
    esimPrecios: state.esimPrecios,
    moneda,
    cambio: null,
    pago,
  }
}

/** Lo que cambia en el presupuesto desde la última vez. La primera lectura de un viaje (abrirlo, restaurarlo, generar otro) y los cambios con el presupuesto abierto no dan efecto. */
export function crearSeguidor() {
  let base: Map<string, Importe> | null = null
  let rutaId: string | null = null
  let pago: boolean | null = null
  return {
    procesar(entrada: EntradaPresupuesto | null, presupuestoAbierto: boolean): DiferenciaPrecio[] {
      if (!entrada) {
        base = null
        rutaId = null
        return []
      }
      const ahora = preciosDeEntrada(entrada)
      const esCarga = base === null || rutaId !== entrada.route.id || pago !== entrada.pago
      const antes = base
      base = ahora
      rutaId = entrada.route.id
      pago = entrada.pago
      if (esCarga || !antes || presupuestoAbierto) return []
      return diferenciasDePrecios(antes, ahora)
    },
  }
}

// ── El dibujo ──

export interface Caja {
  left: number
  top: number
  width: number
  height: number
}

export interface UltimoClic {
  caja: Caja
  momento: number
}

/** La cartera que se ve DE VERDAD: la de más área dentro de la pantalla entre las que no tienen otra cosa encima en su centro (una hoja, una pantalla completa). Ninguna libre = null. */
export function carteraLibre(documento: Document, ancho: number, alto: number, selector = '[data-cartera]'): { elemento: HTMLElement; caja: Caja } | null {
  const todas = Array.from(documento.querySelectorAll<HTMLElement>(selector))
  return elegirCartera(todas.filter((elemento) => !estaTapado(documento, elemento)), ancho, alto)
}

/**
 * ¿Hay algo encima del centro de este elemento (una hoja, una pantalla completa)? Es la regla común de los efectos que vuelan a un botón de la cabecera (la pastilla del precio a la cartera y la foto al Perfil): si algo lo
 * tapa, el efecto espera. Sin `elementFromPoint` (pruebas sin navegador) se considera libre.
 */
export function estaTapado(documento: Document, elemento: HTMLElement, caja: Caja = elemento.getBoundingClientRect()): boolean {
  if (typeof documento.elementFromPoint !== 'function') return false
  const encima = documento.elementFromPoint(caja.left + caja.width / 2, caja.top + caja.height / 2)
  return Boolean(encima) && encima !== elemento && !elemento.contains(encima)
}

/** Lo que usa `cuandoSeVe` para esperar. */
export interface OpcionesDeEspera {
  /** Cada cuántos ms mira otra vez (100). */
  cada?: number
  /** A los cuántos ms se rinde (20 s): ya no es «ahora». */
  maximo?: number
  esperar?: (fn: () => void, ms: number) => unknown
}

/**
 * Espera a que algo se vea (`buscar` da true) y entonces llama a `callback` UNA vez; si ya se ve, la llamada es inmediata. Si en `maximo` ms no se ve, se rinde sin llamar a nada.
 * Es la pieza común de los efectos que vuelan a un botón de la cabecera (el precio a la cartera y, luego, la foto al Perfil): si una hoja o una pantalla completa lo tapa, el efecto espera a que se cierre y vuela entonces.
 */
export function cuandoSeVe(buscar: () => boolean, callback: () => void, opciones: OpcionesDeEspera = {}): void {
  const cada = opciones.cada ?? 100
  const maximo = opciones.maximo ?? 20000
  const esperar = opciones.esperar ?? ((fn: () => void, ms: number) => setTimeout(fn, ms))
  let esperado = 0
  const mirar = () => {
    if (buscar()) {
      callback()
      return
    }
    esperado += cada
    if (esperado < maximo) esperar(mirar, cada)
  }
  mirar()
}

/** `cuandoSeVe` para la cartera de la cabecera (`[data-cartera]`): el efecto del precio espera a que no la tape ninguna hoja. Otros efectos pueden usarlo con su propio `selector` (el botón del Perfil, p. ej.). */
export function cuandoLaCarteraSeVe(callback: () => void, entorno: { document: Document; ancho: number; alto: number; selector?: string } & OpcionesDeEspera): void {
  cuandoSeVe(() => carteraLibre(entorno.document, entorno.ancho, entorno.alto, entorno.selector) !== null, callback, entorno)
}

/** La cartera que se ve: la de más área dentro de la pantalla (hay una en la cabecera y otra en la de RESERVAS; la que no se ve tiene tamaño 0 o está fuera). */
export function elegirCartera<T extends { getBoundingClientRect(): Caja }>(carteras: T[], ancho: number, alto: number): { elemento: T; caja: Caja } | null {
  let mejor: { elemento: T; caja: Caja } | null = null
  let mejorArea = 0
  for (const elemento of carteras) {
    const caja = elemento.getBoundingClientRect()
    const visibleAncho = Math.min(caja.left + caja.width, ancho) - Math.max(caja.left, 0)
    const visibleAlto = Math.min(caja.top + caja.height, alto) - Math.max(caja.top, 0)
    const area = visibleAncho > 0 && visibleAlto > 0 ? visibleAncho * visibleAlto : 0
    if (area > mejorArea) {
      mejorArea = area
      mejor = { elemento, caja }
    }
  }
  return mejor
}

/** Dónde nace la pastilla: encima del último elemento pulsado (debajo si no hay sitio arriba); sin clic reciente, el centro de la pantalla. Siempre dentro de la pantalla. */
export function puntoDeSalida(clic: UltimoClic | null, ahora: number, ancho: number, alto: number): { x: number; y: number } {
  if (!clic || ahora - clic.momento > EDAD_MAXIMA_CLIC_MS) return { x: ancho / 2, y: alto / 2 }
  const { caja } = clic
  const x = caja.left + caja.width / 2
  const arriba = caja.top - 22
  const y = arriba >= 40 ? arriba : caja.top + caja.height + 22
  return { x: Math.min(Math.max(x, 40), Math.max(ancho - 40, 40)), y: Math.min(Math.max(y, 24), Math.max(alto - 24, 24)) }
}

/** Lo mínimo del navegador que usa el dibujo: así se prueba con piezas falsas. */
export interface Entorno {
  document: Document
  ancho: number
  alto: number
  reducirMovimiento: boolean
  ultimoClic: UltimoClic | null
  ahora: () => number
  esperar: (fn: () => void, ms: number) => unknown
}

function saltito(cartera: HTMLElement) {
  cartera.setAttribute('data-cartera-salto', '')
  const animacion = cartera.animate?.(
    [
      { transform: 'translateY(0) scale(1)', offset: 0 },
      { transform: 'translateY(-5px) scale(1.2)', offset: 0.4 },
      { transform: 'translateY(0) scale(0.96)', offset: 0.7 },
      { transform: 'translateY(0) scale(1)', offset: 1 },
    ],
    { duration: DURACION_SALTO_MS, easing: 'ease-out' },
  )
  const fin = () => cartera.removeAttribute('data-cartera-salto')
  if (animacion) animacion.onfinish = fin
  else fin()
}

/** El número que sale de la cartera: verde si suma, rojo si resta; con un halo claro para que se lea sobre cualquier cabecera. */
export const COLOR_SUMA = '#2F7D4F'
export const COLOR_RESTA = '#C0392B'

function numero(documento: Document, texto: string, suma: boolean): HTMLElement {
  const el = documento.createElement('div')
  el.textContent = texto
  el.setAttribute('aria-hidden', 'true')
  el.setAttribute('data-precio-vuela', '')
  el.setAttribute('data-cartera-importe', suma ? 'suma' : 'resta')
  el.style.cssText = `position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;font:700 17px ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;color:${suma ? COLOR_SUMA : COLOR_RESTA};text-shadow:0 0 6px rgba(255,253,248,.95),0 0 2px rgba(255,253,248,.95),0 1px 3px rgba(0,0,0,.18);will-change:transform,opacity`
  return el
}

/**
 * (V106d) La cartera: el importe SALE de la cartera de arriba, sube un poco y se desvanece (ya no vuela una pastilla desde donde se guardó). Siempre la diferencia («+100 €» verde, «−50 €» rojo), en la moneda del precio.
 * La cartera da su saltito al salir el número. Con «reducir movimiento» el número se queda quieto y solo se funde. Sin cartera a la vista no hay nada que hacer.
 */
export function lanzarEfecto(dif: DiferenciaPrecio, entorno: Entorno): void {
  const { document: documento, ancho, alto } = entorno
  // (RESERVAS tapa la cabecera de arriba pero la cartera de esa cabecera sigue en el DOM: se prefiere la que de verdad se ve, la que no tiene otra cosa encima en su centro. Si todas están tapadas, la de más área: quien llama con `cuandoLaCarteraSeVe` ya esperó.)
  const cartera = carteraLibre(documento, ancho, alto) ?? elegirCartera(Array.from(documento.querySelectorAll<HTMLElement>('[data-cartera]')), ancho, alto)
  if (!cartera) return
  const x = Math.min(Math.max(cartera.caja.left + cartera.caja.width / 2, 40), Math.max(ancho - 40, 40))
  const y = cartera.caja.top + cartera.caja.height / 2
  const el = numero(documento, textoDeDiferencia(dif), dif.importe.amount > 0)
  documento.body.appendChild(el)
  const quieto = entorno.reducirMovimiento
  const sube = quieto ? 0 : Math.min(SUBE_PX, Math.max(8, y - 14))
  const en = (dy: number, escala: number) => `translate(${x}px, ${y}px) translate(-50%, -50%) translateY(${dy}px) scale(${escala})`
  const animacion = el.animate(
    [
      { transform: en(0, quieto ? 1 : 0.7), opacity: 0, offset: 0 },
      { transform: en(-sube * 0.25, 1), opacity: 1, offset: 0.2 },
      { transform: en(-sube * 0.55, 1), opacity: 1, offset: 0.6 },
      { transform: en(-sube, 1), opacity: 0, offset: 1 },
    ],
    { duration: DURACION_NUMERO_MS, easing: 'ease-out', fill: 'forwards' },
  )
  animacion.onfinish = () => el.remove()
  if (!quieto) saltito(cartera.elemento)
}

/** Varias diferencias a la vez: una detrás de otra, con 350 ms de desfase. */
export function lanzarEfectos(difs: DiferenciaPrecio[], entorno: Entorno): void {
  difs.forEach((dif, i) => (i === 0 ? lanzarEfecto(dif, entorno) : entorno.esperar(() => lanzarEfecto(dif, entorno), i * DESFASE_MS)))
}

/** Guarda la caja del último elemento pulsado (o con el foco al pulsar Intro/Espacio): es «donde lo ha guardado». */
export function cajaDelObjetivo(objetivo: EventTarget | null): Caja | null {
  const el = objetivo as Element | null
  if (!el || typeof el.getBoundingClientRect !== 'function') return null
  const pulsable = (typeof el.closest === 'function' ? el.closest('button, a, [role="button"], input, select, textarea, label') : null) ?? el
  const caja = pulsable.getBoundingClientRect()
  return caja.width > 0 || caja.height > 0 ? { left: caja.left, top: caja.top, width: caja.width, height: caja.height } : null
}
