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
import { unionesDe, type Union } from './quienOcupa'
import { esDeNino, generoDeNombre, ponerTurnosGuardados, sinEdadEnElNombre, sinRepetirNinos, turnosDeColor } from './ninos'
import type { PersonaSinJutrip, QuestionnaireAnswers, Route } from './types'

const nuevoId = (): string => globalThis.crypto?.randomUUID?.() ?? `00000000-0000-4000-8000-${Date.now().toString(16).padStart(12, '0').slice(-12)}`

/** La edad guardada o, en viajes de antes, la que dice su nombre («Niño (6 años)»). */
export const edadDe = (p: Pick<PersonaSinJutrip, 'edad' | 'nombre'>): number | undefined => {
  if (p.edad !== undefined) return p.edad
  const m = /^niñ[oa] \((\d+) años?\)$/i.exec((p.nombre ?? '').trim())
  return m ? Number(m[1]) : undefined
}
/** (V120b §6) Los menores de 15 salen ya «Va sin la app»; a partir de ahí, solo si se marca. */
export const vaSinApp = (p: Pick<PersonaSinJutrip, 'sinApp' | 'edad' | 'nombre'>): boolean => p.sinApp ?? (edadDe(p) ?? 99) < 15

/** Una persona sin Jutrip tal como la ve el resto de la app (sin foto, sin permiso: «solo recomendar»). */
export const comoPersona = (p: PersonaSinJutrip): Persona => ({
  id: p.id,
  nombre: sinEdadEnElNombre(p.nombre),
  completo: p.completo,
  edad: edadDe(p),
  sinEdad: p.sinEdad,
  genero: p.genero ?? generoDeNombre(p.nombre),
  sinApp: vaSinApp(p),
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
 * ATAJO A. Las personas que salen de «¿Con quién viajas?» (familia: 2 adultos y 1 niño → «Adulto 2» y «Niño»; amigos: N → «Persona 2»…). Yo soy la primera; las demás, «por completar».
 * Solo no añade a nadie; en pareja, «Persona 2».
 */
export function personasPorCompletar(answers: Partial<Pick<QuestionnaireAnswers, 'companion' | 'companionAdults' | 'companionChildrenAges' | 'companionGroupSize'>> | null | undefined): PersonaSinJutrip[] {
  if (!answers) return []
  const salida: PersonaSinJutrip[] = []
  if (answers.companion === 'family') {
    const adultos = Math.max(1, answers.companionAdults ?? 1)
    for (let n = 2; n <= adultos; n++) salida.push({ id: nuevoId(), nombre: `Adulto ${n}`, porCompletar: true, generica: true })
    ;(answers.companionChildrenAges ?? []).forEach((edad, i) => salida.push({ id: nuevoId(), nombre: i === 0 ? 'Niño' : `Niño ${i + 1}`, porCompletar: true, generica: true, edad, sinApp: edad < 15 }))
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
export function anadirSoloNombre(nombre: string, edad?: number): PersonaSinJutrip | null {
  const limpio = nombreVisible(nombre.trim().replace(/\s+/g, ' '))
  if (!limpio) return null
  const nueva: PersonaSinJutrip = { id: nuevoId(), nombre: limpio, nombrada: Date.now(), ...(edad !== undefined ? { edad, sinApp: true } : {}) }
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

/** «Cómo lo llamáis»: la persona se queda en «POR COMPLETAR» (nunca cambia de sitio por renombrar) con su nombre; sale tras las ya nombradas. */
export function renombrarSinJutrip(id: string, nombre: string): void {
  const limpio = nombreVisible(nombre.trim().replace(/\s+/g, ' '))
  if (!limpio) return
  // (V130b) Si era «Niña (5 años)», al ponerle su nombre sigue siendo niña (su círculo sigue rosa).
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, edad: edadDe(p), genero: generoDeNombre(limpio) ?? p.genero ?? generoDeNombre(p.nombre), nombre: limpio, generica: false, nombrada: Date.now(), linea: null } : p)))
}

export function ponerNombreCompleto(id: string, completo: string): void {
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, completo: completo.trim().replace(/\s+/g, ' ') || undefined } : p)))
}

