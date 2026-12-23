/**
 * (V113u) PERSONAS DEL VIAJE: CON JUTRIP Y SIN JUTRIP.
 * Todos son personas normales, tengan la edad que tengan. Quien no va a usar Jutrip (niños, personas mayores) se añade SOLO CON SU NOMBRE: no ve el viaje, pero sus billetes y entradas llevan su nombre
 * y TODO el viaje los ve y los puede subir o cambiar. Las personas viven en la ruta (`route.personasSinJutrip`, con el resto de lo que escribe el viajero: no hace falta migración ni tabla nueva)
 * y `useViajeCompartido.gente` las junta con las del servidor, así que las ve toda la app (billetes, entradas, cuentas) sin tocar nada más. Existen aunque el viaje no se haya compartido.
 * Sin consultas nuevas a Supabase: la ruta ya se guarda y se sincroniza como siempre.
 */
import { useRouteStore } from '../store/useRouteStore'
import { useSyncStore } from '../store/useSyncStore'
import { useViajeCompartido, type Persona } from '../store/useViajeCompartido'
import { useDocumentosDeEntrada } from '../store/useDocumentosDeEntrada'
import { esInvitadoAhora } from '../hooks/useModoInvitado'
import { nombreVisible } from './nombrePersona'
import type { PersonaSinJutrip, QuestionnaireAnswers, Route } from './types'

const nuevoId = (): string => globalThis.crypto?.randomUUID?.() ?? `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`

/** Una persona sin Jutrip tal como la ve el resto de la app (sin foto, sin permiso: «solo recomendar»). */
export const comoPersona = (p: PersonaSinJutrip): Persona => ({
  id: p.id,
  nombre: p.nombre,
  inicial: p.nombre.trim()[0]?.toUpperCase() ?? null,
  foto: null,
  esAdmin: false,
  permiso: 'recomendar',
  sinJutrip: true,
  // (V113z) Todas las personas de la ruta están en «POR COMPLETAR» (renombrar no las mueve) hasta que entran con su cuenta.
  porCompletar: true,
  generica: p.generica ?? (p.porCompletar === true && Boolean(p.linea)),
  nombrada: p.nombrada,
  linea: null,
})

/**
 * (V113z) El orden de «POR COMPLETAR»: primero las que ya tienen nombre (renombradas o añadidas con su nombre, en el orden en que se nombraron), después las genéricas («Persona 3», «Adulto 2»…) en su orden.
 * Renombrar a una genérica la pasa al final de las nombradas, pero NUNCA a otra parte.
 */
export function ordenarPorCompletar<T extends { generica?: boolean; nombrada?: number }>(lista: readonly T[]): T[] {
  return lista
    .map((p, i) => ({ p, i }))
    .sort((a, b) => Number(Boolean(a.p.generica)) - Number(Boolean(b.p.generica)) || (a.p.generica ? 0 : (a.p.nombrada ?? 0) - (b.p.nombrada ?? 0)) || a.i - b.i)
    .map((x) => x.p)
}

export const sinJutripDe = (route: Route | null | undefined): PersonaSinJutrip[] => route?.personasSinJutrip ?? []

/** ¿Esta persona es de las que no usan Jutrip? (para no guardar su id como si fuera una cuenta). */
export const esSinJutrip = (id: string | null | undefined): boolean => Boolean(id) && useViajeCompartido.getState().sinJutrip.some((p) => p.id === id)

/**
 * ATAJO A. Las personas que salen de «¿Con quién viajas?» (familia: 2 adultos y 1 niño → «Adulto 2» y «Niño (6 años)»; amigos: N → «Persona 2»…). Yo soy la primera; las demás, «por completar».
 * Solo no añade a nadie; en pareja, «Persona 2».
 */
