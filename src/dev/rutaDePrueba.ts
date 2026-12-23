/**
 * EL VIAJE DE PRUEBAS, UNO SOLO (Tanda 8B3; con ruta del motor desde la 8B4). Solo en desarrollo. `await window.__rutaPrueba()` crea siempre el mismo viaje, para que TODAS las pruebas y
 * capturas (HOY v2, el Visto, las series de sorpresas) salgan de la misma ruta, con las mismas fechas y el mismo día:
 *   - Roma, del 17 al 20 de octubre de 2026 (4 días; el 20 es el de la vuelta), y «hoy» fijado en el 17 (sábado);
 *   - las paradas las pone EL MOTOR de rutas (la misma petición que hace el formulario: /api/generate-skeleton y siguientes); nada a mano;
 *   - sin foto en ninguna parada: la app las pide al servidor por el nombre, como en el viaje de verdad (así sale la foto propia del Coliseo, etc.).
 * Hace falta estar en la pantalla de inicio (la de «Dev: ruta rápida»), o tener ya un viaje abierto. Devuelve el viaje creado.
 * Si una serie necesita un caso especial (un sitio que el motor no ha puesto ese día), se hace APARTE y a la vista con `__rutaPrueba.conParada('Coliseo', 1)`.
 */
import { useRouteStore } from '../store/useRouteStore'
import { usePerfilUi } from '../store/usePerfilUi'
import { enrichRoutePhotos } from '../lib/placePhoto'
import { runGeneration } from '../lib/routeGenerationOrchestrator'
import { mapGeneratedRouteToRoute } from '../lib/mapGeneratedRoute'
import type { GenerationResumeState } from '../lib/routeGenerationOrchestrator'
import type { QuestionnaireAnswers, Route, Stop } from '../lib/types'

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

function escribir(campo: HTMLInputElement, valor: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(campo, valor)
  campo.dispatchEvent(new Event('input', { bubbles: true }))
}
const boton = (texto: string) => Array.from(document.querySelectorAll('button')).find((b) => b.textContent?.includes(texto))

/** (Tanda 10S) Espera DE VERDAD a que algo ocurra (con tope), en lugar de una espera fija que bajo carga se queda corta. Devuelve lo que devuelve `buscar` en cuanto no sea falso. */
async function hasta<T>(buscar: () => T | null | undefined | false, segundos: number): Promise<T | null> {
  const limite = Date.now() + segundos * 1000
  for (;;) {
    const r = buscar()
    if (r) return r
    if (Date.now() > limite) return null
    await espera(100)
  }
}

let enCurso: Promise<Route> | null = null

/** Una sola creación a la vez por página: si una prueba la vuelve a pedir mientras la primera sigue (esperas largas por la carga), recibe la misma y no se crea un segundo viaje. */
/** `fechas` (V115a, solo pruebas): otro viaje del mismo formulario en otras fechas. */
export function crearRutaDePrueba(fechas?: { inicio: string; fin: string; dias: number }): Promise<Route> {
  enCurso ??= crear(fechas).finally(() => {
    enCurso = null
  })
  return enCurso
}

