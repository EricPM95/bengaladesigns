import { pagoActivo } from '../../../lib/pago'
import { enviarFotoDeGaleria } from '../../../lib/logros'
import { faseDeReclamo, reclamarConFotos } from '../../../lib/reclamar'
import { todayIso } from '../../../lib/dateRange'
import type { Route } from '../../../lib/types'
import { useRef, useState } from 'react'
import { limiteDeFotos, subirFoto, type FotoViaje } from '../../../lib/fotosViaje'
import { useRouteStore } from '../../../store/useRouteStore'
import { Icono } from '../../ui/Icono'

export function IconoCamara({ className = 'h-[22px] w-[22px]' }: { className?: string }) {
  return <Icono nombre="camara" className={className} />
}

/**
 * El botón de la cámara: abre el selector del móvil (hacer una foto o elegirla de la galería) y la
 * sube al día —y a la parada, si se pasa `stopName`— del viaje actual. Muestra «Subiendo…» y, si algo
 * falla, el motivo en palabras sencillas. La ubicación de la foto sale de la parada, nunca de la foto.
 *
 * - `capture`: abre directamente la cámara en vez de dar a elegir (por defecto, el selector normal).
 * - `multiple`: permite elegir varias a la vez.
 * - `children`: si se pasa, sustituye al icono (p. ej. el texto «Subir mis fotos»).
 * - `onSubida`: recibe las fotos que sí se subieron.
 */
export function BotonFoto({
  dayId,
  dayNumber,
  stopName,
  tripId: tripIdPropio,
  etiqueta,
  capture = false,
  multiple = false,
  className,
  claseContenedor,
  style,
  children,
  onSubida,
  ruta,
}: {
  /** (V115b) La ruta de ese viaje: sin parada puesta, cada foto va sola a la suya por su ubicación. Por defecto, la abierta si es la de `tripId`. */
  ruta?: Route | null
  dayId: string
  dayNumber: number
  stopName?: string | null
  /** El viaje al que van las fotos; por defecto, el abierto (el álbum del Perfil sube a cualquier viaje). */
  tripId?: string | null
  etiqueta: string
  capture?: boolean
  multiple?: boolean
  className?: string
  /** La clase de la caja que envuelve al botón (y a su mensaje de error); por defecto, en línea. «Guarda tus recuerdos» la usa para que el botón llene su casilla. */
  claseContenedor?: string
  /** Estilo suelto del botón (el fondo de rayas y el rosa de «Guarda tus recuerdos»). */
  style?: React.CSSProperties
  children?: React.ReactNode
  onSubida?: (fotos: FotoViaje[]) => void
}) {
  const tripIdActual = useRouteStore((state) => state.route?.id ?? null)
  const tripId = tripIdPropio ?? tripIdActual
  const entrada = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function alElegir(event: React.ChangeEvent<HTMLInputElement>) {
    // Gratis: una foto por parada, así que de varias se toma la primera (la regla vive en limiteDeFotos).
    const elegidas = Array.from(event.target.files ?? [])
    const archivos = limiteDeFotos().porParada !== null ? elegidas.slice(0, 1) : elegidas
    event.target.value = ''
    if (!tripId || archivos.length === 0) return
    setSubiendo(true)
    setError(null)
    const hechas: FotoViaje[] = []
    let fallo: string | null = null
    const validas: File[] = []
    for (const file of archivos) {
      const abierta = useRouteStore.getState().route
      const { foto, error: motivo } = await subirFoto({ tripId, dayId, dayNumber, stopName, file, solaASuSitio: stopName ? null : (ruta ?? (abierta?.id === tripId ? abierta : null)) })
      if (foto) {
        hechas.push(foto)
        validas.push(file)
      } else fallo = motivo
    }
    setSubiendo(false)
    setError(fallo)
    if (hechas.length > 0) onSubida?.(hechas)
    // (V117b §1b) Con el viaje terminado (y dentro de los 30 días, con pase), las fotos de la galería también reclaman su recompensa (desde «Subir mis fotos» y desde el álbum).
    // Solo del viaje abierto. La foto ya está en el álbum: no se duplica.
    const viajeAbierto = useRouteStore.getState()
    if (validas.length > 0 && viajeAbierto.route?.id === tripId && pagoActivo() && faseDeReclamo(viajeAbierto.route, viajeAbierto.dev_simulated_today_iso ?? todayIso()) === 'despues') void reclamarConFotos(tripId, validas)
    // (V117c §1) Sin pase, la foto de la galería cuenta igual para el sello del pasaporte: se manda el hecho (~300 bytes por foto), sin pantallas.
    else if (validas.length > 0 && !pagoActivo()) for (const archivo of validas) void enviarFotoDeGaleria({ tripId, nombre: '', archivo, libre: true })
  }

  return (
    <span className={claseContenedor ?? 'inline-flex flex-col items-start'}>
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        disabled={subiendo}
        aria-label={etiqueta}
        style={style}
        className={className ?? 'inline-flex h-11 w-11 items-center justify-center rounded-full border border-text/15 text-text-soft transition-colors hover:bg-bg-hover disabled:opacity-60'}
      >
        {subiendo ? <span className="px-2 text-[12px]">Subiendo…</span> : (children ?? <IconoCamara />)}
      </button>
      <input ref={entrada} type="file" accept="image/*" multiple={multiple && limiteDeFotos().porParada === null} {...(capture ? { capture: 'environment' as const } : {})} onChange={alElegir} className="hidden" />
      {error && (
        <span role="alert" className="mt-1 max-w-[220px] text-[12px] leading-snug text-text-soft">
          {error}
        </span>
      )}
    </span>
  )
}
