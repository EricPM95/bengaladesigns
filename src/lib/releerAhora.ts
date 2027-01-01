/**
 * (V133f §1) LA RELECTURA: cuando alguien consigue el pase (o su día de prueba), lo ya subido se lee solo, por detrás, UNA vez por archivo. Lo claro se coloca en silencio (solo en lo vacío); lo que necesita respuesta se apunta para la campana.
 * CONSULTAS: ninguna propia a Supabase salvo guardar lo que se rellena (las mismas escrituras de siempre). Cada archivo es UNA llamada a /api/read-ticket (cuenta para el tope invisible), una sola vez; si el servidor no contesta, se intenta otro día.
 */
import { archivosPorLeer, colocarSueltos, huellaDeArchivo, refBase, soloLoVacio, type ArchivoPorLeer, type CosaPorRevisar } from './releerConElPase'
import { diaEnPalabras } from './papelDiceOtra'
import { usePorRevisar } from '../store/usePorRevisar'
import { sincronizarDocumentosDeEntrada, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useBilleteStore } from '../store/useBilleteStore'
import { useRouteStore } from '../store/useRouteStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import type { DocumentoGuardado } from './entradasPorPersona'

const claveLeidos = (trip: string) => `trazo:releidos:v1:${trip}`
function leidos(trip: string): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(claveLeidos(trip)) ?? '[]'))
  } catch {
    return new Set()
  }
}
function apuntarLeido(trip: string, huella: string) {
  try {
    window.localStorage.setItem(claveLeidos(trip), JSON.stringify([...leidos(trip), huella].slice(-80)))
  } catch {
    // sin almacenamiento
  }
}

const comoArchivo = async (url: string, nombre: string) => {
  const blob = await (await fetch(url)).blob()
  return new File([blob], nombre, { type: blob.type })
}

const docsDe = (trip: string): DocumentoGuardado[] => {
  const s = useDocumentosDeEntrada.getState()
  return s.tripId === trip ? s.docs : []
}

let enMarcha = false

export async function releerConElPase(trip: string): Promise<void> {
  if (enMarcha) return
  enMarcha = true
  try {
    sincronizarDocumentosDeEntrada(trip)
    useBilleteStore.getState().cargar(trip)
    usePorRevisar.getState().cargar(trip)
    colocarLosSinDueno(trip)
    const porFila = new Map(docsDe(trip).flatMap((d) => (d.datos?.archivo?.url ? [[d.datos.archivo.url, d.datos.archivo.nombre] as const] : [])))
    for (const a of archivosPorLeer(docsDe(trip))) {
      const huella = huellaDeArchivo(a.url)
      if (leidos(trip).has(huella)) continue
      let contestado = false
      try {
        await leerYColocar(trip, a, await comoArchivo(a.url, porFila.get(a.url) ?? 'papel'), () => (contestado = true))
      } catch {
        // Un archivo que no se puede abrir no para los demás.
      }
      // Sin respuesta (sin red, sin lecturas hoy): no se marca y se para aquí.
      if (!contestado) break
      apuntarLeido(trip, huella)
    }
    colocarLosSinDueno(trip)
  } finally {
    enMarcha = false
  }
}

/** Los billetes y entradas sin dueño con nombre: a su persona, o a la campana. */
function colocarLosSinDueno(trip: string) {
  const gente = useViajeCompartido.getState().gente
  const sueltos = docsDe(trip).filter((d) => d.refId.startsWith('suelto:'))
  const porReserva = new Map<string, DocumentoGuardado[]>()
  for (const d of sueltos) porReserva.set(`${d.tipo}|${d.refId}`, [...(porReserva.get(`${d.tipo}|${d.refId}`) ?? []), d])
  const porRevisar: CosaPorRevisar[] = []
  for (const filas of porReserva.values()) {
    const { tipo } = filas[0]!
    const refId = refBase(filas[0]!.refId)
    const suya = (id: string) => docsDe(trip).find((d) => d.tipo === tipo && d.refId === refId && d.clave === id)
    const r = colocarSueltos(filas, gente, (id) => Boolean(suya(id)?.codigo))
    for (const c of r.colocar) {
      const s = filas.find((d) => d.clave === c.clave)!
      const previo = suya(c.personaId)
      useDocumentosDeEntrada.getState().poner(trip, { tipo: s.tipo, refId, clave: c.personaId, subidoPor: previo?.subidoPor ?? s.subidoPor, para: previo?.para ?? [], nombre: previo?.nombre ?? null, localizador: previo?.localizador ?? s.localizador, personas: previo?.personas ?? null, codigo: s.codigo, datos: previo?.datos })
      useDocumentosDeEntrada.getState().quitar(trip, s)
    }
    for (const clave of r.preguntar) porRevisar.push({ id: `nombre|${tipo}|${refId}|${clave}`, clase: 'nombre', tipo, refId, clave })
  }
  if (porRevisar.length > 0) usePorRevisar.getState().apuntar(trip, porRevisar)
}

const noCuadra = (trip: string, a: ArchivoPorLeer, texto: string) =>
  usePorRevisar.getState().apuntar(trip, [{ id: `no_cuadra|${a.tipo}|${a.refId}`, clase: 'no_cuadra', tipo: a.tipo, refId: a.refId, titulo: 'Este papel no cuadra', texto }])