/** (V130j §2) «¿Quién es?». */
export type QuienEs = 'adulto' | 'nino' | 'bebe'
export const quienEs = (p: { edad?: number; nombre?: string | null }): QuienEs => (p.edad != null && p.edad < 2 ? 'bebe' : esDeNino(p) ? 'nino' : 'adulto')
/** Sin pedir la edad: si ya es lo que se elige, no se toca (un niño con su edad la conserva); si cambia, se guarda una edad de su grupo (bebé 1, niño 10, adulto 18) marcada como «sin edad». */
export function ponerQuienEs(id: string, quien: QuienEs): void {
  cambiar((l) => l.map((p) => (p.id !== id || quienEs({ edad: edadDe(p), nombre: p.nombre }) === quien ? p : { ...p, edad: quien === 'bebe' ? 1 : quien === 'nino' ? 10 : 18, sinEdad: true, sinApp: quien === 'adulto' ? undefined : true, invitada: quien === 'adulto' ? p.invitada : undefined })))
}

export function quitarSinJutrip(id: string): void {
  cambiar((l) => l.filter((p) => p.id !== id))
}

/** (V120b §6; vuelve en la V130f) [Va sin la app]: se deja de pedir que se una; sus billetes y entradas los llevan los demás. */
export function marcarSinApp(id: string): void {
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, edad: edadDe(p), sinApp: true, invitada: undefined } : p)))
}

/** [Invitar]: queda apuntado que esta persona está invitada; al entrar alguien nuevo con su cuenta, ocupa su sitio. */
export function marcarInvitada(id: string): void {
  cambiar((l) => l.map((p) => (p.id === id ? { ...p, invitada: Date.now(), edad: edadDe(p), sinApp: false } : p)))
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
      route: { ...s.route, personasSinJutrip: sinJutripDe(s.route).filter((p) => p.id !== falsoId), miembrosColocados: Array.from(new Set([...(s.route.miembrosColocados ?? []), realId])), cuentasEntre: mapa(s.route.cuentasEntre), pagadoPorDe: mapa(s.route.pagadoPorDe), antesDeEntrar: mapa(s.route.antesDeEntrar), genteDeLasCuentas: cambiaId(s.route.genteDeLasCuentas, falsoId, realId) ?? undefined, pagoCompartido: s.route.pagoCompartido?.map((g) => cambiaId(g, falsoId, realId) as string[]), enMiCuenta: s.route.enMiCuenta ? Object.fromEntries(Object.entries(s.route.enMiCuenta).map(([k, v]) => [k, v === falsoId ? realId : v])) : undefined },
      reservations: s.reservations.map((r) => ({ ...r, paraQuien: (cambiaId(r.paraQuien, falsoId, realId) as string[] | null | undefined) ?? r.paraQuien, pagadoPor: (cambiaId(r.pagadoPor, falsoId, realId) as string[] | null | undefined) ?? r.pagadoPor })),
    }
  })
}

let iniciado = false

/** Las uniones de AHORA (quién de los que han entrado ocupa qué sitio), con lo que este móvil sabe. */
function unionesDeAhora(): Union[] {
  const { route } = useRouteStore.getState()
  const miembros = useViajeCompartido.getState().gentePura.filter((p) => !p.esAdmin).map((p) => ({ id: p.id, personaId: p.personaId }))
  const personas = sinJutripDe(route)
  if (miembros.length === 0 || personas.length === 0) return []
  return unionesDe(miembros, personas, route?.miembrosColocados ?? [])
}

/** ¿La ruta abierta es la del viaje cuya gente tenemos? (al cambiar de viaje, la ruta puede tardar un momento en llegar). */
function rutaDeLaGente(tripId: string): boolean {
  const { activeTripId, savedTrips } = useSyncStore.getState()
  const guardado = savedTrips?.find((v) => v.id === tripId)
  return activeTripId === tripId && (!guardado || guardado.route.id === useRouteStore.getState().route?.id)
}

