import { create } from 'zustand'
import type { ExpDeRespuesta, Momento } from '../../../lib/logros'
import type { Route } from '../../../lib/types'
import { useLogrosStore } from '../../../store/useLogrosStore'
import { filaVacia, pedir as pedirFila, repartir, soltar as soltarFila, type Fila, type PantallaDeMomentos } from './fila'

/**
 * Lo que está abierto de los momentos (Tanda 8B), aparte del almacén de logros (`useLogrosStore`, que solo recibe lo ganado).
 * Cualquier pantalla puede abrir cosas con `useMomentosUI.getState().abrirResumenDia()`, etc.
 */
export type QueCompartir = { tipo: 'logro'; momento: Momento } | { tipo: 'viaje' } | { tipo: 'dia'; ciudad: string; manana: boolean; medalla: { id: string; grado: string } | null; lineas: string[]; iso: string | null; fotos?: string[] }
  /** (V90, Design «Compartir Imagenes» S1) La imagen de «La vuelta al mundo»: los datos reales de la pantalla (km, meta, recorridos). */
  | { tipo: 'vuelta'; datos: Omit<import('./imagen').DatosDeLaImagenDeVuelta, 'tierra'> }

export type PantallaConNivel = 'resumen' | 'vuelta' | 'coleccion'
export interface TramoDeExp {
  antes: ExpDeRespuesta['antes']
  despues: ExpDeRespuesta['despues']
}

interface MomentosUI {
  /** La ronda de sorpresas que se está enseñando (null = ninguna). */
  ronda: Momento[] | null
  /** La EXP ganada que se enseña como una línea dentro de la primera pantalla de la ronda (V3: la «+EXP» ya no es una pantalla aparte). */
  rondaExp: ExpDeRespuesta | null
  /** Se sigue con el resumen del día por sí solo, sin sorpresas antes (al acabar la ruta). */
  resumenDia: boolean
  /** (V59) De qué día es el resumen que se enseña (null = el de hoy) y si sale a la mañana siguiente («Tu día de ayer en Roma»). */
  resumenDe: { iso: string; manana: boolean } | null
  resumenViaje: boolean
  /** (V117b §2) El resumen forma parte de la secuencia del final del viaje (su botón es [Seguir]). null = abierto a mano. */
  secuencia: { viaje: string } | null
  /** (V117b §2e) La EXP que da cada pantalla de la secuencia (para subir de nivel justo después de la suya) y la sumada, que sale al final. */
  nivelesViaje: Partial<Record<PantallaConNivel, TramoDeExp>>
  expViaje: ExpDeRespuesta | null
  cerrarNivel: (k: PantallaConNivel) => void
  /** (V117b §2b) La ventana del libro (24 h después del resumen): el id del viaje; null = no sale. */
  libro: { viaje: string } | null
  /** (V117c §2) «Nuevo sello en tu pasaporte», después del resumen (el id del viaje); null = no sale. */
  sello: string | null
  abrirSello: (viaje: string) => void
  cerrarSello: () => void
  /** (V117c §3) Lo guardado sin pase que sale al comprarlo; null = nada. */
  guardados: Momento[] | null
  abrirGuardados: (momentos: Momento[]) => void
  cerrarGuardados: () => void
  abrirLibro: (viaje: string) => void
  cerrarLibro: () => void
  /** (V110a) «Tus logros de viajero», al final del viaje y DESPUÉS del resumen: los logros de viajero que se apartaron durante el viaje (`lib/logrosDeViajero.ts`). null = no sale; {viaje} = el id del viaje (el del móvil). */
  logrosDeViajero: { viaje: string } | null
  abrirLogrosDeViajero: (viaje: string) => void
  cerrarLogrosDeViajero: () => void
  /** (V113m) «Hasta N recompensas te esperan» (sin pase, la última al cerrar el viaje): el id del viaje; null = no sale. */
  recompensas: { viaje: string } | null
  abrirRecompensas: (viaje: string) => void
  cerrarRecompensas: () => void
  /** (V113k) Los exclusivos (Viajero fundador, Edición Cero, Primeras huellas, edición del año), todos seguidos antes del resumen del día. `exclusivosPide`: se han pedido (viaje y motivo; null = no); `exclusivosAhora`: los que se están enseñando. Ver `lib/exclusivosDelViaje.ts`. */
  exclusivosPide: { viaje: string; motivo: import('../../../lib/exclusivosDelViaje').MotivoDeExclusivos } | null
  exclusivosAhora: Momento[] | null
  pedirExclusivos: (viaje: string, motivo: import('../../../lib/exclusivosDelViaje').MotivoDeExclusivos) => void
  empezarExclusivos: (m: Momento[]) => void
  cerrarExclusivos: () => void
  /** (V86i) «La vuelta al mundo» al cerrar el viaje (Design LV1, LV2): los km de antes y lo que suma este viaje; sale justo antes del Resumen del viaje (null = no sale). */
  vueltaViaje: { antes: number; suma: number } | null
  abrirVueltaViaje: (v: { antes: number; suma: number }) => void
  cerrarVueltaViaje: () => void
  /** (V86 §6) El viaje del que se abre el Resumen cuando NO es el abierto en la app (desde «Los recuerdos de un viaje» del Perfil). null = el viaje abierto. */
  resumenViajeDe: { tripId: string; route: Route } | null
  hojaLogros: boolean
  compartir: QueCompartir | null
  primerDia: boolean
  /** (V118b) La ventana de la ubicación está a la vista: mientras tanto no sale nada de la fila ni el regalo (una ventana detrás de otra, nunca encima). */
  ventanaDeUbicacion: boolean
  ponerVentanaDeUbicacion: (v: boolean) => void
  /** (V91 §7) Las pantallas de destinos nuevos por enseñar (ND1/ND2, EX13b/EX13c); null = ninguna. */
  destinosNuevos: import('./DestinoNuevo').PantallaDeDestino[] | null
  abrirDestinosNuevos: (l: import('./DestinoNuevo').PantallaDeDestino[]) => void
  cerrarDestinosNuevos: () => void
  /** (V6) Al acabar la última animación de lo reclamado (o al tocar [Saltar todo]), se abre la hoja de logros con todo puesto. */
  hojaAlFinal: boolean
  pedirHojaAlFinal: () => void
  saltarTodoYAbrirLogros: () => void
  /** La fila de lo que ocupa la pantalla (ver `fila.ts`): de uno en uno. */
  fila: Fila
  empezarRonda: (m: Momento[], exp?: ExpDeRespuesta | null) => void
  terminarRonda: () => void
  abrirResumenDia: (de?: { iso: string; manana: boolean }) => void
  cerrarResumenDia: () => void
  abrirResumenViaje: (de?: { tripId: string; route: Route }) => void
  cerrarResumenViaje: () => void
  abrirHojaLogros: () => void
  cerrarHojaLogros: () => void
  abrirCompartir: (q: QueCompartir) => void
  cerrarCompartir: () => void
  ponerPrimerDia: (v: boolean) => void
  /** (V113b) Al borrar un viaje se quita TODO lo que tuviera pendiente de enseñar (Tu primer día, la ronda de sorpresas, resúmenes, logros de viajero, la vuelta al mundo, destinos nuevos, la hoja de logros). `rutaId` = el viaje borrado; con `todo` (no queda ningún viaje) se quita todo sin mirar de quién era. */
  quitarPendientesDelViaje: (rutaId: string, todo: boolean) => void
  /** Pide su turno / lo suelta (ver `fila.ts`). */
  pedir: (k: PantallaDeMomentos) => void
  soltar: (k: PantallaDeMomentos) => void
}