export function personasPorCompletar(answers: Partial<Pick<QuestionnaireAnswers, 'companion' | 'companionAdults' | 'companionChildrenAges' | 'companionGroupSize'>> | null | undefined): PersonaSinJutrip[] {
  if (!answers) return []
  const salida: PersonaSinJutrip[] = []
  if (answers.companion === 'family') {
    const adultos = Math.max(1, answers.companionAdults ?? 1)
    for (let n = 2; n <= adultos; n++) salida.push({ id: nuevoId(), nombre: `Adulto ${n}`, porCompletar: true, generica: true })
    for (const edad of answers.companionChildrenAges ?? []) salida.push({ id: nuevoId(), nombre: `Niño (${edad} ${edad === 1 ? 'año' : 'años'})`, porCompletar: true, generica: true })
  } else if (answers.companion === 'couple') {
    // (V113z) En pareja también sale «Persona 2» en POR COMPLETAR. Viajando solo, nadie.
    salida.push({ id: nuevoId(), nombre: 'Persona 2', porCompletar: true, generica: true })
  } else if (answers.companion === 'group') {
    const total = Math.max(1, answers.companionGroupSize ?? 1)
    for (let n = 2; n <= total; n++) salida.push({ id: nuevoId(), nombre: `Persona ${n}`, porCompletar: true, generica: true })
  }
  return salida
}

/** Al crear el viaje (nuestra ruta y «la hago yo»): las personas de «¿Con quién viajas?» pasan a la ruta como «por completar». */
export function conPersonasDelViaje(route: Route, answers: Parameters<typeof personasPorCompletar>[0]): Route {
  const lista = personasPorCompletar(answers)
  return lista.length > 0 ? { ...route, personasSinJutrip: lista } : route
}

const cambiar = (fn: (lista: PersonaSinJutrip[]) => PersonaSinJutrip[]): void => {
  useRouteStore.setState((s) => (s.route ? { route: { ...s.route, personasSinJutrip: fn(sinJutripDe(s.route)) } } : s))
}

/** «Añadir solo su nombre». Devuelve la persona nueva (o null si el nombre está vacío). */
export function anadirSoloNombre(nombre: string): PersonaSinJutrip | null {
  const limpio = nombreVisible(nombre.trim().replace(/\s+/g, ' '))
  if (!limpio) return null
  const nueva: PersonaSinJutrip = { id: nuevoId(), nombre: limpio, nombrada: Date.now() }
  cambiar((l) => [...l, nueva])
  return nueva
}

/** Atajo B: varias a la vez (Alicia, Leo), sin repetir nombres que ya están. Devuelve las que se añadieron. */
export function anadirVariasSoloNombre(nombres: string[]): PersonaSinJutrip[] {
  const hechas: PersonaSinJutrip[] = []
  const ya = (n: string) => useViajeCompartido.getState().gente.some((p) => (p.nombre ?? '').trim().toLowerCase() === n.toLowerCase()) || hechas.some((h) => h.nombre.toLowerCase() === n.toLowerCase())
  for (const crudo of nombres) {
    const limpio = nombreVisible(crudo.trim().replace(/\s+/g, ' '))
    if (!limpio || ya(limpio)) continue
    hechas.push({ id: nuevoId(), nombre: limpio, nombrada: Date.now() + hechas.length })
  }
  if (hechas.length > 0) cambiar((l) => [...l, ...hechas])
  return hechas
}

/** [Renombrar]: la persona se queda en «POR COMPLETAR» (nunca cambia de sitio por renombrar) con su nombre; sale tras las ya nombradas. */
export function renombrarSinJutrip(id: string, nombre: string): void {
  const limpio = nombreVisible(nombre.trim().replace(/\s+/g, ' '))
  if (!limpio) return
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, nombre: limpio, generica: false, nombrada: Date.now(), linea: null } : p)))
}

export function quitarSinJutrip(id: string): void {
  cambiar((l) => l.filter((p) => p.id !== id))
}

/** [Invitar]: queda apuntado que esta persona está invitada; al entrar alguien nuevo con su cuenta, ocupa su sitio. */
export function marcarInvitada(id: string): void {
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, invitada: Date.now() } : p)))
}

const cambiaId = (ids: string[] | null | undefined, de: string, a: string): string[] | null | undefined => (ids?.includes(de) ? Array.from(new Set(ids.map((x) => (x === de ? a : x)))) : ids)

