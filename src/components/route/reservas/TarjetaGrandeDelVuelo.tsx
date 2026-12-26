import { useRef, useState } from 'react'
import { useBillete } from '../../../hooks/useBillete'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { usePermisosDelViaje } from '../../../hooks/usePermisosDelViaje'
import { useAddFlowStore } from '../../../store/useAddFlowStore'
import { useBilleteStore, type CodigoDelBillete } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { leerApodos, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import { leerBCBP } from '../../../lib/billeteLeer'
import { duenoDeLaTarjeta } from '../../../lib/papelDelViaje'
import { nombreVisible } from '../../../lib/nombrePersona'
import type { Route } from '../../../lib/types'
import { guardarLoDePersona, useComprobarTarjeta } from './ComprobarTarjeta'
import { CodigoPantallaCompleta, type PaginaDeCodigo } from './TarjetaBillete'
import { useEsLaReserva } from './EsLaReserva'

/**
 * (V125c §4) LA TARJETA GRANDE DE UN VUELO (tren, bus, ferry) ya guardado: una por cada persona que va, la mía primero; quien no la tiene puede subirla desde ahí. La usan RESERVAS, DÍAS y HOY.
 * Se monta siempre (la comprobación de lo subido sale con la tarjeta ya cerrada). Sin consultas nuevas: lee las filas que ya se sincronizan.
 */
export function TarjetaGrandeDelVuelo({ route, kind, avion, abierta, onClose, titulo, cuando, datos = [] }: { route: Route; kind: 'arrival' | 'departure'; avion: boolean; abierta: boolean; onClose: () => void; titulo: string; cuando: string; datos?: { rotulo: string; valor: string }[] }) {
  const esIda = kind === 'arrival'
  const uso = useBilletesDelTramo(route, kind)
  const { billete } = useBillete(kind, (esIda ? route.arrivalFlightTime : route.departureFlightTime) ?? null)
  const rol = usePermisosDelViaje().rol
  const yoId = uso.yoId
  const grupo = uso.tipo ? uso.grupo : null
  const demas = grupo?.hayGrupo ? grupo.losDemas : []
  const conQr = (c: CodigoDelBillete | null | undefined) => (c && (c.dibujo || c.imagen) ? c : null)
  const mio = conQr(billete?.codigo) ?? conQr(grupo?.yo?.doc?.codigo)
  const miAsiento = billete?.asiento ?? grupo?.yo?.asiento ?? null
  const paginas: (PaginaDeCodigo & { id: string | null })[] = [
    { nombre: 'TÚ', codigo: mio, pie: miAsiento ? `Asiento ${miAsiento}` : '', personaId: yoId, asiento: miAsiento, id: yoId },
    ...demas.map((f) => ({ nombre: nombreVisible(nombreDePila(f.persona)) || 'Alguien del viaje', codigo: conQr(f.doc?.codigo), pie: f.asiento ? `Asiento ${f.asiento}` : '', personaId: f.persona.id as string | null, asiento: f.asiento, id: f.persona.id as string | null })),
  ]

  const archivo = useRef<HTMLInputElement>(null)
  const desde = useRef<string | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const van = [yoId, ...demas.map((f) => f.persona.id)].filter((x): x is string => Boolean(x))
  const avisar = (message: string, alDeshacer?: () => void) => useAddFlowStore.setState({ toast: { message, previous: null, id: Date.now(), ...(alDeshacer ? { alDeshacer } : {}) } })
  const guardarEn = (id: string | null, cambios: { codigo: CodigoDelBillete; asiento?: string }) => {
    const tripId = useSyncStore.getState().activeTripId
    if (tripId && id && useViajeCompartido.getState().gente.some((p) => p.id === id)) return guardarLoDePersona(kind, id, cambios)
    const local = useBilleteStore.getState().datos[kind] ?? null
    useBilleteStore.getState().poner(tripId, kind, {
      horaRoma: local?.horaRoma ?? null, localizador: local?.localizador ?? null, terminal: local?.terminal ?? null, asiento: cambios.asiento ?? local?.asiento ?? null, coche: local?.coche ?? null,
      embarque: local?.embarque ?? null, puerta: local?.puerta ?? null, equipaje: local?.equipaje ?? null, codigo: cambios.codigo, codigoFuera: local?.codigoFuera ?? null, dueno: id,
    })
  }
  const tarjeta = useComprobarTarjeta(
    avion ? { kind, fecha: (esIda ? route.answers.dateRange?.start : route.answers.dateRange?.end) ?? null, numeros: [esIda ? route.arrivalCodigo : route.departureCodigo], otroPunto: (esIda ? route.arrivalOtroPunto : route.departureOtroPunto) ?? null, van } : null,
    (id, codigo) => {
      const asiento = leerBCBP(codigo.texto ?? null)?.asiento
      guardarEn(id, { codigo, ...(asiento ? { asiento } : {}) })
    },
  )
  const reserva = useEsLaReserva(kind)
  const leer = async (f: File) => {
    const pedido = desde.current
    setLeyendo(true)
    const { leerTarjetaEnElMovil } = await import('../../../lib/billeteLeer')
    const r = await leerTarjetaEnElMovil(f)
    setLeyendo(false)
    if (!r) return avisar('No hemos podido abrir ese archivo. Prueba con una captura.')
    // (V126b §1) La reserva no es una tarjeta de embarque.
    if (avion && reserva.parar(f, r.conCodigo ? r.codigo.texto : null)) return
    const cambios = { codigo: r.codigo, ...(r.asiento ? { asiento: r.asiento } : {}) }
    if (!avion || !r.conCodigo || !leerBCBP(r.codigo.texto)) return guardarEn(pedido, cambios)
    const gente = useViajeCompartido.getState().gente
    const dueno = duenoDeLaTarjeta(nombreDeBCBP(r.codigo.texto ?? null), gente, leerApodos(useSyncStore.getState().activeTripId))
    const destino = dueno?.id ?? pedido
    if (dueno && destino !== pedido && !van.includes(dueno.id)) return avisar(`Esa tarjeta es de ${nombreVisible(dueno.nombre)}, que no va en este vuelo.`)
    await tarjeta.comprobar(r.codigo, () => {
      const antes = useBilleteStore.getState().datos[kind] ?? null
      const tripId = useSyncStore.getState().activeTripId
      const fila = tripId ? (uso.grupo.losDemas.find((x) => x.persona.id === destino)?.doc ?? null) : null
      guardarEn(destino, cambios)
      // (V125c §3) La de otra persona va sola a su recuadro, con [Deshacer].
      if (dueno && destino !== pedido) {
        avisar(`Tarjeta de ${nombreVisible(dueno.nombre)} guardada en su recuadro`, () => {
          if (destino === yoId) {
            if (antes) useBilleteStore.getState().poner(tripId, kind, antes)
            else uso.quitar(destino)
          } else if (fila?.codigo) guardarLoDePersona(kind, destino!, { codigo: fila.codigo, asiento: fila.datos?.asiento ?? '' })
          else uso.quitar(destino!)
        })
      }
    }, () => { desde.current = pedido; archivo.current?.click() }, destino)
  }
  const tocada = 0

  return (
    <>
      <input ref={archivo} type="file" accept="image/*,application/pdf" className="hidden" data-grande-archivo="" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void leer(f) }} />
      {leyendo && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[320] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo tu {avion ? 'tarjeta de embarque' : 'billete'}…
        </div>
      )}
      {tarjeta.nodos}
      {reserva.nodos}
      {abierta && (
        <CodigoPantallaCompleta
          codigo={paginas[0].codigo}
          otros={paginas.slice(1)}
          inicial={tocada}
          nombreDelPrimero={paginas[0].nombre}
          quienId={paginas[0].personaId}
          asiento={paginas[0].asiento}
          pie={paginas[0].pie}
          datos={datos}
          rotulo={avion ? 'Tu tarjeta de embarque' : 'Tu billete'}
          titulo={titulo}
          cuando={cuando}
          embarque={{
            avion,
            puede: (i) => paginas[i].id === yoId || rol !== 'recomendar',
            subir: (i) => {
              desde.current = paginas[i].id
              archivo.current?.click()
              onClose()
            },
          }}
          onClose={onClose}
        />
      )}
    </>
  )
}
