import { useEffect, useState } from 'react'
import { todayIso } from '../../../lib/dateRange'
import { logrosActivos } from '../../../lib/logros'
import { diasQueQuedanParaReclamar, faseDeReclamo } from '../../../lib/reclamar'
import { useSyncStore } from '../../../store/useSyncStore'
import { estadoGuardado, pedirEstado } from '../../logros/momentos/api'
import { BOTON_CLARO } from '../../ui/botonesOro'
import { ImagenConFundido } from '../../ui/ImagenConFundido'
import { urlParaMostrar, type FotoViaje } from '../../../lib/fotosViaje'
import { pagoActivo, usePagoActivo } from '../../../lib/pago'
import { getTodayTripStatus } from '../../../lib/todayMode'
import type { Route } from '../../../lib/types'
import { useFotosViaje } from '../../../lib/useFotosViaje'
import { usePerfilUi } from '../../../store/usePerfilUi'
import { useRouteStore } from '../../../store/useRouteStore'
import { diaParaFotoSuelta } from '../../../lib/viajesPerfil'
import { Icono } from '../../ui/Icono'
import { BotonFoto } from './BotonFoto'
import { CabeceraCaja, CajaBlanca } from '../hoy/piezas'

/** Las tres últimas fotos del viaje: por día (el más reciente primero) y, dentro del día, por fecha de subida. */
export function ultimasTresFotos(fotos: FotoViaje[]): FotoViaje[] {
  return [...fotos].sort((a, b) => b.dayNumber - a.dayNumber || b.createdAt.localeCompare(a.createdAt)).slice(0, 3)
}

/** (V114a) Las cuatro últimas fotos del viaje (la fila de «Guarda tus recuerdos»), con el mismo orden. */
export function ultimasCuatroFotos(fotos: FotoViaje[]): FotoViaje[] {
  return [...fotos].sort((a, b) => b.dayNumber - a.dayNumber || b.createdAt.localeCompare(a.createdAt)).slice(0, 4)
}

/** «Roma» o «Roma y Florencia» (o «Roma, Florencia y Pisa») a partir del destino del viaje («Roma → Florencia», «Roma, Italia»): cada tramo, hasta la primera coma. */
export function nombresDeDestinos(destino: string): { texto: string; varios: boolean } {
  const nombres = destino.split('→').map((tramo) => tramo.split(',')[0].trim()).filter(Boolean)
  if (nombres.length === 0) return { texto: destino, varios: false }
  if (nombres.length === 1) return { texto: nombres[0], varios: false }
  return { texto: `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`, varios: true }
}

const RAYAS = 'repeating-linear-gradient(135deg,#EFE7D6 0 10px,#EAE1CE 10px 20px)'

/**
 * La tarjeta «Guarda tus recuerdos» (Tanda 6z6c, como el prototipo): tres cuadros con las tres últimas fotos del viaje (en miniatura); los vacíos son cuadros de rayas con la cámara y
 * abren lo de subir. Debajo, la línea del mapa de viajes, [Subir mis fotos] y, si ya hay fotos, [Ver mis recuerdos] (el álbum del Perfil). `onSubir` cambia a dónde llevan subir y los
 * cuadros vacíos. La usa RUTA en la versión gratis (`TarjetaRecuerdosEnRuta`) y la puede usar HOY después del viaje.
 */