export const useMomentosUI = create<MomentosUI>((set) => ({
  ronda: null,
  rondaExp: null,
  resumenDia: false,
  resumenDe: null,
  resumenViaje: false,
  secuencia: null,
  nivelesViaje: {},
  expViaje: null,
  cerrarNivel: (k) => set((e) => ({ nivelesViaje: { ...e.nivelesViaje, [k]: undefined } })),
  libro: null,
  sello: null,
  abrirSello: (viaje) => set({ sello: viaje }),
  cerrarSello: () => set({ sello: null }),
  guardados: null,
  abrirGuardados: (momentos) => set({ guardados: momentos }),
  cerrarGuardados: () => set({ guardados: null }),
  abrirLibro: (viaje) => set((e) => (e.libro ? e : { libro: { viaje } })),
  cerrarLibro: () => set({ libro: null }),
  logrosDeViajero: null,
  recompensas: null,
  abrirRecompensas: (viaje) => set((e) => (e.recompensas ? e : { recompensas: { viaje } })),
  cerrarRecompensas: () => set({ recompensas: null }),
  exclusivosPide: null,
  exclusivosAhora: null,
  pedirExclusivos: (viaje, motivo) => set((e) => (e.exclusivosPide || e.exclusivosAhora ? e : { exclusivosPide: { viaje, motivo } })),
  empezarExclusivos: (m) => set({ exclusivosAhora: m }),
  cerrarExclusivos: () => set({ exclusivosPide: null, exclusivosAhora: null }),
  abrirLogrosDeViajero: (viaje) => set((e) => (e.logrosDeViajero ? e : { logrosDeViajero: { viaje } })),
  cerrarLogrosDeViajero: () => set({ logrosDeViajero: null }),
  vueltaViaje: null,
  abrirVueltaViaje: (v) => set({ vueltaViaje: v }),
  cerrarVueltaViaje: () => set({ vueltaViaje: null }),
  resumenViajeDe: null,
  hojaLogros: false,
  compartir: null,
  primerDia: false,
  ventanaDeUbicacion: false,
  ponerVentanaDeUbicacion: (v) => set({ ventanaDeUbicacion: v }),
  destinosNuevos: null,
  abrirDestinosNuevos: (l) => set({ destinosNuevos: l }),
  cerrarDestinosNuevos: () => set({ destinosNuevos: null }),
  fila: filaVacia(),
  hojaAlFinal: false,
  pedirHojaAlFinal: () => set({ hojaAlFinal: true }),
  saltarTodoYAbrirLogros: () => {
    useLogrosStore.setState({ exp: null, momentos: [] })
    set({ ronda: null, rondaExp: null, hojaAlFinal: true })
  },
  empezarRonda: (m, exp = null) => set({ ronda: m, rondaExp: exp }),
  terminarRonda: () => set({ ronda: null, rondaExp: null }),
  abrirResumenDia: (de) => set({ resumenDia: true, resumenDe: de ?? null }),
  cerrarResumenDia: () => set({ resumenDia: false, resumenDe: null }),
  // (V97e) Con `de` (la persona toca el icono de logros de un viaje en «Mis viajes», o [Ver el resumen] de un viaje): es un toque a propósito, así que el resumen sale AHORA y la que ocupara el turno vuelve a esperar.
  // (V99) También sale con la fila BLOQUEADA (algo del Visto o un «Compartir» que se quedó apuntado como abierto): antes, con el turno libre pero bloqueado, el toque no hacía nada. Sin `de` (el de siempre, al acabar el viaje), pide turno como todo lo demás.
  abrirResumenViaje: (de) =>
    set((e) => {
      if (!de) return { resumenViaje: true, resumenViajeDe: null }
      // (V117b) Abierto a mano («Mis viajes»): no es la secuencia.
      const desplazada = e.fila.mostrando && e.fila.mostrando !== 'resumenViaje' ? [e.fila.mostrando] : []
      return { resumenViaje: true, resumenViajeDe: de, secuencia: null, fila: { mostrando: 'resumenViaje', esperan: [...e.fila.esperan.filter((k) => k !== 'resumenViaje' && k !== e.fila.mostrando), ...desplazada] } }
    }),
  cerrarResumenViaje: () => set({ resumenViaje: false, resumenViajeDe: null, secuencia: null }),
  abrirHojaLogros: () => set({ hojaLogros: true }),
  cerrarHojaLogros: () => set({ hojaLogros: false }),
  abrirCompartir: (q) => set({ compartir: q }),
  cerrarCompartir: () => set({ compartir: null }),
  ponerPrimerDia: (v) => set({ primerDia: v }),
  quitarPendientesDelViaje: (rutaId, todo) =>
    set((e) => {
      const deEste = todo || e.logrosDeViajero?.viaje === rutaId
      const delPerfil = todo || e.resumenViajeDe?.route.id === rutaId || e.resumenViajeDe?.tripId === rutaId
      let fila = e.fila
      const quitar: PantallaDeMomentos[] = ['primerDia', 'ronda', 'exclusivos', 'resumenDia', 'exp', 'destinoNuevo', 'hojaLogros']
      if (deEste) quitar.push('logrosViajero', 'vueltaViaje', 'recompensas', 'nivelResumen', 'nivelVuelta', 'nivelColeccion', 'expViaje', 'libro', 'sello', 'guardados')
      if (delPerfil || todo) quitar.push('resumenViaje')
      // Lo que se está enseñando AHORA lo cierra su propia pantalla; aquí solo se quita lo que esperaba su turno y lo apuntado para salir.
      fila = { mostrando: fila.mostrando && quitar.includes(fila.mostrando) && fila.mostrando !== 'exp' ? null : fila.mostrando, esperan: fila.esperan.filter((k) => !quitar.includes(k)) }
      return {
        primerDia: false,
        ...(deEste ? { secuencia: null, nivelesViaje: {}, expViaje: null, libro: null, sello: null, guardados: null } : {}),
        exclusivosPide: e.fila.mostrando === 'exclusivos' ? e.exclusivosPide : null,
        exclusivosAhora: e.fila.mostrando === 'exclusivos' ? e.exclusivosAhora : null,
        ronda: e.fila.mostrando === 'ronda' ? e.ronda : null,
        rondaExp: e.fila.mostrando === 'ronda' ? e.rondaExp : null,
        resumenDia: false,
        resumenDe: null,
        hojaLogros: false,
        hojaAlFinal: false,
        destinosNuevos: null,
        logrosDeViajero: deEste ? null : e.logrosDeViajero,
        recompensas: deEste || todo || e.recompensas?.viaje === rutaId ? null : e.recompensas,
        vueltaViaje: deEste ? null : e.vueltaViaje,
        resumenViaje: delPerfil ? false : e.resumenViaje,
        resumenViajeDe: delPerfil ? null : e.resumenViajeDe,
        fila,
      }
    }),
  pedir: (k) => set((e) => ({ fila: pedirFila(e.fila, k, bloqueado()) })),
  soltar: (k) => set((e) => ({ fila: soltarFila(e.fila, k, bloqueado()) })),
}))

