/**
 * (P2b, 1) LA RED DE SEGURIDAD DE TODAS LAS HOJAS (y pantallas encima de otras). En el iPhone de Eric, de vez en cuando los botones dejaban de responder y había que cerrar la app; él creía que pasaba al
 * cerrar una hoja. Toda hoja, diálogo o pantalla a pantalla completa de la app es un `[role=dialog][aria-modal=true]` (se pinta en el `body`), así que UNA sola pieza vigila a todas, también a las que se
 * escriban mañana: cuando se cierra la última, deja la pantalla como estaba antes de abrirse nada.
 *   · el iPhone, al sacar el teclado dentro de una hoja, mueve la vista (la ventana se desplaza y la «vista visible» se desplaza con ella); al cerrar la hoja con el teclado abierto no siempre vuelve y los toques
 *     caen desplazados (los botones «no responden»). Aquí se vuelve arriba del todo (la ventana, NO `#root`, que es la región que se desliza) y se limpian los restos del teclado;
 *   · los restos que una hoja deja en `<html>` / `<body>` si se desmontó a mitad de algo: `data-teclado`, `--vv-*`, y un `overflow`, `pointer-events` o `touch-action` puestos en línea;
 *   · el bloqueo del desplazamiento de `Capa` (`bloquearScroll`) cuenta cuántas pantallas lo piden: con dos abiertas a la vez, la que se cierra primero ya no lo suelta ni lo deja puesto para siempre.
 *   · LA CAPA FANTASMA: una hoja con animación de salida (`AnimatePresence`: Modal, las fichas de parada, de comida, de llegada…) se queda montada hasta que acaba de salir; si el iPhone corta esa animación (pasa a segundo
 *     plano, se bloquea, va justo de memoria) la capa de fondo queda a pantalla completa con opacidad 0 y se come TODOS los toques, sin verse. Aquí, un elemento fijo, de más del 40 % de la pantalla, con opacidad 0 y que sigue
 *     recibiendo toques deja de recibirlos (`pointer-events: none`, `data-fantasma`) cuando lleva 2,5 s así: se mira 0,6, 3,2 y 6 s después de cada cambio de capas, al volver a la app y en cada toque (nunca una hoja que aún está entrando).
 * Sin consultas a Supabase ni a la API: solo eventos del navegador (cada vez que cambia un hijo directo del `body`, con una espera corta; sin bucles).
 */
let instalada = false
let bloqueos = 0
let overflowPrevio: string | null = null

/** (P2b) El bloqueo del desplazamiento del `body` mientras haya una pantalla encima: con una cuenta (nunca restaura a ciegas lo que había al abrirse la segunda). Devuelve la función que lo suelta. */
export function bloquearScroll(): () => void {
  if (typeof document === 'undefined') return () => undefined
  if (bloqueos === 0) {
    overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  bloqueos += 1
  let suelto = false
  return () => {
    if (suelto) return
    suelto = true
    bloqueos = Math.max(0, bloqueos - 1)
    if (bloqueos === 0) {
      document.body.style.overflow = overflowPrevio ?? ''
      overflowPrevio = null
    }
  }
}

const SELECTOR_DE_CAPA = "[role='dialog'][aria-modal='true']"

/**
 * (V111c, «Mármol y oro», regla de Eric: «nunca dos ventanas de abajo una encima de otra») Cuando se abre una segunda hoja de abajo, la primera SE ESCONDE y solo se ve una; al cerrar la de encima (o deslizarla), la de debajo vuelve
 * tal cual estaba (con lo que se había escrito y donde estaba el scroll: se esconde con `visibility: hidden`, no se desmonta). UNA sola pieza para toda la app: una hoja es un diálogo cuyo panel lleva la clase `hoja-marmol`
 * (`src/index.css`); una pantalla a pantalla completa nunca se esconde ni esconde a otra. Se vigila igual que las demás capas, así que vale también para las hojas que se escriban mañana.
 * Devuelve cuántas hojas ha escondido (para las pruebas).
 */
export function esconderHojasDeDebajo(): number {
  if (typeof document === 'undefined') return 0
  const capas = Array.from(document.body.children).filter((el): el is HTMLElement => el instanceof HTMLElement && el.matches(SELECTOR_DE_CAPA))
  const z = (el: HTMLElement) => Number.parseInt(getComputedStyle(el).zIndex, 10) || 0
  const orden = capas.map((el, i) => ({ el, i, z: z(el) })).sort((a, b) => a.z - b.z || a.i - b.i)
  const arriba = orden[orden.length - 1]?.el
  const esHoja = (el: HTMLElement) => el.querySelector(':scope > .hoja-marmol, :scope > * > .hoja-marmol') != null
  const hojas = orden.map((o) => o.el).filter(esHoja)
  const encima = arriba && esHoja(arriba) ? arriba : null
  let n = 0
  for (const el of capas) {
    const esconder = Boolean(encima) && el !== encima && esHoja(el)
    if (esconder && !el.hasAttribute('data-hoja-escondida')) el.setAttribute('data-hoja-escondida', '1')
    if (!esconder && el.hasAttribute('data-hoja-escondida')) el.removeAttribute('data-hoja-escondida')
    if (esconder) n += 1
  }
  void hojas
  return n
}

/** ¿Hay alguna hoja, diálogo o pantalla encima ahora mismo? (a la vista: las de `display: none` de la pila de Capa no cuentan) */
export function hayCapaAbierta(): boolean {
  if (typeof document === 'undefined') return false
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(SELECTOR_DE_CAPA))) {
    if (el.getClientRects().length > 0) return true
  }
  return false
}

