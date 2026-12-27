import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { cuentasActivas } from '../../lib/cuentas'
import { supabase } from '../../lib/supabaseClient'
import { debeEnseñarPreguntas, pedirEstadoPrimeraVez, usePrimeraVezUi } from '../../lib/primeraVez'
import { apuntarContestado, olvidarPreguntasTrasInvitacion, tocanPreguntasTrasInvitacion, decidirArranque, esCuentaRecienCreada, preguntasEmpezadas, yaContestoAqui, type Arranque } from '../../lib/arranquePrimeraVez'
import { quitarCortina } from '../../lib/cortinaDeEntrada'
import { invitacionPendiente } from '../../lib/invitaciones'
import { avisarDeUsoUnaVezAlDia } from '../../lib/usoDiario'
import { useRouteStore } from '../../store/useRouteStore'
import { usePerfilUi } from '../../store/usePerfilUi'
import { useSyncStore } from '../../store/useSyncStore'
import { useCuenta } from '../cuenta/useCuenta'
import { ConCarga, PantallaDeCarga } from '../ui/PantallaDeCarga'
// (Cada una en su archivo: no pesan al abrir la app; solo se bajan cuando hacen falta.)
const PerfilSheet = lazy(() => import('../layout/PerfilSheet').then((m) => ({ default: m.PerfilSheet })))
const cargarPreguntas = () => import('./PreguntasPrimeraVez').then((m) => ({ default: m.PreguntasPrimeraVez }))
const PreguntasPrimeraVez = lazy(cargarPreguntas)

/**
 * Liso desde el primer instante; la pantalla de carga solo si pasa de 0,5 s. Encima de la app y del Perfil (z 70), debajo de entrar y de las preguntas (z 90).
 * `seguida`: viene detrás de la pantalla de carga del arranque, así que el logo sale ya (si no, parpadearía).
 */
function Cortina({ seguida = false }: { seguida?: boolean }): ReactNode {
  return (
    <div data-cortina-primera-vez className="fixed inset-0 z-[85] bg-bg">
      {seguida ? <PantallaDeCarga /> : <ConCarga cargando>{null}</ConCarga>}
    </div>
  )
}

/**
 * (V31; V102a) LA PRIMERA VEZ al abrir la app o al entrar: se sabe ANTES de pintar si toca la bienvenida (`decidirArranque`). Cuenta recién creada: la bienvenida al momento, sin esperar al servidor. Cuenta de antes sin viajes: se pregunta
 * al servidor con la cortina puesta; nunca se cuela el Perfil. Va en el paquete principal (no perezoso): tiene que estar desde el primer fotograma.
 */
