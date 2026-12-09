import { Component, lazy, Suspense, useState, type ComponentType, type ReactNode } from 'react'
import { PantallaDeCarga, useEsperaLarga } from '../ui/PantallaDeCarga'

/**
 * MIENTRAS LLEGA UNA PANTALLA (Tanda 8B, 4b). La primera vez que se abre una pantalla partida (la ruta, Mis viajes…) se baja en ese momento; mientras llega se ve el mismo fondo de la app
 * con la cabecera (el destino, si ya hay viaje) y unas barras suaves, para que no parezca un fallo. Si la red falla justo al cargarla, no se queda en blanco: «No se ha podido cargar. [Reintentar]»,
 * que vuelve a pedirla (una carga fallida no se puede reintentar con `lazy` tal cual, así que cada reintento crea una nueva).
 */

/** (V97d) El fondo de espera: nada los primeros ~0,5 s (si la pantalla llega antes, no se ve nada) y después la pantalla de carga de toda la app (antes, la cabecera con barras grises que luego saltaban). */
export function Cargando() {
  const larga = useEsperaLarga(true)
  return (
    <div className="relative h-dvh w-full bg-bg" role="status" aria-label="Cargando">
      {larga && <PantallaDeCarga tono="crema" />}
    </div>
  )
}

/** «No se ha podido cargar. [Reintentar]»: mismo fondo y cabecera que la espera. */
function NoSePudoCargar({ onReintentar }: { onReintentar: () => void }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-bg px-8 text-center" role="alert">
      <p className="font-display text-[26px] leading-tight text-text">No se ha podido cargar.</p>
      <button type="button" onClick={onReintentar} className="h-12 rounded-full btn-champan px-7 text-[15px] font-semibold ">
        Reintentar
      </button>
    </div>
  )
}

interface LimiteProps {
  alFallar: ReactNode
  children: ReactNode
}
/** Solo coge los fallos de carga de la pantalla (los de dibujado siguen yendo al ErrorBoundary de la app). */
class LimiteDeCarga extends Component<LimiteProps, { fallo: boolean }> {
  state = { fallo: false }
  static getDerivedStateFromError(error: unknown) {
    return { fallo: esFalloDeCarga(error) }
  }
  componentDidCatch(error: unknown) {
    if (!esFalloDeCarga(error)) throw error
  }
  render() {
    return this.state.fallo ? this.props.alFallar : this.props.children
  }
}

/** Pura: ¿el error es de bajar una parte (red, archivo que ya no existe tras una versión nueva) y no de dibujar? */
export function esFalloDeCarga(error: unknown): boolean {
  const texto = error instanceof Error ? `${error.name} ${error.message}` : String(error)
  return /ChunkLoadError|Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Load failed|NetworkError/i.test(texto)
}

/**
 * Como `lazy`, pero con «No se ha podido cargar. [Reintentar]». Devuelve una pantalla normal; el `Suspense` con `<Cargando />` lo pone quien la usa.
 * El importador se llama una vez al principio (y se puede adelantar con `precargar`).
 */
export function pantallaPerezosa<P extends object>(importador: () => Promise<{ default: ComponentType<P> }>) {
  const nueva = () => lazy(importador)
  let actual = nueva()
  const Pantalla = (props: P) => {
    const [intento, repintar] = useState(0)
    const reintentar = () => {
      actual = nueva()
      repintar((n) => n + 1)
    }
    const Perezosa = actual as unknown as ComponentType<object>
    return (
      <LimiteDeCarga key={intento} alFallar={<NoSePudoCargar onReintentar={reintentar} />}>
        <Perezosa {...props} />
      </LimiteDeCarga>
    )
  }
  return Pantalla
}

// (V71) Las hojas y avisos que solo salen al pulsar algo o tras un evento se bajan aparte del arranque (peso de arranque < 340 KB). Sin fallback: no se ve nada mientras llegan (son hojas cerradas por defecto).
export function hostPerezoso(cargar: () => Promise<Record<string, unknown>>, nombre: string) {
  const Perezoso = lazy(() => cargar().then((m) => ({ default: m[nombre] as ComponentType })))
  return function HostPerezoso() {
    return (
      <Suspense fallback={null}>
        <Perezoso />
      </Suspense>
    )
  }
}