const esCampoDeTexto = (a: Element | null): boolean => Boolean(a) && (a!.tagName === 'TEXTAREA' || (a!.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'range', 'file', 'color', 'image', 'reset'].includes((a as HTMLInputElement).type)) || (a as HTMLElement).isContentEditable === true)

/**
 * Deja la pantalla como estaba antes de abrir ninguna hoja. Solo toca lo que una hoja pudo dejar mal; si hay una capa abierta o un campo de texto con el foco (alguien escribiendo en la página), no hace nada.
 * Devuelve lo que ha tenido que arreglar (para las pruebas).
 */
export function restablecerSinCapas(): string[] {
  const arreglado: string[] = []
  if (typeof document === 'undefined' || hayCapaAbierta()) return arreglado
  const raiz = document.documentElement
  const cuerpo = document.body
  // Alguien escribiendo en un campo de la página (no en una hoja): no se le toca nada.
  if (esCampoDeTexto(document.activeElement)) return arreglado
  if (raiz.hasAttribute('data-teclado') || raiz.style.getPropertyValue('--vv-top') || raiz.style.getPropertyValue('--vv-bottom')) {
    raiz.removeAttribute('data-teclado')
    raiz.style.removeProperty('--vv-top')
    raiz.style.removeProperty('--vv-bottom')
    arreglado.push('teclado')
  }
  if (bloqueos === 0 && cuerpo.style.overflow) {
    cuerpo.style.removeProperty('overflow')
    arreglado.push('overflow')
  }
  if (cuerpo.style.pointerEvents) {
    cuerpo.style.removeProperty('pointer-events')
    arreglado.push('pointer-events')
  }
  if (cuerpo.style.touchAction) {
    cuerpo.style.removeProperty('touch-action')
    arreglado.push('touch-action')
  }
  // La vista desplazada por el teclado del iPhone: la ventana vuelve arriba del todo (el `body` es `position: fixed`; la región que se desliza es `#root`, que no se toca).
  if (window.scrollY !== 0 || window.scrollX !== 0) {
    window.scrollTo(0, 0)
    arreglado.push('scroll')
  }
  return arreglado
}

/** ¿Es una capa fija, grande, invisible (opacidad 0) y que aún recibe toques? Pura sobre el elemento. */
export function esCapaFantasma(el: Element): boolean {
  if (!(el instanceof HTMLElement) || el === document.body || el === document.documentElement || el.id === 'root') return false
  const cs = getComputedStyle(el)
  if (cs.position !== 'fixed' || cs.pointerEvents === 'none') return false
  if (!(Number.parseFloat(cs.opacity) < 0.02)) return false
  const r = el.getBoundingClientRect()
  return r.width * r.height >= 0.4 * window.innerWidth * window.innerHeight
}

/** Una capa solo es un fantasma si lleva invisible (opacidad 0, sin ninguna animación en marcha) al menos este tiempo: una hoja que entra con un fundido —lento en un móvil justo de memoria— empieza en opacidad 0 y NO lo es. */
export const ESPERA_DE_FANTASMA_MS = 2500
const invisibleDesde = new WeakMap<Element, number>()