async function crear(fechas?: { inicio: string; fin: string; dias: number }): Promise<Route> {
  // (no dejar un «hoy» fingido de otra prueba: mandaría sobre el de este viaje)
  delete (window as unknown as { __demoHoy?: string }).__demoHoy
  if (!useRouteStore.getState().route) {
    // (Si la app aún no ha pintado su primera pantalla, ella misma volvería a poner la suya encima de la nuestra: se espera a que salga, hasta 60 s.)
    await hasta(() => document.querySelector('[data-primera-pantalla]'), 60)
    useRouteStore.getState().setScreen('devQuickRoute')
    // (La pantalla se carga bajo demanda y, con un Vite frío o la CPU ocupada, tarda: se espera a que salgan sus campos, hasta 240 s con un Vite frío y la CPU ocupada, y no 800 ms.)
    const campos = await hasta(() => {
      const c = Array.from(document.querySelectorAll('input'))
      return c.some((x) => x.placeholder === 'Madrid') && c.some((x) => /Parada 1/.test(x.placeholder)) ? c : null
    }, 240)
    const origen = campos?.find((c) => c.placeholder === 'Madrid')
    const ciudad = campos?.find((c) => /Parada 1/.test(c.placeholder))
    if (!origen || !ciudad) throw new Error('Abre la pantalla de inicio (la de «Dev: ruta rápida») antes de crear el viaje de pruebas (los campos no salieron en 240 s).')
    escribir(origen, 'Madrid')
    escribir(ciudad, 'Roma')
    const continuar = await hasta(() => {
      const b = boton('Continuar')
      return b && !b.disabled ? b : null
    }, 30)
    continuar?.click()
    const crearBtn = await hasta(() => {
      const b = boton('Crear ruta')
      return b && !b.disabled ? b : null
    }, 60)
    crearBtn?.click()
    await hasta(() => useRouteStore.getState().route, 120)
  }
  const base = useRouteStore.getState().route
  if (!base) throw new Error('No se ha podido crear el viaje de pruebas (la pantalla «Dev: ruta rápida» no llegó a crear la ruta en 120 s).')
  const respuestas: QuestionnaireAnswers = {
    ...base.answers,
    origin: 'Madrid',
    days: fechas?.dias ?? 4,
    dateRange: { start: fechas?.inicio ?? '2026-10-17', end: fechas?.fin ?? '2026-10-20' },
    month: fechas ? Number(fechas.inicio.slice(5, 7)) - 1 : 9,
    companion: 'couple',
    experiences: [],
    experiencesPositive: ['imprescindibles'],
    experiencesNegative: [],
    chronotype: 'normal',
    budgetLevel: 'comfortable',
  }
  // La misma generación que hace la app al terminar el formulario, con el motor (Roma es un destino curado).
  let final: GenerationResumeState | null = null
  const params = { destination: 'Roma', answers: respuestas, transportContext: base.transportContext, mustIncludePlaces: [] }
  await runGeneration(params, null, async (cp) => {
    if (cp.phase === 'done') final = cp
  })
  if (!final) throw new Error('El motor no ha devuelto la ruta de prueba.')
  const hecho = final as GenerationResumeState
  const ruta = mapGeneratedRouteToRoute(hecho.generated, 'Roma', respuestas, base.transportContext)
  ruta.id = base.id
  ruta.createdAt = base.createdAt
  for (const dia of ruta.days) if (!dia.countryCode) dia.countryCode = 'it'
  // Las fotos, como en un viaje de verdad: las pide la app al servidor por el nombre de cada parada (8B3).
  await enrichRoutePhotos(ruta)
  useRouteStore.setState({ route: ruta, dev_simulated_today_iso: fechas?.inicio ?? '2026-10-17' } as never)
  // (Desde la V102a, la cuenta de demostración sin viajes abre el Perfil al arrancar: con el viaje recién creado hay que cerrarlo o taparía todas las pantallas de las pruebas.)
  usePerfilUi.getState().cerrar()
  await espera(800)
  return ruta
}

/** (Caso especial, a la vista) Añade una parada con el nombre dado al día indicado del viaje de pruebas, SOLO si el motor no la ha puesto ya en el viaje. Devuelve true si la añadió. */
crearRutaDePrueba.conParada = async function conParada(nombre: string, dia: number, lat: number, lng: number): Promise<boolean> {
  const ruta = structuredClone(useRouteStore.getState().route)
  if (!ruta) throw new Error('Crea antes el viaje de pruebas.')
  if (ruta.days.some((d) => d.stops.some((x) => x.name === nombre))) return false
  const d = ruta.days.find((x) => x.dayNumber === dia)
  if (!d) throw new Error(`No hay día ${dia}.`)
  const parada = { id: `esp-${Date.now()}`, time: '18:00', name: nombre, description: 'Parada especial de la prueba (no la puso el motor).', durationMinutes: 45, coordinates: { lat, lng }, photoUrl: '' } as unknown as Stop
  d.stops.push(parada)
  await enrichRoutePhotos(ruta)
  useRouteStore.setState({ route: ruta } as never)
  return true
}

if (typeof window !== 'undefined') (window as unknown as { __rutaPrueba: typeof crearRutaDePrueba }).__rutaPrueba = crearRutaDePrueba

/**
 * (LZ2a) EL VIAJE DE ERIC EN LANZAROTE, para pruebas y capturas (solo en desarrollo; la API tiene que arrancar con `DESTINOS_OCULTOS='-'`):
 * `await window.__rutaLanzarote({ zona: 'costa_teguise', coche: 'alquiler' })`. Empieza el domingo 8-nov-2026, 5 días de ruta + el de la vuelta (13-nov), con la misma generación que el formulario.
 * Con `zona` la elige (RESERVAS › Alojamiento); lo de pago se pide con `?version=completa` en la dirección.
 */
