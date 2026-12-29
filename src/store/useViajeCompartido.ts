import { create } from 'zustand'
import { nombresDelViaje } from '../lib/nombresCompletos'
import type { Recomendacion } from '../lib/aplicarRecomendacion'
import { listarRecomendaciones } from '../lib/recomendacionesViaje'
import { supabase } from '../lib/supabaseClient'
import { leerEncuadre, type Encuadre } from '../lib/encuadreFoto'
import { useSyncStore } from './useSyncStore'
import { nombreVisible } from '../lib/nombrePersona'
import { inicialEntre } from '../lib/iniciales'
import { inicialDeNinoSinNombre, repartirColores } from '../lib/ninos'

/**
 * LO SOCIAL DEL VIAJE ABIERTO (cuentas parte 3): quién está en el viaje (el administrador y sus invitados, con el nombre de pila y la foto) y las recomendaciones que hay.
 * El administrador ve todas las pendientes; cada invitado, las suyas. Lo carga `ViajeCompartidoHost` al abrir el viaje y cada poco mientras la app está a la vista.
 * Con las cuentas apagadas no se carga nada y todo queda vacío.
 */
export interface Persona {
  id: string
  nombre: string | null
  /** (V128b §4) Nombre y apellidos reales: PRIVADO, no se pinta; solo para casar los nombres de los papeles. */
  completo?: string
  /** La inicial de su email (solo la letra), para el círculo mientras no tenga nombre. */
  inicial?: string | null
  foto: string | null
  /** El encuadre de su foto (Tanda 10N3, migración 0044); sin él, centrada. */
  encuadre?: Encuadre | null
  esAdmin: boolean
  /** Tanda 10N: Administrador / Puede editar / Solo recomendar. Sin la migración 0036 todo el mundo que no es admin cuenta como «recomendar». */
  permiso?: Permiso
  /** Si esta persona soy yo (lo dice el servidor). */
  esYo?: boolean
  /** (V115b) El sitio «por completar» que ocupa (`'ninguno'`, o null sin contestar; `undefined` sin la migración 0100). */
  personaId?: string | null
  /** (V113u) Persona SIN Jutrip: solo con su nombre (la guarda la ruta, `personasSinJutrip`); no tiene cuenta ni ve el viaje. */
  sinJutrip?: boolean
  /** (V120b) La edad, si la app la sabe (los niños de «¿Con quién viajas?»). */
  edad?: number
  /** (V130j) La edad sale de «¿Quién es?»: no se enseñan los años. */
  sinEdad?: boolean
  /** (V130b) Niño o niña, si se sabe (el color de su círculo). */
  genero?: 'm' | 'f'
  /** (V120b §6) «Va sin la app»: no se le pide que se una. */
  sinApp?: boolean
  /** (V113u) Salió de «¿Con quién viajas?» y aún no tiene nombre puesto. */
  porCompletar?: boolean
  /** (V113z) Nombre genérico sin cambiar («Persona 3»): lleva el lápiz. */
  generica?: boolean
  /** (V113z) Cuándo se le puso nombre (orden de «POR COMPLETAR»). */
  nombrada?: number
  /** (V113u) La línea gris de una persona por completar. */
  linea?: string | null
}

export type Permiso = 'admin' | 'editar' | 'recomendar'

interface ViajeCompartidoState {
  tripId: string | null
  /** (V113u) TODAS las personas del viaje: las de Jutrip (del servidor) y, detrás, las que no usan Jutrip (de la ruta). Quien lee `gente` ya las cuenta. */
  gente: Persona[]
  /** (V113u) Solo las que vienen del servidor (con cuenta). */
  gentePura: Persona[]
  /** (V113u) Solo las de la ruta (sin cuenta). */
  sinJutrip: Persona[]
  recomendaciones: Recomendacion[]
  cargar: (tripId: string | null) => Promise<void>
  poner: (datos: { tripId?: string | null; gente?: Persona[]; recomendaciones?: Recomendacion[] }) => void
  /** (V113u) Cambian las personas sin Jutrip de la ruta. */
  ponerSinJutrip: (lista: Persona[]) => void
}

/** (V113u) Con Jutrip primero; las sin Jutrip detrás (y nunca repetidas). */
// (V120b §1) `gente` es lo que se ENSEÑA: los nombres, en mayúsculas (lo guardado, tal cual, sigue en `gentePura` y en la ruta).
const juntar = (pura: Persona[], sin: Persona[]): Persona[] => {
  const todas = [...pura, ...sin.filter((x) => !pura.some((p) => p.id === x.id))].map((p) => (p.nombre ? { ...p, nombre: nombreVisible(p.nombre) } : p))
  // (V130g §1) El color de cada cara se reparte aquí, con la lista entera.
  repartirColores(todas)
  return todas
}

