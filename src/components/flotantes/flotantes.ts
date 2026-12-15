import { useEffect, useSyncExternalStore } from 'react'

/**
 * LOS BOTONES FLOTANTES (Tanda 10N4 §0b): el lápiz de la propuesta y el botón de los logros se ven en TODAS las pantallas del viaje (RUTA, DÍAS, EXPLORAR también
 * a pantalla completa, las fichas, RESERVAS, el presupuesto, HOY…). Un solo sitio decide dos cosas:
 *
 *  1. SI SE VEN O NO (V102c: con `debajo`, la pestaña y el botón «Pruebas» se ESCONDEN). Solo se esconden (`debajo`) mientras haya una HOJA o una ventana abierta que los taparía mal: cualquier `role="dialog"`
 *     que no sea una pantalla entera marcada con `data-flotantes` (EXPLORAR a pantalla completa, el presupuesto, las cuentas, el alojamiento…), los `alertdialog`,
 *     `[data-hoja]` y el `Modal`. En cuanto se cierra, vuelven.
 *  2. CUÁNTO SUBEN para no tapar los botones de abajo de la pantalla en la que están (`alto`): HOY ya marcaba los suyos; cualquier pantalla marca los suyos con
 *     `data-evitar-flotantes` (el botón, o el contenedor de los botones, que no se tape).
 *
 *  3. (10S9b, Eric 1-nov) SIEMPRE VISIBLES: no se esconden al bajar ni al subir el scroll (lo de la 10S9 se quitó): están quietos y, si tapan algo mientras se desplaza la pantalla, no importa. Lo que sí vale es la regla de la 10S5: al final de cada pantalla hay hueco debajo (`suelo`) para que el último contenido no quede bajo ellos.
 *
 * Una pantalla entera nueva que deba llevar los botones encima solo tiene que llevar `data-flotantes`. Las que no lo llevan los esconden (Perfil, Ajustes, películas…).
 */
const HOJAS = '[role="dialog"]:not([data-flotantes]), [role="alertdialog"], [data-hoja], .map-cover-overlay.items-end'
// (V2) HOY ya no esquiva: los flotantes se quedan quietos y HOY deja espacio libre al final para que con el scroll nada quede tapado.
const BOTONES_A_ESQUIVAR = '[data-evitar-flotantes]'
/** (V18, Design «Botones Flotantes» B1) Los botones flotantes (la cámara y el trofeo) son IGUALES: crema con aro dorado, 44 px; lo que sube el de encima es 44 de botón + 12 de aire. */
export const LADO_DE_LOS_FLOTANTES = 44
export const SOBRE_LOS_LOGROS = 56
const LADO = 44
export const ESTILO_FLOTANTE = {
  width: 44,
  height: 44,
  padding: 0,
  borderRadius: '50%',
  background: 'radial-gradient(circle at 32% 26%,#FFFFFF 0%,#FBF1DA 55%,#F0DEB0 100%)',
  border: '1.5px solid #C9A45A',
  boxShadow: '0 12px 22px -10px rgba(90,64,16,.55),0 2px 4px rgba(90,64,16,.18),inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 3px rgba(255,253,246,.9),inset 0 0 0 4px rgba(201,164,90,.35)',
  boxSizing: 'border-box',
  color: '#7A5A1E',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
} as const

/** (10S5) Lo que mide el lápiz y el aire que se deja entre el último contenido y los botones flotantes. */
export const LADO_DEL_LAPIZ = 56
export const AIRE_BAJO_LOS_BOTONES = 16

// ── (V97c) LA PESTAÑA OSCURA: medidas de Design «Botones Flotantes v2» (C1 a C4) ──────────────────────────────────────────────────────────────────────────────────────────────
/** Ancho de la pestaña (px): pegada al borde derecho. */
export const ANCHO_DE_LA_PESTANA = 54
/** Lo que mide cada hueco de la pestaña (px), en el orden de arriba abajo; el cuarto es el de «Reorganizar» o el lápiz. */
export const ALTO_DEL_HUECO: Record<string, number> = { logros: 50, camara: 54, aviso: 46, reorganizar: 50, propuesta: 50 }
const ORDEN_BASE = ['logros', 'camara', 'aviso']
/** El cuarto botón: el primero de esta lista que esté a la vista (nunca salen dos). */
const ORDEN_IZQUIERDA = ['reorganizar', 'propuesta']
const PADDING_DE_LA_PESTANA = 6
const PIE_DE_LA_PESTANA = 6

