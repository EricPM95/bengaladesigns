import { LeyendoConQr } from './LeyendoConQr'
import { tonoDePersona } from '../../../lib/ninos'
import { useRef, useState } from 'react'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { CodigoPantallaCompleta, ImagenDelCodigo } from './TarjetaBillete'
import { VisorDeDocumento } from './DocumentoDeReserva'
import { BloqueSubirPapel } from './BloqueSubirPapel'
import { D_QR, PapeleraRoja } from './BotonesDeReserva'
import { inicialDe } from '../../../store/useViajeCompartido'
import { FilaTicket } from './FilaTicket'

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
  return { subidas: r.codigos.map((c) => ({ nombre: null, codigo: c as CodigoDelBillete })), aviso: r.conCodigo ? null : 'No hemos encontrado el código: se guarda el archivo entero.' }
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
 * («Toca para ampliar»), el ojito y la papelera (V129o: sin flecha); sin entrada, «Aún sin entrada» [Subir]. Arriba, «Entradas · 3 de 4». Con una sola persona, una sola tarjeta. Subir es GRATIS (V120e).
 * Nada se guarda hasta pulsar [Guardar] en la hoja. CONSULTAS A SUPABASE: ninguna.
 */
export function LasEntradas({ ids, yoId, nombreDe, codigoDe, onArchivo, onQuitar, puedeEditar, puedeQuitar, titulo, cuando = '' }: {
  /** (V129o §2) Para la tarjeta grande: el nombre del sitio y el día. */
  titulo?: string
  cuando?: string
  /** Las personas marcadas (yo, la primera). Sin gente en el viaje, solo yo. */
  ids: readonly string[]
  yoId: string
  nombreDe: (id: string) => string
  codigoDe: (id: string) => CodigoDelBillete | null
  /** El archivo elegido desde la fila de una persona. Devuelve el aviso que haya que enseñar. */
  onArchivo: (id: string, archivo: File[]) => Promise<string | null>
  onQuitar: (id: string) => void
  puedeEditar: (id: string) => boolean
  puedeQuitar: (id: string) => boolean
}) {
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [mirando, setMirando] = useState<string | null>(null)
  const [viendo, setViendo] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef(yoId)
  const pedir = (id: string) => {
    if (leyendo) return
    desde.current = id
    archivo.current?.click()
  }
  const leer = async (f: File[]) => {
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
        <PapeleraRoja onClick={() => onQuitar(id)} pregunta={`¿Seguro que quieres quitar ${id === yoId ? 'tu entrada' : `la entrada de ${nombreDe(id)}`}?`} boton="Sí, quitar" etiqueta="Quitar la entrada" que={id === yoId ? 'tu entrada' : `la entrada de ${nombreDe(id)}`} datos="entrada-hoja" />
      </span>
    )
  const cara = (id: string) => {
    const tono = tonoDePersona({ id, esAdmin: id === yoId })
    return (
      <span aria-hidden="true" className="flex h-[34px] w-[34px] flex-none items-center justify-center rounded-full" style={{ font: "400 16px/1 'Instrument Serif',serif", background: tono.fondo, color: tono.texto }}>
        {inicialDe({ nombre: nombreDe(id) || null, inicial: null })}
      </span>
    )
  }
  const varios = ids.length > 1
  const fila = (id: string) => {
    const c = codigoDe(id)
    const nombre = id === yoId || !nombreDe(id) ? 'TÚ' : nombreDe(id)
    return (
      <FilaTicket
        key={id}
        forma="entrada"
        propia={id === yoId}
        data-entrada-fila={id}
        {...(c ? { 'data-entrada-codigo-leido': '' } : {})}
        fila={
          <div className="flex min-w-0 flex-1 items-center gap-2 px-3.5 py-1.5">
            {cara(id)}
            <button type="button" onClick={() => (c ? setViendo(id) : puedeEditar(id) && pedir(id))} aria-label={`Entrada de ${nombreDe(id) || 'ti'}: ${c ? 'Ampliar' : 'Aún sin entrada'}`} className="flex min-w-0 flex-1 flex-col gap-0.5 border-none bg-transparent p-0 text-left">
              <span className="block truncate" data-entrada-nombre style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>{nombre}</span>
              {!c && <span className="block truncate" style={{ font: "500 11.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>Aún sin entrada</span>}
            </button>
            {c && qr(id, c, 40)}
            {c ? papelera(id) : puedeEditar(id) && (
              <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-las-entradas-anadir={id} className="zona-toque h-9 flex-none rounded-full px-3.5 text-[12.5px] font-bold" style={BOTON_CLARO}>
                {leyendo === id ? 'Leyendo…' : '↥ Subir'}
              </button>
            )}
          </div>
        }
      />
    )
  }
  const papel = mirando && codigoDe(mirando) ? foto(codigoDe(mirando)) : null
  // (V129o §2) La MISMA tarjeta grande que las de embarque: se desliza entre las personas que van.
  const paginas = ids.map((id) => ({ id, nombre: id === yoId ? 'TÚ' : nombreDe(id) || 'Alguien', codigo: codigoDe(id), pie: id === yoId ? '' : `Entrada de ${nombreDe(id) || 'otra persona'}`, personaId: id }))
  const tocada = viendo ? paginas.findIndex((p) => p.id === viendo) : -1
  const solo = ids[0] ?? yoId
  return (
    <div className="flex flex-col gap-2.5" data-las-entradas={ids.length}>
      {leyendo !== null && <LeyendoConQr que="entrada" />}
      <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" data-las-entradas-archivo="" onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void leer(fs) }} />
      {varios && (
        <span data-las-entradas-cuantas style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>
          Entradas · {ids.filter((id) => codigoDe(id)).length} de {ids.length}
        </span>
      )}
      {varios || codigoDe(solo) || !puedeEditar(solo) ? (
        ids.map(fila)
      ) : (
        <BloqueSubirPapel titulo="Tu entrada" bloque="entrada" icono="qr" datos="las-entradas" leyendo={leyendo !== null} textoLeyendo="Leyendo el código…" onPedir={() => { desde.current = solo; return true }} onArchivo={(f) => void leer([f])} atributosAnadir={{ 'data-las-entradas-anadir': solo }} />
      )}
      {ids.length > 1 && <p data-linea-de-golpe className="m-0 text-[12.5px] leading-[1.4] text-text/65">Puedes subirlas una a una o todas de golpe desde cualquier fila.</p>}
      {aviso && <p role="status" data-las-entradas-aviso className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {papel && <VisorDeDocumento url={papel} titulo="La entrada" onClose={() => setMirando(null)} />}
      {tocada >= 0 && (
        <CodigoPantallaCompleta
          rotulo={tocada === 0 ? 'Tu entrada' : 'Entrada'}
          titulo={titulo || 'Tu entrada'}
          cuando={cuando}
          codigo={paginas[0].codigo}
          nombreDelPrimero={paginas[0].nombre}
          quienId={paginas[0].personaId}
          pie={paginas[0].pie}
          otros={paginas.slice(1)}
          inicial={tocada}
          sinCodigo={{
            puede: (i) => puedeEditar(paginas[i].id),
            subir: (i) => {
              pedir(paginas[i].id)
              setViendo(null)
            },
          }}
          onClose={() => setViendo(null)}
        />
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
