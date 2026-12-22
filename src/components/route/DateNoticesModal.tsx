import { useEffect, useRef, useState } from 'react'
import type { DateNotice, Route } from '../../lib/types'
import { dateNoticesKey } from '../../lib/dateNotices'
import { seasonCardPending } from '../../lib/seasonCard'
import { useRouteStore } from '../../store/useRouteStore'
import { AvisoDeFechaTarjeta } from './AvisoDeFechaTarjeta'
import { TarjetaDeCierre } from './fechas/TarjetaDeCierre'
import { CruzDeHoja } from '../ui/CruzDeHoja'
import { FONDO_DE_HOJA } from '../ui/fondoDeHoja'

/**
 * La ventana de los CIERRES (V113i; antes, la ventana de «fechas especiales», PROMPT_AVISO_FECHAS, Tanda 10M). Sale sola la PRIMERA vez que el viajero abre su ruta si hay algún cierre
 * (una vez por ruta: la firma de los avisos se guarda con ella, `dateNoticesSeenKey`), y lo que ve aquí entra en la campana ya como leído (`markDateNoticesSeen`). También se abre con una
 * sola tarjeta (`openDateNoticeId`) cuando el viajero toca un aviso en la campana.
 *
 * Orden al abrir la ruta: primero la fecha especial, si la hay (Navidad, Semana Santa, el cumpleaños de la ciudad, el Carnaval… — SeasonCard.tsx, su dibujo y su «Entendido», nada más) y DESPUÉS,
 * solo si hay, los cierres de esta ventana, con el calendario de oro (fechas/TarjetaDeCierre.tsx). Ya NO salen aquí Nochebuena, Navidad con su transporte y sus restaurantes, ni el mercadillo
 * (siguen en la campana; lo útil del transporte de ese día va a HOY, como aviso de arriba ese día).
 *
 * TODOS los cierres, uno detrás de otro (ya no hay «como mucho 3 / y N más»): flechas ‹ › y puntitos abajo, deslizando o con la flecha; el botón dice «Siguiente» hasta el último, que dice
 * «Entendido» (así nadie cierra sin verlos todos). En el primero, la flecha de atrás va apagada; con un solo cierre no hay flechas ni puntos.
 */

/** ¿Es un cierre (lo que enseña esta ventana)? Los avisos de antes de la V113i no traen `cierre`: valen los de cierres que ya eran «auto». */
export const esUnCierre = (notice: DateNotice): boolean => Boolean(notice.cierre?.sitios?.length) || (notice.kind === 'auto' && (notice.cierran?.length ?? 0) > 0 && notice.icon === 'cierre')

/** (V113j) ¿Falta por enseñar la ventana de los cierres (la primera vez que se abre la ruta)? La ventana del regalo espera a que se cierre. */
export function hayCierresPorVer(route: Route): boolean {
  const notices = route.dateNotices ?? []
  return !seasonCardPending(route) && notices.filter(esUnCierre).length > 0 && route.dateNoticesSeenKey !== dateNoticesKey(notices)
}

