import { useEffect } from 'react'
import { unaSolaVez } from '../lib/sondeo'
import { useLoSuyo } from '../store/useLoSuyo'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { useRouteStore } from '../store/useRouteStore'
import { tipoDelTramo } from '../lib/espejoDeBilletes'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido } from '../store/useViajeCompartido'

/**
 * Carga (y mantiene al día cada 30 s mientras la app está a la vista) lo de cada uno del viaje abierto: lo mío, quién tiene lo suyo y las entradas de los invitados. Solo en un viaje compartido o,
 * si soy invitado, siempre. Lo usan RESERVAS y las cuentas; varios a la vez comparten el mismo reloj.
 */
let usuarios = 0
let reloj: number | undefined

export function useLoSuyoDelViaje(): void {
  const tripId = useSyncStore((s) => s.activeTripId)
  const gente = useViajeCompartido((s) => s.gente)
  const compartido = gente.length >= 2
  const yo = gente.find((p) => p.esYo) ?? null
  const mio = useLoSuyo((s) => s.mio.vuelo)
  const docsDe = useDocumentosDeEntrada((s) => s.tripId)
  // (V121b §0) El vuelo que una persona invitada puso con la pantalla antigua («Poner el mío») pasa a ser SU vuelo aparte («otro vuelo», V120c) para que se vea. Una sola vez: después se borra de lo antiguo.
  useEffect(() => {
    if (!tripId || !compartido || !yo || yo.esAdmin || !mio || docsDe !== tripId) return
    const route = useRouteStore.getState().route
    if (!route) return
    const en = new Date().toISOString()
    for (const [kind, t] of [['arrival', mio.ida], ['departure', mio.vuelta]] as const) {
      const tipo = tipoDelTramo(kind)
      if (!t?.hora || !tipo) continue
      const { docs, poner } = useDocumentosDeEntrada.getState()
      if (docs.some((d) => d.tipo === tipo && d.refId === kind && d.clave === yo.id)) continue
      poner(tripId, {
        tipo, refId: kind, clave: yo.id, subidoPor: yo.id, para: [], nombre: null, localizador: null, personas: null, codigo: null,
        datos: { respuesta: { va: false, en }, vuelo: { codigo: t.codigo ?? null, hora: t.hora, punto: t.punto ?? null }, otroVuelo: true, numero: t.codigo?.replace(/\s+/g, '').toUpperCase() || null, hora: t.hora, precio: t.precio ?? null, pagadoPor: [yo.id], para: [yo.id], creadoPor: yo.id },
      })
    }
    useLoSuyo.getState().ponerVuelo(null)
  }, [tripId, compartido, yo, mio, docsDe])
  useEffect(() => {
    if (!tripId || !compartido) return undefined
    void useLoSuyo.getState().cargar(tripId)
    usuarios++
    if (usuarios === 1) {
      reloj = window.setInterval(() => {
        // (V26) antes cada 30 s; ahora cada 2 minutos, solo con la app a la vista y una sola vez aunque lo pidan varias pantallas (lib/sondeo.ts)
        if (document.visibilityState === 'visible') void unaSolaVez('lo-suyo', () => useLoSuyo.getState().cargar(useSyncStore.getState().activeTripId), 15_000)
      }, 600_000) // (V36) cada 10 minutos (antes 2)
    }
    return () => {
      usuarios--
      if (usuarios === 0) window.clearInterval(reloj)
    }
  }, [tripId, compartido])
}