export function TarjetaRecuerdos({ route, onSubir, dentro = false }: { route: Route; onSubir?: () => void; /** (V115b §5) Dentro del bloque del destino de RUTA: sin su caja blanca. */ dentro?: boolean }) {
  const abrirAlbum = usePerfilUi((state) => state.abrirAlbum)
  const { fotos } = useFotosViaje(route.id)
  const porReclamar = usePorReclamar(route)
  const ultimas = ultimasCuatroFotos(fotos)
  const subir = onSubir ?? (() => abrirAlbum(route.id, 'album'))
  // Las fotos de aquí se SUBEN desde aquí mismo (6y4: el álbum de la gratis ya no lleva [Añadir fotos]), al mismo viaje y sin parada: al día que toque (ver diaParaFotoSuelta).
  const dia = onSubir ? null : diaParaFotoSuelta(route, fotos, true)
  const subirFotos = (etiqueta: string, className: string, hijos: React.ReactNode, opciones: { claseContenedor?: string; style?: React.CSSProperties } = {}) =>
    dia ? (
      <BotonFoto tripId={route.id} dayId={dia.id} dayNumber={dia.dayNumber} stopName={null} etiqueta={etiqueta} multiple className={className} claseContenedor={opciones.claseContenedor} style={opciones.style}>
        {hijos}
      </BotonFoto>
    ) : (
      <button type="button" onClick={subir} aria-label={etiqueta} className={className} style={opciones.style}>
        {hijos}
      </button>
    )
  const cuadros = [0, 1, 2, 3].map((i) => ultimas[i] ?? null)
  const Caja = dentro ? SinCaja : CajaBlanca
  return (
    <Caja>
      <CabeceraCaja icono="camara" titulo="Guarda tus recuerdos" />
      {/* (V114a, Design «Guarda tus recuerdos» A y B) UNA fila de 4 cuadrados iguales a todo lo ancho; sin fotos, los 4 rayados con la cámara. */}
      <div data-recuerdos-fila className="grid grid-cols-4 gap-2">
        {cuadros.map((foto, i) => {
          const forma = 'relative aspect-square w-full overflow-hidden rounded-[14px]'
          if (foto) {
            return (
              <button key={foto.id} type="button" onClick={() => abrirAlbum(route.id, 'album')} aria-label="Ver mis recuerdos" className={forma}>
                <ImagenConFundido src={urlParaMostrar(foto)} fondo="transparent" loading="lazy" />
              </button>
            )
          }
          return (
            <span key={`vacio-${i}`} className="flex min-h-0">
              {subirFotos('Subir mis fotos', `${forma} flex items-center justify-center text-text/40`, <Icono nombre="camara" size={20} />, {
                claseContenedor: 'flex w-full flex-col',
                style: { background: RAYAS, border: '1.5px dashed rgba(28,34,48,.18)' },
              })}
            </span>
          )
        })}
      </div>
      <span className="text-[13px] leading-[1.45] text-text-soft">Sube tus fotos del viaje y guarda tus recuerdos.</span>
      {porReclamar && (
        <span data-por-reclamar className="text-[13px] font-semibold leading-[1.45]" style={{ color: '#9A7228' }}>
          {`Aún puedes ganar ${porReclamar.cuantas} ${porReclamar.cuantas === 1 ? 'recompensa' : 'recompensas'} con tus fotos · ${porReclamar.dias === 1 ? 'queda 1 día' : `quedan ${porReclamar.dias} días`}`}
        </span>
      )}
      {subirFotos(
        'Subir mis fotos del viaje',
        'flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-[14.5px] font-bold transition-transform active:scale-[.98]',
        <>
          <Icono nombre="camara" size={18} />
          Subir mis fotos
        </>,
        { claseContenedor: 'flex w-full flex-col', style: { ...BOTON_CLARO, border: '1.5px solid #D9B66A' } },
      )}
    </Caja>
  )
}

/**
 * (V117b §1) «Aún puedes ganar N recompensas con tus fotos · quedan X días»: solo con pase, con el viaje terminado y dentro de los 30 días, y solo si queda algo por ganar en su ruta.
 * La cuenta es la de `estado.esperan`. CADA CUÁNTO: nada si el estado del viaje ya está guardado en el móvil; si no, UNA vez al pintar la tarjeta. CUÁNTO BAJA: ~15 KB (el estado del viaje, el mismo del resumen).
 */
function usePorReclamar(route: Route): { cuantas: number; dias: number } | null {
  const conPase = usePagoActivo()
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  const hoy = simulada ?? todayIso()
  const toca = conPase && faseDeReclamo(route, hoy) === 'despues'
  const tripId = useSyncStore((st) => st.activeTripId)
  const [cuantas, setCuantas] = useState(() => estadoGuardado(tripId)?.esperan?.total ?? 0)
  useEffect(() => {
    if (!toca || !tripId || !logrosActivos()) return
    const guardado = estadoGuardado(tripId)?.esperan?.total
    if (guardado != null) {
      setCuantas(guardado)
      return
    }
    let vivo = true
    void pedirEstado(tripId).then((e) => {
      if (vivo) setCuantas(e?.esperan?.total ?? 0)
    })
    return () => {
      vivo = false
    }
  }, [toca, tripId])
  const dias = toca ? diasQueQuedanParaReclamar(route, hoy) : null
  return toca && cuantas > 0 && dias ? { cuantas, dias } : null
}

function SinCaja({ children }: { children: React.ReactNode }) {
  return <div className="flex w-full flex-col gap-3">{children}</div>
}

/** ¿Se enseña la tarjeta en RUTA? Solo en la versión gratis y solo cuando el viaje ya ha pasado (en la de pago, esto está en HOY, después del viaje). */
export function verTarjetaRecuerdosEnRuta(route: Route, hoyIso?: string, conPase: boolean = pagoActivo()): boolean {
  return !conPase && getTodayTripStatus(route, hoyIso)?.phase === 'after'
}

/** La tarjeta en la pestaña RUTA: se monta con UNA línea y se decide sola si sale. */
export function TarjetaRecuerdosEnRuta({ route }: { route: Route }) {
  const simulada = useRouteStore((state) => state.dev_simulated_today_iso)
  const conPaseVivo = usePagoActivo()
  if (!verTarjetaRecuerdosEnRuta(route, simulada ?? undefined, conPaseVivo)) return null
  return <TarjetaRecuerdos route={route} />
}
