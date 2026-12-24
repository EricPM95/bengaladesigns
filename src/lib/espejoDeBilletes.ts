/**
 * (V113t) EL ESPEJO DEL BILLETE: lo que esta persona guarda en SU billete (asiento, localizador, QR…) se copia a su fila compartida del viaje (`documentos_de_entrada`, tipo vuelo | tren | bus | ferry),
 * y lo que otra persona sube a MI nombre llega a mi billete de siempre (el que leen HOY, la ficha y el modo sin internet). Sin internet todo sigue en el móvil.
 * CONSULTAS A SUPABASE: ninguna propia; solo el `upsert` de la fila de `subirUno` (1 fila, ≈ 5 KB, al guardar) y el borrado al quitar.
 */
import { tripModes } from './arrivalReturn'
import { esOtroVuelo, tipoDeTransporte } from './billetesDelGrupo'
import type { DatosDeUnBillete, DocumentoGuardado, TipoDeTransporteCompartido } from './entradasPorPersona'
import { espejoDelBillete, useBilleteStore, type BilleteGuardado, type LegDelBillete } from '../store/useBilleteStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { useViajeCompartido } from '../store/useViajeCompartido'

/** El tipo de billete de un tramo del viaje abierto (`null` en coche: no hay billete). */
export function tipoDelTramo(kind: LegDelBillete): TipoDeTransporteCompartido | null {
  const route = useRouteStore.getState().route
  if (!route) return null
  const modo = kind === 'arrival' ? tripModes(route).arrival : tripModes(route).departure
  return modo === 'coche' ? null : tipoDeTransporte(modo)
}

const limpio = (t: string | null | undefined) => (t ?? '').trim() || null

/** Lo personal del billete de la app de siempre, en el formato de la fila compartida. */
export function datosDeMiBillete(b: BilleteGuardado, previo?: DocumentoGuardado['datos']): DatosDeUnBillete {
  return {
    ...(previo ?? {}),
    asiento: limpio(b.asiento),
    terminal: limpio(b.terminal),
    coche: limpio(b.coche),
    embarque: limpio(b.embarque),
    puerta: limpio(b.puerta),
    equipaje: limpio(b.equipaje),
    horaRoma: b.horaRoma,
    // El número y la hora del vuelo del GRUPO (la ruta); el de su propio documento lo pone quien lo lee (`numero` ya guardado en `previo`).
    numero: previo?.numero ?? null,
    hora: previo?.hora ?? null,
  }
}

/** Copia MI billete a la fila compartida (o la quita si ya no hay billete). */
export function copiarMiBillete(tripId: string | null, kind: LegDelBillete, b: BilleteGuardado | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const tipo = tipoDelTramo(kind)
  if (!yo || !tipo || !tripId) return
  const docs = useDocumentosDeEntrada.getState()
  const previo = (docs.tripId === tripId ? docs.docs : []).find((d) => d.tipo === tipo && d.refId === kind && d.clave === yo.id) ?? null
  if (!b) {
    // (V120c) Si la fila guarda además que se unió, su vuelo aparte o su precio, se vacía el billete pero eso se queda.
    const x = previo?.datos
    if (previo && (x?.respuesta || x?.vuelo || x?.precio)) docs.poner(tripId, { ...previo, localizador: null, codigo: null, datos: { respuesta: x.respuesta, vuelo: x.vuelo, precio: x.precio, pagadoPor: x.pagadoPor, para: x.para, sumado: x.sumado, creadoPor: x.creadoPor, otroVuelo: x.otroVuelo } })
    else if (previo) docs.quitar(tripId, { tipo, refId: kind, clave: yo.id })
    return
  }
  docs.poner(tripId, {
    tipo,
    refId: kind,
    clave: yo.id,
    subidoPor: yo.id,
    para: [],
    nombre: previo?.nombre ?? null,
    localizador: limpio(b.localizador),
    personas: null,
    codigo: b.codigo,
    datos: datosDeMiBillete(b, previo?.datos),
  })
}

/** Cambia una marca de MI fila sin tocar lo demás (otro vuelo, revisado, nombre que no cuadra…). */
export function marcarMiFila(tripId: string | null, kind: LegDelBillete, cambios: Partial<DatosDeUnBillete>, nombre?: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const tipo = tipoDelTramo(kind)
  if (!yo || !tipo || !tripId) return
  marcarFilaDe(tripId, kind, yo.id, cambios, nombre)
}

