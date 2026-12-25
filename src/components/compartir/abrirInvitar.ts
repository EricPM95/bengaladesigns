import type { Route } from '../../lib/types'
import { paseConPlazas, paseYaSabido } from '../../lib/codigosDeInvitacion'
import { pedirPermisoUnaVez } from '../../lib/permisoAvisos'
import { usePagoStore } from '../../store/usePagoStore'
import { usePedirNombre } from '../../store/usePedirNombre'

/**
 * (V119a §1) Abre SIEMPRE la hoja de siempre del enlace y el código (`HojaInvitar`); compartir o copiar se hace desde ella y nada la vuelve a abrir.
 *   · `personaId`: la de [Invitar] de una fila (quien entre ocupa su sitio); sin él, la general («¿Quién eres en este viaje?»).
 *   · `desdePersonas`: la abre «Personas del viaje»; va por encima de ella y sin su enlace de abajo.
 */
export async function abrirHojaInvitar(route: Route, tripId: string | null, { personaId, desdePersonas = false }: { personaId?: string; desdePersonas?: boolean } = {}): Promise<void> {
  // La ventana del móvil que pide permiso para los avisos sale AQUÍ, una sola vez en la vida, en este mismo toque.
  void pedirPermisoUnaVez()
  // Quien entró con el email y no tiene nombre: «¿Cómo te llamas?», una sola vez, antes de compartir.
  await usePedirNombre.getState().pedir()
  // (V123b §2) La hoja se abre AL MOMENTO: si el pase aún no se sabe, sale con el hueco del código y se completa al llegar.
  const abrir = (pase: Awaited<ReturnType<typeof paseConPlazas>>, buscandoPase: boolean) =>
    usePagoStore.getState().abrir({ tipo: 'invitar', modo: pase ? 'pase' : 'viaje', destino: route.destination, tripId, pase, buscandoPase, ...(personaId ? { personaId } : {}), ...(desdePersonas ? { desdePersonas } : {}) })
  const sabido = paseYaSabido(route.destination)
  if (sabido !== undefined) return abrir(sabido, false)
  abrir(null, true)
  const pase = await paseConPlazas(route.destination)
  const hoja = usePagoStore.getState().hoja
  // (Si mientras tanto se cerró la hoja, no se vuelve a abrir.)
  if (hoja?.tipo === 'invitar' && hoja.buscandoPase && hoja.personaId === personaId) abrir(pase, false)
}
