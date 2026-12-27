import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { aplicarLoLeidoDeLaTarjeta } from '../../../lib/tarjetaLeida'
import { useRef, useState, type ReactNode } from 'react'
import type { CodigoDelBillete } from '../../../store/useBilleteStore'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { useRouteStore } from '../../../store/useRouteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { leerBCBP, type DatosBilleteLeido } from '../../../lib/billeteLeer'
import { leerApodos, nombreDePila } from '../../../lib/billetesDelGrupo'
import { asignarTarjetas } from '../../../lib/asignarTarjetas'
import { revisarTarjetaDelVuelo, TITULO_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { ciudadDeSalida } from '../../../lib/billete'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { nombreVisible } from '../../../lib/nombrePersona'
import { escalasDe } from '../../../lib/escalasYUnion'
import { listaDelVuelo, esDelVuelo } from '../../../lib/vuelosDelGrupo'
import { guardarLoDePersona, ponerNumeroDelVuelo, useComprobarTarjeta } from './ComprobarTarjeta'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { useEsLaReserva } from './EsLaReserva'

export const TEXTO_TARJETA_MOVIDA = (nombre: string) => `Esta tarjeta era de ${nombre}: la hemos puesto en la suya.`

const nombreDe = (id: string) => {
  const p = useViajeCompartido.getState().gente.find((x) => x.id === id)
  return nombreVisible(nombreDePila(p ?? null)) || 'Alguien'
}

/** «2 tarjetas guardadas: ERIC y ALI», arriba. */
function avisarGuardadas(ids: readonly string[]) {
  const nombres = ids.map(nombreDe)
  const lista = nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0]
  useAddFlowStore.setState({ toast: { message: ids.length > 1 ? `${ids.length} tarjetas guardadas: ${lista}` : `Tarjeta guardada: ${lista}`, previous: null, id: Date.now(), arriba: true } })
}

type Puesta = { codigo: CodigoDelBillete; asiento?: string }

/**
 * (V127a §1, §2) SUBIR TARJETAS DE EMBARQUE desde fuera de la hoja (el botón de abajo, una fila de «Tarjetas de embarque» y la tarjeta en grande): un archivo con una o varias, cada una a su persona;
 * se guardan al momento. La que iba en una fila y es de otra persona lo dice abajo con [Deshacer]. Lo que no es una tarjeta de este viaje, su aviso y no se guarda nada.
 * Gratis y sin IA (el código se lee en el móvil). Con pase, además se lee entera (`alLeerTodo`). CONSULTAS A SUPABASE: 1 `upsert` de 1 fila (≈ 5 KB) por tarjeta guardada.
 */
