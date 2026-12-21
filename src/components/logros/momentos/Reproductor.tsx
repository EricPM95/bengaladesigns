import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Momento } from '../../../lib/logros'
import { cortarSonidos, momentosConSonido, prepararSonido, sonar, vibrar } from '../../../lib/sonidos'
import { aplicarYa, esperaDe } from '../../../lib/sonidos/estudioDeEric'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { datosDePrueba, estadoGuardado, marcarAnimacionVista, pedirEstado, type EstadoLogros } from './api'
import { PantallaDeMomento } from './pantallas'
import { GemaPequena, gemaVaEnPequeno } from './GemaPequena'
import { sinSonidoDeEmblema } from '../../../lib/sonidos/emblemasConPelicula'
import { animacionDeLaPantalla, clavesDe, destinoDelVuelo, ordenarComoElServidor, planificar, sonidoDeLaPantalla } from './plan'
import { volar, type DestinoVuelo } from './vuelo'
import { useMomentosUI } from './useMomentosUI'

/**
 * EL REPRODUCTOR DE SORPRESAS (Tanda 8B). Enseña lo ganado una pantalla tras otra (el orden está en `plan.ts`):
 *   - tocar la pantalla (o [Seguir]) pasa a la siguiente, y el dibujo vuela a donde se guarda (lo del destino, al botón flotante; lo de viajero, al Perfil);
 *   - [Saltar] (V91) va directo a la EXP (y al nivel o rango, si toca);
 *   - (V3) al acabar la última, se cierra la ronda. El resumen del día YA NO sale tras cada ronda: sale una vez al final del día (ver `resumenDelDia.ts`).
 *   - la EXP ganada va como una línea pequeña («+40 EXP») dentro de la primera pantalla.
 * Lo que se ha visto entero se marca como visto en el servidor (el botón late y no hay puntito); lo que se salta deja el puntito.
 */
const enElVisor = (): boolean => Boolean((window as unknown as { __estudioVisor?: unknown }).__estudioVisor)

