import { useRef, useState, type ReactNode } from 'react'
import type { Route } from '../../../lib/types'
import type { LegState } from '../../../lib/reservasLegs'
import { leerBillete, leerTarjetaEnElMovil, type DatosBilleteLeido } from '../../../lib/billeteLeer'
import { acertarPersona, esOtroVuelo, leerApodos, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import type { DatosDeUnBillete } from '../../../lib/entradasPorPersona'
import { abrirAvisoPase } from '../../../lib/avisoPase'
import { estadoDelPaseParaDocumentos } from '../../../lib/pago'
import { listaDelVuelo } from '../../../lib/vuelosDelGrupo'
import type { BilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { claveDocumentoDeMedio } from './BotonesDeReserva'
import { HojaAnadirElDe, HojaDatosDeOtra } from './BilletesEnGrupo'
import { recordadosDelViaje, reconocer } from '../../../lib/nombresDelBillete'
import { HojaNombresDelBillete } from './HojaNombresDelBillete'
import { useComprobarTarjeta } from './ComprobarTarjeta'
import { HojaPapelNoCuadra } from './HojaPapelNoCuadra'
import { revisarBilleteDelViaje } from '../../../lib/papelDelViaje'
import { ciudadDeSalida } from '../../../lib/billete'
import { leerBCBP } from '../../../lib/billeteLeer'
import { useEsLaReserva } from './EsLaReserva'

/**
 * (V113t) SUBIR O ESCRIBIR EL BILLETE DE OTRA PERSONA del viaje («+ Añadir el de Marta»): cualquiera puede subir el de cualquiera. Subir el documento es del pase; escribir los datos, gratis.
 * Lo que se lee del documento (código, asiento, localizador, número de vuelo, nombre del pasajero) va a la fila de ESA persona. Si el nombre del documento no es el suyo (y no es un mote ya recordado),
 * la fila lleva la línea naranja «Este billete es de Ana García, no de Marta» (I, Y). Si el vuelo del documento no es el del grupo, esa persona va «en otro vuelo» (su propio bloque).
 */

/** Pasa lo que se ha leído de un documento a lo que se guarda en la fila de una persona. Pura salvo por los apodos del móvil. */
export function filaDeLoLeido(leido: DatosBilleteLeido, persona: { id: string; nombre: string | null }, tripId: string | null, grupo: { numero: string | null; hora: string | null }): { codigo: DatosBilleteLeido['codigo']; localizador: string | null; nombre: string | null; marcas: Partial<DatosDeUnBillete> } {
  const nombreDelDoc = nombreDeBCBP(leido.codigo?.texto ?? null)
  const cuadra = !nombreDelDoc || Boolean(acertarPersona(nombreDelDoc, [{ id: persona.id, nombre: persona.nombre, foto: null, esAdmin: false }], leerApodos(tripId)).persona)
  const numero = leido.numero ? leido.numero.replace(/\s+/g, '').toUpperCase() : null
  const hora = leido.horaSalida ?? null
  const otro = esOtroVuelo({ numero, hora: null }, { numero: grupo.numero, hora: null })
  return {
    codigo: leido.codigo,
    localizador: leido.localizador ?? null,
    nombre: nombreDelDoc,
    marcas: {
      asiento: leido.asiento ?? null,
      coche: leido.coche ?? null,
      terminal: leido.origen?.terminal ?? null,
      numero,
      hora,
      otroVuelo: otro || undefined,
      // (V120c) Va en otro: manda sobre haber salido marcada antes.
      ...(otro ? { respuesta: { va: false, en: new Date().toISOString() } } : {}),
      nombreEnDocumento: cuadra ? null : nombreDelDoc,
      revisado: cuadra ? undefined : false,
    },
  }
}

export function useSubirBilleteDeOtro({ route, leg, uso }: { route: Route; leg: LegState; uso: BilletesDelTramo }): { nodos: ReactNode; anadirDe: (personaId: string) => void; cambiarDe: (personaId: string) => void } {
  const archivoRef = useRef<HTMLInputElement>(null)
  const quien = useRef<string>('')
  const costado = useRef<Partial<DatosDeUnBillete>>({})
  const [hoja, setHoja] = useState<string | null>(null)
  const [escribiendo, setEscribiendo] = useState<string | null>(null)
  const [leyendo, setLeyendo] = useState(false)
  const [duda, setDuda] = useState<{ leido: ReturnType<typeof filaDeLoLeido>; nombre: string; recordados: Record<string, string> } | null>(null)
  // (V123e §3 y §4) Antes de guardar: ¿es del viaje? y, si es una tarjeta de embarque, ¿es de esa persona? (su vuelo puede ser otro: eso ya lo resuelve «va en otro vuelo»).
  const [noDelViaje, setNoDelViaje] = useState<string | null>(null)
  const [aQuien, setAQuien] = useState<string | null>(null)
  const tarjeta = useComprobarTarjeta({ kind: leg.kind, fecha: null, numeros: [], conEscalas: true, personaId: aQuien })
  const tarjetaRef = useRef(tarjeta)
  tarjetaRef.current = tarjeta
  // (V126b §1) La reserva subida en la fila de una persona no es su tarjeta.
  const reserva = useEsLaReserva(leg.kind)
  const persona = (id: string | null) => uso.gente.find((p) => p.id === id) ?? null
  const pila = (id: string | null) => nombreDePila(persona(id)) || 'esa persona'
  const soyYo = (id: string | null) => Boolean(id) && id === uso.yoId
  const filaDe = (id: string | null) => [uso.grupo.yo, ...uso.grupo.losDemas].find((f) => f?.persona.id === id) ?? null
  const palabra = leg.kind === 'arrival' ? 'Ida' : 'Vuelta'
  const sobre = [palabra, leg.codigo].filter(Boolean).join(' · ')
  // En tu fila se abre «Tu billete» directamente; en la de otra persona, primero subir o escribir.
  const abrirDe = (id: string) => (soyYo(id) ? setEscribiendo(id) : setHoja(id))

  const pedirArchivo = (personaId: string) => {
    if (estadoDelPaseParaDocumentos() === 'sin') {
      abrirAvisoPase(claveDocumentoDeMedio(leg.mode), { destino: route.destination })
      return
    }
    quien.current = personaId
    if (archivoRef.current) {
      archivoRef.current.value = ''
      archivoRef.current.click()
    }
  }
  const alElegir = async (archivo: File | undefined) => {
    if (!archivo) return
    const id = quien.current
    const p = persona(id)
    if (!p) return
    setLeyendo(true)
    try {
      if (leg.mode === 'avion') {
        const r = await leerTarjetaEnElMovil(archivo)
        if (r && reserva.parar(archivo, r.conCodigo ? r.codigo.texto : null)) return
      }
      const leido = await leerBillete(archivo, { modo: leg.mode === 'coche' ? undefined : leg.mode })
      const rango = route.answers.dateRange
      const fallo = revisarBilleteDelViaje(leido, { kind: leg.kind, destino: { ciudad: route.destination }, ciudadFuera: ciudadDeSalida(route) || null, inicio: rango?.start ?? null, fin: rango?.end ?? null })
      if (fallo) {
        setNoDelViaje(fallo.gris)
        return
      }
      const f = filaDeLoLeido(leido, p, uso.tripId, { numero: leg.codigo, hora: leg.time })
      // (V121b §4) El nombre del documento no es seguro: se pregunta («¿Es ALI?», «Es otra persona», «No está en el viaje»). Sustituye a la línea naranja.
      const recordados = await recordadosDelViaje(uso.tripId)
      if (leido.codigo && leerBCBP(leido.codigo.texto) && f.nombre && reconocer(f.nombre, [p], recordados).estado === 'nadie') {
        setAQuien(id)
        setTimeout(() => void tarjetaRef.current.comprobar(leido.codigo as never, () => uso.guardar(id, { codigo: f.codigo, localizador: f.localizador, nombre: f.nombre, marcas: { ...f.marcas, nombreEnDocumento: null, revisado: undefined } }), () => pedirArchivo(id)), 0)
        return
      }
      if (f.nombre && !(reconocer(f.nombre, [p], recordados).estado === 'seguro')) {
        setDuda({ leido: f, nombre: f.nombre, recordados })
        return
      }
      uso.guardar(id, { codigo: f.codigo, localizador: f.localizador, nombre: f.nombre, marcas: { ...f.marcas, nombreEnDocumento: null, revisado: undefined } })
    } catch {
      // Sin lectura: no se guarda nada (se puede escribir a mano).
    } finally {
      setLeyendo(false)
    }
  }
  const nodos = (
    <>
      <input ref={archivoRef} type="file" accept="application/pdf,image/*" hidden data-billete-de-otro-archivo onChange={(e) => void alElegir(e.target.files?.[0])} />
      {leyendo && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[120] mx-auto w-fit max-w-[88vw] rounded-full px-5 py-3 text-[14px] font-semibold" style={{ background: '#1C2230', color: '#F3D88F' }}>
          Leyendo el billete…
        </div>
      )}
      {tarjeta.nodos}
      {reserva.nodos}
      {noDelViaje && (
        <HojaPapelNoCuadra
          datos="viaje"
          titulo="Este billete no parece de tu viaje"
          gris={noDelViaje}
          onClose={() => setNoDelViaje(null)}
          principal={{ texto: 'Subir otro', onClick: () => { setNoDelViaje(null); pedirArchivo(quien.current) } }}
          secundario={{ texto: 'Rellenar a mano', onClick: () => { setNoDelViaje(null); setEscribiendo(quien.current) } }}
        />
      )}
      {duda && (
        <HojaNombresDelBillete
          filas={[{ nombre: duda.nombre, asiento: duda.leido.marcas.asiento ?? null }]}
          personas={uso.gente}
          yoId={uso.yoId}
          tripId={uso.tripId}
          recordados={duda.recordados}
          kicker="Subir el billete"
          onClose={() => setDuda(null)}
          onGuardar={([quienEs]) => {
            if (quienEs) uso.guardar(quienEs, { codigo: duda.leido.codigo, localizador: duda.leido.localizador, nombre: duda.leido.nombre, marcas: { ...duda.leido.marcas, nombreEnDocumento: null, revisado: undefined } })
            setDuda(null)
          }}
        />
      )}
      {hoja && <HojaAnadirElDe nombre={pila(hoja)} mode={leg.mode} sobre={sobre} onSubir={() => pedirArchivo(hoja)} onEscribir={() => setEscribiendo(hoja)} onClose={() => setHoja(null)} />}
      {escribiendo && (() => {
        const fila = filaDe(escribiendo)
        const local = soyYo(escribiendo) ? (useBilleteStore.getState().datos[leg.kind] ?? null) : null
        return (
          <HojaDatosDeOtra
            vuelo={leg.mode === 'avion'}
            contexto={{ kind: leg.kind, fecha: leg.dateIso ?? null, numeros: [leg.codigo], otroPunto: leg.otroPunto ?? null, personaId: escribiendo }}
            mode={leg.mode}
            titulo={soyYo(escribiendo) ? 'Tu billete' : `El billete de ${pila(escribiendo)}`}
            sobre={[sobre, leg.time].filter(Boolean).join(' · ')}
            inicial={{ asiento: local?.asiento ?? fila?.asiento ?? '', equipaje: local?.equipaje ?? fila?.doc?.datos?.equipaje ?? '', coche: local?.coche ?? fila?.doc?.datos?.coche ?? '', codigo: local?.codigo ?? fila?.doc?.codigo ?? null, enBrazos: Boolean(fila?.doc?.datos?.enBrazos) }}
            conBrazos={persona(escribiendo)?.edad != null && persona(escribiendo)!.edad! < 2}
            // (V120c) Quien se unió con su billete comprado aparte tiene además «Lo que te costó».
            costo={soyYo(escribiendo) && fila?.doc?.datos?.respuesta?.va && !listaDelVuelo(route, leg.kind)?.includes(escribiendo) ? { inicial: fila.doc.datos.precio ?? null, onGuardar: (p) => { costado.current = { precio: p, pagadoPor: p ? [escribiendo] : null, para: p ? [escribiendo] : null, sumado: null } } } : undefined}
            onGuardar={(d) => {
              const l = (x: string) => x.trim() || null
              const loQueCosto = costado.current
              costado.current = {}
              uso.guardar(escribiendo, { ...(d.codigo !== undefined ? { codigo: d.codigo } : {}), marcas: { ...(d.enBrazos !== undefined ? { enBrazos: d.enBrazos } : {}), asiento: l(d.asiento), equipaje: l(d.equipaje), coche: l(d.coche), ...loQueCosto } })
              setEscribiendo(null)
            }}
            onClose={() => setEscribiendo(null)}
          />
        )
      })()}
    </>
  )
  return { nodos, anadirDe: abrirDe, cambiarDe: abrirDe }
}
