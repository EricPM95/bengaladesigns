import { LeyendoConQr } from './LeyendoConQr'
import { nombreVisible } from '../../../lib/nombrePersona'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Reservation } from '../../../lib/bookings'
import { leerCodigosEnElMovil, leerEntrada, leerExcursion } from '../../../lib/billeteLeer'
import { HojaValeParaTodos, leerLasEntradas, type EntradaSubida } from './LasEntradas'
import { conCodigo, repartirDesdeUna, repartirPorNombre, type TipoDeDocumento } from '../../../lib/entradasPorPersona'
import { useDocumentosDeLaEntrada } from '../../../hooks/useDocumentosDeLaEntrada'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { esNino } from '../../../lib/quienVa'
import { adultosQueNoSalen } from '../../../lib/entradaEnGrupo'
import { HojaNoSaleEnLaReserva } from './HojaNoSaleEnLaReserva'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { BOTON_CLARO, BOTON_ORO } from '../../ui/botonesOro'
import { HojaAbajo } from './HojaAbajo'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { useBilleteStore, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { normalizarNombre } from '../../../lib/entradasPorPersona'
import { recordadosDelViaje } from '../../../lib/nombresDelBillete'
import { decisionesDeSalida, HojaNombresDelBillete, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'

/**
 * (V65 §2; Design «Añadir un documento» D7e) «LAS ENTRADAS DE CADA UNO»: la hoja que sale al pulsar «+ Sube tu entrada» en una entrada (o excursión: va EXACTAMENTE igual) de MÁS DE UNA persona.
 *   · Arriba, [Subir todas a la vez] (dorado; debajo, en gris, «Si tienes un solo archivo con todas, las repartimos por el nombre»): varios archivos o un PDF de varias páginas; se lee cada código y su nombre
 *     (`leerEntradasVarias`) y se reparte entre las personas por el nombre (`repartirPorNombre`, función pura). Las que no se saben colocar quedan en «Falta». Un solo código para todos: el mismo en todos los móviles.
 *   · Una fila por persona, con el nombre en grande: «✓ Subida» en verde y [Cambiar], o «Falta» en gris y [Subir]; los dos abren la hoja pequeña de la V64 (subir o escribir) para esa persona y, tras subir, «Revisa los datos».
 * Lo SUYO (su archivo, su nombre, su código) lo cambia cada uno desde su móvil sin pedir permiso; la hoja deja subir también el de otra persona de la misma entrada (así se reparte). Los documentos de la fila, solo los ve quien es de la entrada.
 */
const ETIQUETA: CSSProperties = { font: "700 14.5px 'Geist'", color: '#1C2230' }
const PIE: CSSProperties = { margin: 0, padding: '0 6px', textAlign: 'center', font: "400 12.5px/1.4 'Geist'", color: 'rgba(28,34,48,.55)' }

/**
 * (V129a §4) [↥ Subir] y el botón de abajo de una entrada o excursión en grupo: directo a elegir los archivos (uno o varios), sin hoja en medio; solo salen las preguntas que hagan falta.
 */
export function useSubirEntradasDirecto(tipo: TipoDeDocumento, año?: number) {
  const archivo = useRef<HTMLInputElement>(null)
  const pedido = useRef<{ reserva: Reservation; fila: string | null } | null>(null)
  const [estado, setEstado] = useState<{ n: number; reserva: Reservation; files: File[]; fila: string | null } | null>(null)
  // El selector se abre dentro del mismo toque (si no, el iPhone lo bloquea).
  const pedir = (reserva: Reservation, fila: string | null) => {
    pedido.current = { reserva, fila }
    archivo.current?.click()
  }
  const nodos = (
    <>
      <input ref={archivo} type="file" accept="application/pdf,image/*" multiple hidden data-entradas-directo={tipo} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; const p = pedido.current; if (files.length && p) setEstado({ n: Date.now(), reserva: p.reserva, files, fila: p.fila }) }} />
      {estado && <HojaEntradasDeCadaUno key={estado.n} reserva={estado.reserva} tipo={tipo} año={año} directo={{ files: estado.files, fila: estado.fila }} onClose={() => setEstado(null)} />}
    </>
  )
  return { pedir, nodos }
}

