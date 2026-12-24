import { useEffect } from 'react'
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { esYaTengo, segurosQueVeo, todosLosSeguros, cubreA, type SeguroDelViaje } from '../lib/seguros'
import type { DatosDeUnBillete } from '../lib/entradasPorPersona'

/**
 * (V120e §3 y §4) LO DE CADA UNO EN «ÚTIL PARA EL VIAJE»: la eSIM, la tarjeta, «Ya tengo seguro» y los seguros que te cubren.
 * En grupo, quien va invitado tiene lo suyo en sus documentos (tipo 'util'); quien administra (y quien viaja solo), en la ruta, como siempre.
 * No pregunta nada nuevo a Supabase: usa los documentos del viaje, que ya se bajan (solo los que cambian).
 */
export function useLoUtilDeCadaUno() {
  const gente = useViajeCompartido((s) => s.gente)
  const tripId = useSyncStore((s) => s.activeTripId)
  const docs = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : undefined))
  const primero = useRouteStore((s) => s.insuranceBooking)
  const cuentasEntre = useRouteStore((s) => s.route?.cuentasEntre)
  useEffect(() => {
    useDocumentosDeEntrada.getState().cargar(tripId)
  }, [tripId])
  const enGrupo = gente.length >= 2
  const yo = gente.find((p) => p.esYo) ?? null
  const yoId = enGrupo ? (yo?.id ?? null) : null
  /** Lo mío va en mis documentos (soy invitado) y no en la ruta. */
  const porMiCuenta = enGrupo && Boolean(yo) && !yo?.esAdmin
  const util = (ref: string): DatosDeUnBillete['util'] | null => docs?.find((d) => d.tipo === 'util' && d.refId === ref && d.clave === yoId)?.datos?.util ?? null
  const ponerUtil = (ref: string, datos: DatosDeUnBillete['util'] | null) => {
    if (!yoId) return
    const st = useDocumentosDeEntrada.getState()
    if (!datos) return st.quitar(tripId, { tipo: 'util', refId: ref, clave: yoId })
    st.poner(tripId, { tipo: 'util', refId: ref, clave: yoId, subidoPor: yoId, para: [yoId], nombre: null, localizador: null, personas: null, codigo: null, datos: { util: datos } })
  }
  const seguros: SeguroDelViaje[] = segurosQueVeo(todosLosSeguros(primero, cuentasEntre, enGrupo ? (docs ?? []) : []), yoId)
  /** «✓ Ya tienes seguro · Banco»: el mío. */
  const yaTengo = porMiCuenta ? util('seguro') : primero && esYaTengo(primero) ? { tengo: true, donde: useRouteStore.getState().dondeComprado.seguro ?? '' } : null
  const cubierto = seguros.some((s) => cubreA(s, yoId)) || Boolean(yaTengo)
  return { enGrupo, yoId, porMiCuenta, util, ponerUtil, seguros, yaTengo, cubierto, docs: docs ?? [], tripId }
}