const presentes = new Set<string>()
const huecos = new Map<string, HTMLElement>()
let versionPestana = 0
const cuartoActual = (): string | null => ORDEN_IZQUIERDA.find((c) => presentes.has(c)) ?? null
/** Las claves que se pintan ahora en la pestaña, de arriba abajo (las tres de siempre que estén a la vista y, si toca, el cuarto). */
export function clavesDeLaPestana(): string[] {
  const cuarto = cuartoActual()
  return [...ORDEN_BASE.filter((c) => presentes.has(c)), ...(cuarto ? [cuarto] : [])]
}
/** Lo que mide la pestaña ahora (px): el relleno de arriba y de abajo, cada hueco y su rayita de separación (1 px). */
export function altoDeLaPestana(): number {
  const claves = clavesDeLaPestana()
  if (claves.length === 0) return 0
  return PADDING_DE_LA_PESTANA + PIE_DE_LA_PESTANA + claves.reduce((t, c) => t + (ALTO_DEL_HUECO[c] ?? 50), 0) + (claves.length - 1) + ALTO_DEL_PLIEGUE
}

interface Estado {
  debajo: boolean
  /** `bottom` en px del botón de los logros cuando hay que subirlo para no tapar nada; null = su sitio de siempre. */
  alto: number | null
  /** (10S5) El `bottom` en px del botón de los logros AHORA (con la barra de abajo del móvil y lo que haya subido por los botones de la pantalla): de ahí sale el hueco que cada pantalla deja al final. */
  suelo: number
}
let estado: Estado = { debajo: false, alto: null, suelo: 88 }
let hayLapiz = false
/** (10S7) El botón «Reorganizar» del pase va en el mismo sitio que el lápiz (encima del de los logros): nunca están los dos (el lápiz es de quien solo recomienda; Reorganizar, de quien edita). */
let hayReorganizar = false
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())
const poner = (e: Estado) => {
  if (e.debajo === estado.debajo && e.alto === estado.alto && Math.abs(e.suelo - estado.suelo) < 1) return
  estado = e
  avisar()
}

function visible(e: Element): boolean {
  const el = e as HTMLElement
  if (el.getClientRects().length === 0) return false
  // (Tanda 10N10 §2a) Una hoja que sigue en el árbol pero no se ve (invisible, transparente o fuera de la pantalla) NO esconde los botones flotantes: antes bastaba con que existiera.
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0 || r.bottom <= 0 || r.top >= window.innerHeight || r.right <= 0 || r.left >= window.innerWidth) return false
  const c = getComputedStyle(el)
  return c.visibility !== 'hidden' && c.display !== 'none' && Number(c.opacity) > 0.02
}

/** (V102c) Una hoja que está ENTRANDO (aún transparente o fuera de la pantalla) no cuenta todavía: se vuelve a mirar en cada fotograma un rato, para que la pestaña no se quede encima hasta el siguiente medio segundo. */
let fotogramasEntrando = 0
const FOTOGRAMAS_DE_ENTRADA = 60