/** Cambia una marca de la fila de CUALQUIER persona del viaje (cualquiera puede subir o corregir el de cualquiera). Si la fila no existe, se crea vacía. */
export function marcarFilaDe(tripId: string | null, kind: LegDelBillete, personaId: string, cambios: Partial<DatosDeUnBillete>, nombre?: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const tipo = tipoDelTramo(kind)
  if (!yo || !tipo || !tripId) return
  const docs = useDocumentosDeEntrada.getState()
  const previo = (docs.tripId === tripId ? docs.docs : []).find((d) => d.tipo === tipo && d.refId === kind && d.clave === personaId) ?? null
  docs.poner(tripId, {
    tipo,
    refId: kind,
    clave: personaId,
    subidoPor: previo?.subidoPor ?? yo.id,
    para: [],
    nombre: nombre !== undefined ? nombre : (previo?.nombre ?? null),
    localizador: previo?.localizador ?? null,
    personas: null,
    codigo: previo?.codigo ?? null,
    datos: { ...(previo?.datos ?? {}), ...cambios },
  })
}

/** (V113t) Lo que otra persona sube a MI nombre llega a mi billete de siempre (HOY, la ficha y el modo sin internet lo leen de ahí). Se llama al cargar las filas. */
export function traerLoQueSubieronPorMi(tripId: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const docs = useDocumentosDeEntrada.getState()
  if (!yo || !tripId || docs.tripId !== tripId) return
  const billetes = useBilleteStore.getState()
  billetes.cargar(tripId)
  for (const kind of ['arrival', 'departure'] as const) {
    const tipo = tipoDelTramo(kind)
    if (!tipo) continue
    const d = docs.docs.find((x) => x.tipo === tipo && x.refId === kind && x.clave === yo.id)
    if (!d || d.subidoPor === yo.id) continue // lo mío ya está en mi billete
    const local = useBilleteStore.getState().datos[kind] ?? null
    const hayAlgo = Boolean(d.localizador || d.codigo || d.datos?.asiento || d.datos?.terminal || d.datos?.coche || d.datos?.embarque || d.datos?.puerta || d.datos?.equipaje)
    if (!hayAlgo) continue
    if (local && Date.parse(local.actualizado) >= Date.parse(d.actualizado)) continue
    const x = d.datos ?? {}
    useBilleteStore.getState().poner(
      tripId,
      kind,
      {
        horaRoma: local?.horaRoma ?? x.horaRoma ?? null,
        localizador: d.localizador ?? local?.localizador ?? null,
        terminal: x.terminal ?? local?.terminal ?? null,
        asiento: x.asiento ?? local?.asiento ?? null,
        coche: x.coche ?? local?.coche ?? null,
        embarque: x.embarque ?? local?.embarque ?? null,
        puerta: x.puerta ?? local?.puerta ?? null,
        equipaje: x.equipaje ?? local?.equipaje ?? null,
        codigo: d.codigo ?? local?.codigo ?? null,
        codigoFuera: local?.codigoFuera ?? null,
        dueno: yo.id,
      },
      { sinEspejo: true },
    )
  }
}

/** Primera vez con la función: lo que ya hay en MI billete (de antes de la V113t) se copia a la fila compartida. */
export function copiarLoQueYaTenia(tripId: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const docs = useDocumentosDeEntrada.getState()
  if (!yo || !tripId || docs.tripId !== tripId) return
  useBilleteStore.getState().cargar(tripId)
  for (const kind of ['arrival', 'departure'] as const) {
    const tipo = tipoDelTramo(kind)
    const local = useBilleteStore.getState().datos[kind] ?? null
    if (!tipo || !local || (local.dueno && local.dueno !== yo.id)) continue
    if (docs.docs.some((d) => d.tipo === tipo && d.refId === kind && d.clave === yo.id)) continue
    copiarMiBillete(tripId, kind, local)
  }
}

/** (Z) Si mi documento es de OTRO vuelo que el del grupo, lo digo (la pregunta sale en la tarjeta). */
export const documentoEsDeOtroVuelo = esOtroVuelo

espejoDelBillete.alCambiar = (tripId, kind, b) => copiarMiBillete(tripId, kind, b)
