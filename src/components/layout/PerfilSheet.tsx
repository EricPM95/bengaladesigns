import { lazy, Suspense, useMemo, useState } from 'react'
import { BotonMas } from '../primeraVez/BotonMas'
import { PrimeraVezHost } from '../primeraVez/PrimeraVezHost'
import { createPortal } from 'react-dom'
import { useRouteStore } from '../../store/useRouteStore'
import { useSyncStore } from '../../store/useSyncStore'
import { usePerfilUi } from '../../store/usePerfilUi'
import { BarraDelPerfil } from './BarraDelPerfil'
import { useUnirseUi } from '../../store/useUnirseUi'
import { useLogrosPantallas } from '../logros/pantallas/useLogrosPantallas'
import { logrosActivos } from '../../lib/logros'
import { empezarViajeNuevo } from '../../lib/nuevoViaje'
import { abrirViajeEnRuta } from '../../lib/abrirViaje'
import { useNumeroFotos } from '../../lib/useNumeroFotos'
import { viajePorId, viajesDelPerfil, type ResumenViaje } from '../../lib/viajesPerfil'
import { HojaOpciones, ICONOS_OPCION, OpcionTarjeta } from '../ui/HojaOpciones'
import { Creditos } from '../perfil/Creditos'
import { PerfilEsqueleto } from '../perfil/PerfilEsqueleto'
import { useMiNombreYFoto } from '../../store/useMiPerfil'
import { FichaDeViaje } from '../perfil/FichaDeViaje'
import { NewTripSheet } from './NewTripSheet'

/**
 * (8C2, Tanda 10N4) El cuerpo del Perfil —el único que hay—: con los logros encendidos lleva marco, EXP, vitrina, billete y pasaporte; apagados, solo su foto, su pasaporte de este móvil y sus viajes.
 * (Tanda 10N5, «que se abra al momento») El código del cuerpo se baja YA, cuando la app está quieta (`precargarPerfil`), y no al tocar el Perfil; y al tocar el círculo se empuja la bajada un poco antes (pointerdown).
 */
const cargarCuerpo = () => import('../logros/pantallas/perfil/CuerpoConLogros')
const CuerpoConLogros = lazy(cargarCuerpo)

let precargado = false
/** Baja el código del Perfil y pide sus datos para dejarlos guardados en el móvil; una sola vez. Se llama en reposo (abajo) y al empezar a tocar el círculo del Perfil. */
/** (V97c, Eric) La opción de añadir un destino que ya se visitó está ESCONDIDA del [+] («saldrá con multidestino»). Su código se conserva: poner a true para recuperarla. */
const MOSTRAR_ANADIR_DESTINO = false

export function precargarPerfil(): void {
  if (precargado) return
  precargado = true
  void cargarCuerpo()
    .then((m) => m.precalentarPerfil())
    .catch(() => {
      precargado = false
    })
}
if (typeof window !== 'undefined') {
  const enReposo = (f: () => void) => {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    if (ric) ric(f, { timeout: 5000 })
    else window.setTimeout(f, 2500)
  }
  const programar = () => window.setTimeout(() => enReposo(precargarPerfil), 1200)
  if (document.readyState === 'complete') programar()
  else window.addEventListener('load', programar, { once: true })
}

/**
 * El Perfil (Tanda 6z3, 6z6, 6z6b y 6y4, con el diseño «Perfil»; Tanda 10N4: UN solo Perfil, el nuevo, con y sin logros; Tanda 10N5: el orden nuevo, \`Piezas/Perfil Orden\`): una PANTALLA COMPLETA (V93c: sin cruz; los ajustes en la tarjeta «Hola»; el menú de abajo) con
 * el cuerpo (\`CuerpoConLogros\`: la cabecera con la EXP, «Mis viajes» en fila, vitrina, pasaporte y sorteo), «Créditos» al final y, flotante abajo en medio, el [+] que abre «¿Qué quieres hacer?»:
 * crear un viaje nuevo, unirme con un código o añadir un viaje que ya hiciste. Tocar un viaje abre su álbum, también a pantalla completa y con [‹ Volver]; qué álbum está abierto lo dice \`usePerfilUi.albumDe\`.
 * Se pinta en el \`body\` (por encima de la barra de abajo, que así queda tapada). Mientras el álbum está abierto, la lista (y su mapa) no se monta: no queda un lienzo WebGL vivo bajo él.
 */