let juntando = false
/**
 * (V115b §1) SOLO EL ADMINISTRADOR (quien guarda la ruta): pasa a cada persona que ha entrado las cosas de su sitio y lo quita de «POR COMPLETAR». No depende de haber visto entrar a nadie:
 * vale al abrir la app días después. Si hay alguien sin colocar, antes pide los billetes del viaje (una vez; solo sellos y lo nuevo, ≈ 3 KB) para pasarlos a su cuenta.
 */
async function juntarALosQueHanEntrado(): Promise<void> {
  if (juntando) return
  const { tripId, gentePura } = useViajeCompartido.getState()
  if (!tripId || esInvitadoAhora() || !gentePura.some((p) => p.esYo && p.esAdmin) || !rutaDeLaGente(tripId)) return
  if (unionesDeAhora().length === 0) return
  juntando = true
  try {
    useDocumentosDeEntrada.getState().cargar(tripId)
    await useDocumentosDeEntrada.getState().sincronizar(tripId).catch(() => undefined)
    if (useViajeCompartido.getState().tripId !== tripId || !rutaDeLaGente(tripId)) return
    for (const u of unionesDeAhora()) unirPersona(u.persona, u.miembro)
  } finally {
    juntando = false
  }
}

/** Se llama una vez al arrancar: mantiene `gente` al día con la ruta y junta a quien entra con su sitio. */
export function iniciarPersonasSinJutrip(): void {
  if (iniciado) return
  iniciado = true
  let ultima = ''
  const aplicar = () => {
    // Quien ya ha entrado no sale en «POR COMPLETAR» en ningún móvil, aunque el administrador aún no lo haya guardado.
    const ocupadas = new Set(unionesDeAhora().map((u) => u.persona))
    const route = useRouteStore.getState().route
    const lista = sinRepetirNinos(sinJutripDe(route).filter((p) => !ocupadas.has(p.id)).map((p) => ({ ...p, edad: edadDe(p), nombre: sinEdadEnElNombre(p.nombre) })))
    ponerTurnosGuardados(route?.turnosDeColor)
    const firma = JSON.stringify([lista, route?.turnosDeColor ?? null])
    if (firma !== ultima) {
      ultima = firma
      useViajeCompartido.getState().ponerSinJutrip(lista.map(comoPersona))
    }
    guardarTurnos()
    quitarEdades()
  }
  /** (V130m) Los viajes de antes: «Niño (4 años)» se guarda «Niño», con su edad aparte (una vez; sin consultas). */
  const quitarEdades = () => {
    const lista = sinJutripDe(useRouteStore.getState().route)
    if (esInvitadoAhora() || !lista.some((p) => sinEdadEnElNombre(p.nombre) !== p.nombre)) return
    cambiar(() => sinRepetirNinos(lista.map((p) => ({ ...p, edad: edadDe(p), nombre: sinEdadEnElNombre(p.nombre) }))))
  }
  /** (V130g §1) Quien guarda la ruta apunta el turno de color de cada adulto nuevo (una escritura por persona nueva; sin consultas). */
  const guardarTurnos = () => {
    const route = useRouteStore.getState().route
    const { gente, gentePura, tripId } = useViajeCompartido.getState()
    if (!route || esInvitadoAhora() || (gentePura.length > 0 && (!tripId || !rutaDeLaGente(tripId)) && useSyncStore.getState().activeTripId !== null)) return
    const antes = route.turnosDeColor ?? {}
    const ahora = turnosDeColor(gente, antes)
    if (Object.keys(ahora).length === Object.keys(antes).length) return
    useRouteStore.setState((s) => (s.route ? { route: { ...s.route, turnosDeColor: ahora } } : s))
  }
  let ruta: unknown
  useRouteStore.subscribe((s) => {
    if (s.route === ruta) return
    ruta = s.route
    aplicar()
    void juntarALosQueHanEntrado()
  })
  let pura: unknown
  useViajeCompartido.subscribe((s) => {
    if (s.gentePura === pura) return
    pura = s.gentePura
    aplicar()
    void juntarALosQueHanEntrado()
  })
  aplicar()
}
