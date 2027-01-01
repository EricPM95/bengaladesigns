/**
 * (V113t) EL ESPEJO DEL BILLETE: lo que esta persona guarda en SU billete (asiento, localizador, QR…) se copia a su fila compartida del viaje (`documentos_de_entrada`, tipo vuelo | tren | bus | ferry),
 * y lo que otra persona sube a MI nombre llega a mi billete de siempre (el que leen HOY, la ficha y el modo sin internet). Sin internet todo sigue en el móvil.
 * CONSULTAS A SUPABASE: ninguna propia; solo el `upsert` de la fila de `subirUno` (1 fila, ≈ 5 KB, al guardar) y el borrado al quitar.
 */
import { esDelVuelo } from './vuelosDelGrupo'
import { tripModes } from './arrivalReturn'
import { esOtroVuelo, tipoDeTransporte, loDelVueloEnLasFilas } from './billetesDelGrupo'
import type { DatosDeUnBillete, DocumentoGuardado, TipoDeTransporteCompartido } from './entradasPorPersona'
import { espejoDelBillete, useBilleteStore, type BilleteGuardado, type LegDelBillete } from '../store/useBilleteStore'
import { sincronizarDocumentosDeEntrada, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { anteriorAlBorrado } from './borrarTramo'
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
    altura: limpio(b.altura),
    codigoFuera: b.codigoFuera ?? previo?.codigoFuera ?? null,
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

/**
 * (V113t; V127d) MI FILA COMPARTIDA LLEGA A MI BILLETE de siempre (el que leen la hoja, RESERVAS, DÍAS, HOY y el modo sin internet), la haya subido quien la haya subido.
 * Campo a campo: lo que me falta se rellena; si las dos cosas tienen algo, manda la más reciente. CONSULTAS A SUPABASE: ninguna (trabaja con lo ya bajado).
 */
export function traerLoQueSubieronPorMi(tripId: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const docs = useDocumentosDeEntrada.getState()
  if (!yo || !tripId || docs.tripId !== tripId) return
  const route = useRouteStore.getState().route
  useBilleteStore.getState().cargar(tripId)
  for (const kind of ['arrival', 'departure'] as const) {
    const tipo = tipoDelTramo(kind)
    if (!tipo || !route) continue
    const d = docs.docs.find((x) => x.tipo === tipo && x.refId === kind && x.clave === yo.id)
    if (!d || anteriorAlBorrado(route, kind, d.actualizado)) continue
    const local = useBilleteStore.getState().datos[kind] ?? null
    const filaManda = !local || Date.parse(d.actualizado) > Date.parse(local.actualizado)
    const x = d.datos ?? {}
    const elegir = <T,>(deFila: T | null | undefined, mio: T | null | undefined): T | null => (filaManda ? (deFila ?? mio) : (mio ?? deFila)) ?? null
    const nuevo = {
      horaRoma: local?.horaRoma ?? x.horaRoma ?? null,
      localizador: elegir(d.localizador, local?.localizador),
      terminal: elegir(x.terminal, local?.terminal),
      asiento: elegir(x.asiento, local?.asiento),
      coche: elegir(x.coche, local?.coche),
      embarque: elegir(x.embarque, local?.embarque),
      puerta: elegir(x.puerta, local?.puerta),
      equipaje: elegir(x.equipaje, local?.equipaje),
      altura: elegir(x.altura, local?.altura),
      // La copia compartida no lleva imágenes grandes: si es el mismo código, se queda el del móvil, entero.
      codigo: local?.codigo && d.codigo && local.codigo.texto === d.codigo.texto ? local.codigo : elegir(d.codigo, local?.codigo),
      codigoFuera: local?.codigoFuera ?? x.codigoFuera ?? null,
      dueno: yo.id,
    }
    const campos = ['localizador', 'terminal', 'asiento', 'coche', 'embarque', 'puerta', 'equipaje', 'altura'] as const
    const algo = Boolean(nuevo.codigo) || campos.some((c) => Boolean(nuevo[c]))
    const cambia = !local || (nuevo.codigo?.texto ?? null) !== (local.codigo?.texto ?? null) || Boolean(nuevo.codigo) !== Boolean(local.codigo) || campos.some((c) => (nuevo[c] ?? null) !== (local[c] ?? null))
    if (algo && cambia) useBilleteStore.getState().poner(tripId, kind, nuevo, { sinEspejo: true })
  }
}

/**
 * (V129u §2) La terminal, la hora de embarque y la puerta que haya puesto CUALQUIERA de mi vuelo llegan a mi billete (RESERVAS, DÍAS, HOY y la hoja los leen de ahí). Manda lo más reciente.
 * CONSULTAS A SUPABASE: ninguna (las filas ya están bajadas).
 */
export function traerLoDelVuelo(tripId: string | null): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  const docs = useDocumentosDeEntrada.getState()
  const route = useRouteStore.getState().route
  if (!yo || !tripId || !route || docs.tripId !== tripId) return
  useBilleteStore.getState().cargar(tripId)
  for (const kind of ['arrival', 'departure'] as const) {
    const tipo = tipoDelTramo(kind)
    if (!tipo) continue
    const mia = docs.docs.find((d) => d.tipo === tipo && d.refId === kind && d.clave === yo.id)?.datos
    // Con lo que yo haya contestado: quien ha dicho «no voy» no recibe nada de ese vuelo, y lo común que le hubiera llegado se quita (si no tiene nada suyo).
    if (!esDelVuelo(route, kind, yo.id, mia)) {
      const local = useBilleteStore.getState().datos[kind]
      if (mia?.respuesta?.va === false && local && !local.codigo && !local.asiento && !local.coche && !local.equipaje) useBilleteStore.getState().quitar(tripId, kind)
      continue
    }
    const filas = docs.docs.filter((d) => d.tipo === tipo && d.refId === kind && !anteriorAlBorrado(route, kind, d.actualizado))
    if (filas.some((d) => d.clave === yo.id && (d.datos?.otroVuelo || d.datos?.vuelo))) continue
    const comun = loDelVueloEnLasFilas(filas)
    if (!comun.actualizado) continue
    const local = useBilleteStore.getState().datos[kind] ?? null
    const manda = !local || Date.parse(comun.actualizado) > Date.parse(local.actualizado)
    const elegir = (deTodos: string | null, mio: string | null | undefined) => (manda ? (deTodos ?? mio) : (mio ?? deTodos)) ?? null
    const terminal = elegir(comun.terminal, local?.terminal)
    const embarque = elegir(comun.embarque, local?.embarque)
    const puerta = elegir(comun.puerta, local?.puerta)
    const altura = elegir(comun.altura, local?.altura)
    // (V129w §3) El localizador y el código de fuera también son de la reserva común: solo rellenan lo que a mí me falta (quien compró aparte conserva el suyo).
    const localizador = local?.localizador ?? comun.localizador
    const codigoFuera = local?.codigoFuera ?? comun.codigoFuera
    if (terminal === (local?.terminal ?? null) && embarque === (local?.embarque ?? null) && puerta === (local?.puerta ?? null) && altura === (local?.altura ?? null) && localizador === (local?.localizador ?? null) && codigoFuera === (local?.codigoFuera ?? null)) continue
    useBilleteStore.getState().poner(tripId, kind, { horaRoma: null, asiento: null, coche: null, equipaje: null, codigo: null, dueno: yo.id, ...(local ?? {}), terminal, embarque, puerta, altura, localizador, codigoFuera }, { sinEspejo: true })
  }
}

