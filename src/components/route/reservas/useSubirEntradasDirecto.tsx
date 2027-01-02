import { avisarFallo } from '../../../lib/avisoDeFallo'
import { LeyendoConQr } from './LeyendoConQr'
import { nombreVisible } from '../../../lib/nombrePersona'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { useEffect, useRef, useState } from 'react'
import type { Reservation } from '../../../lib/bookings'
import { HojaValeParaTodos, leerLasEntradas, type EntradaSubida } from './LasEntradas'
import { conCodigo, normalizarNombre, repartirPorNombre, type TipoDeDocumento } from '../../../lib/entradasPorPersona'
import { useDocumentosDeLaEntrada } from '../../../hooks/useDocumentosDeLaEntrada'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { esNino } from '../../../lib/quienVa'
import { adultosQueNoSalen } from '../../../lib/entradaEnGrupo'
import { HojaNoSaleEnLaReserva } from './HojaNoSaleEnLaReserva'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { recordadosDelViaje } from '../../../lib/nombresDelBillete'
import { decisionesDeSalida, HojaNombresDelBillete, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'
import { useCodigosSueltos } from './CodigosSueltos'
import { personaDelTrozo, repartirPorElPapel } from '../../../lib/duenosDeCodigos'
import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { guardarArchivosDeReserva, guardarSinLeer } from './ReservasSubidas'

/**
 * (V129a §4) [↥ Subir] y el botón de abajo de una entrada o excursión en grupo: directo a elegir los archivos (uno o varios), sin hoja en medio; solo salen las preguntas que hagan falta.
 */
export function useSubirEntradasDirecto(tipo: TipoDeDocumento) {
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
      {estado && <PreguntasDeLaSubida key={estado.n} reserva={estado.reserva} tipo={tipo} directo={{ files: estado.files, fila: estado.fila }} onClose={() => setEstado(null)} />}
    </>
  )
  return { pedir, nodos }
}

/**
 * (V133d §1) Ya NO hay hoja «Las entradas de cada uno»: la hoja de una entrada o excursión es la de siempre (`AddReservationSheet`). Esto es solo lo que se lee al subir desde la tarjeta cerrada, con sus preguntas.
 * Cada QR a su persona por lo que dice el papel (V133a), nunca por orden si el papel trae nombres; lo que no es de nadie queda «sin dueño».
 */
