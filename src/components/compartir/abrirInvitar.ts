import type { Route } from '../../lib/types'
import { misPases } from '../../lib/pagoPase'
import { pedirPermisoUnaVez } from '../../lib/permisoAvisos'
import { usePagoStore } from '../../store/usePagoStore'
import { usePedirNombre } from '../../store/usePedirNombre'
import { compartirEnlace } from '../../lib/compartirEnlace'
import { avisarFallo } from '../../lib/avisoDeFallo'
import { cargarDestinosCurados } from '../../lib/destinosCurados'
import { enlaceDeInvitacion, invitacionDePersona, invitacionDelViaje, PLAZAS_SIN_PASE, textoDeInvitar } from '../../lib/invitaciones'

/** El Pase Dúo o Grupo de este destino con plazas libres (el invitado entra con su plaza), o null. */
async function paseConPlazas(destino: string) {
  const pases = await misPases()
  return pases.find((p) => p.estado === 'activo' && p.es_mio && p.tipo !== 'uno' && p.destino.toLowerCase() === destino.toLowerCase() && p.usos_usados < p.usos_max) ?? null
}

/** La bandera sale de los destinos curados (una petición por carga, ya hecha al abrir la app). */
const isoDe = async (destino: string): Promise<string | null> => (await cargarDestinosCurados()).find((d) => d.nombre.toLowerCase() === destino.toLowerCase())?.iso ?? null

interface Preparada {
  codigo: string | null
  error: string | null
  opciones: { passId: string } | { usos: number }
  texto: string
}
const preparadas = new Map<string, { hasta: number; p: Promise<Preparada> }>()

/**
 * (V116a §4) Lo que hace falta para compartir, pedido YA al abrir «Personas del viaje»: el móvil solo deja abrir «Compartir» si sale poco después del toque.
 * CADA CUÁNTO: al abrir esa hoja el administrador (y se reutiliza 60 s). CUÁNTO BAJA: sus pases y las invitaciones del viaje (< 3 KB).
 */
export function prepararInvitar(route: Route, tripId: string): Promise<Preparada> {
  const ya = preparadas.get(tripId)
  if (ya && ya.hasta > Date.now()) return ya.p
  const p = (async (): Promise<Preparada> => {
    const [pase, iso] = await Promise.all([paseConPlazas(route.destination), isoDe(route.destination)])
    const opciones = pase ? { passId: pase.id } : { usos: PLAZAS_SIN_PASE }
    const general = pase?.invitacion?.codigo ? { invitacion: { codigo: pase.invitacion.codigo }, error: null } : await invitacionDelViaje(tripId, opciones)
    return { codigo: general.invitacion?.codigo ?? null, error: general.error, opciones, texto: textoDeInvitar(route.destination, iso) }
  })()
  preparadas.set(tripId, { hasta: Date.now() + 60_000, p })
  void p.then((r) => !r.codigo && preparadas.delete(tripId)).catch(() => preparadas.delete(tripId))
  return p
}

/**
 * (V116a §4) [Invitar] abre DIRECTAMENTE el «Compartir» del móvil, con el enlace (el general o el de esa persona) y el texto ya escrito: nunca una pantalla intermedia.
 * Si el móvil no lo tiene, se copia; solo si tampoco se puede copiar sale la hoja del enlace y el código (para no dejar un botón que no hace nada).
 */
export async function invitarCompartiendo(route: Route, tripId: string, personaId?: string): Promise<void> {
  await usePedirNombre.getState().pedir()
  const prep = await prepararInvitar(route, tripId)
  const r = personaId ? await invitacionDePersona(tripId, personaId, prep.opciones) : null
  const codigo = r ? (r.invitacion?.codigo ?? null) : prep.codigo
  if (!codigo) return avisarFallo((r ? r.error : prep.error) ?? 'No se ha podido crear el enlace. Inténtalo de nuevo.')
  const fin = await compartirEnlace({ titulo: `Mi viaje a ${route.destination}`, texto: prep.texto, url: enlaceDeInvitacion(window.location.origin, codigo) })
  if (fin === 'copiado') avisarFallo('Enlace copiado')
  else if (fin === 'error') await abrirHojaInvitar(route, tripId, personaId)
  // El permiso de los avisos, una sola vez en la vida, después de compartir (antes le quitaría el toque a «Compartir»).
  void pedirPermisoUnaVez()
}

/**
 * Abre la hoja de invitar al viaje (el administrador). Con un Pase Dúo o Grupo de este destino con plazas, la hoja del pase (el invitado entra con su plaza); si no, la de compartir el viaje.
 * La usa [Compartir] de la tarjeta de RUTA.
 */
export async function abrirHojaInvitar(route: Route, tripId: string, personaId?: string): Promise<void> {
  // La ventana del móvil que pide permiso para los avisos sale AQUÍ, una sola vez en la vida, en este mismo toque.
  void pedirPermisoUnaVez()
  // Quien entró con el email y no tiene nombre: «¿Cómo te llamas?», una sola vez, antes de compartir.
  await usePedirNombre.getState().pedir()
  const pase = await paseConPlazas(route.destination)
  usePagoStore.getState().abrir({ tipo: 'invitar', modo: pase ? 'pase' : 'viaje', destino: route.destination, tripId, pase, ...(personaId ? { personaId } : {}) })
}
