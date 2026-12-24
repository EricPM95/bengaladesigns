import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { useRectDelMenu } from './AvisoSobreLaBarra'
import { ESTILO_TARJETA } from './marmol'

/**
 * (V112c §1, Design «Menos pantallas en HOY», capturas 04, 05, 06, 08 y 11) LA TARJETA PEQUEÑA DE ABAJO. UNA sola pieza para la gema, «Guarda un recuerdo», el Dorado cerca y la EXP:
 * mismo tamaño y mismo estilo (tarjeta de mármol de `marmol.tsx`: borde dorado fino y sombra suave, esquinas de 26), justo ENCIMA del menú de abajo (el ancho del propio menú) y por delante de TODO lo flotante
 * (la pestaña oscura de los botones flotantes está en z 99; esta, en `Z_TARJETA`), aunque estén abiertos. Menos que las pantallas completas y las hojas (z 9000).
 * UNA A LA VEZ: cada tarjeta se apunta en una cola al montarse; solo la primera se pinta (el resto espera y no empieza su reloj hasta que le toca). La del Dorado, que dura mientras haya uno cerca,
 * no entra en la cola: se aparta mientras haya otra a la vista (`useHayTarjetaPasajera`).
 */
export const Z_TARJETA = 120
const SEPARACION = 10

interface Cola {
  ids: string[]
  entra: (id: string) => void
  sale: (id: string) => void
}
const useCola = create<Cola>((set) => ({
  ids: [],
  entra: (id) => set((s) => (s.ids.includes(id) ? s : { ids: [...s.ids, id] })),
  sale: (id) => set((s) => (s.ids.includes(id) ? { ids: s.ids.filter((x) => x !== id) } : s)),
}))

/** ¿Hay alguna tarjeta pasajera (gema, recuerdo, EXP) esperando o a la vista? La del Dorado se aparta mientras tanto. */
export const useHayTarjetaPasajera = (): boolean => useCola((s) => s.ids.length > 0)

/** El turno de una tarjeta: se apunta en la cola al montarse y dice si le toca (la primera). Quien lleva un reloj (`useIrseSola`) lo para mientras no le toca. */
export function useTurnoDeTarjeta(sinCola = false): boolean {
  const id = useId()
  const primero = useCola((s) => s.ids[0])
  const hayPasajera = useHayTarjetaPasajera()
  useEffect(() => {
    if (sinCola) return undefined
    useCola.getState().entra(id)
    return () => useCola.getState().sale(id)
  }, [id, sinCola])
  return sinCola ? !hayPasajera : primero === id
}

/** (Solo pruebas) Cuántas tarjetas hay en la cola. */
export const tarjetasEnCola = (): number => useCola.getState().ids.length

/** La caja donde va la tarjeta: encima del menú de abajo, con su mismo ancho; sin menú a la vista, pegada abajo con el alto de un menú normal. */
export function useCajaDeTarjeta(): CSSProperties {
  const r = useRectDelMenu()
  if (r) return { position: 'fixed', left: r.left, width: r.width, bottom: window.innerHeight - r.top + SEPARACION }
  return { position: 'fixed', left: 12, right: 12, bottom: `calc(76px + max(0.625rem, env(safe-area-inset-bottom)) + ${SEPARACION}px)` }
}

export interface PropsTarjetaDeAbajo {
  children: ReactNode
  /** Atributos `data-…` (para las pruebas y para quien la busque). */
  datos?: Record<string, string>
  /** Etiqueta para lectores de pantalla. */
  etiqueta: string
  /** Toda la tarjeta se toca (la gema y la EXP abren su pantalla grande). Sin esto, la tarjeta no es un botón. */
  alTocar?: () => void
  /** Se va hacia abajo (la animación de salida). */
  saliendo?: boolean
  /** La rayita dorada de abajo que se acorta mientras dura (ms); sin ella, no hay. */
  lineaMs?: number
  /** Si le toca (`useTurnoDeTarjeta`): hasta entonces no se pinta. */
  toca: boolean
  /** (V117c) Por delante de una pantalla completa (la EXP del sello). */
  z?: number
  className?: string
  estilo?: CSSProperties
}

/**
 * La tarjeta. Devuelve null mientras no le toca. Sus hijos solo se montan cuando le toca (así su reloj y su animación empiezan entonces).
 */
export function TarjetaDeAbajo({ children, datos, etiqueta, alTocar, saliendo = false, lineaMs, toca, className = '', estilo, z = Z_TARJETA }: PropsTarjetaDeAbajo): ReactNode {
  const caja = useCajaDeTarjeta()
  if (!toca) return null
  const Raiz = alTocar ? 'button' : 'div'
  return createPortal(
    <div
      role="status"
      aria-label={etiqueta}
      data-tarjeta-de-abajo="1"
      {...datos}
      className={`${className}`}
      style={{ ...caja, zIndex: z, boxSizing: 'border-box', pointerEvents: 'none', animation: saliendo ? 'tarjetaSale .26s ease-in both' : 'tarjetaEntra .38s cubic-bezier(.2,.8,.2,1) both' }}
    >
      <style>{'@keyframes tarjetaEntra{from{opacity:0;transform:translateY(34px)}to{opacity:1;transform:none}}@keyframes tarjetaSale{from{opacity:1;transform:none}to{opacity:0;transform:translateY(34px)}}@media (prefers-reduced-motion: reduce){[data-tarjeta-de-abajo]{animation-duration:.01ms!important}}'}</style>
      <Raiz
        {...(alTocar ? { type: 'button' as const, onClick: alTocar } : {})}
        className="relative block w-full overflow-hidden border-0 p-0 text-left"
        style={{ ...ESTILO_TARJETA, borderRadius: 26, pointerEvents: 'auto', color: '#1C2230', font: "400 13px 'Geist',system-ui,sans-serif", WebkitTapHighlightColor: 'transparent', cursor: alTocar ? 'pointer' : 'default', ...estilo }}
      >
        {children}
        {lineaMs && lineaMs > 0 && (
          <span aria-hidden="true" data-tarjeta-linea="1" style={{ position: 'absolute', left: 14, right: 14, bottom: 0, height: 2.5, borderRadius: 2, background: 'linear-gradient(90deg,#B5821C,#E9C77A)', transformOrigin: '0 50%', animation: `avisoLinea ${lineaMs}ms linear both`, pointerEvents: 'none' }} />
        )}
      </Raiz>
    </div>,
    document.body,
  )
}

/**
 * El reloj de una tarjeta que se va sola: pasados `ms` empieza la salida (260 ms) y después llama a `alIrse`. `parar` (se ha tocado) detiene el reloj para siempre.
 * Devuelve `saliendo` para la animación de salida. Con `ms` = 0 no se va sola.
 */
export function useIrseSola(ms: number, alIrse: () => void, parar = false): { saliendo: boolean; irseYa: () => void } {
  const [saliendo, setSaliendo] = useState(false)
  const fin = useRef(alIrse)
  fin.current = alIrse
  const salir = useRef<number | null>(null)
  const sonado = useRef(false)
  const irseYa = () => {
    if (sonado.current) return
    sonado.current = true
    setSaliendo(true)
    salir.current = window.setTimeout(() => fin.current(), 260)
  }
  useEffect(() => {
    if (!ms || parar) return undefined
    const h = window.setTimeout(irseYa, ms)
    return () => window.clearTimeout(h)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, parar])
  useEffect(() => () => {
    if (salir.current) window.clearTimeout(salir.current)
  }, [])
  return { saliendo, irseYa }
}