export function useSubirTarjetas(kind: 'arrival' | 'departure', alLeerTodo?: (datos: DatosBilleteLeido, personaId: string | null) => void): { pedir: (personaId: string | null) => void; leyendo: boolean; nodos: ReactNode } {
  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef<string | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [aviso, setAviso] = useState<{ titulo: string; gris?: string; lineas?: LineaDeNoCuadra[] } | null>(null)
  const [numero, setNumero] = useState<{ numero: string; lineas: LineaDeNoCuadra[]; seguir: () => void } | null>(null)
  const tarjeta = useComprobarTarjeta({ kind, fecha: null, numeros: [], conEscalas: true })
  const reserva = useEsLaReserva()

  const guardar = (id: string | null, x: Puesta) => {
    const tripId = useSyncStore.getState().activeTripId
    if (tripId && id && useViajeCompartido.getState().gente.some((p) => p.id === id)) return guardarLoDePersona(kind, id, x)
    const local = useBilleteStore.getState().datos[kind] ?? null
    useBilleteStore.getState().poner(tripId, kind, {
      horaRoma: local?.horaRoma ?? null, localizador: local?.localizador ?? leerBCBP(x.codigo.texto ?? null)?.localizador ?? null, terminal: local?.terminal ?? null, asiento: x.asiento ?? local?.asiento ?? null, coche: local?.coche ?? null,
      embarque: local?.embarque ?? null, puerta: local?.puerta ?? null, equipaje: local?.equipaje ?? null, codigo: x.codigo, codigoFuera: local?.codigoFuera ?? null, dueno: id,
    })
  }
  /** Lo que había en la fila de una persona, para devolverlo con [Deshacer]. */
  const foto = (id: string) => {
    const tripId = useSyncStore.getState().activeTripId
    const tipo = tipoDelTramo(kind)
    const fila = useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === kind && d.clave === id) ?? null
    return () => {
      if (tripId && fila) useDocumentosDeEntrada.getState().poner(tripId, fila)
      else if (tripId && tipo) useDocumentosDeEntrada.getState().quitar(tripId, { tipo, refId: kind, clave: id })
      if (useViajeCompartido.getState().gente.find((p) => p.esYo)?.id === id && !fila?.codigo) useBilleteStore.getState().quitar(tripId, kind)
    }
  }

  const leer = async (f: File) => {
    const pedido = desde.current
    setLeyendo(true)
    try {
      const { leerTarjetaEnElMovil, leerCodigosEnElMovil, leerBillete } = await import('../../../lib/billeteLeer')
      const todo = await leerCodigosEnElMovil(f)
      if (!todo) return setAviso({ titulo: 'No hemos podido abrir ese archivo', gris: 'Prueba con una captura.' })
      let codigos: CodigoDelBillete[] = todo.codigos.filter((c) => leerBCBP(c.texto))
      if (reserva.parar(codigos[0]?.texto)) return
      // Una sola: con su recorte y su asiento.
      if (codigos.length === 1) {
        const una = await leerTarjetaEnElMovil(f)
        if (una && leerBCBP(una.codigo.texto)) codigos = [una.codigo]
      }
      const route = useRouteStore.getState().route
      if (!route) return
      const esIda = kind === 'arrival'
      const escalas = escalasDe(route, kind)
      const vuelo = {
        kind,
        fecha: (esIda ? route.answers.dateRange?.start : route.answers.dateRange?.end) ?? null,
        numeros: [esIda ? route.arrivalCodigo : route.departureCodigo, ...escalas.map((e) => e.codigo)],
        destino: { ciudad: route.destination },
        ciudadFuera: (esIda ? route.arrivalOtroPunto : route.departureOtroPunto)?.trim() || ciudadDeSalida(route) || null,
        conEscalas: escalas.length > 0,
      }
      const revisadas = await Promise.all(codigos.map(async (c) => ({ c, mal: await revisarTarjetaDelVuelo(c.texto, vuelo) })))
      const otroNumero = revisadas.find((x) => x.mal?.soloNumero)?.mal ?? null
      const colocar = async (validas: CodigoDelBillete[]) => {
        const gente = useViajeCompartido.getState().gente
        const tripId = useSyncStore.getState().activeTripId
        const van = gente.filter((p) => listaDelVuelo(route, kind)?.includes(p.id) ?? esDelVuelo(route, kind, p.id, null)).map((p) => p.id)
        if (gente.length === 0) {
          const asiento = leerBCBP(validas[0].texto)?.asiento
          guardar(null, { codigo: validas[0], ...(asiento ? { asiento } : {}) })
          return avisarGuardadasSinNombre()
        }
        const tipo = tipoDelTramo(kind)
        const conTarjeta = (id: string) => Boolean(useDocumentosDeEntrada.getState().docs.find((d) => d.tipo === tipo && d.refId === kind && d.clave === id)?.codigo)
        const yoId = gente.find((p) => p.esYo)?.id ?? null
        const r = asignarTarjetas(validas, { gente, van: van.length ? van : gente.map((p) => p.id), pedido: pedido ?? (gente.length === 1 ? yoId : null), apodos: leerApodos(tripId), conTarjeta, tripId })
        const deshacer = r.movidas.map((m) => foto(m.a))
        for (const p of r.puestas) {
          const asiento = leerBCBP(p.codigo.texto)?.asiento
          guardar(p.id, { codigo: p.codigo, ...(asiento ? { asiento } : {}) })
        }
        if (r.movidas.length === 1) {
          const m = r.movidas[0]
          useAddFlowStore.setState({
            toast: {
              message: TEXTO_TARJETA_MOVIDA(nombreDe(m.a)), previous: null, id: Date.now(), z: 200, conDeshacer: true, entero: true,
              // La devuelve a la fila donde se subió.
              alDeshacer: () => {
                deshacer[0]?.()
                const asiento = leerBCBP(m.codigo.texto)?.asiento
                guardar(m.de, { codigo: m.codigo, ...(asiento ? { asiento } : {}) })
              },
            },
          })
        } else if (r.puestas.length > 0) avisarGuardadas(r.puestas.map((p) => p.id))
        // Con pase, lo impreso (terminal, embarque, equipaje, localizador) de cada tarjeta.
        if (r.puestas.length > 0 && estadoDelPaseParaDocumentos() === 'con') {
          const sola = r.puestas.length === 1 ? r.puestas[0].id : null
          void leerBillete(f, { modo: 'avion', todo: true }).then((d) => (alLeerTodo ? alLeerTodo(d, sola) : aplicarLoLeidoDeLaTarjeta(kind, d, sola))).catch(() => {})
        }
        if (r.puestas.length > 0) return
        if (r.noVan.length > 0) return setAviso({ titulo: `Esta tarjeta es de ${nombreDe(r.noVan[0].id)}`, gris: 'No va en este vuelo. No hemos guardado nada.' })
        // En una fila, con un nombre que no conocemos, se puede decir de quién es.
        if (pedido && validas.length === 1) return void tarjeta.comprobar(validas[0], () => guardar(pedido, { codigo: validas[0] }), () => pedirArchivo(pedido), pedido)
        setAviso({ titulo: TITULO_NO_ES_DE_TU_VIAJE, gris: `La tarjeta es de ${r.ajenas[0] || 'otra persona'}, que no está en este viaje.` })
      }
      const buenas = revisadas.filter((x) => !x.mal).map((x) => x.c)
      const porNumero = revisadas.filter((x) => x.mal?.soloNumero).map((x) => x.c)
      if (otroNumero?.soloNumero) return setNumero({ numero: otroNumero.soloNumero, lineas: otroNumero.lineas, seguir: () => { ponerNumeroDelVuelo(kind, otroNumero.soloNumero!); void colocar([...buenas, ...porNumero]) } })
      if (buenas.length === 0) return setAviso({ titulo: TITULO_NO_ES_DE_TU_VIAJE, lineas: revisadas[0].mal!.lineas })
      await colocar(buenas)
    } finally {
      setLeyendo(false)
    }
  }

  const avisarGuardadasSinNombre = () => useAddFlowStore.setState({ toast: { message: 'Tarjeta guardada', previous: null, id: Date.now(), arriba: true } })
  // El selector se abre dentro del mismo toque (si no, el iPhone lo bloquea).
  const pedirArchivo = (personaId: string | null) => {
    desde.current = personaId
    archivo.current?.click()
  }

  const nodos = (
    <>
      <input ref={archivo} type="file" accept="image/*,application/pdf" className="hidden" data-subir-tarjetas={kind} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void leer(f) }} />
      {leyendo && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[320] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo la tarjeta de embarque…
        </div>
      )}
      {tarjeta.nodos}
      {reserva.nodos}
      {aviso && <HojaPapelNoCuadra datos="viaje" titulo={aviso.titulo} gris={aviso.gris} lineas={aviso.lineas} onClose={() => setAviso(null)} />}
      {numero && (
        <HojaPapelNoCuadra
          datos="numero"
          titulo="¿Es este vuelo?"
          lineas={numero.lineas}
          onClose={() => setNumero(null)}
          principal={{ texto: `Sí, poner ${numero.numero}`, onClick: () => { const s = numero.seguir; setNumero(null); s() } }}
          secundario={{ texto: 'No, subir otra', onClick: () => { setNumero(null); pedirArchivo(desde.current) } }}
        />
      )}
    </>
  )
  return { pedir: pedirArchivo, leyendo, nodos }
}