export async function crearRutaLanzarote(opciones: { zona?: string; coche?: 'alquiler' | 'propio'; hoy?: string; vuelos?: { llegada?: string; vuelta?: string }; /** (V86h, solo pruebas) Otras fechas y duración (el viaje de Eric: del 26 al 30 de noviembre, 5 días con el de la vuelta). */ fechas?: { inicio: string; fin: string; dias: number } } = {}): Promise<Route> {
  const { transportContextOf } = await import('../lib/manualRoute')
  const estado = useRouteStore.getState()
  const coche = opciones.coche ?? 'alquiler'
  const respuestas: QuestionnaireAnswers = {
    ...estado.answers,
    origin: 'Madrid',
    days: opciones.fechas?.dias ?? 6,
    dateRange: { start: opciones.fechas?.inicio ?? '2026-11-08', end: opciones.fechas?.fin ?? '2026-11-13' },
    month: 10,
    companion: 'couple',
    experiences: [],
    experiencesPositive: ['imprescindibles'],
    experiencesNegative: [],
    chronotype: 'normal',
    budgetLevel: 'comfortable',
    coche,
  }
  const contexto = { ...transportContextOf(estado), vehicle_type: 'car' as const, vehicle_ownership: coche === 'alquiler' ? ('rental' as const) : ('own' as const) }
  let final: GenerationResumeState | null = null
  await runGeneration({ destination: 'Lanzarote', answers: respuestas, transportContext: contexto, mustIncludePlaces: [] }, null, async (cp) => {
    if (cp.phase === 'done') final = cp
  })
  if (!final) throw new Error('El motor no ha devuelto la ruta de Lanzarote.')
  const ruta = mapGeneratedRouteToRoute((final as GenerationResumeState).generated, 'Lanzarote', respuestas, contexto)
  for (const dia of ruta.days) if (!dia.countryCode) dia.countryCode = 'es'
  await enrichRoutePhotos(ruta)
  if (opciones.zona) ruta.accommodationZone = opciones.zona
  // (V86h) Con vuelos, el viaje YA los trae al abrirse (como el viajero que los puso antes de elegir la zona): lo que rehace los días desde la zona los usa y no hay dos repartos distintos según quién llegue antes.
  if (opciones.vuelos) Object.assign(ruta, { arrivalFlightTime: opciones.vuelos.llegada ?? ruta.arrivalFlightTime, departureFlightTime: opciones.vuelos.vuelta ?? ruta.departureFlightTime })
  useRouteStore.setState({ destination: 'Lanzarote', route: ruta, screen: 'route', dev_simulated_today_iso: opciones.hoy ?? '2026-11-08' } as never)
  usePerfilUi.getState().cerrar()
  await espera(800)
  // (LL) Con `vuelos`: pone las horas del vuelo (llegada y vuelta) y adapta los días como «Sí, adaptarlos» (día de llegada, reparto y día de vuelta del motor en coche). Hace falta el pase (`?version=completa`).
  if (opciones.vuelos) {
    const antes = useRouteStore.getState().route
    if (antes) useRouteStore.setState({ route: { ...antes, arrivalFlightTime: opciones.vuelos.llegada ?? antes.arrivalFlightTime, departureFlightTime: opciones.vuelos.vuelta ?? antes.departureFlightTime } as Route })
    const { propuestaDeVuelos, ponerDiasAdaptados, enFilaDeAdaptar } = await import('../lib/adaptarVuelos')
    // (V86h) En fila, como en la app: detrás de lo que rehace los días desde la zona, y sobre la ruta ya adaptada (se lee cuando le toca).
    const propuesta = await enFilaDeAdaptar(async () => {
      const actual = useRouteStore.getState()
      // (V74) Con un «hoy» antiguo: las fechas fijas de este viaje de prueba ya pasaron y Reorganizar no toca los días pasados.
      return actual.route ? propuestaDeVuelos(actual.route, actual.reservations, { hoy: opciones.fechas ? undefined : '2000-01-01' }) : null
    })
    if (propuesta) { useRouteStore.getState().ponerPlanes(propuesta.planes); ponerDiasAdaptados(propuesta.dias) }
    await espera(500)
  }
  return useRouteStore.getState().route ?? ruta
}
if (typeof window !== 'undefined') (window as unknown as { __rutaLanzarote: typeof crearRutaLanzarote }).__rutaLanzarote = crearRutaLanzarote