/**
 * Alguien con cuenta entra y era una persona sin Jutrip (invitada): pasa a «CON JUTRIP» con SU nombre y se lleva sus billetes y entradas.
 * Cambia su id por el de la cuenta en: la lista de la ruta, las reservas (`paraQuien`, `pagadoPor`), las cuentas (`cuentasEntre`, `pagadoPorDe`) y los documentos compartidos (cada fila se vuelve a guardar con su clave nueva).
 * Solo lo hace el dueño del viaje (quien puede escribir la ruta). Sin consultas nuevas: reutiliza las subidas de siempre de los documentos (1 `upsert` y 1 `delete` por documento, ≈ 5 KB cada uno, una sola vez).
 */
export function unirPersona(falsoId: string, realId: string): void {
  const tripId = useSyncStore.getState().activeTripId
  const store = useDocumentosDeEntrada.getState()
  if (tripId) {
    store.cargar(tripId)
    const docs = useDocumentosDeEntrada.getState().tripId === tripId ? useDocumentosDeEntrada.getState().docs : []
    for (const d of docs.filter((x) => x.clave === falsoId || x.para.includes(falsoId))) {
      if (d.clave === falsoId) {
        store.quitar(tripId, { tipo: d.tipo, refId: d.refId, clave: falsoId })
        store.poner(tripId, { ...d, clave: realId, para: (cambiaId(d.para, falsoId, realId) as string[]) ?? [] })
      } else store.cambiarPara(tripId, d.tipo, d.refId, (cambiaId(d.para, falsoId, realId) as string[]) ?? [])
    }
  }
  useRouteStore.setState((s) => {
    if (!s.route) return s
    const mapa = (m: Record<string, string[]> | undefined) => (m ? Object.fromEntries(Object.entries(m).map(([k, v]) => [k, (cambiaId(v, falsoId, realId) as string[]) ?? v])) : m)
    return {
      route: { ...s.route, personasSinJutrip: sinJutripDe(s.route).filter((p) => p.id !== falsoId), cuentasEntre: mapa(s.route.cuentasEntre), pagadoPorDe: mapa(s.route.pagadoPorDe) },
      reservations: s.reservations.map((r) => ({ ...r, paraQuien: (cambiaId(r.paraQuien, falsoId, realId) as string[] | null | undefined) ?? r.paraQuien, pagadoPor: (cambiaId(r.pagadoPor, falsoId, realId) as string[] | null | undefined) ?? r.pagadoPor })),
    }
  })
}

let iniciado = false
/** Se llama una vez al arrancar: mantiene `gente` al día con la ruta y junta a quien entra con la persona sin Jutrip que se invitó. */
export function iniciarPersonasSinJutrip(): void {
  if (iniciado) return
  iniciado = true
  let ultima: PersonaSinJutrip[] | undefined
  const aplicar = () => {
    const lista = sinJutripDe(useRouteStore.getState().route)
    if (lista === ultima) return
    ultima = lista
    useViajeCompartido.getState().ponerSinJutrip(lista.map(comoPersona))
  }
  useRouteStore.subscribe(aplicar)
  aplicar()
  // Quién había en el servidor la última vez (para ver quién entra nuevo).
  let conocidos: Set<string> | null = null
  let viaje: string | null = null
  useViajeCompartido.subscribe((s) => {
    if (s.tripId !== viaje) {
      viaje = s.tripId
      conocidos = null
    }
    if (s.gentePura.length === 0) return
    const ids = new Set(s.gentePura.map((p) => p.id))
    if (conocidos) {
      const nuevos = [...ids].filter((id) => !conocidos!.has(id))
      if (nuevos.length > 0 && !esInvitadoAhora()) {
        const pendientes = sinJutripDe(useRouteStore.getState().route)
          .filter((p) => p.invitada)
          .sort((a, b) => (a.invitada as number) - (b.invitada as number))
        // (V114a, Eric) NUNCA emparejar por orden: con varias personas esperando o varias entradas a la vez no se sabe quién es quién. Solo el caso sin dudas (UNA persona invitada y UNA cuenta nueva) se une solo; la pregunta «¿Eres Marta?» para el resto queda pendiente (ver INFORME_V114a).
        if (pendientes.length === 1 && nuevos.length === 1) unirPersona(pendientes[0].id, nuevos[0])
      }
    }
    conocidos = ids
  })
}