export function PerfilSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const rutaAbierta = useRouteStore((state) => state.route)
  const savedTrips = useSyncStore((state) => state.savedTrips)
  const albumDe = usePerfilUi((state) => state.albumDe)
  const abrirAlbum = usePerfilUi((state) => state.abrirAlbum)
  const cerrarAlbum = usePerfilUi((state) => state.cerrarAlbum)
  const [newTripOpen, setNewTripOpen] = useState(false)
  const [anadirOpen, setAnadirOpen] = useState(false)
  const [creditosOpen, setCreditosOpen] = useState(false)

  const viajes = useMemo(() => viajesDelPerfil(savedTrips ?? [], rutaAbierta), [savedTrips, rutaAbierta])
  const fotos = useNumeroFotos(useMemo(() => viajes.map((v) => v.id), [viajes]))
  const ficha = viajePorId(viajes, albumDe)
  const hydrateTrip = useRouteStore((state) => state.hydrateTrip)
  const yo = useMiNombreYFoto()

  // (Tanda 6y5) [Abrir este viaje]: carga el viaje guardado en la app y cierra el Perfil. El que ya está abierto, solo cierra el Perfil.
  const abrirViaje = (viaje: ResumenViaje) => {
    onClose()
    // (V12) Un viaje terminado, uno en curso y uno por empezar se abren igual, en RUTA (`abrirViajeEnRuta` también pide el viaje entero si en la lista solo está el resumen).
    if (abrirViajeEnRuta(viaje) || !viaje.guardado) return
    useSyncStore.getState().setActiveTripId(viaje.guardado.id)
    hydrateTrip(viaje.guardado)
  }

  return (
    <>
      {open &&
        (ficha ? (
          <FichaDeViaje viaje={ficha} onVolver={cerrarAlbum} />
        ) : (
          createPortal(
            <div role="dialog" aria-modal="true" aria-label="Perfil" className="fixed inset-0 z-[70] flex flex-col bg-bg text-text">
              {/* (V93c §2) Sin cruz arriba: se sale con el menú de abajo. Los ajustes van en la tarjeta «Hola, {nombre}». */}
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-[132px] pt-[calc(env(safe-area-inset-top)+14px)]" style={{ scrollbarWidth: 'none' }} data-perfil-scroll>
                <Suspense fallback={<PerfilEsqueleto nombre={yo.tieneNombre ? yo.nombre : null} />}>
                  <CuerpoConLogros viajes={viajes} fotos={fotos} rutaAbiertaId={rutaAbierta?.id ?? null} onAbrirAlbum={abrirAlbum} onAbrirViaje={abrirViaje} />
                </Suspense>
                {/* Tanda 10N4: un solo Perfil para todos; los logros apagados solo le quitan lo de los logros. */}
                <button type="button" onClick={() => setCreditosOpen(true)} className="mx-5 mt-5 self-start p-1 text-[12px] text-text/50 underline underline-offset-[3px]">
                  Créditos
                </button>
              </div>
              {/* El [+] (V31: la versión C de Design, con reflejo y chispa; sin texto). (V96c) Vuelve a FLOTAR (sin la franja de la V93c): va encima del menú, centrado, y el Perfil deja un hueco al final (`pb-[132px]`)
                  para que, al bajar del todo, lo último quede por encima del botón. */}
              <div className="relative w-full shrink-0" style={{ minHeight: 'calc(16px + env(safe-area-inset-bottom))' }}>
                <BotonMas onClick={() => setAnadirOpen(true)} />
                <BarraDelPerfil />
              </div>
            </div>,
            document.body,
          )
        ))}
      {open && <PrimeraVezHost />}
      {open && creditosOpen && <Creditos onVolver={() => setCreditosOpen(false)} />}
      {open && anadirOpen && (
        <HojaOpciones etiqueta="Añadir" titulo="¿Qué quieres hacer?" onCerrar={() => setAnadirOpen(false)} datos="anadir-viaje" z={96}>
          <OpcionTarjeta
            tono="arena"
            icono={ICONOS_OPCION.mas}
            titulo="Crear un viaje nuevo"
            linea="Elige destino y fechas"
            flecha
            datos="crear-viaje"
            onClick={() => {
              setAnadirOpen(false)
              setNewTripOpen(true)
            }}
          />
          <OpcionTarjeta
            tono="azul"
            icono={ICONOS_OPCION.llave}
            titulo="Unirme con un código"
            linea="El que te ha pasado quien organiza el viaje"
            flecha
            datos="unirme-con-codigo"
            onClick={() => {
              setAnadirOpen(false)
              useUnirseUi.getState().abrir()
            }}
          />
          {/* (V97c, Eric) «Añade un viaje que ya hiciste» NO se borra: se esconde hasta que salga con multidestino (pon MOSTRAR_ANADIR_DESTINO a true). */}
          {MOSTRAR_ANADIR_DESTINO && logrosActivos() && (
            <OpcionTarjeta
              tono="salvia"
              icono="M6 3h12v18H6zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM9 18h6"
              titulo="Añade un viaje que ya hiciste"
              linea="¿Viajaste antes de tener JUTRIP? Añade tu destino y rellena tu mapa y tu pasaporte."
              flecha
              datos="viaje-previo"
              onClick={() => {
                setAnadirOpen(false)
                useLogrosPantallas.getState().abrir({ t: 'previos' })
              }}
            />
          )}
        </HojaOpciones>
      )}
      {newTripOpen && (
        <NewTripSheet
          onConfirm={() => {
            setNewTripOpen(false)
            onClose()
            empezarViajeNuevo()
          }}
          onCancel={() => setNewTripOpen(false)}
        />
      )}
    </>
  )
}