function PreguntasDeLaSubida({ reserva, tipo, onClose, directo }: { reserva: Reservation; tipo: TipoDeDocumento; onClose: () => void; directo: { files: File[]; fila: string | null } }) {
  const uso = useDocumentosDeLaEntrada(reserva, tipo)
  const gente = useViajeCompartido((s) => s.gente)
  const [leyendo, setLeyendo] = useState(false)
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
  // (V120e) Un solo QR y varias personas: se pregunta si vale para todos.
  const [unQr, setUnQr] = useState<{ subida: EntradaSubida; fila: string } | null>(null)
  const sueltos = useCodigosSueltos(tipo, reserva.refId)
  const nombreDe = (id: string) => uso.lista.find((x) => x.personaId === id)?.nombre ?? ''
  const nombreCompleto = (id: string) => (gente.find((p) => p.id === id)?.nombre ?? '').trim()

  // (V136b §2) No se ha podido leer nada: el archivo se guarda igual y arriba se dice eso, no otro texto.
  const sinLectura = useRef(false)
  const alElegirVarios = async (archivos: File[], fila: string | null) => {
    setLeyendo(true)
    setMensaje(null)
    try {
      const leidos: EntradaSubida[] = []
      let aviso: string | null = null
      for (const a of archivos) {
        const r = await leerLasEntradas(a)
        leidos.push(...(r?.subidas ?? []))
        aviso = aviso ?? r?.aviso ?? null
      }
      if (leidos.length === 0) {
        sinLectura.current = true
        setMensaje(aviso ?? 'No hemos encontrado ningún código en los archivos. Súbelas una a una o escribe los datos.')
        return
      }
      await colocar(leidos, fila)
    } finally {
      setLeyendo(false)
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
        if (reparto.comun.codigo.texto && fila) setUnQr({ subida, fila })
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
      // (V133d §1; regla V133a) Cada QR a quien dice el papel; si el papel no trae nombres, adultos, niños y bebés; una foto sin texto queda «sin dueño».
      const van = uso.lista.flatMap((x) => gente.find((p) => p.id === x.personaId) ?? [])
      const puestos: Record<string, EntradaSubida> = {}
      let sinDuenoN = 0
      if (leidos.length === 1) {
        const id = personaDelTrozo(leidos[0].trozo ?? '', van)?.id ?? primero ?? uso.lista[0]?.personaId
        if (id) puestos[id] = leidos[0]
      } else {
        const tienen = new Set(uso.lista.filter((x) => conCodigo(x.doc)).map((x) => x.personaId))
        const r = repartirPorElPapel(leidos.map((x) => x.trozo ?? ''), van, { primero: primero ?? undefined, yaTiene: (id) => tienen.has(id), nombres: leidos.map((x) => x.nombre) })
        for (const [id, i] of Object.entries(r.puestos)) puestos[id] = leidos[i]
        sueltos.anadir(r.sueltos.map((x) => ({ codigo: leidos[x.indice].codigo, nombre: x.nombre })))
        if (uso.yoId) sueltos.guardar({ yoId: uso.yoId, para: uso.lista.map((x) => x.personaId) })
        sinDuenoN = r.sueltos.length
      }
      let colocadas = 0
      for (const [personaId, c] of Object.entries(puestos)) {
        if (!uso.puedeSubir(personaId)) continue
        uso.guardar(personaId, { codigo: c.codigo, localizador: null, personas: 1, nombre: c.nombre ?? (nombreCompleto(personaId) || null) })
        colocadas++
      }
      const faltan = uso.lista.filter((x) => !puestos[x.personaId] && !conCodigo(x.doc) && !esNinoId(x.personaId)).map((x) => x.nombre)
      setMensaje(
        sinDuenoN > 0
          ? `Hay ${sinDuenoN} ${sinDuenoN === 1 ? 'código' : 'códigos'} sin dueño: abre la entrada con el lápiz y di de quién ${sinDuenoN === 1 ? 'es' : 'es cada uno'}.`
          : colocadas === 0
            ? 'No hemos sabido colocar ninguna por el nombre. Abre la entrada con el lápiz y súbelas una a una.'
            : faltan.length > 0
              ? `Hemos colocado ${colocadas} de ${uso.lista.length}. Faltan: ${faltan.join(', ')}.`
              : `Listas las ${uso.lista.length}: cada una en el móvil de su dueño.`,
      )
  }

  // (V129a) Directo: se lee nada más abrir; al acabar (sin preguntas pendientes), un aviso arriba con lo guardado y se cierra.
  const antes = useRef<string[] | null>(null)
  const guardado = useRef(false)
  const [hecho, setHecho] = useState(false)
  useEffect(() => {
    if (antes.current) return
    antes.current = uso.lista.filter((x) => conCodigo(x.doc)).map((x) => x.personaId)
    void (async () => {
      // (V133d §2) El papel que es de otra cosa (un billete, un hotel) va a su sitio y aquí no se guarda nada.
      if (await desviarSiNoEsDeAqui(directo.files[0], tipo === 'excursion' ? 'excursion' : 'entrada')) return onClose()
      try {
        await alElegirVarios(directo.files, directo.fila ?? uso.yoId)
      } catch {
        sinLectura.current = true
      }
      setHecho(true)
    })()
    // Una vez, con los archivos elegidos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (!hecho || leyendo || unQr || porNombres || noSalen.length > 0) return
    const nuevas = uso.lista.filter((x) => conCodigo(x.doc) && !antes.current!.includes(x.personaId)).map((x) => nombreVisible(x.nombre) || 'Alguien')
    const texto = nuevas.length > 1 ? `${nuevas.length} entradas guardadas: ${nuevas.slice(0, -1).join(', ')} y ${nuevas[nuevas.length - 1]}` : nuevas.length === 1 ? `Entrada guardada: ${nuevas[0]}` : mensaje
    if (texto && !sinLectura.current) useAddFlowStore.setState({ toast: { message: texto, previous: null, id: Date.now(), arriba: true, z: 200 } })
    // (V133e §2) El archivo se guarda con la reserva, como al subirlo desde su hoja.
    if (!guardado.current) {
      guardado.current = true
      const para = useRouteStore.getState().reservations.find((r) => r.id === reserva.id)?.paraQuien ?? uso.lista.map((x) => x.personaId)
      if (sinLectura.current) void guardarSinLeer(tipo, reserva.refId, directo.files, para).then((bien) => { if (!bien) avisarFallo(mensaje ?? undefined) })
      else void guardarArchivosDeReserva(tipo, reserva.refId, directo.files, { yoId: uso.yoId ?? 'yo', para })
    }
    onClose()
  }, [noSalen, hecho, leyendo, unQr, porNombres, uso.lista, mensaje, onClose])

  return (
    <>
      {leyendo && <LeyendoConQr que="entrada" varias />}
      {leyendo && estadoDelPaseParaDocumentos() !== 'con' && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[320] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo las entradas…
        </div>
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
            uso.guardar(unQr.fila, { codigo: unQr.subida.codigo, localizador: null, personas: 1, nombre: nombreCompleto(unQr.fila) || null })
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
    </>
  )
}
