import { anteriorAlBorrado } from '../lib/borrarTramo'
import { useEffect, useMemo } from 'react'
import type { Route } from '../lib/types'
import { grupoDelTramo, type GrupoDelTramo } from '../lib/billetesDelGrupo'
import { copiarLoQueYaTenia, marcarFilaDe, tipoDelTramo, traerLoQueSubieronPorMi } from '../lib/espejoDeBilletes'
import type { DatosDeUnBillete, DocumentoGuardado, TipoDeTransporteCompartido } from '../lib/entradasPorPersona'
import { idsConLoSuyo } from '../lib/loSuyo'
import { esDelVuelo } from '../lib/vuelosDelGrupo'
import { sincronizarDocumentosDeEntrada, useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useBilleteStore, type CodigoDelBillete, type LegDelBillete } from '../store/useBilleteStore'
import { useLoSuyo } from '../store/useLoSuyo'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido, type Persona } from '../store/useViajeCompartido'

export interface BilletesDelTramo {
  tripId: string | null
  tipo: TipoDeTransporteCompartido | null
  yoId: string | null
  gente: Persona[]
  grupo: GrupoDelTramo
  /** Pone o cambia lo de una persona (cualquiera puede subir el de cualquiera). Si es el mío, también va a mi billete de siempre (HOY y el modo sin internet). */
  guardar: (personaId: string, datos: { localizador?: string | null; codigo?: CodigoDelBillete | null; nombre?: string | null; marcas?: Partial<DatosDeUnBillete> }) => void
  quitar: (personaId: string) => void
  marcar: (personaId: string, marcas: Partial<DatosDeUnBillete>) => void
  /** ¿Puedo quitar el billete de esta persona? Su dueña, quien lo subió y el administrador. */
  puedoQuitar: (doc: DocumentoGuardado | null, personaId: string) => boolean
}

/**
 * (V113t) LOS BILLETES DE UN TRAMO PARA TODO EL VIAJE. Sale de las filas compartidas (`documentos_de_entrada`, una por persona y tramo) y de la gente del viaje; la mía primero.
 * CONSULTAS A SUPABASE: al abrir el viaje y cada 5 minutos con la pantalla visible (`sincronizarDocumentosDeEntrada`, 1 petición aunque lo pidan varias piezas: sellos ≈ 3 KB y solo los cuerpos nuevos) y al momento por Realtime (`CompartidoHost`).
 */