export const useViajeCompartido = create<ViajeCompartidoState>((set, get) => ({
  tripId: null,
  gente: [],
  gentePura: [],
  sinJutrip: [],
  recomendaciones: [],
  cargar: async (tripId) => {
    if (!tripId || !supabase) {
      set({ tripId, gentePura: [], gente: juntar([], get().sinJutrip), recomendaciones: [] })
      return
    }
    const [pedida, recomendaciones] = await Promise.all([gentePorRpc(tripId), listarRecomendaciones(tripId)])
    // (Si mientras tanto se abrió otro viaje, esta respuesta ya no vale.)
    if (useSyncStore.getState().activeTripId !== tripId) return
    // (V115b) Si la pregunta falla (sin red, sesión renovándose) NO se vacía la lista: se queda la de antes y se vuelve a probar dos veces (a los 4 y a los 8 s), no en bucle.
    if (pedida === null) {
      const van = reintentos.get(tripId) ?? 0
      if (van < 2) {
        reintentos.set(tripId, van + 1)
        setTimeout(() => void get().cargar(tripId), 4000 * (van + 1))
      }
      return
    }
    reintentos.delete(tripId)
    const completos = await nombresDelViaje(tripId, pedida.map((p) => p.id))
    if (useSyncStore.getState().activeTripId !== tripId) return
    const gente = pedida.map((p) => (completos[p.id] ? { ...p, completo: completos[p.id] } : p))
    // (V36) Si lo que llega es IGUAL a lo que ya hay (lo normal en cada recarga de respaldo), no se cambia nada: antes cada recarga ponía listas nuevas y despertaba a todo lo que mira a la gente (cuentas del viaje, reservas privadas, guardado de la ruta…).
    const ahora = get()
    if (ahora.tripId === tripId && JSON.stringify(ahora.gentePura) === JSON.stringify(gente) && JSON.stringify(ahora.recomendaciones) === JSON.stringify(recomendaciones)) return
    set({ tripId, gentePura: gente, gente: juntar(gente, ahora.sinJutrip), recomendaciones })
  },
  poner: (datos) =>
    set((s) => {
      const gentePura = datos.gente ?? s.gentePura
      return { ...s, ...datos, gentePura, gente: juntar(gentePura, s.sinJutrip), tripId: datos.tripId ?? s.tripId }
    }),
  ponerSinJutrip: (lista) => set((s) => ({ sinJutrip: lista, gente: juntar(s.gentePura, lista) })),
}))

const reintentos = new Map<string, number>()

async function gentePorRpc(tripId: string): Promise<Persona[] | null> {
  try {
    const { data, error } = await supabase!.rpc('gente_del_viaje', { p_trip: tripId })
    if (error || !Array.isArray(data)) return null
    return (data as { id: string; nombre: string | null; inicial?: string | null; foto: string | null; encuadre?: unknown; es_admin: boolean; permiso?: string | null; es_yo?: boolean; persona_id?: string | null }[]).map((p) => ({
      id: p.id,
      nombre: p.nombre,
      inicial: p.inicial ?? null,
      foto: p.foto,
      encuadre: leerEncuadre(p.encuadre),
      esAdmin: p.es_admin,
      permiso: p.es_admin ? 'admin' : p.permiso === 'editar' ? 'editar' : 'recomendar',
      esYo: p.es_yo === true,
      ...('persona_id' in p ? { personaId: p.persona_id ?? null } : {}),
    }))
  } catch {
    return null
  }
}

/** El nombre que se enseña: el de pila, o '' mientras no se haya puesto uno (las pantallas no inventan «Viajero»: «Enviar», «Te recomiendan…»). */
// (Tanda 10N5) Siempre con la primera letra de cada palabra en mayúscula («VIAJES» → «Viajes»): solo al enseñarlo, el nombre se guarda como lo escribió la persona.
export const nombreDe = (p: Pick<Persona, 'nombre'> | null | undefined): string => nombreVisible(p?.nombre)

/** La inicial para el círculo cuando no hay foto: la del nombre o, sin nombre, la de su email. */
// (V120b §3) Si dos personas del viaje empiezan por la misma letra, dos letras («LE» / «LU»).
export const inicialDe = (p: (Pick<Persona, 'nombre' | 'inicial'> & { id?: string }) | null | undefined): string => {
  const nombre = nombreDe(p)
  if (!nombre) return (p?.inicial?.trim()?.[0] ?? '·').toUpperCase()
  const { gente } = useViajeCompartido.getState()
  return inicialDeNinoSinNombre({ id: p?.id, nombre }, gente) ?? inicialEntre(nombre, gente.map((x) => x.nombre))
}

// Solo desarrollo: window.__viaje.getState().poner({ gente: [...] }) para probar las pantallas sin servidor.
if (import.meta.env.DEV && typeof window !== 'undefined') (window as unknown as { __viaje: typeof useViajeCompartido }).__viaje = useViajeCompartido
