import { useEffect, useRef, useState, type MutableRefObject } from 'react'
import { createPortal } from 'react-dom'
import { useBilletesDeExcursiones } from '../../../hooks/useBilleteExcursion'
import { planDePapeles } from '../../../lib/archivosDeReserva'
import { adultosQueNoSalen } from '../../../lib/entradaEnGrupo'
import { normalizarNombre } from '../../../lib/entradasPorPersona'
import { nombreVisible } from '../../../lib/nombrePersona'
import { recordadosDelViaje } from '../../../lib/nombresDelBillete'
import { esNino } from '../../../lib/quienVa'
import { entradaConCodigo, useBilleteStore, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useSyncStore } from '../../../store/useSyncStore'
import { nombreDe, type Persona } from '../../../store/useViajeCompartido'
import { useDocsDelViaje } from './CompartidoAlojCoche'
import { HojaNombresDelBillete, decisionesDeSalida, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'
import { HojaNoSaleEnLaReserva } from './HojaNoSaleEnLaReserva'
import { useNoCuadra } from './HojaNoCuadra'
import { personasDelPapel } from '../../../lib/personasDelPapel'
import { HojaValeParaTodos, LasEntradas, leerLasEntradas, type EntradaSubida } from './LasEntradas'
import { useReservasSubidas } from './ReservasSubidas'
import { useCodigosSueltos, useSinEntrada } from './CodigosSueltos'
import { repartirPorElPapel } from '../../../lib/duenosDeCodigos'

export interface ApiDeOtra {
  /** Lo subido desde el botón de junto a la X (ya leído). */
  recibir: (archivo: File, codigo: CodigoDelBillete | null, conVarios: boolean) => void
  /** El [Guardar] de la hoja: archivos, códigos de cada uno y el mío. */
  guardar: (reservaId: string, localizador: string | null) => void
}

const conCodigo = (c: CodigoDelBillete | null | undefined) => (c && entradaConCodigo({ personas: null, localizador: null, dueno: null, actualizado: '', codigo: c }) ? c : null)

/**
 * (V132g §2) «LA RESERVA» DE «OTRA», como la de una entrada: los archivos guardados, un QR por persona o uno para todos, los nombres del papel y el adulto que no sale.
 * Nada se guarda hasta [Guardar]; en una reserva ya guardada, las papeleras quitan al momento (preguntan antes). Las filas van como «excursion» (la tarjeta ya las lee).
 * CONSULTAS A SUPABASE: las de `documentos_de_entrada` de siempre (1 `upsert` o `delete` por fila al guardar).
 */
export function ReservaDeOtra({ api, refId, ids, yoId, gente, titulo, puedeEditar, codigoLeido, original, conVarios = false, freeTour, onQuitarDeQuienVa, onQuienVa }: {
  api: MutableRefObject<ApiDeOtra | null>
  /** El id de la reserva guardada ('' si es nueva). */
  refId: string
  /** «¿Quién va?» (yo incluido). */
  ids: readonly string[]
  yoId: string | null
  gente: Persona[]
  titulo: string
  puedeEditar: boolean
  /** El código del documento con el que se abrió la hoja. */
  codigoLeido: CodigoDelBillete | null
  /** El archivo con el que se abrió la hoja: también queda en «La reserva». */
  original?: File
  /** El documento traía varios códigos. */
  conVarios?: boolean
  freeTour: boolean
  onQuitarDeQuienVa: (id: string) => void
  onQuienVa: (ids: string[]) => void
}) {
  const yo = yoId ?? 'yo'
  const docs = useDocsDelViaje()
  const billetes = useBilletesDeExcursiones()
  const deEsta = refId ? docs.filter((d) => d.tipo === 'excursion' && d.refId === refId) : []
  const [puestas, setPuestas] = useState<Record<string, EntradaSubida | null>>({})
  const [comunQuitado, setComunQuitado] = useState(false)
  const [paraTodos, setParaTodos] = useState(false)
  const [qrAlSubir, setQrAlSubir] = useState<{ fila: string; subida: EntradaSubida } | null>(null)
  const [porNombres, setPorNombres] = useState<{ subidas: EntradaSubida[]; filas: NombreDelBillete[]; recordados: Record<string, string> } | null>(null)
  const [noSalen, setNoSalen] = useState<string[]>([])
  const archivos = useReservasSubidas('excursion', refId)
  const sueltos = useCodigosSueltos('excursion', refId)
  const sinEntrada = useSinEntrada('excursion', refId)
  const comun = comunQuitado ? null : (deEsta.find((d) => d.clave === 'comun' && d.codigo) ?? null)
  const miCodigo = conCodigo(codigoLeido ?? (refId ? billetes.de(refId)?.codigo : null))
  const orden = [...(ids.length ? ids : [yo])].sort((a, b) => (a === yo ? -1 : b === yo ? 1 : 0))
  const persona = (id: string) => gente.find((p) => p.id === id) ?? null
  const nombre = (id: string) => nombreVisible(nombreDe(persona(id) ?? undefined) ?? '') || 'Alguien'
  const esNinoId = (id: string) => {
    const p = persona(id)
    return p ? esNino(p) : false
  }
  const codigoDe = (id: string): CodigoDelBillete | null => {
    if (id in puestas) return puestas[id]?.codigo ?? null
    if (comun) return conCodigo(comun.codigo)
    return (id === yo ? miCodigo : null) ?? conCodigo(deEsta.find((d) => d.clave === id)?.codigo)
  }
  const soyAdmin = Boolean(persona(yo)?.esAdmin)
  const puedeQuitar = (id: string) => id in puestas || id === yo || soyAdmin || (comun ?? deEsta.find((d) => d.clave === id))?.subidoPor === yo

  const copiasDelComun = (): Record<string, EntradaSubida> => (comun?.codigo ? Object.fromEntries(orden.map((id) => [id, { nombre: null, codigo: comun.codigo! }])) : {})
  const poner = (nuevas: Record<string, EntradaSubida | null>) => {
    const copias = copiasDelComun()
    if (comun) setComunQuitado(true)
    setParaTodos(false)
    setPuestas((antes) => ({ ...copias, ...antes, ...nuevas }))
  }
  const preguntarSiEsDeTodos = (fila: string, subida: EntradaSubida) => {
    if (orden.length > 1 && subida.codigo.texto && orden.every((id) => id === fila || !codigoDe(id))) setQrAlSubir({ fila, subida })
  }
  const noCuadra = useNoCuadra()
  /** (V133c §2) Como en las entradas: un QR y el papel dice para cuántas personas es. */
  const unoParaTodosSegunElPapel = (fila: string, subidas: EntradaSubida[]): boolean => {
    const n = subidas.length === 1 && subidas[0].codigo.texto ? personasDelPapel(subidas[0].trozo) : null
    if (!n || n < 2 || orden.length < 2 || !orden.every((id) => id === fila || !codigoDe(id))) return false
    const aplicar = (ids: string[]) => {
      onQuienVa(ids)
      poner(Object.fromEntries([...new Set([...orden, ...ids])].map((id) => [id, ids.includes(id) ? subidas[0] : null])))
      setParaTodos(true)
    }
    aplicar(orden)
    if (n !== orden.length) noCuadra.pedir({ personas: n, marcados: orden, cosa: 'reserva', aplicar })
    return true
  }
  const conNombres = (subidas: EntradaSubida[], quienEs: (string | null)[]) => {
    const van = subidas.flatMap((x, i) => (quienEs[i] ? [{ ...x, personaId: quienEs[i]! }] : []))
    const quienes = van.map((x) => x.personaId)
    poner(Object.fromEntries(van.map((x) => [x.personaId, x])))
    setNoSalen(van.length < subidas.length ? [] : adultosQueNoSalen({ ids: orden, enElPapel: quienes, nombresEnElPapel: subidas.length, yoId: yo, esNino: esNinoId, tiene: (id) => Boolean(codigoDe(id)) }))
    if (quienes.length) onQuienVa([...new Set([...(van.length < subidas.length ? quienes : [...orden, ...quienes])])])
  }
  const alSubir = async (fila: string, elegido: File | File[]): Promise<string | null> => {
    const lista = Array.isArray(elegido) ? elegido : [elegido]
    let r: Awaited<ReturnType<typeof leerLasEntradas>> = null
    for (const a of lista) {
      const una = await leerLasEntradas(a)
      if (una) r = r ? { ...r, subidas: [...r.subidas, ...una.subidas], aviso: r.aviso ?? una.aviso } : una
    }
    if (!r) return 'No hemos podido abrir ese archivo. Prueba con una captura.'
    void archivos.anadir(lista)
    const s = r.subidas
    if (s.length === 0) return r.aviso
    if (unoParaTodosSegunElPapel(fila, s)) return r.aviso
    if (orden.length < 2 || !s.every((x) => x.nombre)) {
      if (s.length === 1) {
        poner({ [fila]: s[0] })
        preguntarSiEsDeTodos(fila, s[0])
      } else {
        const rep = repartirPorElPapel(s.map((x) => x.trozo ?? ''), orden.flatMap((id) => persona(id) ?? []), { primero: fila, yaTiene: (id) => Boolean(codigoDe(id)), nombres: s.map((x) => x.nombre) })
        poner(Object.fromEntries(Object.entries(rep.puestos).map(([id, i]) => [id, s[i]])))
        sueltos.anadir(rep.sueltos.map((x) => ({ codigo: s[x.indice].codigo, nombre: x.nombre })))
      }
      return r.aviso
    }
    const recordados = await recordadosDelViaje(useSyncStore.getState().activeTripId ?? null)
    const filas = s.map((x) => ({ nombre: x.nombre! }))
    const d = decisionesDeSalida(filas, gente, recordados)
    if (todosSeguros(d)) {
      conNombres(s, filas.map((x) => d[normalizarNombre(x.nombre)].personaId))
      if (s.length === 1) preguntarSiEsDeTodos(fila, s[0])
    } else setPorNombres({ subidas: s, filas, recordados })
    return r.aviso
  }

  const quitar = (id: string) => {
    if (refId) {
      const tid = useSyncStore.getState().activeTripId ?? null
      const almacen = useDocumentosDeEntrada.getState()
      const doc = comun ?? deEsta.find((d) => d.clave === id)
      if (doc) almacen.quitar(tid, doc)
      // Los demás conservan la suya, cada uno con su copia.
      if (comun) for (const x of orden) if (x !== id) almacen.poner(tid, { tipo: 'excursion', refId, clave: x, subidoPor: yo, para: orden, nombre: null, localizador: comun.localizador, personas: 1, codigo: comun.codigo })
      const mio = id === yo ? billetes.de(refId) : null
      if (mio) useBilleteStore.getState().ponerExcursion(tid, refId, { personas: mio.personas, localizador: mio.localizador, codigo: null, dueno: mio.dueno })
    }
    poner({ [id]: null })
  }
  const quitarLaReserva = () => {
    if (refId) {
      const tid = useSyncStore.getState().activeTripId ?? null
      for (const d of deEsta) useDocumentosDeEntrada.getState().quitar(tid, d)
      const mio = billetes.de(refId)
      if (mio) useBilleteStore.getState().ponerExcursion(tid, refId, { personas: mio.personas, localizador: mio.localizador, codigo: null, dueno: mio.dueno })
    }
    setComunQuitado(true)
    setParaTodos(false)
    setPuestas(Object.fromEntries(orden.map((id) => [id, null])))
  }

  api.current = {
    recibir: (archivo, codigo, conVarios) => {
      if (conVarios) return void alSubir(yo, archivo)
      void archivos.anadir([archivo])
      const c = conCodigo(codigo)
      if (!c) return
      poner({ [yo]: { nombre: null, codigo: c } })
      preguntarSiEsDeTodos(yo, { nombre: null, codigo: c })
    },
    guardar: (reservaId, localizador) => {
      const tid = useSyncStore.getState().activeTripId ?? null
      const plan = planDePapeles<CodigoDelBillete>({ puestas: Object.fromEntries(Object.entries(puestas).map(([id, x]) => [id, x?.codigo ?? null])), ids: orden, yoId: yo, paraTodos, comunQuitado })
      if (plan.mio !== undefined) {
        const antes = useBilleteStore.getState().datos.excursiones?.[reservaId] ?? null
        useBilleteStore.getState().ponerExcursion(tid, reservaId, { personas: antes?.personas ?? null, localizador: antes?.localizador ?? localizador, codigo: plan.mio, dueno: antes?.dueno ?? yoId })
      }
      const almacen = useDocumentosDeEntrada.getState()
      for (const clave of plan.quitar) almacen.quitar(tid, { tipo: 'excursion', refId: reservaId, clave })
      for (const f of plan.poner) almacen.poner(tid, { tipo: 'excursion', refId: reservaId, clave: f.clave, subidoPor: yo, para: orden, nombre: null, localizador, personas: f.clave === 'comun' ? orden.length : 1, codigo: f.codigo })
      almacen.cambiarPara(tid, 'excursion', reservaId, orden)
      archivos.guardar({ yoId: yo, para: orden, refDeLaReserva: reservaId })
      sueltos.guardar({ yoId: yo, para: orden, refDeLaReserva: reservaId })
      sinEntrada.guardar({ yoId: yo, para: orden, refDeLaReserva: reservaId })
    },
  }
  const mirado = useRef(false)
  useEffect(() => {
    if (mirado.current || !original) return
    mirado.current = true
    // Como lo subido desde dentro de la hoja: con varios códigos se reparten; con uno, se pregunta si es para todos.
    api.current?.recibir(original, codigoLeido, conVarios)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="flex flex-col gap-3" data-reserva-de-otra>
      {porNombres && createPortal(
        <HojaNombresDelBillete
          filas={porNombres.filas}
          personas={gente}
          yoId={yoId}
          tripId={useSyncStore.getState().activeTripId ?? null}
          recordados={porNombres.recordados}
          kicker="Subir la reserva"
          titulo={`Esta reserva es de ${porNombres.filas.length} ${porNombres.filas.length === 1 ? 'persona' : 'personas'}`}
          onClose={() => setPorNombres(null)}
          onGuardar={(quienEs) => {
            conNombres(porNombres.subidas, quienEs)
            setPorNombres(null)
          }}
        />,
        document.body,
      )}
      {noSalen.length > 0 && (
        <HojaNoSaleEnLaReserva
          persona={persona(noSalen[0])}
          nombre={nombre(noSalen[0])}
          onNo={() => {
            onQuitarDeQuienVa(noSalen[0])
            setNoSalen((antes) => antes.slice(1))
          }}
          onSi={() => setNoSalen((antes) => antes.slice(1))}
        />
      )}
      {noCuadra.nodo && createPortal(noCuadra.nodo, document.body)}
      {qrAlSubir && (
        <HojaValeParaTodos
          soloDe={qrAlSubir.fila === yo ? null : nombre(qrAlSubir.fila)}
          onSi={() => {
            setPuestas((antes) => ({ ...antes, ...Object.fromEntries(orden.map((id) => [id, qrAlSubir.subida])) }))
            setParaTodos(true)
            setQrAlSubir(null)
          }}
          onNo={() => setQrAlSubir(null)}
          onClose={() => setQrAlSubir(null)}
        />
      )}
      <LasEntradas
        reservas={archivos}
        sueltos={sueltos}
        sinEntrada={sinEntrada}
        sonReservas
        gente={gente}
        onColocar={poner}
        onEntraEnElViaje={(id) => onQuienVa([...new Set([...orden, id])])}
        bloque="otra"
        freeTour={freeTour}
        personaDe={persona}
        esNino={esNinoId}
        onQuitarLaReserva={quitarLaReserva}
        titulo={titulo}
        ids={orden}
        yoId={yo}
        nombreDe={nombre}
        codigoDe={codigoDe}
        onArchivo={alSubir}
        onQuitar={quitar}
        puedeEditar={(id) => id === yo || puedeEditar}
        puedeQuitar={puedeQuitar}
      />
    </div>
  )
}
