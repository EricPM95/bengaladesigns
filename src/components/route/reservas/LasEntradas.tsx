import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { CruzDeHoja } from '../../ui/CruzDeHoja'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { ImagenDelCodigo } from './TarjetaBillete'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { D_QR, PapeleraRoja } from './BotonesDeReserva'
import { inicialDe } from '../../../store/useViajeCompartido'
import { LINEA_UN_SOLO_ARCHIVO } from '../../../lib/reservaDelVuelo'

/** (V120e; Design «Entradas compartidas») Leer las entradas subidas: los QR se sacan en el móvil, GRATIS (con pase, además, los nombres que lleva cada uno para repartirlos). Sin consultas a Supabase. */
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

function IconoQr({ tam }: { tam: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={D_QR} />
    </svg>
  )
}

/**
 * (V124a §1, Design «Hoja de la entrada · una sola página») «LAS ENTRADAS»: un recuadro plegable por persona marcada en «¿Quién va?», igual que las tarjetas de embarque de la V123f: su cara, el QR pequeño
 * («Toca para ampliar»), la papelera y la flecha; sin entrada, «Aún sin entrada» [Subir]. Arriba, «Entradas · 3 de 4». Con una sola persona, una sola tarjeta. Subir es GRATIS (V120e).
 * Nada se guarda hasta pulsar [Guardar] en la hoja. CONSULTAS A SUPABASE: ninguna.
 */
