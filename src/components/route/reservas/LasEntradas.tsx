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
import { FilaUnQr } from './ReservaEnGrupo'
import { TituloDeSeccionDeHoja } from './MasDatosDeHoja'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { contadorDeEntradas, unSoloCodigoParaTodos } from '../../../lib/entradaEnGrupo'
import { ReservasSubidas, type UsoDeReservasSubidas } from './ReservasSubidas'
import { FilasSinDueno, HojaDeQuienEsEste, type UsoDeCodigosSueltos, type UsoDeSinEntrada } from './CodigosSueltos'
import type { Persona } from '../../../store/useViajeCompartido'

/** (V120e; Design «Entradas compartidas») Leer las entradas subidas: los QR se sacan en el móvil, GRATIS (con pase, además, los nombres que lleva cada uno para repartirlos). Sin consultas a Supabase. */
export interface EntradaSubida {
  nombre: string | null
  codigo: CodigoDelBillete
  /** (V121b §3) De quién es, ya contestado en «Este billete es de N personas». */
  personaId?: string | null
  /** (V133a) El texto del papel que tiene al lado (PDF); vacío en fotos y capturas. */
  trozo?: string
}

export async function leerLasEntradas(archivo: File): Promise<{ subidas: EntradaSubida[]; aviso: string | null; total?: { amount: number; currency: string } | null } | null> {
  const lector = await import('../../../lib/billeteLeer')
  // (V133a §1) Los códigos y el texto de al lado se leen SIEMPRE en el móvil, gratis; con pase, además, los nombres que ve la IA.
  const r = await lector.leerCodigosEnElMovil(archivo)
  const trozos = r?.conCodigo ? await lector.trozosDeCodigos(archivo, r.codigos) : []
  const trozoDe = (texto: string | null | undefined) => trozos[r?.codigos.findIndex((c) => c.texto === texto) ?? -1] ?? ''
  if (estadoDelPaseParaDocumentos() === 'con') {
    const ia = await lector.leerEntradasVarias(archivo)
    if (ia.codigos.length > 0) return { subidas: ia.codigos.map((c) => ({ nombre: c.nombre, codigo: c.codigo as CodigoDelBillete, trozo: trozoDe(c.codigo.texto) })), aviso: null, total: ia.total ?? null }
  }
  if (!r) return null
  return { subidas: r.codigos.map((c, i) => ({ nombre: null, codigo: c as CodigoDelBillete, trozo: trozos[i] ?? '' })), aviso: r.conCodigo ? null : 'No hemos encontrado el código: se guarda el archivo entero.' }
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
export function LasEntradas({ ids, yoId, nombreDe, codigoDe, onArchivo, onQuitar, puedeEditar, puedeQuitar, titulo, cuando = '', personaDe = () => null, esNino = () => false, onQuitarLaReserva, reservas, freeTour = false, bloque = 'entrada', sueltos, gente: todos = [], onColocar, onEntraEnElViaje, sinEntrada, sonReservas = false }: {
  /** (V133c §3) En excursiones, actividades y «otra» se llaman reservas. */
  sonReservas?: boolean
  /** (V133b §1) «No necesita entrada», para niños y bebés. */
  sinEntrada?: UsoDeSinEntrada
  /** (V133a §2) Los códigos sin dueño y cómo pasar un código de una persona a otra (null: se queda sin él). */
  sueltos?: UsoDeCodigosSueltos
  gente?: readonly Persona[]
  onColocar?: (cambios: Record<string, EntradaSubida | null>) => void
  /** Quien se añade desde «Otra persona»: queda marcada en «¿Quién va?». */
  onEntraEnElViaje?: (id: string) => void
  /** (V132g §2) De qué bloque es el papel: «Otra reserva» vale para todo y no lo manda a ningún otro sitio. */
  bloque?: 'entrada' | 'otra'
  /** (V132g §1) Los archivos guardados de la reserva: «La reserva», cada uno con su ojo y papelera, y «+ Subir otra reserva». */
  reservas?: UsoDeReservasSubidas
  /** (V132g §1, E4) Un Free Tour no tiene QR: con la reserva subida, solo las caras de quien va. */
  freeTour?: boolean
  /** (V132c §1) La persona del viaje (sus caras) y si es un niño o un bebé. */
  personaDe?: (id: string) => Persona | null
  esNino?: (id: string) => boolean
  /** (V132c §1) La papelera de «La reserva», con un solo QR para todos. */
  onQuitarLaReserva?: () => void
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
  /** (V133a §2) La hoja «¿De quién es…?»: de una persona o de un código sin dueño. */
  const [dequien, setDequien] = useState<{ persona: string } | { suelto: string } | null>(null)
  const listaSueltos = sueltos?.lista ?? []
  const [abierta, setAbierta] = useState<string | null>(null)
  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef(yoId)
  const delBloque = useRef(false)
  const pedir = (id: string) => {
    if (leyendo) return
    desde.current = id
    delBloque.current = false
    archivo.current?.click()
  }
  const leer = async (f: File[]) => {
    const fila = ids.includes(desde.current) ? desde.current : (ids[0] ?? yoId)
    setLeyendo(fila)
    setAviso(null)
    try {
      // (V132a §3) Desde «Sube tu reserva», un papel que es claramente de otro bloque se manda allí.
      if (delBloque.current && f.length === 1 && (await desviarSiNoEsDeAqui(f[0], bloque))) return
      setAviso(await onArchivo(fila, f))
    } finally {
      setLeyendo(null)
    }
  }
  /** (V133a §2) Tocar el QR o la fila: «¿De quién es?» (ahí el QR se ve en grande). Quien no puede cambiarlo, solo lo ve. */
  const tocar = (id: string) => (onColocar && varios && puedeEditar(id) ? setDequien({ persona: id }) : setViendo(id))
  const asignar = (destino: string, nueva: boolean) => {
    if (!dequien || !onColocar) return
    if (nueva) onEntraEnElViaje?.(destino)
    const delDestino = codigoDe(destino)
    if ('persona' in dequien) {
      const mio = codigoDe(dequien.persona)
      if (mio && destino !== dequien.persona) onColocar({ [destino]: { nombre: null, codigo: mio }, [dequien.persona]: delDestino ? { nombre: null, codigo: delDestino } : null })
    } else {
      const s = listaSueltos.find((x) => x.id === dequien.suelto)
      if (s) {
        onColocar({ [destino]: { nombre: null, codigo: s.codigo } })
        sueltos?.quitar(s.id)
        // La que ya tenía esa persona se queda sin dueño.
        if (delDestino) sueltos?.anadir([{ codigo: delDestino, nombre: null }])
      }
    }
    setDequien(null)
  }
  const enLaHoja = !dequien ? null : 'persona' in dequien ? { codigo: codigoDe(dequien.persona), dueno: dequien.persona, nombre: null } : (() => { const s = listaSueltos.find((x) => x.id === dequien.suelto); return s ? { codigo: s.codigo, dueno: null, nombre: s.nombre } : null })()
  const foto = (c: CodigoDelBillete | null) => c?.dibujo ?? c?.imagen ?? c?.tarjeta ?? null
  const qr = (id: string, c: CodigoDelBillete, lado: number) => (
    <button type="button" onClick={() => tocar(id)} data-las-entradas-ver aria-label="Ampliar la entrada" className="zona-toque flex flex-none items-center justify-center overflow-hidden rounded-[8px] border-none bg-white p-[2px]" style={{ width: lado, height: lado, color: '#1C2230', boxShadow: '0 3px 8px -4px rgba(28,34,48,.45)' }}>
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
    const tono = tonoDePersona(personaDe(id) ?? { id, esAdmin: id === yoId })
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
    // (V133b §1, E8) Niño o bebé sin entrada: «+ Añadir la suya» y la flecha con la casilla; marcada, solo «Acceso sin entrada».
    const menor = Boolean(sinEntrada) && !c && esNino(id) && id !== yoId
    const exento = menor && sinEntrada!.es(id)
    const abiertaYa = menor && abierta === id
    const alternar = () => setAbierta(abiertaYa ? null : id)
    return (
      <FilaTicket
        key={id}
        forma={c ? 'embarque' : 'lisa'}
        propia={id === yoId}
        data-entrada-fila={id}
        {...(exento ? { 'data-sin-entrada': '' } : {})}
        debajo={abiertaYa && (
          <div className="relative mx-2.5 pb-2.5 pt-2" style={{ borderTop: '1px dashed rgba(181,138,46,.45)' }}>
            <button type="button" role="checkbox" aria-checked={exento} disabled={!puedeEditar(id)} data-no-necesita-entrada={exento ? '1' : '0'} onClick={() => { sinEntrada!.poner(id, !exento); setAbierta(null) }} className="flex min-h-[40px] w-full items-center gap-2.5 border-none bg-transparent px-1 text-left">
              <span aria-hidden="true" className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-[7px]" style={exento ? { background: '#1C2230', color: '#F3D88F' } : { border: '1.5px solid rgba(28,34,48,.3)', background: '#fff' }}>
                {exento && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}
              </span>
              <span style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>No necesita entrada</span>
            </button>
          </div>
        )}
        {...(c ? { 'data-entrada-codigo-leido': '' } : {})}
        fila={
          <div className="flex min-w-0 flex-1 items-center gap-2 px-3.5 py-1.5">
            {cara(id)}
            <button type="button" onClick={() => (exento ? alternar() : c ? tocar(id) : puedeEditar(id) && pedir(id))} aria-label={`Entrada de ${nombreDe(id) || 'ti'}: ${c ? 'Ampliar' : 'Aún sin entrada'}`} className="flex min-w-0 flex-1 flex-col gap-0.5 border-none bg-transparent p-0 text-left">
              <span className="block truncate" data-entrada-nombre style={{ font: "700 13.5px 'Geist'", color: '#1C2230' }}>{nombre}</span>
              {/* (V132c §1) A un niño o un bebé no se le dice que le falta nada. */}
              {!c && !esNino(id) && <span className="block truncate" style={{ font: "500 11.5px/1.35 'Geist'", color: 'rgba(28,34,48,.55)' }}>Aún sin entrada</span>}
            </button>
            {c && qr(id, c, 40)}
            {exento && <span data-acceso-sin-entrada className="flex-none pr-1" style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.5)' }}>Acceso sin entrada</span>}
            {c ? papelera(id) : !exento && puedeEditar(id) && (
              <button type="button" onClick={() => pedir(id)} disabled={leyendo !== null} data-las-entradas-anadir={id} className="zona-toque h-9 flex-none rounded-full px-3.5 text-[12.5px] font-bold" style={BOTON_CLARO}>
                {leyendo === id ? 'Leyendo…' : esNino(id) && id !== yoId ? '+ Añadir la suya' : '↥ Subir'}
              </button>
            )}
            {menor && !exento && (
              <button type="button" onClick={alternar} aria-label={abiertaYa ? 'Plegar' : 'Desplegar'} data-entrada-flecha={id} className="zona-toque flex h-7 w-7 flex-none items-center justify-center rounded-full border-none" style={{ background: '#F1E8D6', color: 'rgba(28,34,48,.6)' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: abiertaYa ? 'rotate(180deg)' : undefined }}><path d="M6 9l6 6 6-6" /></svg>
              </button>
            )}
          </div>
        }
      />
    )
  }
  const solo = ids[0] ?? yoId
  const nada = ids.every((id) => !codigoDe(id))
  const archivos = reservas?.lista ?? []
  const paraTodos = unSoloCodigoParaTodos(ids.map(codigoDe))
  const soloElBloque = nada && listaSueltos.length === 0 && archivos.length === 0 && puedeEditar(yoId)
  // (V132g §1, E4) Free Tour u otra visita sin QR: «La reserva» y debajo solo las caras.
  const sinQr = archivos.length > 0 && listaSueltos.length === 0 && ids.every((id) => (freeTour ? !codigoDe(id)?.texto : !codigoDe(id)))
  /** «+ Subir otra reserva»: se lee como desde la fila de la primera persona sin entrada. */
  const subirOtra = (f: File[]) => {
    desde.current = ids.find((id) => !codigoDe(id)) ?? (ids.includes(yoId) ? yoId : solo)
    delBloque.current = false
    void leer(f)
  }
  const otraReserva = reservas && !soloElBloque && (
    <ReservasSubidas
      uso={reservas}
      puedeAnadir={puedeEditar(yoId)}
      leyendo={leyendo !== null}
      onElegir={subirOtra}
      // Quitar el único archivo cuando hay un QR para todos es quitar la reserva: se va también el QR.
      alQuitar={(id) => {
        reservas.quitar(id)
        if (archivos.length === 1 && paraTodos && onQuitarLaReserva) onQuitarLaReserva()
      }}
    />
  )
  const elComun = paraTodos ? codigoDe(solo) : null
  const cuenta = contadorDeEntradas(ids.map((id) => ({ nino: esNino(id), tiene: Boolean(codigoDe(id)), sinEntrada: sinEntrada?.es(id) })))
  const gente = ids.map((id) => personaDe(id) ?? ({ id, nombre: nombreDe(id), esYo: id === yoId, esAdmin: id === yoId, foto: null } as Persona))
  const papel = mirando && codigoDe(mirando) ? foto(codigoDe(mirando)) : null
  // (V129o §2) La MISMA tarjeta grande que las de embarque: se desliza entre las personas que van.
  const paginas = (paraTodos ? [solo] : ids).map((id) => ({ id, nombre: id === yoId ? 'TÚ' : nombreDe(id) || 'Alguien', codigo: codigoDe(id), pie: id === yoId ? '' : `Entrada de ${nombreDe(id) || 'otra persona'}`, personaId: id }))
  const tocada = viendo ? paginas.findIndex((p) => p.id === viendo) : -1
  return (
    <div className="flex flex-col gap-2.5" data-las-entradas={ids.length}>
      {leyendo !== null && <LeyendoConQr que="entrada" />}
      <input ref={archivo} type="file" accept="image/*,application/pdf" multiple className="hidden" data-las-entradas-archivo="" onChange={(e) => { const fs = Array.from(e.target.files ?? []); e.target.value = ''; if (fs.length) void leer(fs) }} />
      {/* (V132c §1, E0) Sin nada subido, solo «Sube tu reserva»: sin filas. */}
      {soloElBloque ? (
        <BloqueSubirPapel titulo="La reserva" seccion bloque={bloque} icono="qr" datos="las-entradas" leyendo={leyendo !== null} textoLeyendo="Leyendo el código…" onPedir={() => { desde.current = ids.includes(yoId) ? yoId : solo; delBloque.current = true; archivo.current?.click(); return false }} onArchivo={(f) => void leer([f])} atributosAnadir={{ 'data-las-entradas-anadir': solo }} />
      ) : sinQr ? (
        <>
          {otraReserva}
          <div data-las-entradas-sin-qr>
            <FilaUnQr gente={gente} tarjeta />
          </div>
        </>
      ) : elComun ? (
        <>
          {archivos.length > 0 ? (
            otraReserva
          ) : (
            <>
          {/* (E2/E3) Un QR para todos: «La reserva» (con su papelera) y UNA fila con las caras. */}
          <div className="flex flex-col gap-2.5" data-la-reserva-de-todos>
            <TituloDeSeccionDeHoja datos="papel-las-entradas">La reserva</TituloDeSeccionDeHoja>
            <div className="flex items-center gap-2.5 rounded-[18px] p-2.5" style={{ background: '#FFFDF8', border: '1px solid rgba(181,138,46,.55)' }}>
              {qr(solo, elComun, 48)}
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-text/70">{elComun.archivo || 'La reserva'}</span>
              {puedeQuitar(yoId) && onQuitarLaReserva && <PapeleraRoja onClick={onQuitarLaReserva} pregunta="¿Seguro que quieres quitar la reserva?" boton="Sí, quitar" etiqueta="Quitar la reserva" que="la reserva" datos="archivo-de-reserva" atributos={{ 'data-quitar-reserva': '' }} />}
            </div>
          </div>
            </>
          )}
          <TituloDeSeccionDeHoja datos="las-entradas">{sonReservas ? 'Las reservas' : 'Las entradas'}</TituloDeSeccionDeHoja>
          <FilaUnQr gente={gente} onAbrirQr={() => setViendo(solo)} tarjeta />
          {archivos.length === 0 && otraReserva}
        </>
      ) : (
        <>
          {archivos.length > 0 && otraReserva}
          <TituloDeSeccionDeHoja datos="las-entradas">{sonReservas ? 'Las reservas' : 'Las entradas'}</TituloDeSeccionDeHoja>
          {varios && (
            <span data-las-entradas-cuantas style={{ font: "600 14px 'Geist'", color: '#1C2230' }}>
              {sonReservas ? 'Reservas' : 'Las entradas'} · {cuenta.con} de {cuenta.total}
            </span>
          )}
          {ids.map(fila)}
          <FilasSinDueno sueltos={listaSueltos} que="entrada" forma="entrada" onAbrir={(id) => setDequien({ suelto: id })} />
          {archivos.length === 0 && otraReserva}
        </>
      )}
      {ids.length > 1 && !elComun && !soloElBloque && !sinQr && <p data-linea-de-golpe className="m-0 text-[12.5px] leading-[1.4] text-text/65">Puedes subirlas una a una o todas de golpe desde cualquier fila.</p>}
      {aviso && <p role="status" data-las-entradas-aviso className="m-0 text-[12.5px] leading-[1.4] text-text/65">{aviso}</p>}
      {enLaHoja?.codigo && (
        <HojaDeQuienEsEste
          codigo={enLaHoja.codigo}
          que="entrada"
          gente={todos}
          duenoId={enLaHoja.dueno}
          nombreLeido={enLaHoja.nombre}
          tiene={(id) => Boolean(codigoDe(id))}
          titulo={titulo || 'Tu entrada'}
          cuando={cuando}
          onGuardar={asignar}
          onVerGrande={dequien && 'persona' in dequien ? () => { setViendo(dequien.persona); setDequien(null) } : undefined}
          onClose={() => setDequien(null)}
        />
      )}
      {papel && <VisorDeDocumento url={papel} titulo="La entrada" onClose={() => setMirando(null)} />}
      {tocada >= 0 && (
        <CodigoPantallaCompleta
          rotulo={tocada === 0 ? 'Tu entrada' : 'Entrada'}
          titulo={titulo || 'Tu entrada'}
          cuando={cuando}
          codigo={paginas[0].codigo}
          nombreDelPrimero={paginas[0].nombre}
          quienId={paraTodos ? null : paginas[0].personaId}
          paraIds={paraTodos ? [...ids] : undefined}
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