export function HojaEntradasDeCadaUno({ reserva, tipo = 'entrada', año, onClose, directo = null }: { reserva: Reservation; tipo?: TipoDeDocumento; año?: number; onClose: () => void; /** (V129a) Ya con los archivos elegidos: no se pinta la hoja, solo sus preguntas. */ directo?: { files: File[]; fila: string | null } | null }) {
  const uso = useDocumentosDeLaEntrada(reserva, tipo)
  const gente = useViajeCompartido((s) => s.gente)
  const archivoUno = useRef<HTMLInputElement>(null)
  const archivoVarios = useRef<HTMLInputElement>(null)
  const quien = useRef<string>('')
  const [hojaPara, setHojaPara] = useState<string | null>(null)
  const [revisando, setRevisando] = useState<{ personaId: string; codigo: CodigoDelBillete | null; localizador: string | null; nombre: string | null; leido: boolean } | null>(null)
  const [leyendo, setLeyendo] = useState<string | null>(null)
  const uso_tripId = useSyncStore((s) => s.activeTripId)
  const [porNombres, setPorNombres] = useState<{ leidos: EntradaSubida[]; filas: NombreDelBillete[]; recordados: Record<string, string> } | null>(null)
  /** (V121b §3) Cada entrada a su dueño; quien no estaba en la entrada entra en ella. */
  const colocarConNombres = (leidos: EntradaSubida[], ids: (string | null)[]) => {
    const yoId = uso.yoId
    if (!yoId) return
    const para = [...new Set([...uso.lista.map((x) => x.personaId), ...ids.filter((x): x is string => Boolean(x))])]
    useRouteStore.setState((s) => ({ reservations: s.reservations.map((r) => (r.id === reserva.id ? { ...r, paraQuien: para } : r)) }))
    leidos.forEach((c, i) => {
      const id = ids[i]
      if (!id) return
      useDocumentosDeEntrada.getState().poner(uso_tripId, { tipo, refId: reserva.refId, clave: id, subidoPor: yoId, para, nombre: c.nombre, localizador: null, personas: 1, codigo: c.codigo })
      if (id === yoId) {
        const b = { personas: 1, localizador: null, codigo: c.codigo, dueno: yoId }
        if (tipo === 'entrada') useBilleteStore.getState().ponerEntrada(uso_tripId, reserva.refId, b)
        else useBilleteStore.getState().ponerExcursion(uso_tripId, reserva.refId, b)
      }
    })
  }
  const [mensaje, setMensaje] = useState<string | null>(null)
  /** (V132c §1, E5) Los adultos que no salen en el papel. */
  const [noSalen, setNoSalen] = useState<string[]>([])
  const esNinoId = (id: string) => {
    const p = gente.find((x) => x.id === id)
    return p ? esNino(p) : false
  }
  const preguntarPorLosQueNoSalen = (ids: (string | null)[], nombres: number) => {
    if (!uso.yoId) return
    const enElPapel = ids.filter((x): x is string => Boolean(x))
    setNoSalen(adultosQueNoSalen({ ids: uso.lista.map((x) => x.personaId), enElPapel, nombresEnElPapel: nombres, yoId: uso.yoId, esNino: esNinoId, tiene: (id) => conCodigo(uso.lista.find((x) => x.personaId === id)?.doc ?? null) }))
  }
  /** [No]: va aparte, sale de esta reserva. */
  const sacarDeLaReserva = (personaId: string) => {
    const para = (useRouteStore.getState().reservations.find((r) => r.id === reserva.id)?.paraQuien ?? uso.lista.map((x) => x.personaId)).filter((x) => x !== personaId)
    useRouteStore.setState((s) => ({ reservations: s.reservations.map((r) => (r.id === reserva.id ? { ...r, paraQuien: para } : r)) }))
    useDocumentosDeEntrada.getState().cambiarPara(uso_tripId, tipo, reserva.refId, para)
  }
  const clave = tipo === 'excursion' ? 'documento_excursion' : 'documento_entrada'
  // (V120e) Un solo QR y varias personas: se pregunta si vale para todos.
  const [unQr, setUnQr] = useState<{ subida: EntradaSubida; fila: string; guardada: boolean } | null>(null)
  const nombreDe = (id: string) => uso.lista.find((x) => x.personaId === id)?.nombre ?? ''
  const nombreCompleto = (id: string) => (gente.find((p) => p.id === id)?.nombre ?? '').trim()

  const pedirUno = (personaId: string) => {
    quien.current = personaId
    if (archivoUno.current) {
      archivoUno.current.value = ''
      archivoUno.current.click()
    }
  }
  const alElegirUno = async (archivo: File | undefined) => {
    if (!archivo) return
    const personaId = quien.current
    setLeyendo(personaId)
    setMensaje(null)
    try {
      // (V124b §1) El archivo se lee entero: con varios QR se reparten (primero el de esta persona), sin pasar por «Revisa».
      const entero = uso.lista.length > 1 ? await leerCodigosEnElMovil(archivo) : null
      if (entero?.conCodigo && entero.codigos.length > 1) {
        const r = await leerLasEntradas(archivo)
        if (r && r.subidas.length > 1) return await colocar(r.subidas, personaId)
      }
      // (V120e) Gratis: sin pase el QR se saca en el móvil; con pase, además, se leen los datos.
      let codigo: CodigoDelBillete | null = null
      let localizador: string | null = null
      let aviso: string | null = null
      if (estadoDelPaseParaDocumentos() === 'con') {
        const lectura = tipo === 'excursion' ? await leerExcursion(archivo, { anioPorDefecto: año }) : await leerEntrada(archivo, { anioPorDefecto: año })
        codigo = lectura.codigo ? { texto: lectura.codigo.texto, formato: lectura.codigo.formato, imagen: lectura.codigo.imagen, dibujo: lectura.codigo.dibujo ?? null } : null
        localizador = lectura.localizador ?? null
        aviso = lectura.aviso
      } else {
        const r = await leerLasEntradas(archivo)
        codigo = r?.subidas[0]?.codigo ?? null
        aviso = r?.aviso ?? null
      }
      codigo ??= entero?.conCodigo ? (entero.codigos[0] as CodigoDelBillete) : null
      setRevisando({ personaId, codigo, localizador, nombre: nombreCompleto(personaId) || null, leido: true })
      if (!codigo) setMensaje(aviso ?? 'No hemos podido leer el código de este archivo. Ponlo a mano o prueba con una captura.')
    } catch {
      setRevisando({ personaId, codigo: null, localizador: null, nombre: nombreCompleto(personaId) || null, leido: true })
      setMensaje('No hemos podido leer este archivo. Ponlo a mano o prueba con una captura.')
    } finally {
      setLeyendo(null)
    }
  }
  const abrirParaEscribir = (personaId: string) => {
    const actual = uso.lista.find((x) => x.personaId === personaId)?.doc ?? null
    setRevisando({ personaId, codigo: actual?.codigo ?? null, localizador: actual?.localizador ?? null, nombre: actual?.nombre ?? (nombreCompleto(personaId) || null), leido: false })
  }

  const pedirVarios = () => {
    if (archivoVarios.current) {
      archivoVarios.current.value = ''
      archivoVarios.current.click()
    }
  }
  const alElegirVarios = async (archivos: FileList | File[] | null, fila: string | null = uso.yoId) => {
    if (!archivos || archivos.length === 0) return
    setLeyendo('todas')
    setMensaje(null)
    try {
      const leidos: EntradaSubida[] = []
      let aviso: string | null = null
      for (const a of Array.from(archivos)) {
        const r = await leerLasEntradas(a)
        leidos.push(...(r?.subidas ?? []))
        aviso = aviso ?? r?.aviso ?? null
      }
      if (leidos.length === 0) {
        setMensaje(aviso ?? 'No hemos encontrado ningún código en los archivos. Súbelas una a una o escribe los datos.')
        return
      }
      await colocar(leidos, fila)
    } finally {
      setLeyendo(null)
    }
  }
  /** Reparte lo leído: `primero`, la persona desde cuyo recuadro se sube. */
  const colocar = async (leidos: EntradaSubida[], primero: string | null) => {
      // (V121b §3; V124b §1) Con nombres seguros, a su dueño (quien no estaba en la entrada entra en ella); con alguno que no lo es, se pregunta de quién es. Sin nombres, en orden, sin preguntar.
      if (leidos.every((c) => c.nombre)) {
        const recordados = await recordadosDelViaje(uso_tripId)
        const filas = leidos.map((c) => ({ nombre: c.nombre! }))
        const d = decisionesDeSalida(filas, gente, recordados)
        if (!todosSeguros(d)) {
          setPorNombres({ leidos, filas, recordados })
          return
        }
        const ids = filas.map((x) => d[normalizarNombre(x.nombre)].personaId)
        const dentro = new Set(uso.lista.map((x) => x.personaId))
        if (leidos.length > 1 || (ids[0] && !dentro.has(ids[0]))) {
          colocarConNombres(leidos, ids)
          preguntarPorLosQueNoSalen(ids, leidos.length)
          return setMensaje('Cada entrada, en el móvil de su dueño.')
        }
      }
      const personas = uso.lista.map((x) => ({ id: x.personaId, nombre: nombreCompleto(x.personaId) || x.nombre }))
      const reparto = repartirPorNombre(
        leidos.map((c) => ({ nombre: c.nombre, codigo: c.codigo, localizador: null, origen: '' })),
        personas,
      )
      if (reparto.comun) {
        // (V120e) Un solo QR: antes de dárselo a todos, se pregunta. Sin código que se entienda (el papel entero), se guarda para todos como siempre.
        const subida = { nombre: null, codigo: reparto.comun.codigo }
        const fila = primero ?? uso.lista[0]?.personaId
        if (reparto.comun.codigo.texto && fila) setUnQr({ subida, fila, guardada: false })
        // (V129a) Un papel sin código subido en una fila: es de esa persona si otra ya tiene la suya (nunca se le quita a nadie).
        else if (fila && uso.lista.some((x) => x.personaId !== fila && x.doc)) uso.guardar(fila, { codigo: reparto.comun.codigo, localizador: null, personas: 1, nombre: nombreCompleto(fila) || null })
        else {
          for (const x of uso.lista) if (x.doc && x.doc.clave !== 'comun') uso.quitar(x.personaId)
          uso.guardar('comun', { codigo: reparto.comun.codigo, localizador: null, personas: uso.lista.length, nombre: null })
          setMensaje(`Un solo papel para ${uso.lista.length}: lo tienen todos en su móvil.`)
        }
        return
      }
      // (V124b §1) Si había uno para todos, cada `guardar` se lo cambia solo a su persona (los demás lo conservan).
      // (V120e) Sin nombres (sin pase), los QR van en orden entre quienes faltan, yo primero.
      if (leidos.length > 1 && leidos.every((c) => !c.nombre)) {
        reparto.porPersona = {}
        const tienen = new Set(uso.lista.filter((x) => conCodigo(x.doc)).map((x) => x.personaId))
        for (const [id, s] of Object.entries(repartirDesdeUna(leidos, personas, primero ?? '', (i) => tienen.has(i)))) reparto.porPersona[id] = { nombre: null, codigo: s.codigo }
      }
      let colocadas = 0
      for (const [personaId, c] of Object.entries(reparto.porPersona)) {
        if (!uso.puedeSubir(personaId)) continue
        uso.guardar(personaId, { codigo: c.codigo, localizador: c.localizador ?? null, personas: 1, nombre: c.nombre ?? (nombreCompleto(personaId) || null) })
        colocadas++
      }
      const faltan = uso.lista.filter((x) => !reparto.porPersona[x.personaId] && !conCodigo(x.doc) && !esNinoId(x.personaId)).map((x) => x.nombre)
      setMensaje(
        colocadas === 0
          ? 'No hemos sabido colocar ninguna por el nombre. Súbelas una a una con [Subir].'
          : faltan.length > 0
            ? `Hemos colocado ${colocadas} de ${uso.lista.length}. Faltan: ${faltan.join(', ')}.`
            : `Listas las ${uso.lista.length}: cada una en el móvil de su dueño.`,
      )
  }

  const guardarRevision = (r: NonNullable<typeof revisando>) => {
    const nadieMas = uso.lista.length > 1 && uso.lista.every((x) => x.personaId === r.personaId || !conCodigo(x.doc))
    uso.guardar(r.personaId, { codigo: r.codigo, localizador: r.localizador, personas: 1, nombre: r.nombre })
    setRevisando(null)
    if (r.leido && r.codigo?.texto && nadieMas) setUnQr({ subida: { nombre: null, codigo: r.codigo }, fila: r.personaId, guardada: true })
  }

  // (V129a) Directo: se lee nada más abrir; al acabar (sin preguntas pendientes), un aviso arriba con lo guardado y se cierra.
  const antes = useRef<string[] | null>(null)
  const [hecho, setHecho] = useState(false)
  useEffect(() => {
    if (!directo || antes.current) return
    antes.current = uso.lista.filter((x) => conCodigo(x.doc)).map((x) => x.personaId)
    void alElegirVarios(directo.files, directo.fila ?? uso.yoId).finally(() => setHecho(true))
    // Una vez, con los archivos elegidos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!directo || !hecho || leyendo || unQr || porNombres || revisando || noSalen.length > 0) return
    const nuevas = uso.lista.filter((x) => conCodigo(x.doc) && !antes.current!.includes(x.personaId)).map((x) => nombreVisible(x.nombre) || 'Alguien')
    const texto = nuevas.length > 1 ? `${nuevas.length} entradas guardadas: ${nuevas.slice(0, -1).join(', ')} y ${nuevas[nuevas.length - 1]}` : nuevas.length === 1 ? `Entrada guardada: ${nuevas[0]}` : mensaje
    if (texto) useAddFlowStore.setState({ toast: { message: texto, previous: null, id: Date.now(), arriba: true, z: 200 } })
    onClose()
  }, [noSalen, hecho, leyendo, unQr, porNombres, revisando, uso.lista, mensaje, directo, onClose])

  return (
    <>
      {leyendo !== null && <LeyendoConQr que="entrada" varias={leyendo === 'todas'} />}
      {directo && leyendo && estadoDelPaseParaDocumentos() !== 'con' && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[320] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo las entradas…
        </div>
      )}
      {!directo && <HojaAbajo titleId="hoja-entradas-de-cada-uno" onClose={onClose} capa={116}>
        <div data-hoja-entradas-de-cada-uno={tipo} className="flex flex-col gap-3">
          <h2 data-titulo-de-hoja="1" id="hoja-entradas-de-cada-uno" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[26px] leading-[1.05] text-text">
            Las entradas de cada uno
          </h2>
          <input ref={archivoUno} type="file" accept="application/pdf,image/*" hidden data-entradas-archivo="uno" multiple onChange={(e) => { const fs = e.target.files; if (fs && fs.length > 1) void alElegirVarios(Array.from(fs), quien.current); else void alElegirUno(fs?.[0]) }} />
          <input ref={archivoVarios} type="file" accept="application/pdf,image/*" multiple hidden data-entradas-archivo="varios" onChange={(e) => void alElegirVarios(e.target.files)} />
          <button type="button" onClick={pedirVarios} disabled={leyendo !== null} data-entradas-subir-todas className="flex items-center justify-center gap-2.5" style={{ ...BOTON_ORO, border: 'none', height: 56, borderRadius: 18, font: "700 16px 'Geist'" }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#4A3510" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
            </svg>
            {leyendo === 'todas' ? 'Leyendo las entradas…' : 'Subir todas a la vez'}
          </button>
          <p style={{ ...PIE, marginTop: -4 }}>Si tienes un solo archivo con todas, las repartimos por el nombre</p>
          {mensaje && (
            <p role="status" data-entradas-mensaje style={{ ...PIE, color: '#1C2230' }}>
              {mensaje}
            </p>
          )}
          <div className="mt-1 flex flex-col gap-2" data-entradas-filas>
            {uso.lista.map((x) => {
              const subida = conCodigo(x.doc)
              const puede = uso.puedeSubir(x.personaId)
              return (
                <div key={x.personaId} data-entradas-fila={x.personaId} data-subida={subida ? 'si' : 'no'} className="flex items-center gap-3" style={{ padding: '12px 12px 12px 16px', borderRadius: 20, background: '#FFFDF8', border: subida ? '1px solid rgba(43,127,69,.4)' : '1px solid rgba(28,34,48,.12)' }}>
                  <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                    <span className="[overflow-wrap:anywhere]" style={{ font: "400 26px/1.1 'Instrument Serif',serif" }}>
                      {x.nombre || 'Sin nombre'}
                    </span>
                    <span className="flex items-center gap-[5px]" style={{ font: "700 12.5px 'Geist'", color: subida ? '#1F6236' : 'rgba(28,34,48,.5)' }}>
                      {subida && (
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#2B7F45" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" />
                        </svg>
                      )}
                      {subida ? 'Subida' : esNinoId(x.personaId) ? '' : 'Falta'}
                    </span>
                  </span>
                  {puede && (
                    <button
                      type="button"
                      onClick={() => {
                        quien.current = x.personaId
                        setHojaPara(x.personaId)
                      }}
                      disabled={leyendo !== null}
                      data-entradas-boton={subida ? 'cambiar' : 'subir'}
                      className="flex flex-none items-center"
                      style={{ ...BOTON_CLARO, height: 42, padding: '0 16px', borderRadius: 14, font: "700 14px 'Geist'" }}
                    >
                      {leyendo === x.personaId ? 'Leyendo…' : subida ? 'Cambiar' : esNinoId(x.personaId) ? '+ Añadir la suya' : 'Subir'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
          {uso.loComun === 'proponer' && <p style={PIE}>El día, la hora y para quién es los cambia quien administra el viaje; tú puedes proponer el cambio.</p>}
        </div>
      </HojaAbajo>}
      {hojaPara && (
        <HojaAnadirDocumento
          clave={clave}
          gratis
          titulo={hojaPara === uso.yoId ? undefined : `La entrada de ${nombreDe(hojaPara)}`}
          onSubir={() => {
            quien.current = hojaPara
            pedirUno(hojaPara)
          }}
          onEscribir={() => abrirParaEscribir(hojaPara)}
          onClose={() => setHojaPara(null)}
        />
      )}
      {unQr && (
        <HojaValeParaTodos
          soloDe={unQr.fila === uso.yoId ? null : nombreDe(unQr.fila)}
          onClose={() => setUnQr(null)}
          onSi={() => {
            // El mismo en todos los móviles (los de cada uno, si los había, se quitan).
            for (const x of uso.lista) if (x.doc && x.doc.clave !== 'comun') uso.quitar(x.personaId)
            uso.guardar('comun', { codigo: unQr.subida.codigo, localizador: null, personas: uso.lista.length, nombre: null })
            setMensaje(`Un solo código para ${uso.lista.length}: lo tienen todos en su móvil.`)
            setUnQr(null)
          }}
          onNo={() => {
            if (!unQr.guardada) uso.guardar(unQr.fila, { codigo: unQr.subida.codigo, localizador: null, personas: 1, nombre: nombreCompleto(unQr.fila) || null })
            setUnQr(null)
          }}
        />
      )}
      {porNombres && (
        <HojaNombresDelBillete
          filas={porNombres.filas}
          personas={gente}
          yoId={uso.yoId}
          tripId={uso_tripId}
          recordados={porNombres.recordados}
          kicker="Subir las entradas"
          titulo={`Esta entrada es de ${porNombres.filas.length} ${porNombres.filas.length === 1 ? 'persona' : 'personas'}`}
          onClose={() => setPorNombres(null)}
          onGuardar={(ids) => {
            colocarConNombres(porNombres.leidos, ids)
            preguntarPorLosQueNoSalen(ids, porNombres.leidos.length)
            setPorNombres(null)
          }}
        />
      )}
      {noSalen.length > 0 && !porNombres && (
        <HojaNoSaleEnLaReserva
          persona={gente.find((p) => p.id === noSalen[0]) ?? null}
          nombre={nombreVisible(nombreDe(noSalen[0])) || 'Alguien'}
          onNo={() => {
            sacarDeLaReserva(noSalen[0])
            setNoSalen((antes) => antes.slice(1))
          }}
          onSi={() => setNoSalen((antes) => antes.slice(1))}
        />
      )}
      {revisando && <HojaRevisaLosDatos r={revisando} nombrePersona={nombreDe(revisando.personaId)} onChange={setRevisando} onGuardar={() => guardarRevision(revisando)} onClose={() => setRevisando(null)} />}
    </>
  )
}

/** «Revisa los datos» (tras subir) o «Datos de Alicia» (escribiendo): el nombre que lleva la entrada y el localizador, con [Guardar]. NADA se guarda hasta pulsarlo. */
function HojaRevisaLosDatos({ r, nombrePersona, onChange, onGuardar, onClose }: { r: { personaId: string; codigo: CodigoDelBillete | null; localizador: string | null; nombre: string | null; leido: boolean }; nombrePersona: string; onChange: (x: typeof r) => void; onGuardar: () => void; onClose: () => void }) {
  const campo = (etiqueta: string, valor: string, ejemplo: string, alCambiar: (v: string) => void, mayus: boolean, dato: string) => (
    <label className="flex min-w-0 flex-1 flex-col gap-2">
      <span style={ETIQUETA}>{etiqueta}</span>
      <input value={valor} onChange={(e) => alCambiar(e.target.value)} maxLength={60} placeholder={ejemplo} autoComplete="off" autoCapitalize={mayus ? 'characters' : 'words'} data-entradas-campo={dato} className={`h-[54px] w-full min-w-0 rounded-[15px] campo-marmol px-3.5 text-[15px] font-medium outline-none placeholder:font-normal placeholder:text-text/40 focus:border-text/50 ${mayus ? 'uppercase' : ''}`} style={{ borderColor: 'rgba(28,34,48,.12)' }} />
    </label>
  )
  const hayCodigo = Boolean(r.codigo && (r.codigo.dibujo || r.codigo.imagen))
  return (
    <HojaAbajo
      titleId="hoja-entradas-revisa"
      onClose={onClose}
      capa={118}
      pie={
        <button type="button" onClick={onGuardar} data-entradas-guardar className="h-[54px] w-full" style={{ ...BOTON_ORO, border: 'none', borderRadius: 999, font: "700 16px 'Geist'" }}>
          {r.leido ? 'Guardar' : 'Guardar los datos'}
        </button>
      }
    >
      <h2 data-titulo-de-hoja="1" id="hoja-entradas-revisa" className="max-w-[calc(100%-3rem)] titulo-de-hoja text-[25px] leading-[1.05] text-text" data-hoja-titulo={r.leido ? 'revisa-los-datos' : 'datos-de-la-persona'}>
        {r.leido ? 'Revisa los datos' : `Datos de ${nombrePersona || 'la entrada'}`}
      </h2>
      <p className="mt-2 text-[14px] font-medium leading-[1.4] text-text/75" data-entradas-leida={hayCodigo ? 'si' : 'no'}>
        {r.leido ? (hayCodigo ? 'Hemos leído la entrada. Revisa los datos y cámbialos si hace falta' : 'No hemos podido leer el código de este archivo. Ponlo a mano o prueba con una captura.') : 'El nombre y el número de reserva que lleva la entrada.'}
      </p>
      <div className="mt-5 flex flex-col gap-4">
        {campo('Nombre en la entrada', r.nombre ?? '', 'Eric Peña', (v) => onChange({ ...r, nombre: v || null }), false, 'nombre')}
        {campo('Nº de reserva', r.localizador ?? '', 'ABC123', (v) => onChange({ ...r, localizador: v.trim() ? v : null }), true, 'localizador')}
      </div>
    </HojaAbajo>
  )
}