export function DateNoticesModal({ route }: { route: Route }) {
  const markDateNoticesSeen = useRouteStore((state) => state.markDateNoticesSeen)
  const markDateNoticeRead = useRouteStore((state) => state.markDateNoticeRead)
  const openDateNoticeId = useRouteStore((state) => state.openDateNoticeId)
  const setOpenDateNoticeId = useRouteStore((state) => state.setOpenDateNoticeId)
  const notices = route.dateNotices ?? []
  // (La fecha especial va antes, aparte: SeasonCard.tsx. Hasta que se cierra, los cierres esperan.)
  const cardPending = seasonCardPending(route)
  const cierres = notices.filter(esUnCierre)
  const key = dateNoticesKey(notices)
  const single = openDateNoticeId ? notices.find((notice) => notice.id === openDateNoticeId) ?? null : null
  const firstTime = !cardPending && cierres.length > 0 && route.dateNoticesSeenKey !== key
  const open = Boolean(single) || firstTime
  const slides = single ? [single] : cierres
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const goTo = (index: number) => {
    const track = trackRef.current
    const destino = Math.max(0, Math.min(slides.length - 1, index))
    if (track) track.scrollTo({ left: destino * track.clientWidth, behavior: 'smooth' })
    setActive(destino)
  }
  const isLast = active >= slides.length - 1
  // (Cada vez que se abre, desde el primero.)
  useEffect(() => setActive(0), [open, openDateNoticeId])

  const close = () => {
    if (firstTime) markDateNoticesSeen(key)
    if (single) markDateNoticeRead(single.id)
    setOpenDateNoticeId(null)
  }

  // Escape cierra, como el botón.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-label="Cierres de tus fechas" data-ventana-avisos={single ? 'uno' : 'todos'}>
      <div className="trazo-notice-backdrop absolute inset-0" style={{ background: FONDO_DE_HOJA }} onClick={close} />
      <div className="trazo-notice-panel relative flex max-h-[94dvh] w-full max-w-[390px] flex-col overflow-hidden rounded-[30px] bg-[#FFFDF8] shadow-[0_30px_70px_-30px_rgba(40,25,5,.45)]">
        <CruzDeHoja onCerrar={close} />
        <div className="relative flex min-h-0 flex-1">
          <div
            ref={trackRef}
            onScroll={(event) => {
              const track = event.currentTarget
              setActive(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)))
            }}
            className="flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {slides.map((slide, index) => (
              <div key={slide.id} className="w-full shrink-0 snap-center overflow-y-auto">
                {slide.cierre && !single ? <TarjetaDeCierre notice={slide} /> : <AvisoDeFechaTarjeta notice={slide} />}
                <span className="sr-only">{`Aviso ${index + 1} de ${slides.length}`}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 px-[22px] pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
          <button
            type="button"
            data-aviso-boton={isLast ? 'entendido' : 'siguiente'}
            onClick={isLast ? close : () => goTo(active + 1)}
            className="h-[52px] w-full rounded-[18px] btn-champan text-[15.5px] font-bold transition-transform active:scale-[.98]"
            autoFocus
          >
            {isLast ? 'Entendido' : 'Siguiente'}
          </button>
          {slides.length > 1 && (
            <div className="flex items-center justify-between px-1" data-aviso-navegacion>
              <button type="button" data-aviso-flecha="prev" aria-label="Cierre anterior" disabled={active === 0} onClick={() => goTo(active - 1)} className="flex h-[34px] w-[34px] items-center justify-center rounded-full" style={active === 0 ? { background: '#F2EEE6', color: '#C9BFAE' } : { background: 'radial-gradient(circle at 35% 25%,#3A4258,#1C2230 60%,#111522)', color: '#F3D88F', boxShadow: '0 6px 12px -6px rgba(10,13,26,.6)' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>
              </button>
              <span className="flex items-center gap-[5px]">
                <span data-aviso-contador className="sr-only">{`${active + 1} de ${slides.length}`}</span>
                {slides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    data-aviso-punto={index === active ? 'activo' : 'inactivo'}
                    aria-label={`Ver cierre ${index + 1}`}
                    onClick={() => goTo(index)}
                    className="h-1.5 rounded-[3px] transition-all duration-300"
                    style={{ width: index === active ? 18 : 6, background: index === active ? '#B58A2E' : '#E2D6BC' }}
                  />
                ))}
              </span>
              <button type="button" data-aviso-flecha="next" aria-label="Cierre siguiente" disabled={isLast} onClick={() => goTo(active + 1)} className="flex h-[34px] w-[34px] items-center justify-center rounded-full" style={isLast ? { background: '#F2EEE6', color: '#C9BFAE' } : { background: 'radial-gradient(circle at 35% 25%,#3A4258,#1C2230 60%,#111522)', color: '#F3D88F', boxShadow: '0 6px 12px -6px rgba(10,13,26,.6)' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