async function leerYColocar(trip: string, a: ArchivoPorLeer, archivo: File, alResponder: () => void): Promise<void> {
  const lector = await import('./billeteLeer')
  const o = { relectura: true, alResponder }
  const ruta = useRouteStore.getState()
  if (['vuelo', 'tren', 'bus', 'ferry'].includes(a.tipo)) {
    const modo = a.tipo === 'vuelo' ? 'avion' : a.tipo === 'bus' ? 'bus' : a.tipo === 'ferry' ? 'ferry' : 'tren'
    const d = await lector.leerBillete(archivo, { ...o, modo: modo as never, todo: true })
    // La imagen de un billete sin dueño: su nombre, para colocarlo o preguntar por él.
    if (a.suelto) {
      const fila = docsDe(trip).find((x) => x.tipo === a.tipo && x.refId === `suelto:${a.refId}` && x.clave === a.suelto)
      const nombre = d.pasajeros?.length === 1 ? d.pasajeros[0] : null
      if (fila && !fila.nombre && nombre) useDocumentosDeEntrada.getState().poner(trip, { ...fila, nombre: String(nombre) })
      return
    }
    const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)?.id
    const tramo = a.refId === 'arrival' || a.refId === 'departure' ? a.refId : null
    if (!tramo) {
      const r = ruta.reservations.find((x) => x.id === a.refId || x.refId === a.refId)
      if (!r) return
      if (r.dateIso && d.fecha && d.fecha !== r.dateIso) return void noCuadra(trip, a, `En el papel pone ${diaEnPalabras(d.fecha)} y lo tienes el ${diaEnPalabras(r.dateIso)}.`)
      const cambios = soloLoVacio(r, { locator: d.localizador, compania: d.compania, numero: d.numero, asiento: d.asiento, coche: d.coche, returnTime: d.horaLlegada })
      if (cambios) useRouteStore.setState((s) => ({ reservations: s.reservations.map((x) => (x.id === r.id ? { ...x, ...cambios } : x)) }))
      return
    }
    // Mi billete: el mío o la imagen de mi tarjeta. El asiento solo si el papel es de una persona.
    if (a.clave && a.clave !== yo) return
    const mio = useBilleteStore.getState().datos[tramo]
    if (!mio) return
    const deUno = a.clave === yo || (d.pasajeros?.length ?? 0) <= 1
    const cambios = soloLoVacio(mio, { localizador: d.localizador, terminal: d.origen?.terminal, puerta: d.origen?.puerta, embarque: d.horaEmbarque, altura: d.altura, ...(deUno ? { asiento: d.asiento, coche: d.coche, equipaje: d.equipaje } : {}) })
    if (cambios) useBilleteStore.getState().poner(trip, tramo, { ...mio, ...cambios })
    return
  }
  if (a.tipo === 'alojamiento') {
    const d = await lector.leerReservaAlojamiento(archivo, o)
    const hotel = useRouteStore.getState().accommodationSelections[a.refId]
    if (!hotel || !d.leida) return
    const antes = hotel.reserva ?? null
    if (antes?.entrada && d.entrada && antes.entrada !== d.entrada) return void noCuadra(trip, a, `En el papel pone que entras el ${diaEnPalabras(d.entrada)} y lo tienes el ${diaEnPalabras(antes.entrada)}.`)
    const cambios = soloLoVacio(antes, { direccion: d.direccion, horaEntrada: d.horaEntrada, horaSalida: d.horaSalida, telefono: d.telefono, localizador: d.localizador })
    if (!cambios) return
    const { reservaVacia } = await import('./reservaAlojamiento')
    ruta.setAccommodationHotel(a.refId, { ...hotel, reserva: { ...reservaVacia(), ...antes, ...cambios } })
    return
  }
  if (a.tipo === 'coche') {
    const d = await lector.leerReservaCoche(archivo, o)
    const coches = [useRouteStore.getState().rentalVehicleBooking, ...useRouteStore.getState().otrosCoches]
    const i = coches.findIndex((c) => c && (c.id ?? 'coche') === a.refId)
    const coche = coches[i]
    if (!coche || !d.leida) return
    const cambios = soloLoVacio(coche, { coche: d.coche, codigo: d.codigo })
    if (cambios) ruta.cambiarCocheEn(i, { ...coche, ...cambios })
    return
  }
  // Entradas y excursiones: el nº de reserva que falte.
  const r = ruta.reservations.find((x) => x.refId === a.refId || x.id === a.refId)
  const d = a.tipo === 'excursion' && r?.kind === 'excursion' ? await lector.leerExcursion(archivo, o) : await lector.leerEntrada(archivo, o)
  if (!r) return
  if (r.dateIso && d.fecha && d.fecha !== r.dateIso) return void noCuadra(trip, a, `En el papel pone ${diaEnPalabras(d.fecha)} y lo tienes el ${diaEnPalabras(r.dateIso)}.`)
  const cambios = soloLoVacio(r, { locator: d.localizador })
  if (cambios) useRouteStore.setState((s) => ({ reservations: s.reservations.map((x) => (x.id === r.id ? { ...x, ...cambios } : x)) }))
}
