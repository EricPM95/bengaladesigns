import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { ImagenDelCodigo } from './TarjetaBillete'

/**
 * (V120e; Design «Entradas compartidas» E1, F1 y E5) «LAS ENTRADAS» de la hoja de la entrada, la excursión y el free tour: [+ Foto o archivo], GRATIS (los QR se sacan en el móvil; con pase, además,
 * los nombres que lleva cada uno para repartirlos). Varios QR: uno por persona. Un solo QR con varios marcados: al guardar, «¿Esta entrada vale para los 4?». Sin consultas a Supabase.
 */
export interface EntradaSubida {
  nombre: string | null
  codigo: CodigoDelBillete
  /** (V121b §3) De quién es, ya contestado en «Este billete es de N personas». */
  personaId?: string | null
}

export async function leerLasEntradas(archivo: File): Promise<{ subidas: EntradaSubida[]; aviso: string | null; total?: { amount: number; currency: string } | null } | null> {
  const lector = await import('../../../lib/billeteLeer')
  if (estadoDelPaseParaDocumentos() === 'con') {
    const r = await lector.leerEntradasVarias(archivo)
    if (r.codigos.length > 0) return { subidas: r.codigos.map((c) => ({ nombre: c.nombre, codigo: c.codigo as CodigoDelBillete })), aviso: null, total: r.total ?? null }
  }
  const r = await lector.leerCodigosEnElMovil(archivo)
  if (!r) return null
  return { subidas: r.codigos.map((c) => ({ nombre: null, codigo: c as CodigoDelBillete })), aviso: r.conCodigo ? null : 'No hemos encontrado el código: se guarda el papel entero.' }
}

export function LasEntradas({ codigo, cuantas, onSubidas, onQuitar }: { /** La mía (o la única) ya puesta. */ codigo: CodigoDelBillete | null; /** Cuántos QR se acaban de subir. */ cuantas: number; onSubidas: (s: EntradaSubida[], total?: { amount: number; currency: string } | null) => void; onQuitar: () => void }) {
  const archivo = useRef<HTMLInputElement>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [viendo, setViendo] = useState(false)
  const foto = codigo?.dibujo ?? codigo?.imagen ?? codigo?.tarjeta ?? null
  const leer = async (f: File) => {
    setLeyendo(true)
    setAviso(null)
    const r = await leerLasEntradas(f)
    setLeyendo(false)
    if (!r) return setAviso('No hemos podido abrir ese archivo. Prueba con una captura.')
    setAviso(r.aviso)
    onSubidas(r.subidas, r.total ?? null)
  }
  const pequeno = { font: "600 12.5px 'Geist'", color: '#1C2230', border: '1px solid rgba(181,138,46,.6)', background: '#FFFDF8' } as const
  return (
    <div className="flex flex-col gap-2.5" data-las-entradas>
      <div className="flex items-center justify-between gap-2">
        <span style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>Las entradas</span>
        <span className="rounded-full px-2.5 py-1" style={{ background: '#E4F1E6', color: '#1F6B38', font: "700 10.5px 'Geist'" }}>Gratis</span>
      </div>
      <input ref={archivo} type="file" accept="image/*,application/pdf" className="hidden" data-las-entradas-archivo onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void leer(f) }} />
      {codigo ? (
        <div className="flex items-center gap-2.5 rounded-[18px] p-2.5" data-entrada-codigo-leido style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)' }}>
          <span className="flex-none rounded-xl bg-white p-1.5" style={{ border: '1px solid rgba(28,34,48,.14)' }}>
            <ImagenDelCodigo codigo={codigo} tam={52} />
          </span>
          <span className="min-w-0 flex-1 text-[13px] font-semibold text-text/70" data-las-entradas-cuantas>{cuantas > 1 ? `${cuantas} entradas` : ''}</span>
          <button type="button" onClick={() => setViendo(true)} data-las-entradas-ver className="zona-toque h-9 flex-none rounded-full px-3" style={pequeno}>Ver</button>
          <button type="button" onClick={() => archivo.current?.click()} disabled={leyendo} data-las-entradas-cambiar className="zona-toque h-9 flex-none rounded-full px-3" style={pequeno}>{leyendo ? 'Leyendo…' : 'Cambiar'}</button>
        </div>
      ) : (
        <div className="flex justify-center rounded-[18px] p-3" style={{ border: '1.5px dashed rgba(181,138,46,.55)' }}>
          <button type="button" onClick={() => archivo.current?.click()} disabled={leyendo} data-las-entradas-anadir className="zona-toque h-10 rounded-full px-4" style={pequeno}>
            {leyendo ? 'Leyendo el código…' : '+ Foto o archivo'}
          </button>
        </div>
      )}
      {codigo && (
        <button type="button" onClick={onQuitar} data-entrada-quitar-codigo className="zona-toque self-end text-[12.5px] underline underline-offset-2" style={{ color: 'oklch(0.52 0.19 25)' }}>
          Quitar
        </button>
      )}
      {aviso && <p role="status" className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {viendo && foto &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Tu entrada" className="fixed inset-0 flex items-center justify-center p-5" style={{ zIndex: 320, background: 'var(--azul-noche-degradado)' }}>
            <CruzDeHoja onCerrar={() => setViendo(false)} oscura estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
            <img src={foto} alt="Tu entrada" className="max-h-full w-full max-w-[420px] rounded-[18px] bg-white object-contain p-4" />
          </div>,
          document.body,
        )}
    </div>
  )
}

/** (E5) «¿Esta entrada vale para los 4?» · «Solo hemos encontrado un QR.» [Sí, para todos] [No, solo la mía]. */
export function HojaValeParaTodos({ personas, onSi, onNo, onClose }: { personas: number; onSi: () => void; onNo: () => void; onClose: () => void }) {
  return (
    <HojaAbajo titleId="hoja-vale-para-todos" onClose={onClose} capa={122}>
      <div data-hoja-vale-para-todos>
        <h2 id="hoja-vale-para-todos" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          ¿Esta entrada vale para los {personas}?
        </h2>
        <p className="mt-2 text-[14.5px] text-text/70">Solo hemos encontrado un QR.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" data-vale-si onClick={onSi} className="min-h-[54px] rounded-[16px] border-none px-3 text-[14.5px] font-bold" style={{ background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}>
            Sí, para todos
          </button>
          <button type="button" data-vale-no onClick={onNo} className="min-h-[54px] rounded-[16px] px-3 text-[14.5px] font-bold" style={BOTON_CLARO}>
            No, solo la mía
          </button>
        </div>
      </div>
    </HojaAbajo>
  )
}