/** (V127d) Si la tarjeta que había en mi fila deja de estar (la ha quitado otra persona con permiso), también sale de mi móvil. */
function quitarLoQueMeQuitaron(tripId: string, antes: readonly DocumentoGuardado[], ahora: readonly DocumentoGuardado[]): void {
  const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
  if (!yo) return
  for (const kind of ['arrival', 'departure'] as const) {
    const tipo = tipoDelTramo(kind)
    if (!tipo) continue
    const mia = (lista: readonly DocumentoGuardado[]) => lista.find((x) => x.tipo === tipo && x.refId === kind && x.clave === yo.id)
    const texto = mia(antes)?.codigo?.texto
    if (!texto || mia(ahora)?.codigo) continue
    const local = useBilleteStore.getState().datos[kind] ?? null
    if (local?.codigo?.texto === texto) useBilleteStore.getState().poner(tripId, kind, { ...local, codigo: null, asiento: mia(ahora)?.datos?.asiento ?? null }, { sinEspejo: true })
  }
}

/** (V127d) Desde que se abre la app, con cualquier pantalla: cada vez que llegan las filas (o la gente) del viaje, lo mío va a mi billete. */
export function iniciarEspejoDeBilletes(): void {
  useDocumentosDeEntrada.subscribe((s, prev) => {
    if (!s.tripId || s.docs === prev.docs) return
    if (prev.tripId === s.tripId) quitarLoQueMeQuitaron(s.tripId, prev.docs, s.docs)
    traerLoQueSubieronPorMi(s.tripId)
    traerLoDelVuelo(s.tripId)
  })
  useViajeCompartido.subscribe((s, prev) => {
    const yo = s.gente.find((p) => p.esYo)?.id
    if (!yo || !s.tripId || (yo === prev.gente.find((p) => p.esYo)?.id && s.tripId === prev.tripId)) return
    // Una vez al abrir el viaje: 1 petición de sellos (≈ 3 KB) y solo los cuerpos que hayan cambiado; si ya la pidió otra pieza, no se repite.
    sincronizarDocumentosDeEntrada(s.tripId)
    traerLoQueSubieronPorMi(s.tripId)
    traerLoDelVuelo(s.tripId)
  })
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