function medir(): void {
  if (typeof document === 'undefined') return
  const hojas = Array.from(document.querySelectorAll(HOJAS))
  const debajo = hojas.some(visible)
  if (debajo || !hojas.some((e) => e.getClientRects().length > 0)) fotogramasEntrando = 0
  else if (fotogramasEntrando < FOTOGRAMAS_DE_ENTRADA) {
    fotogramasEntrando++
    window.requestAnimationFrame(pedir)
  }
  const base = 88 // (V42) la misma altura en todas las pestañas (HOY ya no sube la columna)
  const vh = window.innerHeight
  const sonda = document.createElement('div')
  sonda.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px)'
  document.body.appendChild(sonda)
  const safe = parseFloat(getComputedStyle(sonda).paddingBottom) || 0
  sonda.remove()
  // Solo se esquivan los botones de la pantalla que está a la vista (no los que quedan tapados debajo de una pantalla entera).
  const botones = Array.from(document.querySelectorAll(BOTONES_A_ESQUIVAR))
    .filter(visible)
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0)
  // (V97c) La pestaña mide lo que mide ahora (3 o 4 botones): se sube si TODA ella taparía un botón de abajo de la pantalla.
  const lado = Math.max(LADO, altoDeLaPestana())
  let bottom = base + safe
  const inicio = bottom
  for (let i = 0; i < 3; i++) {
    const arriba = vh - bottom - lado
    const abajo = vh - bottom
    const pisan = botones.filter((r) => r.bottom > arriba - 6 && r.top < abajo + 6 && r.right > window.innerWidth - ANCHO_DE_LA_PESTANA - 6)
    if (pisan.length === 0) break
    bottom = vh - Math.min(...pisan.map((r) => r.top)) + 10
  }
  const nuevo = bottom === inicio ? null : bottom
  poner({ debajo, alto: estado.alto !== null && nuevo !== null && Math.abs(estado.alto - nuevo) < 1 ? estado.alto : nuevo, suelo: Math.round(bottom) })
}

let cuadro = 0
const pedir = () => {
  if (!cuadro) cuadro = window.requestAnimationFrame(() => {
    cuadro = 0
    medir()
  })
}
let observador: MutationObserver | null = null
let reloj = 0
function encender() {
  if (observador || typeof document === 'undefined') return
  observador = new MutationObserver(pedir)
  observador.observe(document.body, { childList: true, subtree: true })
  reloj = window.setInterval(pedir, 500)
  window.addEventListener('scroll', pedir, true)
  window.addEventListener('resize', pedir)
  medir()
}
function apagar() {
  if (!observador) return
  observador.disconnect()
  observador = null
  window.clearInterval(reloj)
  window.removeEventListener('scroll', pedir, true)
  window.removeEventListener('resize', pedir)
}

function suscribir(f: () => void): () => void {
  oyentes.add(f)
  encender()
  return () => {
    oyentes.delete(f)
    if (oyentes.size === 0) apagar()
  }
}

/** Estado de los botones flotantes: si se quedan debajo de una hoja y cuánto suben. Lo leen el lápiz y el botón de los logros. */
export function useFlotantes(): Estado {
  return useSyncExternalStore(suscribir, () => estado, () => estado)
}

/** El lápiz avisa de si está a la vista (para esquivar también su sitio). */
export function useLapizALaVista(visibleAhora: boolean): void {
  useEffect(() => {
    if (hayLapiz === visibleAhora) return undefined
    hayLapiz = visibleAhora
    pedir()
    return () => {
      hayLapiz = false
      pedir()
    }
  }, [visibleAhora])
}

/** (10S7) El botón «Reorganizar» avisa de si está a la vista (para esquivar también su sitio). */
export function useReorganizarALaVista(visibleAhora: boolean): void {
  useEffect(() => {
    if (hayReorganizar === visibleAhora) return undefined
    hayReorganizar = visibleAhora
    pedir()
    return () => {
      hayReorganizar = false
      pedir()
    }
  }, [visibleAhora])
}

// ── (V97c) LOS HUECOS DE LA PESTAÑA ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// REGLA PARA TODA LA APP (también en CLAUDE.md, sección V97c; sustituye a la columna de la izquierda de la V42): un botón flotante NUEVO no es un círculo suelto: se apunta aquí con su clave en `ALTO_DEL_HUECO` (y en `ORDEN_BASE` si es de los tres de siempre, o en
// `ORDEN_IZQUIERDA` si es un cuarto que solo sale a veces) y se dibuja dentro de su hueco con `useHuecoDePestana`. La pestaña es la de Design: oscura, pegada al borde derecho, con los iconos en dorado claro.
/**
 * Un botón flotante dice si está a la vista y recibe el hueco de la pestaña donde dibujarse (con `createPortal`), o null mientras la pestaña aún no lo ha preparado (o si es un cuarto y ya hay otro).
 * Con `visibleAhora` falso no ocupa sitio: la pestaña vuelve a tener los botones que quedan.
 */
