import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Route } from '../../../lib/types'
import type { EnCambioDeVuelo } from '../../../lib/cambioDeVuelo'
import { useArrivalInfo, type ArrivalInfo } from '../../../lib/arrivalReturn'
import { legOf, type LegKind } from '../../../lib/reservasLegs'
import { leerBillete, leerBCBP, leerEntradasVarias, billeteVacio, type CodigoConNombre, type DatosBilleteLeido, type TramoLeido } from '../../../lib/billeteLeer'
import type { TramoDeEscala } from '../../../lib/escalasYUnion'
import { buscarVueloIgual, repartirTramos, type BloqueDeSubida } from '../../../lib/subirReserva'
import { mandarAOtroBloque } from '../../../lib/mandarAOtroBloque'
import { PuertaSubirReserva, type LecturaDeLaPuerta } from './PuertaSubirReserva'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import { HojaAnadirDocumento } from './HojaAnadirDocumento'
import { HojaVueloConGuardado } from './LlegadaYVuelta'
import { HojaLosBilletes } from './HojaLosBilletes'
import { HojaVasEnOtroVuelo } from './BilletesEnGrupo'
import { esOtroVuelo, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import { nombreCasa } from '../../../lib/entradasPorPersona'
import { anadirVariasSoloNombre } from '../../../lib/personasSinJutrip'
import { HojaAnadirLosDelBillete, type PasajeroDelBillete } from './HojaAnadirLosDelBillete'
import { tipoDelTramo } from '../../../lib/espejoDeBilletes'
import { useDocumentosDeEntrada } from '../../../store/useDocumentosDeEntrada'
import { marcarMiFila } from '../../../lib/espejoDeBilletes'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { useSyncStore } from '../../../store/useSyncStore'
import { useViajeCompartido } from '../../../store/useViajeCompartido'

/**
 * (V64 §1) EL FLUJO DE AÑADIR EL DOCUMENTO DE UN VUELO, TREN, BARCO O AUTOBÚS, una sola vez para RESERVAS (la tarjeta de la ida y de la vuelta) y HOY (el QR gris del billete):
 *   [+ Añade tu tarjeta de embarque] → la hoja pequeña (subir o escribir) → el selector de archivos → «Revisa los datos» (los campos ya rellenos; NADA se guarda hasta pulsar [Guardar]) o, con [Escribir los datos], «Datos del vuelo» vacía.
 * Si el documento no se puede leer (sin pase, límite del día, archivo grande, error), «Revisa los datos» sale con los campos vacíos y lo dice: no hay nada comprobado. La lectura (`leerBillete`) es la de siempre: el código primero y gratis; el servidor, con pase y con límite.
 * Devuelve `pedirArchivo(kind)` (abre el selector de archivos; sin pase, el aviso del pase), `abrirHoja(kind)` (la hoja pequeña, para quien no tiene su propio botón, como HOY), `escribir(kind)` y los `nodos` que hay que pintar una vez.
 */
/** (V107b) Una «Revisa los datos» por hacer: de qué mitad, lo leído y, si el documento trae escalas, las de esa mitad (se guardan al pulsar [Guardar]). */
interface Revision {
  kind: LegKind
  datos: DatosBilleteLeido
  escalas: TramoDeEscala[] | null
  /** «Ida · 1 de 2»: cuando el documento trae la ida y la vuelta, se revisan una tras otra. */
  paso: { n: number; de: number } | null
}

const nombreDelPunto = (p: { ciudad: string | null; nombre: string | null; codigo: string | null }): string => {
  const base = (p.ciudad ?? p.nombre ?? '').trim()
  return p.codigo ? `${base || p.codigo} (${p.codigo})` : base
}
const escalaDe = (t: TramoLeido): TramoDeEscala => ({ compania: t.compania ?? '', codigo: t.numero ?? '', salida: t.horaSalida, llegada: t.horaLlegada, de: nombreDelPunto(t.origen), a: nombreDelPunto(t.destino) })
const datosDeUnTramo = (t: TramoLeido, base: DatosBilleteLeido): DatosBilleteLeido => ({
  ...billeteVacio(), modo: base.modo, numero: t.numero, compania: t.compania, localizador: base.localizador, fecha: t.fecha, fechaLlegada: t.fechaLlegada, horaSalida: t.horaSalida, horaLlegada: t.horaLlegada,
  origen: t.origen, destino: t.destino, asiento: t.asiento, fuentes: ['servidor'],
})
const diasEntre = (a: string, b: string) => Math.abs(Date.parse(`${a}T12:00:00Z`) - Date.parse(`${b}T12:00:00Z`)) / 86_400_000

export function useFlujoDelBillete({ route, info, onCambioDeVuelo, onMano, onRevisarAparte }: { route: Route; info: ArrivalInfo; onCambioDeVuelo?: EnCambioDeVuelo; /** (V120c) Quien no va en el vuelo del grupo revisa lo leído en SU hoja. */ onRevisarAparte?: (kind: LegKind, datos: DatosBilleteLeido) => boolean; /** (V107b) [Añadir a mano] de la puerta «Subir reserva»: la hoja del vuelo de siempre. */ onMano?: (kind: LegKind) => void }): { pedirArchivo: (kind: LegKind) => void; abrirHoja: (kind: LegKind) => void; abrirPuerta: (kind: LegKind) => void; escribir: (kind: LegKind) => void; nodos: ReactNode } {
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
  // (V113u, atajo B) Un billete de varias personas en un viaje donde solo estoy yo: «¿Añadimos a Alicia y Leo?».
  const [deVarios, setDeVarios] = useState<{ kind: LegKind; datos: DatosBilleteLeido; codigos: CodigoConNombre[]; yo: number } | null>(null)
  const hayGrupo = useViajeCompartido((s) => s.gente.length) > 1
  const tripId = useSyncStore((s) => s.activeTripId)
  const yoId = useViajeCompartido((s) => s.gente.find((p) => p.esYo)?.id ?? null)
  const ida = legOf(route, info, 'arrival')
  const vuelta = legOf(route, info, 'departure')
  const legDe = (kind: LegKind) => (kind === 'arrival' ? ida : vuelta)

  const pedirArchivo = (kind: LegKind) => {
    // (10S8 §2) Añadir un documento nuevo es del pase: sin él, el aviso pequeño (el botón de la tarjeta ya lo hace; esto cubre HOY y «Cambiar» de la línea naranja).
    if (estadoDelPaseParaDocumentos() === 'sin') {
      abrirAvisoPase(claveDocumentoDeMedio(legDe(kind).mode), { destino: route.destination })
      return
    }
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
      const datos = await leerBillete(archivo, { modo: medio === 'coche' ? undefined : medio })
      // (V113u, B) Solo yo en el viaje y un PDF con billetes de varias personas: se pregunta antes de seguir. (Una lectura más por subida, solo de PDF y solo viajando solo: 1 llamada al servidor con pase, ya limitada; no es periódica.)
      if (!hayGrupo && medio === 'avion' && archivo.type === 'application/pdf') {
        const varios = await leerEntradasVarias(archivo, {}).catch(() => null)
        const delBillete = (varios?.codigos ?? []).filter((c, i, l) => leerBCBP(c.codigo.texto) && l.findIndex((x) => x.codigo.texto === c.codigo.texto) === i)
        if (delBillete.length >= 2) {
          const mio = useViajeCompartido.getState().gente.find((p) => p.esYo)?.nombre ?? null
          const i = mio ? delBillete.findIndex((c) => nombreCasa(c.nombre ?? nombreDeBCBP(c.codigo.texto), mio)) : -1
          setDeVarios({ kind, datos, codigos: delBillete, yo: i >= 0 ? i : 0 })
          return
        }
      }
      // (V120c) No voy en el vuelo del grupo: es el mío aparte.
      if (onRevisarAparte?.(kind, datos)) return
      // (V113t, Z) En grupo: un billete de OTRO vuelo no cambia el vuelo de todos; se pregunta antes.
      const numeroDelGrupo = legDe(kind).codigo
      if (hayGrupo && datos.numero && numeroDelGrupo && esOtroVuelo({ numero: datos.numero }, { numero: numeroDelGrupo })) {
        setOtroVuelo({ kind, datos })
        return
      }
      setCola([{ kind, datos, escalas: null, paso: null }])
    } catch {
      setCola([{ kind, escalas: null, paso: null, datos: { ...billeteVacio(), aviso: `No hemos podido leer tu ${legDe(kind).mode === 'avion' ? 'tarjeta de embarque' : 'billete'}. Ponlo a mano o prueba con una captura.` } }])
    } finally {
      setLeyendo(null)
    }
  }
  // (V107b) La lectura de la puerta «Subir reserva»: lo mismo que `alElegirArchivo`, pero devolviendo qué parece el documento y qué hacer con lo leído. Si trae la ida y la vuelta (a veces con escala), se revisan las DOS, una tras otra; si trae un vuelo que ya está, completa ese.
  const leerReserva = async (kindPedido: LegKind, archivo: File): Promise<LecturaDeLaPuerta> => {
    const medio = legDe(kindPedido).mode
    let datos: DatosBilleteLeido
    try {
      datos = await leerBillete(archivo, { modo: medio === 'coche' ? undefined : medio })
    } catch {
      datos = { ...billeteVacio(), aviso: `No hemos podido leer tu ${medio === 'avion' ? 'reserva' : 'billete'}. Ponlo a mano o prueba con una captura.` }
    }
    const rango = route.answers.dateRange
    const revisiones: Revision[] = []
    if (datos.tramos.length >= 2) {
      const { ida: idas, vuelta: vueltas } = repartirTramos(datos.tramos, { inicio: rango?.start ?? null, fin: rango?.end ?? null, destino: route.destination })
      const de = (idas.length ? 1 : 0) + (vueltas.length ? 1 : 0)
      if (idas.length) revisiones.push({ kind: 'arrival', datos: datosDeUnTramo(idas[idas.length - 1], datos), escalas: idas.slice(0, -1).map(escalaDe), paso: de > 1 ? { n: 1, de } : null })
      if (vueltas.length) revisiones.push({ kind: 'departure', datos: datosDeUnTramo(vueltas[0], datos), escalas: vueltas.slice(1).map(escalaDe), paso: de > 1 ? { n: revisiones.length + 1, de } : null })
    } else {
      // Un solo viaje: si ya está (mismo número y día), completa ese; si no, la mitad cuya fecha cae más cerca (o la que se pidió).
      const igual = buscarVueloIgual({ numero: datos.numero, fecha: datos.fecha }, { arrival: { codigo: ida.codigo ?? null, fecha: ida.dateIso ?? null }, departure: { codigo: vuelta.codigo ?? null, fecha: vuelta.dateIso ?? null } })
      let kind: LegKind = igual ?? kindPedido
      if (!igual && datos.fecha && rango?.start && rango.end && !(legDe(kindPedido).done && !legDe(kindPedido === 'arrival' ? 'departure' : 'arrival').done)) kind = diasEntre(datos.fecha, rango.end) < diasEntre(datos.fecha, rango.start) ? 'departure' : 'arrival'
      revisiones.push({ kind, datos, escalas: null, paso: null })
    }
    return { parece: datos.parece, aplicar: () => { if (!onRevisarAparte?.(revisiones[0].kind, revisiones[0].datos)) setCola(revisiones) } }
  }
  const bloqueDe = (kind: LegKind): BloqueDeSubida => (legDe(kind).mode === 'avion' ? 'vuelo' : legDe(kind).mode === 'tren' ? 'tren' : legDe(kind).mode === 'bus' ? 'bus' : 'ferry')
  const palabra = (kind: LegKind) => (legDe(kind).mode === 'avion' ? 'tarjeta de embarque' : 'billete')
  const nodos = (
    <>
      <input ref={archivoRef} type="file" accept="application/pdf,image/*" hidden data-billete-archivo onChange={(e) => void alElegirArchivo(e.target.files?.[0])} />
      {leyendo && (
        <div role="status" data-billete-leyendo className="fixed inset-x-0 bottom-24 z-[120] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo tu {palabra(leyendo)}…
        </div>
      )}
      {hoja && hayGrupo && <HojaLosBilletes route={route} leg={legDe(hoja)} onSoloMio={() => pedirArchivo(hoja)} onEscribir={() => setEscribiendo(hoja)} onClose={() => setHoja(null)} />}
      {hoja && !hayGrupo && <HojaAnadirDocumento clave={claveDocumentoDeMedio(legDe(hoja).mode)} onSubir={() => pedirArchivo(hoja)} onEscribir={() => setEscribiendo(hoja)} onClose={() => setHoja(null)} />}
      {deVarios && (
        <HojaAnadirLosDelBillete
          vuelo={deVarios.datos.numero ?? null}
          pasajeros={deVarios.codigos.map((c, i): PasajeroDelBillete => ({ nombre: c.nombre ?? nombreDeBCBP(c.codigo.texto) ?? 'Pasajero', yo: i === deVarios.yo, asiento: leerBCBP(c.codigo.texto)?.asiento ?? null }))}
          alCerrar={() => setDeVarios(null)}
          alSoloMio={() => {
            const { kind, datos, codigos, yo } = deVarios
            setCola([{ kind, datos: { ...datos, codigo: codigos[yo].codigo, asiento: leerBCBP(codigos[yo].codigo.texto)?.asiento ?? datos.asiento }, escalas: null, paso: null }])
            setDeVarios(null)
          }}
          alAnadir={() => {
            const { kind, datos, codigos, yo } = deVarios
            const tipo = tipoDelTramo(kind)
            const otros = codigos.filter((_, i) => i !== yo)
            const nuevas = anadirVariasSoloNombre(otros.map((c) => nombreDePila({ nombre: c.nombre ?? nombreDeBCBP(c.codigo.texto) ?? '' })))
            // Cada uno con su billete: el nombre de pila es el primero (si el documento trae «Apellido Nombre» se queda como llegó, la línea naranja lo revisa).
            if (tipo && tripId) {
              nuevas.forEach((persona) => {
                const c = otros.find((x) => nombreDePila({ nombre: x.nombre ?? nombreDeBCBP(x.codigo.texto) }).toLowerCase() === persona.nombre.toLowerCase())
                if (!c) return
                const b = leerBCBP(c.codigo.texto)
                useDocumentosDeEntrada.getState().poner(tripId, {
                  tipo,
                  refId: kind,
                  clave: persona.id,
                  subidoPor: yoId ?? persona.id,
                  para: [],
                  nombre: c.nombre ?? nombreDeBCBP(c.codigo.texto),
                  localizador: c.localizador ?? b?.localizador ?? null,
                  personas: null,
                  codigo: c.codigo,
                  datos: { asiento: b?.asiento ?? null, numero: b ? `${b.companiaCodigo}${b.vuelo}`.toUpperCase() : null },
                })
              })
            }
            setCola([{ kind, datos: { ...datos, codigo: codigos[yo].codigo, asiento: leerBCBP(codigos[yo].codigo.texto)?.asiento ?? datos.asiento }, escalas: null, paso: null }])
            setDeVarios(null)
          }}
        />
      )}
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
              coche: datos.coche,
              codigo: datos.codigo ? { texto: datos.codigo.texto, formato: datos.codigo.formato, imagen: datos.codigo.imagen, dibujo: datos.codigo.dibujo ?? null } : null,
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
          onMano={() => onMano?.(puerta)}
          leer={(archivo) => leerReserva(puerta, archivo)}
          alIrAOtroBloque={mandarAOtroBloque}
          onClose={() => setPuerta(null)}
        />
      )}
      {/* (V113q) UNA sola hoja: «Tu vuelo». Con lo leído del documento sale como «Revisa los datos» ([Guardar]); con [Escribir los datos], la misma hoja bajada a «Más datos». */}
      {revisando && <HojaVueloConGuardado key={`${revisando.kind}-${cola.length}`} route={route} ida={ida} vuelta={vuelta} ladoInicial={revisando.kind} leido={{ kind: revisando.kind, datos: revisando.datos }} escalasLeidas={revisando.escalas} paso={revisando.paso} onClose={() => setCola((c) => c.slice(1))} onCambioDeVuelo={onCambioDeVuelo} />}
      {escribiendo && <HojaVueloConGuardado route={route} ida={ida} vuelta={vuelta} ladoInicial={escribiendo} masDatos onClose={() => setEscribiendo(null)} onCambioDeVuelo={onCambioDeVuelo} />}
    </>
  )
  return { pedirArchivo, abrirHoja: setHoja, abrirPuerta: setPuerta, escribir: setEscribiendo, nodos }
}

/**
 * (V64 §1) Añadir el documento DESDE HOY: el QR gris y «+ Añade tu tarjeta de embarque» abren la MISMA hoja pequeña de RESERVAS («Subir foto o archivo» / «Escribir los datos») y, tras subir, «Revisa los datos» (los mismos de RESERVAS: se guarda
 * en la misma reserva). Solo se monta al tocar (`key` cambia en cada toque): sin tocar, no hace nada ni pide nada. Sin pase, el aviso del pase.
 */
export function AnadirDocumentoDeHoy({ route, kind, mode }: { route: Route; kind: 'arrival' | 'departure'; mode: string }) {
  const info = useArrivalInfo(route.destination, route.days[0]?.city ?? route.destination, route.origin)
  const flujo = useFlujoDelBillete({ route, info })
  useEffect(() => {
    if (estadoDelPaseParaDocumentos() === 'sin') abrirAvisoPase(claveDocumentoDeMedio(mode === 'avion' ? 'avion' : mode === 'ferry' ? 'ferry' : 'tren'), { destino: route.destination })
    else flujo.abrirHoja(kind)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <>{flujo.nodos}</>
}
