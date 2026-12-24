import { lazy, Suspense, useState } from 'react'
import { diasDelMapa, totalesDelMapa } from '../../lib/mapaDelViaje'
import { usePagoActivo } from '../../lib/pago'
import { useFotosViaje } from '../../lib/useFotosViaje'
import { useRouteStore } from '../../store/useRouteStore'
import type { Route } from '../../lib/types'
import { MiniMapa } from './MiniMapa'
import type { FotoViaje } from '../../lib/fotosViaje'

const MapaDelViaje = lazy(() => import('./MapaDelViaje').then((m) => ({ default: m.MapaDelViaje })))

/** (V115b §4 y §5) El bloque «Tu viaje en el mapa · 4 días · 18 paradas» con su miniatura; abre el mapa a pantalla completa. Sin nada hecho todavía, solo sale con `siempre`. */
export function BloqueMapa({ route, siempre = false, enPagina, fotos: fotosDadas, encima = false }: { route: Route; siempre?: boolean; /** (V117b) Se abre por encima del resumen del viaje. */ encima?: boolean; /** (V118a, Design «La página de un viaje») La tarjeta «En el mapa»: junto al «Álbum» ('media') o a todo el ancho ('entera'). */ enPagina?: 'media' | 'entera'; /** (V118a) Las fotos ya pedidas por la página: así no se piden dos veces. */ fotos?: FotoViaje[] }) {
  const pedidas = useFotosViaje(fotosDadas ? null : route.id)
  const fotos = fotosDadas ?? pedidas.fotos
  const conPase = usePagoActivo()
  const hoy = useRouteStore((s) => s.dev_simulated_today_iso)
  const [abierto, setAbierto] = useState(false)
  const dias = diasDelMapa(route, fotos, conPase, hoy ?? undefined)
  const t = totalesDelMapa(dias)
  if (t.paradas === 0 && !siempre) return null
  const cifras = `${t.dias} ${t.dias === 1 ? 'día' : 'días'} · ${t.paradas} ${t.paradas === 1 ? 'parada' : 'paradas'}`
  return (
    <>
      {enPagina ? (
        <button type="button" data-bloque-mapa onClick={() => setAbierto(true)} className="flex h-full w-full min-w-0 flex-col gap-2 border-0 bg-transparent p-0 text-left">
          {enPagina === 'media' ? <MiniMapa dias={dias} ancho={160} alto={160} className="!h-auto !w-full" /> : <MiniMapa dias={dias} ancho={330} alto={150} className="!h-auto !w-full" />}
          <span className="flex w-full items-center gap-1 px-1">
            <span className={enPagina === 'media' ? 'flex min-w-0 flex-1 flex-col' : 'flex min-w-0 flex-1 items-baseline gap-2'}>
              <span className="font-serif text-[20px] leading-tight text-text">En el mapa</span>
              <span data-cifras-del-bloque className="text-[12px] font-semibold" style={{ color: '#9A7228' }}>
                {cifras}
              </span>
            </span>
            <span aria-hidden="true" className="text-[20px] text-text-soft">›</span>
          </span>
        </button>
      ) : (
      <button type="button" data-bloque-mapa onClick={() => setAbierto(true)} className="flex w-full items-center gap-3 border-0 bg-transparent p-0 text-left">
        {t.paradas > 0 && <MiniMapa dias={dias} ancho={104} alto={72} className="flex-none" />}
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-serif text-[21px] leading-tight text-text">Tu viaje en el mapa</span>
          <span className="text-[13px] font-semibold" style={{ color: '#9A7228' }}>
            {t.paradas > 0 ? cifras : 'Cada día se suma al acabar'}
          </span>
        </span>
        <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[20px]" style={{ background: 'var(--azul-noche)', color: '#F3D59A' }}>
          ›
        </span>
      </button>
      )}
      {abierto && (
        <Suspense fallback={null}>
          <MapaDelViaje route={route} encima={encima} onCerrar={() => setAbierto(false)} />
        </Suspense>
      )}
    </>
  )
}