export function useHuecoDePestana(clave: string, visibleAhora: boolean): HTMLElement | null {
  useEffect(() => {
    if (!visibleAhora) return undefined
    presentes.add(clave)
    versionPestana++
    avisar()
    pedir()
    return () => {
      presentes.delete(clave)
      versionPestana++
      avisar()
      pedir()
    }
  }, [clave, visibleAhora])
  useSyncExternalStore(suscribir, () => versionPestana, () => versionPestana)
  if (!visibleAhora) return null
  if (ORDEN_IZQUIERDA.includes(clave) && cuartoActual() !== clave) return null
  return huecos.get(clave) ?? null
}

/** La pestaña pone aquí el hueco de cada botón (y lo quita al desmontarse). */
export function ponerHuecoDePestana(clave: string, el: HTMLElement | null): void {
  if (el) {
    if (huecos.get(clave) === el) return
    huecos.set(clave, el)
  } else if (huecos.has(clave)) huecos.delete(clave)
  else return
  versionPestana++
  avisar()
}

/** La pestaña lee de aquí qué botones hay (se repinta cuando cambian). */
export function usePestanaPresentes(): string[] {
  useSyncExternalStore(suscribir, () => versionPestana, () => versionPestana)
  return clavesDeLaPestana()
}

/** (V97c) El `bottom` (CSS) de la pestaña: el mismo de siempre del botón de los logros (con la barra de abajo del móvil y lo que haya subido para no tapar nada). */
export function bottomDeLaPestana(alto: number | null): string {
  return alto !== null ? `${alto}px` : 'calc(env(safe-area-inset-bottom,0px) + 88px)'
}

// ── (V104e §3; Design «Botones Flotantes v2» C5 a C8) LA PESTAÑA PLEGABLE ────────────────────────────────────────────────────────────────────────────────────────────────────
// Solo cambia esto de la pestaña: abierta, una flechita «›» abajo, dentro de ella, para plegarla; plegada, una lengüeta fina pegada al borde derecho con «‹» y tres puntitos; tocarla (o deslizarla a la izquierda) la abre.
//  · Al BAJAR con el dedo (scroll) se pliega sola; al SUBIR vuelve a salir.
//  · Si la pliega el viajero con la flechita, SE QUEDA plegada (también al cambiar de pantalla y al volver a abrir la app) hasta que la abra él: se guarda en el móvil (`trazo:pestana:plegada`), sin Supabase ni red.
//  · Plegada con «Reorganizar» o el lápiz de la propuesta (el cuarto botón): puntito dorado y brillo suave en la lengüeta; al abrirla, el botón abajo como siempre (nunca los dos).
const CLAVE_PLEGADA = 'trazo:pestana:plegada'
/** Lo que mide la fila de la flechita «›» abajo de la pestaña abierta (px, con su rayita de arriba). */
export const ALTO_DEL_PLIEGUE = 30
const leerPlegada = (): boolean => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(CLAVE_PLEGADA) === '1'
  } catch {
    return false
  }
}
let plegadaPorElViajero = leerPlegada()
let plegadaPorScroll = false
/** Cuándo se abrió a mano (o la pliega el viajero): unos segundos de gracia en los que el scroll no la pliega (la persona acaba de decidir). */
let graciaHasta = 0
const GRACIA_MS = 1800
const oyentesPliegue = new Set<() => void>()
const avisarPliegue = () => oyentesPliegue.forEach((f) => f())

