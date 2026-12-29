import { vaEnBrazos } from '../../../lib/billetesDelGrupo'
import { useRef, useState, type ReactNode } from 'react'
import type { Route } from '../../../lib/types'
import type { LegState } from '../../../lib/reservasLegs'
import { type DatosBilleteLeido } from '../../../lib/billeteLeer'
import { acertarPersona, esOtroVuelo, leerApodos, nombreDeBCBP, nombreDePila } from '../../../lib/billetesDelGrupo'
import type { DatosDeUnBillete } from '../../../lib/entradasPorPersona'
import { listaDelVuelo } from '../../../lib/vuelosDelGrupo'
import type { BilletesDelTramo } from '../../../hooks/useBilletesDelTramo'
import { useBilleteStore } from '../../../store/useBilleteStore'
import { HojaAnadirElDe, HojaDatosDeOtra } from './BilletesEnGrupo'
import { useSubirTarjetas } from './SubirTarjetas'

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
  const costado = useRef<Partial<DatosDeUnBillete>>({})
  const [hoja, setHoja] = useState<string | null>(null)
  const [escribiendo, setEscribiendo] = useState<string | null>(null)
  // (V127a §2) Las tarjetas de embarque, con la misma regla que en todas partes (gratis).
  const tarjetas = useSubirTarjetas(leg.kind)
  const persona = (id: string | null) => uso.gente.find((p) => p.id === id) ?? null
  const pila = (id: string | null) => nombreDePila(persona(id)) || 'esa persona'
  const soyYo = (id: string | null) => Boolean(id) && id === uso.yoId
  const filaDe = (id: string | null) => [uso.grupo.yo, ...uso.grupo.losDemas].find((f) => f?.persona.id === id) ?? null
  const palabra = leg.kind === 'arrival' ? 'Ida' : 'Vuelta'
  const sobre = [palabra, leg.codigo].filter(Boolean).join(' · ')
  // En tu fila se abre «Tu billete» directamente; en la de otra persona, primero subir o escribir.
  const abrirDe = (id: string) => (soyYo(id) ? setEscribiendo(id) : setHoja(id))

  // (V129a) Todo lo que se sube va por el mismo sitio (gratis; con pase, además se leen los datos).
  const pedirArchivo = (personaId: string) => tarjetas.pedir(personaId)
  const nodos = (
    <>
      {tarjetas.nodos}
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
            inicial={{ asiento: local?.asiento ?? fila?.asiento ?? '', equipaje: local?.equipaje ?? fila?.doc?.datos?.equipaje ?? '', coche: local?.coche ?? fila?.doc?.datos?.coche ?? '', codigo: local?.codigo ?? fila?.doc?.codigo ?? null, enBrazos: vaEnBrazos(fila?.doc, persona(escribiendo)?.edad) }}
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
  // (V129a §4) [↥ Subir] de una fila: directo a elegir el archivo, sin hoja en medio.
  return { nodos, anadirDe: (id: string) => tarjetas.pedir(id), cambiarDe: abrirDe }
}
