import type { Route } from '../../lib/types'
import { misPases } from '../../lib/pagoPase'
import { pedirPermisoUnaVez } from '../../lib/permisoAvisos'
import { usePagoStore } from '../../store/usePagoStore'
import { usePedirNombre } from '../../store/usePedirNombre'

/** El Pase Dúo o Grupo de este destino con plazas libres (el invitado entra con su plaza), o null. CADA CUÁNTO: al abrir la hoja de invitar. CUÁNTO BAJA: mis pases (< 2 KB). */
async function paseConPlazas(destino: string) {
  const pases = await misPases()
  return pases.find((p) => p.estado === 'activo' && p.es_mio && p.tipo !== 'uno' && p.destino.toLowerCase() === destino.toLowerCase() && p.usos_usados < p.usos_max) ?? null
}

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
  const pase = await paseConPlazas(route.destination)
  usePagoStore.getState().abrir({ tipo: 'invitar', modo: pase ? 'pase' : 'viaje', destino: route.destination, tripId, pase, ...(personaId ? { personaId } : {}), ...(desdePersonas ? { desdePersonas } : {}) })
}