export function PrimeraVezArranque(): ReactNode {
  const cuenta = useCuenta()
  const cargaHecha = useSyncStore((s) => s.cargaInicialHecha)
  const sinServidor = useSyncStore((s) => s.sinServidor)
  const viajes = useSyncStore((s) => s.savedTrips)
  const idActivo = useSyncStore((s) => s.activeTripId)
  const ruta = useRouteStore((s) => s.route)
  const preguntas = usePrimeraVezUi((s) => s.preguntas)
  const conViajes = (viajes ?? []).length > 0 || Boolean(idActivo) || Boolean(ruta)
  const activas = cuentasActivas()

  /** Lo de la sesión, leído del móvil (sin red). */
  const [quien, setQuien] = useState<{ uid: string; recienCreada: boolean } | null>(null)
  const [enServidor, setEnServidor] = useState<boolean | null | undefined>(undefined)
  const resuelto = useRef<string | null>(null)
  const uid = cuenta.tipo === 'cuenta' ? cuenta.uid : null
  const sinEntrar = cuenta.tipo === 'anonima' || cuenta.tipo === 'sin_sesion'
  const vinoDeEntrar = useRef(false)
  if (sinEntrar) vinoDeEntrar.current = true

  useEffect(() => {
    setEnServidor(undefined)
    setQuien(null)
    if (!uid) return undefined
    let vivo = true
    const leer = supabase ? supabase.auth.getSession().then((r) => r.data.session?.user ?? null) : Promise.resolve(null)
    void leer.catch(() => null).then((u) => {
      const recienCreada = esCuentaRecienCreada(u?.created_at, u?.email_confirmed_at)
      if (recienCreada) void cargarPreguntas().catch(() => undefined)
      if (vivo) setQuien({ uid, recienCreada })
    })
    return () => {
      vivo = false
    }
  }, [uid])

  let arranque: Arranque = 'nada'
  if (activas && !sinServidor && !(uid && resuelto.current === uid)) {
    arranque =
      uid && !quien
        ? conViajes ? 'nada' : 'tapar'
        : decidirArranque({ cuenta: cuenta.tipo, recienCreada: quien?.recienCreada ?? false, hechoAqui: uid ? yaContestoAqui(uid) : false, invitacion: Boolean(invitacionPendiente()), cargaHecha, conViajes, hechoEnServidor: enServidor, empezadas: preguntasEmpezadas(), trasInvitacion: tocanPreguntasTrasInvitacion(uid) })
  }

  // Se pregunta al servidor UNA vez por cuenta (1 fila, ~150 bytes). A la recién creada también, solo para saber si sale la pregunta del sueño; no se espera.
  const preguntado = useRef<string | null>(null)
  useEffect(() => {
    if (!activas || !uid || !quien || conViajes || preguntado.current === uid || (!quien.recienCreada && !cargaHecha)) return
    preguntado.current = uid
    const tope = window.setTimeout(() => setEnServidor((v) => (v === undefined ? null : v)), 6000)
    void pedirEstadoPrimeraVez().then((e) => {
      window.clearTimeout(tope)
      if (e) {
        usePrimeraVezUi.setState({ suenos: e.suenos_disponibles })
        if (!debeEnseñarPreguntas({ nuevo: true, hecho: e.hecho })) apuntarContestado(uid)
      }
      setEnServidor(e ? e.hecho : null)
    })
  }, [activas, uid, quien, conViajes, cargaHecha])

  useEffect(() => {
    if (arranque === 'tapar') return
    if (uid && quien && !sinServidor) resuelto.current = uid
    if (arranque === 'preguntas') usePrimeraVezUi.getState().abrirPreguntas(usePrimeraVezUi.getState().suenos)
    else if (cuenta.tipo === 'cuenta') {
      if (arranque === 'perfil') usePerfilUi.getState().abrir()
      // Con las preguntas ya pedidas, la cortina la quitan ellas al pintarse (si no, se vería otra carga mientras baja su archivo).
      if (!usePrimeraVezUi.getState().preguntas) quitarCortina()
    }
  }, [arranque, uid, quien, cuenta.tipo, sinServidor])

  // El archivo de las preguntas se baja por adelantado mientras se está en la pantalla de entrar.
  useEffect(() => {
    if (activas && (cuenta.tipo === 'anonima' || cuenta.tipo === 'sin_sesion')) void cargarPreguntas().catch(() => undefined)
  }, [activas, cuenta.tipo])

  // (V35B) Una vez al día, la app avisa de que esta cuenta ha estado activa.
  useEffect(() => {
    if (cuenta.tipo !== 'cuenta' || !cuentasActivas()) return
    void avisarDeUsoUnaVezAlDia()
  }, [cuenta.tipo])

  const perfilAbierto = usePerfilUi((s) => s.abierto)
  // (V103c) En «Origen Destino» no hay cabecera: su X abre el Perfil, que se monta aquí.
  const enElFormulario = useRouteStore((s) => s.screen === 'destination')
  return (
    <>
      {/* Mientras la app aún carga los viajes ya está la pantalla de carga del arranque debajo: no hace falta otra. */}
      {((arranque === 'tapar' && (cargaHecha || sinEntrar)) || (arranque === 'preguntas' && !preguntas)) && <Cortina seguida={!vinoDeEntrar.current && arranque === 'tapar'} />}
      {/* Sin ningún viaje no hay cabecera (que es donde vive el Perfil): aquí se monta el Perfil del viajero nuevo. */}
      {(!ruta || enElFormulario) && perfilAbierto && (
        <Suspense fallback={<Cortina />}>
          <PerfilSheet open onClose={() => usePerfilUi.getState().cerrar()} />
        </Suspense>
      )}
      {preguntas && (
        <Suspense fallback={<Cortina />}>
          <PreguntasPrimeraVez
            onTerminar={() => {
              if (uid) apuntarContestado(uid)
              usePrimeraVezUi.getState().cerrarPreguntas()
              // (V115b §1) Con una invitación: después de las preguntas, «¿Cómo te llamas?» y directo a la RUTA del viaje (no al Perfil).
              if (tocanPreguntasTrasInvitacion(uid)) {
                void import('../../store/usePedirNombre').then((m) => m.usePedirNombre.getState().pedir({ siempre: true })).then(olvidarPreguntasTrasInvitacion)
                return
              }
              // (V128b §4) La primera vez, después de las preguntas: tu nombre y apellidos.
              usePerfilUi.getState().abrir()
              void import('../../store/usePedirNombre').then((m) => m.usePedirNombre.getState().pedir({ siempre: true }))
            }}
          />
        </Suspense>
      )}
    </>
  )
}