export function LasEntradas({ ids, yoId, nombreDe, codigoDe, onArchivo, onQuitar, puedeEditar, puedeQuitar }: {
  /** Las personas marcadas (yo, la primera). Sin gente en el viaje, solo yo. */
  ids: readonly string[]
  yoId: string
  nombreDe: (id: string) => string
  codigoDe: (id: string) => CodigoDelBillete | null
  /** El archivo elegido desde la fila de una persona. Devuelve el aviso que haya que enseñar. */
  onArchivo: (id: string, archivo: File) => Promise<string | null>
  onQuitar: (id: string) => void
  puedeEditar: (id: string) => boolean
  puedeQuitar: (id: string) => boolean
}) {
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [viendo, setViendo] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef(yoId)
  const pedir = (id: string) => {
    if (leyendo) return
    desde.current = id
    archivo.current?.click()
  }
  const leer = async (f: File) => {
    const fila = ids.includes(desde.current) ? desde.current : (ids[0] ?? yoId)
    setLeyendo(fila)
    setAviso(null)
    try {
      setAviso(await onArchivo(fila, f))
    } finally {
      setLeyendo(null)
    }
  }
  const foto = (c: CodigoDelBillete | null) => c?.dibujo ?? c?.imagen ?? c?.tarjeta ?? null
  const qr = (id: string, c: CodigoDelBillete, lado: number) => (
    <button type="button" onClick={() => setViendo(id)} data-las-entradas-ver aria-label="Ampliar la entrada" className="zona-toque flex flex-none items-center justify-center overflow-hidden rounded-[8px] border-none bg-white p-[2px]" style={{ width: lado, height: lado, color: '#1C2230', boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' }}>
      {c.dibujo || c.imagen ? <ImagenDelCodigo codigo={c} tam={lado - 4} /> : <IconoQr tam={lado - 8} />}
    </button>
  )
  const papelera = (id: string) =>
    puedeQuitar(id) && (
      <span data-entrada-quitar-codigo={id} className="flex-none">
        <PapeleraRoja onClick={() => onQuitar(id)} etiqueta="Quitar la entrada" que={id === yoId ? 'tu entrada' : `la entrada de ${nombreDe(id)}`} datos="entrada-hoja" />
      </span>
    )
  const cara = (id: string) => (
    <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ font: "400 16px/1 'Instrument Serif',serif", background: id === yoId ? '#1C2230' : '#F1E8D6', color: id === yoId ? '#F3D88F' : 'rgba(28,34,48,.7)' }}>
      {inicialDe({ nombre: nombreDe(id) || null, inicial: null })}
    </span>
  )
  const varios = ids.length > 1
  const fila = (id: string) => {
    const c = codigoDe(id)
    const abiertaYa = abierta === id && puedeEditar(id) && Boolean(c)
    const resumen = c ? 'Toca para ampliar' : 'Aún sin entrada'
    const alternar = () => (c ? (puedeEditar(id) ? setAbierta(abiertaYa ? null : id) : setViendo(id)) : puedeEditar(id) && pedir(id))
    return (
      <div key={id} data-entrada-fila={id} data-entrada-abierta={abiertaYa ? '1' : '0'} {...(c ? { 'data-entrada-codigo-leido': '' } : {})} className="rounded-[20px]" style={{ background: '#FFFDF8', border: id === yoId ? '1.5px solid #B58A2E' : '1px solid rgba(181,138,46,.3)' }}>
        <div className="flex min-h-[54px] items-center gap-2 px-2.5 py-1.5">
          {cara(id)}
          {c && qr(id, c, 36)}
          <button type="button" onClick={c ? () => setViendo(id) : alternar} aria-label={`Entrada de ${nombreDe(id) || 'ti'}: ${resumen}`} className="min-w-0 flex-1 border-none bg-transparent p-0 text-left" style={{ font: c ? "600 13.5px 'Geist'" : "500 13px 'Geist'", color: c ? '#1C2230' : 'rgba(28,34,48,.55)' }}>
            {varios && id !== yoId && <span className="block truncate" style={{ font: "700 12px 'Geist'", color: '#1C2230' }}>{nombreDe(id)}</span>}
            <span className="block truncate">{resumen}</span>
          </button>
          {c ? papelera(id) : puedeEditar(id) && (
            <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-las-entradas-anadir={id} className="zona-toque h-9 flex-none rounded-full px-3.5 text-[12.5px] font-bold" style={BOTON_CLARO}>
              {leyendo === id ? 'Leyendo…' : '↥ Subir'}
            </button>
          )}
          {c && puedeEditar(id) && (
            <button type="button" onClick={() => setAbierta(abiertaYa ? null : id)} aria-expanded={abiertaYa} aria-label={abiertaYa ? 'Plegar' : 'Desplegar'} data-entrada-flecha className="zona-toque flex h-7 w-7 flex-none items-center justify-center rounded-full border-none" style={{ background: '#F1E8D6', color: 'rgba(28,34,48,.6)' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abiertaYa ? 'rotate(180deg)' : undefined }}>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
          )}
        </div>
        {abiertaYa && (
          <div className="mx-2.5 pb-2.5 pt-2.5" style={{ borderTop: '1px dashed rgba(181,138,46,.45)' }}>
            <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-las-entradas-cambiar className="zona-toque h-11 w-full rounded-[15px] text-[14px] font-bold" style={BOTON_CLARO}>
              {leyendo === id ? 'Leyendo…' : 'Cambiar el archivo'}
            </button>
          </div>
        )}
      </div>
    )
  }
  const grande = viendo ? foto(codigoDe(viendo)) : null
  const solo = ids[0] ?? yoId
  return (
    <div className="flex flex-col gap-2.5" data-las-entradas={ids.length}>
      <input ref={archivo} type="file" accept="image/*,application/pdf" className="hidden" data-las-entradas-archivo="" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void leer(f) }} />
      {varios && (
        <span data-las-entradas-cuantas style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>
          Entradas · {ids.filter((id) => codigoDe(id)).length} de {ids.length}
        </span>
      )}
      {varios || codigoDe(solo) || !puedeEditar(solo) ? (
        ids.map(fila)
      ) : (
        <BloqueSubirPapel titulo="Tu entrada" datos="las-entradas" leyendo={leyendo !== null} textoLeyendo="Leyendo el código…" onPedir={() => { desde.current = solo; return true }} onArchivo={(f) => void leer(f)} atributosAnadir={{ 'data-las-entradas-anadir': solo }} />
      )}
      {varios && (
        <span data-un-solo-archivo style={{ font: "500 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }}>
          {LINEA_UN_SOLO_ARCHIVO}
        </span>
      )}
      {aviso && <p role="status" data-las-entradas-aviso className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {grande &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label="Tu entrada" className="fixed inset-0 flex items-center justify-center p-5" style={{ zIndex: 320, background: 'var(--azul-noche-degradado)' }}>
            <CruzDeHoja onCerrar={() => setViendo(null)} oscura estilo={{ top: 'max(10px, env(safe-area-inset-top))', right: 14 }} />
            <img src={grande} alt="Tu entrada" className="max-h-full w-full max-w-[420px] rounded-[18px] bg-white object-contain p-4" />
          </div>,
          document.body,
        )}
    </div>
  )
}

/** (E5; V124b §1) «¿Es la misma para todos?» · «Solo hemos encontrado un QR.» [Sí, para todos] [No, solo para mí] (subida desde el recuadro de otra persona: «No, solo para ANA»). */
export function HojaValeParaTodos({ soloDe, onSi, onNo, onClose }: { soloDe?: string | null; onSi: () => void; onNo: () => void; onClose: () => void }) {
  return (
    <HojaAbajo titleId="hoja-vale-para-todos" onClose={onClose} capa={122}>
      <div data-hoja-vale-para-todos>
        <h2 id="hoja-vale-para-todos" data-titulo-de-hoja="1" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text">
          ¿Es la misma para todos?
        </h2>
        <p className="mt-2 text-[14.5px] text-text/70">Solo hemos encontrado un QR.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" data-vale-si onClick={onSi} className="min-h-[54px] rounded-[16px] border-none px-3 text-[14.5px] font-bold" style={{ background: 'var(--azul-noche-degradado)', color: '#FBF3E2' }}>
            Sí, para todos
          </button>
          <button type="button" data-vale-no onClick={onNo} className="min-h-[54px] rounded-[16px] px-3 text-[14.5px] font-bold" style={BOTON_CLARO}>
            No, solo para {soloDe || 'mí'}
          </button>
        </div>
      </div>
    </HojaAbajo>
  )
}