/**
 * Quita los toques a las capas fantasma que haya bajo ese punto (o, sin punto, bajo nueve puntos repartidos por la pantalla). Devuelve cuántas ha neutralizado.
 * Una capa invisible solo se neutraliza cuando una revisión anterior ya la vio invisible hacía `ESPERA_DE_FANTASMA_MS` o más (`ahora`, en ms, solo lo cambian las pruebas).
 */
export function neutralizarFantasmas(punto?: { x: number; y: number }, ahora: number = performance.now()): number {
  if (typeof document === 'undefined' || typeof document.elementsFromPoint !== 'function') return 0
  const w = window.innerWidth
  const h = window.innerHeight
  const puntos = punto ? [punto] : [0.2, 0.5, 0.8].flatMap((fy) => [0.2, 0.5, 0.8].map((fx) => ({ x: Math.round(w * fx), y: Math.round(h * fy) })))
  let n = 0
  for (const p of puntos) {
    for (const el of document.elementsFromPoint(p.x, p.y)) {
      if (!esCapaFantasma(el) || (el as HTMLElement).getAnimations?.().some((a) => a.playState === 'running')) {
        invisibleDesde.delete(el)
        continue
      }
      const desde = invisibleDesde.get(el)
      if (desde === undefined) {
        invisibleDesde.set(el, ahora)
        continue
      }
      if (ahora - desde < ESPERA_DE_FANTASMA_MS) continue
      ;(el as HTMLElement).style.setProperty('pointer-events', 'none', 'important')
      el.setAttribute('data-fantasma', '1')
      n += 1
    }
  }
  return n
}

export function instalarCapasSeguras(): void {
  if (instalada || typeof window === 'undefined' || typeof MutationObserver === 'undefined') return
  instalada = true
  let reloj = 0
  let habiaCapa = false
  let fantasmasProgramados = false
  /** Un poco después de cualquier cambio de capas se mira si quedó una capa fantasma (una sola tanda de revisiones a la vez: una página que cambia sin parar no llena de relojes). */
  const programarFantasmas = () => {
    if (fantasmasProgramados) return
    fantasmasProgramados = true
    for (const ms of [600, 3200, 6000]) window.setTimeout(() => { neutralizarFantasmas(); if (ms === 6000) fantasmasProgramados = false }, ms)
  }
  const revisar = () => {
    const hay = hayCapaAbierta()
    const acabaDeCerrarse = habiaCapa && !hay
    habiaCapa = hay
    programarFantasmas()
    // Sin ninguna capa abierta, no puede quedar nada de ellas (también si se abrió y cerró entre dos revisiones).
    if (!hay) restablecerSinCapas()
    if (!acabaDeCerrarse) return
    // Al cerrarse la última capa: otra vez cuando el teclado del iPhone ya ha acabado de bajar (tarda unos 300–400 ms en moverse la vista).
    for (const ms of [150, 450]) window.setTimeout(() => restablecerSinCapas(), ms)
  }
  // Con una espera corta y SIN reiniciarla en cada cambio (una página que cambia sin parar —un mapa, una animación— no puede dejar la revisión esperando para siempre).
  const alCambiar = () => {
    // (V111c) Escondida la hoja de debajo en el acto (sin esperar a la revisión): nunca se ven las dos apiladas ni un instante.
    esconderHojasDeDebajo()
    if (reloj) return
    reloj = window.setTimeout(() => {
      reloj = 0
      revisar()
    }, 60)
  }
  // Las hojas son hijos directos del `body` (portales): basta mirar eso, no todo el árbol.
  new MutationObserver(alCambiar).observe(document.body, { childList: true })
  // Una hoja que cambia de `display` (la pila de pantallas oculta las de debajo) tampoco deja nada: se mira también al volver el teclado abajo.
  window.visualViewport?.addEventListener('resize', alCambiar)
  // Al volver a la app (segundo plano, bloqueo) las animaciones de salida cortadas dejan capas fantasma; y cada toque mira lo que hay justo debajo del dedo (pasivo y en captura: no frena nada).
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && neutralizarFantasmas())
  window.addEventListener('pageshow', () => neutralizarFantasmas())
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) neutralizarFantasmas({ x: Math.round(t.clientX), y: Math.round(t.clientY) }) }, { passive: true, capture: true })
  document.addEventListener('pointerdown', (e) => { neutralizarFantasmas({ x: Math.round(e.clientX), y: Math.round(e.clientY) }) }, { passive: true, capture: true })
  habiaCapa = hayCapaAbierta()
}