export default function Reproductor({ momentos, exp: _exp = null, soloTipo, onTerminar }: { momentos: Momento[]; exp?: { ganada: number } | null; /** (V91) Solo para el estudio de sonidos: enseña únicamente las pantallas de este tipo. */ soloTipo?: string; onTerminar: () => void }): ReactNode {
  const pantallas = useMemo(() => planificar(ordenarComoElServidor(momentos)).filter((p) => !soloTipo || p.tipo === soloTipo), [momentos, soloTipo])
  const tripId = useSyncStore((s) => s.activeTripId)
  const [i, setI] = useState(0)
  // (V37C) Con un estado puesto a mano (la demo de logros y el estudio de sonidos), la insignia sale ya con lo que tenías, sin un primer fotograma vacío. En la app de verdad sigue pidiéndolo al servidor, como siempre.
  const [estado, setEstado] = useState<EstadoLogros | null>(() => (datosDePrueba.estado ? estadoGuardado(null) : null))
  const vistas = useRef<{ destino: string; logro: string; escalon: string }[]>([])
  const saltadas = useRef(false)
  // (V112c §2) La pantalla de gemas que la persona ha abierto en grande tocando su tarjeta pequeña (el índice de la pantalla).
  const [grande, setGrande] = useState(-1)
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let vivo = true
    void pedirEstado(tripId ?? null).then((e) => vivo && setEstado(e))
    return () => {
      vivo = false
    }
  }, [tripId])

  // Suena la pantalla que llega (la primera ya sonó al ganarla, en LogrosPorVisto).
  useEffect(() => {
    const p = pantallas[i]
    if (!p) return
    // (V52 §5) La primera pantalla ya sonó al ganarla (`reproducirMomentos`); si la ronda llegó por otro camino y nadie pidió su sonido («Y además…» sin sonido), suena ahora, con su animación.
    if (i === 0 && p.momentos.some((m) => momentosConSonido.has(m))) return
    const so = sonidoDeLaPantalla(p)
    // (P2a) En el estudio de sonidos, el visor ya hace sonar lo de la animación al empezarla (`__estudioYaSuena`): la primera pantalla no lo pide otra vez (el estallido del emblema se programaba el doble).
    if (i === 0 && ((window as unknown as { __estudioYaSuena?: string[] }).__estudioYaSuena ?? []).includes(so)) return
    // (V111h §7) El emblema de Roma suena con el .mp3 de su película, no con el del estudio.
    if (!sinSonidoDeEmblema(so, p.momentos)) {
      void sonar(so, { animacion: animacionDeLaPantalla(p) ?? undefined })
      vibrar(so)
    }
    // (V29) Los archivos de la pantalla siguiente, listos antes de que llegue (V40: con lo de Eric para esa animación).
    const sig = pantallas[i + 1]
    if (sig) prepararSonido(sonidoDeLaPantalla(sig), { animacion: animacionDeLaPantalla(sig) ?? undefined })
  }, [i, pantallas])

  // (V112c §2) Al abrir la gema en grande, suena otra vez con su animación entera.
  useEffect(() => {
    const p = grande >= 0 ? pantallas[grande] : null
    if (!p || enElVisor()) return
    const so = sonidoDeLaPantalla(p)
    void sonar(so, { animacion: animacionDeLaPantalla(p) ?? undefined })
    vibrar(so)
  }, [grande, pantallas])

  const cerrar = useCallback(() => {
    const todo = !saltadas.current
    void marcarAnimacionVista(vistas.current, true)
    useLogrosStore.getState().ponerPuntito(!todo)
    onTerminar()
  }, [onTerminar])

  const avanzar = useCallback(() => {
    const p = pantallas[i]
    if (!p) return
    setGrande(-1)
    // (V29) Saltar la animación: el sonido se corta con un fundido corto (la siguiente trae el suyo).
    cortarSonidos()
    vistas.current.push(...clavesDe(p))
    let vuela = false
    // Cada cosa vuela a su sitio: lo del destino al botón de logros, lo de viajero al Perfil (el diseño puede marcar el suyo con data-vuelo).
    for (const el of Array.from(contenedor.current?.querySelectorAll<HTMLElement>('[data-vuelo]') ?? [])) {
      const marca = el.getAttribute('data-vuelo')
      const destino: DestinoVuelo = marca === 'perfil' || marca === 'logros' ? marca : destinoDelVuelo(p.tipo)
      if (volar(el, destino) > 0) vuela = true
    }
    // (V35B) Lo ganado que vuela al botón o al Perfil suena (un solo «vuuush», aunque vuelen varias cosas a la vez), salvo dentro del visor de /admin/sonidos, que ya lo hace sonar él.
    if (vuela && !(window as unknown as { __estudioVisor?: unknown }).__estudioVisor) void sonar('vuelo')
    if (i + 1 >= pantallas.length) cerrar()
    else setI(i + 1)
  }, [i, pantallas, cerrar])

  const saltarTodo = useCallback(() => {
    saltadas.current = true
    cortarSonidos()
    // (V91 §4) [Saltar] va directo a la EXP y, si toca, al nivel o rango (la EXP de la ronda sale al cerrarla, en `onTerminar`). Lo saltado deja el puntito y sigue en el Resumen del día. Al acabar, «Tus logros» como antes.
    useMomentosUI.getState().pedirHojaAlFinal()
    cerrar()
  }, [cerrar])

  // Sin pantallas que enseñar (no debería pasar): se cierra sola.
  useEffect(() => {
    if (pantallas.length === 0) cerrar()
  }, [pantallas.length, cerrar])
  const p = pantallas[i]
  // (V40) Como el estudio: si un sonido de Eric cae ANTES del primer fotograma (ms negativos, p. ej. la medalla de oro), no se recorta: la pantalla espera ese rato. (V71 §2) Vale también para la 1.ª pantalla: su sonido ya no suena al contestar el servidor, suena con ella.
  const esperaMs = p && !enElVisor() ? Math.round(esperaDe(animacionDeLaPantalla(p) ?? '') * 1000) : 0
  const [listaLa, setListaLa] = useState(-1)
  useEffect(() => {
    if (esperaMs <= 0) return undefined
    const t = window.setTimeout(() => setListaLa(i), esperaMs)
    return () => window.clearTimeout(t)
  }, [i, esperaMs])
  // (V40) El estudio de esta pantalla puesto ya, antes de pintarla (el hueco entre pedazos lo lee al pintarse).
  useMemo(() => {
    if (p && !enElVisor()) aplicarYa(animacionDeLaPantalla(p))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, pantallas])
  if (!p) return null
  if (esperaMs > 0 && listaLa !== i) return null
  // (V112c §2) Una parada sin emblema: la gema sale en la tarjeta pequeña de abajo (la misma animación del estudio, en pequeño); al tocarla, la pantalla grande de siempre.
  if (!soloTipo && !enElVisor() && grande !== i && gemaVaEnPequeno(pantallas, i)) {
    return <GemaPequena key={`${p.id}${i}`} momentos={p.momentos} estado={estado} onAbrir={() => setGrande(i)} onFin={avanzar} />
  }
  return (
    <div ref={contenedor}>
      <PantallaDeMomento key={`${p.id}${i}`} pantalla={p} estado={estado} onSeguir={avanzar} onSaltarTodo={saltarTodo} paso={{ actual: i, total: pantallas.length }} />
    </div>
  )
}
