import { useState } from 'react'
import { createPortal } from 'react-dom'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { ConHojaDeEliminar } from './BotonesDeReserva'
import { ImagenDelCodigo } from './TarjetaBillete'

/**
 * (V124a §3) EL PAPEL DE UNA RESERVA DENTRO DE SU HOJA (tren, autobús, ferry y «otra»): el mismo bloque de subir de toda la app (`BloqueSubirPapel`). El código se saca en el móvil, GRATIS y sin IA.
 * Nada se guarda hasta pulsar [Guardar] en la hoja. CONSULTAS A SUPABASE: ninguna.
 */
export function PapelDeLaReserva({ titulo, codigo, onPoner, datos }: { titulo: string; codigo: CodigoDelBillete | null; onPoner: (c: CodigoDelBillete | null) => void; datos: string }) {
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [viendo, setViendo] = useState(false)
  const foto = codigo?.tarjeta ?? codigo?.imagen ?? codigo?.dibujo ?? null
  const leer = async (f: File) => {
    setLeyendo(true)
    setAviso(null)
    const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const r = await leerTarjetaEnElMovil(f)
    setLeyendo(false)
    if (!r) return setAviso('No hemos podido abrir ese archivo. Prueba con una captura.')
    if (!r.conCodigo) setAviso('No hemos encontrado el código: se guarda el papel entero.')
    onPoner(r.codigo)
  }
  const pequeno = { ...BOTON_CLARO, borderRadius: 999, font: "600 12.5px 'Geist'" }
  return (
    <div className="flex flex-col gap-2" data-papel-de-la-reserva={datos}>
      <BloqueSubirPapel
        titulo={titulo}
        seccion
        datos={datos}
        leyendo={leyendo}
        textoLeyendo="Leyendo el código…"
        onArchivo={(f) => void leer(f)}
        atributosArchivo={{ 'data-papel-archivo': '' }}
        atributosAnadir={{ 'data-papel-anadir': '' }}
        puesto={codigo ? (pedir) => ({
          miniatura: codigo.dibujo || codigo.imagen ? (
            <span className="flex-none rounded-xl bg-white p-1.5" style={{ border: '1px solid rgba(28,34,48,.14)' }}>
              <ImagenDelCodigo codigo={codigo} tam={52} />
            </span>
          ) : undefined,
          texto: <span>Guardado</span>,
          botones: (
            <span className="flex flex-none gap-2">
              <button type="button" onClick={() => setViendo(true)} data-papel-ver className="zona-toque h-9 flex-none px-3" style={pequeno}>Ver</button>
              <button type="button" onClick={pedir} disabled={leyendo} data-papel-cambiar className="zona-toque h-9 flex-none px-3" style={pequeno}>{leyendo ? 'Leyendo…' : 'Cambiar'}</button>
            </span>
          ),
        }) : null}
      >
        {codigo && (
          <ConHojaDeEliminar que={titulo === 'La reserva' ? 'el papel de la reserva' : titulo.charAt(0).toLowerCase() + titulo.slice(1)} datos="papel-hoja" onEliminar={() => onPoner(null)}>
            {(abrir) => (
              <button type="button" onClick={abrir} data-papel-quitar className="zona-toque self-end text-[12.5px] underline underline-offset-2" style={{ color: 'oklch(0.52 0.19 25)' }}>
                Quitar
              </button>
            )}
          </ConHojaDeEliminar>
        )}
        {aviso && <p role="status" className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      </BloqueSubirPapel>
      {viendo && foto &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={titulo} className="fixed inset-0 flex items-center justify-center p-5" style={{ zIndex: 320, background: 'var(--azul-noche-degradado)' }}>
            <CruzDeHoja onCerrar={() => setViendo(false)} oscura estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
            <img src={foto} alt={titulo} className="max-h-full w-full max-w-[420px] rounded-[18px] bg-white object-contain p-4" />
          </div>,
          document.body,
        )}
    </div>
  )
}