/** La hoja del Visto o un «Compartir» abiertos por la persona: mientras estén, no sale nada de la fila. */
const bloqueado = (): boolean => useLogrosStore.getState().hojaAbierta || useMomentosUI.getState().compartir !== null || useMomentosUI.getState().ventanaDeUbicacion
// Al cerrarse la hoja del Visto o un «Compartir», sale lo que esperaba.
// (V71 §2) Se espera un respiro (450 ms) antes de soltar la fila: entre una hoja que se cierra y la siguiente que se abre (la hoja de la foto → la cámara → lo ganado) no se cuela el resumen del día. Y si hay sorpresas por enseñar, la ronda se pide ANTES de soltar: primero las pantallas de logros, el resumen al final.
let relojDeLaFila = 0
useLogrosStore.subscribe((e, previo) => {
  if (!previo.hojaAbierta && e.hojaAbierta) window.clearTimeout(relojDeLaFila)
  if (previo.hojaAbierta && !e.hojaAbierta) {
    window.clearTimeout(relojDeLaFila)
    relojDeLaFila = window.setTimeout(() => {
      if (bloqueado()) return
      const hay = useLogrosStore.getState().momentos.length > 0 && !useMomentosUI.getState().ronda
      useMomentosUI.setState((u) => ({ fila: repartir(hay && !u.fila.esperan.includes('ronda') && u.fila.mostrando !== 'ronda' ? { ...u.fila, esperan: [...u.fila.esperan, 'ronda'] } : u.fila, false) }))
    }, 450)
  }
})
useMomentosUI.subscribe((e, previo) => {
  if ((previo.compartir !== null && e.compartir === null) || (previo.ventanaDeUbicacion && !e.ventanaDeUbicacion)) useMomentosUI.setState((u) => ({ fila: repartir(u.fila, bloqueado()) }))
})


