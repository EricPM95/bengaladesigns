import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { laVeo, vaEnLaClave } from '../lib/reservaCompartida'
import { claveDeCoche } from '../lib/reservaEnGrupo'
import { cochesMios } from '../lib/cocheMio'
import type { GeneralBooking } from '../lib/readiness'

export interface CocheAjeno {
  /** La fila de `documentos_de_entrada` y la clave de `cuentasEntre` de ese coche. */
  ref: string
  clave: string
  duenoId: string | null
  quienes: string[]
  coche: GeneralBooking
}

/**
 * (V129g §1) ¿Tengo coche YO? «Tiene coche» = alguno en el que voy o que puse; que haya un coche en el viaje no basta.
 * `preguntar`: un coche en el que no voy y del que aún no he contestado («¿Vas en el coche de ERIC?»). `sinCoche`: he dicho que no, y no cuenta como pendiente.
 * CONSULTAS A SUPABASE: ninguna (lee las filas que RESERVAS ya tiene cargadas).
 */
export function useMiCocheDelViaje(): { tengo: boolean; preguntar: CocheAjeno | null; sinCoche: boolean } {
  const route = useRouteStore((s) => s.route)
  const primero = useRouteStore((s) => s.rentalVehicleBooking)
  const otros = useRouteStore((s) => s.otrosCoches)
  const gente = useViajeCompartido((s) => s.gente)
  const tripId = useSyncStore((s) => s.activeTripId)
  const todas = useDocumentosDeEntrada((s) => (s.tripId === tripId ? s.docs : null))
  const docs = todas ?? []
  const yo = gente.find((p) => p.esYo) ?? null
  const propio = route?.answers.coche === 'propio'
  const mios = cochesMios(docs, yo?.id ?? null)
  if (!route) return { tengo: false, preguntar: null, sinCoche: false }
  const hayGrupo = gente.length >= 2 && !propio
  const ajenos: (CocheAjeno & { contestado: boolean })[] = []
  let visto = false
  ;(primero ? [primero, ...otros] : []).forEach((coche, i) => {
    const clave = claveDeCoche(coche, i)
    const ref = coche.id ?? 'coche'
    const datosDe = (id: string) => docs.find((d) => d.tipo === 'coche' && d.refId === ref && d.clave === id)?.datos
    const quienes = gente.filter((p) => vaEnLaClave(route, clave, p.id, datosDe(p.id))).map((p) => p.id)
    if (laVeo({ hayGrupo, yoId: yo?.id ?? null, quienes, puestoPor: coche.puestoPor, soyAdmin: Boolean(yo?.esAdmin) })) visto = true
    else {
      const admin = gente.find((p) => p.esAdmin)?.id ?? null
      const duenoId = coche.puestoPor ?? (admin && quienes.includes(admin) ? admin : (quienes[0] ?? admin))
      ajenos.push({ ref, clave, duenoId, quienes, coche, contestado: Boolean(yo && datosDe(yo.id)?.respuesta?.va === false) })
    }
  })
  const tengo = propio || visto || mios.length > 0
  return { tengo, preguntar: tengo ? null : (ajenos.find((a) => !a.contestado) ?? null), sinCoche: !tengo && ajenos.length > 0 && ajenos.every((a) => a.contestado) }
}