/** ¿Está plegada ahora? (el viajero la plegó, o el scroll hacia abajo). */
export const pestanaPlegada = (): boolean => plegadaPorElViajero || plegadaPorScroll
export function plegarPestana(): void {
  plegadaPorElViajero = true
  plegadaPorScroll = false
  graciaHasta = Date.now() + GRACIA_MS
  try {
    window.localStorage.setItem(CLAVE_PLEGADA, '1')
  } catch {
    /* sin almacenamiento: vale mientras la app esté abierta */
  }
  avisarPliegue()
}
export function abrirPestana(): void {
  plegadaPorElViajero = false
  plegadaPorScroll = false
  graciaHasta = Date.now() + GRACIA_MS
  try {
    window.localStorage.removeItem(CLAVE_PLEGADA)
  } catch {
    /* sin almacenamiento */
  }
  avisarPliegue()
}
/** Solo para las pruebas (y el estudio): deja la pestaña como si no se hubiera tocado nada. */
export function reiniciarPliegueDeLaPestana(): void {
  plegadaPorElViajero = false
  plegadaPorScroll = false
  graciaHasta = 0
  try {
    window.localStorage.removeItem(CLAVE_PLEGADA)
  } catch {
    /* sin almacenamiento */
  }
  avisarPliegue()
}
export function usePestanaPlegada(): boolean {
  return useSyncExternalStore(
    (f) => {
      oyentesPliegue.add(f)
      return () => oyentesPliegue.delete(f)
    },
    pestanaPlegada,
    () => false,
  )
}

const BAJAR_PARA_PLEGAR = 28
const SUBIR_PARA_ABRIR = 14
const CERCA_DE_ARRIBA = 24
/** Un scroll solo cuenta si el dedo (o la rueda) lo ha movido hace poco: el scroll que hace la app sola (ir a una tarjeta, abrir un día) no pliega nada. */
const ENTRADA_RECIENTE_MS = 1600

/**
 * Mira el scroll de la pantalla (de cualquier lista que se desplace) y pliega la pestaña al bajar y la abre al subir. Se instala una vez (la pieza `PestanaFlotante` lo pide al montarse) y se quita al desmontarse.
 * Pasivo y sin red: solo compara `scrollTop`. Los scrolls de dentro de una hoja o de la propia pestaña no cuentan.
 */
export function vigilarElScrollParaPlegar(): () => void {
  if (typeof window === 'undefined') return () => undefined
  const antes = new WeakMap<object, number>()
  let entrada = 0
  let bajado = 0
  let subido = 0
  const alEntrar = () => {
    entrada = Date.now()
  }
  const alScroll = (e: Event) => {
    const objetivo = e.target as Element | Document | null
    if (!objetivo) return
    const el = objetivo instanceof Element ? objetivo : null
    if (el && (el.closest('[data-pestana-flotante]') || el.closest('[role="dialog"]'))) return
    const arriba = el ? el.scrollTop : window.scrollY
    const previo = antes.get(objetivo)
    antes.set(objetivo, arriba)
    if (previo === undefined) return
    const delta = arriba - previo
    if (delta === 0) return
    // De los scrolls que mira, solo cuenta el movimiento del dedo o de la rueda.
    if (Date.now() - entrada > ENTRADA_RECIENTE_MS) return
    if (delta > 0) {
      subido = 0
      bajado += delta
      if (bajado >= BAJAR_PARA_PLEGAR && arriba > CERCA_DE_ARRIBA && !plegadaPorScroll && !plegadaPorElViajero && Date.now() > graciaHasta) {
        plegadaPorScroll = true
        avisarPliegue()
      }
    } else {
      bajado = 0
      subido += -delta
      if ((subido >= SUBIR_PARA_ABRIR || arriba <= CERCA_DE_ARRIBA) && plegadaPorScroll) {
        plegadaPorScroll = false
        avisarPliegue()
      }
    }
  }
  window.addEventListener('scroll', alScroll, { capture: true, passive: true })
  window.addEventListener('touchmove', alEntrar, { capture: true, passive: true })
  window.addEventListener('touchstart', alEntrar, { capture: true, passive: true })
  window.addEventListener('wheel', alEntrar, { capture: true, passive: true })
  window.addEventListener('keydown', alEntrar, { capture: true, passive: true })
  return () => {
    window.removeEventListener('scroll', alScroll, { capture: true })
    window.removeEventListener('touchmove', alEntrar, { capture: true })
    window.removeEventListener('touchstart', alEntrar, { capture: true })
    window.removeEventListener('wheel', alEntrar, { capture: true })
    window.removeEventListener('keydown', alEntrar, { capture: true })
  }
}