// (V6) Cuando acaba todo lo que se estaba enseñando (las sorpresas y la EXP del final), si se pidió, se abre la hoja de logros. Se espera un momento: entre la ronda y la EXP hay un respiro.
let relojHoja = 0
function comprobarHojaAlFinal(): void {
  window.clearTimeout(relojHoja)
  if (!useMomentosUI.getState().hojaAlFinal) return
  relojHoja = window.setTimeout(() => {
    const u = useMomentosUI.getState()
    const l = useLogrosStore.getState()
    // (V72 §3b) Si la persona ya ha seguido con lo suyo (la cámara, la hoja de una foto, un aviso del Visto…), «Tus logros» NO se abre sola: ni tapa HOY ni tapa la cámara. Se olvida el encargo (no se abre luego, sin que nadie lo pida).
    if (u.hojaAlFinal && l.hojaAbierta) {
      useMomentosUI.setState({ hojaAlFinal: false })
      return
    }
    if (!u.hojaAlFinal || u.ronda || u.fila.mostrando || u.fila.esperan.length > 0 || l.momentos.length > 0 || l.exp) return
    useMomentosUI.setState({ hojaAlFinal: false })
    if (useLogrosStore.getState().hojaAbierta) return
    u.abrirHojaLogros()
  }, 2600)
}
useMomentosUI.subscribe(comprobarHojaAlFinal)
useLogrosStore.subscribe(comprobarHojaAlFinal)
// (V72 §3b) En cuanto la persona abre la cámara o cualquier hoja del Visto, «Tus logros al final» ya no se abre sola.
useLogrosStore.subscribe((e, previo) => {
  if (!previo.hojaAbierta && e.hojaAbierta && useMomentosUI.getState().hojaAlFinal) useMomentosUI.setState({ hojaAlFinal: false })
})