export function useBilletesDelTramo(route: Route, kind: LegDelBillete): BilletesDelTramo {
  const tripId = useSyncStore((s) => s.activeTripId)
  const gente = useViajeCompartido((s) => s.gente)
  const yo = gente.find((p) => p.esYo) ?? null
  const yoId = yo?.id ?? null
  const docsTodos = useDocumentosDeEntrada((s) => s.docs)
  const cargado = useDocumentosDeEntrada((s) => s.tripId)
  const grupoSuyo = useLoSuyo((s) => s.grupo)
  const tipo = tipoDelTramo(kind)
  useEffect(() => {
    if (cargado !== tripId) useDocumentosDeEntrada.getState().cargar(tripId)
  }, [tripId, cargado])
  useEffect(() => {
    sincronizarDocumentosDeEntrada(tripId)
  }, [tripId])
  const docs = useMemo(() => (cargado === tripId && tipo ? docsTodos.filter((d) => d.tipo === tipo && d.refId === kind && !anteriorAlBorrado(route, kind, d.actualizado)) : []), [docsTodos, cargado, tripId, tipo, kind, route])
  // Lo que otros subieron a mi nombre llega a mi billete de siempre; lo que ya tenía de antes se copia a la fila compartida (una vez).
  useEffect(() => {
    if (cargado !== tripId || !yoId) return
    traerLoQueSubieronPorMi(tripId)
    copiarLoQueYaTenia(tripId)
  }, [docsTodos, cargado, tripId, yoId])
  const conVueloPropio = idsConLoSuyo(grupoSuyo, 'vuelo')
  const grupo = useMemo(() => {
    // (V120c) En el vuelo del grupo van quien lo compró junto y quien se ha unido; quien va aparte, no.
    const datosDe = (id: string) => docs.find((d) => d.clave === id)?.datos
    const personas = gente.map((p) => p.id).filter((id) => (!conVueloPropio.has(id) || id === yoId) && esDelVuelo(route, kind, id, datosDe(id)))
    const delGrupo = docs.filter((d) => personas.includes(d.clave)).map((d) => (d.datos?.otroVuelo ? { ...d, datos: { ...d.datos, otroVuelo: false } } : d))
    return grupoDelTramo(delGrupo, gente, yoId, personas)
  }, [docs, gente, yoId, route, kind, conVueloPropio])
  const guardar: BilletesDelTramo['guardar'] = (personaId, d) => {
    if (!tipo || !tripId) return
    const previo = docs.find((x) => x.clave === personaId) ?? null
    const quien = gente.find((p) => p.id === personaId)
    // (V127a §5) Quien sube la tarjeta queda apuntado (puede quitarla).
    const subidoPor = (d.codigo ? yoId : null) ?? previo?.subidoPor ?? yoId ?? personaId
    useDocumentosDeEntrada.getState().poner(tripId, {
      tipo,
      refId: kind,
      clave: personaId,
      subidoPor: personaId === yoId ? personaId : (yoId ?? subidoPor),
      para: [],
      nombre: d.nombre !== undefined ? d.nombre : (previo?.nombre ?? null),
      localizador: d.localizador !== undefined ? d.localizador : (previo?.localizador ?? null),
      personas: null,
      codigo: d.codigo !== undefined ? d.codigo : (previo?.codigo ?? null),
      datos: { ...(previo?.datos ?? {}), ...(d.marcas ?? {}) },
    })
    void quien
    if (personaId === yoId) {
      // El mío también va a mi billete de siempre (HOY, la ficha y el modo sin internet lo leen de ahí).
      const m = { ...(previo?.datos ?? {}), ...(d.marcas ?? {}) }
      const local = useBilleteStore.getState().datos[kind] ?? null
      useBilleteStore.getState().poner(
        tripId,
        kind,
        {
          horaRoma: local?.horaRoma ?? null,
          localizador: (d.localizador !== undefined ? d.localizador : (previo?.localizador ?? local?.localizador)) ?? null,
          terminal: m.terminal ?? local?.terminal ?? null,
          asiento: m.asiento ?? local?.asiento ?? null,
          coche: m.coche ?? local?.coche ?? null,
          embarque: m.embarque ?? local?.embarque ?? null,
          puerta: m.puerta ?? local?.puerta ?? null,
          equipaje: m.equipaje ?? local?.equipaje ?? null,
          altura: local?.altura ?? null,
          // Mi móvil guarda la tarjeta entera: la copia compartida (sin imágenes grandes) no la pisa.
          codigo: (d.codigo !== undefined ? d.codigo : (local?.codigo ?? previo?.codigo)) ?? null,
          codigoFuera: local?.codigoFuera ?? null,
          dueno: yoId,
        },
        { sinEspejo: true },
      )
    }
  }
  const quitar: BilletesDelTramo['quitar'] = (personaId) => {
    if (!tipo || !tripId) return
    useDocumentosDeEntrada.getState().quitar(tripId, { tipo, refId: kind, clave: personaId })
    if (personaId === yoId) useBilleteStore.getState().quitar(tripId, kind)
  }
  const marcar: BilletesDelTramo['marcar'] = (personaId, marcas) => marcarFilaDe(tripId, kind, personaId, marcas)
  const soyAdmin = Boolean(yo?.esAdmin)
  return {
    tripId,
    tipo,
    yoId,
    gente,
    grupo,
    guardar,
    quitar,
    marcar,
    puedoQuitar: (doc, personaId) => Boolean(yoId) && (personaId === yoId || doc?.subidoPor === yoId || soyAdmin),
  }
}
