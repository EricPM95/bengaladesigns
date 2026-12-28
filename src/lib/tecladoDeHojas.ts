/**
 * (V81, §3) El teclado del iPhone y las hojas con un campo de texto: UNA sola pieza para todas (`Hoja`, `HojaOpciones`, `HojaAbajo`, `HojaV2`, `HojaDeHora`, `Cuentanos`…: toda hoja es un `[role=dialog][aria-modal=true]`).
 * Safari de iOS no encoge la pantalla al sacar el teclado: solo encoge la «vista visible» (`window.visualViewport`), y una hoja pegada abajo (`position: fixed; bottom: 0`) queda DETRÁS del teclado.
 * Mientras un campo de texto tiene el foco y la vista visible es bastante más baja que la ventana (teclado abierto):
 *   · `<html data-teclado>` + `--vv-top` / `--vv-bottom`: la regla de `src/index.css` coloca la hoja justo en la vista visible (encima del teclado);
 *   · (V130e) las hojas de abajo (`.hoja-marmol`) se ESTIRAN hasta casi toda la vista visible, para que se vea lo máximo; las demás ventanas se quedan con el alto que tenían al ponerse el foco, como mucho el 92 %;
 *   · el campo con el foco se desliza hasta verse.
 * Sin `visualViewport` (escritorio antiguo) o sin teclado, no hace nada. Sin consultas a Supabase: solo eventos del navegador (cada cambio de la vista visible; sin bucles).
 */
let instalado = false

const SIN_TECLADO = new Set(['checkbox', 'radio', 'button', 'submit', 'range', 'file', 'color', 'image', 'reset'])

function campoDeTexto(a: Element | null): a is HTMLElement {
  if (!a) return false
  if (a.tagName === 'TEXTAREA') return true
  if (a.tagName === 'INPUT') return !SIN_TECLADO.has((a as HTMLInputElement).type)
  return (a as HTMLElement).isContentEditable === true
}

