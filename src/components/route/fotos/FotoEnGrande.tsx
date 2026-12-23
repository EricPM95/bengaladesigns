import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { FotoViaje } from '../../../lib/fotosViaje'
import { Icono } from '../../ui/Icono'
import { BotonGuardarEnGaleria } from './BotonGuardarEnGaleria'
import { BOTON_ORO } from '../../ui/botonesOro'

/**
 * Una foto del viaje en grande (Tanda 6z6): la grande («foto.url») solo se descarga aquí, al abrirla; las listas enseñan la copia pequeña. Un toque (o Escape) la cierra.
 * (V103i, Design «TUS RECUERDOS · LA FOTO EN GRANDE») Con `onBorrar` («Tus recuerdos») lleva una papelera al lado de la cruz; al tocarla, la pregunta de la app («¿Borrar esta foto?» [Cancelar] [Borrar]).
 */
export function FotoEnGrande({ foto, onCerrar, onBorrar, sinUbicacion = false, onSubirDesdeLaGaleria, titulo, onCambiarLugar }: {
  /** (V115b) Parada y día, arriba a la izquierda, y [Cambiar lugar] abajo (el álbum). */
  titulo?: string
  onCambiarLugar?: (foto: FotoViaje) => void; foto: FotoViaje | null; onCerrar: () => void; onBorrar?: (foto: FotoViaje) => void; /** (V113w) La foto se hizo sin ubicación: se explica y se ofrece [Subir desde mi galería]. */ sinUbicacion?: boolean; onSubirDesdeLaGaleria?: () => void }) {
  const [preguntando, setPreguntando] = useState<string | null>(null)
  useEffect(() => {
    if (!foto) return
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [foto, onCerrar])
  if (!foto || !foto.url) return null
  return createPortal(
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#1C2230]/90 p-3" role="dialog" aria-modal="true" aria-label="Foto en grande" onClick={onCerrar}>
      <img src={foto.url} alt={foto.stopName ?? 'Foto del viaje'} className="max-h-full max-w-full rounded-xl object-contain" />
      {/* (HOY2b 7) Guardarla en la galería del móvil, a su calidad original. */}
      {sinUbicacion && onSubirDesdeLaGaleria ? (
        <div data-foto-sin-ubicacion-hoja className="hoja-marmol absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-[520px] flex-col gap-2 px-[18px] pb-7 pt-5" style={{ borderRadius: '32px 32px 0 0', background: '#FFF8EC', color: '#1C2230' }} onClick={(e) => e.stopPropagation()}>
          <span style={{ font: "400 26px/1.1 'Instrument Serif',serif" }}>Foto sin ubicación</span>
          <span style={{ font: "400 14px/1.45 'Geist'", color: 'rgba(28,34,48,.68)' }}>Esta foto se hizo sin ubicación y no podemos saber dónde estabas. Si la hiciste también con la cámara de tu móvil, súbela y lo comprobamos.</span>
          <button type="button" onClick={onSubirDesdeLaGaleria} data-subir-desde-galeria className="mt-2 flex items-center justify-center" style={{ ...BOTON_ORO, height: 54, borderRadius: 16, font: "700 16px 'Geist'", border: 'none', cursor: 'pointer' }}>
            Subir desde mi galería
          </button>
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-5 flex flex-wrap justify-center gap-2.5 px-4" onClick={(e) => e.stopPropagation()}>
          {onCambiarLugar && (
            <button type="button" data-foto-cambiar-lugar onClick={() => onCambiarLugar(foto)} className="flex h-10 items-center gap-2 rounded-full bg-[#FFFDF8] px-4 text-[14px] font-semibold text-[#1C2230]">
              <span aria-hidden="true">📍</span>
              Cambiar lugar
            </button>
          )}
          <BotonGuardarEnGaleria foto={foto.urlOriginal || foto.url} className="bg-[#1C2230]/70" />
        </div>
      )}
      {titulo && <span data-foto-titulo className="absolute left-4 top-6 max-w-[60%] text-[14px] font-semibold text-[#FFFDF8]">{titulo}</span>}
      <div className="absolute right-4 top-4 flex gap-2.5" onClick={(e) => e.stopPropagation()}>
        {onBorrar && (
          <button type="button" onClick={() => setPreguntando(foto.id)} aria-label="Borrar foto" data-foto-borrar className="zona-toque flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFDF8]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B3263E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
            </svg>
          </button>
        )}
        <button type="button" onClick={onCerrar} aria-label="Cerrar" data-foto-cerrar className="zona-toque flex h-10 w-10 items-center justify-center rounded-full bg-[#FFFDF8] text-[#1C2230]">
          <Icono nombre="cerrar" size={16} />
        </button>
      </div>
      {onBorrar && preguntando === foto.id && (
        <div className="absolute inset-0 flex items-center justify-center px-7" style={{ background: 'rgba(14,18,28,.55)' }} onClick={(e) => e.stopPropagation()}>
          <div role="alertdialog" aria-label="¿Borrar esta foto?" data-foto-confirmar className="flex w-full max-w-[400px] flex-col gap-1.5" style={{ borderRadius: 24, background: '#FFF8EC', color: '#1C2230', padding: '24px 20px 18px', boxShadow: '0 24px 50px -20px rgba(0,0,0,.6)' }}>
            <span style={{ font: "400 26px/1.1 'Instrument Serif',serif" }}>¿Borrar esta foto?</span>
            <span style={{ font: "400 15px/1.35 'Geist'", color: '#5F6470' }}>Se quitará también de tu álbum.</span>
            <div className="mt-4 flex gap-2.5">
              <button type="button" onClick={() => setPreguntando(null)} data-foto-confirmar-no className="h-12 flex-1" style={{ borderRadius: 14, border: '1px solid rgba(28,34,48,.18)', background: '#FFFDF8', color: '#1C2230', font: "600 15px 'Geist'" }}>
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreguntando(null)
                  onBorrar(foto)
                }}
                data-foto-confirmar-si
                className="h-12 flex-1"
                style={{ borderRadius: 14, border: '1px solid #F0C2C9', background: '#FBE4E7', color: '#B3263E', font: "700 15px 'Geist'" }}
              >
                Borrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body,
  )
}
