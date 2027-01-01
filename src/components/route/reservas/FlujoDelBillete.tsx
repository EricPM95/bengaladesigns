import { desviarSiNoEsDeAqui } from '../../../lib/queEsElPapel'
import { guardarReservaDelVuelo } from './EsLaReserva'
import { cosaDe, yaVasEn } from '../../../lib/yaVas'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { avisarFallo } from '../../../lib/avisoDeFallo'
import type { Route } from '../../../lib/types'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { puntoCorto, useArrivalInfo, type ArrivalInfo } from '../../../lib/arrivalReturn'
import { legOf, type LegKind } from '../../../lib/reservasLegs'
import { conCapturas, leerBillete, leerBCBP, leerCodigosEnElMovil, leerEntradasVarias, billeteVacio, type CodigoConNombre, type DatosBilleteLeido, type TramoLeido } from '../../../lib/billeteLeer'
import type { TramoDeEscala } from '../../../lib/escalasYUnion'
import { avisoDeBloqueEquivocado, buscarVueloIgual, repartirTramos, type BloqueDeSubida } from '../../../lib/subirReserva'
import { mandarAOtroBloque } from '../../../lib/mandarAOtroBloque'
import { PuertaSubirReserva, type LecturaDeLaPuerta } from './PuertaSubirReserva'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { HojaVueloConGuardado } from './LlegadaYVuelta'
import { HojaLosBilletes } from './HojaLosBilletes'
import { HojaVasEnOtroVuelo } from './BilletesEnGrupo'
import { esOtroVuelo, nombreDeBCBP } from '../../../lib/billetesDelGrupo'
import { normalizarNombre } from '../../../lib/entradasPorPersona'
import type { Importe } from '../../../lib/dinero'
import { precioDeLosQueVan, recordadosDelViaje, textoDelPrecioPartido, tramoDelCodigo } from '../../../lib/nombresDelBillete'
import { decisionesDeSalida, HojaNombresDelBillete, todosSeguros, type NombreDelBillete } from './HojaNombresDelBillete'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { claveDeLeg, esDelVuelo, listaDelVuelo, mismoVuelo, quienLoCompro } from '../../../lib/vuelosDelGrupo'
import { avisarDeOtro } from './VuelosDelGrupo'
import { PLURAL_DE_MEDIO } from '../../../lib/medioDelTramo'
import { useRouteStore } from '../../../store/useRouteStore'
import { legWord } from '../../../lib/reservasLegs'
import { tripModes } from '../../../lib/arrivalReturn'
import { nombreDe } from '../../../store/useViajeCompartido'
import { miPermisoAhora } from '../../../hooks/useModoInvitado'
import { marcarMiFila } from '../../../lib/espejoDeBilletes'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'
import { TITULO_NO_ES_DE_TU_VIAJE, type LineaDeNoCuadra } from '../../../lib/papelDelViaje'
import { GRIS_ES_UNA_TARJETA, TITULO_ES_UNA_TARJETA } from '../../../lib/reservaDelVuelo'
import { useSubirTarjetas } from './SubirTarjetas'
import { revisarBilleteDelViaje, revisarTarjetaDelVuelo } from '../../../lib/papelDelViaje'
import { ciudadDeSalida } from '../../../lib/billete'
import { escalasDe } from '../../../lib/escalasYUnion'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { nombreAjenoEnTarjeta } from '../../../lib/papelDelViaje'
import { HojaValeParaTodos } from './LasEntradas'
import { useBilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { repartirDesdeUna } from '../../../lib/entradasPorPersona'


/**
 * (V64 §1) EL FLUJO DE AÑADIR EL DOCUMENTO DE UN VUELO, TREN, BARCO O AUTOBÚS, una sola vez para RESERVAS (la tarjeta de la ida y de la vuelta) y HOY (el QR gris del billete):
 *   [+ Añade tu tarjeta de embarque] → la hoja pequeña (subir o escribir) → el selector de archivos → «Revisa los datos» (los campos ya rellenos; NADA se guarda hasta pulsar [Guardar]) o, con [Escribir los datos], «Datos del vuelo» vacía.
 * Si el documento no se puede leer (sin pase, límite del día, archivo grande, error), «Revisa los datos» sale con los campos vacíos y lo dice: no hay nada comprobado. La lectura (`leerBillete`) es la de siempre: el código primero y gratis; el servidor, con pase y con límite.
 * Devuelve `pedirArchivo(kind)` (abre el selector de archivos; sin pase, el aviso del pase), `abrirHoja(kind)` (la hoja pequeña, para quien no tiene su propio botón, como HOY), `escribir(kind)` y los `nodos` que hay que pintar una vez.
 */
/** (V121b §3 y §4) Los nombres del documento, por confirmar. */
interface PorNombres {
  codigos: CodigoConNombre[]
  filas: NombreDelBillete[]
  revisiones: Revision[]
  recordados: Record<string, string>
  total: Importe | null
  archivo: string
}

/** (V107b) Una «Revisa los datos» por hacer: de qué mitad, lo leído y, si el documento trae escalas, las de esa mitad (se guardan al pulsar [Guardar]). */
interface Revision {
  kind: LegKind
  datos: DatosBilleteLeido
  escalas: TramoDeEscala[] | null
  /** «Ida · 1 de 2»: cuando el documento trae la ida y la vuelta, se revisan una tras otra. */
  paso: { n: number; de: number } | null
  /** (V121b §5) La otra mitad del mismo documento (se revisan y se guardan a la vez). */
  otra?: { kind: LegKind; datos: DatosBilleteLeido; escalas: TramoDeEscala[] | null }
  /** (V121b §3) Quién sale en el documento. */
  quienes?: string[]
  propuesta?: { importe: Importe; nota: string } | null
}

const nombreDelPunto = (p: { ciudad: string | null; nombre: string | null; codigo: string | null }): string => {
  const base = (p.ciudad ?? p.nombre ?? '').trim()
  return p.codigo ? `${base || p.codigo} (${p.codigo})` : base
}
export const escalaDe = (t: TramoLeido): TramoDeEscala => ({ compania: t.compania ?? '', codigo: t.numero ?? '', salida: t.horaSalida, llegada: t.horaLlegada, de: nombreDelPunto(t.origen), a: nombreDelPunto(t.destino) })
const datosDeUnTramo = (t: TramoLeido, base: DatosBilleteLeido): DatosBilleteLeido => ({
  ...billeteVacio(), modo: base.modo, numero: t.numero, compania: t.compania, localizador: base.localizador, fecha: t.fecha, fechaLlegada: t.fechaLlegada, horaSalida: t.horaSalida, horaLlegada: t.horaLlegada,
  origen: t.origen, destino: t.destino, asiento: t.asiento, fuentes: ['servidor'],
  // (V129y §2) Lo que es de TODA la reserva no se pierde al separar la ida y la vuelta: precio, equipaje y quién va.
  total: base.total ?? null, equipaje: base.equipaje ?? null, pasajeros: base.pasajeros ?? null,
})
const diasEntre = (a: string, b: string) => Math.abs(Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86_400_000

export function useFlujoDelBillete({ route, info, onCambioDeVuelo, onMano, onRevisarAparte }: { route: Route; info: ArrivalInfo; onCambioDeVuelo?: EnCambioDeVuelo; /** (V120c) Quien no va en el vuelo del grupo revisa lo leído en SU hoja. */ onRevisarAparte?: (kind: LegKind, datos: DatosBilleteLeido) => boolean; /** (V107b) [Añadir a mano] de la puerta «Subir reserva»: la hoja del vuelo de siempre. */ onMano?: (kind: LegKind) => void }): { pedirArchivo: (kind: LegKind) => void; abrirHoja: (kind: LegKind) => void; conArchivo: (kind: LegKind, archivo: File) => void; abrirPuerta: (kind: LegKind) => void; escribir: (kind: LegKind) => void; nodos: ReactNode } {
  const archivoRef = useRef<HTMLInputElement>(null)
  const archivoDe = useRef<LegKind>('arrival')
  const [leyendo, setLeyendo] = useState<LegKind | null>(null)
  const [cola, setCola] = useState<Revision[]>([])
  const revisando = cola[0] ?? null
  const [puerta, setPuerta] = useState<LegKind | null>(null)
  const [escribiendo, setEscribiendo] = useState<LegKind | null>(null)
  const [hoja, setHoja] = useState<LegKind | null>(null)
  // (V113t, Z) Mi billete es de OTRO vuelo que el del grupo: «¿Vas en otro vuelo?».
  const [otroVuelo, setOtroVuelo] = useState<{ kind: LegKind; datos: DatosBilleteLeido } | null>(null)
  const [porNombres, setPorNombres] = useState<PorNombres | null>(null)
  // (V124b §1) Un solo código de tren, autobús o ferry y varias personas: «¿Es la misma para todos?».
  const [unQr, setUnQr] = useState<{ p: PorNombres; personas: string[] } | null>(null)
  const usoIda = useBilletesDelTramo(route, 'arrival')
  const usoVuelta = useBilletesDelTramo(route, 'departure')
  // (V123e §3 y §4) El papel no es del viaje (o de este vuelo): no se rellena nada.
  const [noCuadra, setNoCuadra] = useState<{ que: 'viaje' | 'vuelo' | 'persona' | 'tarjeta'; kind: LegKind; gris?: string; lineas?: LineaDeNoCuadra[]; titulo: string } | null>(null)
  const hayGrupo = useViajeCompartido((s) => s.gente.length) > 1
  const tripId = useSyncStore((s) => s.activeTripId)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const ida = legOf(route, info, 'arrival')
  const vuelta = legOf(route, info, 'departure')
  const legDe = (kind: LegKind) => (kind === 'arrival' ? ida : vuelta)

  /** (V123e §3) Se compara con el tramo donde se sube (y, si la app lo iba a llevar al otro, con ese); (§4) viajando solo, una tarjeta de embarque sobre un vuelo ya puesto, con ese vuelo. `true`: no se sigue. */
  const noCuadraElPapel = async (kindPedido: LegKind, revisiones: Revision[], datos: DatosBilleteLeido, archivo?: File): Promise<boolean> => {
    const destino = (kind: LegKind) => ({ ciudad: route.destination, puntos: legDe(kind).points.map((x) => ({ nombre: puntoCorto(x), codigo: x.codigo ?? null })) })
    const rango = route.answers.dateRange
    const delViaje = (kind: LegKind) => revisarBilleteDelViaje(datos, { kind, destino: destino(kind), ciudadFuera: ciudadDeSalida(route) || null, inicio: rango?.start ?? null, fin: rango?.end ?? null })
    const destinoDelPapel = revisiones[0]?.kind ?? kindPedido
    const fallo = delViaje(kindPedido)
    if (fallo && (destinoDelPapel === kindPedido || delViaje(destinoDelPapel))) {
      setNoCuadra({ que: 'viaje', kind: kindPedido, lineas: fallo.lineas, titulo: TITULO_NO_ES_DE_TU_VIAJE })
      return true
    }
    const leg = legDe(destinoDelPapel)
    if (!hayGrupo && leg.done && leg.codigo) {
      const escalas = escalasDe(route, destinoDelPapel)
      const vuelo = await revisarTarjetaDelVuelo(datos.codigo?.texto, { kind: destinoDelPapel, fecha: leg.dateIso ?? null, numeros: [leg.codigo, ...escalas.map((e) => e.codigo)], destino: destino(destinoDelPapel), ciudadFuera: leg.otroPunto ?? (ciudadDeSalida(route) || null), conEscalas: escalas.length > 0 })
      if (vuelo) {
        setNoCuadra({ que: 'vuelo', kind: kindPedido, lineas: vuelo.lineas, titulo: TITULO_NO_ES_DE_TU_VIAJE })
        return true
      }
    }
    // (V124b §2) Viajando solo, también desde «Subir reserva» se comprueba el nombre: si TODAS las tarjetas de embarque del archivo llevan el de otra persona, no se guarda. (En el móvil, sin consultas.)
    if (!hayGrupo && archivo && leg.mode === 'avion' && leerBCBP(datos.codigo?.texto)) {
      const yo = useViajeCompartido.getState().gente.find((p) => p.esYo)
      const codigos = (await leerCodigosEnElMovil(archivo))?.codigos ?? []
      const textos = (codigos.length > 0 ? codigos : [datos.codigo!]).map((c) => c.texto).filter((t) => leerBCBP(t))
      const ajenos = textos.map((t) => nombreAjenoEnTarjeta(t, yo, useSyncStore.getState().activeTripId))
      if (yo && textos.length > 0 && ajenos.every(Boolean)) {
        setNoCuadra({ que: 'persona', kind: kindPedido, gris: '', titulo: `Esta tarjeta es de ${ajenos[0]}, no de ${(yo.nombre ?? '').trim().toLocaleUpperCase('es-ES') || 'ti'}` })
        return true
      }
    }
    return false
  }
  // (V127a §2) Con el vuelo ya puesto, lo que se sube aquí es una tarjeta de embarque: la misma regla que en todas partes (gratis).
  const tarjetasIda = useSubirTarjetas('arrival')
  const tarjetasVuelta = useSubirTarjetas('departure')
  const pedirArchivo = (kind: LegKind) => {
    // (V129f) Guardar es gratis: con el vuelo (o tren…) puesto, o sin pase, se guarda con su QR leído en el móvil.
    if (legDe(kind).done || estadoDelPaseParaDocumentos() === 'sin') return (kind === 'arrival' ? tarjetasIda : tarjetasVuelta).pedir(null)
    archivoDe.current = kind
    if (archivoRef.current) {
      archivoRef.current.value = ''
      archivoRef.current.click()
    }
  }
  const alElegirArchivo = async (archivo: File | undefined) => {
    if (!archivo) return
    const kind = archivoDe.current
    setLeyendo(kind)
    try {
      const medio = legDe(kind).mode
      // (V132a §3) Unas entradas o un hotel subidos aquí van a su sitio, no al vuelo.
      if (medio !== 'coche' && (await desviarSiNoEsDeAqui(archivo, medio === 'avion' ? 'vuelo' : (medio as 'tren' | 'bus' | 'ferry')))) return
      const datos = await leerBillete(archivo, { modo: medio === 'coche' ? undefined : medio, todo: medio === 'avion' && estadoDelPaseParaDocumentos() === 'con' })
      if (await noCuadraElPapel(kind, revisionesDe(kind, datos), datos, archivo)) return
      // (V120c) No voy en el vuelo del grupo: es el mío aparte.
      if (onRevisarAparte?.(kind, datos)) return
      // (V113t, Z) En grupo: un billete de OTRO vuelo no cambia el vuelo de todos; se pregunta antes.
      const numeroDelGrupo = legDe(kind).codigo
      if (hayGrupo && datos.numero && numeroDelGrupo && esOtroVuelo({ numero: datos.numero }, { numero: numeroDelGrupo })) {
        setOtroVuelo({ kind, datos })
        return
      }
      const revisiones = datos.tramos.length >= 2 ? revisionesDe(kind, datos) : [{ kind, datos, escalas: null, paso: null }]
      await conNombres(archivo, revisiones)
    } catch {
      setCola([{ kind, escalas: null, paso: null, datos: { ...billeteVacio(), aviso: `No hemos podido leer tu ${legDe(kind).mode === 'avion' ? 'tarjeta de embarque' : 'billete'}. Ponlo a mano o prueba con una captura.` } }])
    } finally {
      setLeyendo(null)
    }
  }
  const revisionesDe = (kindPedido: LegKind, datos: DatosBilleteLeido): Revision[] => {
    const rango = route.answers.dateRange
    const revisiones: Revision[] = []
    if (datos.tramos.length >= 2) {
      const { ida: idas, vuelta: vueltas } = repartirTramos(datos.tramos, { inicio: rango?.start ?? null, fin: rango?.end ?? null, destino: route.destination })
      const de = (idas.length ? 1 : 0) + (vueltas.length ? 1 : 0)
      if (idas.length) revisiones.push({ kind: 'arrival', datos: datosDeUnTramo(idas[idas.length - 1], datos), escalas: idas.slice(0, -1).map(escalaDe), paso: de > 1 ? { n: 1, de } : null })
      if (vueltas.length) revisiones.push({ kind: 'departure', datos: datosDeUnTramo(vueltas[0], datos), escalas: vueltas.slice(1).map(escalaDe), paso: de > 1 ? { n: revisiones.length + 1, de } : null })
      // (V121b §5) Ida y vuelta en el mismo documento: las dos pestañas a la vez, con la misma gente y un solo gasto.
      if (revisiones.length === 2) return [{ ...revisiones[0], paso: null, otra: { kind: revisiones[1].kind, datos: revisiones[1].datos, escalas: revisiones[1].escalas } }]
    } else {
      // Un solo viaje: si ya está (mismo número y día), completa ese; si no, la mitad cuya fecha cae más cerca (o la que se pidió).
      const igual = buscarVueloIgual({ numero: datos.numero, fecha: datos.fecha }, { arrival: { codigo: ida.codigo ?? null, fecha: ida.dateIso ?? null }, departure: { codigo: vuelta.codigo ?? null, fecha: vuelta.dateIso ?? null } })
      let kind: LegKind = igual ?? kindPedido
      if (!igual && datos.fecha && rango?.start && rango.end && !(legDe(kindPedido).done && !legDe(kindPedido === 'arrival' ? 'departure' : 'arrival').done)) kind = diasEntre(datos.fecha, rango.end) < diasEntre(datos.fecha, rango.start) ? 'departure' : 'arrival'
      revisiones.push({ kind, datos, escalas: null, paso: null })
    }
    return revisiones
  }
  /** (V121b §3, §4) Lo que dicen los nombres: el código de cada uno, a su fila; el mío, a la hoja; los que no vienen, fuera. */
  const ponerNombres = (p: PorNombres, ids: (string | null)[], cuenta: { delDocumento: number; van: number }, /** (V124b §1) Sin nombres: no cambia «¿Quién va?» (quien no tiene sigue marcado). */ sinQuienes = false) => {
    const rev = p.revisiones[0]
    const kinds: LegKind[] = rev.otra ? [rev.kind, rev.otra.kind] : [rev.kind]
    const mios: Partial<Record<LegKind, CodigoConNombre>> = {}
    p.codigos.forEach((c, i) => {
      const id = ids[i]
      if (!id) return
      const kind = kinds.length > 1 ? tramoDelCodigo(c.codigo.texto, ida.dateIso, vuelta.dateIso, rev.kind) : rev.kind
      if (id === yoId || !yoId) {
        mios[kind] = c
        return
      }
      const tipo = tipoDelTramo(kind)
      if (!tipo || !tripId) return
      const b = leerBCBP(c.codigo.texto)
      // (V123d §2) Quien ya tiene su propio vuelo de ese tramo no recibe otro billete.
      const suyo = useDocumentosDeEntrada.getState().docs.find((d) => d.refId === kind && d.clave === id)?.datos?.vuelo
      if (suyo && !(b && mismoVuelo(suyo, { codigo: `${b.companiaCodigo}${b.vuelo}` }))) return
      useDocumentosDeEntrada.getState().poner(tripId, { tipo, refId: kind, clave: id, subidoPor: yoId, para: [], nombre: p.filas[i].nombre || null, localizador: c.localizador ?? b?.localizador ?? null, personas: null, codigo: c.codigo, datos: { asiento: b?.asiento ?? null, numero: b ? `${b.companiaCodigo}${b.vuelo}`.toUpperCase() : null } })
    })
    // Si mi nombre no está en el documento, no me quedo con el código de otra persona.
    const soloMio = (kind: LegKind, d: DatosBilleteLeido): DatosBilleteLeido => {
      const c = mios[kind]
      return { ...d, codigo: c?.codigo ?? null, asiento: c ? (leerBCBP(c.codigo.texto)?.asiento ?? d.asiento) : null }
    }
    const faltan = cuenta.van < cuenta.delDocumento
    const propuesta = p.total && faltan && cuenta.van > 0 ? { importe: { ...p.total, amount: precioDeLosQueVan(p.total.amount, cuenta.van, cuenta.delDocumento) } as Importe, nota: textoDelPrecioPartido(cuenta.van, cuenta.delDocumento) } : null
    setCola([{ ...rev, datos: soloMio(rev.kind, rev.datos), ...(rev.otra ? { otra: { ...rev.otra, datos: soloMio(rev.otra.kind, rev.otra.datos) } } : {}), quienes: sinQuienes ? undefined : [...new Set(ids.filter((x): x is string => Boolean(x)))], propuesta }])
  }
  /** Los nombres del documento (un PDF: una lectura más en el servidor, solo al subirlo, con pase y con su límite; una foto: el nombre que lleva su propio código, gratis). */
  const conNombres = async (archivo: File, revisiones: Revision[]) => {
    const primera = revisiones[0]
    let codigos: CodigoConNombre[] = []
    let total: Importe | null = null
    if (archivo.type === 'application/pdf') {
      const varios = await leerEntradasVarias(archivo, {}).catch(() => null)
      codigos = varios?.codigos ?? []
      total = (varios?.total as Importe | null | undefined) ?? null
    }
    if (codigos.length === 0) codigos = [primera, primera.otra].flatMap((r) => (r?.datos.codigo ? [{ nombre: null, localizador: null, codigo: r.datos.codigo, origen: archivo.name }] : []))
    // (V124b §1) Con varias personas el archivo se lee entero, también una foto (en el móvil, gratis).
    const hayVarias = useViajeCompartido.getState().gente.length > 1
    const medio = legDe(primera.kind).mode
    if (hayVarias && !primera.otra && medio !== 'avion') {
      const entero = await leerCodigosEnElMovil(archivo)
      if (entero?.conCodigo && entero.codigos.length > codigos.length) codigos = entero.codigos.map((codigo) => ({ nombre: null, localizador: null, codigo, origen: archivo.name }))
      // Sin ningún nombre: en orden, sin preguntar (yo primero, después quien no tiene).
      const g = (primera.kind === 'arrival' ? usoIda : usoVuelta).grupo
      const personas = [g.yo, ...g.losDemas].flatMap((x) => (x ? [x] : []))
      if (personas.length > 1 && codigos.length > 0 && codigos.length <= personas.length && codigos.every((c) => !c.nombre && !nombreDeBCBP(c.codigo.texto))) {
        const filasSin = (cs: CodigoConNombre[]) => cs.map(() => ({ nombre: '', asiento: null, trayecto: null }))
        if (codigos.length === 1 && codigos[0].codigo.texto && personas.every((x) => !x.doc?.codigo)) {
          return setUnQr({ p: { codigos, filas: filasSin(codigos), revisiones, recordados: {}, total, archivo: archivo.name }, personas: personas.map((x) => x.persona.id) })
        }
        if (codigos.length > 1) {
          const tiene = new Set(personas.filter((x) => x.doc?.codigo).map((x) => x.persona.id))
          const reparto = repartirDesdeUna(codigos.map((c) => ({ nombre: null, c })), personas.map((x) => ({ id: x.persona.id, nombre: x.persona.nombre })), yoId ?? '', (id) => tiene.has(id))
          const ids = codigos.map((c) => Object.keys(reparto).find((id) => reparto[id].c === c) ?? null)
          return ponerNombres({ codigos, filas: filasSin(codigos), revisiones, recordados: {}, total, archivo: archivo.name }, ids, { delDocumento: codigos.length, van: codigos.length }, true)
        }
      }
    }
    const conNombre = codigos.map((c) => ({ c, nombre: c.nombre ?? nombreDeBCBP(c.codigo.texto) })).filter((x): x is { c: CodigoConNombre; nombre: string } => Boolean(x.nombre))
    if (conNombre.length === 0) return setCola(revisiones)
    const kinds: LegKind[] = primera.otra ? [primera.kind, primera.otra.kind] : [primera.kind]
    const filas: NombreDelBillete[] = conNombre.map(({ c, nombre }) => ({ nombre, asiento: leerBCBP(c.codigo.texto)?.asiento ?? null, trayecto: kinds.length > 1 ? (tramoDelCodigo(c.codigo.texto, ida.dateIso, vuelta.dateIso, primera.kind) === 'arrival' ? 'IDA' : 'VUELTA') : null }))
    const recordados = await recordadosDelViaje(tripId)
    const p: PorNombres = { codigos: conNombre.map((x) => x.c), filas, revisiones, recordados, total, archivo: archivo.name }
    const gente = useViajeCompartido.getState().gente
    const nombres = new Set(filas.map((f) => f.nombre.toLowerCase()))
    // Viajando solo y sin nombre puesto, un único billete es el mío.
    if (gente.length === 1 && !gente[0].nombre && nombres.size === 1) return ponerNombres(p, filas.map(() => gente[0].id), { delDocumento: 1, van: 1 })
    const d = decisionesDeSalida(filas, gente, recordados)
    if (gente.length > 0 && todosSeguros(d)) return ponerNombres(p, filas.map((f) => d[normalizarNombre(f.nombre)].personaId), { delDocumento: nombres.size, van: nombres.size })
    setPorNombres(p)
  }
  // (V107b) La lectura de la puerta «Subir reserva»: lo mismo que `alElegirArchivo`, pero devolviendo qué parece el documento y qué hacer con lo leído. Si trae la ida y la vuelta (a veces con escala), se revisan las DOS, una tras otra; si trae un vuelo que ya está, completa ese.
  const leerReserva = async (kindPedido: LegKind, archivo: File): Promise<LecturaDeLaPuerta> => {
    const medio = legDe(kindPedido).mode
    let datos: DatosBilleteLeido
    try {
      datos = await leerBillete(archivo, { modo: medio === 'coche' ? undefined : medio, todo: medio === 'avion' && estadoDelPaseParaDocumentos() === 'con' })
    } catch {
      datos = { ...billeteVacio(), aviso: `No hemos podido leer tu ${medio === 'avion' ? 'reserva' : 'billete'}. Ponlo a mano o prueba con una captura.` }
    }
    const revisiones = revisionesDe(kindPedido, datos)
    // (V107b) «¿La añadimos en Alojamiento?» › [No]: se sigue aquí con la hoja del vuelo al momento; de un papel que no es un billete no hay nombres que leer.
    const noEsBillete = Boolean(avisoDeBloqueEquivocado(bloqueDe(kindPedido), datos.parece))
    const seguir = async () => {
      if (leerBCBP(datos.codigo?.texto)) return setNoCuadra({ que: 'tarjeta', kind: kindPedido, titulo: TITULO_ES_UNA_TARJETA, gris: GRIS_ES_UNA_TARJETA })
      if (!noEsBillete && (await noCuadraElPapel(kindPedido, revisiones, datos, archivo))) return
      // (V128b §3) El mismo vuelo a la misma hora: se avisa (no se duplica: va al mismo hueco).
      const limpio = (t: string | null | undefined) => String(t ?? '').replace(/\s+/g, '').toUpperCase()
      // (V129v) ¿Es la misma reserva que ya está en el viaje (todos sus trayectos, mismo número y hora)? Si yo no iba, vuelvo a entrar en ella; si ya iba, se dice y no se toca nada.
      const leidos = revisiones.flatMap((r) => [r, ...(r.otra ? [r.otra] : [])])
      const yaEsta = leidos.length > 0 && leidos.every((r) => {
        const [numero, hora] = r.kind === 'arrival' ? [route.arrivalCodigo, route.arrivalFlightTime] : [route.departureCodigo, route.departureFlightTime]
        return Boolean(limpio(r.datos.numero)) && limpio(r.datos.numero) === limpio(numero) && hora === (r.kind === 'arrival' ? r.datos.horaLlegada : r.datos.horaSalida)
      })
      if (yaEsta && !noEsBillete) return void (await volverAEsaReserva(tripId, yoId, [...new Set(leidos.map((r) => r.kind))], archivo))
      // (V129o ampliación §2) La reserva, además, se guarda en su bloque.
      if (!noEsBillete) for (const k of new Set(revisiones.flatMap((r) => (r.otra ? [r.kind, r.otra.kind] : [r.kind])))) void guardarReservaDelVuelo(k, archivo)
      if (onRevisarAparte?.(revisiones[0].kind, revisiones[0].datos)) return
      if (noEsBillete) setCola(revisiones)
      else await conNombres(archivo, revisiones)
    }
    return { parece: datos.parece, aplicar: () => seguir() }
  }
  const bloqueDe = (kind: LegKind): BloqueDeSubida => (legDe(kind).mode === 'avion' ? 'vuelo' : legDe(kind).mode === 'tren' ? 'tren' : legDe(kind).mode === 'bus' ? 'bus' : 'ferry')
  const palabra = (kind: LegKind) => (legDe(kind).mode === 'avion' ? 'tarjeta de embarque' : 'billete')
  const nodos = (
    <>
      {tarjetasIda.nodos}
      {tarjetasVuelta.nodos}
      <input ref={archivoRef} type="file" accept="application/pdf,image/*" multiple hidden data-billete-archivo onChange={(e) => void alElegirArchivo(conCapturas(e.target.files))} />
      {leyendo && (
        <div role="status" data-billete-leyendo className="fixed inset-x-0 bottom-24 z-[120] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo tu {palabra(leyendo)}…
        </div>
      )}
      {hoja && hayGrupo && <HojaLosBilletes route={route} leg={legDe(hoja)} onSoloMio={() => pedirArchivo(hoja)} onEscribir={() => setEscribiendo(hoja)} onClose={() => setHoja(null)} />}
      {hoja && !hayGrupo && <HojaAnadirDocumento clave={claveDocumentoDeMedio(legDe(hoja).mode)} onSubir={() => pedirArchivo(hoja)} onEscribir={() => setEscribiendo(hoja)} onClose={() => setHoja(null)} />}
      {unQr && (
        <HojaValeParaTodos
          onClose={() => { setCola(unQr.p.revisiones); setUnQr(null) }}
          onNo={() => { setCola(unQr.p.revisiones); setUnQr(null) }}
          onSi={() => {
            const n = unQr.personas.length
            ponerNombres({ ...unQr.p, codigos: unQr.personas.map(() => unQr.p.codigos[0]), filas: unQr.personas.map(() => unQr.p.filas[0]) }, unQr.personas, { delDocumento: n, van: n }, true)
            setUnQr(null)
          }}
        />
      )}
      {porNombres && (
        <HojaNombresDelBillete
          filas={porNombres.filas}
          personas={useViajeCompartido.getState().gente}
          yoId={yoId}
          tripId={tripId}
          recordados={porNombres.recordados}
          kicker="Subir el billete"
          archivo={porNombres.archivo}
          onClose={() => setPorNombres(null)}
          onGuardar={(ids, cuenta) => {
            ponerNombres(porNombres, ids, cuenta)
            setPorNombres(null)
          }}
        />
      )}
      {noCuadra && <HojaPapelNoCuadra datos={noCuadra.que} titulo={noCuadra.titulo} gris={noCuadra.gris} lineas={noCuadra.lineas} onClose={() => setNoCuadra(null)} />}
      {otroVuelo && (
        <HojaVasEnOtroVuelo
          numeroDelDocumento={(otroVuelo.datos.numero ?? '').replace(/\s+/g, '').toUpperCase()}
          numeroDelGrupo={(legDe(otroVuelo.kind).codigo ?? '').replace(/\s+/g, '').toUpperCase()}
          onSi={() => {
            const { kind, datos } = otroVuelo
            // Queda como «Tengo otro vuelo»: mi billete es el de mi documento, sale del «de N» del grupo y aparece como su propio bloque.
            useBilleteStore.getState().poner(tripId, kind, {
              horaRoma: null,
              localizador: datos.localizador,
              terminal: datos.origen?.terminal ?? null,
              asiento: datos.asiento,
              coche: datos.coche, altura: datos.altura ?? null,
              codigo: datos.codigo ? { texto: datos.codigo.texto, formato: datos.codigo.formato, imagen: datos.codigo.imagen, dibujo: datos.codigo.dibujo ?? null, ...(datos.codigo.paginas ? { paginas: datos.codigo.paginas } : {}) } : null,
              dueno: yoId,
            })
            marcarMiFila(tripId, kind, { otroVuelo: true, respuesta: { va: false, en: new Date().toISOString() }, numero: (datos.numero ?? '').replace(/\s+/g, '').toUpperCase() || null, hora: datos.horaSalida ?? null })
            setOtroVuelo(null)
          }}
          onNo={() => {
            setCola([{ kind: otroVuelo.kind, datos: otroVuelo.datos, escalas: null, paso: null }])
            setOtroVuelo(null)
          }}
          onClose={() => setOtroVuelo(null)}
        />
      )}
      {puerta && (
        <PuertaSubirReserva
          bloque={bloqueDe(puerta)}
          clave={claveDocumentoDeMedio(legDe(puerta).mode)}
          kicker="Llegada y vuelta"
          titulo={legDe(puerta).mode === 'avion' ? 'Tu vuelo' : legDe(puerta).mode === 'tren' ? 'Tu tren' : legDe(puerta).mode === 'bus' ? 'Tu autobús' : 'Tu barco'}
          onMano={() => (onMano ? onMano(puerta) : setEscribiendo(puerta))}
          leer={(archivo) => leerReserva(puerta, archivo)}
          alIrAOtroBloque={mandarAOtroBloque}
          onClose={() => setPuerta(null)}
        />
      )}
      {/* (V113q) UNA sola hoja: «Tu vuelo». Con lo leído del documento sale como «Revisa los datos» ([Guardar]); con [Escribir los datos], la misma hoja bajada a «Más datos». */}
      {revisando && <HojaVueloConGuardado key={`${revisando.kind}-${cola.length}`} leidoOtro={revisando.otra ? { kind: revisando.otra.kind, datos: revisando.otra.datos } : null} escalasOtro={revisando.otra?.escalas ?? null} quienes={revisando.quienes ?? null} propuesta={revisando.propuesta ?? null} route={route} ida={ida} vuelta={vuelta} ladoInicial={revisando.kind} leido={{ kind: revisando.kind, datos: revisando.datos }} escalasLeidas={revisando.escalas} paso={revisando.paso} onClose={() => setCola((c) => c.slice(1))} onCambioDeVuelo={onCambioDeVuelo} />}
      {escribiendo && <HojaVueloConGuardado route={route} ida={ida} vuelta={vuelta} ladoInicial={escribiendo} masDatos onClose={() => setEscribiendo(null)} onCambioDeVuelo={onCambioDeVuelo} />}
    </>
  )
  /** (V128a) Un documento que ya llega leído (del correo reenviado): el mismo camino que [Subir reserva]. */
  const conArchivo = (kind: LegKind, archivo: File) => void leerReserva(kind, archivo).then((r) => r.aplicar())
  return { conArchivo, pedirArchivo, abrirHoja: setHoja, abrirPuerta: setPuerta, escribir: setEscribiendo, nodos }
}

/**
 * (V129v) SUBIR OTRA VEZ LA MISMA RESERVA. Si yo me había quitado (o no iba), vuelvo a entrar: mi fila dice que voy y, si puedo cambiar el viaje, entro otra vez en el reparto.
 * Si ya iba, se dice y nada más. Lo usan la puerta «Subir reserva» y el botón de dentro de la hoja del vuelo.
 */
export async function volverAEsaReserva(tripId: string | null, yoId: string | null, kinds: ('arrival' | 'departure')[], archivo: File): Promise<void> {
  const { docs } = useDocumentosDeEntrada.getState()
  const suyo = (kind: 'arrival' | 'departure') => docs.find((d) => d.refId === kind && d.clave === yoId && d.tipo === tipoDelTramo(kind))?.datos
  const fuera = yoId ? kinds.filter((k) => !esDelVuelo(useRouteStore.getState().route, k, yoId, suyo(k))) : []
  for (const k of kinds) if (!docs.some((d) => d.tipo === 'vuelo' && d.refId === k && d.clave === 'comun' && d.datos?.archivo)) await guardarReservaDelVuelo(k, archivo)
  if (!yoId || fuera.length === 0) return avisarFallo('Esta reserva ya estaba en tu viaje.')
  for (const k of fuera) {
    marcarMiFila(tripId, k, { respuesta: { va: true, en: new Date().toISOString() }, vuelo: null, otroVuelo: false })
    if (miPermisoAhora() === 'recomendar') continue
    const st = useRouteStore.getState()
    const lista = listaDelVuelo(st.route, k)
    if (!lista || lista.includes(yoId)) continue
    // La vuelta sin lista propia hereda la de la ida: se le pone la suya para que no cambie sola.
    if (k === 'arrival' && !st.route?.cuentasEntre?.vuelta) st.setCuentasEntre('vuelta', lista)
    useRouteStore.getState().setCuentasEntre(claveDeLeg(k), [...lista, yoId])
  }
  const route = useRouteStore.getState().route
  if (!route) return
  const gente = useViajeCompartido.getState().gente
  const jefe = quienLoCompro(route, claveDeLeg(fuera[0]), gente.filter((p) => p.id !== yoId).map((p) => p.id), gente.find((p) => p.esAdmin)?.id ?? null)
  const medio = tripModes(route)[fuera[0]]
  const cosa = medio === 'coche' ? cosaDe('viaje') : fuera.length > 1 ? cosaDe(PLURAL_DE_MEDIO[medio], false, true) : cosaDe(legWord(medio).noun)
  // (V129z §3) Si la compré yo, sin nombrar a nadie.
  const comprador = quienLoCompro(route, claveDeLeg(fuera[0]), gente.map((p) => p.id), gente.find((p) => p.esAdmin)?.id ?? null)
  avisarDeOtro(yaVasEn(cosa, comprador === yoId, (nombreDe(gente.find((p) => p.id === jefe)) || 'el grupo').toUpperCase()))
}

/**
 * (V64 §1) Añadir el documento DESDE HOY: el QR gris y «+ Añade tu tarjeta de embarque» abren la MISMA hoja pequeña de RESERVAS («Subir foto o archivo» / «Escribir los datos») y, tras subir, «Revisa los datos» (los mismos de RESERVAS: se guarda
 * en la misma reserva). Solo se monta al tocar (`key` cambia en cada toque): sin tocar, no hace nada ni pide nada. (V129f) Igual con y sin pase: guardar es gratis.
 */
export function AnadirDocumentoDeHoy({ route, kind }: { route: Route; kind: 'arrival' | 'departure' }) {
  const info = useArrivalInfo(route.destination, route.days[0]?.city ?? route.destination, route.origin)
  const flujo = useFlujoDelBillete({ route, info })
  useEffect(() => {
    flujo.abrirHoja(kind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <>{flujo.nodos}</>
}
