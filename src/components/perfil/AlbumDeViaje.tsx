import { useRef, useState } from 'react'
import { useFotosSinUbicacion } from '../../lib/fotosSinUbicacion'
import { reclamarConFotos, useReclamarStore } from '../../lib/reclamar'
import { useRouteStore } from '../../store/useRouteStore'
import { avisarFallo } from '../../lib/avisoDeFallo'
import { ImagenConFundido } from '../ui/ImagenConFundido'
import { borrarFoto, limiteDeFotos, urlParaMostrar, type FotoViaje } from '../../lib/fotosViaje'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { diaParaFotoSuelta, type ResumenViaje } from '../../lib/viajesPerfil'
import { BotonFoto } from '../route/fotos/BotonFoto'
import { FotoEnGrande } from '../route/fotos/FotoEnGrande'
import { Icono } from '../ui/Icono'

/** El texto del botón de subir: «Cambiar foto» si ese sitio ya tiene la suya (gratis), «Añadir foto» en la gratis y «Añadir fotos» en la de pago (varias a la vez). En el álbum solo lo lleva la de pago. */
export function etiquetaAnadirFoto(modo: 'anadir' | 'cambiar'): string {
  if (modo === 'cambiar') return 'Cambiar foto'
  return limiteDeFotos().porParada === null ? 'Añadir fotos' : 'Añadir foto'
}

/** Las fotos del álbum, todas juntas y en orden: por día y, dentro del día, por hora de subida. (Por dentro cada foto sigue guardando su día y su parada; aquí no se enseñan así.) */
export function ordenDelAlbum(fotos: FotoViaje[]): FotoViaje[] {
  return [...fotos].sort((a, b) => a.dayNumber - b.dayNumber || a.createdAt.localeCompare(b.createdAt))
}

/** (V113w) El iconito de «hecha sin ubicación»: el pin tachado, en un círculo azul noche con el trazo dorado. */
function IconoSinUbicacion() {
  return (
    <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full" style={{ background: 'var(--azul-noche)', boxShadow: '0 0 0 1.5px rgba(255,253,248,.9)' }}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#F3D88F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21zM12 7.5a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6zM4 4l16 16" />
      </svg>
    </span>
  )
}