export function instalarTecladoDeHojas(): void {
  if (instalado || typeof window === 'undefined') return
  const vv = window.visualViewport
  if (!vv) return
  instalado = true
  const raiz = document.documentElement
  /** El alto que tenía cada panel antes de sacar el teclado. */
  const altos = new Map<HTMLElement, number>()
  let abierto = false

  /** El panel de la hoja de ENCIMA (la última abierta): las de debajo no se tocan. */
  const paneles = (): HTMLElement[] => {
    const d = Array.from(document.querySelectorAll<HTMLElement>("[role='dialog'][aria-modal='true']"))
    const p = d.length ? (d[d.length - 1].lastElementChild as HTMLElement | null) : null
    return p ? [p] : []
  }

  const recordar = () => {
    for (const p of paneles()) if (!altos.has(p)) altos.set(p, p.offsetHeight)
  }

  /**
   * (V108e) El título de la hoja siempre a la vista con el teclado abierto: si los campos se han deslizado y el título ya no se ve, una COPIA suya (sin ocupar sitio) se queda arriba. La cruz ya va fija. Al cerrar el teclado se quita.
   */
  const quitarCabecera = () => document.querySelectorAll('[data-cabecera-flotante]').forEach((e) => e.remove())
  const cabecera = () => {
    const p = paneles()[0]
    if (!p || !abierto) return quitarCabecera()
    const titulo = p.querySelector<HTMLElement>('[data-titulo-de-hoja]:not([data-cabecera-flotante] *)')
    const scroller = [p, ...Array.from(p.querySelectorAll<HTMLElement>('*'))].find((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2)
    const hay = p.querySelector('[data-cabecera-flotante]')
    const fuera = Boolean(titulo && scroller && scroller.scrollTop > 8 && titulo.getBoundingClientRect().bottom < p.getBoundingClientRect().top + 24)
    if (!fuera || !titulo) {
      if (hay) hay.remove()
      return
    }
    if (hay) return
    const caja = document.createElement('div')
    caja.setAttribute('data-cabecera-flotante', '1')
    caja.setAttribute('aria-hidden', 'true')
    caja.style.cssText = 'position:sticky;top:0;height:0;flex:none;overflow:visible;pointer-events:none'
    const copia = document.createElement('div')
    copia.style.cssText = `position:absolute;left:0;right:0;top:0;padding:18px 56px 10px 24px;background:${getComputedStyle(p).backgroundColor};border-radius:32px 32px 0 0`
    const t = titulo.cloneNode(true) as HTMLElement
    t.removeAttribute('id')
    t.style.margin = '0'
    copia.appendChild(t)
    caja.appendChild(copia)
    p.prepend(caja)
  }

  /** (V114b) Lo que estaba deslizándose en la hoja (y cuánto) cuando se tocó el campo: Safari al sacar el teclado cambia el alto y la hoja volvía arriba. */
  const deslizado = new Map<HTMLElement, number>()
  const zonasQueSeDeslizan = (): HTMLElement[] => {
    const p = paneles()[0]
    if (!p) return []
    return [p, ...Array.from(p.querySelectorAll<HTMLElement>('*'))].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2)
  }
  const recordarDesliz = () => {
    deslizado.clear()
    for (const z of zonasQueSeDeslizan()) deslizado.set(z, z.scrollTop)
  }
  const restaurarDesliz = () => {
    for (const [z, y] of deslizado) if (y > 0 && z.isConnected && Math.abs(z.scrollTop - y) > 3) z.scrollTop = y
  }
  /** El alto que tapa la barra flotante de Safari (anterior / siguiente / ✓) sobre el teclado: no cuenta en la vista visible. */
  const esIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const BARRA_DE_SAFARI = esIOS ? 50 : 0
  const llevarElCampoALaVista = () => {
    const a = document.activeElement as HTMLElement | null
    if (!a || !abierto || !campoDeTexto(a)) return
    const p = paneles()[0]
    if (!p) return
    const zona = zonasQueSeDeslizan().filter((z) => z.contains(a)).pop()
    if (!zona) return
    const suelo = vv.offsetTop + vv.height - BARRA_DE_SAFARI - 12
    const techo = Math.max(p.getBoundingClientRect().top, vv.offsetTop) + 64
    const r = a.getBoundingClientRect()
    if (r.bottom > suelo) zona.scrollBy({ top: r.bottom - suelo, behavior: 'smooth' })
    else if (r.top < techo) zona.scrollBy({ top: r.top - techo, behavior: 'smooth' })
  }
  // Al empezar a deslizar con el dedo ya no se devuelve nada: manda la persona.
  document.addEventListener('touchstart', () => deslizado.clear(), { passive: true, capture: true })

  const cerrar = () => {
    if (!abierto) return
    abierto = false
    raiz.removeAttribute('data-teclado')
    raiz.style.removeProperty('--vv-top')
    raiz.style.removeProperty('--vv-bottom')
    for (const p of altos.keys()) {
      p.style.removeProperty('min-height')
      p.style.removeProperty('max-height')
    }
    altos.clear()
    quitarCabecera()
  }

  const tienePanelAbierto = () => paneles().length > 0
  /** (V108e) Al deslizar con el teclado abierto Safari mueve la vista visible (offsetTop), a veces cambia un instante la escala o el alto, y el foco puede pasar un momento por el cuerpo de la página. Antes eso contaba como «teclado cerrado» y la hoja volvía abajo del todo, grande y detrás del teclado. Ahora, con el teclado ya abierto, solo se cierra si se sigue sin teclado pasados 300 ms. */
  let cierre: number | undefined
  const cancelarCierre = () => {
    if (cierre !== undefined) window.clearTimeout(cierre)
    cierre = undefined
  }
  const medir = (desdeScroll = false) => {
    const tapado = window.innerHeight - vv.height
    const campo = campoDeTexto(document.activeElement)
    const hayTeclado = abierto ? tapado > 60 && (campo || tienePanelAbierto()) : tapado > 120 && vv.scale < 1.05 && campo
    if (!hayTeclado) {
      if (!abierto) return
      if (cierre === undefined) {
        cierre = window.setTimeout(() => {
          cierre = undefined
          const t = window.innerHeight - vv.height
          if (t > 60 && campoDeTexto(document.activeElement)) medir()
          else cerrar()
        }, 300)
      }
      return
    }
    cancelarCierre()
    const arriba = Math.max(0, Math.round(vv.offsetTop))
    const abajo = Math.max(0, Math.round(window.innerHeight - vv.offsetTop - vv.height))
    if (!abierto) recordar() // por si la hoja salió con el teclado ya abierto (el alto que tiene ahora)
    abierto = true
    raiz.setAttribute('data-teclado', '1')
    raiz.style.setProperty('--vv-top', `${arriba}px`)
    raiz.style.setProperty('--vv-bottom', `${abajo + BARRA_DE_SAFARI}px`)
    // (V120h) La barra de Safari tampoco es sitio: sin restarla, con poco alto a la vista la hoja se salía por arriba y el título no se veía.
    const tope = Math.floor((vv.height - BARRA_DE_SAFARI) * 0.92)
    // (V130e) La hoja de abajo sube hasta casi arriba (8 px de aire): con el teclado puesto se queda baja y deja hueco.
    const lleno = Math.floor(vv.height - BARRA_DE_SAFARI - 8)
    for (const p of paneles()) {
      if (!altos.has(p)) altos.set(p, p.offsetHeight)
      const estirar = p.classList.contains('hoja-marmol')
      p.style.setProperty('max-height', `${estirar ? lleno : tope}px`, 'important')
      p.style.setProperty('min-height', `${estirar ? lleno : Math.min(altos.get(p) ?? 0, tope)}px`, 'important')
    }
    // Solo al sacar el teclado o cambiar su alto: deslizar la hoja no puede pelear con el dedo.
    cabecera()
    // (V114b, punto 2) La hoja no salta: se devuelve cada zona que se desliza al sitio donde estaba al tocar el campo, y el campo se lleva a la vista solo si quedaría tapado.
    if (!desdeScroll) {
      window.requestAnimationFrame(() => {
        restaurarDesliz()
        llevarElCampoALaVista()
      })
      window.setTimeout(() => {
        restaurarDesliz()
        llevarElCampoALaVista()
      }, 250)
    }
  }

  document.addEventListener('focusin', () => {
    if (!abierto) recordarDesliz()
    if (!abierto) recordar()
    medir()
  })
  document.addEventListener('focusout', () => window.setTimeout(() => medir(), 60))
  vv.addEventListener('resize', () => medir())
  vv.addEventListener('scroll', () => medir(true))
  // Los campos se deslizan por dentro de la hoja (el scroll no sube hasta el documento: va en captura).
  document.addEventListener('scroll', () => { if (abierto) cabecera() }, true)
}