/** La cuadrícula del álbum: todas las fotos juntas, sin títulos ni agrupar; tocar una la abre en grande y «Eliminar» la quita de verdad (con confirmación de una línea). */
export function CuadriculaDeFotos({ fotos, conMargen = false }: { fotos: FotoViaje[]; conMargen?: boolean }) {
  const [confirmando, setConfirmando] = useState<string | null>(null)
  // (V99) La foto desaparece en el toque; se borra por detrás y, si no se puede, vuelve.
  const [quitadas, setQuitadas] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [grande, setGrande] = useState<FotoViaje | null>(null)
  // (V113w) Las hechas sin ubicación llevan un iconito y, al abrirlas, [Subir desde mi galería].
  const sinUbicacion = useFotosSinUbicacion(fotos)
  const rutaId = useRouteStore((st) => st.route?.id ?? null)
  const entrada = useRef<HTMLInputElement>(null)
  const laQueSeCambia = useRef<FotoViaje | null>(null)

  // La foto que se sube se comprueba (por si gana algo) y, si vale, ocupa el sitio de la que no tenía ubicación (mismo día y parada).
  async function cambiarPorLaDeLaGaleria(archivo: File) {
    const vieja = laQueSeCambia.current
    laQueSeCambia.current = null
    if (!vieja) return
    const antes = useReclamarStore.getState().noValen.length
    // (V113z) La foto nueva se queda en el MISMO hueco del álbum que la que sustituye (mismo día y misma parada).
    await reclamarConFotos(rutaId ?? vieja.tripId, [archivo], { dayId: vieja.dayId, dayNumber: vieja.dayNumber, stopName: vieja.stopName })
    if (useReclamarStore.getState().noValen.length > antes) return
    const motivo = await borrarFoto(vieja)
    if (motivo) avisarFallo(motivo)
  }

  async function eliminar(foto: FotoViaje) {
    setError(null)
    setConfirmando(null)
    setQuitadas((q) => [...q, foto.id])
    const motivo = await borrarFoto(foto)
    if (!motivo) return
    setQuitadas((q) => q.filter((id) => id !== foto.id))
    avisarFallo(motivo)
  }

  return (
    <>
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-text-soft">
          {error}
        </p>
      )}
      {fotos.length > 0 && (
        <ul className={`grid grid-cols-3 gap-1.5 ${conMargen ? 'mt-4' : ''}`} data-cuadricula-album>
          {ordenDelAlbum(fotos).filter((f) => !quitadas.includes(f.id)).map((foto) => (
            <li key={foto.id} className="relative overflow-hidden rounded-xl bg-bg-hover">
              {urlParaMostrar(foto) ? <div onClick={() => setGrande(foto)} role="img" aria-label={foto.stopName ?? 'Foto del viaje'} className="relative aspect-square w-full cursor-zoom-in"><ImagenConFundido src={urlParaMostrar(foto)} loading="lazy" fondo="transparent" />{sinUbicacion.has(foto.id) && <span data-foto-sin-ubicacion className="absolute right-1 top-1"><IconoSinUbicacion /></span>}</div> : <div className="aspect-square w-full" />}
              {confirmando === foto.id ? (
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-bg-card/95 px-2 py-1.5 text-[11.5px] leading-tight text-text">
                  <span>¿Quitamos esta foto?</span>
                  <span className="flex gap-3">
                    <button type="button" onClick={() => void eliminar(foto)} className="font-medium text-text underline underline-offset-2">
                      Sí
                    </button>
                    <button type="button" onClick={() => setConfirmando(null)} className="text-text-soft">
                      No
                    </button>
                  </span>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmando(foto.id)} className="absolute bottom-1 right-1 rounded-full bg-bg-card/90 px-2.5 py-1 text-[11px] text-text-soft">
                  Eliminar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {fotos.some((f) => sinUbicacion.has(f.id)) && (
        <p data-leyenda-sin-ubicacion className="mt-3 flex items-center gap-2 text-[12.5px] text-text-soft">
          <IconoSinUbicacion />
          Hecha sin ubicación
        </p>
      )}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        hidden
        data-subir-sin-ubicacion
        onChange={(e) => {
          const a = e.target.files?.[0]
          e.target.value = ''
          if (a) void cambiarPorLaDeLaGaleria(a)
        }}
      />
      <FotoEnGrande
        foto={grande}
        onCerrar={() => setGrande(null)}
        sinUbicacion={grande ? sinUbicacion.has(grande.id) : false}
        onSubirDesdeLaGaleria={() => {
          laQueSeCambia.current = grande
          setGrande(null)
          entrada.current?.click()
        }}
      />
    </>
  )
}

/**
 * El álbum de un viaje (Tanda 6z6 y 6y4): TODAS las fotos del viaje juntas en una cuadrícula, sin filtros ni títulos por día ni por lugar —es el álbum del viaje, no el de cada parada—.
 * Gratis: no lleva [Añadir fotos] (se añaden desde la ficha de cada parada, una por parada); de pago: sí lo lleva y no hay límite. La regla vive en `fotosViaje.ts` (`limiteDeFotos`).
 * Todas las fotos van al mismo viaje.
 */
export function AlbumDeViaje({ viaje }: { viaje: ResumenViaje }) {
  const { fotos, cargando } = useFotosViaje(viaje.id)
  const dePago = limiteDeFotos().porParada === null
  const diaDestino = diaParaFotoSuelta(viaje.route, fotos, dePago)

  return (
    <section aria-label="Álbum del viaje" data-album-del-viaje>
      {dePago && diaDestino && (
        <BotonFoto
          tripId={viaje.id}
          dayId={diaDestino.id}
          dayNumber={diaDestino.dayNumber}
          stopName={null}
          etiqueta={etiquetaAnadirFoto('anadir')}
          multiple
          className="inline-flex h-11 items-center gap-2 rounded-full btn-champan px-5 text-[14.5px] font-medium disabled:opacity-60"
        >
          <Icono nombre="camara" size={18} />
          {etiquetaAnadirFoto('anadir')}
        </BotonFoto>
      )}
      {!cargando && fotos.length === 0 && (
        <p className="mt-1 text-[14.5px] leading-snug text-text-soft">{dePago ? 'Aquí irán las fotos de tu viaje.' : 'Aquí irán las fotos de tu viaje. Se añaden desde la ficha de cada parada.'}</p>
      )}
      <CuadriculaDeFotos fotos={fotos} conMargen={dePago} />
    </section>
  )
}
